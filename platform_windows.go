//go:build windows

package main

// Windows: the app window is Microsoft Edge WebView2. Ads and the site's own
// scripts are blocked at the network level, and printing uses the Windows printer API.

import (
	"encoding/base64"
	"errors"
	"net/url"
	"os"
	"path/filepath"
	"strings"

	webview2 "github.com/jchv/go-webview2"
	"github.com/jchv/go-webview2/pkg/edge"
	"golang.org/x/sys/windows"
)

func appDataDir() string { return filepath.Join(os.Getenv("LOCALAPPDATA"), "CoverGrabber") }

// shellOpen asks Windows to open something normally (a folder, a web link, a file...).
func shellOpen(file, args string) error {
	verb, _ := windows.UTF16PtrFromString("open")
	f, _ := windows.UTF16PtrFromString(file)
	var a *uint16
	if args != "" {
		a, _ = windows.UTF16PtrFromString(args)
	}
	return windows.ShellExecute(0, verb, f, a, nil, windows.SW_SHOWNORMAL)
}

func revealFile(p string) error { return shellOpen("explorer.exe", `/select,"`+p+`"`) }

type winView struct{ w webview2.WebView }

func (v *winView) bind(name string, fn any) { _ = v.w.Bind(name, fn) }
func (v *winView) init(js string)           { v.w.Init(js) }
func (v *winView) navigate(u string)        { v.w.Navigate(u) }
func (v *winView) dispatch(f func())        { v.w.Dispatch(f) }
func (v *winView) run()                     { v.w.Run() }
func (v *winView) destroy()                 { v.w.Destroy() }

func newView(localURL string) appView {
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
		return nil
	}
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
	return &winView{w: w}
}

// registerPlatform adds the Windows-only helpers (printing through the printer API).
func registerPlatform(av appView) {
	v := av.(*winView)
	// Exact-size PDF: saved to Downloads\Game Covers\Print and opened in the normal PDF app.
	v.w.Bind("cgOpenPdf", func(name, b64 string) (string, error) {
		data, err := base64.StdEncoding.DecodeString(b64)
		if err != nil {
			return "", err
		}
		if len(data) < 5 || string(data[:5]) != "%PDF-" {
			return "", errors.New("not a PDF")
		}
		dir := filepath.Join(coversRoot(), "Print")
		if err := os.MkdirAll(dir, 0o755); err != nil {
			return "", err
		}
		f := filepath.Join(dir, strings.TrimSuffix(clean(name), ".pdf")+".pdf")
		if err := os.WriteFile(f, data, 0o644); err != nil {
			return "", err
		}
		return f, shellOpen(f, "")
	})
	// Print a picture at its exact size in millimetres through the Windows print dialog.
	v.w.Bind("cgPrintImage", func(b64 string, wmm, hmm float64, title string) (string, error) {
		data, err := base64.StdEncoding.DecodeString(b64)
		if err != nil {
			return "", err
		}
		res, err := printImageMM(uintptr(v.w.Window()), data, wmm, hmm, clean(title))
		if err == errCancelled {
			return "cancelled", nil
		}
		return res, err
	})

	v.w.Bind("cgPrinters", func() ([]map[string]any, error) { return listPrinters() })
	v.w.Bind("cgPrinterPage", func(name string) (map[string]float64, error) { return printerPage(name) })
	v.w.Bind("cgPrintPlaced", func(b64, name, title string, xmm, ymm, wmm, hmm float64, rotate bool, copies float64) (string, error) {
		data, err := base64.StdEncoding.DecodeString(b64)
		if err != nil {
			return "", err
		}
		return printPlaced(data, name, clean(title), xmm, ymm, wmm, hmm, rotate, int(copies))
	})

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
