// Cover Grabber — a small app (Windows, macOS, Linux) for finding and downloading printable
// game covers from The Cover Project (https://www.thecoverproject.net).
package main

import (
	_ "embed"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"sync"
	"time"
)

//go:embed app.js
var appJS string

//go:embed designer.js
var designerJS string

//go:embed logo96.png
var logoPNG []byte

const siteURL = "https://www.thecoverproject.net/"

var allowedExt = map[string]bool{".jpg": true, ".jpeg": true, ".png": true, ".gif": true, ".webp": true, ".pdf": true}
var badChars = regexp.MustCompile(`[<>:"/\\|?*\x00-\x1f]`)

// ---------- paths ----------

func coversRoot() string {
	home, err := os.UserHomeDir()
	if err != nil {
		home = "."
	}
	return filepath.Join(home, "Downloads", "Game Covers")
}

var dataDir = appDataDir()

func offlineDir() string { return filepath.Join(dataDir, "offline") }
func cacheDir() string   { return filepath.Join(dataDir, "cache") }

func clean(s string) string {
	s = strings.TrimSpace(badChars.ReplaceAllString(s, ""))
	s = strings.TrimRight(s, ". ")
	if s == "" || s == "." || s == ".." {
		s = "cover"
	}
	if len(s) > 150 {
		s = s[:150]
	}
	return s
}

func uniquePath(dir, name string) string {
	p := filepath.Join(dir, name)
	if _, err := os.Stat(p); errors.Is(err, os.ErrNotExist) {
		return p
	}
	ext := filepath.Ext(name)
	base := strings.TrimSuffix(name, ext)
	for i := 2; i < 1000; i++ {
		p = filepath.Join(dir, fmt.Sprintf("%s [%d]%s", base, i, ext))
		if _, err := os.Stat(p); errors.Is(err, os.ErrNotExist) {
			return p
		}
	}
	return p
}

// ---------- offline library ----------

type offlineCover struct {
	File  string `json:"file"`
	Label string `json:"label"`
}
type offlineGame struct {
	Title    string         `json:"t"`
	Platform string         `json:"p"`
	Covers   []offlineCover `json:"covers"`
}

var (
	indexMu sync.Mutex
	index   = map[string]*offlineGame{}
)

func indexPath() string { return filepath.Join(offlineDir(), "index.json") }

func loadIndex() {
	b, err := os.ReadFile(indexPath())
	if err == nil {
		_ = json.Unmarshal(b, &index)
	}
}

func saveIndex() error {
	b, _ := json.Marshal(index)
	tmp := indexPath() + ".tmp"
	if err := os.WriteFile(tmp, b, 0o644); err != nil {
		return err
	}
	return os.Rename(tmp, indexPath())
}

// ---------- ad blocking ----------

var adHosts = []string{
	"doubleclick.net", "googlesyndication.com", "googleadservices.com", "adservice.google.", "google-analytics.com",
	"googletagmanager.com", "googletagservices.com", "pagead2.", "amazon-adsystem.com", "adnxs.com", "taboola.com",
	"outbrain.com", "criteo.com", "criteo.net", "pubmatic.com", "rubiconproject.com", "openx.net", "adsafeprotected.com",
	"moatads.com", "media.net", "ezoic.net", "ezojs.com", "ezodn.com", "gumgum.com", "sharethrough.com", "33across.com",
	"yieldmo.com", "teads.tv", "quantserve.com", "quantcount.com", "scorecardresearch.com", "adthrive.com", "mediavine.com",
	"carbonads.com", "carbonads.net", "buysellads.com", "propellerads.com", "popads.net", "popcash.net", "exoclick.com",
	"juicyads.com", "venatus.com", "venatusmedia.com", "playwire.com", "snigel.com", "freestar.com", "freestar.io",
	"primis.tech", "connatix.com", "vidazoo.com", "aniview.com", "sovrn.com", "lijit.com", "indexww.com", "casalemedia.com",
	"smartadserver.com", "adform.net", "advertising.com", "yieldlove.com", "nitropay.com", "adsterra.com", "hotjar.com",
	"facebook.net", "connect.facebook.", "fundingchoicesmessages.google.com", "googleoptimize.com", "infolinks.com",
	"admanmedia.com", "adskeeper.", "mgid.com", "revcontent.com", "zergnet.com", "bidswitch.net", "3lift.com",
	"adsrvr.org", "demdex.net", "everesttech.net", "rlcdn.com", "omnitagjs.com", "sonobi.com", "springserve.com",
}

// hosts that may run scripts / frames / pages in the app window
var trustedHosts = []string{"thecoverproject.net", "challenges.cloudflare.com", "cdnjs.cloudflare.com", "cdn.jsdelivr.net", "tessdata.projectnaptha.com", "127.0.0.1"}

func hostIs(host string, list []string) bool {
	host = strings.ToLower(host)
	for _, h := range list {
		if strings.HasSuffix(h, ".") {
			if strings.Contains(host, h) {
				return true
			}
			continue
		}
		if host == h || strings.HasSuffix(host, "."+h) {
			return true
		}
	}
	return false
}

// ---------- local server (offline page + offline images) ----------

const offlineShell = `<!doctype html><html><head><meta charset="utf-8"><title>Cover Grabber</title></head><body></body></html>`

func startLocalServer() (string, error) {
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		return "", err
	}
	mux := http.NewServeMux()
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		io.WriteString(w, offlineShell)
	})
	mux.HandleFunc("/offline/", func(w http.ResponseWriter, r *http.Request) {
		rel := filepath.FromSlash(strings.TrimPrefix(r.URL.Path, "/offline/"))
		p := filepath.Join(offlineDir(), rel)
		if !strings.HasPrefix(filepath.Clean(p), offlineDir()+string(os.PathSeparator)) {
			http.NotFound(w, r)
			return
		}
		http.ServeFile(w, r, p)
	})
	go http.Serve(ln, mux)
	return "http://" + ln.Addr().String() + "/", nil
}

func online() bool {
	c, err := net.DialTimeout("tcp", "www.thecoverproject.net:443", 3*time.Second)
	if err != nil {
		return false
	}
	c.Close()
	return true
}

// ---------- main ----------

func main() {
	_ = os.MkdirAll(dataDir, 0o755)
	_ = os.MkdirAll(offlineDir(), 0o755)
	_ = os.MkdirAll(cacheDir(), 0o755)
	loadIndex()
	cleanOldUpdate()

	localURL, _ := startLocalServer()

	w := newView(localURL)
	if w == nil {
		return
	}
	defer w.destroy()
	registerPlatform(w)

	// Save a cover / design into Downloads\Game Covers\<folder>\
	w.bind("cgSave", func(folder, name, b64 string) (string, error) {
		if !allowedExt[strings.ToLower(filepath.Ext(name))] {
			return "", errors.New("only image or PDF covers can be saved")
		}
		data, err := base64.StdEncoding.DecodeString(b64)
		if err != nil {
			return "", err
		}
		dir := filepath.Join(coversRoot(), clean(folder))
		if err := os.MkdirAll(dir, 0o755); err != nil {
			return "", err
		}
		p := uniquePath(dir, clean(name))
		return p, os.WriteFile(p, data, 0o644)
	})

	w.bind("cgSaveText", func(name, text string) (string, error) {
		name = clean(name)
		if !strings.HasSuffix(strings.ToLower(name), ".txt") {
			return "", errors.New("txt only")
		}
		root := coversRoot()
		_ = os.MkdirAll(root, 0o755)
		p := filepath.Join(root, name)
		return p, os.WriteFile(p, []byte(text), 0o644)
	})

	w.bind("cgOpenFolder", func(path string) error {
		root := coversRoot()
		_ = os.MkdirAll(root, 0o755)
		if path != "" && strings.HasPrefix(filepath.Clean(path), root) {
			return revealFile(filepath.Clean(path))
		}
		return shellOpen(root, "")
	})

	// download the newest release and swap it in (Windows and Linux), then restart
	w.bind("cgSelfUpdate", func(assetURL string) (string, error) { return selfUpdate(assetURL) })
	w.bind("cgOpenURL", func(u string) error {
		if !strings.HasPrefix(u, "https://") && !strings.HasPrefix(u, "http://") {
			return errors.New("only web links")
		}
		return shellOpen(u, "")
	})

	// Small text cache (game lists) kept on disk so it works offline.
	w.bind("cgCachePut", func(key, value string) error {
		return os.WriteFile(filepath.Join(cacheDir(), clean(key)+".json"), []byte(value), 0o644)
	})
	w.bind("cgCacheGet", func(key string) string {
		b, _ := os.ReadFile(filepath.Join(cacheDir(), clean(key)+".json"))
		return string(b)
	})

	// Offline library: compressed copies of covers.
	w.bind("cgOfflineStore", func(platform, gameID, title, label, idx, ext, b64 string) (string, error) {
		ext = "." + strings.ToLower(strings.TrimPrefix(ext, "."))
		if !allowedExt[ext] {
			return "", errors.New("bad type")
		}
		data, err := base64.StdEncoding.DecodeString(b64)
		if err != nil {
			return "", err
		}
		pdir := clean(platform)
		dir := filepath.Join(offlineDir(), pdir)
		if err := os.MkdirAll(dir, 0o755); err != nil {
			return "", err
		}
		file := pdir + "/" + clean(gameID) + "_" + clean(idx) + ext
		if err := os.WriteFile(filepath.Join(offlineDir(), filepath.FromSlash(file)), data, 0o644); err != nil {
			return "", err
		}
		indexMu.Lock()
		defer indexMu.Unlock()
		key := pdir + ":" + gameID
		g := index[key]
		if g == nil {
			g = &offlineGame{Title: title, Platform: platform}
			index[key] = g
		}
		found := false
		for i := range g.Covers {
			if g.Covers[i].File == file {
				g.Covers[i].Label = label
				found = true
			}
		}
		if !found {
			g.Covers = append(g.Covers, offlineCover{File: file, Label: label})
		}
		return file, saveIndex()
	})
	w.bind("cgOfflineIndex", func() string {
		indexMu.Lock()
		defer indexMu.Unlock()
		b, _ := json.Marshal(index)
		return string(b)
	})
	w.bind("cgOfflineExport", func(file, folder, name string) (string, error) {
		src := filepath.Join(offlineDir(), filepath.FromSlash(file))
		if !strings.HasPrefix(filepath.Clean(src), offlineDir()+string(os.PathSeparator)) {
			return "", errors.New("bad file")
		}
		data, err := os.ReadFile(src)
		if err != nil {
			return "", err
		}
		dir := filepath.Join(coversRoot(), clean(folder))
		_ = os.MkdirAll(dir, 0o755)
		p := uniquePath(dir, clean(name)+filepath.Ext(src))
		return p, os.WriteFile(p, data, 0o644)
	})

	w.bind("cgOfflineRead", func(file string) (string, error) {
		src := filepath.Join(offlineDir(), filepath.FromSlash(file))
		if !strings.HasPrefix(filepath.Clean(src), offlineDir()+string(os.PathSeparator)) {
			return "", errors.New("bad file")
		}
		b, err := os.ReadFile(src)
		return base64.StdEncoding.EncodeToString(b), err
	})

	// "My logos": cut-outs saved from covers, reusable in the cover maker.
	logosDir := filepath.Join(dataDir, "logos")
	_ = os.MkdirAll(logosDir, 0o755)
	logoFile := func(name string) (string, error) {
		name = clean(name)
		if !strings.HasSuffix(strings.ToLower(name), ".png") {
			return "", errors.New("bad name")
		}
		return filepath.Join(logosDir, name), nil
	}
	w.bind("cgLogoSave", func(label, b64 string) (string, error) {
		data, err := base64.StdEncoding.DecodeString(b64)
		if err != nil {
			return "", err
		}
		name := fmt.Sprintf("%d_%s.png", time.Now().UnixMilli(), clean(label))
		p, _ := logoFile(name)
		return filepath.Base(p), os.WriteFile(p, data, 0o644)
	})
	w.bind("cgLogoList", func() []string {
		out := []string{}
		ents, _ := os.ReadDir(logosDir)
		for i := len(ents) - 1; i >= 0; i-- {
			if strings.HasSuffix(strings.ToLower(ents[i].Name()), ".png") {
				out = append(out, ents[i].Name())
			}
		}
		return out
	})
	w.bind("cgLogoRead", func(name string) (string, error) {
		p, err := logoFile(name)
		if err != nil {
			return "", err
		}
		b, err := os.ReadFile(p)
		return base64.StdEncoding.EncodeToString(b), err
	})
	w.bind("cgLogoDelete", func(name string) error {
		p, err := logoFile(name)
		if err != nil {
			return err
		}
		return os.Remove(p)
	})

	// Backup downloader for cover images hosted on another server (where the
	// in-page download is blocked by the browser's cross-site rules).
	httpc := &http.Client{Timeout: 90 * time.Second}
	w.bind("cgHttpGet", func(raw string) (map[string]string, error) {
		page := strings.HasSuffix(raw, "#cgpage") // a web page the app reads (game lists), not a file to save
		raw = strings.TrimSuffix(raw, "#cgpage")
		u, err := url.Parse(raw)
		if err != nil || (u.Scheme != "https" && u.Scheme != "http") {
			return nil, errors.New("bad link")
		}
		req, _ := http.NewRequest("GET", raw, nil)
		req.Header.Set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Edg/131.0")
		req.Header.Set("Referer", siteURL)
		resp, err := httpc.Do(req)
		if err != nil {
			return nil, err
		}
		defer resp.Body.Close()
		if resp.StatusCode != 200 {
			return nil, fmt.Errorf("HTTP %d", resp.StatusCode)
		}
		data, err := io.ReadAll(io.LimitReader(resp.Body, 80<<20))
		if err != nil {
			return nil, err
		}
		ct := resp.Header.Get("Content-Type")
		if strings.Contains(ct, "text/html") && !page {
			return nil, errors.New("not a file")
		}
		return map[string]string{"b64": base64.StdEncoding.EncodeToString(data), "type": ct, "final": resp.Request.URL.String()}, nil
	})

	w.bind("cgGo", func(where string) {
		w.dispatch(func() {
			if where == "offline" {
				w.navigate(localURL)
			} else {
				w.navigate(siteURL)
			}
		})
	})

	icon := "data:image/png;base64," + base64.StdEncoding.EncodeToString(logoPNG)
	js := strings.ReplaceAll(appJS+"\n"+designerJS, "__ICON__", icon)
	js = strings.ReplaceAll(js, "__LOCAL__", localURL)
	w.init(js)

	if online() {
		w.navigate(siteURL)
	} else {
		w.navigate(localURL)
	}
	w.run()
}

// appView is the little bit of the app window each platform has to provide.
type appView interface {
	bind(name string, fn any)
	init(js string)
	navigate(u string)
	dispatch(f func())
	run()
	destroy()
}
