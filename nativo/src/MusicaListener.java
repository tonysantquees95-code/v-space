package tech.vetorial.vspace;

import android.app.Notification;
import android.app.RemoteInput;
import android.os.Build;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Com o acesso às notificações liberado, o V-Space (1) vê o que está tocando (MediaSessionManager) e (2) conta quantas
 * notificações cada app tem para mostrar o selo no ícone. A ilha mostra título e texto na tela; nada é guardado nem sai do aparelho.
 */
public class MusicaListener extends NotificationListenerService {
    private static volatile MusicaListener instancia;

    private IlhaFlutuante flutuante;

    @Override public void onListenerConnected() { instancia = this; if (flutuante == null) flutuante = new IlhaFlutuante(this); flutuante.ligar(); }
    @Override public void onListenerDisconnected() { if (instancia == this) instancia = null; if (flutuante != null) flutuante.desligar(); }
    @Override public void onDestroy() { if (instancia == this) instancia = null; if (flutuante != null) flutuante.desligar(); super.onDestroy(); }

    private static boolean mostravel(Notification n) {
        // as fixas entram: é nelas que ficam a corrida, a entrega e a rota (a tela escolhe o que a ilha mostra)
        return n != null && (n.flags & Notification.FLAG_GROUP_SUMMARY) == 0 && !Notification.CATEGORY_TRANSPORT.equals(n.category);
    }

    /** As notificações que a ilha mostra, da mais nova para a mais antiga (no máximo 80). */
    public static List<StatusBarNotification> ativas() {
        List<StatusBarNotification> r = new ArrayList<>();
        MusicaListener l = instancia;
        if (l == null) return r;
        try {
            StatusBarNotification[] todas = l.getActiveNotifications();
            if (todas != null) for (StatusBarNotification s : todas) if (mostravel(s.getNotification())) r.add(s);
            Collections.sort(r, (a, b) -> Long.compare(b.getPostTime(), a.getPostTime()));
        } catch (Throwable ignora) { }
        return r.size() > 80 ? new ArrayList<>(r.subList(0, 80)) : r;
    }

    /** Botões da notificação, mais os que o app manda para o relógio (às vezes a resposta só está lá). */
    private static List<Notification.Action> acoes(Notification n) {
        List<Notification.Action> r = new ArrayList<>();
        if (n.actions != null) Collections.addAll(r, n.actions);
        try { r.addAll(new Notification.WearableExtender(n).getActions()); } catch (Throwable ignora) { }
        return r;
    }

    /** O botão de responder que aceita texto digitado aqui (como na barra do Android). */
    public static Notification.Action acaoDeTexto(Notification n) {
        for (Notification.Action a : acoes(n)) {
            if (a.actionIntent == null || a.getRemoteInputs() == null) continue;
            for (RemoteInput i : a.getRemoteInputs()) if (i.getAllowFreeFormInput()) return a;
        }
        return null;
    }

    /** O botão de responder que só abre o app (comum em e-mail). */
    public static Notification.Action acaoDeResponder(Notification n) {
        for (Notification.Action a : acoes(n)) {
            if (a.actionIntent == null || a.title == null) continue;
            String t = a.title.toString().toLowerCase(Locale.ROOT);
            if (t.startsWith("responder") || t.startsWith("reply")) return a;
        }
        return null;
    }

    public static Notification.Action acaoDeLido(Notification n) {
        for (Notification.Action a : acoes(n)) {
            if (a.actionIntent == null) continue;
            if (Build.VERSION.SDK_INT >= 28 && a.getSemanticAction() == Notification.Action.SEMANTIC_ACTION_MARK_AS_READ) return a;
            String t = a.title == null ? "" : a.title.toString().toLowerCase(Locale.ROOT);
            if (t.contains("como lid") || t.contains("mark as read") || t.equals("lido") || t.equals("lida")) return a;
        }
        return null;
    }

    public static StatusBarNotification achar(String chave) {
        for (StatusBarNotification s : ativas()) if (s.getKey().equals(chave)) return s;
        return null;
    }

    public static void dispensar(String chave) {
        MusicaListener l = instancia;
        if (l != null) try { l.cancelNotification(chave); } catch (Throwable ignora) { }
    }

    /** Pacote → quantidade de notificações (ignora as fixas do sistema, as de música e os resumos de grupo). */
    public static Map<String, Integer> contar() {
        Map<String, Integer> r = new HashMap<>();
        MusicaListener l = instancia;
        if (l == null) return r;
        try {
            StatusBarNotification[] todas = l.getActiveNotifications();
            if (todas == null) return r;
            for (StatusBarNotification s : todas) {
                Notification n = s.getNotification();
                if (n == null) continue;
                if ((n.flags & Notification.FLAG_GROUP_SUMMARY) != 0) continue;
                if ((n.flags & Notification.FLAG_ONGOING_EVENT) != 0) continue;
                if (Notification.CATEGORY_TRANSPORT.equals(n.category)) continue;
                String p = s.getPackageName();
                r.put(p, r.getOrDefault(p, 0) + 1);
            }
        } catch (Throwable ignora) { }
        return r;
    }
}
