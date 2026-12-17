package tech.vetorial.vspace;

import android.app.Notification;
import android.app.RemoteInput;
import android.app.ActivityOptions;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.PixelFormat;
import android.graphics.drawable.GradientDrawable;
import android.media.MediaMetadata;
import android.media.session.MediaController;
import android.media.session.MediaSessionManager;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.service.notification.StatusBarNotification;
import android.text.TextUtils;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.view.animation.LinearInterpolator;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

/**
 * A ilha por cima dos outros apps ("Aparecer sobre outros apps"). Só aparece quando há algo: música tocando, corrida ou
 * entrega, ou um recado que acabou de chegar. Com o V-Space na frente ela sai, porque a tela inicial já tem a ilha dela.
 * As listas de apps são as mesmas de app/src/ilha.ts.
 */
final class IlhaFlutuante {
    static final String PREFS = "vspace.ilha";
    private static final long CICLO = 2000, PASSAGEM = 7000;

    private static final Set<String> VIAGENS = new HashSet<>(Arrays.asList("com.ubercab", "com.app99.passenger", "com.taxis99", "sinet.startup.inDriver", "com.cabify.rider", "com.xiaojukeji.didi.brazil.customer"));
    private static final Set<String> ENTREGAS = new HashSet<>(Arrays.asList("com.ubercab.eats", "br.com.brainweb.ifood", "com.grability.rappi", "com.mercadolibre", "com.shopee.br", "com.amazon.mShop.android.shopping", "br.com.correios.preatendimento", "com.alibaba.aliexpresshd"));
    private static final Set<String> RECADOS = new HashSet<>(Arrays.asList("com.whatsapp", "com.whatsapp.w4b", "com.facebook.orca", "com.facebook.mlite", "org.telegram.messenger", "com.instagram.android", "com.google.android.apps.messaging", "com.samsung.android.messaging", "com.android.mms", "org.thoughtcrime.securesms", "com.google.android.gm", "com.microsoft.office.outlook", "com.yahoo.mobile.client.android.mail", "com.nu.production", "com.itau", "com.bradesco", "br.com.bb.android", "br.com.gabba.Caixa", "com.santander.app", "br.com.intermedium", "com.c6bank.app", "com.picpay", "com.mercadopago.wallet"));

    private final Context c;
    private final WindowManager janelas;
    private final Handler relogio = new Handler(Looper.getMainLooper());
    private final Set<String> vistos = new HashSet<>();
    private boolean primeira = true;
    private LinearLayout ilha;
    private String desenhado = "";
    private String recado = null;
    private long recadoAte = 0;
    private boolean comBotoes = false, respondendo = false;
    private final Set<String> ocultos = new HashSet<>();
    private String musicaFora = null; // assinatura da faixa jogada para o lado
    private boolean musicaForaTocando = false;
    private String chaveAtual = null; // notificação que está desenhada agora

    IlhaFlutuante(Context c) {
        this.c = c;
        this.janelas = (WindowManager) c.getSystemService(Context.WINDOW_SERVICE);
    }

    private final Runnable ciclo = new Runnable() {
        @Override public void run() {
            try { atualizar(); } catch (Throwable ignora) { tirar(); }
            relogio.postDelayed(this, CICLO);
        }
    };

    void ligar() { relogio.removeCallbacks(ciclo); relogio.post(ciclo); }
    void desligar() { relogio.removeCallbacks(ciclo); tirar(); }

    private static String marca(StatusBarNotification s) {
        Bundle e = s.getNotification().extras;
        return s.getKey() + "|" + e.getCharSequence(Notification.EXTRA_TITLE) + "|" + e.getCharSequence(Notification.EXTRA_TEXT);
    }

    private static boolean eRecado(StatusBarNotification s) {
        Notification n = s.getNotification();
        String cat = n.category == null ? "" : n.category;
        if ("promo".equals(cat) || (n.flags & Notification.FLAG_ONGOING_EVENT) != 0) return false;
        return "msg".equals(cat) || "email".equals(cat) || "social".equals(cat) || RECADOS.contains(s.getPackageName());
    }

    private static boolean eAndamento(StatusBarNotification s) {
        Notification n = s.getNotification();
        if ("promo".equals(n.category) || RECADOS.contains(s.getPackageName())) return false;
        boolean fixo = (n.flags & Notification.FLAG_ONGOING_EVENT) != 0;
        if ("navigation".equals(n.category) || "stopwatch".equals(n.category)) return true;
        String p = s.getPackageName();
        if (!VIAGENS.contains(p) && !ENTREGAS.contains(p)) return false;
        String t = (n.extras.getCharSequence(Notification.EXTRA_TITLE) + " " + n.extras.getCharSequence(Notification.EXTRA_TEXT)).toLowerCase();
        return fixo || t.matches("(?s).*(a caminho|chegando|chegou|chega |saiu para|entrega|motorista|entregador|preparando|corrida|viagem| min).*");
    }

    private Set<String> chavesAtivas() {
        Set<String> k = new HashSet<>();
        for (StatusBarNotification s : MusicaListener.ativas()) k.add(s.getKey());
        return k;
    }

    private static String assinaturaDe(MediaController mc) {
        MediaMetadata m = mc.getMetadata();
        return m == null ? "" : m.getText(MediaMetadata.METADATA_KEY_TITLE) + "|" + m.getText(MediaMetadata.METADATA_KEY_ARTIST);
    }

    private MediaController tocando() {
        try {
            MediaSessionManager m = (MediaSessionManager) c.getSystemService(Context.MEDIA_SESSION_SERVICE);
            for (MediaController mc : m.getActiveSessions(new ComponentName(c, MusicaListener.class))) {
                PlaybackState p = mc.getPlaybackState();
                if (p != null && p.getState() == PlaybackState.STATE_PLAYING && !(musicaFora != null && musicaFora.equals(assinaturaDe(mc)) && musicaForaTocando)) return mc;
            }
        } catch (Throwable ignora) { }
        return null;
    }

    private void atualizar() {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        boolean avisos = p.getBoolean("avisos", true);
        StatusBarNotification andamento = null, novo = null;
        Set<String> agora = new HashSet<>();
        ocultos.retainAll(chavesAtivas());
        if (avisos) for (StatusBarNotification s : MusicaListener.ativas()) {
            if (ocultos.contains(s.getKey())) continue;
            if (eRecado(s)) {
                String m = marca(s);
                agora.add(m);
                if (!primeira && !vistos.contains(m) && novo == null) novo = s;
            } else if (andamento == null && eAndamento(s)) andamento = s;
        }
        vistos.clear(); vistos.addAll(agora); primeira = false;

        android.os.PowerManager energia = (android.os.PowerManager) c.getSystemService(Context.POWER_SERVICE);
        boolean podeAparecer = p.getBoolean("fora", true) && MainActivity.naFrente <= 0 && (energia == null || energia.isInteractive())
            && (Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(c))
            && c.getResources().getConfiguration().orientation != Configuration.ORIENTATION_LANDSCAPE;
        if (!podeAparecer) { recado = null; tirarAnimado(); return; }

        if (novo != null && !respondendo) { recado = novo.getKey(); recadoAte = System.currentTimeMillis() + PASSAGEM; comBotoes = false; }
        if (recado != null && !respondendo && !comBotoes && System.currentTimeMillis() > recadoAte) recado = null;
        if (respondendo) return; // não redesenha enquanto a pessoa digita

        StatusBarNotification s = recado == null ? null : MusicaListener.achar(recado);
        if (s == null) { recado = null; comBotoes = false; s = andamento; }
        if (s != null) desenharAviso(s, p.getBoolean("sigilo", false), recado != null);
        else {
            MediaController mc = tocando();
            if (mc != null) desenharMusica(mc); else tirarAnimado();
        }
    }

    // ---- desenho ----

    private int dp(int v) { return Math.round(v * c.getResources().getDisplayMetrics().density); }

    private TextView texto(String t, int tamanho, int cor) {
        TextView v = new TextView(c);
        v.setText(t);
        v.setTextColor(cor);
        v.setTextSize(tamanho);
        v.setSingleLine(true);
        v.setEllipsize(TextUtils.TruncateAt.END);
        return v;
    }

    private GradientDrawable fundo(int cor, int raio) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(cor);
        g.setCornerRadius(dp(raio));
        return g;
    }

    private TextView botao(String rotulo, String descricao, Runnable acao) {
        TextView b = texto(rotulo, 15, 0xFFFFFFFF);
        b.setContentDescription(descricao);
        b.setGravity(Gravity.CENTER);
        b.setMinWidth(dp(40));
        b.setMinHeight(dp(40));
        b.setPadding(dp(8), 0, dp(8), 0);
        b.setBackground(fundo(0x22FFFFFF, 20));
        b.setOnClickListener(v -> acao.run());
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, dp(40));
        lp.leftMargin = dp(6);
        b.setLayoutParams(lp);
        return b;
    }

    private LinearLayout linha() {
        LinearLayout l = new LinearLayout(c);
        l.setOrientation(LinearLayout.HORIZONTAL);
        l.setGravity(Gravity.CENTER_VERTICAL);
        return l;
    }

    private LinearLayout titulos(String a, String b) {
        LinearLayout t = new LinearLayout(c);
        t.setOrientation(LinearLayout.VERTICAL);
        t.addView(texto(a, 14, 0xFFFFFFFF));
        if (!b.isEmpty()) t.addView(texto(b, 12, 0xB3FFFFFF));
        t.setLayoutParams(new LinearLayout.LayoutParams(0, -2, 1));
        return t;
    }

    private void desenharMusica(MediaController mc) {
        MediaMetadata m = mc.getMetadata();
        String titulo = m == null ? "" : String.valueOf(m.getText(MediaMetadata.METADATA_KEY_TITLE));
        String artista = m == null || m.getText(MediaMetadata.METADATA_KEY_ARTIST) == null ? "" : String.valueOf(m.getText(MediaMetadata.METADATA_KEY_ARTIST));
        String assinatura = "m|" + titulo + "|" + artista;
        if (assinatura.equals(desenhado)) return;
        LinearLayout l = linha();
        l.addView(titulos("null".equals(titulo) || titulo.isEmpty() ? "Tocando" : titulo, artista));
        l.addView(botao("⏮", "Faixa anterior", () -> mc.getTransportControls().skipToPrevious()));
        l.addView(botao("⏸", "Pausar", () -> mc.getTransportControls().pause()));
        l.addView(botao("⏭", "Próxima faixa", () -> mc.getTransportControls().skipToNext()));
        mostrar(l, assinatura, null);
    }

    private void desenharAviso(StatusBarNotification s, boolean sigilo, boolean ehRecado) {
        Notification n = s.getNotification();
        String app = s.getPackageName();
        try { app = String.valueOf(c.getPackageManager().getApplicationLabel(c.getPackageManager().getApplicationInfo(app, 0))); } catch (Exception ignora) { }
        CharSequence t = n.extras.getCharSequence(Notification.EXTRA_TITLE), x = n.extras.getCharSequence(Notification.EXTRA_TEXT);
        if (sigilo || n.visibility == Notification.VISIBILITY_SECRET) { t = app; x = "Nova notificação"; }
        String titulo = t == null || t.length() == 0 ? app : t.toString();
        String resto = x == null ? "" : x.toString();
        chaveAtual = s.getKey();
        String assinatura = "a|" + s.getKey() + "|" + titulo + "|" + resto + "|" + comBotoes;
        if (assinatura.equals(desenhado)) return;

        LinearLayout coluna = new LinearLayout(c);
        coluna.setOrientation(LinearLayout.VERTICAL);
        LinearLayout topo = linha();
        topo.addView(titulos(titulo, resto));
        coluna.addView(topo);
        if (!ehRecado && (VIAGENS.contains(s.getPackageName()) || ENTREGAS.contains(s.getPackageName()))) coluna.addView(pista(ENTREGAS.contains(s.getPackageName()) ? "🛵" : "🚗"));
        if (ehRecado && comBotoes) {
            LinearLayout acoes = linha();
            acoes.setGravity(Gravity.END);
            acoes.setPadding(0, dp(8), 0, 0);
            if (MusicaListener.acaoDeTexto(n) != null) acoes.addView(botao("Responder", "Responder", () -> abrirCaixa(s)));
            else if (MusicaListener.acaoDeResponder(n) != null) acoes.addView(botao("Responder", "Responder no app", () -> { enviar(MusicaListener.acaoDeResponder(n).actionIntent, null); fechar(); }));
            if (MusicaListener.acaoDeLido(n) != null) acoes.addView(botao("Marcar como lido", "Marcar como lido", () -> { if (enviar(MusicaListener.acaoDeLido(n).actionIntent, null)) MusicaListener.dispensar(s.getKey()); fechar(); }));
            acoes.addView(botao("✕", "Fechar", this::fechar));
            coluna.addView(acoes);
        }
        mostrar(coluna, assinatura, () -> {
            if (n.contentIntent != null) enviar(n.contentIntent, null);
            fechar();
        });
    }

    /** O carrinho (ou a moto) andando. É só animação: a notificação não diz onde o motorista está. */
    private View pista(String desenho) {
        FrameLayout pista = new FrameLayout(c);
        TextView carro = texto(desenho, 14, 0xFFFFFFFF);
        pista.addView(carro, new FrameLayout.LayoutParams(-2, -2));
        carro.setScaleX(-1);
        pista.post(() -> {
            android.animation.ObjectAnimator a = android.animation.ObjectAnimator.ofFloat(carro, "translationX", 0f, Math.max(0, pista.getWidth() - carro.getWidth()));
            a.setDuration(6000);
            a.setRepeatCount(android.animation.ValueAnimator.INFINITE);
            a.setInterpolator(new LinearInterpolator());
            a.start();
        });
        return pista;
    }

    private void abrirCaixa(StatusBarNotification s) {
        Notification.Action a = MusicaListener.acaoDeTexto(s.getNotification());
        if (a == null || ilha == null) return;
        respondendo = true;
        LinearLayout l = linha();
        l.setPadding(0, dp(8), 0, 0);
        EditText campo = new EditText(c);
        campo.setHint("Sua resposta");
        campo.setSingleLine(true);
        campo.setTextColor(0xFFFFFFFF);
        campo.setHintTextColor(0x99FFFFFF);
        campo.setTextSize(15);
        l.addView(campo, new LinearLayout.LayoutParams(0, -2, 1));
        l.addView(botao("Enviar", "Enviar", () -> {
            String t = campo.getText().toString().trim();
            if (t.isEmpty()) return;
            Bundle valores = new Bundle();
            for (RemoteInput i : a.getRemoteInputs()) if (i.getAllowFreeFormInput()) valores.putCharSequence(i.getResultKey(), t);
            Intent dados = new Intent();
            RemoteInput.addResultsToIntent(a.getRemoteInputs(), dados, valores);
            if (enviar(a.actionIntent, dados)) fechar(); else campo.setError("Não consegui enviar. Abra o app.");
        }));
        l.addView(botao("✕", "Fechar", this::fechar));
        ilha.removeViewAt(ilha.getChildCount() - 1); // tira os botões
        ilha.addView(l);
        // para o teclado abrir, a janela precisa aceitar foco
        WindowManager.LayoutParams lp = (WindowManager.LayoutParams) ilha.getLayoutParams();
        lp.flags &= ~WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE;
        janelas.updateViewLayout(ilha, lp);
        campo.requestFocus();
        campo.postDelayed(() -> {
            android.view.inputmethod.InputMethodManager im = (android.view.inputmethod.InputMethodManager) c.getSystemService(Context.INPUT_METHOD_SERVICE);
            if (im != null) im.showSoftInput(campo, 0);
        }, 200);
    }

    private boolean enviar(android.app.PendingIntent alvo, Intent dados) {
        try {
            Bundle opcoes = null;
            if (Build.VERSION.SDK_INT >= 34) opcoes = ActivityOptions.makeBasic().setPendingIntentBackgroundActivityStartMode(ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED).toBundle();
            alvo.send(c, 0, dados, null, null, null, opcoes);
            return true;
        } catch (Exception e) { return false; }
    }

    /** Arrastou para a direita: o que estava na ilha sai e ela volta ao normal. */
    private void jogarParaOLado() {
        View v = ilha;
        if (v == null) return;
        if (recado != null) { ocultos.add(recado); MusicaListener.dispensar(recado); recado = null; comBotoes = false; }
        else if (desenhado.startsWith("m|")) { MediaController mc = tocando(); if (mc != null) { musicaFora = assinaturaDe(mc); musicaForaTocando = true; } }
        else if (chaveAtual != null) ocultos.add(chaveAtual);
        ilha = null; desenhado = ""; respondendo = false;
        v.animate().translationX(v.getWidth() + dp(40)).alpha(0f).setDuration(200)
            .withEndAction(() -> { try { janelas.removeView(v); } catch (Exception ignora) { } }).start();
    }

    private void fechar() { recado = null; comBotoes = false; respondendo = false; tirarAnimado(); }

    private void mostrar(View conteudo, String assinatura, Runnable aoTocar) {
        final boolean jaEstava = ilha != null;
        tirar();
        ilha = new LinearLayout(c) {
            private float y0;
            private boolean puxou;
            /** Arrastar para baixo num recado abre os botões; o toque simples segue para quem estiver embaixo do dedo. */
            private float x0;
            @Override public boolean onInterceptTouchEvent(MotionEvent e) {
                if (e.getActionMasked() == MotionEvent.ACTION_DOWN) { y0 = e.getRawY(); x0 = e.getRawX(); puxou = false; }
                if (e.getActionMasked() != MotionEvent.ACTION_MOVE) return false;
                boolean lado = e.getRawX() - x0 > dp(24) && e.getRawX() - x0 > 1.5f * Math.abs(e.getRawY() - y0);
                return lado || (e.getRawY() - y0 > dp(24) && recado != null && !comBotoes);
            }
            @Override public boolean onTouchEvent(MotionEvent e) {
                if (e.getActionMasked() == MotionEvent.ACTION_DOWN) { y0 = e.getRawY(); x0 = e.getRawX(); puxou = false; return true; }
                if (e.getActionMasked() == MotionEvent.ACTION_UP && e.getRawX() - x0 > dp(70) && e.getRawX() - x0 > 1.5f * Math.abs(e.getRawY() - y0)) { jogarParaOLado(); return true; }
                if (e.getActionMasked() == MotionEvent.ACTION_MOVE && !puxou && e.getRawY() - y0 > dp(24) && recado != null && !comBotoes) {
                    puxou = true; comBotoes = true;
                    relogio.removeCallbacks(ciclo); relogio.post(ciclo);
                } else if (e.getActionMasked() == MotionEvent.ACTION_UP && !puxou && Math.abs(e.getRawY() - y0) < dp(10) && aoTocar != null && !respondendo) aoTocar.run();
                return true;
            }
        };
        ilha.setOrientation(LinearLayout.VERTICAL);
        ilha.setPadding(dp(18), dp(8), dp(12), dp(8));
        ilha.setBackground(fundo(0xFF050408, 28));
        ilha.addView(conteudo, new LinearLayout.LayoutParams(-1, -2));
        int largura = Math.min(c.getResources().getDisplayMetrics().widthPixels - dp(24), dp(360));
        WindowManager.LayoutParams lp = new WindowManager.LayoutParams(largura, -2,
            Build.VERSION.SDK_INT >= 26 ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY : WindowManager.LayoutParams.TYPE_PHONE,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL, PixelFormat.TRANSLUCENT);
        lp.gravity = Gravity.TOP | Gravity.CENTER_HORIZONTAL;
        lp.y = dp(4);
        janelas.addView(ilha, lp);
        desenhado = assinatura;
        if (!jaEstava) {
            // sai de dentro da barra de notificações: começa acima da tela e desce
            final View nova = ilha;
            nova.setAlpha(0f);
            nova.post(() -> {
                nova.setTranslationY(-(nova.getHeight() + dp(40)));
                nova.setAlpha(1f);
                nova.animate().translationY(0).setDuration(380).setInterpolator(new android.view.animation.OvershootInterpolator(0.9f)).start();
            });
        }
    }

    /** Volta para dentro da barra de notificações e some. */
    private void tirarAnimado() {
        final View v = ilha;
        if (v == null) return;
        ilha = null; desenhado = ""; respondendo = false;
        v.animate().translationY(-(v.getHeight() + dp(40))).setDuration(260).setInterpolator(new android.view.animation.AccelerateInterpolator())
            .withEndAction(() -> { try { janelas.removeView(v); } catch (Exception ignora) { } }).start();
    }

    private void tirar() {
        if (ilha != null) try { janelas.removeView(ilha); } catch (Exception ignora) { }
        ilha = null;
        desenhado = "";
        respondendo = false;
    }
}
