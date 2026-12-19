// Dicas contextuais de gestos: aparecem uma por vez na tela inicial, somem ao entender ou ao fazer o gesto.
// Ficam só neste aparelho (não viajam no backup).
export const DICA_IDS = ["categorias", "orbe", "cima", "dois-dedos", "segurar"] as const;
export type DicaId = (typeof DICA_IDS)[number];

export const DICAS: Record<DicaId, { titulo: string; texto: string }> = {
  categorias: { titulo: "Deslize para o lado", texto: "Passe o dedo para a esquerda ou direita para trocar de categoria. O nome da categoria ativa fica no trilho." },
  orbe: { titulo: "Segure um espaço vazio", texto: "Segurar a tela vazia abre a roda de atalhos: widgets, papel de parede, pesquisa e o Estúdio." },
  cima: { titulo: "Deslize para cima", texto: "Deslizar para cima abre todos os apps (ou a pesquisa, se você mudar em Estúdio › Gestos)." },
  "dois-dedos": { titulo: "Dois dedos para baixo", texto: "Deslizar com dois dedos para baixo abre o Espaço seguro, para banco e governo." },
  segurar: { titulo: "Segure um app ou widget", texto: "Segurar abre as opções: mover, agrupar, ocultar, redimensionar ou remover." },
};

const CHAVE = "vspace.dicas.v1";
export function limparDicasVistas(x: unknown): DicaId[] {
  if (!Array.isArray(x)) return [];
  return [...new Set(x.filter((v): v is DicaId => (DICA_IDS as readonly unknown[]).includes(v)))];
}
export function lerDicasVistas(): DicaId[] {
  try { return limparDicasVistas(JSON.parse(localStorage.getItem(CHAVE) ?? "[]")); } catch { return []; }
}
function gravar(vistas: DicaId[]): void {
  try { localStorage.setItem(CHAVE, JSON.stringify(vistas)); } catch { /* sem armazenamento: a dica pode voltar */ }
  try { window.dispatchEvent(new CustomEvent("vspace-dicas", { detail: vistas })); } catch { /* sem janela (teste) */ }
}
export function marcarDicaVista(id: DicaId): DicaId[] {
  const vistas = lerDicasVistas();
  if (!vistas.includes(id)) { vistas.push(id); gravar(vistas); }
  return vistas;
}
export function marcarTodasDicasVistas(): DicaId[] {
  const vistas = [...DICA_IDS];
  gravar(vistas);
  return vistas;
}
export function limparDicas(): void { gravar([]); }
/** Primeira dica ainda não vista, na ordem dada (a tela inicial passa as que fazem sentido nela). */
export function proximaDica(vistas: readonly DicaId[], ordem: readonly DicaId[] = DICA_IDS): DicaId | null {
  return ordem.find((id) => !vistas.includes(id)) ?? null;
}
