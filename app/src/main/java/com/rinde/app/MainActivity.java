package com.rinde.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.content.Context;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.os.Build;
import android.webkit.JavascriptInterface;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.MimeTypeMap;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebChromeClient;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Locale;

/**
 * Rinde: muestra la app web (carpeta assets) dentro de un WebView.
 *
 * - Los archivos de la app se sirven desde assets; las consultas HTTPS externas se permiten.
 * - JavaScript, almacenamiento local, selector de archivos y puente de recordatorios activados.
 * - El botón "atrás" llama a window.atras(); si devuelve false, se sale de la app.
 *
 * La app se carga desde https://appassets.androidplatform.net/ (dirección ficticia que
 * esta clase atiende localmente). El localStorage queda ligado a esa dirección: no la cambies,
 * porque los datos guardados quedarían inaccesibles.
 */
public class MainActivity extends Activity {

    private static final String HOST = "appassets.androidplatform.net";
    private static final String INICIO = "https://" + HOST + "/index.html";

    private WebView web;
    private ValueCallback<Uri[]> filePathCallback;
    private static final int FILE_CHOOSER_REQUEST = 4102;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#F1F2F8"));

        WebSettings ajustes = web.getSettings();
        ajustes.setJavaScriptEnabled(true);
        ajustes.setDomStorageEnabled(true);
        ajustes.setAllowFileAccess(false);
        ajustes.setAllowContentAccess(true);
        ajustes.setSupportZoom(false);
        ajustes.setBuiltInZoomControls(false);

        crearCanalNotificaciones();
        web.addJavascriptInterface(new RindeBridge(this), "RindeNative");
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (filePathCallback != null) filePathCallback.onReceiveValue(null);
                filePathCallback = callback;
                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"application/pdf", "image/*"});
                intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                try {
                    startActivityForResult(Intent.createChooser(intent, "Seleccionar PDF o fotos"), FILE_CHOOSER_REQUEST);
                    return true;
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
            }
        });

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (HOST.equals(request.getUrl().getHost())) return servir(request.getUrl());
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (HOST.equals(request.getUrl().getHost())) return false;
                try {
                    Intent externo = new Intent(Intent.ACTION_VIEW, request.getUrl());
                    startActivity(externo);
                } catch (Exception ignored) { }
                return true;
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                // Si el proceso del WebView se cae, se arma uno nuevo (los datos están en localStorage).
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        recreate();
                    }
                });
                return true;
            }
        });

        setContentView(web);
        web.loadUrl(INICIO);
    }

    /** Atiende los pedidos del WebView leyendo los archivos de assets. */
    private WebResourceResponse servir(Uri uri) {
        if (!"https".equals(uri.getScheme()) || !HOST.equals(uri.getHost())) {
            return respuesta(403, "Forbidden");
        }
        String ruta = uri.getPath();
        if (ruta == null || ruta.length() <= 1) {
            ruta = "/index.html";
        }
        ruta = ruta.substring(1);
        if (ruta.contains("..")) {
            return respuesta(404, "Not Found");
        }
        try {
            InputStream datos = getAssets().open(ruta);
            String tipo = tipoMime(ruta);
            return new WebResourceResponse(tipo, esTexto(tipo) ? "UTF-8" : null, datos);
        } catch (IOException e) {
            return respuesta(404, "Not Found");
        }
    }

    private static WebResourceResponse respuesta(int codigo, String motivo) {
        return new WebResourceResponse("text/plain", "UTF-8", codigo, motivo,
                new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
    }

    private static boolean esTexto(String tipo) {
        return tipo.startsWith("text/") || tipo.equals("application/json") || tipo.equals("image/svg+xml");
    }

    private static String tipoMime(String ruta) {
        String ext = "";
        int punto = ruta.lastIndexOf('.');
        if (punto >= 0) {
            ext = ruta.substring(punto + 1).toLowerCase(Locale.ROOT);
        }
        switch (ext) {
            case "html":
            case "htm":
                return "text/html";
            case "js":
            case "mjs":
                return "text/javascript";
            case "css":
                return "text/css";
            case "json":
            case "webmanifest":
                return "application/json";
            case "txt":
                return "text/plain";
            case "svg":
                return "image/svg+xml";
            case "png":
                return "image/png";
            case "jpg":
            case "jpeg":
                return "image/jpeg";
            case "webp":
                return "image/webp";
            case "gif":
                return "image/gif";
            case "ico":
                return "image/x-icon";
            case "ttf":
                return "font/ttf";
            case "otf":
                return "font/otf";
            case "woff":
                return "font/woff";
            case "woff2":
                return "font/woff2";
            default:
                String tipo = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
                return tipo != null ? tipo : "application/octet-stream";
        }
    }

    private void crearCanalNotificaciones() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel("rinde_promos", "Recordatorios de Rinde", NotificationManager.IMPORTANCE_DEFAULT);
            channel.setDescription("Recordatorios para revisar promociones de tus tarjetas");
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) manager.createNotificationChannel(channel);
        }
    }

    public static class RindeBridge {
        private final MainActivity activity;
        RindeBridge(MainActivity activity) { this.activity = activity; }

        @JavascriptInterface
        public void setWeeklyReminder(boolean enabled) {
            activity.runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= 33 && activity.checkSelfPermission("android.permission.POST_NOTIFICATIONS") != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                    activity.requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 4103);
                }
                Intent intent = new Intent(activity, PromoReminderReceiver.class);
                PendingIntent pending = PendingIntent.getBroadcast(activity, 4104, intent,
                        PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));
                AlarmManager alarm = (AlarmManager) activity.getSystemService(Context.ALARM_SERVICE);
                if (alarm == null) return;
                if (enabled) {
                    long first = System.currentTimeMillis() + 7L * 24L * 60L * 60L * 1000L;
                    alarm.setInexactRepeating(AlarmManager.RTC_WAKEUP, first, 7L * 24L * 60L * 60L * 1000L, pending);
                } else {
                    alarm.cancel(pending);
                    pending.cancel();
                }
            });
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER_REQUEST && filePathCallback != null) {
            Uri[] results = null;
            if (resultCode == Activity.RESULT_OK && data != null) {
                if (data.getClipData() != null) {
                    int count = data.getClipData().getItemCount();
                    results = new Uri[count];
                    for (int i = 0; i < count; i++) results[i] = data.getClipData().getItemAt(i).getUri();
                } else if (data.getData() != null) {
                    results = new Uri[]{data.getData()};
                }
            }
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
        }
    }

    /** Botón "atrás": primero se lo ofrece a la app; si no lo usa, se cierra. */
    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        if (web == null) {
            finish();
            return;
        }
        web.evaluateJavascript(
                "(function(){try{return typeof window.atras==='function'?window.atras()!==false:false;}catch(e){return false;}})()",
                new ValueCallback<String>() {
                    @Override
                    public void onReceiveValue(String valor) {
                        if (!"true".equals(valor)) {
                            finish();
                        }
                    }
                });
    }

    @Override
    protected void onPause() {
        if (web != null) {
            web.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) {
            web.onResume();
        }
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            ViewGroup padre = (ViewGroup) web.getParent();
            if (padre != null) {
                padre.removeView(web);
            }
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
