//go:build !windows

package main

// macOS and Linux: the app window is the system's WebKit (via the webview library).
// Native helpers are called through a small non-blocking bridge (like the Android app),
// so downloads never freeze the window. The site's own scripts and ad scripts are
// stopped by a guard that runs before the page does.

import (
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"reflect"
	"runtime"
	"strings"
	"sync"

	webview "github.com/webview/webview_go"
)

func appDataDir() string {
	d, err := os.UserConfigDir()
	if err != nil {
		d = "."
	}
	return filepath.Join(d, "CoverGrabber")
}

func shellOpen(file, args string) error {
	name := "xdg-open"
	if runtime.GOOS == "darwin" {
		name = "open"
	}
	return exec.Command(name, file).Start()
}

func revealFile(p string) error {
	if runtime.GOOS == "darwin" {
		return exec.Command("open", "-R", p).Start()
	}
	return shellOpen(filepath.Dir(p), "")
}

type unixView struct {
	w     webview.WebView
	mu    sync.Mutex
	funcs map[string]reflect.Value
	names []string
}

func newView(localURL string) appView {
	w := webview.New(false)
	if w == nil {
		return nil
	}
	w.SetTitle("Cover Grabber")
	w.SetSize(1280, 840, webview.HintNone)
	v := &unixView{w: w, funcs: map[string]reflect.Value{}, names: []string{}}
	_ = w.Bind("__cgCall", func(id int, name string, args json.RawMessage) {
		go v.call(id, name, args)
	})
	return v
}

func (v *unixView) bind(name string, fn any) {
	v.mu.Lock()
	defer v.mu.Unlock()
	if _, ok := v.funcs[name]; !ok {
		v.names = append(v.names, name)
	}
	v.funcs[name] = reflect.ValueOf(fn)
}

var errType = reflect.TypeOf((*error)(nil)).Elem()

// call runs a helper on its own goroutine and hands the answer back to the page.
func (v *unixView) call(id int, name string, raw json.RawMessage) {
	ok, result := true, any(nil)
	defer func() {
		if r := recover(); r != nil {
			ok, result = false, fmt.Sprint(r)
		}
		b, _ := json.Marshal(result)
		js := fmt.Sprintf("window.__cgDone && window.__cgDone(%d,%v,%s)", id, ok, strconvQuote(string(b)))
		v.w.Dispatch(func() { v.w.Eval(js) })
	}()
	v.mu.Lock()
	fn, found := v.funcs[name]
	v.mu.Unlock()
	if !found {
		ok, result = false, "unknown helper "+name
		return
	}
	var args []json.RawMessage
	if err := json.Unmarshal(raw, &args); err != nil {
		ok, result = false, "bad arguments"
		return
	}
	t := fn.Type()
	in := make([]reflect.Value, t.NumIn())
	for i := range in {
		p := reflect.New(t.In(i))
		if i < len(args) {
			if err := json.Unmarshal(args[i], p.Interface()); err != nil {
				ok, result = false, fmt.Sprintf("bad argument %d: %v", i+1, err)
				return
			}
		}
		in[i] = p.Elem()
	}
	out := fn.Call(in)
	switch len(out) {
	case 1:
		if t.Out(0).Implements(errType) {
			if e, _ := out[0].Interface().(error); e != nil {
				ok, result = false, e.Error()
			}
		} else {
			result = out[0].Interface()
		}
	case 2:
		if e, _ := out[1].Interface().(error); e != nil {
			ok, result = false, e.Error()
		} else {
			result = out[0].Interface()
		}
	}
}

func strconvQuote(s string) string { b, _ := json.Marshal(s); return string(b) }

// bridgeJS gives the page window.cgXxx() functions that return promises, and stops the
// site's own scripts (old Prototype.js breaks the app) plus outside scripts/frames (ads).
func (v *unixView) bridgeJS() string {
	v.mu.Lock()
	names, _ := json.Marshal(v.names)
	v.mu.Unlock()
	trusted, _ := json.Marshal(trustedHosts)
	ads, _ := json.Marshal(adHosts)
	return `(function () {
  if (window.__cgBridge) return; window.__cgBridge = true;
  var seq = 1, waiting = {};
  window.__cgDone = function (id, ok, json) {
    var w = waiting[id]; if (!w) return; delete waiting[id];
    var v; try { v = JSON.parse(json); } catch (e) { v = json; }
    if (ok) w[0](v); else w[1](v);
  };
  ` + string(names) + `.forEach(function (name) {
    window[name] = function () {
      var args = Array.prototype.slice.call(arguments), id = seq++;
      return new Promise(function (res, rej) { waiting[id] = [res, rej]; window.__cgCall(id, name, args); });
    };
  });
  var TRUSTED = ` + string(trusted) + `, ADS = ` + string(ads) + `;
  function hostIs(h, list) { h = (h || '').toLowerCase(); return list.some(function (x) { return x.slice(-1) === '.' ? h.indexOf(x) >= 0 : (h === x || h.slice(-x.length - 1) === '.' + x); }); }
  function blocked(src) {
    var u; try { u = new URL(src, location.href); } catch (e) { return false; }
    if (!/^https?:$/.test(u.protocol)) return false;
    if (hostIs(u.hostname, ADS)) return true;
    if (hostIs(u.hostname, ['thecoverproject.net'])) return /\.js$/i.test(u.pathname) && u.pathname.indexOf('/cdn-cgi/') !== 0;
    return !hostIs(u.hostname, TRUSTED);
  }
  // The page parser lets observers run before it runs each script, so we can switch them off.
  new MutationObserver(function (muts) {
    muts.forEach(function (m) { m.addedNodes.forEach(function (n) {
      if (n.nodeType !== 1) return;
      if (n.tagName === 'SCRIPT' && n.src && blocked(n.src)) { n.type = 'javascript/blocked'; n.remove(); }
      else if (/^(IFRAME|EMBED|OBJECT)$/.test(n.tagName) && (n.src || n.data) && blocked(n.src || n.data)) n.remove();
    }); });
  }).observe(document.documentElement || document, { childList: true, subtree: true });
})();`
}

func (v *unixView) init(js string)    { v.w.Init(v.bridgeJS() + "\n" + js) }
func (v *unixView) navigate(u string) { v.w.Navigate(u) }
func (v *unixView) dispatch(f func()) { v.w.Dispatch(f) }
func (v *unixView) run()              { v.w.Run() }
func (v *unixView) destroy()          { v.w.Destroy() }

// registerPlatform adds the macOS/Linux helpers: printing opens an exact-size PDF in the
// system viewer (Preview / the Linux PDF viewer), which prints it at its real size.
func registerPlatform(av appView) {
	av.bind("cgOpenPdf", func(name, b64 string) (string, error) {
		data, err := base64.StdEncoding.DecodeString(b64)
		if err != nil {
			return "", err
		}
		if len(data) < 5 || string(data[:5]) != "%PDF-" {
			return "", errors.New("not a PDF")
		}
		dir := filepath.Join(os.TempDir(), "Cover Grabber print")
		_ = os.MkdirAll(dir, 0o755)
		p := filepath.Join(dir, strings.TrimSuffix(clean(name), ".pdf")+".pdf")
		if err := os.WriteFile(p, data, 0o644); err != nil {
			return "", err
		}
		return p, shellOpen(p, "")
	})
}
