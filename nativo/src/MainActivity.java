package tech.vetorial.vspace;

import android.app.AlertDialog;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.provider.Settings;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.os.Handler;
import android.os.Looper;
import android.view.Window;
import android.webkit.WebView;

import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;

/** Tela principal do V-Space: o launcher ocupa a tela inteira (por trás das barras) e nunca fecha com o "voltar". */
public class MainActivity extends BridgeActivity {
    /** Tamanho das barras do sistema em dp: topo, base, esquerda, direita. A tela web usa para não deixar nada embaixo delas. */
    public static volatile float[] barrasDp = new float[] {0, 0, 0, 0, 0};

    /** Quantas telas do V-Space estão visíveis: com alguma na frente, a ilha flutuante sai. */
    public static volatile int naFrente = 0;

    @Override public void onStart() { super.onStart(); naFrente++; }
    @Override public void onStop() { naFrente--; super.onStop(); }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        vigiarQuedas();
        registerPlugin(VSpacePlugin.class);
        registerPlugin(AtualizadorPlugin.class);
        registerPlugin(WidgetsPlugin.class);
        super.onCreate(savedInstanceState);
        Window w = getWindow();
        WindowCompat.setDecorFitsSystemWindows(w, false);
        w.setStatusBarColor(Color.TRANSPARENT);
        w.setNavigationBarColor(Color.TRANSPARENT);
        w.getDecorView().setBackgroundColor(Color.parseColor("#05070D"));
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(w, w.getDecorView());
        c.setAppearanceLightStatusBars(false);
        c.setAppearanceLightNavigationBars(false);
        // O fundo aparece por trás das barras (tela única), mas o conteúdo fica ENTRE elas: a tela web recebe o tamanho
        // das barras e afasta o que é tocável (--barra-topo / --barra-base).
        final View conteudo = findViewById(android.R.id.content);
        ViewCompat.setOnApplyWindowInsetsListener(conteudo, (v, insets) -> {
            Insets b = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            float d = getResources().getDisplayMetrics().density;
            Insets ime = insets.getInsets(WindowInsetsCompat.Type.ime());
            barrasDp = new float[] {b.top / d, b.bottom / d, b.left / d, b.right / d, ime.bottom / d};
            v.setPadding(0, 0, 0, 0);
            try { getBridge().triggerWindowJSEvent("vspacebarras"); } catch (Exception ignora) { }
            return WindowInsetsCompat.CONSUMED;
        });
        ViewCompat.requestApplyInsets(conteudo);
    }

    /** Saída de emergência: se o V-Space fechar com erro 2 vezes em 10 minutos, abre a escolha do launcher do Android
     *  para a pessoa voltar ao anterior. Funciona mesmo que a tela web nem chegue a abrir. */
    private void vigiarQuedas() {
        final Context app = getApplicationContext();
        final Thread.UncaughtExceptionHandler anterior = Thread.getDefaultUncaughtExceptionHandler();
        if (anterior instanceof Vigia) return;
        Thread.setDefaultUncaughtExceptionHandler(new Vigia(app, anterior));
    }

    private static final class Vigia implements Thread.UncaughtExceptionHandler {
        private final Context app;
        private final Thread.UncaughtExceptionHandler anterior;
        Vigia(Context app, Thread.UncaughtExceptionHandler anterior) { this.app = app; this.anterior = anterior; }
        @Override public void uncaughtException(Thread t, Throwable e) {
            try {
                SharedPreferences p = app.getSharedPreferences("vspace.emergencia", Context.MODE_PRIVATE);
                long agora = System.currentTimeMillis();
                boolean repetiu = agora - p.getLong("queda", 0) < 10 * 60_000L;
                p.edit().putLong("queda", agora).commit();
                if (repetiu) abrirEscolhaDeLauncher(app);
            } catch (Throwable ignora) { }
            if (anterior != null) anterior.uncaughtException(t, e);
        }
    }

    private static void abrirEscolhaDeLauncher(Context c) {
        try { c.startActivity(new Intent(Settings.ACTION_HOME_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }
        catch (Exception e) {
            try { c.startActivity(new Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception ignora) { }
        }
    }

    /** A tela não abriu nem recarregando: oferece a saída em uma caixa do próprio Android. */
    private void oferecerSaida() {
        if (isFinishing()) return;
        new AlertDialog.Builder(this)
            .setTitle("O V-Space não conseguiu abrir a tela")
            .setMessage("Você pode tentar de novo ou voltar ao seu launcher anterior.")
            .setPositiveButton("Voltar ao anterior", (d, q) -> abrirEscolhaDeLauncher(this))
            .setNegativeButton("Tentar de novo", (d, q) -> { tentativas = 0; getBridge().getWebView().reload(); agendarConferencia(3500); })
            .show();
    }

    private static boolean recriou = false;
    private final Handler relogio = new Handler(Looper.getMainLooper());
    private int tentativas = 0;

    /** Depois de atualizar por dentro, abrir pelo instalador às vezes deixa a tela preta. Se a tela web não avisar que está
     *  pronta em poucos segundos, recarrega a tela sozinha (até 3 vezes) e, no fim, recria a janela. */
    @Override
    public void onResume() {
        super.onResume();
        tentativas = 0;
        agendarConferencia(2500);
    }

    @Override
    public void onPause() {
        relogio.removeCallbacksAndMessages(null);
        super.onPause();
    }

    private void agendarConferencia(long ms) {
        relogio.removeCallbacksAndMessages(null);
        relogio.postDelayed(() -> {
            try {
                final WebView wv = getBridge().getWebView();
                wv.evaluateJavascript("(function(){return window.__vspacePronto===true;})()", valor -> {
                    if ("true".equals(valor)) { recriou = false; return; }
                    tentativas++;
                    if (tentativas == 1 || tentativas == 2) { try { wv.reload(); } catch (Exception ignora) { } agendarConferencia(3500); }
                    else if (tentativas == 3) { if (!recriou) { recriou = true; recreate(); } else oferecerSaida(); }
                });
            } catch (Exception ignora) { }
        }, ms);
    }

    /** Apertar o botão início com o V-Space já aberto: avisa a tela para fechar janelas e voltar à primeira página. */
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (intent != null && Intent.ACTION_MAIN.equals(intent.getAction()) && intent.hasCategory(Intent.CATEGORY_HOME)) {
            try { getBridge().triggerWindowJSEvent("vspaceinicio"); } catch (Exception ignora) { }
        }
    }
}
