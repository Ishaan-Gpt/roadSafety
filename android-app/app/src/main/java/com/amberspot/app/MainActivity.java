package com.amberspot.app;

import android.Manifest;
import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyInfo;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ServiceWorkerClient;
import android.webkit.ServiceWorkerController;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.KeyPairGenerator;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.Signature;
import java.security.spec.ECGenParameterSpec;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONObject;

/**
 * The Amber Spot app. The pages are the same files as the website, packed inside, so everything opens with no signal.
 * What the phone adds: the light sensor, GPS with its own clock, a warning when the position is faked, and a signing key
 * that is made in the phone's own key store and cannot be copied out of it.
 */
public class MainActivity extends Activity implements SensorEventListener, LocationListener {
  private static final String HOST = "app.amberspot.invalid", HOME = "https://" + HOST + "/camera.html", KEY = "amber-proof";
  private WebView web;
  private volatile Float lux;
  private volatile Location place;
  private ValueCallback<Uri[]> picking;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    getWindow().setStatusBarColor(Color.WHITE);
    web = new WebView(this);
    setContentView(web);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    web.addJavascriptInterface(new Phone(), "AmberPhone");
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return packed(r.getUrl()); }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { // only our own pages may open in here, because only they may use the phone's key
        if (HOST.equals(r.getUrl().getHost())) return false;
        String kind = r.getUrl().getScheme();
        if ("https".equals(kind) || "http".equals(kind)) try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (Exception e) { /* no browser on this phone */ }
        return true;
      }
      @Override public boolean onRenderProcessGone(WebView v, android.webkit.RenderProcessGoneDetail d) { // the page's own process stopped, often for lack of memory: open the app again instead of closing it
        ((android.view.ViewGroup) v.getParent()).removeView(v);
        v.destroy();
        android.widget.Button again = new android.widget.Button(MainActivity.this);
        again.setText("The page stopped. Open it again");
        again.setOnClickListener((x) -> recreate());
        setContentView(again);
        return true;
      }
      @Override public void onPageFinished(WebView v, String url) { v.evaluateJavascript(SAVE, null); }
    });
    ServiceWorkerController.getInstance().setServiceWorkerClient(new ServiceWorkerClient() { @Override public WebResourceResponse shouldInterceptRequest(WebResourceRequest r) { return packed(r.getUrl()); } });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public void onPermissionRequest(PermissionRequest r) {
        runOnUiThread(() -> { boolean ours = HOST.equals(r.getOrigin().getHost()) && may(Manifest.permission.CAMERA); if (ours && r.getResources().length == 1 && PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r.getResources()[0])) r.grant(r.getResources()); else r.deny(); });
      }
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> done, FileChooserParams p) {
        if (picking != null) picking.onReceiveValue(null);
        picking = done;
        try { startActivityForResult(p.createIntent(), 2); } catch (Exception e) { picking = null; done.onReceiveValue(null); }
        return true;
      }
    });
    if (may(Manifest.permission.CAMERA) && may(Manifest.permission.ACCESS_FINE_LOCATION)) web.loadUrl(HOME);
    else requestPermissions(new String[] { Manifest.permission.CAMERA, Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }, 1);
  }
  private boolean may(String what) { return checkSelfPermission(what) == PackageManager.PERMISSION_GRANTED; }
  @Override public void onRequestPermissionsResult(int code, String[] names, int[] given) { sense(); web.loadUrl(HOME); } // with a "no" the app still opens: the demo picture and the checks work
  @Override protected void onActivityResult(int code, int result, Intent data) { if (code == 2 && picking != null) { picking.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data)); picking = null; } }
  @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }

  // ---- the pages, read from inside the app
  private WebResourceResponse packed(Uri u) {
    if (!HOST.equals(u.getHost())) return null;
    String p = u.getPath() == null || "/".equals(u.getPath()) ? "index.html" : u.getPath().substring(1);
    Map<String, String> head = new HashMap<>();
    head.put("Cache-Control", "no-store");
    try {
      if (p.contains("..")) throw new IOException("no");
      return new WebResourceResponse(type(p), text(p) ? "utf-8" : null, 200, "OK", head, getAssets().open("site/" + p));
    } catch (IOException e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", head, new ByteArrayInputStream("Not in the app".getBytes(StandardCharsets.UTF_8))); }
  }
  private static boolean text(String p) { return p.matches(".*\\.(html|css|js|mjs|json|svg|txt|webmanifest)$"); }
  private static String type(String p) {
    String e = p.substring(p.lastIndexOf('.') + 1);
    switch (e) {
      case "html": return "text/html"; case "css": return "text/css"; case "js": case "mjs": return "text/javascript"; case "json": case "webmanifest": return "application/json";
      case "svg": return "image/svg+xml"; case "png": return "image/png"; case "jpg": return "image/jpeg"; case "webp": return "image/webp"; case "woff2": return "font/woff2"; case "wasm": return "application/wasm"; case "txt": return "text/plain"; default: return "application/octet-stream";
    }
  }
  // A page saves a file by clicking a link to a blob, which a WebView ignores. This hands those files to the share sheet instead.
  private static final String SAVE = "(()=>{if(window.amberSave)return;window.amberSave=1;const old=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download&&this.href.startsWith('blob:')){fetch(this.href).then(r=>r.blob()).then(b=>{const f=new FileReader();f.onload=()=>AmberPhone.save(f.result.split(',')[1],this.download);f.readAsDataURL(b)})}else old.call(this)}})()";

  // ---- what the phone knows
  private void sense() {
    SensorManager m = getSystemService(SensorManager.class);
    Sensor light = m.getDefaultSensor(Sensor.TYPE_LIGHT);
    m.unregisterListener(this);
    if (light != null) m.registerListener(this, light, SensorManager.SENSOR_DELAY_NORMAL);
    if (!may(Manifest.permission.ACCESS_FINE_LOCATION)) return;
    LocationManager l = getSystemService(LocationManager.class);
    l.removeUpdates(this);
    for (String by : new String[] { LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER }) try { if (l.getAllProviders().contains(by)) l.requestLocationUpdates(by, 1000, 0, this); } catch (SecurityException e) { /* the page then says the place is not known */ }
  }
  @Override protected void onResume() { super.onResume(); web.onResume(); sense(); }
  @Override protected void onPause() { getSystemService(SensorManager.class).unregisterListener(this); getSystemService(LocationManager.class).removeUpdates(this); web.onPause(); super.onPause(); }
  @Override public void onSensorChanged(SensorEvent e) { lux = e.values[0]; }
  @Override public void onAccuracyChanged(Sensor s, int n) { }
  @Override public void onLocationChanged(Location l) { Location had = place; if (had == null || l.getAccuracy() <= had.getAccuracy() || l.getElapsedRealtimeNanos() - had.getElapsedRealtimeNanos() > 15_000_000_000L) place = l; }
  @Override public void onProviderEnabled(String by) { }
  @Override public void onProviderDisabled(String by) { }

  private PrivateKey key() throws Exception {
    KeyStore box = KeyStore.getInstance("AndroidKeyStore");
    box.load(null);
    if (!box.containsAlias(KEY)) try { make(true); } catch (Exception noSafeChip) { make(false); }
    return (PrivateKey) box.getKey(KEY, null);
  }
  private void make(boolean chip) throws Exception {
    KeyPairGenerator g = KeyPairGenerator.getInstance(KeyProperties.KEY_ALGORITHM_EC, "AndroidKeyStore");
    g.initialize(new KeyGenParameterSpec.Builder(KEY, KeyProperties.PURPOSE_SIGN).setAlgorithmParameterSpec(new ECGenParameterSpec("secp256r1")).setDigests(KeyProperties.DIGEST_SHA256).setIsStrongBoxBacked(chip).build());
    g.generateKeyPair();
  }

  /** The only things a page can ask of the phone. */
  private class Phone {
    @JavascriptInterface public String facts() {
      JSONObject o = new JSONObject();
      try {
        if (lux != null) o.put("lux", (double) lux);
        Location l = place;
        if (l != null) { o.put("lat", l.getLatitude()); o.put("lon", l.getLongitude()); o.put("within", (double) l.getAccuracy()); o.put("mock", l.isFromMockProvider()); if (LocationManager.GPS_PROVIDER.equals(l.getProvider())) o.put("gpsTime", l.getTime() + (android.os.SystemClock.elapsedRealtimeNanos() - l.getElapsedRealtimeNanos()) / 1_000_000L); }
      } catch (Exception e) { /* a missing fact is left out */ }
      return o.toString();
    }
    @JavascriptInterface public synchronized String sign(String text) {
      JSONObject o = new JSONObject();
      try {
        PrivateKey k = key();
        Signature s = Signature.getInstance("SHA256withECDSA");
        s.initSign(k);
        s.update(text.getBytes(StandardCharsets.UTF_8));
        o.put("sig", Base64.encodeToString(s.sign(), Base64.NO_WRAP));
        KeyStore box = KeyStore.getInstance("AndroidKeyStore");
        box.load(null);
        o.put("key", Base64.encodeToString(box.getCertificate(KEY).getPublicKey().getEncoded(), Base64.NO_WRAP));
        o.put("chip", KeyFactory.getInstance(k.getAlgorithm(), "AndroidKeyStore").getKeySpec(k, KeyInfo.class).isInsideSecureHardware());
      } catch (Exception e) { try { o.put("error", "The phone could not sign the photo."); } catch (Exception never) { /* a plain text always fits */ } }
      return o.toString();
    }
    @JavascriptInterface public void save(String data, String name) {
      try {
        String safe = name.replaceAll("[^A-Za-z0-9._-]", "-"), type = safe.endsWith(".jpg") ? "image/jpeg" : safe.endsWith(".json") ? "application/json" : "application/octet-stream";
        ContentValues v = new ContentValues();
        v.put(MediaStore.MediaColumns.DISPLAY_NAME, safe);
        v.put(MediaStore.MediaColumns.MIME_TYPE, type);
        v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Amber Spot");
        Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
        try (OutputStream out = getContentResolver().openOutputStream(u)) { out.write(Base64.decode(data, Base64.DEFAULT)); }
        // sent as a file, because a picture sent as a picture is often squeezed on the way, and that breaks the seal
        Intent send = new Intent(Intent.ACTION_SEND).setType(type.equals("image/jpeg") ? "application/octet-stream" : type).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        runOnUiThread(() -> startActivity(Intent.createChooser(send, "Send")));
      } catch (Exception e) { runOnUiThread(() -> android.widget.Toast.makeText(MainActivity.this, "The file could not be saved.", android.widget.Toast.LENGTH_LONG).show()); }
    }
  }
}
