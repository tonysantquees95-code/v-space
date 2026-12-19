// Selos de notificação nos ícones: só a contagem por app (o texto das notificações nunca é lido).
import { useSyncExternalStore } from "react";

let atual: Record<string, number> = {};
const ouvintes = new Set<() => void>();
export function definirSelos(novo: Record<string, number>): void {
  const a = JSON.stringify(atual), b = JSON.stringify(novo);
  if (a === b) return;
  atual = novo;
  ouvintes.forEach((f) => f());
}
const assinar = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; };
let ligado = true;
export function ligarSelos(v: boolean): void { if (v !== ligado) { ligado = v; ouvintes.forEach((f) => f()); } }
export function useSelo(pacote: string): number { return useSyncExternalStore(assinar, () => (ligado ? atual[pacote] ?? 0 : 0), () => 0); }
let pontoNovo = false;
export function ligarPontoNovo(v: boolean): void { if (v !== pontoNovo) { pontoNovo = v; ouvintes.forEach((f) => f()); } }
export const usePontoNovoLigado = (): boolean => useSyncExternalStore(assinar, () => pontoNovo, () => false);
/** App instalado há menos de 3 dias e que ainda não foi aberto pelo V-Space. */
export const ehNovo = (instalado: number | undefined, usos: number, agora = Date.now()): boolean => !!instalado && usos === 0 && agora - instalado < 3 * 24 * 3600 * 1000 && agora >= instalado;
export const textoDoSelo = (n: number): string => (n > 99 ? "99+" : String(n));

/**
 * Timer central: quem precisa de um tique periódico assina aqui e divide o mesmo setInterval por intervalo.
 * Sem assinantes, o timer para — nada fica acordando o aparelho à toa.
 */
const timers = new Map<number, { id: number; cbs: Set<() => void> }>();
export function assinarRelogio(intervaloMs: number, cb: () => void): () => void {
  const ms = Math.max(250, Math.round(intervaloMs));
  let t = timers.get(ms);
  if (!t) {
    const cbs = new Set<() => void>();
    const id = window.setInterval(() => { if (!document.hidden) cbs.forEach((f) => f()); }, ms);
    t = { id, cbs };
    timers.set(ms, t);
  }
  t.cbs.add(cb);
  return () => {
    t!.cbs.delete(cb);
    if (!t!.cbs.size) { window.clearInterval(t!.id); timers.delete(ms); }
  };
}

/**
 * Polling dos selos pelo timer central: não agenda se desligado/pausado (Espaço seguro),
 * não empilha leituras e lê na hora ao voltar para a tela.
 */
export function iniciarPollingSelos(opcoes: { ler: () => Promise<Record<string, number>>; ligado: boolean; pausado: boolean; intervaloMs?: number }): () => void {
  if (!opcoes.ligado || opcoes.pausado) { definirSelos({}); return () => undefined; }
  let vivo = true;
  let lendo = false;
  const ler = () => {
    if (!vivo || lendo || document.hidden) return;
    lendo = true;
    void opcoes.ler().then((r) => { if (vivo) definirSelos(r); }).catch(() => undefined).finally(() => { lendo = false; });
  };
  ler();
  const pararRelogio = assinarRelogio(opcoes.intervaloMs ?? 5000, ler);
  const voltou = () => { if (!document.hidden) ler(); };
  document.addEventListener("visibilitychange", voltou);
  return () => { vivo = false; pararRelogio(); document.removeEventListener("visibilitychange", voltou); };
}
