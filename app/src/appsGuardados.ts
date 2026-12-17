// A lista de apps fica guardada para a tela reaberta nascer completa: sem isto, a barra lateral aparece com poucos
// ícones enquanto o Android ainda está lendo os apps. Os ícones não entram aqui (são grandes demais para o armazenamento).
import type { AppInfo } from "./dados.ts";

const CHAVE = "vhome.apps";

export function lerApps(): AppInfo[] {
  try {
    const l: unknown = JSON.parse(localStorage.getItem(CHAVE) ?? "[]");
    if (!Array.isArray(l)) return [];
    return l.filter((a): a is AppInfo => !!a && typeof a.pacote === "string" && typeof a.nome === "string").slice(0, 1000);
  } catch { return []; }
}

export function guardarApps(lista: AppInfo[]): void {
  try { localStorage.setItem(CHAVE, JSON.stringify(lista.map(({ pacote, nome, instalado }) => ({ pacote, nome, instalado })))); } catch { /* sem espaço: só perde a abertura rápida */ }
}
