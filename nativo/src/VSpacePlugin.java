package tech.vetorial.vspace;

import android.Manifest;
import android.app.Activity;
import android.app.role.RoleManager;
import android.content.BroadcastReceiver;
import android.content.ContentUris;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.Drawable;
import android.database.Cursor;
import android.content.ComponentName;
import android.media.AudioManager;
import android.media.MediaMetadata;
import android.media.session.MediaController;
import android.media.session.MediaSessionManager;
import android.media.session.PlaybackState;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Build;
import android.os.BatteryManager;
import android.provider.CalendarContract;
import android.provider.Settings;
import android.util.Base64;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.getcapacitor.PermissionState;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** A ponte do V-Space com o Android: apps instalados, abrir, desinstalar, launcher padrão e backup em arquivo. */
@CapacitorPlugin(name = "VetorialHome", permissions = { @Permission(strings = { Manifest.permission.READ_CALENDAR }, alias = "agenda"), @Permission(strings = { Manifest.permission.READ_CONTACTS }, alias = "contatos") })
public class VSpacePlugin extends Plugin {
    private final ExecutorService fundo = Executors.newSingleThreadExecutor();
    private BroadcastReceiver observador;
    private static final int LADO_ICONE = 108;

    @Override
    public void load() {
        observador = new BroadcastReceiver() {
            @Override public void onReceive(Context c, Intent i) { notifyListeners("appsMudaram", new JSObject()); }
        };
        IntentFilter f = new IntentFilter();
        f.addAction(Intent.ACTION_PACKAGE_ADDED);
        f.addAction(Intent.ACTION_PACKAGE_REMOVED);
        f.addAction(Intent.ACTION_PACKAGE_REPLACED);
        f.addDataScheme("package");
        getContext().registerReceiver(observador, f);
    }

    @Override
    protected void handleOnDestroy() {
        try { if (observador != null) getContext().unregisterReceiver(observador); } catch (Exception ignora) { }
        fundo.shutdownNow();
    }

    private static String icone(Drawable d) {
        try {
            Bitmap b = Bitmap.createBitmap(LADO_ICONE, LADO_ICONE, Bitmap.Config.ARGB_8888);
            Canvas c = new Canvas(b);
            d.setBounds(0, 0, LADO_ICONE, LADO_ICONE);
            d.draw(c);
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            b.compress(Bitmap.CompressFormat.PNG, 100, o);
            return Base64.encodeToString(o.toByteArray(), Base64.NO_WRAP);
        } catch (Exception e) { return null; }
    }

    @PluginMethod
    public void listarApps(final PluginCall call) {
        fundo.execute(() -> {
            try {
                PackageManager pm = getContext().getPackageManager();
                Intent q = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
                List<ResolveInfo> lista = pm.queryIntentActivities(q, 0);
                JSArray apps = new JSArray();
                java.util.HashSet<String> vistos = new java.util.HashSet<>();
                for (ResolveInfo r : lista) {
                    String pacote = r.activityInfo.packageName;
                    if (pacote.equals(getContext().getPackageName()) || !vistos.add(pacote)) continue;
                    JSObject a = new JSObject();
                    a.put("pacote", pacote);
                    a.put("nome", String.valueOf(r.loadLabel(pm)));
                    try { a.put("instalado", pm.getPackageInfo(pacote, 0).firstInstallTime); } catch (Exception ignora) { }
                    String ic = icone(r.loadIcon(pm));
                    if (ic != null) a.put("icone", ic);
                    apps.put(a);
                }
                JSObject res = new JSObject();
                res.put("apps", apps);
                call.resolve(res);
            } catch (Exception e) { call.reject("Não consegui listar os apps: " + e.getMessage()); }
        });
    }

    // Super ilha (Fase 1): com o Marvin instalado, a ilha da home abre a janela dele.
    // REGRA DE SEGURANÇA: aqui só se ABRE o Marvin — nunca vai texto/comando no Intent (sem extras),
    // porque outro app poderia mandar "apaga…". Quem ouve, confirma e executa é o Marvin.
    private static final String PACOTE_MARVIN = "tech.vetorial.marvin";
    private static final String JANELA_MARVIN = "tech.vetorial.marvin.PopupActivity";
    private static final String ACAO_OUVIR_MARVIN = "tech.vetorial.marvin.OUVIR";

    /** O Marvin está instalado? Sem permissão nova: o V-Space já tem QUERY_ALL_PACKAGES para listar os apps. */
    @PluginMethod
    public void marvinInstalado(PluginCall call) {
        boolean instalado = false;
        try {
            getContext().getPackageManager().getPackageInfo(PACOTE_MARVIN, 0);
            instalado = true;
        } catch (Exception naoInstalado) { instalado = false; }
        JSObject r = new JSObject();
        r.put("instalado", instalado);
        call.resolve(r);
    }

    /** Abre a janela do Marvin (PopupActivity); ouvindo=true usa a ação OUVIR e ele abre já ouvindo. Sem extras, sempre. */
    @PluginMethod
    public void abrirMarvin(PluginCall call) {
        boolean ouvindo = Boolean.TRUE.equals(call.getBoolean("ouvindo", false));
        boolean ok = false;
        // 1) a janela do Marvin (cartão por cima da home, fecha sozinha)
        try {
            Intent i = new Intent();
            i.setComponent(new ComponentName(PACOTE_MARVIN, JANELA_MARVIN));
            if (ouvindo) i.setAction(ACAO_OUVIR_MARVIN);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            ok = true;
        } catch (Exception semJanela) { ok = false; }
        // 2) Marvin antigo sem a janela: abre o app (a tela principal também entende a ação OUVIR)
        if (!ok) {
            try {
                Intent i = ouvindo
                    ? new Intent(ACAO_OUVIR_MARVIN).setComponent(new ComponentName(PACOTE_MARVIN, PACOTE_MARVIN + ".MainActivity"))
                    : getContext().getPackageManager().getLaunchIntentForPackage(PACOTE_MARVIN);
                if (i != null) {
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    getContext().startActivity(i);
                    ok = true;
                }
            } catch (Exception naoAbriu) { ok = false; }
        }
        JSObject r = new JSObject();
        r.put("ok", ok);
        call.resolve(r);
    }

    @PluginMethod
    public void abrir(PluginCall call) {
        String pacote = call.getString("pacote", "");
        Intent i = getContext().getPackageManager().getLaunchIntentForPackage(pacote);
        if (i == null) { call.reject("Esse app não pode ser aberto."); return; }
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try { getContext().startActivity(i); call.resolve(); } catch (Exception e) { call.reject("Não consegui abrir: " + e.getMessage()); }
    }

    /** Tamanho das barras do sistema (dp), para a tela web ficar entre elas com o fundo aparecendo por trás. */
    @PluginMethod
    public void barras(PluginCall call) {
        float[] b = MainActivity.barrasDp;
        JSObject r = new JSObject();
        r.put("topo", b[0]); r.put("base", b[1]); r.put("esq", b[2]); r.put("dir", b[3]); r.put("teclado", b.length > 4 ? b[4] : 0);
        call.resolve(r);
    }

    /** Abre um link da web no navegador do aparelho (só http e https). */
    @PluginMethod
    public void abrirUrl(PluginCall call) {
        String url = call.getString("url", "");
        if (!(url.startsWith("https://") || url.startsWith("http://")) || url.length() > 2000) { call.reject("Link inválido."); return; }
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try { getContext().startActivity(i); call.resolve(); } catch (Exception e) { call.reject("Não consegui abrir o link: " + e.getMessage()); }
    }

    @PluginMethod
    public void detalhes(PluginCall call) {
        Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + call.getString("pacote", ""))).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try { getContext().startActivity(i); call.resolve(); } catch (Exception e) { call.reject(e.getMessage()); }
    }

    @PluginMethod
    public void desinstalar(PluginCall call) {
        Intent i = new Intent(Intent.ACTION_DELETE, Uri.parse("package:" + call.getString("pacote", ""))).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try { getContext().startActivity(i); call.resolve(); } catch (Exception e) { call.reject(e.getMessage()); }
    }

    @PluginMethod
    public void ehPadrao(PluginCall call) {
        Intent h = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME);
        ResolveInfo r = getContext().getPackageManager().resolveActivity(h, PackageManager.MATCH_DEFAULT_ONLY);
        boolean eu = r != null && r.activityInfo != null && getContext().getPackageName().equals(r.activityInfo.packageName);
        JSObject o = new JSObject();
        o.put("padrao", eu);
        call.resolve(o);
    }

    @PluginMethod
    public void avisos(PluginCall call) {
        JSArray lista = new JSArray();
        if (musicaLiberada()) for (android.service.notification.StatusBarNotification s : MusicaListener.ativas()) {
            android.app.Notification n = s.getNotification();
            String app = s.getPackageName();
            try { app = String.valueOf(getContext().getPackageManager().getApplicationLabel(getContext().getPackageManager().getApplicationInfo(app, 0))); } catch (Exception ignora) { }
            CharSequence titulo = n.extras.getCharSequence(android.app.Notification.EXTRA_TITLE);
            CharSequence texto = n.extras.getCharSequence(android.app.Notification.EXTRA_TEXT);
            // notificação marcada como secreta não mostra o conteúdo
            if (n.visibility == android.app.Notification.VISIBILITY_SECRET) { titulo = null; texto = null; }
            JSObject o = new JSObject();
            o.put("id", s.getKey());
            o.put("pacote", s.getPackageName());
            o.put("app", app);
            o.put("titulo", titulo == null ? "" : titulo.toString());
            o.put("texto", texto == null ? "" : texto.toString());
            o.put("categoria", n.category == null ? "" : n.category);
            o.put("fixo", (n.flags & android.app.Notification.FLAG_ONGOING_EVENT) != 0);
            o.put("responder", MusicaListener.acaoDeTexto(n) != null ? "caixa" : MusicaListener.acaoDeResponder(n) != null ? "app" : "");
            o.put("podeLer", MusicaListener.acaoDeLido(n) != null);
            lista.put(o);
        }
        JSObject r = new JSObject();
        r.put("lista", lista);
        call.resolve(r);
    }

    @PluginMethod
    public void abrirAviso(PluginCall call) {
        String id = call.getString("id", "");
        boolean ok = false;
        for (android.service.notification.StatusBarNotification s : MusicaListener.ativas()) {
            if (!s.getKey().equals(id) || s.getNotification().contentIntent == null) continue;
            try {
                android.os.Bundle opcoes = null;
                // Android 14+: quem envia o atalho da notificação precisa autorizar a abertura da tela
                if (Build.VERSION.SDK_INT >= 34) opcoes = android.app.ActivityOptions.makeBasic().setPendingIntentBackgroundActivityStartMode(android.app.ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED).toBundle();
                s.getNotification().contentIntent.send(getContext(), 0, null, null, null, null, opcoes);
                MusicaListener.dispensar(id);
                ok = true;
            } catch (Exception ignora) { }
            break;
        }
        JSObject r = new JSObject();
        r.put("ok", ok);
        call.resolve(r);
    }

    /** Envia o botão de uma notificação (com o texto digitado, se houver). Quem manda a mensagem é o próprio app. */
    private boolean enviarAcao(android.app.Notification.Action a, Intent dados) {
        if (a == null || a.actionIntent == null) return false;
        try {
            android.os.Bundle opcoes = null;
            if (Build.VERSION.SDK_INT >= 34) opcoes = android.app.ActivityOptions.makeBasic().setPendingIntentBackgroundActivityStartMode(android.app.ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED).toBundle();
            a.actionIntent.send(getContext(), 0, dados, null, null, null, opcoes);
            return true;
        } catch (Exception e) { return false; }
    }

    @PluginMethod
    public void sobreporPermitido(PluginCall call) {
        JSObject r = new JSObject();
        r.put("permitida", Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void pedirSobrepor(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= 23) getContext().startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getContext().getPackageName())).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            call.resolve();
        } catch (Exception e) { call.reject("Não consegui abrir os ajustes: " + e.getMessage()); }
    }

    /** O que a ilha flutuante precisa saber das escolhas feitas na tela. */
    @PluginMethod
    public void configurarIlha(PluginCall call) {
        getContext().getSharedPreferences(IlhaFlutuante.PREFS, Context.MODE_PRIVATE).edit()
            .putBoolean("fora", call.getBoolean("fora", true)).putBoolean("avisos", call.getBoolean("avisos", true)).putBoolean("sigilo", call.getBoolean("sigilo", false)).apply();
        call.resolve();
    }

    @PluginMethod
    public void responderAviso(PluginCall call) {
        String texto = call.getString("texto", "").trim();
        android.service.notification.StatusBarNotification s = MusicaListener.achar(call.getString("id", ""));
        boolean ok = false;
        android.app.Notification.Action a = s == null ? null : MusicaListener.acaoDeTexto(s.getNotification());
        if (a != null && !texto.isEmpty()) {
            android.os.Bundle valores = new android.os.Bundle();
            for (android.app.RemoteInput i : a.getRemoteInputs()) if (i.getAllowFreeFormInput()) valores.putCharSequence(i.getResultKey(), texto);
            Intent dados = new Intent();
            android.app.RemoteInput.addResultsToIntent(a.getRemoteInputs(), dados, valores);
            ok = enviarAcao(a, dados);
        }
        JSObject r = new JSObject();
        r.put("ok", ok);
        call.resolve(r);
    }

    @PluginMethod
    public void abrirResposta(PluginCall call) {
        android.service.notification.StatusBarNotification s = MusicaListener.achar(call.getString("id", ""));
        JSObject r = new JSObject();
        r.put("ok", s != null && enviarAcao(MusicaListener.acaoDeResponder(s.getNotification()), null));
        call.resolve(r);
    }

    @PluginMethod
    public void marcarLido(PluginCall call) {
        String id = call.getString("id", "");
        android.service.notification.StatusBarNotification s = MusicaListener.achar(id);
        boolean ok = s != null && enviarAcao(MusicaListener.acaoDeLido(s.getNotification()), null);
        if (ok) MusicaListener.dispensar(id);
        JSObject r = new JSObject();
        r.put("ok", ok);
        call.resolve(r);
    }

    @PluginMethod
    public void dispensarAviso(PluginCall call) {
        MusicaListener.dispensar(call.getString("id", ""));
        call.resolve();
    }

    @PluginMethod
    public void instalacaoPermitida(PluginCall call) {
        JSObject o = new JSObject();
        o.put("permitida", Build.VERSION.SDK_INT < 26 || getContext().getPackageManager().canRequestPackageInstalls());
        call.resolve(o);
    }

    @PluginMethod
    public void pedirInstalacao(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= 26) getContext().startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName())).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            call.resolve();
        } catch (Exception e) { call.reject("Não consegui abrir os ajustes: " + e.getMessage()); }
    }

    @PluginMethod
    public void pedirPadrao(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= 29) {
                RoleManager rm = (RoleManager) getContext().getSystemService(Context.ROLE_SERVICE);
                if (rm != null && rm.isRoleAvailable(RoleManager.ROLE_HOME) && !rm.isRoleHeld(RoleManager.ROLE_HOME)) {
                    startActivityForResult(call, rm.createRequestRoleIntent(RoleManager.ROLE_HOME), "fimPedirPadrao");
                    return;
                }
            }
            getContext().startActivity(new Intent(Settings.ACTION_HOME_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            call.resolve();
        } catch (Exception e) { call.reject(e.getMessage()); }
    }

    @ActivityCallback
    private void fimPedirPadrao(PluginCall call, ActivityResult r) { if (call != null) call.resolve(); }

    /** Aplica o papel de parede no Android: "inicio", "bloqueio" ou "ambas". */
    @PluginMethod
    public void definirPapelSistema(final PluginCall call) {
        final String dados = call.getString("imagem", "");
        final String destino = call.getString("destino", "ambas");
        if (!dados.startsWith("data:image/") || dados.length() > 12_000_000) { call.reject("Imagem inválida."); return; }
        fundo.execute(new Runnable() {
            @Override
            public void run() {
                try {
                    byte[] b = android.util.Base64.decode(dados.substring(dados.indexOf(',') + 1), android.util.Base64.DEFAULT);
                    android.app.WallpaperManager wm = android.app.WallpaperManager.getInstance(getContext());
                    int flags = "inicio".equals(destino) ? android.app.WallpaperManager.FLAG_SYSTEM
                        : "bloqueio".equals(destino) ? android.app.WallpaperManager.FLAG_LOCK
                        : (android.app.WallpaperManager.FLAG_SYSTEM | android.app.WallpaperManager.FLAG_LOCK);
                    wm.setStream(new java.io.ByteArrayInputStream(b), null, true, flags);
                    call.resolve();
                } catch (Throwable e) {
                    call.reject("O Android não deixou trocar o papel de parede.");
                }
            }
        });
    }

    /** Pede o desbloqueio do aparelho (digital, PIN, padrão ou senha) antes de abrir o Espaço seguro. Sem bloqueio de tela no aparelho, deixa passar. */
    @PluginMethod
    public void autenticar(PluginCall call) {
        try {
            android.app.KeyguardManager km = (android.app.KeyguardManager) getContext().getSystemService(Context.KEYGUARD_SERVICE);
            if (km == null || !km.isDeviceSecure()) { JSObject o = new JSObject(); o.put("ok", true); o.put("semBloqueio", true); call.resolve(o); return; }
            Intent i = km.createConfirmDeviceCredentialIntent("Espaço seguro", "Confirme que é você para abrir o Espaço seguro.");
            if (i == null) { JSObject o = new JSObject(); o.put("ok", true); call.resolve(o); return; }
            startActivityForResult(call, i, "fimAutenticar");
        } catch (Throwable e) { call.reject("Não consegui pedir o desbloqueio."); }
    }

    @ActivityCallback
    private void fimAutenticar(PluginCall call, ActivityResult r) {
        if (call == null) return;
        JSObject o = new JSObject();
        o.put("ok", r != null && r.getResultCode() == android.app.Activity.RESULT_OK);
        call.resolve(o);
    }

    @PluginMethod
    public void abrirAjustesInicio(PluginCall call) {
        try { getContext().startActivity(new Intent(Settings.ACTION_HOME_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); call.resolve(); }
        catch (Exception e) {
            try { getContext().startActivity(new Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); call.resolve(); } catch (Exception e2) { call.reject(e2.getMessage()); }
        }
    }

    // ---- backup em arquivo (a pessoa escolhe onde salvar / qual arquivo abrir) ----
    private String textoParaSalvar;

    @PluginMethod
    public void salvarArquivo(PluginCall call) {
        textoParaSalvar = call.getString("texto", "");
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, call.getString("nome", "v-space-backup.json"));
        startActivityForResult(call, i, "fimSalvar");
    }

    @ActivityCallback
    private void fimSalvar(PluginCall call, ActivityResult r) {
        if (call == null) return;
        JSObject o = new JSObject();
        boolean ok = false;
        if (r.getResultCode() == Activity.RESULT_OK && r.getData() != null && r.getData().getData() != null) {
            try (OutputStream s = getContext().getContentResolver().openOutputStream(r.getData().getData(), "wt")) {
                s.write(textoParaSalvar.getBytes(StandardCharsets.UTF_8));
                ok = true;
            } catch (Exception ignora) { }
        }
        textoParaSalvar = null;
        o.put("ok", ok);
        call.resolve(o);
    }

    @PluginMethod
    public void lerArquivo(PluginCall call) {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
        startActivityForResult(call, i, "fimLer");
    }

    @ActivityCallback
    private void fimLer(PluginCall call, ActivityResult r) {
        if (call == null) return;
        JSObject o = new JSObject();
        String texto = null;
        if (r.getResultCode() == Activity.RESULT_OK && r.getData() != null && r.getData().getData() != null) {
            try (InputStream s = getContext().getContentResolver().openInputStream(r.getData().getData())) {
                ByteArrayOutputStream b = new ByteArrayOutputStream();
                byte[] buf = new byte[8192]; int n; long total = 0;
                while ((n = s.read(buf)) > 0) { total += n; if (total > 2_000_000) throw new Exception("arquivo grande demais"); b.write(buf, 0, n); }
                texto = b.toString("UTF-8");
            } catch (Exception ignora) { }
        }
        o.put("texto", texto == null ? JSObject.NULL : texto);
        call.resolve(o);
    }

    // ---- música que está tocando (precisa do acesso às notificações; o V-Space só lê a sessão de mídia)
    private boolean musicaLiberada() {
        String lista = Settings.Secure.getString(getContext().getContentResolver(), "enabled_notification_listeners");
        return lista != null && lista.contains(getContext().getPackageName());
    }

    @PluginMethod
    public void musicaPermitida(PluginCall call) {
        JSObject r = new JSObject();
        r.put("permitida", musicaLiberada());
        call.resolve(r);
    }

    @PluginMethod
    public void pedirMusica(PluginCall call) {
        try {
            Intent i = new Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) { call.reject("Não consegui abrir os ajustes: " + e.getMessage()); }
    }

    private MediaController sessaoAtiva() {
        if (!musicaLiberada()) return null;
        try {
            MediaSessionManager m = (MediaSessionManager) getContext().getSystemService(Context.MEDIA_SESSION_SERVICE);
            List<MediaController> lista = m.getActiveSessions(new ComponentName(getContext(), MusicaListener.class));
            MediaController escolhida = null;
            for (MediaController c : lista) {
                PlaybackState p = c.getPlaybackState();
                if (c.getMetadata() == null) continue;
                if (p != null && p.getState() == PlaybackState.STATE_PLAYING) return c;
                if (escolhida == null && p != null && (p.getState() == PlaybackState.STATE_PAUSED)) escolhida = c;
            }
            return escolhida;
        } catch (Exception e) { return null; }
    }

    @PluginMethod
    public void musica(final PluginCall call) {
        fundo.execute(() -> {
            JSObject r = new JSObject();
            MediaController c = sessaoAtiva();
            if (c == null) { r.put("tem", false); call.resolve(r); return; }
            MediaMetadata md = c.getMetadata();
            PlaybackState p = c.getPlaybackState();
            String pacote = c.getPackageName();
            String nomeApp = pacote;
            try { nomeApp = String.valueOf(getContext().getPackageManager().getApplicationLabel(getContext().getPackageManager().getApplicationInfo(pacote, 0))); } catch (Exception ignora) { }
            r.put("tem", true);
            r.put("pacote", pacote);
            r.put("app", nomeApp);
            r.put("titulo", md.getString(MediaMetadata.METADATA_KEY_TITLE) == null ? "" : md.getString(MediaMetadata.METADATA_KEY_TITLE));
            String art = md.getString(MediaMetadata.METADATA_KEY_ARTIST);
            if (art == null) art = md.getString(MediaMetadata.METADATA_KEY_ALBUM_ARTIST);
            r.put("artista", art == null ? "" : art);
            r.put("tocando", p != null && p.getState() == PlaybackState.STATE_PLAYING);
            Bitmap capa = md.getBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART);
            if (capa == null) capa = md.getBitmap(MediaMetadata.METADATA_KEY_ART);
            if (capa != null) {
                try {
                    Bitmap p96 = Bitmap.createScaledBitmap(capa, 96, 96, true);
                    ByteArrayOutputStream bo = new ByteArrayOutputStream();
                    p96.compress(Bitmap.CompressFormat.JPEG, 80, bo);
                    r.put("capa", "data:image/jpeg;base64," + Base64.encodeToString(bo.toByteArray(), Base64.NO_WRAP));
                } catch (Exception ignora) { }
            }
            call.resolve(r);
        });
    }

    @PluginMethod
    public void musicaComando(PluginCall call) {
        String acao = call.getString("acao", "");
        MediaController c = sessaoAtiva();
        if (c == null) { call.reject("Nada tocando."); return; }
        MediaController.TransportControls t = c.getTransportControls();
        switch (acao) {
            case "pausar": t.pause(); break;
            case "tocar": t.play(); break;
            case "proxima": t.skipToNext(); break;
            case "anterior": t.skipToPrevious(); break;
            case "parar": t.stop(); break;
            default: call.reject("Comando inválido."); return;
        }
        call.resolve();
    }

    // ---- atalhos do sistema: rede, volume e ajustes
    @PluginMethod
    public void sistema(PluginCall call) {
        JSObject r = new JSObject();
        boolean wifi = false, movel = false;
        try {
            ConnectivityManager cm = (ConnectivityManager) getContext().getSystemService(Context.CONNECTIVITY_SERVICE);
            Network n = cm.getActiveNetwork();
            NetworkCapabilities nc = n == null ? null : cm.getNetworkCapabilities(n);
            if (nc != null) { wifi = nc.hasTransport(NetworkCapabilities.TRANSPORT_WIFI); movel = nc.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR); }
        } catch (Exception ignora) { }
        int volume = 0;
        try {
            AudioManager am = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
            int max = Math.max(1, am.getStreamMaxVolume(AudioManager.STREAM_MUSIC));
            volume = Math.round(100f * am.getStreamVolume(AudioManager.STREAM_MUSIC) / max);
        } catch (Exception ignora) { }
        r.put("wifi", wifi); r.put("movel", movel); r.put("volume", volume);
        call.resolve(r);
    }

    @PluginMethod
    public void mostrarVolume(PluginCall call) {
        try {
            AudioManager am = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
            am.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_SAME, AudioManager.FLAG_SHOW_UI);
            call.resolve();
        } catch (Exception e) { call.reject("Não consegui abrir o volume."); }
    }

    /** Abre uma tela de ajustes do sistema (só estas): wifi, rede móvel ou bateria. */
    @PluginMethod
    public void abrirAjuste(PluginCall call) {
        String tela = call.getString("tela", "");
        String acao;
        switch (tela) {
            case "wifi": acao = Settings.ACTION_WIFI_SETTINGS; break;
            case "rede": acao = Settings.ACTION_WIRELESS_SETTINGS; break;
            case "bateria": acao = Intent.ACTION_POWER_USAGE_SUMMARY; break;
            default: call.reject("Ajuste inválido."); return;
        }
        try { getContext().startActivity(new Intent(acao).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); call.resolve(); }
        catch (Exception e) { call.reject("Não consegui abrir os ajustes."); }
    }

    // ---- widgets: bateria e agenda
    @PluginMethod
    public void bateria(PluginCall call) {
        Intent i = getContext().registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
        JSObject o = new JSObject();
        int nivel = i == null ? -1 : i.getIntExtra(BatteryManager.EXTRA_LEVEL, -1);
        int escala = i == null ? 100 : i.getIntExtra(BatteryManager.EXTRA_SCALE, 100);
        int estado = i == null ? -1 : i.getIntExtra(BatteryManager.EXTRA_STATUS, -1);
        o.put("nivel", nivel < 0 || escala <= 0 ? 0 : (nivel * 100) / escala);
        o.put("carregando", estado == BatteryManager.BATTERY_STATUS_CHARGING || estado == BatteryManager.BATTERY_STATUS_FULL);
        call.resolve(o);
    }

    /** Selos: quantas notificações cada app tem agora (só a contagem; precisa do acesso às notificações). */
    @PluginMethod
    public void selos(PluginCall call) {
        JSObject r = new JSObject();
        JSObject m = new JSObject();
        for (java.util.Map.Entry<String, Integer> e : MusicaListener.contar().entrySet()) m.put(e.getKey(), e.getValue());
        r.put("contagem", m);
        call.resolve(r);
    }

    @PluginMethod
    public void contatosPermitidos(PluginCall call) {
        JSObject o = new JSObject();
        o.put("permitida", getPermissionState("contatos") == PermissionState.GRANTED);
        call.resolve(o);
    }

    @PluginMethod
    public void pedirContatos(PluginCall call) {
        if (getPermissionState("contatos") == PermissionState.GRANTED) { contatosPermitidos(call); return; }
        requestPermissionForAlias("contatos", call, "fimContatos");
    }

    @PermissionCallback
    private void fimContatos(PluginCall call) { contatosPermitidos(call); }

    /** Procura contatos pelo nome (até 5). Só lê, no aparelho; nada sai dele. */
    @PluginMethod
    public void buscarContatos(final PluginCall call) {
        if (getPermissionState("contatos") != PermissionState.GRANTED) { call.reject("Sem permissão dos contatos."); return; }
        final String texto = call.getString("texto", "").trim();
        if (texto.length() < 2 || texto.length() > 60) { JSObject v = new JSObject(); v.put("contatos", new JSArray()); call.resolve(v); return; }
        fundo.execute(new Runnable() {
            @Override
            public void run() {
                Cursor c = null;
                try {
                    String[] cols = { android.provider.ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME, android.provider.ContactsContract.CommonDataKinds.Phone.NUMBER };
                    c = getContext().getContentResolver().query(android.provider.ContactsContract.CommonDataKinds.Phone.CONTENT_URI, cols,
                        android.provider.ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME + " LIKE ?", new String[] { "%" + texto + "%" },
                        android.provider.ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME + " COLLATE LOCALIZED ASC");
                    JSArray lista = new JSArray();
                    java.util.HashSet<String> vistos = new java.util.HashSet<>();
                    while (c != null && c.moveToNext() && lista.length() < 5) {
                        String nome = c.getString(0), numero = c.getString(1);
                        if (nome == null || numero == null) continue;
                        if (!vistos.add(nome + "|" + numero.replaceAll("[^0-9+]", ""))) continue;
                        JSObject o = new JSObject();
                        o.put("nome", nome);
                        o.put("numero", numero);
                        lista.put(o);
                    }
                    JSObject r = new JSObject();
                    r.put("contatos", lista);
                    call.resolve(r);
                } catch (Throwable e) {
                    call.reject("Não consegui buscar nos contatos.");
                } finally {
                    if (c != null) c.close();
                }
            }
        });
    }

    /** Abre o discador já com o número (a pessoa toca em ligar). */
    @PluginMethod
    public void discar(PluginCall call) {
        String n = call.getString("numero", "").replaceAll("[^0-9+*#]", "");
        if (n.length() < 3 || n.length() > 30) { call.reject("Número inválido."); return; }
        Intent i = new Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + Uri.encode(n))).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try { getContext().startActivity(i); call.resolve(); } catch (Exception e) { call.reject("Não consegui abrir o discador."); }
    }

    @PluginMethod
    public void agendaPermitida(PluginCall call) {
        JSObject o = new JSObject();
        o.put("permitida", getPermissionState("agenda") == PermissionState.GRANTED);
        call.resolve(o);
    }

    @PluginMethod
    public void pedirAgenda(PluginCall call) {
        if (getPermissionState("agenda") == PermissionState.GRANTED) { agendaPermitida(call); return; }
        requestPermissionForAlias("agenda", call, "fimAgenda");
    }

    @PermissionCallback
    private void fimAgenda(PluginCall call) { agendaPermitida(call); }

    /** Próximos eventos (agora até o fim de amanhã), no máximo 4. Só lê, nunca grava na agenda. */
    @PluginMethod
    public void eventosHoje(final PluginCall call) {
        if (getPermissionState("agenda") != PermissionState.GRANTED) { call.reject("Sem permissão da agenda."); return; }
        fundo.execute(new Runnable() {
            @Override
            public void run() {
                JSArray lista = new JSArray();
                java.util.Calendar fim = java.util.Calendar.getInstance();
                fim.add(java.util.Calendar.DAY_OF_YEAR, 1);
                fim.set(java.util.Calendar.HOUR_OF_DAY, 23); fim.set(java.util.Calendar.MINUTE, 59);
                long agora = System.currentTimeMillis();
                Uri.Builder b = CalendarContract.Instances.CONTENT_URI.buildUpon();
                ContentUris.appendId(b, agora);
                ContentUris.appendId(b, fim.getTimeInMillis());
                String[] cols = { CalendarContract.Instances.TITLE, CalendarContract.Instances.BEGIN, CalendarContract.Instances.END, CalendarContract.Instances.ALL_DAY };
                try (Cursor c = getContext().getContentResolver().query(b.build(), cols, null, null, CalendarContract.Instances.BEGIN + " ASC")) {
                    while (c != null && c.moveToNext() && lista.length() < 4) {
                        JSObject e = new JSObject();
                        String t = c.getString(0);
                        e.put("titulo", t == null || t.trim().isEmpty() ? "Sem título" : t);
                        e.put("inicio", c.getLong(1));
                        e.put("fim", c.getLong(2));
                        e.put("diaTodo", c.getInt(3) == 1);
                        lista.put(e);
                    }
                } catch (Exception ignora) { }
                JSObject o = new JSObject();
                o.put("eventos", lista);
                call.resolve(o);
            }
        });
    }
}
