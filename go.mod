module covergrabber

go 1.21

require (
	github.com/jchv/go-webview2 v0.0.0
	golang.org/x/sys v0.30.0
)

// Patched copy: exposes the WebView2 handle (for ad blocking) and runs native calls off the UI thread.
replace github.com/jchv/go-webview2 => ./third_party/go-webview2
