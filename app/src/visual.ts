// O visual novo do V-Space: papel de parede vivo, relógio grande e ilha.
export const RELOGIOS = ["Fino", "Ultrafino", "Negrito", "Empilhado", "Neon", "Degradê", "Contorno", "Vidro", "Analógico"] as const;
export const FACES = ["Olhinhos", "Redondos", "Gatinho", "Visor", "Ondas", "Nenhum"] as const;
export const NOMES_CENAS = ["Aurora", "Boreal", "Nebulosa", "Oceano", "Ondas", "Dunas", "Teclado", "Fendas", "Brasas", "Lajes", "Mosaico", "Cristais", "Prismas"] as const;
export interface Visual {
  /** papel de parede vivo; "" usa o fundo ou a foto do tema */
  cena: "" | (typeof NOMES_CENAS)[number];
  relogio: (typeof RELOGIOS)[number];
  ilha: boolean; forma: "Pílula" | "Notch"; face: (typeof FACES)[number];
  /** notificações dentro da ilha */
  avisos: boolean; sigilo: boolean; ilhaFora: boolean; barraPreta: boolean;
}
export const visualPadrao = (): Visual => ({ cena: "", relogio: "Fino", ilha: true, forma: "Notch", face: "Olhinhos", avisos: true, sigilo: false, ilhaFora: true, barraPreta: true });
const um = <T,>(v: unknown, lista: readonly T[], padrao: T): T => (lista.includes(v as T) ? (v as T) : padrao);
export function limparVisual(x: unknown): Visual {
  const p = visualPadrao();
  if (!x || typeof x !== "object") return p;
  const o = x as Record<string, unknown>;
  return {
    cena: o.cena === "" ? "" : um<Visual["cena"]>(o.cena, NOMES_CENAS, p.cena),
    relogio: um(o.relogio, RELOGIOS, p.relogio), ilha: o.ilha !== false, forma: um(o.forma, ["Pílula", "Notch"] as const, p.forma), face: um(o.face, FACES, p.face),
    avisos: o.avisos !== false, sigilo: o.sigilo === true, ilhaFora: o.ilhaFora !== false, barraPreta: o.barraPreta !== false,
  };
}
