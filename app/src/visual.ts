// O visual novo do V-Space: papel de parede vivo, relógio grande e ilha.
export const RELOGIOS = ["Fino", "Ultrafino", "Negrito", "Empilhado", "Neon", "Degradê", "Contorno", "Vidro", "Dois tons", "Sombra longa", "Retrô", "Mono", "LED", "Pontos", "Cartões", "Anel", "Por extenso", "Analógico", "Analógico mínimo", "Analógico com números", "Romano"] as const;
export const FONTES_RELOGIO = ["Padrão", "Orbitron", "Bebas Neue", "Oswald", "Playfair Display", "Space Grotesk", "Share Tech Mono", "Righteous", "Pacifico", "Audiowide", "Fredoka"] as const;
/** Cores prontas do relógio (vazio = a cor padrão). */
export const CORES_RELOGIO: readonly (readonly [string, string])[] = [["", "Padrão"], ["#ffffff", "Branco"], ["#ffd166", "Dourado"], ["#ff8a4c", "Laranja"], ["#ff5d6c", "Vermelho"], ["#ff7ab6", "Rosa"], ["#b79cff", "Lilás"], ["#6fd3ff", "Azul"], ["#5ee7ff", "Ciano"], ["#7cf7a4", "Verde"]];
export const ehCor = (c: unknown): c is string => typeof c === "string" && /^#[0-9a-fA-F]{6}$/.test(c);
export const FACES = ["Olhinhos", "Redondos", "Gatinho", "Visor", "Ondas", "Nenhum"] as const;
export const NOMES_CENAS = ["Aurora", "Boreal", "Nebulosa", "Oceano", "Ondas", "Dunas", "Teclado", "Fendas", "Brasas", "Lajes", "Mosaico", "Cristais", "Prismas"] as const;
export interface Visual {
  /** papel de parede vivo; "" usa o fundo ou a foto do tema */
  cena: "" | (typeof NOMES_CENAS)[number];
  relogio: (typeof RELOGIOS)[number];
  ilha: boolean; forma: "Pílula" | "Notch"; face: (typeof FACES)[number];
  /** notificações dentro da ilha */
  avisos: boolean; sigilo: boolean; ilhaFora: boolean; barraPreta: boolean;
  /** personalização do relógio: fonte, cor das horas, cor de destaque ("" = padrão), segundos, 24 h, data e tamanho (%) */
  relogioFonte: (typeof FONTES_RELOGIO)[number]; relogioCor: string; relogioDestaque: string;
  relogioSeg: boolean; relogio24: boolean; relogioData: boolean; relogioTam: number;
}
export const visualPadrao = (): Visual => ({ cena: "", relogio: "Fino", ilha: true, forma: "Notch", face: "Olhinhos", avisos: true, sigilo: false, ilhaFora: true, barraPreta: true, relogioFonte: "Padrão", relogioCor: "", relogioDestaque: "", relogioSeg: false, relogio24: true, relogioData: true, relogioTam: 100 });
const um = <T,>(v: unknown, lista: readonly T[], padrao: T): T => (lista.includes(v as T) ? (v as T) : padrao);
export function limparVisual(x: unknown): Visual {
  const p = visualPadrao();
  if (!x || typeof x !== "object") return p;
  const o = x as Record<string, unknown>;
  return {
    cena: o.cena === "" ? "" : um<Visual["cena"]>(o.cena, NOMES_CENAS, p.cena),
    relogio: um(o.relogio, RELOGIOS, p.relogio), ilha: o.ilha !== false, forma: um(o.forma, ["Pílula", "Notch"] as const, p.forma), face: um(o.face, FACES, p.face),
    avisos: o.avisos !== false, sigilo: o.sigilo === true, ilhaFora: o.ilhaFora !== false, barraPreta: o.barraPreta !== false,
    relogioFonte: um(o.relogioFonte, FONTES_RELOGIO, p.relogioFonte), relogioCor: ehCor(o.relogioCor) ? o.relogioCor : "", relogioDestaque: ehCor(o.relogioDestaque) ? o.relogioDestaque : "",
    relogioSeg: o.relogioSeg === true, relogio24: o.relogio24 !== false, relogioData: o.relogioData !== false,
    relogioTam: typeof o.relogioTam === "number" && Number.isFinite(o.relogioTam) ? Math.max(70, Math.min(130, Math.round(o.relogioTam))) : 100,
  };
}
