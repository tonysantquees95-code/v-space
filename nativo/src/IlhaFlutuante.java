package tech.vetorial.vspace;

import android.app.Notification;
import android.app.RemoteInput;
import android.app.ActivityOptions;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PixelFormat;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.media.MediaMetadata;
import android.media.session.MediaController;
import android.media.session.MediaSessionManager;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.provider.Settings;
import android.service.notification.StatusBarNotification;
import android.text.TextUtils;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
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
 * A ilha por cima dos outros apps ("Aparecer sobre outros apps"). É a MESMA ilha da tela inicial
 * (app/src/telas/Ilha.tsx): mesmo desenho, mesmo player, mesmos gestos — tocar abre o painel dela,
 * arrastar para a direita tira da ilha, arrastar para baixo num recado abre a resposta. O desenho vem
 * de ILHA_DESENHO (app/src/ilha.ts); as constantes ILHA_* abaixo espelham aqueles números e o teste
 * app/teste/ilha.test.mjs quebra se um lado divergir do outro. A forma, a carinha e a barra preta são
 * as que a pessoa escolheu no Estúdio (chegam por configurarIlha, nas preferências).
 * Só aparece quando há algo: música, corrida ou entrega, ou um recado que acabou de chegar. Com o
 * V-Space na frente ela sai, porque a tela inicial já tem a ilha dela.
 */
final class IlhaFlutuante {
    static final String PREFS = "vspace.ilha";
    private static final long CICLO = 2000, PASSAGEM = 7000;

    // ILHA_DESENHO (app/src/ilha.ts) — não mude um número aqui sem mudar lá (e no index.css).
    static final int ILHA_FUNDO = 0xFF050408;
    static final int ILHA_NEON = 0xFF22D3EE;
    static final int ILHA_RAIO = 28;
    static final int ILHA_RAIO_NOTCH_CIMA = 12;
    static final int ILHA_RAIO_NOTCH_BAIXO = 26;
    static final int ILHA_RAIO_BARRA_PRETA_BAIXO = 26;
    static final int ILHA_TOPO = 4;
    static final int ILHA_LARGURA = 290;
    static final int ILHA_MARGEM = 24;
    static final int ILHA_LARGURA_MUSICA = 340;
    static final int ILHA_MARGEM_MUSICA = 16;
    static final int ILHA_LARGURA_ABERTA = 520;
    static final int ILHA_MARGEM_ABERTA = 20;
    static final int ILHA_TOPO_ALTURA = 46;
    static final int ILHA_TOPO_ALTURA_MUSICA = 50;
    static final int ILHA_TOPO_PAD_V = 6;
    static final int ILHA_TOPO_PAD_H = 18;
    static final int ILHA_TOPO_PAD_ESQ_MUSICA = 14;
    static final int ILHA_TOPO_PAD_DIR_MUSICA = 2;
    static final int ILHA_TOPO_GAP = 10;
    static final int ILHA_TOPO_GAP_MUSICA = 8;
    static final int ILHA_TEXTO = 14;
    static final int ILHA_FAIXA_ARTISTA = 12;
    static final int ILHA_CONTROLE_LARGURA = 34;
    static final int ILHA_CONTROLE_ALTURA = 44;
    static final int ILHA_CONTROLE_ICONE = 18;
    static final int ILHA_CONTROLES_PAD_DIR = 6;
    static final int ILHA_FACE_ALTURA = 24;
    static final int ILHA_FACE_GAP = 5;
    static final int ILHA_OLHO_LARGURA = 15;
    static final int ILHA_OLHO_ALTURA = 19;
    static final int ILHA_PUPILA = 8;
    static final int ILHA_PUPILA_ESQ = 4;
    static final int ILHA_PUPILA_TOPO = 6;
    static final int ILHA_ONDA_LARGURA = 3;
    static final int ILHA_ONDA_ALTURA = 18;
    static final int ILHA_ITEM_FUNDO = 0x14FFFFFF;
    static final int ILHA_ITEM_RAIO = 18;
    static final int ILHA_ACAO_FUNDO = 0x1FFFFFFF;
    static final int ILHA_ACAO_RAIO = 20;
    static final int ILHA_ACAO_ALTURA = 40;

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
    private boolean comBotoes = false, respondendo = false, musicaAberta = false;
    private final Set<String> ocultos = new HashSet<>();
    private String musicaFora = null; // assinatura da faixa jogada para o lado
    private boolean musicaForaTocando = false;
    private String ultimaMusica = null; // faixa que a ilha mostrou: pausada, ela fica (igual à home)
    private String chaveAtual = null; // notificação que está desenhada agora
    private StatusBarNotification ultimoAndamento = null; // histerese: segura a corrida/entrega no vão entre republicações
    private long ultimoAndamentoAte = 0;
    private String chaveDesenho = ""; // desenho sem o texto: mudança só de texto não reconstrói a janela na hora
    private long desenhadoEm = 0;
    // decisão do Toni (2026-12-24): ilha fixa só na tela inicial. Por cima de outros apps ela só
    // espiada quando chega notificação/atividade nova, mostra e some — nada de sobreposição fixa.
    private String espiadaChave = null;
    private long espiadaAte = 0;
    private View corpoAtual = null; // painel aberto desenhado agora (a caixa de resposta entra no lugar dele)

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
        return fixo || t.matches("(?s).*(a caminho|chegando|chegou|chega |saiu para|entrega|motorista|entregador|preparando|corrida|viagem|embarque|encontre|placa|destino| min| km).*");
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

    /** A sessão da ilha: tocando, ou a mesma faixa pausada (na home o player pausado continua na ilha). */
    private MediaController sessao() {
        try {
            MediaSessionManager m = (MediaSessionManager) c.getSystemService(Context.MEDIA_SESSION_SERVICE);
            MediaController pausada = null;
            for (MediaController mc : m.getActiveSessions(new ComponentName(c, MusicaListener.class))) {
                PlaybackState p = mc.getPlaybackState();
                if (p == null) continue;
                String sig = assinaturaDe(mc);
                boolean fora = musicaFora != null && musicaFora.equals(sig) && (musicaForaTocando || p.getState() != PlaybackState.STATE_PLAYING);
                if (fora) continue;
                if (p.getState() == PlaybackState.STATE_PLAYING) return mc;
                if (p.getState() == PlaybackState.STATE_PAUSED && sig.equals(ultimaMusica)) pausada = mc;
            }
            return pausada;
        } catch (Throwable ignora) { }
        return null;
    }

    private void atualizar() {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        boolean avisos = p.getBoolean("avisos", true);
        StatusBarNotification andamento = null, novo = null;
        Set<String> agora = new HashSet<>();
        int conta = 0;
        ocultos.retainAll(chavesAtivas());
        if (avisos) for (StatusBarNotification s : MusicaListener.ativas()) {
            if (ocultos.contains(s.getKey())) continue;
            if (eRecado(s)) {
                conta++;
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

        // histerese: Uber/entrega republica a notificação a cada atualização; se a leitura pegar o vão,
        // a ilha segura o último andamento por 20 s em vez de sumir e voltar piscando
        if (andamento != null) { ultimoAndamento = andamento; ultimoAndamentoAte = System.currentTimeMillis() + 20000; }
        else if (ultimoAndamento != null && System.currentTimeMillis() < ultimoAndamentoAte && !ocultos.contains(ultimoAndamento.getKey())) andamento = ultimoAndamento;
        else ultimoAndamento = null;
        if (novo != null && !respondendo) { recado = novo.getKey(); recadoAte = System.currentTimeMillis() + PASSAGEM; comBotoes = false; }
        if (recado != null && !respondendo && !comBotoes && System.currentTimeMillis() > recadoAte) recado = null;
        if (respondendo) return; // não redesenha enquanto a pessoa digita

        String desenho = p.getString("forma", "Notch") + "|" + p.getString("face", "Olhinhos") + "|" + p.getBoolean("barraPreta", true);
        StatusBarNotification s = recado == null ? null : MusicaListener.achar(recado);
        if (s == null) { recado = null; comBotoes = false; s = andamento; }
        MediaController mc = s == null ? sessao() : null;
        // espiada passageira: chave nova (notificação/atividade/faixa que chegou) mostra por PASSAGEM
        // e some; atualização de texto da mesma atividade (ETA) não reabre nem mantém a sobreposição.
        // Painel aberto pela pessoa fica até ela fechar.
        String chaveEspiada = s != null ? "a|" + s.getKey() : mc != null ? "m|" + assinaturaDe(mc) : null;
        if (chaveEspiada == null) { espiadaChave = null; tirarAnimado(); return; }
        if (!chaveEspiada.equals(espiadaChave)) { espiadaChave = chaveEspiada; espiadaAte = System.currentTimeMillis() + PASSAGEM; }
        if (!comBotoes && !musicaAberta && System.currentTimeMillis() > espiadaAte) { tirarAnimado(); return; }
        if (s != null) desenharAviso(s, p, desenho, recado != null, conta);
        else desenharMusica(mc, p, desenho);
    }

    // ---- desenho (o mesmo da home: ver ILHA_DESENHO) ----

    private int dp(int v) { return Math.round(v * c.getResources().getDisplayMetrics().density); }
    private float dpf(float v) { return v * c.getResources().getDisplayMetrics().density; }

    private TextView texto(String t, int tamanho, int cor, boolean negrito) {
        TextView v = new TextView(c);
        v.setText(t);
        v.setTextColor(cor);
        v.setTextSize(tamanho);
        if (negrito) v.setTypeface(Typeface.DEFAULT_BOLD);
        v.setSingleLine(true);
        v.setEllipsize(TextUtils.TruncateAt.END);
        v.setIncludeFontPadding(false);
        return v;
    }

    private GradientDrawable fundo(int cor, int raio) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(cor);
        g.setCornerRadius(dp(raio));
        return g;
    }

    private LinearLayout linha() {
        LinearLayout l = new LinearLayout(c);
        l.setOrientation(LinearLayout.HORIZONTAL);
        l.setGravity(Gravity.CENTER_VERTICAL);
        return l;
    }

    private LinearLayout coluna() {
        LinearLayout l = new LinearLayout(c);
        l.setOrientation(LinearLayout.VERTICAL);
        return l;
    }

    /** A carinha da ilha (Rosto em Ilha.tsx): olhinhos que piscam e, com música tocando, as ondas neon. */
    private final class Rosto extends View {
        private final String face;
        private final boolean viva;
        private final Paint tinta = new Paint(Paint.ANTI_ALIAS_FLAG);

        Rosto(String face, boolean viva) {
            super(c);
            this.face = face == null ? "Olhinhos" : face;
            this.viva = viva;
            setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO);
        }

        private int ondas() { return "Nenhum".equals(face) ? 0 : "Ondas".equals(face) ? 6 : viva ? 3 : 0; }
        private boolean olhos() { return !"Ondas".equals(face) && !"Nenhum".equals(face); }

        @Override protected void onMeasure(int w, int h) {
            int largura = 0;
            if (olhos()) largura += 2 * ("Redondos".equals(face) || "Gatinho".equals(face) ? 18 : ILHA_OLHO_LARGURA) + ILHA_FACE_GAP;
            if (ondas() > 0) largura += (olhos() ? ILHA_FACE_GAP : 0) + ondas() * ILHA_ONDA_LARGURA + (ondas() - 1) * ILHA_FACE_GAP;
            setMeasuredDimension(dp(largura), dp(ILHA_FACE_ALTURA));
        }

        @Override protected void onAttachedToWindow() {
            super.onAttachedToWindow();
            postInvalidateDelayed(60);
        }

        @Override protected void onDraw(Canvas cv) {
            long agora = SystemClock.uptimeMillis();
            float x = 0, meio = getHeight() / 2f;
            if (olhos()) {
                // piscada: igual ao CSS (pisca 4.2s, fecha perto do fim)
                double fase = (agora % 4200) / 4200.0;
                float abre = fase > 0.93 && fase < 1 ? (float) Math.max(0.1, Math.abs(fase - 0.965) / 0.035) : 1f;
                for (int i = 0; i < 2; i++) {
                    float largura = "Redondos".equals(face) || "Gatinho".equals(face) ? 18 : ILHA_OLHO_LARGURA;
                    float altura = "Redondos".equals(face) ? 18 : "Gatinho".equals(face) ? 16 : "Visor".equals(face) ? 11 : ILHA_OLHO_ALTURA;
                    tinta.setStyle(Paint.Style.FILL);
                    tinta.setColor("Gatinho".equals(face) || "Visor".equals(face) ? ILHA_NEON : 0xFFFFFFFF);
                    if ("Visor".equals(face)) tinta.setShadowLayer(dpf(6), 0, 0, ILHA_NEON); else tinta.clearShadowLayer();
                    RectF olho = new RectF(dpf(x), meio - dpf(altura) / 2 * abre, dpf(x + largura), meio + dpf(altura) / 2 * abre);
                    if ("Visor".equals(face)) cv.drawRoundRect(olho, dpf(4), dpf(4), tinta);
                    else cv.drawOval(olho, tinta);
                    tinta.clearShadowLayer();
                    tinta.setColor(ILHA_FUNDO);
                    float pupila = "Gatinho".equals(face) ? 4 : "Visor".equals(face) ? 5 : ILHA_PUPILA;
                    float pupilaAltura = "Gatinho".equals(face) ? 12 : "Visor".equals(face) ? 3 : ILHA_PUPILA;
                    float px = x + ("Redondos".equals(face) ? 5 : "Gatinho".equals(face) ? 7 : "Visor".equals(face) ? 5 : ILHA_PUPILA_ESQ);
                    float py = meio - dpf(altura) / 2 + dpf("Redondos".equals(face) ? 5 : "Gatinho".equals(face) ? 2 : "Visor".equals(face) ? 3 : ILHA_PUPILA_TOPO);
                    cv.drawOval(new RectF(dpf(px), py, dpf(px + pupila), py + dpf(pupilaAltura) * abre), tinta);
                    x += largura + ILHA_FACE_GAP;
                }
            }
            tinta.setColor(ILHA_NEON);
            for (int i = 0; i < ondas(); i++) {
                // onda do CSS: viva .7s até a altura cheia; parada 1.6s, baixinha
                double cicloMs = viva ? 700 : 1600;
                double t = ((agora + (long) ((i * 0.23 % 1.1) * 1000)) % (long) cicloMs) / cicloMs;
                double sobe = 0.5 - 0.5 * Math.cos(t * 2 * Math.PI);
                float escala = (float) (viva ? 0.25 + 0.75 * sobe : 0.25 + 0.30 * sobe);
                float altura = dpf(ILHA_ONDA_ALTURA) * escala;
                cv.drawRoundRect(new RectF(dpf(x), meio - altura / 2, dpf(x + ILHA_ONDA_LARGURA), meio + altura / 2), dpf(1.5f), dpf(1.5f), tinta);
                x += ILHA_ONDA_LARGURA + ILHA_FACE_GAP;
            }
            if (isAttachedToWindow()) postInvalidateDelayed(60);
        }
    }

    /** Ícone de traço branco, o mesmo desenho de app/src/icones.tsx (grade 24): nada de emoji. */
    private final class Icone extends View {
        private final String nome;
        private final int tam;
        private final Paint tinta = new Paint(Paint.ANTI_ALIAS_FLAG);

        Icone(String nome, int tam) {
            super(c);
            this.nome = nome;
            this.tam = tam;
            tinta.setStyle(Paint.Style.STROKE);
            tinta.setColor(0xFFFFFFFF);
            tinta.setStrokeCap(Paint.Cap.ROUND);
            tinta.setStrokeJoin(Paint.Join.ROUND);
        }

        @Override protected void onMeasure(int w, int h) { setMeasuredDimension(dp(tam), dp(tam)); }

        private Path caminho(float... pontos) {
            Path p = new Path();
            float e = dp(tam) / 24f;
            p.moveTo(pontos[0] * e, pontos[1] * e);
            for (int i = 2; i < pontos.length; i += 2) p.lineTo(pontos[i] * e, pontos[i + 1] * e);
            return p;
        }

        @Override protected void onDraw(Canvas cv) {
            float e = dp(tam) / 24f;
            tinta.setStrokeWidth(1.8f * e);
            switch (nome) {
                case "anterior": {
                    Path t = caminho(18, 6.5f, 18, 17.5f, 10, 12);
                    t.close();
                    cv.drawPath(t, tinta);
                    cv.drawPath(caminho(6.5f, 6, 6.5f, 18), tinta);
                    break;
                }
                case "proxima": {
                    Path t = caminho(6, 6.5f, 6, 17.5f, 14, 12);
                    t.close();
                    cv.drawPath(t, tinta);
                    cv.drawPath(caminho(17.5f, 6, 17.5f, 18), tinta);
                    break;
                }
                case "pausar":
                    tinta.setStrokeWidth(2.4f * e);
                    cv.drawPath(caminho(8.5f, 5.5f, 8.5f, 18.5f), tinta);
                    cv.drawPath(caminho(15.5f, 5.5f, 15.5f, 18.5f), tinta);
                    break;
                case "tocar": {
                    tinta.setStrokeWidth(1.9f * e);
                    Path t = caminho(8, 5.5f, 8, 18.5f, 18.5f, 12);
                    t.close();
                    cv.drawPath(t, tinta);
                    break;
                }
                default: // fechar
                    cv.drawPath(caminho(6, 6, 18, 18), tinta);
                    cv.drawPath(caminho(18, 6, 6, 18), tinta);
                    break;
            }
        }
    }

    /** Botão do player: sem fundo, 34x44, ícone de 18 — igual ao .ilha-controles da home. */
    private View controle(String icone, String descricao, int largura, int altura, int tamIcone, Runnable acao) {
        FrameLayout b = new FrameLayout(c);
        b.setContentDescription(descricao);
        b.setClickable(true);
        b.setOnClickListener(v -> acao.run());
        Icone i = new Icone(icone, tamIcone);
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(dp(tamIcone), dp(tamIcone), Gravity.CENTER);
        b.addView(i, lp);
        b.setLayoutParams(new LinearLayout.LayoutParams(dp(largura), dp(altura)));
        return b;
    }

    private LinearLayout titulos(String a, String b) {
        LinearLayout t = coluna();
        t.addView(texto(a, ILHA_TEXTO, 0xFFFFFFFF, true));
        if (!b.isEmpty()) {
            TextView sub = texto(b, ILHA_FAIXA_ARTISTA, 0xB3FFFFFF, false);
            sub.setPadding(0, dp(2), 0, 0);
            t.addView(sub);
        }
        t.setLayoutParams(new LinearLayout.LayoutParams(0, -2, 1));
        return t;
    }

    private void desenharMusica(MediaController mc, SharedPreferences p, String desenho) {
        MediaMetadata m = mc.getMetadata();
        String titulo = m == null || m.getText(MediaMetadata.METADATA_KEY_TITLE) == null ? "" : String.valueOf(m.getText(MediaMetadata.METADATA_KEY_TITLE));
        String artista = m == null || m.getText(MediaMetadata.METADATA_KEY_ARTIST) == null ? "" : String.valueOf(m.getText(MediaMetadata.METADATA_KEY_ARTIST));
        PlaybackState estado = mc.getPlaybackState();
        boolean tocando = estado != null && estado.getState() == PlaybackState.STATE_PLAYING;
        ultimaMusica = assinaturaDe(mc);
        String assinatura = "m|" + desenho + "|" + titulo + "|" + artista + "|" + tocando + "|" + musicaAberta;
        if (assinatura.equals(desenhado)) return;

        LinearLayout coluna = coluna();
        LinearLayout topo = linha();
        topo.setMinimumHeight(dp(ILHA_TOPO_ALTURA_MUSICA));
        topo.setPadding(dp(ILHA_TOPO_PAD_ESQ_MUSICA), dp(ILHA_TOPO_PAD_V), dp(ILHA_CONTROLES_PAD_DIR), dp(ILHA_TOPO_PAD_V));
        Rosto rosto = new Rosto(p.getString("face", "Olhinhos"), tocando);
        topo.addView(rosto);
        LinearLayout faixa = titulos(titulo.isEmpty() ? "Tocando" : titulo, artista);
        faixa.setPadding("Nenhum".equals(p.getString("face", "Olhinhos")) ? 0 : dp(ILHA_TOPO_GAP_MUSICA), 0, dp(ILHA_TOPO_PAD_DIR_MUSICA), 0);
        topo.addView(faixa);
        topo.addView(controle("anterior", "Faixa anterior", ILHA_CONTROLE_LARGURA, ILHA_CONTROLE_ALTURA, ILHA_CONTROLE_ICONE,
            () -> { mc.getTransportControls().skipToPrevious(); redesenharLogo(); }));
        topo.addView(controle(tocando ? "pausar" : "tocar", tocando ? "Pausar" : "Tocar", ILHA_CONTROLE_LARGURA, ILHA_CONTROLE_ALTURA, ILHA_CONTROLE_ICONE,
            () -> { if (tocando) mc.getTransportControls().pause(); else mc.getTransportControls().play(); redesenharLogo(); }));
        topo.addView(controle("proxima", "Próxima faixa", ILHA_CONTROLE_LARGURA, ILHA_CONTROLE_ALTURA, ILHA_CONTROLE_ICONE,
            () -> { mc.getTransportControls().skipToNext(); redesenharLogo(); }));
        coluna.addView(topo);
        if (musicaAberta) {
            // painel aberto da home: o cartão da música, com os mesmos controles maiores
            LinearLayout corpo = coluna();
            corpo.setPadding(dp(10), 0, dp(10), dp(12));
            LinearLayout cartao = linha();
            cartao.setBackground(fundo(ILHA_ITEM_FUNDO, ILHA_ITEM_RAIO));
            cartao.setPadding(dp(6), dp(4), dp(6), dp(4));
            LinearLayout txt = titulos(titulo.isEmpty() ? "Sem título" : titulo, artista);
            txt.setPadding(dp(8), dp(2), dp(8), dp(2));
            txt.setMinimumHeight(dp(44));
            txt.setGravity(Gravity.CENTER_VERTICAL);
            cartao.addView(txt);
            cartao.addView(controle("anterior", "Faixa anterior", 44, 44, 20, () -> { mc.getTransportControls().skipToPrevious(); redesenharLogo(); }));
            cartao.addView(controle(tocando ? "pausar" : "tocar", tocando ? "Pausar" : "Tocar", 44, 44, 20,
                () -> { if (tocando) mc.getTransportControls().pause(); else mc.getTransportControls().play(); redesenharLogo(); }));
            cartao.addView(controle("proxima", "Próxima faixa", 44, 44, 20, () -> { mc.getTransportControls().skipToNext(); redesenharLogo(); }));
            corpo.addView(cartao);
            coluna.addView(corpo);
            corpoAtual = corpo;
        }
        // tocar na ilha abre/fecha o painel dela, igual à home
        mostrar(coluna, assinatura, p, musicaAberta ? ILHA_LARGURA_ABERTA : ILHA_LARGURA_MUSICA,
            musicaAberta ? ILHA_MARGEM_ABERTA : ILHA_MARGEM_MUSICA,
            () -> { musicaAberta = !musicaAberta; desenhado = ""; relogio.removeCallbacks(ciclo); relogio.post(ciclo); });
    }

    private void desenharAviso(StatusBarNotification s, SharedPreferences p, String desenho, boolean ehRecado, int conta) {
        Notification n = s.getNotification();
        String app = s.getPackageName();
        try { app = String.valueOf(c.getPackageManager().getApplicationLabel(c.getPackageManager().getApplicationInfo(app, 0))); } catch (Exception ignora) { }
        boolean sigilo = p.getBoolean("sigilo", false) || n.visibility == Notification.VISIBILITY_SECRET;
        CharSequence t = n.extras.getCharSequence(Notification.EXTRA_TITLE), x = n.extras.getCharSequence(Notification.EXTRA_TEXT);
        String titulo = t == null || t.length() == 0 ? app : t.toString();
        String resto = x == null ? "" : x.toString();
        chaveAtual = s.getKey();
        boolean corrida = !ehRecado && (VIAGENS.contains(s.getPackageName()) || ENTREGAS.contains(s.getPackageName()));
        String assinatura = "a|" + desenho + "|" + s.getKey() + "|" + titulo + "|" + resto + "|" + comBotoes + "|" + conta + "|" + sigilo + "|" + (System.currentTimeMillis() / 60000);
        if (assinatura.equals(desenhado)) return;
        // só o texto mudou (ETA da corrida atualizando): não derruba e recria a janela a cada ciclo —
        // espera 10 s para redesenhar, senão a ilha fica indo e voltando
        String chave = "a|" + desenho + "|" + s.getKey() + "|" + comBotoes + "|" + conta + "|" + sigilo;
        if (chave.equals(chaveDesenho) && System.currentTimeMillis() - desenhadoEm < 10000) return;
        chaveDesenho = chave; desenhadoEm = System.currentTimeMillis();

        LinearLayout coluna = coluna();
        LinearLayout topo = linha();
        topo.setMinimumHeight(dp(ILHA_TOPO_ALTURA));
        topo.setPadding(dp(ILHA_TOPO_PAD_H), dp(ILHA_TOPO_PAD_V), dp(ILHA_TOPO_PAD_H), dp(ILHA_TOPO_PAD_V + (corrida ? 20 : 0)));
        String face = p.getString("face", "Olhinhos");
        if (!"Nenhum".equals(face)) topo.addView(new Rosto(face, false));
        // fechada, a ilha mostra uma linha só (título · texto) e a hora, igual à home
        String linhaTexto = sigilo ? app + ": nova notificação" : titulo + (resto.isEmpty() ? "" : " · " + resto);
        TextView principal = texto(linhaTexto, ILHA_TEXTO, 0xFFFFFFFF, false);
        principal.setPadding("Nenhum".equals(face) ? 0 : dp(ILHA_TOPO_GAP), 0, dp(ILHA_TOPO_GAP), 0);
        principal.setLayoutParams(new LinearLayout.LayoutParams(0, -2, 1));
        topo.addView(principal);
        if (!ehRecado && conta > 0) {
            TextView selo = texto(String.valueOf(conta), 12, ILHA_FUNDO, true);
            selo.setGravity(Gravity.CENTER);
            selo.setMinWidth(dp(20));
            selo.setMinHeight(dp(20));
            selo.setPadding(dp(5), 0, dp(5), 0);
            selo.setBackground(fundo(ILHA_NEON, 10));
            topo.addView(selo);
        } else {
            java.util.Calendar agora = java.util.Calendar.getInstance();
            TextView hora = texto(String.format(java.util.Locale.forLanguageTag("pt-BR"), "%02d:%02d",
                agora.get(java.util.Calendar.HOUR_OF_DAY), agora.get(java.util.Calendar.MINUTE)), 13, 0xFFFFFFFF, false);
            topo.addView(hora);
        }
        if (corrida) {
            FrameLayout caixa = new FrameLayout(c);
            caixa.addView(topo, new FrameLayout.LayoutParams(-1, -2));
            caixa.addView(pista(ENTREGAS.contains(s.getPackageName()) ? "moto" : "carro"),
                new FrameLayout.LayoutParams(-1, dp(17), Gravity.BOTTOM));
            coluna.addView(caixa);
        } else coluna.addView(topo);

        if (comBotoes) {
            // painel aberto da home: cartão do aviso + ações embaixo
            LinearLayout corpo = coluna();
            corpo.setPadding(dp(10), 0, dp(10), dp(12));
            LinearLayout cartao = linha();
            cartao.setBackground(fundo(ILHA_ITEM_FUNDO, ILHA_ITEM_RAIO));
            cartao.setPadding(dp(6), dp(4), dp(6), dp(4));
            LinearLayout txt = titulos(sigilo ? app : titulo, sigilo ? "Conteúdo oculto" : (resto.isEmpty() ? app : app + " · " + resto));
            txt.setPadding(dp(8), dp(2), dp(8), dp(2));
            txt.setMinimumHeight(dp(44));
            txt.setGravity(Gravity.CENTER_VERTICAL);
            txt.setClickable(true);
            txt.setOnClickListener(v -> { if (n.contentIntent != null) enviar(n.contentIntent, null); fechar(); });
            cartao.addView(txt);
            if ((n.flags & Notification.FLAG_ONGOING_EVENT) == 0)
                cartao.addView(controle("fechar", "Dispensar " + titulo, 44, 44, ILHA_CONTROLE_ICONE, () -> {
                    MusicaListener.dispensar(s.getKey());
                    fechar();
                }));
            corpo.addView(cartao);
            if (ehRecado && (MusicaListener.acaoDeTexto(n) != null || MusicaListener.acaoDeResponder(n) != null || MusicaListener.acaoDeLido(n) != null)) {
                LinearLayout acoes = linha();
                acoes.setPadding(0, dp(8), 0, 0);
                if (MusicaListener.acaoDeTexto(n) != null) acoes.addView(acao("Responder", () -> abrirCaixa(s), true));
                else if (MusicaListener.acaoDeResponder(n) != null) acoes.addView(acao("Responder", () -> { enviar(MusicaListener.acaoDeResponder(n).actionIntent, null); fechar(); }, true));
                if (MusicaListener.acaoDeLido(n) != null) {
                    View lido = acao("Marcar como lido", () -> { if (enviar(MusicaListener.acaoDeLido(n).actionIntent, null)) MusicaListener.dispensar(s.getKey()); fechar(); }, true);
                    ((LinearLayout.LayoutParams) lido.getLayoutParams()).leftMargin = dp(8);
                    acoes.addView(lido);
                }
                corpo.addView(acoes);
            }
            coluna.addView(corpo);
            corpoAtual = corpo;
        }
        // tocar abre o painel da ilha (igual à home); tocar no cartão é que abre o app
        mostrar(coluna, assinatura, p, comBotoes ? ILHA_LARGURA_ABERTA : corrida ? ILHA_LARGURA_MUSICA : ILHA_LARGURA,
            comBotoes ? ILHA_MARGEM_ABERTA : corrida ? ILHA_MARGEM_MUSICA : ILHA_MARGEM,
            () -> { comBotoes = !comBotoes; if (comBotoes && ehRecado) recado = s.getKey(); desenhado = ""; relogio.removeCallbacks(ciclo); relogio.post(ciclo); });
    }

    /** Botão de ação do painel aberto: pílula clara, igual ao .ilha-acoes da home. */
    private View acao(String rotulo, Runnable aoTocar, boolean estica) {
        TextView b = texto(rotulo, ILHA_TEXTO, 0xFFFFFFFF, false);
        b.setGravity(Gravity.CENTER);
        b.setMinHeight(dp(ILHA_ACAO_ALTURA));
        b.setPadding(dp(14), 0, dp(14), 0);
        b.setBackground(fundo(ILHA_ACAO_FUNDO, ILHA_ACAO_RAIO));
        b.setClickable(true);
        b.setOnClickListener(v -> aoTocar.run());
        b.setLayoutParams(estica ? new LinearLayout.LayoutParams(0, dp(ILHA_ACAO_ALTURA), 1)
                                 : new LinearLayout.LayoutParams(-2, dp(ILHA_ACAO_ALTURA)));
        return b;
    }

    /** O carrinho (ou a moto) andando na pista tracejada, o mesmo desenho da home. É só animação. */
    private View pista(String tipo) {
        FrameLayout pista = new FrameLayout(c);
        pista.setPadding(dp(ILHA_TOPO_PAD_H), 0, dp(ILHA_TOPO_PAD_H), 0);
        View linhaTracejada = new View(c) {
            private final Paint tinta = new Paint();
            @Override protected void onDraw(Canvas cv) {
                tinta.setColor(0x40FFFFFF);
                tinta.setStrokeWidth(dpf(2));
                tinta.setPathEffect(new android.graphics.DashPathEffect(new float[] { dpf(5), dpf(5) }, 0));
                cv.drawLine(0, getHeight() - dpf(1), getWidth(), getHeight() - dpf(1), tinta);
            }
        };
        pista.addView(linhaTracejada, new FrameLayout.LayoutParams(-1, -1));
        View veiculo = new View(c) {
            private final Paint tinta = new Paint(Paint.ANTI_ALIAS_FLAG);
            @Override protected void onDraw(Canvas cv) {
                float e = dp(30) / 32f;
                Path p = new Path();
                if ("carro".equals(tipo)) {
                    p.moveTo(3 * e, 12 * e); p.lineTo(3 * e, 9 * e); p.lineTo(6 * e, 8 * e); p.lineTo(10 * e, 3 * e);
                    p.lineTo(20 * e, 3 * e); p.lineTo(25 * e, 8 * e); p.lineTo(29 * e, 9.5f * e); p.lineTo(29 * e, 12 * e);
                } else {
                    p.moveTo(5 * e, 11 * e); p.lineTo(9 * e, 7 * e); p.lineTo(14 * e, 7 * e); p.lineTo(17 * e, 10 * e);
                    p.lineTo(21 * e, 10 * e); p.lineTo(19 * e, 4 * e); p.lineTo(24 * e, 4 * e); p.lineTo(24 * e, 6 * e);
                    p.lineTo(22 * e, 6 * e); p.lineTo(25 * e, 12 * e); p.lineTo(17 * e, 13 * e); p.lineTo(9 * e, 13 * e);
                    p.moveTo(3 * e, 2 * e); p.lineTo(11 * e, 2 * e); p.lineTo(11 * e, 7 * e); p.lineTo(3 * e, 7 * e);
                }
                p.close();
                tinta.setStyle(Paint.Style.FILL);
                tinta.setColor(ILHA_NEON);
                cv.drawPath(p, tinta);
                tinta.setColor(0xFFFFFFFF);
                cv.drawCircle(9 * e, 13.5f * e, 3 * e, tinta);
                cv.drawCircle(24 * e, 13.5f * e, 3 * e, tinta);
            }
        };
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(dp(30), dp(17), Gravity.BOTTOM);
        lp.bottomMargin = dp(3);
        pista.addView(veiculo, lp);
        pista.post(() -> {
            android.animation.ObjectAnimator a = android.animation.ObjectAnimator.ofFloat(veiculo, "translationX", 0f,
                Math.max(0, pista.getWidth() - pista.getPaddingLeft() - pista.getPaddingRight() - dp(30)));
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
        l.setPadding(dp(10), 0, dp(10), dp(12));
        EditText campo = new EditText(c);
        campo.setHint("Sua resposta");
        campo.setSingleLine(true);
        campo.setTextColor(0xFFFFFFFF);
        campo.setHintTextColor(0x99FFFFFF);
        campo.setTextSize(16);
        campo.setBackground(fundo(ILHA_ACAO_FUNDO, 22));
        campo.setPadding(dp(14), 0, dp(14), 0);
        campo.setMinHeight(dp(44));
        LinearLayout.LayoutParams campoLp = new LinearLayout.LayoutParams(0, dp(44), 1);
        campoLp.rightMargin = dp(8);
        l.addView(campo, campoLp);
        l.addView(acao("Enviar", () -> {
            String t = campo.getText().toString().trim();
            if (t.isEmpty()) return;
            Bundle valores = new Bundle();
            for (RemoteInput i : a.getRemoteInputs()) if (i.getAllowFreeFormInput()) valores.putCharSequence(i.getResultKey(), t);
            Intent dados = new Intent();
            RemoteInput.addResultsToIntent(a.getRemoteInputs(), dados, valores);
            if (enviar(a.actionIntent, dados)) fechar(); else campo.setError("Não consegui enviar. Abra o app.");
        }, false));
        // a caixa de resposta entra no lugar do painel aberto, como na home (o topo fica)
        if (corpoAtual != null && corpoAtual.getParent() instanceof ViewGroup) {
            ViewGroup pai = (ViewGroup) corpoAtual.getParent();
            int onde = pai.indexOfChild(corpoAtual);
            pai.removeView(corpoAtual);
            pai.addView(l, onde);
        } else ilha.addView(l);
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

    private void redesenharLogo() {
        desenhado = "";
        relogio.removeCallbacks(ciclo);
        relogio.postDelayed(ciclo, 250);
    }

    /** Arrastou para a direita: o que estava na ilha sai e ela volta ao normal (igual à home). */
    private void jogarParaOLado() {
        View v = ilha;
        if (v == null) return;
        if (recado != null) { ocultos.add(recado); MusicaListener.dispensar(recado); recado = null; comBotoes = false; }
        else if (desenhado.startsWith("m|")) {
            MediaController mc = sessao();
            if (mc != null) {
                musicaFora = assinaturaDe(mc);
                PlaybackState estado = mc.getPlaybackState();
                musicaForaTocando = estado != null && estado.getState() == PlaybackState.STATE_PLAYING;
            }
            musicaAberta = false;
        } else if (chaveAtual != null) ocultos.add(chaveAtual);
        ilha = null; desenhado = ""; respondendo = false;
        v.animate().translationX(v.getWidth() + dp(40)).alpha(0f).setDuration(200)
            .withEndAction(() -> { try { janelas.removeView(v); } catch (Exception ignora) { } }).start();
    }

    private void fechar() { recado = null; comBotoes = false; respondendo = false; musicaAberta = false; espiadaAte = 0; tirarAnimado(); }

    private void mostrar(View conteudo, String assinatura, SharedPreferences p, int larguraDp, int margemDp, Runnable aoTocar) {
        final boolean jaEstava = ilha != null;
        tirar();
        ilha = new LinearLayout(c) {
            private float y0, x0;
            private boolean puxou;
            /** Arrastar para baixo num recado abre o painel; o toque simples segue para quem estiver embaixo do dedo. */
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
                } else if (e.getActionMasked() == MotionEvent.ACTION_UP && !puxou && Math.abs(e.getRawY() - y0) < dp(10) && Math.abs(e.getRawX() - x0) < dp(10) && aoTocar != null && !respondendo) aoTocar.run();
                return true;
            }
        };
        ilha.setOrientation(LinearLayout.VERTICAL);
        boolean barraPreta = p.getBoolean("barraPreta", true);
        GradientDrawable fundoIlha = new GradientDrawable();
        fundoIlha.setColor(ILHA_FUNDO);
        float cima = barraPreta ? 0 : "Notch".equals(p.getString("forma", "Notch")) ? dp(ILHA_RAIO_NOTCH_CIMA) : dp(ILHA_RAIO);
        float baixo = barraPreta ? dp(ILHA_RAIO_BARRA_PRETA_BAIXO) : "Notch".equals(p.getString("forma", "Notch")) ? dp(ILHA_RAIO_NOTCH_BAIXO) : dp(ILHA_RAIO);
        fundoIlha.setCornerRadii(new float[] { cima, cima, cima, cima, baixo, baixo, baixo, baixo });
        ilha.setBackground(fundoIlha);
        ilha.setElevation(dp(10));
        ilha.addView(conteudo, new LinearLayout.LayoutParams(-1, -2));
        int largura = Math.min(c.getResources().getDisplayMetrics().widthPixels - dp(margemDp), dp(larguraDp));
        WindowManager.LayoutParams lp = new WindowManager.LayoutParams(largura, -2,
            Build.VERSION.SDK_INT >= 26 ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY : WindowManager.LayoutParams.TYPE_PHONE,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL, PixelFormat.TRANSLUCENT);
        lp.gravity = Gravity.TOP | Gravity.CENTER_HORIZONTAL;
        lp.y = barraPreta ? 0 : dp(ILHA_TOPO);
        janelas.addView(ilha, lp);
        desenhado = assinatura;
        if (!assinatura.startsWith("a|")) { chaveDesenho = ""; desenhadoEm = System.currentTimeMillis(); }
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
        ilha = null; desenhado = ""; respondendo = false; musicaAberta = false;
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
