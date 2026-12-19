import { bancoPadrao, limparBanco, type Banco } from "./dados.ts";

const CHAVE = "vhome.banco";
/** null = primeira abertura (nunca guardou nada). Aceita o formato antigo (banco direto) e o envelope com carimbo. */
export function lerBanco(): Banco | null {
  try {
    const t = localStorage.getItem(CHAVE);
    if (!t) return null;
    const j = JSON.parse(t) as { formato?: unknown; banco?: unknown };
    return limparBanco(j && j.formato === "vspace-banco" && j.banco ? j.banco : j);
  } catch { return null; }
}

let pendente: Banco | null = null;
let temporizador = 0;
let ultimoTexto = "";

function escrever(b: Banco): void {
  try {
    const texto = JSON.stringify({ formato: "vspace-banco", v: 2, quando: Date.now(), banco: b });
    // compara só o banco: o carimbo muda sempre e acordaria a outra tela do V-Space à toa
    const corpo = JSON.stringify(b);
    if (corpo === ultimoTexto && localStorage.getItem(CHAVE)) return;
    localStorage.setItem(CHAVE, texto);
    ultimoTexto = corpo;
  } catch { /* sem armazenamento: perde só a próxima abertura */ }
}

/** Grava já (restaurar backup, fechar o Estúdio, sair da tela). */
export function guardarBanco(b: Banco): void {
  pendente = null;
  if (temporizador) { window.clearTimeout(temporizador); temporizador = 0; }
  escrever(b);
}

/**
 * Grava com espera curta: arrastar um controle dispara dezenas de mudanças e serializar o banco inteiro
 * a cada uma trava a prévia e acorda a outra atividade. A última mudança dentro da janela é a que vale.
 */
export function guardarBancoDebounced(b: Banco, esperaMs = 300): void {
  pendente = b;
  if (temporizador) window.clearTimeout(temporizador);
  temporizador = window.setTimeout(() => { temporizador = 0; descarregarBanco(); }, esperaMs);
}

/** Escreve o que estava esperando (ao esconder/fechar a tela, para não perder o ajuste). */
export function descarregarBanco(): void {
  if (temporizador) { window.clearTimeout(temporizador); temporizador = 0; }
  if (!pendente) return;
  const b = pendente;
  pendente = null;
  escrever(b);
}

export const bancoOuPadrao = (): Banco => lerBanco() ?? bancoPadrao();
