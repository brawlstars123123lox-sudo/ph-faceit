package ph.hub.app;

import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

public class MainActivity extends Activity {
    private static final String SITE = "https://brawlstars123123lox-sudo.github.io/ph-faceit/";
    private WebView web;
    private ValueCallback<Uri[]> fileCb;
    private long lastBack = 0;

    private static final String SHIM =
        "(function(){if(window.__phAppShim)return;window.__phAppShim=1;window.PH_APP=true;" +
        "try{document.body.classList.add('ph-app');var b=document.getElementById('ilBtn');if(b)b.remove();}catch(e){}" +
        "document.addEventListener('click',function(e){" +
        "var a=e.target.closest&&e.target.closest('a[download]');if(!a)return;var h=a.href||'';" +
        "if(!/^(blob:|data:)/.test(h))return;e.preventDefault();var name=a.download||'ph-hub-file';" +
        "function send(b64,mime){try{PHApp.saveFile(name,b64,mime);}catch(err){}}" +
        "if(h.indexOf('data:')===0){var m=h.match(/^data:([^;]+);base64,(.*)$/);if(m)send(m[2],m[1]);return;}" +
        "fetch(h).then(function(r){return r.blob();}).then(function(b){var fr=new FileReader();" +
        "fr.onload=function(){var s=String(fr.result);send(s.split(',')[1]||'',b.type||'application/octet-stream');};" +
        "fr.readAsDataURL(b);});},true);})();";

    @Override protected void onCreate(Bundle s) {
        super.onCreate(s);
        web = new WebView(this);
        setContentView(web);
        WebSettings st = web.getSettings();
        st.setJavaScriptEnabled(true);
        st.setDomStorageEnabled(true);
        st.setDatabaseEnabled(true);
        st.setMediaPlaybackRequiresUserGesture(false);
        st.setCacheMode(WebSettings.LOAD_DEFAULT);
        st.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        st.setUserAgentString(st.getUserAgentString() + " PHHubApp/1.0");
        st.setSupportZoom(false);
        st.setTextZoom(100);
        CookieManager.getInstance().setAcceptCookie(true);
        web.addJavascriptInterface(new Bridge(), "PHApp");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                String u = r.getUrl().toString();
                if (u.startsWith("tg:") || u.contains("t.me/") || u.contains("telegram.me/") || u.startsWith("mailto:")) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(u))); } catch (Exception ignored) {}
                    return true;
                }
                return false;
            }
            @Override public void onPageFinished(WebView v, String u) {
                if (u != null && u.startsWith("http")) v.evaluateJavascript(SHIM, null);
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) v.loadUrl("file:///android_asset/offline.html");
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                try { startActivityForResult(Intent.createChooser(p.createIntent(), "Выбери файл"), 1); }
                catch (Exception e) { fileCb = null; return false; }
                return true;
            }
        });
        web.setDownloadListener((url, ua, cd, mime, len) -> {
            try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); }
            catch (Exception e) { toast("Не удалось открыть ссылку"); }
        });
        web.loadUrl(SITE);
    }

    @Override protected void onActivityResult(int req, int res, Intent data) {
        if (req == 1 && fileCb != null) {
            fileCb.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data));
            fileCb = null;
        }
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript(
            "(function(){var m=document.querySelector('.modal.on,#ilScrim.on,#nyPanel.open');" +
            "if(m){m.classList.remove('on');m.classList.remove('open');return '1';}return '0';})()",
            v -> {
                if (!"\"1\"".equals(v) && web.canGoBack()) { web.goBack(); return; }
                if (System.currentTimeMillis() - lastBack < 2000) finish();
                else { lastBack = System.currentTimeMillis(); toast("Нажми ещё раз, чтобы выйти"); }
            });
    }

    private void toast(final String t) { runOnUiThread(() -> Toast.makeText(this, t, Toast.LENGTH_SHORT).show()); }

    class Bridge {
        @JavascriptInterface public void reload() { runOnUiThread(() -> web.loadUrl(SITE)); }
        @JavascriptInterface public void saveFile(String name, String b64, String mime) {
            try {
                byte[] data = Base64.decode(b64, Base64.DEFAULT);
                String clean = name.replaceAll("[\\\\/:*?\"<>|]", "_");
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues cv = new ContentValues();
                    cv.put(MediaStore.Downloads.DISPLAY_NAME, clean);
                    cv.put(MediaStore.Downloads.MIME_TYPE, mime);
                    Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                    if (uri == null) throw new Exception("store");
                    try (OutputStream os = getContentResolver().openOutputStream(uri)) { os.write(data); }
                } else {
                    File dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                    dir.mkdirs();
                    try (FileOutputStream os = new FileOutputStream(new File(dir, clean))) { os.write(data); }
                }
                toast("Сохранено в Загрузки: " + clean);
            } catch (Exception e) { toast("Не удалось сохранить файл"); }
        }
    }
}
