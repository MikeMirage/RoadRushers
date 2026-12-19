package dev.pocketracingleague.offline;

import android.app.Activity;
import android.os.Bundle;
import android.content.res.AssetFileDescriptor;
import android.webkit.*;
import java.io.*;
import java.net.URI;
import java.net.URLConnection;
import java.util.*;

/** Debug-only, dependency-free host. No INTERNET permission or JavaScript bridge. */
public final class MainActivity extends Activity {
    private WebView web;
    private static final String ORIGIN = "https://appassets.androidplatform.net/";

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = new WebView(this);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return serve(request);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return assetPath(request.getUrl().toString()) == null;
            }
        });
        android.widget.FrameLayout container = new android.widget.FrameLayout(this);
        container.addView(web, new android.widget.FrameLayout.LayoutParams(-1, -1));
        setContentView(container);
        // System bars remain visible in this prototype so touch controls avoid their insets.
        container.setOnApplyWindowInsetsListener((view, insets) -> {
            if (android.os.Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets bars = insets.getInsets(android.view.WindowInsets.Type.systemBars()
                    | android.view.WindowInsets.Type.displayCutout());
                container.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            } else container.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets;
        });
        container.requestApplyInsets();
        if (android.os.Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
            android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::onBackPressed);
        web.loadUrl(ORIGIN + "index.html");
    }

    static String assetPath(String url) {
        try {
            URI uri = new URI(url);
            if (!"https".equals(uri.getScheme()) || !"appassets.androidplatform.net".equals(uri.getHost())
                || uri.getPort() != -1 || uri.getUserInfo() != null) return null;
            String path = uri.getPath();
            if (path == null || !path.startsWith("/") || path.contains("\\") || path.indexOf(0) >= 0) return null;
            for (String part : path.split("/")) if (part.equals(".") || part.equals("..")) return null;
            return path.equals("/") ? "index.html" : path.substring(1);
        } catch (Exception error) { return null; }
    }

    static long[] range(String header, long length) {
        if (header == null) return new long[]{0, length - 1};
        if (!header.matches("bytes=[0-9]*-[0-9]*")) return null;
        String[] ends = header.substring(6).split("-", -1);
        try {
            if (length == 0 || ends[0].isEmpty() && ends[1].isEmpty()) return null;
            long start, end;
            if (ends[0].isEmpty()) {
                long count = Long.parseLong(ends[1]);
                if (count <= 0) return null;
                start = Math.max(0, length - count); end = length - 1;
            } else {
                start = Long.parseLong(ends[0]);
                end = ends[1].isEmpty() ? length - 1 : Math.min(length - 1, Long.parseLong(ends[1]));
            }
            return start < 0 || start >= length || end < start ? null : new long[]{start, end};
        } catch (NumberFormatException error) { return null; }
    }

    private static WebResourceResponse response(int code, String reason, Map<String,String> headers, String mime, InputStream body) {
        return new WebResourceResponse(mime, null, code, reason, headers, body);
    }

    private WebResourceResponse serve(WebResourceRequest request) {
        String path = assetPath(request.getUrl().toString());
        if (path == null || !(request.getMethod().equals("GET") || request.getMethod().equals("HEAD")))
            return response(403, "Forbidden", Collections.emptyMap(), "text/plain", null);
        try {
            // Assets are stored without ZIP compression: random-access music ranges do not inflate whole files.
            AssetFileDescriptor descriptor = getAssets().openFd(path);
            long length = descriptor.getLength();
            String requestedRange = null;
            for (Map.Entry<String,String> h : request.getRequestHeaders().entrySet())
                if (h.getKey().equalsIgnoreCase("Range")) requestedRange = h.getValue();
            long[] bounds = range(requestedRange, length);
            if (bounds == null) {
                descriptor.close();
                return response(416, "Range Not Satisfiable", Collections.singletonMap("Content-Range", "bytes */" + length), "text/plain", null);
            }
            long count = Math.max(0, bounds[1] - bounds[0] + 1);
            Map<String,String> headers = new HashMap<>();
            headers.put("Content-Length", Long.toString(count));
            headers.put("Accept-Ranges", "bytes");
            headers.put("X-Content-Type-Options", "nosniff");
            if (requestedRange != null) headers.put("Content-Range", "bytes " + bounds[0] + "-" + bounds[1] + "/" + length);
            String mime = URLConnection.guessContentTypeFromName(path);
            if (path.endsWith(".js") || path.endsWith(".mjs")) mime = "text/javascript";
            if (path.endsWith(".css")) mime = "text/css";
            if (path.endsWith(".json")) mime = "application/json";
            if (path.endsWith(".wasm")) mime = "application/wasm";
            if (path.endsWith(".mp3")) mime = "audio/mpeg";
            if (path.endsWith(".wav")) mime = "audio/wav";
            if (mime == null) mime = "application/octet-stream";
            InputStream body = null;
            if (request.getMethod().equals("HEAD")) descriptor.close();
            else {
                InputStream stream = descriptor.createInputStream();
                long remaining = bounds[0];
                while (remaining > 0) {
                    long skipped = stream.skip(remaining);
                    if (skipped == 0) { if (stream.read() == -1) throw new EOFException(); skipped = 1; }
                    remaining -= skipped;
                }
                body = new LimitedStream(stream, count);
            }
            return response(requestedRange == null ? 200 : 206, requestedRange == null ? "OK" : "Partial Content", headers, mime, body);
        } catch (IOException error) {
            return response(404, "Not Found", Collections.emptyMap(), "text/plain", null);
        }
    }

    static final class LimitedStream extends FilterInputStream {
        private long remaining;
        LimitedStream(InputStream stream, long count) { super(stream); remaining = count; }
        @Override public int read() throws IOException {
            if (remaining == 0) return -1;
            int value = in.read(); if (value != -1) remaining--; return value;
        }
        @Override public int read(byte[] bytes, int offset, int length) throws IOException {
            if (length == 0) return 0;
            if (remaining == 0) return -1;
            int count = in.read(bytes, offset, (int)Math.min(length, remaining));
            if (count > 0) remaining -= count; return count;
        }
        @Override public long skip(long count) throws IOException {
            long skipped = in.skip(Math.min(Math.max(0, count), remaining)); remaining -= skipped; return skipped;
        }
        @Override public int available() throws IOException { return (int)Math.min(remaining, in.available()); }
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true}));window.dispatchEvent(new KeyboardEvent('keyup',{key:'Escape',code:'Escape',bubbles:true}));", null);
    }
    @Override protected void onPause() { web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
