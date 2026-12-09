package main

// In-app updates: download the new version from this project's GitHub releases and swap it in
// place of the running app, then restart. The old copy is renamed out of the way while the app
// runs (Windows and Linux both allow that) and deleted the next time the app starts, so no extra
// copies are left behind.

import (
	"archive/tar"
	"bytes"
	"compress/gzip"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"time"
)

const releasePath = "/theoddmanghh/cover-grabber/releases/download/"

// only this project's own release files are accepted
func trustedAsset(raw string) bool {
	u, err := url.Parse(raw)
	if err != nil || u.Scheme != "https" || u.Host != "github.com" {
		return false
	}
	return strings.HasPrefix(u.Path, releasePath)
}

func selfPath() (string, error) {
	p, err := os.Executable()
	if err != nil {
		return "", err
	}
	if r, err := filepath.EvalSymlinks(p); err == nil {
		p = r
	}
	return p, nil
}

// remove the copy left over from the last update (it may still be closing, so try for a while)
func cleanOldUpdate() {
	p, err := selfPath()
	if err != nil {
		return
	}
	old := p + ".old"
	go func() {
		for i := 0; i < 20; i++ {
			if _, err := os.Stat(old); os.IsNotExist(err) {
				return
			}
			if os.Remove(old) == nil {
				return
			}
			time.Sleep(500 * time.Millisecond)
		}
	}()
}

func selfUpdate(assetURL string) (string, error) {
	if runtime.GOOS != "windows" && runtime.GOOS != "linux" {
		return "", errors.New("in-app updates aren't available on this system yet")
	}
	if !trustedAsset(assetURL) {
		return "", errors.New("that download isn't from Cover Grabber's GitHub releases")
	}
	exe, err := selfPath()
	if err != nil {
		return "", err
	}
	client := &http.Client{Timeout: 10 * time.Minute}
	req, _ := http.NewRequest("GET", assetURL, nil)
	req.Header.Set("User-Agent", "Cover Grabber updater")
	resp, err := client.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()
	if resp.StatusCode != 200 {
		return "", fmt.Errorf("download failed (HTTP %d)", resp.StatusCode)
	}
	data, err := io.ReadAll(io.LimitReader(resp.Body, 300<<20))
	if err != nil {
		return "", err
	}

	var bin []byte
	switch runtime.GOOS {
	case "windows":
		if len(data) < 1<<20 || !bytes.HasPrefix(data, []byte("MZ")) {
			return "", errors.New("the download isn't a Windows app")
		}
		bin = data
	case "linux": // the Linux release is a .tar.gz: "Cover Grabber/cover-grabber" is the program
		gz, err := gzip.NewReader(bytes.NewReader(data))
		if err != nil {
			return "", errors.New("the download isn't a Linux release")
		}
		tr := tar.NewReader(gz)
		for {
			h, err := tr.Next()
			if err != nil {
				break
			}
			if b := filepath.Base(h.Name); h.Typeflag == tar.TypeReg && (b == "cover-grabber" || b == "Cover Grabber") {
				bin, _ = io.ReadAll(io.LimitReader(tr, 300<<20))
				break
			}
		}
		if len(bin) < 1<<20 || !bytes.HasPrefix(bin, []byte("\x7fELF")) {
			return "", errors.New("the download doesn't contain the Linux app")
		}
	}

	newPath, oldPath := exe+".new", exe+".old"
	if err := os.WriteFile(newPath, bin, 0o755); err != nil {
		return "", fmt.Errorf("couldn't save the update next to the app: %v", err)
	}
	_ = os.Remove(oldPath)
	if err := os.Rename(exe, oldPath); err != nil {
		os.Remove(newPath)
		return "", fmt.Errorf("couldn't replace the app: %v", err)
	}
	if err := os.Rename(newPath, exe); err != nil {
		_ = os.Rename(oldPath, exe) // put the old one back
		os.Remove(newPath)
		return "", fmt.Errorf("couldn't replace the app: %v", err)
	}
	// start the new version, then close this one
	go func() {
		time.Sleep(700 * time.Millisecond)
		cmd := exec.Command(exe)
		cmd.Dir = filepath.Dir(exe)
		if cmd.Start() == nil {
			os.Exit(0)
		}
	}()
	return "updated", nil
}
