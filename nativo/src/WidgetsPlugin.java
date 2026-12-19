package tech.vetorial.vspace;

import android.app.Activity;
import android.appwidget.AppWidgetHost;
import android.appwidget.AppWidgetHostView;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProviderInfo;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.Bundle;
import android.view.LayoutInflater;
import android.widget.ImageView;
import java.io.File;
import java.io.FileOutputStream;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import android.graphics.Canvas;
import android.graphics.Rect;
import android.graphics.drawable.Drawable;
import android.os.Build;
import android.util.Base64;
import android.view.GestureDetector;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.RemoteViews;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.FileInputStream;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Widgets reais de outros apps (Google Agenda, Bem-estar Digital...), como num launcher comum.
 * A tela web (HTML) reserva o espaço; aqui o Android desenha o widget por cima, no mesmo retângulo.
 * Por cima da WebView não dá para a tela web mexer no widget, então: segurar abre a edição (evento "widgetLongo")
 * e arrastar na vertical rola a tela (evento "widgetRolar").
 */
@CapacitorPlugin(name = "VetorialWidgets")
public class WidgetsPlugin extends Plugin {
    private static final int HOST_ID = 4242;
    /** Host único do processo: duas instâncias com o mesmo HOST_ID faziam a atualização ir só para a mais recente. */
    private static AppWidgetHost hostCompartilhado;
    private AppWidgetHost host;
    private AppWidgetManager gerente;
    private FrameLayout camada;
    private final Map<Integer, Envoltorio> vistas = new HashMap<>();
    /** Telas visíveis usando o mesmo número de host: só a última a sair desliga a escuta. */
    private static int escutando = 0;
    private boolean ouvindo = false;
    /**
     * Números recém-reservados (criando/configurando): a reconciliação não apaga quem ainda está nascendo.
     * Estático + gravado em SharedPreferences: se a tela/processo recriar no meio da configuração, a lista
     * recém-criada não se perde e o widget novo não é apagado como órfão (C-013).
     */
    private static final Map<Integer, Long> alocacoesRecentes = new HashMap<>();
    private static final long GRACA_RECENTE_MS = 10 * 60 * 1000L;
    private static final String PREFS_RECENTES = "vspace-widgets-recentes";

    private SharedPreferences prefsRecentes() {
        return getContext().getSharedPreferences(PREFS_RECENTES, Context.MODE_PRIVATE);
    }

    /** Marca o número como recém-criado, na memória e gravado (sobrevive à recriação da tela/processo). */
    private void marcarRecente(int id) {
        if (id < 0) return;
        long agora = System.currentTimeMillis();
        synchronized (alocacoesRecentes) { alocacoesRecentes.put(id, agora); }
        try { prefsRecentes().edit().putLong(String.valueOf(id), agora).apply(); } catch (Throwable ignora) { }
    }

    private void esquecerRecente(int id) {
        synchronized (alocacoesRecentes) { alocacoesRecentes.remove(id); }
        try { prefsRecentes().edit().remove(String.valueOf(id)).apply(); } catch (Throwable ignora) { }
    }

    /** Recém-criados ainda dentro da graça, juntando memória e o gravado; limpa os vencidos dos dois. */
    private Set<Integer> recentesProtegidos(long agora) {
        Set<Integer> protegidos = new HashSet<>();
        synchronized (alocacoesRecentes) {
            alocacoesRecentes.entrySet().removeIf(e -> agora - e.getValue() > GRACA_RECENTE_MS);
            protegidos.addAll(alocacoesRecentes.keySet());
        }
        try {
            SharedPreferences prefs = prefsRecentes();
            SharedPreferences.Editor editor = prefs.edit();
            boolean limpou = false;
            for (Map.Entry<String, ?> e : prefs.getAll().entrySet()) {
                long quando = e.getValue() instanceof Long ? (Long) e.getValue() : 0L;
                int id;
                try { id = Integer.parseInt(e.getKey()); } catch (NumberFormatException ex) { continue; }
                if (agora - quando > GRACA_RECENTE_MS) { editor.remove(e.getKey()); limpou = true; }
                else protegidos.add(id);
            }
            if (limpou) editor.apply();
        } catch (Throwable ignora) { }
        return protegidos;
    }

    @Override
    public void load() {
        gerente = AppWidgetManager.getInstance(getContext());
        if (hostCompartilhado == null) {
            hostCompartilhado = new AppWidgetHost(getContext().getApplicationContext(), HOST_ID) {
                @Override
                protected AppWidgetHostView onCreateView(Context c, int id, AppWidgetProviderInfo info) { return new Vista(c); }
            };
        }
        host = hostCompartilhado;
    }

    @Override
    protected void handleOnStart() { iniciarEscuta(); }

    @Override
    protected void handleOnStop() { pararEscuta(); }

    @Override
    protected void handleOnDestroy() { pararEscuta(); }

    private void iniciarEscuta() {
        if (ouvindo || host == null) return;
        try { host.startListening(); ouvindo = true; escutando++; } catch (Exception ignora) { }
    }

    private void pararEscuta() {
        if (!ouvindo || host == null) return;
        escutando = Math.max(0, escutando - 1);
        if (escutando == 0) try { host.stopListening(); } catch (Exception ignora) { }
        ouvindo = false;
    }

    private float densidade() { return getContext().getResources().getDisplayMetrics().density; }

    private static String chave(ComponentName c) { return c.getPackageName() + "/" + c.getClassName(); }

    private static ComponentName componente(String s) {
        if (s == null) return null;
        int i = s.indexOf('/');
        if (i <= 0 || i >= s.length() - 1) return null;
        return new ComponentName(s.substring(0, i), s.substring(i + 1));
    }

    private AppWidgetProviderInfo achar(ComponentName c) {
        List<AppWidgetProviderInfo> todos = gerente.getInstalledProviders();
        for (AppWidgetProviderInfo p : todos) if (p.provider != null && p.provider.equals(c)) return p;
        return null;
    }

    /** Colunas e linhas (células de 70 dp) que o widget pede, limitadas à grade de 4 colunas do V-Space. */
    private int[] celulas(AppWidgetProviderInfo p) {
        int w, h;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && p.targetCellWidth > 0 && p.targetCellHeight > 0) {
            w = p.targetCellWidth; h = p.targetCellHeight;
        } else {
            float d = densidade();
            w = (int) Math.ceil((p.minWidth / d + 30) / 70f);
            h = (int) Math.ceil((p.minHeight / d + 30) / 70f);
        }
        return new int[] { Math.max(1, Math.min(4, w)), Math.max(1, Math.min(8, h)) };
    }

    private final Map<String, AppWidgetProviderInfo> achados = new HashMap<>();

    private String base64(Bitmap b) {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        b.compress(Bitmap.CompressFormat.PNG, 90, o);
        return Base64.encodeToString(o.toByteArray(), Base64.NO_WRAP);
    }

    /** Imagem de prévia que o app do widget declarou (a maioria dos widgets antigos). */
    private String previaImagem(AppWidgetProviderInfo p) {
        try {
            Drawable d = p.loadPreviewImage(getContext(), 0);
            if (d == null) d = p.loadPreviewImage(getContext(), getContext().getResources().getDisplayMetrics().densityDpi);
            if (d == null) return null;
            int w = Math.max(1, d.getIntrinsicWidth()), h = Math.max(1, d.getIntrinsicHeight());
            float k = Math.min(1f, 320f / Math.max(w, h));
            int lw = Math.max(1, Math.round(w * k)), lh = Math.max(1, Math.round(h * k));
            Bitmap b = Bitmap.createBitmap(lw, lh, Bitmap.Config.ARGB_8888);
            d.setBounds(0, 0, lw, lh);
            d.draw(new Canvas(b));
            String r = base64(b);
            b.recycle();
            return r;
        } catch (Throwable e) {
            return null;
        }
    }

    /** Widgets novos (Android 12+) não trazem imagem, trazem um layout de prévia: o app monta e desenha. */
    private String previaDoDesenho(final AppWidgetProviderInfo info) {
        final String[] saida = new String[1];
        final CountDownLatch espera = new CountDownLatch(1);
        getActivity().runOnUiThread(() -> {
            try { saida[0] = desenharPrevia(info); } catch (Throwable ignora) { } finally { espera.countDown(); }
        });
        try { espera.await(2500, TimeUnit.MILLISECONDS); } catch (InterruptedException ignora) { }
        return saida[0];
    }

    private String desenharPrevia(AppWidgetProviderInfo info) throws Exception {
        Context base = new android.view.ContextThemeWrapper(getContext().getApplicationContext(), android.R.style.Theme_DeviceDefault_DayNight);
        View v = null;
        if (Build.VERSION.SDK_INT >= 34) {
            try {
                RemoteViews rv = gerente.getWidgetPreview(info.provider, null, AppWidgetProviderInfo.WIDGET_CATEGORY_HOME_SCREEN);
                if (rv != null) v = rv.apply(base, new FrameLayout(base));
            } catch (Throwable ignora) { }
        }
        if (v == null && Build.VERSION.SDK_INT >= 31 && info.previewLayout != 0) {
            try {
                Context pc = getContext().createPackageContext(info.provider.getPackageName(), Context.CONTEXT_IGNORE_SECURITY);
                v = LayoutInflater.from(new android.view.ContextThemeWrapper(pc, android.R.style.Theme_DeviceDefault_DayNight)).inflate(info.previewLayout, new FrameLayout(base), false);
            } catch (Throwable ignora) { }
        }
        if (v == null) return null;
        float d = densidade();
        int[] c = celulas(info);
        int w = Math.round((c[0] * 70 - 30) * d), h = Math.round((c[1] * 70 - 30) * d);
        v.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY));
        v.layout(0, 0, w, h);
        float k = Math.min(1f, 320f / Math.max(w, h));
        Bitmap b = Bitmap.createBitmap(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)), Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(b);
        cv.scale(k, k);
        v.draw(cv);
        String r = base64(b);
        b.recycle();
        return r;
    }

    /** Cache de prévias em arquivo: imagem vale 30 dias, "sem prévia" vale 1 dia; teto de 80 arquivos / 8 MB. */
    private File arquivoPrevia(String provider, boolean semPrevia) {
        try {
            byte[] h = MessageDigest.getInstance("SHA-256").digest(provider.getBytes("UTF-8"));
            StringBuilder nome = new StringBuilder();
            for (byte b : h) nome.append(String.format("%02x", b));
            return new File(new File(getContext().getFilesDir(), "previas-cache"), nome.toString() + (semPrevia ? ".sem" : ".png"));
        } catch (Throwable e) { return null; }
    }

    /** Devolve a prévia guardada, "" para "sem prévia" ainda válido, ou null se não há cache válido. */
    private String lerCachePrevia(String provider) {
        try {
            File img = arquivoPrevia(provider, false);
            if (img != null && img.exists() && System.currentTimeMillis() - img.lastModified() < 30L * 24 * 3600 * 1000) {
                byte[] dados = new byte[(int) img.length()];
                FileInputStream in = new FileInputStream(img);
                int lidos = 0;
                while (lidos < dados.length) { int n = in.read(dados, lidos, dados.length - lidos); if (n < 0) break; lidos += n; }
                in.close();
                if (lidos > 0) return Base64.encodeToString(dados, 0, lidos, Base64.NO_WRAP);
            }
            File sem = arquivoPrevia(provider, true);
            if (sem != null && sem.exists() && System.currentTimeMillis() - sem.lastModified() < 24L * 3600 * 1000) return "";
        } catch (Throwable ignora) { }
        return null;
    }

    private void gravarCachePrevia(String provider, String base64) {
        try {
            File img = arquivoPrevia(provider, false);
            File sem = arquivoPrevia(provider, true);
            if (img == null || sem == null) return;
            File pasta = img.getParentFile();
            if (pasta != null) pasta.mkdirs();
            if (base64 != null) {
                FileOutputStream o = new FileOutputStream(img);
                o.write(Base64.decode(base64, Base64.NO_WRAP));
                o.close();
                sem.delete();
            } else {
                FileOutputStream o = new FileOutputStream(sem);
                o.write(1);
                o.close();
                img.delete();
            }
            File[] arquivos = pasta == null ? null : pasta.listFiles();
            if (arquivos != null && arquivos.length > 80) {
                Arrays.sort(arquivos, (a, b) -> Long.compare(b.lastModified(), a.lastModified()));
                long total = 0;
                for (int i = 0; i < arquivos.length; i++) {
                    total += arquivos[i].length();
                    if (i >= 80 || total > 8L * 1024 * 1024) arquivos[i].delete();
                }
            }
        } catch (Throwable ignora) { }
    }

    /** Prévia de UM widget, pedida só quando o cartão aparece na galeria (a lista sai rápido, sem imagens). */
    @PluginMethod
    public void previa(PluginCall call) {
        final String chave = call.getString("provider");
        new Thread(() -> {
            JSObject r = new JSObject();
            try {
                String guardada = chave == null ? null : lerCachePrevia(chave);
                if (guardada != null) {
                    if (!guardada.isEmpty()) r.put("previa", guardada);
                } else {
                    AppWidgetProviderInfo info = chave == null ? null : achados.get(chave);
                    if (info == null) { ComponentName c = componente(chave); info = c == null ? null : achar(c); }
                    if (info != null) {
                        String b = previaImagem(info);
                        if (b == null) b = previaDoDesenho(info);
                        if (chave != null) gravarCachePrevia(chave, b);
                        if (b != null) r.put("previa", b);
                    }
                }
            } catch (Throwable ignora) { }
            call.resolve(r);
        }).start();
    }

    /** Lista os widgets dos apps instalados, com prévia e tamanho. */
    @PluginMethod
    public void listar(PluginCall call) {
        new Thread(() -> {
            try {
                JSArray lista = new JSArray();
                for (AppWidgetProviderInfo p : gerente.getInstalledProviders()) {
                    if (p.provider == null) continue;
                    if (getContext().getPackageName().equals(p.provider.getPackageName())) continue;
                    JSObject o = new JSObject();
                    o.put("provider", chave(p.provider));
                    o.put("pacote", p.provider.getPackageName());
                    String app = "";
                    try { app = String.valueOf(getContext().getPackageManager().getApplicationLabel(getContext().getPackageManager().getApplicationInfo(p.provider.getPackageName(), 0))); } catch (Exception ignora) { }
                    o.put("app", app);
                    String nome = "";
                    try { nome = p.loadLabel(getContext().getPackageManager()); } catch (Throwable ignora) { }
                    o.put("nome", nome == null ? "" : nome);
                    int[] c = celulas(p);
                    o.put("w", c[0]);
                    o.put("h", c[1]);
                    achados.put(chave(p.provider), p);
                    lista.put(o);
                }
                JSObject r = new JSObject();
                r.put("widgets", lista);
                call.resolve(r);
            } catch (Throwable e) {
                call.reject("Não consegui listar os widgets.");
            }
        }).start();
    }

    /** Cria o widget: reserva o número, pede permissão do Android se preciso e abre a tela de ajustes do widget, se ele tiver. */
    @PluginMethod
    public void criar(PluginCall call) {
        ComponentName c = componente(call.getString("provider"));
        AppWidgetProviderInfo info = c == null ? null : achar(c);
        if (info == null) { call.reject("Esse widget não está mais instalado."); return; }
        int id;
        try { id = host.allocateAppWidgetId(); } catch (Throwable e) { call.reject("Não consegui reservar o widget."); return; }
        marcarRecente(id);
        boolean ok = false;
        try { ok = gerente.bindAppWidgetIdIfAllowed(id, c); } catch (Throwable ignora) { }
        call.getData().put("_id", id);
        if (ok) { depoisDeLigar(call, id, info); return; }
        Intent i = new Intent(AppWidgetManager.ACTION_APPWIDGET_BIND);
        i.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id);
        i.putExtra(AppWidgetManager.EXTRA_APPWIDGET_PROVIDER, c);
        startActivityForResult(call, i, "aoLigar");
    }

    @ActivityCallback
    private void aoLigar(PluginCall call, ActivityResult r) {
        if (call == null) return;
        int id = call.getData().optInt("_id", -1);
        if (r.getResultCode() != Activity.RESULT_OK) { liberar(id); call.reject("Você não permitiu esse widget."); return; }
        ComponentName c = componente(call.getString("provider"));
        AppWidgetProviderInfo info = c == null ? null : achar(c);
        if (info == null) { liberar(id); call.reject("Esse widget não está mais instalado."); return; }
        depoisDeLigar(call, id, info);
    }

    private void depoisDeLigar(PluginCall call, int id, AppWidgetProviderInfo info) {
        if (info.configure == null) { terminar(call, id, info); return; }
        Intent i = new Intent(AppWidgetManager.ACTION_APPWIDGET_CONFIGURE);
        i.setComponent(info.configure);
        i.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id);
        try {
            startActivityForResult(call, i, "aoConfigurar");
        } catch (Throwable e) {
            terminar(call, id, info); // sem tela de ajustes: usa o widget do jeito que vem
        }
    }

    @ActivityCallback
    private void aoConfigurar(PluginCall call, ActivityResult r) {
        if (call == null) return;
        int id = call.getData().optInt("_id", -1);
        if (r.getResultCode() != Activity.RESULT_OK) { liberar(id); call.reject("Configuração cancelada."); return; }
        ComponentName c = componente(call.getString("provider"));
        AppWidgetProviderInfo info = c == null ? null : achar(c);
        if (info == null) { liberar(id); call.reject("Esse widget não está mais instalado."); return; }
        terminar(call, id, info);
    }

    private void terminar(PluginCall call, int id, AppWidgetProviderInfo info) {
        marcarRecente(id);
        int[] c = celulas(info);
        JSObject r = new JSObject();
        r.put("id", id);
        r.put("w", c[0]);
        r.put("h", c[1]);
        call.resolve(r);
    }

    private void liberar(int id) {
        if (id < 0) return;
        esquecerRecente(id);
        try { host.deleteAppWidgetId(id); } catch (Throwable ignora) { }
    }

    /**
     * Confere os widgets guardados contra os números que o host realmente tem: número válido do mesmo provider
     * fica; inválido/duplicado/de outro aparelho tenta religar em silêncio (sem tela de permissão/configuração);
     * número alocado que ninguém conhece (órfão) é devolvido ao Android. Protegidos e recém-criados nunca são apagados.
     */
    @PluginMethod
    public void reconciliar(PluginCall call) {
        final JSArray itens = call.getArray("itens", new JSArray());
        final JSArray protegidos = call.getArray("protegidos", new JSArray());
        getActivity().runOnUiThread(() -> {
            try {
                long agora = System.currentTimeMillis();
                Set<Integer> alocados = new HashSet<>();
                try { for (int id : host.getAppWidgetIds()) alocados.add(id); } catch (Throwable ignora) { }
                Set<Integer> conhecidos = new HashSet<>();
                for (int k = 0; k < protegidos.length(); k++) conhecidos.add(protegidos.optInt(k, -1));
                conhecidos.addAll(recentesProtegidos(agora));
                Set<Integer> usados = new HashSet<>();
                JSArray resultados = new JSArray();
                for (int k = 0; k < itens.length(); k++) {
                    JSONObject o = itens.getJSONObject(k);
                    String provider = o.optString("provider", "");
                    int appId = o.optInt("appId", -1);
                    ComponentName c = componente(provider);
                    AppWidgetProviderInfo info = c == null ? null : achar(c);
                    JSObject r = new JSObject();
                    if (info == null) {
                        r.put("estado", "ausente");
                    } else {
                        AppWidgetProviderInfo atual = appId >= 0 && alocados.contains(appId) && !usados.contains(appId) ? gerente.getAppWidgetInfo(appId) : null;
                        if (atual != null && atual.provider != null && atual.provider.equals(c)) {
                            usados.add(appId);
                            conhecidos.add(appId);
                            r.put("estado", "ok");
                            r.put("appId", appId);
                        } else {
                            int novo = -1;
                            boolean ligado = false;
                            try { novo = host.allocateAppWidgetId(); } catch (Throwable ignora) { }
                            if (novo >= 0) {
                                marcarRecente(novo);
                                try { ligado = gerente.bindAppWidgetIdIfAllowed(novo, c); } catch (Throwable ignora) { }
                            }
                            if (!ligado) {
                                if (novo >= 0) liberar(novo);
                                r.put("estado", "precisa-permissao");
                            } else if (info.configure != null) {
                                liberar(novo);
                                r.put("estado", "precisa-configurar");
                            } else {
                                usados.add(novo);
                                conhecidos.add(novo);
                                alocados.add(novo);
                                r.put("estado", "religado");
                                r.put("appId", novo);
                            }
                        }
                    }
                    resultados.put(r);
                }
                for (int id : alocados) {
                    if (conhecidos.contains(id) || usados.contains(id)) continue;
                    Envoltorio v = vistas.remove(id);
                    if (v != null && camada != null) camada.removeView(v);
                    liberar(id);
                    try { new File(new File(getContext().getFilesDir(), "widgets-cache"), id + ".png").delete(); } catch (Throwable ignora) { }
                }
                JSObject saida = new JSObject();
                saida.put("resultados", resultados);
                call.resolve(saida);
            } catch (Throwable e) {
                call.reject("Não consegui conferir os widgets.");
            }
        });
    }

    /** Tira o widget da tela e devolve o número ao Android. */
    @PluginMethod
    public void remover(PluginCall call) {
        final int id = call.getInt("id", -1);
        getActivity().runOnUiThread(() -> {
            Envoltorio v = vistas.remove(id);
            if (v != null && camada != null) camada.removeView(v);
            liberar(id);
            try { new File(new File(getContext().getFilesDir(), "widgets-cache"), id + ".png").delete(); } catch (Throwable ignora) { }
            call.resolve();
        });
    }

    /**
     * Posiciona os widgets reais. Cada item: id, x, y, w, h (retângulo do widget, em px CSS) e cx, cy, cw, ch (parte visível
     * dele, já cortada pela rolagem). Ids que não vêm na lista saem da tela (mas continuam existindo).
     */
    @PluginMethod
    public void mostrar(PluginCall call) {
        final JSArray itens = call.getArray("itens", new JSArray());
        final float d = densidade();
        getActivity().runOnUiThread(() -> {
            try {
                garantirCamada();
                java.util.HashSet<Integer> presentes = new java.util.HashSet<>();
                JSObject estados = new JSObject();
                for (int k = 0; k < itens.length(); k++) {
                    JSONObject o = itens.getJSONObject(k);
                    int id = o.getInt("id");
                    double x = o.getDouble("x"), y = o.getDouble("y"), w = o.getDouble("w"), h = o.getDouble("h");
                    double cx = o.getDouble("cx"), cy = o.getDouble("cy"), cw = o.getDouble("cw"), ch = o.getDouble("ch");
                    if (w < 8 || h < 8 || cw < 2 || ch < 2) continue;
                    boolean editando = o.optBoolean("ed", false);
                    Envoltorio v = vistas.get(id);
                    if (v == null) {
                        v = criarVista(id);
                        if (v == null) { estados.put(String.valueOf(id), erroVista); continue; }
                        vistas.put(id, v);
                        camada.addView(v);
                    }
                    presentes.add(id);
                    v.passante = editando;
                    int lw = Math.round((float) (w * d)), lh = Math.round((float) (h * d));
                    FrameLayout.LayoutParams lp = (FrameLayout.LayoutParams) v.getLayoutParams();
                    if (lp == null || lp.width != lw || lp.height != lh) {
                        v.setLayoutParams(new FrameLayout.LayoutParams(lw, lh));
                        try { v.filho.updateAppWidgetSize(null, (int) w, (int) h, (int) w, (int) h); } catch (Throwable ignora) { }
                    }
                    v.setTranslationX((float) (x * d));
                    v.setTranslationY((float) (y * d));
                    Rect corte = new Rect(Math.round((float) ((cx - x) * d)), Math.round((float) ((cy - y) * d)), Math.round((float) ((cx - x + cw) * d)), Math.round((float) ((cy - y + ch) * d)));
                    v.setClipBounds(corte);
                    v.setVisibility(View.VISIBLE);
                    String f = v.falha();
                    // aguardando desenho não é erro: a tela de erro inicial do Android fica invisível (vale a foto guardada
                    // ou o aviso da tela web) e o widget aparece assim que o desenho chegar, sem esperar o próximo ciclo
                    boolean aguardando = !v.desenhado();
                    v.filho.setAlpha(aguardando ? 0f : 1f);
                    // sem desenho (e sem foto guardada) ou com erro, o toque atravessa para a tela web:
                    // é lá que ficam "Tentar de novo"/"Remover" e o segurar para editar
                    v.passante = editando || (aguardando && !v.temCapa) || (f != null && !aguardando);
                    if (f != null && !aguardando) { v.setVisibility(View.INVISIBLE); estados.put(String.valueOf(id), "Android recusou desenhar: " + f); }
                    else estados.put(String.valueOf(id), v.desenhado() || v.temCapa ? "ok" : "aguardando");
                }
                for (Map.Entry<Integer, Envoltorio> e : vistas.entrySet()) if (!presentes.contains(e.getKey())) e.getValue().setVisibility(View.GONE);
                JSObject r = new JSObject();
                r.put("estados", estados);
                call.resolve(r);
            } catch (Throwable e) {
                call.reject("Não consegui mostrar os widgets: " + e.getClass().getSimpleName());
            }
        });
    }

    /** Botão "Tentar de novo" da tela: recomeça a espera pelo desenho do app do widget. */
    @PluginMethod
    public void tentarDeNovo(PluginCall call) {
        final int id = call.getInt("id", -1);
        getActivity().runOnUiThread(() -> {
            Envoltorio v = vistas.get(id);
            if (v != null) v.recomecar();
            call.resolve();
        });
    }

    private void garantirCamada() {
        if (camada != null && camada.getParent() != null) return;
        ViewGroup raiz = getActivity().findViewById(android.R.id.content);
        camada = new FrameLayout(getContext());
        camada.setClipChildren(false);
        camada.setLayoutParams(new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        raiz.addView(camada);
        // a camada fica sem fundo: só os widgets recebem toque; o resto atravessa para a WebView
    }


    /** Vista do widget que anota por que o Android não conseguiu desenhar (o texto "Não foi possível adicionar widget"). */
    private static class Vista extends AppWidgetHostView {
        volatile String falha = null;
        RemoteViews ultimo = null;
        private AppWidgetProviderInfo info = null;
        /** Pede ao app dono do widget que mande o desenho de novo; quem cria a vista preenche. */
        Runnable pedirDeNovo = null;
        private int pedidos = 0;
        Runnable aoDesenhar = null;

        /**
         * O widget é desenhado com o tema padrão do Android (DeviceDefault), não com o tema do nosso app: vários widgets usam
         * atributos desse tema para medir e pintar (ex.: ?android:attr/...). Com o tema errado o Android diz "You must supply a
         * layout_height attribute" e o widget não aparece. O contexto base é o do APLICATIVO e não o da tela (AppCompat): o inflador da tela
         * tem a fábrica do AppCompat, que troca ImageView por AppCompatImageView e o RemoteViews recusa ("can't use method with
         * RemoteViews: setImageBitmap"); o inflador do aplicativo não tem essa fábrica.
         */
        Vista(Context c) { super(new android.view.ContextThemeWrapper(c.getApplicationContext(), android.R.style.Theme_DeviceDefault_DayNight)); }

        @Override public void setAppWidget(int id, AppWidgetProviderInfo i) { info = i; super.setAppWidget(id, i); }

        @Override public void updateAppWidget(RemoteViews rv) {
            ultimo = rv;
            falha = null;
            pedidos = 0;
            super.updateAppWidget(rv);
            if (rv != null && aoDesenhar != null) post(aoDesenhar);
        }

        @Override protected View getErrorView() {
            falha = descobrir();
            // enquanto o app do widget não mandou o desenho, o Android mostra a tela de erro do desenho inicial: pede de novo
            // (até 6 vezes, a cada 2,5 s) e, quando o desenho chegar, ele substitui esta tela sozinho
            if (ultimo == null && pedirDeNovo != null && pedidos < 6) {
                pedidos++;
                postDelayed(pedirDeNovo, 2500);
            }
            return super.getErrorView();
        }

        /** Repete a montagem à parte só para pegar o erro de verdade (o Android esconde). */
        private String descobrir() {
            try {
                if (ultimo != null) {
                    String nome = "";
                    try { nome = " [" + ultimo.getPackage() + ":" + getContext().createPackageContext(ultimo.getPackage(), 0).getResources().getResourceEntryName(ultimo.getLayoutId()) + "]"; } catch (Throwable ignora) { }
                    try { ultimo.apply(getContext(), new FrameLayout(getContext())); return "O widget mandou um desenho que o Android não conseguiu montar" + nome + "."; }
                    catch (Throwable e) { Throwable r = e; while (r.getCause() != null && r.getCause() != r) r = r.getCause(); String m = r.getClass().getSimpleName() + (r.getMessage() == null ? "" : ": " + r.getMessage()); return (m.length() > 120 ? m.substring(0, 120) : m) + nome; }
                }
                // sem desenho ainda: o erro do desenho inicial do app não é o problema de verdade, é só a espera
                return "Esperando o app do widget mandar o desenho (" + (info == null ? "?" : info.provider.getPackageName()) + "). Se não aparecer, abra esse app uma vez e adicione o widget de novo.";
            } catch (Throwable e) {
                Throwable raiz = e;
                while (raiz.getCause() != null && raiz.getCause() != raiz) raiz = raiz.getCause();
                String m = raiz.getClass().getSimpleName() + (raiz.getMessage() == null ? "" : ": " + raiz.getMessage());
                return m.length() > 160 ? m.substring(0, 160) : m;
            }
        }
    }

    private String erroVista = "";

    /** Pede ao app dono do widget que desenhe de novo (resolve o "Não foi possível adicionar widget" de widgets que ficaram sem atualização). */
    private void pedirAtualizacao(int id, AppWidgetProviderInfo info) {
        try {
            Intent u = new Intent(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
            u.setComponent(info.provider);
            u.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, new int[] { id });
            getContext().sendBroadcast(u);
        } catch (Throwable ignora) { }
    }

    private Envoltorio criarVista(int id) {
        try {
            AppWidgetProviderInfo info = gerente.getAppWidgetInfo(id);
            if (info == null) { erroVista = "O Android não reconhece mais este widget (o app dele foi removido ou atualizado). Remova e adicione de novo."; return null; }
            AppWidgetHostView hv = host.createView(getContext().getApplicationContext(), id, info);
            hv.setAppWidget(id, info);
            if (hv instanceof Vista) ((Vista) hv).pedirDeNovo = () -> pedirAtualizacao(id, info);
            iniciarEscuta();
            pedirAtualizacao(id, info);
            return new Envoltorio(getContext(), id, hv, info);
        } catch (Throwable e) {
            erroVista = "Não consegui abrir este widget (" + e.getClass().getSimpleName() + "). Remova e adicione de novo.";
            return null;
        }
    }

    /** Segurar abre a edição; arrastar na vertical rola a tela do V-Space; o resto vai para o widget. */
    private class Envoltorio extends FrameLayout {
        final int id;
        AppWidgetHostView filho;
        final AppWidgetProviderInfo info;
        /** Em edição o widget só aparece: o toque atravessa para a tela web (alças, mover, redimensionar). */
        boolean passante = false;
        private boolean bloqueado = false;
        /** Foto do último desenho, mostrada na hora enquanto o app do widget ainda não mandou o desenho novo. */
        final ImageView capa;
        boolean temCapa = false;
        private int tentativas = 0;
        String falha() { return filho instanceof Vista ? ((Vista) filho).falha : null; }
        /** Só vale "ok" depois que o app dono do widget mandou o desenho de verdade; antes disso a tela mostra o aviso de espera. */
        boolean desenhado() { return filho instanceof Vista && ((Vista) filho).ultimo != null; }
        private final GestureDetector gesto;
        private final int folga;
        private float y0, ultimoY;
        private boolean rolando = false;
        /** Segurar já abriu a edição: o soltar seguinte é consumido para o clique do widget não disparar junto. */
        private boolean longoDisparado = false;
        private long ultimoEventoGesto = -1;
        private int ultimaAcaoGesto = -1;

        private File arquivo() { return new File(new File(getContext().getFilesDir(), "widgets-cache"), id + ".png"); }

        Envoltorio(Context c, int id, AppWidgetHostView filho, AppWidgetProviderInfo info) {
            super(c);
            this.id = id;
            this.filho = filho;
            this.info = info;
            this.folga = ViewConfiguration.get(c).getScaledTouchSlop();
            capa = new ImageView(c);
            capa.setScaleType(ImageView.ScaleType.FIT_XY);
            addView(capa, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
            try {
                File f = arquivo();
                Bitmap b = f.exists() ? BitmapFactory.decodeFile(f.getAbsolutePath()) : null;
                if (b != null) { capa.setImageBitmap(b); temCapa = true; }
            } catch (Throwable ignora) { }
            addView(filho, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
            if (temCapa) filho.setAlpha(0f);
            ligarFilho();
            gesto = new GestureDetector(c, new GestureDetector.SimpleOnGestureListener() {
                @Override public void onLongPress(MotionEvent e) {
                    if (rolando || bloqueado) return;
                    longoDisparado = true;
                    JSObject o = new JSObject();
                    o.put("id", Envoltorio.this.id);
                    notifyListeners("widgetLongo", o);
                }
            });
            postDelayed(vigia, 3000);
        }

        private void ligarFilho() {
            if (filho instanceof Vista) ((Vista) filho).aoDesenhar = () -> {
                // o desenho de verdade chegou: a foto sai (depois de um instante, para não piscar) e uma foto nova é guardada
                filho.setAlpha(1f);
                postDelayed(() -> capa.setVisibility(View.GONE), 150);
                removeCallbacks(foto);
                postDelayed(foto, 1500);
            };
        }

        private final Runnable foto = () -> {
            try {
                int w = filho.getWidth(), h = filho.getHeight();
                if (w < 8 || h < 8 || !desenhado()) return;
                float k = Math.min(1f, 640f / Math.max(w, h));
                final Bitmap b = Bitmap.createBitmap(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)), Bitmap.Config.ARGB_8888);
                Canvas cv = new Canvas(b);
                cv.scale(k, k);
                filho.draw(cv);
                new Thread(() -> {
                    try {
                        File f = arquivo();
                        File pasta = f.getParentFile();
                        if (pasta != null) pasta.mkdirs();
                        FileOutputStream o = new FileOutputStream(f);
                        b.compress(Bitmap.CompressFormat.PNG, 100, o);
                        o.close();
                    } catch (Throwable ignora) { }
                }).start();
            } catch (Throwable ignora) { }
        };

        /** Enquanto o app do widget não mandou o desenho, insiste: pede de novo, cutuca o widget e, por fim, refaz a vista. */
        private final Runnable vigia = new Runnable() {
            @Override public void run() {
                if (desenhado() || tentativas >= 30 || getParent() == null) return;
                tentativas++;
                int k = tentativas % 3;
                try {
                    if (k == 1) pedirAtualizacao(id, info);
                    else if (k == 2) {
                        float d = densidade();
                        int w = Math.max(40, Math.round(getWidth() / d)) + (tentativas % 2), h = Math.max(40, Math.round(getHeight() / d));
                        Bundle o = new Bundle();
                        o.putInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, w);
                        o.putInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, w);
                        o.putInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, h);
                        o.putInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, h);
                        gerente.updateAppWidgetOptions(id, o);
                    } else {
                        iniciarEscuta();
                        AppWidgetHostView novo = host.createView(getContext().getApplicationContext(), id, info);
                        novo.setAppWidget(id, info);
                        if (novo instanceof Vista) ((Vista) novo).pedirDeNovo = () -> pedirAtualizacao(id, info);
                        removeView(filho);
                        filho = novo;
                        if (temCapa) filho.setAlpha(0f);
                        addView(filho, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
                        ligarFilho();
                    }
                } catch (Throwable ignora) { }
                postDelayed(this, 3000);
            }
        };

        void recomecar() {
            tentativas = 0;
            if (filho instanceof Vista) ((Vista) filho).pedidos = 0;
            removeCallbacks(vigia);
            if (!desenhado()) post(vigia);
        }

        /** Alimenta o detector de segurar uma vez por evento (interceptação e toque podem ver o mesmo). */
        private void alimentarGesto(MotionEvent e) {
            if (e.getEventTime() == ultimoEventoGesto && e.getActionMasked() == ultimaAcaoGesto) return;
            ultimoEventoGesto = e.getEventTime();
            ultimaAcaoGesto = e.getActionMasked();
            gesto.onTouchEvent(e);
        }

        @Override
        public boolean dispatchTouchEvent(MotionEvent e) {
            if (e.getActionMasked() == MotionEvent.ACTION_DOWN) { bloqueado = passante; longoDisparado = false; }
            if (bloqueado) return false;
            return super.dispatchTouchEvent(e);
        }

        @Override
        public boolean onInterceptTouchEvent(MotionEvent e) {
            switch (e.getActionMasked()) {
                case MotionEvent.ACTION_DOWN:
                    y0 = e.getY(); ultimoY = y0; rolando = false; longoDisparado = false;
                    alimentarGesto(e);
                    break;
                case MotionEvent.ACTION_MOVE:
                    if (!rolando && Math.abs(e.getY() - y0) > folga) {
                        // virou rolagem: cancela o segurar pendente e assume o gesto
                        rolando = true; ultimoY = e.getY();
                        MotionEvent cancelamento = MotionEvent.obtain(e);
                        cancelamento.setAction(MotionEvent.ACTION_CANCEL);
                        alimentarGesto(cancelamento);
                        cancelamento.recycle();
                        return true;
                    }
                    if (!rolando) alimentarGesto(e);
                    break;
                case MotionEvent.ACTION_UP:
                case MotionEvent.ACTION_CANCEL:
                    alimentarGesto(e);
                    // segurar já abriu a edição: intercepta o soltar para o filho receber cancelamento, não clique
                    if (longoDisparado) return true;
                    break;
                default: break;
            }
            return false;
        }

        @Override
        public boolean onTouchEvent(MotionEvent e) {
            if (!rolando) alimentarGesto(e);
            if (e.getActionMasked() == MotionEvent.ACTION_MOVE && rolando) {
                float dy = (ultimoY - e.getY()) / densidade();
                ultimoY = e.getY();
                JSObject o = new JSObject();
                o.put("dy", dy);
                notifyListeners("widgetRolar", o);
            }
            if (e.getActionMasked() == MotionEvent.ACTION_UP || e.getActionMasked() == MotionEvent.ACTION_CANCEL) {
                rolando = false;
                longoDisparado = false;
            }
            return true;
        }
    }
}
