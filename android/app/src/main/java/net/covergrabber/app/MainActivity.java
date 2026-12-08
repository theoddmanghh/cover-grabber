package net.covergrabber.app;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Environment;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.print.PrintDocumentAdapter;
import android.print.PrintDocumentInfo;
import android.print.PageRange;
import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.PermissionRequest;
import android.content.pm.PackageManager;
import android.Manifest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Cover Grabber for Android: opens The Cover Project in a WebView and runs the same
 * app.js / designer.js as the Windows app on top of it. Native helpers (saving to
 * Downloads, caches, offline library, logos, image downloads) are provided through
 * the CGNative JavaScript bridge.
 */
public class MainActivity extends Activity {
    private static final String SITE = "https://www.thecoverproject.net/";
    private static final String LOCAL = "https://appassets.androidplatform.net/offline.html";

    private static final List<String> AD_HOSTS = Arrays.asList(
            "doubleclick.net", "googlesyndication.com", "googleadservices.com", "adservice.google.", "google-analytics.com",
            "googletagmanager.com", "googletagservices.com", "amazon-adsystem.com", "adnxs.com", "taboola.com", "outbrain.com",
            "criteo.com", "criteo.net", "pubmatic.com", "rubiconproject.com", "openx.net", "adsafeprotected.com", "moatads.com",
            "media.net", "ezoic.net", "ezojs.com", "gumgum.com", "sharethrough.com", "33across.com", "quantserve.com",
            "scorecardresearch.com", "adthrive.com", "mediavine.com", "carbonads.com", "buysellads.com", "propellerads.com",
            "popads.net", "exoclick.com", "juicyads.com", "venatus.com", "playwire.com", "snigel.com", "freestar.com",
            "primis.tech", "connatix.com", "sovrn.com", "lijit.com", "indexww.com", "casalemedia.com", "smartadserver.com",
            "adform.net", "nitropay.com", "adsterra.com", "hotjar.com", "facebook.net", "infolinks.com", "mgid.com",
            "revcontent.com", "3lift.com", "adsrvr.org", "sitemeter.com");

    private WebView web;
    private WebViewAssetLoader assets;
    private final ExecutorService pool = Executors.newFixedThreadPool(3);
    private final Object indexLock = new Object();
    private String injected;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = new WebView(this);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setTextZoom(100); // the app has its own phone layout; don't let the system font size blow it up
        // look like normal Chrome so the site's security check treats it like a browser
        s.setUserAgentString(s.getUserAgentString().replace("; wv", ""));

        assets = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .addPathHandler("/", path -> path.equals("offline.html") || path.isEmpty()
                        ? new WebResourceResponse("text/html", "utf-8", new ByteArrayInputStream(
                        ("<!doctype html><html><head><meta charset=utf-8><meta name=viewport content='width=device-width, initial-scale=1'>"
                                + "<title>Cover Grabber</title></head><body></body></html>").getBytes(StandardCharsets.UTF_8)))
                        : null)
                .build();

        injected = readAsset("bridge.js") + "\n" + readAsset("app.js") + "\n" + readAsset("designer.js");
        web.addJavascriptInterface(new Bridge(), "CGNative");

        boolean docStart = WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT);
        if (docStart) {
            WebViewCompat.addDocumentStartJavaScript(web, injected,
                    new HashSet<>(Arrays.asList("https://www.thecoverproject.net", "https://thecoverproject.net", "https://appassets.androidplatform.net")));
        }

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                WebResourceResponse a = assets.shouldInterceptRequest(u);
                if (a != null) return a;
                if (shouldBlock(u)) return new WebResourceResponse("text/plain", "utf-8", 403, "Blocked", null, new ByteArrayInputStream(new byte[0]));
                String host = u.getHost() == null ? "" : u.getHost();
                if (host.endsWith("digitaloceanspaces.com") && "GET".equals(req.getMethod())) return fetchWithCors(u.toString());
                return null;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                String host = req.getUrl().getHost() == null ? "" : req.getUrl().getHost();
                if (host.endsWith("thecoverproject.net") || host.endsWith("cloudflare.com") || host.equals("appassets.androidplatform.net")) return false;
                startActivity(new Intent(Intent.ACTION_VIEW, req.getUrl()));
                return true;
            }

            @Override
            public void onPageStarted(WebView view, String url, android.graphics.Bitmap icon) {
                if (!docStart && url != null && (url.contains("thecoverproject.net") || url.startsWith(LOCAL))) view.evaluateJavascript(injected, null);
            }
        });

        // lets the page's "choose a file" boxes work (restore a backup, shelf / barcode photos)
        web.setWebChromeClient(new WebChromeClient() {
            // the scan window's "Use camera": ask Android for the camera once, then let the page use it
            @Override
            public void onPermissionRequest(final PermissionRequest req) {
                runOnUiThread(() -> {
                    boolean wantsCam = false;
                    for (String r : req.getResources()) if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r)) wantsCam = true;
                    if (!wantsCam) { req.deny(); return; }
                    if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                        pendingCam = req;
                        requestPermissions(new String[]{ Manifest.permission.CAMERA }, CAM_REQ);
                    } else req.grant(new String[]{ PermissionRequest.RESOURCE_VIDEO_CAPTURE });
                });
            }
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                try { startActivityForResult(params.createIntent(), FILE_PICK); }
                catch (Exception e) { fileCb = null; cb.onReceiveValue(null); return false; }
                return true;
            }
        });

        if (saved != null) web.restoreState(saved);
        else web.loadUrl(SITE);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }

    /** Cover images live on a separate image server; fetch them here and let the page read them. */
    private WebResourceResponse fetchWithCors(String url) {
        try {
            HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
            c.setConnectTimeout(20000); c.setReadTimeout(90000);
            c.setRequestProperty("User-Agent", web.getSettings().getUserAgentString());
            c.setRequestProperty("Referer", SITE);
            int code = c.getResponseCode();
            String type = c.getContentType() == null ? "image/jpeg" : c.getContentType();
            java.util.Map<String, String> h = new java.util.HashMap<>();
            h.put("Access-Control-Allow-Origin", "*");
            h.put("Cache-Control", "max-age=86400");
            InputStream body = code >= 400 ? new ByteArrayInputStream(new byte[0]) : c.getInputStream();
            return new WebResourceResponse(type.split(";")[0], null, code, code >= 400 ? "Error" : "OK", h, body);
        } catch (Exception e) {
            return null;
        }
    }

    private static final int FILE_PICK = 4711, CAM_REQ = 4712;
    private PermissionRequest pendingCam;

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] res) {
        super.onRequestPermissionsResult(req, perms, res);
        if (req == CAM_REQ && pendingCam != null) {
            if (res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED) pendingCam.grant(new String[]{ PermissionRequest.RESOURCE_VIDEO_CAPTURE });
            else pendingCam.deny();
            pendingCam = null;
        }
    }
    private ValueCallback<Uri[]> fileCb;

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == FILE_PICK) {
            if (fileCb != null) fileCb.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data));
            fileCb = null;
            return;
        }
        super.onActivityResult(req, res, data);
    }

    private boolean shouldBlock(Uri u) {
        String host = u.getHost() == null ? "" : u.getHost().toLowerCase(Locale.ROOT);
        for (String h : AD_HOSTS) {
            if (h.endsWith(".") ? host.contains(h) : (host.equals(h) || host.endsWith("." + h))) return true;
        }
        String path = u.getPath() == null ? "" : u.getPath().toLowerCase(Locale.ROOT);
        // the app replaces the site's page, so the site's own (old, conflicting) scripts aren't needed
        return host.endsWith("thecoverproject.net") && path.endsWith(".js") && !path.startsWith("/cdn-cgi/");
    }

    private String readAsset(String name) {
        try (InputStream in = getAssets().open(name)) { return new String(readAll(in), StandardCharsets.UTF_8); }
        catch (Exception e) { return ""; }
    }

    private static byte[] readAll(InputStream in) throws java.io.IOException {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        byte[] buf = new byte[65536];
        int n;
        while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
        return b.toByteArray();
    }

    private static String clean(String s) {
        s = s == null ? "" : s.replaceAll("[<>:\"/\\\\|?*\\x00-\\x1f]", "").trim().replaceAll("[. ]+$", "");
        if (s.isEmpty() || s.equals(".") || s.equals("..")) s = "cover";
        return s.length() > 150 ? s.substring(0, 150) : s;
    }

    private static String mime(String name) {
        String n = name.toLowerCase(Locale.ROOT);
        if (n.endsWith(".png")) return "image/png";
        if (n.endsWith(".gif")) return "image/gif";
        if (n.endsWith(".webp")) return "image/webp";
        if (n.endsWith(".pdf")) return "application/pdf";
        if (n.endsWith(".txt")) return "text/plain";
        return "image/jpeg";
    }

    private File dir(String name) { File d = new File(getFilesDir(), name); d.mkdirs(); return d; }

    private static void write(File f, byte[] data) throws java.io.IOException {
        try (OutputStream o = new FileOutputStream(f)) { o.write(data); }
    }

    private static byte[] read(File f) throws java.io.IOException {
        try (InputStream in = new FileInputStream(f)) { return readAll(in); }
    }

    /** Save into the phone's Downloads/Game Covers/<folder>/ (shows up in Files / Downloads). */
    private String saveToDownloads(String folder, String name, byte[] data) throws Exception {
        String sub = Environment.DIRECTORY_DOWNLOADS + "/Game Covers" + (folder.isEmpty() ? "" : "/" + clean(folder));
        ContentValues v = new ContentValues();
        v.put(MediaStore.MediaColumns.DISPLAY_NAME, clean(name));
        v.put(MediaStore.MediaColumns.MIME_TYPE, mime(name));
        v.put(MediaStore.MediaColumns.RELATIVE_PATH, sub);
        ContentResolver r = getContentResolver();
        Uri uri = r.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
        if (uri == null) throw new Exception("could not create the file");
        try (OutputStream o = r.openOutputStream(uri)) { o.write(data); }
        return "Downloads/Game Covers/" + (folder.isEmpty() ? "" : clean(folder) + "/") + clean(name);
    }

    private class Bridge {
        @JavascriptInterface
        public void call(final int id, final String name, final String argsJson) {
            pool.execute(() -> {
                boolean ok = true;
                Object result;
                try { result = run(name, new JSONArray(argsJson)); }
                catch (Exception e) { ok = false; result = String.valueOf(e.getMessage()); }
                final String json = toJson(result);
                final boolean fok = ok;
                runOnUiThread(() -> web.evaluateJavascript("window.__cgDone && window.__cgDone(" + id + "," + fok + "," + JSONObject.quote(json) + ")", null));
            });
        }
    }

    private static String toJson(Object o) {
        if (o == null) return "null";
        if (o instanceof JSONObject || o instanceof JSONArray) return o.toString();
        if (o instanceof Boolean || o instanceof Number) return o.toString();
        return JSONObject.quote(o.toString());
    }

    private Object run(String name, JSONArray a) throws Exception {
        switch (name) {
            case "cgSave": {
                String fn = a.getString(1).toLowerCase(Locale.ROOT);
                if (!(fn.endsWith(".jpg") || fn.endsWith(".jpeg") || fn.endsWith(".png") || fn.endsWith(".gif") || fn.endsWith(".webp") || fn.endsWith(".pdf")))
                    throw new Exception("only image or PDF covers can be saved");
                return saveToDownloads(a.getString(0), a.getString(1), Base64.decode(a.getString(2), Base64.DEFAULT));
            }
            case "cgSaveText":
                return saveToDownloads("", a.getString(0), a.getString(1).getBytes(StandardCharsets.UTF_8));
            case "cgPrintPdf": {
                final String title = a.optString(0, "Game cover");
                final byte[] pdf = Base64.decode(a.getString(1), Base64.DEFAULT);
                final boolean land = a.optBoolean(2, true);
                final File f = new File(getCacheDir(), "print.pdf");
                try (FileOutputStream o = new FileOutputStream(f)) { o.write(pdf); }
                runOnUiThread(() -> {
                    PrintManager pm = (PrintManager) getSystemService(PRINT_SERVICE);
                    PrintAttributes attrs = new PrintAttributes.Builder()
                        .setMediaSize(land ? PrintAttributes.MediaSize.ISO_A4.asLandscape() : PrintAttributes.MediaSize.ISO_A4.asPortrait())
                        .setMinMargins(PrintAttributes.Margins.NO_MARGINS).build();
                    pm.print(title, new PrintDocumentAdapter() {
                        @Override public void onLayout(PrintAttributes o, PrintAttributes n, CancellationSignal c, LayoutResultCallback cb, android.os.Bundle e) {
                            if (c.isCanceled()) { cb.onLayoutCancelled(); return; }
                            cb.onLayoutFinished(new PrintDocumentInfo.Builder(title + ".pdf")
                                .setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT).setPageCount(1).build(), true);
                        }
                        @Override public void onWrite(PageRange[] pages, ParcelFileDescriptor dest, CancellationSignal c, WriteResultCallback cb) {
                            try (InputStream in = new FileInputStream(f); OutputStream out = new FileOutputStream(dest.getFileDescriptor())) {
                                byte[] buf = new byte[65536]; int n;
                                while ((n = in.read(buf)) > 0) { if (c.isCanceled()) { cb.onWriteCancelled(); return; } out.write(buf, 0, n); }
                                cb.onWriteFinished(new PageRange[]{ PageRange.ALL_PAGES });
                            } catch (Exception ex) { cb.onWriteFailed(ex.getMessage()); }
                        }
                    }, attrs);
                });
                return true;
            }
            case "cgPrint": {
                final String title = a.optString(0, "Game cover");
                final boolean land = a.optBoolean(1, true);
                runOnUiThread(() -> {
                    PrintManager pm = (PrintManager) getSystemService(PRINT_SERVICE);
                    PrintAttributes attrs = new PrintAttributes.Builder()
                        .setMediaSize(land ? PrintAttributes.MediaSize.ISO_A4.asLandscape() : PrintAttributes.MediaSize.ISO_A4.asPortrait())
                        .setMinMargins(PrintAttributes.Margins.NO_MARGINS).build();
                    pm.print(title, web.createPrintDocumentAdapter(title), attrs);
                });
                return true;
            }
            case "cgOpenFolder":
                runOnUiThread(() -> { try { startActivity(new Intent(DownloadManager.ACTION_VIEW_DOWNLOADS)); } catch (Exception ignored) { } });
                return true;
            case "cgOpenURL": {
                String u = a.getString(0);
                if (!u.startsWith("https://") && !u.startsWith("http://")) throw new Exception("only web links");
                runOnUiThread(() -> startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(u))));
                return true;
            }
            case "cgGo": {
                String where = a.optString(0);
                runOnUiThread(() -> web.loadUrl("offline".equals(where) ? LOCAL : SITE));
                return true;
            }
            case "cgCachePut":
                write(new File(dir("cache"), clean(a.getString(0)) + ".json"), a.getString(1).getBytes(StandardCharsets.UTF_8));
                return true;
            case "cgCacheGet": {
                File f = new File(dir("cache"), clean(a.getString(0)) + ".json");
                return f.exists() ? new String(read(f), StandardCharsets.UTF_8) : "";
            }
            case "cgHttpGet": {
                String u = a.getString(0);
                boolean page = u.endsWith("#cgpage");
                if (page) u = u.substring(0, u.length() - 7);
                if (!u.startsWith("https://") && !u.startsWith("http://")) throw new Exception("bad link");
                HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection();
                c.setConnectTimeout(20000); c.setReadTimeout(90000);
                c.setRequestProperty("User-Agent", web.getSettings().getUserAgentString());
                c.setRequestProperty("Referer", SITE);
                int code = c.getResponseCode();
                if (code != 200) throw new Exception("HTTP " + code);
                String type = c.getContentType() == null ? "" : c.getContentType();
                if (type.contains("text/html") && !page) throw new Exception("not a file");
                byte[] data;
                try (InputStream in = c.getInputStream()) { data = readAll(in); }
                JSONObject o = new JSONObject();
                o.put("b64", Base64.encodeToString(data, Base64.NO_WRAP));
                o.put("type", type);
                o.put("final", c.getURL().toString());
                return o;
            }
            case "cgOfflineStore": {
                String platform = clean(a.getString(0)), gameId = a.getString(1), title = a.getString(2), label = a.getString(3), idx = clean(a.getString(4));
                String ext = a.getString(5).toLowerCase(Locale.ROOT).replace(".", "");
                File pd = new File(dir("offline"), platform); pd.mkdirs();
                String file = platform + "/" + clean(gameId) + "_" + idx + "." + ext;
                write(new File(dir("offline"), file), Base64.decode(a.getString(6), Base64.DEFAULT));
                synchronized (indexLock) {
                    File ixf = new File(dir("offline"), "index.json");
                    JSONObject ix = ixf.exists() ? new JSONObject(new String(read(ixf), StandardCharsets.UTF_8)) : new JSONObject();
                    String key = platform + ":" + gameId;
                    JSONObject g = ix.optJSONObject(key);
                    if (g == null) { g = new JSONObject(); g.put("t", title); g.put("p", a.getString(0)); g.put("covers", new JSONArray()); ix.put(key, g); }
                    JSONArray covers = g.getJSONArray("covers");
                    boolean found = false;
                    for (int i = 0; i < covers.length(); i++) if (file.equals(covers.getJSONObject(i).optString("file"))) found = true;
                    if (!found) { JSONObject cv = new JSONObject(); cv.put("file", file); cv.put("label", label); covers.put(cv); }
                    write(ixf, ix.toString().getBytes(StandardCharsets.UTF_8));
                }
                return file;
            }
            case "cgOfflineIndex": {
                File ixf = new File(dir("offline"), "index.json");
                return ixf.exists() ? new String(read(ixf), StandardCharsets.UTF_8) : "{}";
            }
            case "cgOfflineRead": {
                File f = new File(dir("offline"), a.getString(0));
                if (!f.getCanonicalPath().startsWith(dir("offline").getCanonicalPath())) throw new Exception("bad file");
                return Base64.encodeToString(read(f), Base64.NO_WRAP);
            }
            case "cgOfflineExport": {
                File f = new File(dir("offline"), a.getString(0));
                if (!f.getCanonicalPath().startsWith(dir("offline").getCanonicalPath())) throw new Exception("bad file");
                String ext = f.getName().substring(f.getName().lastIndexOf('.'));
                return saveToDownloads(a.getString(1), clean(a.getString(2)) + ext, read(f));
            }
            case "cgLogoSave": {
                String n = System.currentTimeMillis() + "_" + clean(a.getString(0)) + ".png";
                write(new File(dir("logos"), n), Base64.decode(a.getString(1), Base64.DEFAULT));
                return n;
            }
            case "cgLogoList": {
                String[] names = dir("logos").list();
                JSONArray out = new JSONArray();
                if (names != null) { Arrays.sort(names); for (int i = names.length - 1; i >= 0; i--) if (names[i].endsWith(".png")) out.put(names[i]); }
                return out;
            }
            case "cgLogoRead":
                return Base64.encodeToString(read(new File(dir("logos"), clean(a.getString(0)))), Base64.NO_WRAP);
            case "cgLogoDelete":
                return new File(dir("logos"), clean(a.getString(0))).delete();
        }
        throw new Exception("unknown: " + name);
    }
}
