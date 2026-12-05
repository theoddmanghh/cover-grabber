// Cover Grabber — a small Windows app for finding and downloading printable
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

	webview2 "github.com/jchv/go-webview2"
	"github.com/jchv/go-webview2/pkg/edge"
	"golang.org/x/sys/windows"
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

var dataDir = filepath.Join(os.Getenv("LOCALAPPDATA"), "CoverGrabber")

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

// shellOpen asks Windows to open something normally (a folder, a web link...).
func shellOpen(file, args string) error {
	verb, _ := windows.UTF16PtrFromString("open")
	f, _ := windows.UTF16PtrFromString(file)
	var a *uint16
	if args != "" {
		a, _ = windows.UTF16PtrFromString(args)
	}
	return windows.ShellExecute(0, verb, f, a, nil, windows.SW_SHOWNORMAL)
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
var trustedHosts = []string{"thecoverproject.net", "challenges.cloudflare.com", "cdnjs.cloudflare.com", "127.0.0.1"}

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

func shouldBlock(raw string, ctx edge.COREWEBVIEW2_WEB_RESOURCE_CONTEXT) bool {
	u, err := url.Parse(raw)
	if err != nil || (u.Scheme != "http" && u.Scheme != "https") {
		return false
	}
	host := u.Hostname()
	if hostIs(host, adHosts) {
		return true
	}
	if hostIs(host, []string{"thecoverproject.net"}) {
		// The app replaces the site's page, so the site's own scripts (old Prototype.js etc.)
		// aren't needed - and they break the app. Cloudflare's check scripts stay allowed.
		p := strings.ToLower(u.Path)
		if strings.HasSuffix(p, ".js") && !strings.HasPrefix(p, "/cdn-cgi/") {
			return true
		}
	}
	if hostIs(host, trustedHosts) {
		return false
	}
	switch ctx {
	case edge.COREWEBVIEW2_WEB_RESOURCE_CONTEXT_SCRIPT,
		edge.COREWEBVIEW2_WEB_RESOURCE_CONTEXT_DOCUMENT,
		edge.COREWEBVIEW2_WEB_RESOURCE_CONTEXT_MEDIA,
		edge.COREWEBVIEW2_WEB_RESOURCE_CONTEXT_WEBSOCKET,
		edge.COREWEBVIEW2_WEB_RESOURCE_CONTEXT_EVENT_SOURCE,
		edge.COREWEBVIEW2_WEB_RESOURCE_CONTEXT_PING:
		return true // outside scripts, frames and videos are almost always ads/trackers
	}
	return false // images / downloads from other hosts (e.g. the cover CDN) stay allowed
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

	localURL, _ := startLocalServer()

	w := webview2.NewWithOptions(webview2.WebViewOptions{
		Debug:     false,
		AutoFocus: true,
		DataPath:  dataDir,
		WindowOptions: webview2.WindowOptions{
			Title:  "Cover Grabber",
			Width:  1280,
			Height: 840,
			IconId: 1,
			Center: true,
		},
	})
	if w == nil {
		shellOpen("https://go.microsoft.com/fwlink/p/?LinkId=2124703", "")
		return
	}
	defer w.Destroy()

	// Block ads and trackers at the network level.
	if cw, ok := w.(interface{ Chromium() *edge.Chromium }); ok {
		if ch := cw.Chromium(); ch != nil {
			ch.WebResourceRequestedCallback = func(req *edge.ICoreWebView2WebResourceRequest, args *edge.ICoreWebView2WebResourceRequestedEventArgs) {
				uri, err := req.GetUri()
				if err != nil {
					return
				}
				ctx := guessContext(uri)
				if shouldBlock(uri, ctx) {
					if env := ch.Environment(); env != nil {
						if resp, err := env.CreateWebResourceResponse(nil, 403, "Blocked", ""); err == nil {
							_ = args.PutResponse(resp)
						}
					}
				}
			}
			for _, c := range []edge.COREWEBVIEW2_WEB_RESOURCE_CONTEXT{
				edge.COREWEBVIEW2_WEB_RESOURCE_CONTEXT_SCRIPT, edge.COREWEBVIEW2_WEB_RESOURCE_CONTEXT_DOCUMENT,
				edge.COREWEBVIEW2_WEB_RESOURCE_CONTEXT_MEDIA, edge.COREWEBVIEW2_WEB_RESOURCE_CONTEXT_WEBSOCKET,
				edge.COREWEBVIEW2_WEB_RESOURCE_CONTEXT_EVENT_SOURCE, edge.COREWEBVIEW2_WEB_RESOURCE_CONTEXT_PING,
				edge.COREWEBVIEW2_WEB_RESOURCE_CONTEXT_IMAGE, edge.COREWEBVIEW2_WEB_RESOURCE_CONTEXT_XML_HTTP_REQUEST,
				edge.COREWEBVIEW2_WEB_RESOURCE_CONTEXT_FETCH, edge.COREWEBVIEW2_WEB_RESOURCE_CONTEXT_STYLESHEET,
			} {
				ctxFilters[c] = true
				ch.AddWebResourceRequestedFilter("*", c)
			}
		}
	}

	// Save a cover / design into Downloads\Game Covers\<folder>\
	w.Bind("cgSave", func(folder, name, b64 string) (string, error) {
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

	w.Bind("cgSaveText", func(name, text string) (string, error) {
		name = clean(name)
		if !strings.HasSuffix(strings.ToLower(name), ".txt") {
			return "", errors.New("txt only")
		}
		root := coversRoot()
		_ = os.MkdirAll(root, 0o755)
		p := filepath.Join(root, name)
		return p, os.WriteFile(p, []byte(text), 0o644)
	})

	// Print a picture at its exact size in millimetres through the Windows print dialog.
	w.Bind("cgPrintImage", func(b64 string, wmm, hmm float64, title string) (string, error) {
		data, err := base64.StdEncoding.DecodeString(b64)
		if err != nil {
			return "", err
		}
		res, err := printImageMM(uintptr(w.Window()), data, wmm, hmm, clean(title))
		if err == errCancelled {
			return "cancelled", nil
		}
		return res, err
	})

	w.Bind("cgPrinters", func() ([]map[string]any, error) { return listPrinters() })
	w.Bind("cgPrinterPage", func(name string) (map[string]float64, error) { return printerPage(name) })
	w.Bind("cgPrintPlaced", func(b64, name, title string, xmm, ymm, wmm, hmm float64, rotate bool, copies float64) (string, error) {
		data, err := base64.StdEncoding.DecodeString(b64)
		if err != nil {
			return "", err
		}
		return printPlaced(data, name, clean(title), xmm, ymm, wmm, hmm, rotate, int(copies))
	})

	w.Bind("cgOpenFolder", func(path string) error {
		root := coversRoot()
		_ = os.MkdirAll(root, 0o755)
		if path != "" && strings.HasPrefix(filepath.Clean(path), root) {
			return shellOpen("explorer.exe", `/select,"`+filepath.Clean(path)+`"`)
		}
		return shellOpen(root, "")
	})

	w.Bind("cgOpenURL", func(u string) error {
		if !strings.HasPrefix(u, "https://") && !strings.HasPrefix(u, "http://") {
			return errors.New("only web links")
		}
		return shellOpen(u, "")
	})

	// Small text cache (game lists) kept on disk so it works offline.
	w.Bind("cgCachePut", func(key, value string) error {
		return os.WriteFile(filepath.Join(cacheDir(), clean(key)+".json"), []byte(value), 0o644)
	})
	w.Bind("cgCacheGet", func(key string) string {
		b, _ := os.ReadFile(filepath.Join(cacheDir(), clean(key)+".json"))
		return string(b)
	})

	// Offline library: compressed copies of covers.
	w.Bind("cgOfflineStore", func(platform, gameID, title, label, idx, ext, b64 string) (string, error) {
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
	w.Bind("cgOfflineIndex", func() string {
		indexMu.Lock()
		defer indexMu.Unlock()
		b, _ := json.Marshal(index)
		return string(b)
	})
	w.Bind("cgOfflineExport", func(file, folder, name string) (string, error) {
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

	w.Bind("cgOfflineRead", func(file string) (string, error) {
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
	w.Bind("cgLogoSave", func(label, b64 string) (string, error) {
		data, err := base64.StdEncoding.DecodeString(b64)
		if err != nil {
			return "", err
		}
		name := fmt.Sprintf("%d_%s.png", time.Now().UnixMilli(), clean(label))
		p, _ := logoFile(name)
		return filepath.Base(p), os.WriteFile(p, data, 0o644)
	})
	w.Bind("cgLogoList", func() []string {
		out := []string{}
		ents, _ := os.ReadDir(logosDir)
		for i := len(ents) - 1; i >= 0; i-- {
			if strings.HasSuffix(strings.ToLower(ents[i].Name()), ".png") {
				out = append(out, ents[i].Name())
			}
		}
		return out
	})
	w.Bind("cgLogoRead", func(name string) (string, error) {
		p, err := logoFile(name)
		if err != nil {
			return "", err
		}
		b, err := os.ReadFile(p)
		return base64.StdEncoding.EncodeToString(b), err
	})
	w.Bind("cgLogoDelete", func(name string) error {
		p, err := logoFile(name)
		if err != nil {
			return err
		}
		return os.Remove(p)
	})

	// Backup downloader for cover images hosted on another server (where the
	// in-page download is blocked by the browser's cross-site rules).
	httpc := &http.Client{Timeout: 90 * time.Second}
	w.Bind("cgHttpGet", func(raw string) (map[string]string, error) {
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
		if strings.Contains(ct, "text/html") {
			return nil, errors.New("not a file")
		}
		return map[string]string{"b64": base64.StdEncoding.EncodeToString(data), "type": ct, "final": resp.Request.URL.String()}, nil
	})

	w.Bind("cgGo", func(where string) {
		w.Dispatch(func() {
			if where == "offline" {
				w.Navigate(localURL)
			} else {
				w.Navigate(siteURL)
			}
		})
	})

	icon := "data:image/png;base64," + base64.StdEncoding.EncodeToString(logoPNG)
	js := strings.ReplaceAll(appJS+"\n"+designerJS, "__ICON__", icon)
	js = strings.ReplaceAll(js, "__LOCAL__", localURL)
	w.Init(js)

	if online() {
		w.Navigate(siteURL)
	} else {
		w.Navigate(localURL)
	}
	w.Run()
}

var ctxFilters = map[edge.COREWEBVIEW2_WEB_RESOURCE_CONTEXT]bool{}

// The bundled WebView2 wrapper doesn't expose the request's resource type, so
// we classify by file extension; anything unknown from an untrusted host is
// treated like a script (blocked) unless it looks like an image or download.
func guessContext(raw string) edge.COREWEBVIEW2_WEB_RESOURCE_CONTEXT {
	u, err := url.Parse(raw)
	if err != nil {
		return edge.COREWEBVIEW2_WEB_RESOURCE_CONTEXT_OTHER
	}
	p := strings.ToLower(u.Path)
	switch {
	case strings.HasSuffix(p, ".jpg"), strings.HasSuffix(p, ".jpeg"), strings.HasSuffix(p, ".png"),
		strings.HasSuffix(p, ".gif"), strings.HasSuffix(p, ".webp"), strings.HasSuffix(p, ".pdf"),
		strings.HasSuffix(p, ".svg"), strings.HasSuffix(p, ".ico"):
		return edge.COREWEBVIEW2_WEB_RESOURCE_CONTEXT_IMAGE
	case strings.HasSuffix(p, ".css"), strings.HasSuffix(p, ".woff"), strings.HasSuffix(p, ".woff2"), strings.HasSuffix(p, ".ttf"):
		return edge.COREWEBVIEW2_WEB_RESOURCE_CONTEXT_STYLESHEET
	}
	return edge.COREWEBVIEW2_WEB_RESOURCE_CONTEXT_SCRIPT
}
