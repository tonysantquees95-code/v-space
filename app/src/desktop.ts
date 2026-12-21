// Motor desktop (Windows/Linux via Tauri): o V-Space é a tela de início em tela cheia,
// mas NÃO substitui o shell do sistema nesta versão — sair/minimizar é sempre óbvio.
// Programas reais vêm do Rust (listar_programas/abrir_programa); o resto que é só do
// Android (widgets de outros apps, avisos, ilha flutuante) fica desligado, sem fingir.
import { motorDemo } from "./demo";
import type { Motor } from "./motor";

interface Programa { id: string; nome: string; icone?: string }

type Invoke = (comando: string, args?: Record<string, unknown>) => Promise<unknown>;
const invokeTauri = (): Invoke | null => {
  const w = window as unknown as { __TAURI_INTERNALS__?: { invoke?: Invoke } };
  return typeof w.__TAURI_INTERNALS__?.invoke === "function" ? w.__TAURI_INTERNALS__.invoke : null;
};
export const ehDesktop = (): boolean => invokeTauri() !== null;

const avisar = (msg: string) => { try { window.dispatchEvent(new CustomEvent("demo-aviso", { detail: msg })); } catch { /* sem janela */ } };

/** Comandos da janela (sair da tela cheia, minimizar, fechar) — usados pelos botões e teclas. */
export async function janelaDesktop(acao: "minimizar" | "alternar-tela-cheia" | "fechar"): Promise<void> {
  const invoke = invokeTauri();
  if (invoke) await invoke("janela", { acao });
}

export function criarDesktop(): Motor {
  const invoke = invokeTauri()!;
  return {
    ...motorDemo,
    nome: "desktop",
    apps: async () => {
      const lista = (await invoke("listar_programas")) as Programa[];
      return (Array.isArray(lista) ? lista : []).slice(0, 1000)
        .filter((p) => p && typeof p.id === "string" && typeof p.nome === "string")
        .map((p) => ({ pacote: p.id, nome: p.nome.slice(0, 80), icone: typeof p.icone === "string" && p.icone.startsWith("data:image/") ? p.icone : undefined }));
    },
    abrir: async (id) => { await invoke("abrir_programa", { id }); },
    detalhes: async () => avisar("No computador, as informações do programa ficam nas configurações do sistema."),
    abrirUrl: async (url) => {
      if (!/^https:\/\//i.test(url)) throw new Error("Só abro endereços https.");
      await invoke("abrir_url", { url });
    },
    desinstalar: async () => avisar("Desinstalar programas é nas configurações do sistema — o V-Space não apaga nada."),
    aoMudarApps: () => () => undefined,
    ehPadrao: async () => false,
    pedirPadrao: async () => avisar("Nesta versão o V-Space abre em tela cheia, mas não substitui a área de trabalho do sistema."),
    instalacaoPermitida: async () => false,
    pedirInstalacao: async () => undefined,
    abrirAjustesInicio: async () => { await invoke("abrir_ajustes", { tela: "inicio" }); },
    salvarArquivo: async (nome, texto) => {
      // download de blob no WebView pode não gerar arquivo nenhum: quem salva é o Rust, em Downloads
      try { const caminho = await invoke("salvar_backup", { nome, texto }); avisar(`Backup salvo em ${String(caminho)}`); return true; }
      catch { return false; }
    },
    lerArquivo: async () => new Promise((resolve) => {
      const input = document.createElement("input");
      input.type = "file"; input.accept = "application/json,.json";
      input.onchange = () => { const f = input.files?.[0]; if (!f) resolve(null); else void f.text().then(resolve, () => resolve(null)); };
      input.oncancel = () => resolve(null);
      window.addEventListener("focus", () => window.setTimeout(() => resolve(null), 600), { once: true }); // onde oncancel não dispara, não trava
      input.click();
    }),
    bateria: async () => null,
    barras: async () => ({ topo: 0, base: 0, esq: 0, dir: 0, teclado: 0 }),
    agendaPermitida: async () => false,
    pedirAgenda: async () => false,
    eventos: async () => [],
    sobreporPermitido: async () => false,
    pedirSobrepor: async () => avisar("A ilha por cima dos outros programas ainda é só do Android."),
    configurarIlha: async () => undefined,
    musicaPermitida: async () => false,
    pedirMusica: async () => avisar("O player da ilha no computador chega numa próxima versão."),
    musica: async () => ({ tem: false }),
    musicaComando: async () => undefined,
    sistema: async () => ({ wifi: navigator.onLine, movel: false, volume: 0 }),
    mostrarVolume: async () => undefined,
    abrirAjuste: async (tela) => { await invoke("abrir_ajustes", { tela }); },
    widgetsExternos: async () => [],
    criarWidgetExterno: async () => { throw new Error("Widgets de outros programas são só do Android."); },
    removerWidgetExterno: async () => undefined,
    mostrarExternos: async () => ({}),
    previaExterna: async () => undefined,
    tentarWidgetDeNovo: async () => undefined,
    reconciliarExternos: async (itens) => itens.map(() => ({ estado: "ausente" as const })),
    aoEventoExterno: () => () => undefined,
    selos: async () => ({}),
    avisos: async () => [],
    abrirAviso: async () => false,
    dispensarAviso: async () => undefined,
    responderAviso: async () => false,
    abrirResposta: async () => false,
    marcarLido: async () => false,
    autenticar: async () => false,
    definirPapelSistema: async () => false,
    contatosPermitidos: async () => false,
    pedirContatos: async () => false,
    buscarContatos: async () => [],
    discar: async () => avisar("Discar é coisa do celular."),
  };
}

export interface PastaDesktop { id: string; nome: string }
/** Pastas conhecidas da pessoa (Início, Documentos, Downloads…) — só abrir, nunca apagar/mover. */
export async function pastasDesktop(): Promise<PastaDesktop[]> {
  const invoke = invokeTauri();
  if (!invoke) return [];
  const lista = (await invoke("listar_pastas")) as PastaDesktop[];
  return (Array.isArray(lista) ? lista : []).filter((p) => p && typeof p.id === "string" && typeof p.nome === "string").slice(0, 12);
}
export async function abrirPastaDesktop(id: string): Promise<void> {
  const invoke = invokeTauri();
  if (invoke) await invoke("abrir_pasta", { id });
}
export async function ajustesDesktop(tela: string): Promise<void> {
  const invoke = invokeTauri();
  if (invoke) await invoke("abrir_ajustes", { tela });
}
