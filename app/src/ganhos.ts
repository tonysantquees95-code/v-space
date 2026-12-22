// Ganhos rápidos do estudo de launchers desktop (2026-12-21), lógica pura e testada:
// Orbit segurar/arrastar/soltar com cancelamento, calculadora da busca, estados da ilha,
// cor vinda da capa e perfis de um clique. Conceito próprio, sem marca/arte de terceiros.
// Sem imports de tela: o teste do Node roda isto direto.
import { TEMAS, type AcaoOrbe, type Banco } from "./dados.ts";

/** Alvos do Orbit radial: 6–8 no máximo (curadoria = memória muscular). Configurações nunca some. */
export function alvosOrbit(atalhos: readonly AcaoOrbe[], max = 8): AcaoOrbe[] {
  const unicos = [...new Set(atalhos)];
  if (unicos.length <= max) return unicos;
  const cortados = unicos.slice(0, max);
  if (unicos.includes("configuracoes") && !cortados.includes("configuracoes")) cortados[max - 1] = "configuracoes";
  return cortados;
}

/**
 * Fatia do Orbit radial sob o ponteiro: a fatia INTEIRA é o alvo (não só o ícone).
 * Dentro da zona morta (centro) ou fora do anel externo devolve null — soltar ali
 * cancela sem custo, igual a soltar fora da roda.
 * Ângulos iguais aos da Roda: primeira opção no alto, sentido horário.
 */
export function fatiaOrbit(total: number, dx: number, dy: number, raioInterno: number, raioExterno: number): number | null {
  if (total < 1) return null;
  const dist = Math.hypot(dx, dy);
  if (dist < raioInterno || dist > raioExterno) return null;
  const volta = Math.PI * 2;
  const angulo = ((Math.atan2(dy, dx) + Math.PI / 2) % volta + volta) % volta;
  return Math.floor(((angulo / volta) * total + 0.5) % total);
}

/** Ângulo (rad) do centro da fatia i, para desenhar o setor. */
export function anguloDaFatia(total: number, i: number): number {
  return (i / total) * Math.PI * 2 - Math.PI / 2;
}

// ---- Calculadora da busca universal (sem eval: analisador próprio, só + - * / % ^ e parênteses) ----

/** "12,5 * 4 + 2" → 52. null quando não é conta ou não fecha. Aceita × ÷ − e vírgula decimal. */
export function calcular(texto: string): number | null {
  // brasileiro: 1.234,56 (milhar com ponto, decimal com vírgula) vira 1234.56 antes de analisar
  const semMilhar = texto.trim().replace(/\d{1,3}(?:\.\d{3})+(?:,\d+)?/g, (m) => m.replace(/\./g, ""));
  const bruto = semMilhar.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/,/g, ".");
  if (!bruto || bruto.length > 80 || !/^[0-9+\-*/%^().\s]+$/.test(bruto)) return null;
  if (!/[+\-*/%^]/.test(bruto.replace(/^-/, ""))) return null; // número solto não é conta
  const achados = bruto.match(/\d+(?:\.\d*)?|\.\d+|[+\-*/%^()]/g);
  if (!achados || achados.join("").replace(/\s/g, "") !== bruto.replace(/\s/g, "")) return null;
  const tokens: string[] = achados;
  let pos = 0;
  const olha = () => tokens[pos];
  function expr(): number | null {
    let v = termo();
    if (v === null) return null;
    while (olha() === "+" || olha() === "-") { const op = tokens[pos++]!; const d = termo(); if (d === null) return null; v = op === "+" ? v + d : v - d; }
    return v;
  }
  function termo(): number | null {
    let v = fator();
    if (v === null) return null;
    for (;;) {
      const prox = olha();
      if (prox === "%" && !/^[\d.(]$/.test(tokens[pos + 1] ?? "")) { pos++; v = v / 100; continue; } // 200+10% e 10% solto: porcentagem
      if (prox === "*" || prox === "/" || prox === "%") {
        const op = tokens[pos++]!; const d = fator(); if (d === null) return null;
        if ((op === "/" || op === "%") && d === 0) return null;
        v = op === "*" ? v * d : op === "/" ? v / d : v % d;
        continue;
      }
      if (prox === "(" || (prox !== undefined && /^[\d.]/.test(prox))) { const d = fator(); if (d === null) return null; v = v * d; continue; } // 2(3+4)
      return v;
    }
  }
  function fator(): number | null {
    // sinal antes da potência: -2^2 = -(2^2) = -4, como na matemática
    if (olha() === "-") { pos++; const v = fator(); return v === null ? null : -v; }
    if (olha() === "+") { pos++; return fator(); }
    let v = primario();
    if (v === null) return null;
    if (olha() === "^") { pos++; const e = fator(); if (e === null || Math.abs(e) > 64) return null; v = v ** e; }
    return v;
  }
  function primario(): number | null {
    if (olha() === "(") { pos++; const v = expr(); if (v === null || olha() !== ")") return null; pos++; return v; }
    const t = tokens[pos];
    if (t === undefined || !/^[\d.]/.test(t)) return null;
    pos++;
    const v = Number(t);
    return Number.isFinite(v) ? v : null;
  }
  const r = expr();
  if (r === null || pos !== tokens.length || !Number.isFinite(r)) return null;
  const arredondado = Math.round(r * 1e10) / 1e10;
  return arredondado === 0 ? 0 : arredondado; // nunca "-0"
}

/** Resultado do jeito que se lê no Brasil: 1234.5 → "1.234,5". */
export function formatarNumero(n: number): string {
  return n.toLocaleString("pt-BR", { maximumFractionDigits: 10 });
}

// ---- Ilha com estados: estado antes de informação ----

export type EstadoIlha = "repouso" | "musica" | "foco" | "alerta" | "andamento" | "recado";

/**
 * Prioridade da ilha: recado passando > andamento fixo > foco > música > alerta não visto > repouso.
 * Alerta é o que terminou/chegou e a pessoa ainda não viu: fica aceso até ela abrir a ilha.
 */
export function estadoDaIlha(s: { recado: boolean; andamento: boolean; musica: boolean; foco: boolean; naoVistos: number }): EstadoIlha {
  if (s.recado) return "recado";
  if (s.andamento) return "andamento";
  if (s.foco) return "foco"; // contagem do foco não some atrás da música (o player segue na tela)
  if (s.musica) return "musica";
  if (s.naoVistos > 0) return "alerta";
  return "repouso";
}

/** Cor média viva dos pixels da capa (RGBA), ignorando transparente e quase preto/branco. null se nada serve. */
export function corMedia(pixels: ArrayLike<number>): string | null {
  let r = 0, g = 0, b = 0, peso = 0;
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    const a = pixels[i + 3]!;
    if (a < 200) continue;
    const pr = pixels[i]!, pg = pixels[i + 1]!, pb = pixels[i + 2]!;
    const luz = (pr + pg + pb) / 3;
    if (luz < 24 || luz > 242) continue;
    const vivacidade = Math.max(pr, pg, pb) - Math.min(pr, pg, pb);
    const w = 1 + vivacidade / 64; // cor viva manda mais que cinza
    r += pr * w; g += pg * w; b += pb * w; peso += w;
  }
  if (!peso) return null;
  const hex = (v: number) => Math.round(Math.max(0, Math.min(255, v / peso))).toString(16).padStart(2, "0");
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

/** Contagem do foco: segundos restantes → "24:59". */
export function relogioDoFoco(segundos: number): string {
  const s = Number.isFinite(segundos) ? Math.max(0, Math.ceil(segundos)) : 0;
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

// ---- Perfis de um clique: setup inteiro (tema + papel + disposição), sem tocar nos apps ----

export interface PerfilDesktop {
  id: string; nome: string; texto: string;
  /** tema pronto de dados.ts (TEMAS) */
  temaId: string;
  /** papel pronto de papel.ts (PRONTOS) desenhado na hora */
  papelId: string;
  modo: Banco["modo"]; trilho: Banco["trilho"];
  cena: Banco["visual"]["cena"]; relogio: Banco["visual"]["relogio"]; face: Banco["visual"]["face"];
}
export const PERFIS_DESKTOP: PerfilDesktop[] = [
  { id: "trabalho", nome: "Trabalho", texto: "Categorias no trilho, relógio fino e cores Vetorial", temaId: "vetorial", papelId: "aurora", modo: "categorias", trilho: "lateral", cena: "", relogio: "Fino", face: "Olhinhos" },
  { id: "jogo", nome: "Jogo", texto: "Blocos grandes, brasa neon e relógio LED", temaId: "brasa", papelId: "por-do-sol", modo: "blocos", trilho: "lateral", cena: "Brasas", relogio: "LED", face: "Visor" },
  { id: "noite", nome: "Noite", texto: "Minimalista, só hora e favoritos em texto", temaId: "noite", papelId: "oceano", modo: "minimalista", trilho: "lateral", cena: "", relogio: "Ultrafino", face: "Ondas" },
  { id: "grade", nome: "Grade clássica", texto: "Páginas de ícones com dock, como sempre foi", temaId: "rosa", papelId: "nebulosa", modo: "grade", trilho: "inferior", cena: "", relogio: "Negrito", face: "Redondos" },
];

/** Aplica o perfil sem mexer em layout, favoritos, categorias nem widgets da pessoa. */
export function aplicarPerfil(banco: Banco, perfil: PerfilDesktop): Banco {
  const tema = TEMAS.find((t) => t.id === perfil.temaId) ?? banco.tema;
  return {
    ...banco,
    tema: { ...tema, fundo: "foto" },
    modo: perfil.modo,
    trilho: perfil.trilho,
    relogio: true,
    visual: { ...banco.visual, cena: perfil.cena, relogio: perfil.relogio, face: perfil.face, ilha: true },
  };
}
