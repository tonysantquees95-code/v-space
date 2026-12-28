import { localeIdioma } from "../idioma";
import { useEffect, useState, type CSSProperties } from "react";
import { CORES_RELOGIO, FONTES_RELOGIO, RELOGIOS, visualPadrao, type Visual } from "../visual.ts";
import { Icone } from "../icones";
import { Interruptor, usePressaoLonga } from "../ui";
import { ocultarExternos } from "./Externos";

export function useAgora(ms = 1000): Date {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => { const t = window.setInterval(() => setAgora(new Date()), ms); return () => window.clearInterval(t); }, [ms]);
  return agora;
}

type Estilo = Visual["relogio"];
/** Estilos feitos só com texto (a fonte, a cor e o tamanho vêm do CSS). */
const CLASSE_TEXTO: Partial<Record<Estilo, string>> = { Fino: "fino", Ultrafino: "ultrafino", Negrito: "negrito", Empilhado: "empilhado", Neon: "neon", "Degradê": "degrade", Contorno: "contorno", Vidro: "cristal", "Dois tons": "doistons", "Sombra longa": "sombralonga", "Retrô": "retro", Mono: "mono" };
export const classe = (e: Estilo): string => CLASSE_TEXTO[e] ?? "";
const ANALOGICOS: Estilo[] = ["Analógico", "Analógico mínimo", "Analógico com números", "Romano"];
const ehAnalogico = (e: Estilo) => ANALOGICOS.includes(e);

const FAMILIA: Record<Visual["relogioFonte"], string> = {
  "Padrão": "inherit", Orbitron: '"VS Orbitron", system-ui, sans-serif', "Bebas Neue": '"VS Bebas", Impact, sans-serif', Oswald: '"VS Oswald", system-ui, sans-serif', "Playfair Display": '"VS Playfair", Georgia, serif',
  "Space Grotesk": '"VS Space Grotesk", system-ui, sans-serif', "Share Tech Mono": '"VS Share Tech Mono", ui-monospace, monospace', Righteous: '"VS Righteous", system-ui, sans-serif', Pacifico: '"VS Pacifico", cursive',
  Audiowide: '"VS Audiowide", system-ui, sans-serif', Fredoka: '"VS Fredoka", system-ui, sans-serif',
};

export function varsDoRelogio(v: Visual): CSSProperties {
  return {
    "--rel-cor": v.relogioCor || "#ffffffeb", "--rel-dest": v.relogioDestaque || "var(--color-neon)", "--rel-fonte": FAMILIA[v.relogioFonte], "--rel-tam": String(v.relogioTam / 100),
  } as CSSProperties;
}

const pad = (n: number) => String(n).padStart(2, "0");
function partes(d: Date, v: Visual) {
  let h = d.getHours();
  let suf = "";
  if (!v.relogio24) { suf = h < 12 ? "AM" : "PM"; h = h % 12 || 12; }
  return { h: v.relogio24 ? pad(h) : String(h), m: pad(d.getMinutes()), s: pad(d.getSeconds()), suf, h24: d.getHours(), min: d.getMinutes(), seg: d.getSeconds() };
}

/* ---------- LED de sete segmentos ---------- */
const SEGS: Record<string, string> = { "0": "abcdef", "1": "bc", "2": "abdeg", "3": "abcdg", "4": "bcfg", "5": "acdfg", "6": "acdefg", "7": "abc", "8": "abcdefg", "9": "abcdfg" };
function Led({ texto }: { texto: string }) {
  const t = 6, w = 34, hh = 60, g = 2.2, passo = 46;
  const hs = (x: number, y: number, l: number) => `${x},${y} ${x + t / 2},${y - t / 2} ${x + l - t / 2},${y - t / 2} ${x + l},${y} ${x + l - t / 2},${y + t / 2} ${x + t / 2},${y + t / 2}`;
  const vs = (x: number, y: number, l: number) => `${x},${y} ${x + t / 2},${y + t / 2} ${x + t / 2},${y + l - t / 2} ${x},${y + l} ${x - t / 2},${y + l - t / 2} ${x - t / 2},${y + t / 2}`;
  const L = w - t - 2 * g, V = hh / 2 - t / 2 - 2 * g;
  let x = 0;
  const filhos: React.ReactNode[] = [];
  [...texto].forEach((c, i) => {
    if (c === ":") { filhos.push(<g key={i}><circle cx={x + 5} cy={hh * 0.32} r={3.2} /><circle cx={x + 5} cy={hh * 0.68} r={3.2} /></g>); x += 14; return; }
    const on = SEGS[c] ?? "";
    const seg = (k: string, pts: string) => <polygon key={k} points={pts} opacity={on.includes(k) ? 1 : 0.09} />;
    filhos.push(<g key={i}>
      {seg("a", hs(x + g + t / 2, t / 2, L))}{seg("g", hs(x + g + t / 2, hh / 2, L))}{seg("d", hs(x + g + t / 2, hh - t / 2, L))}
      {seg("f", vs(x + t / 2, t / 2 + g, V))}{seg("b", vs(x + w - t / 2, t / 2 + g, V))}{seg("e", vs(x + t / 2, hh / 2 + g, V))}{seg("c", vs(x + w - t / 2, hh / 2 + g, V))}
    </g>);
    x += passo;
  });
  return <svg className="rel-led" viewBox={`-2 -2 ${x + 2} ${hh + 4}`} role="img" aria-label={texto} fill="currentColor"><g transform="skewX(-4)">{filhos}</g></svg>;
}

/* ---------- pontos (matriz 5×7) ---------- */
const PONTOS: Record<string, string[]> = {
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"], "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"], "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"], "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"], "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"], "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  ":": ["0", "0", "1", "0", "1", "0", "0"],
};
function Pontos({ texto }: { texto: string }) {
  const p = 6;
  let x = 0;
  const pts: React.ReactNode[] = [];
  [...texto].forEach((c, i) => {
    const m = PONTOS[c]; if (!m) return;
    m.forEach((linha, r) => [...linha].forEach((b, k) => pts.push(<circle key={`${i}-${r}-${k}`} cx={x + k * p + 3} cy={r * p + 3} r={2.4} opacity={b === "1" ? 1 : 0.1} />)));
    x += linha0(m) * p + p;
  });
  return <svg className="rel-pontos" viewBox={`0 0 ${x - p + 6} ${7 * p}`} role="img" aria-label={texto} fill="currentColor">{pts}</svg>;
}
const linha0 = (m: string[]) => m[0]!.length;

/* ---------- hora por extenso ---------- */
const UNID = ["zero", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez", "onze", "doze", "treze", "catorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove"];
const DEZ = ["", "", "vinte", "trinta", "quarenta", "cinquenta"];
const minutosPorExtenso = (n: number): string => (n < 20 ? UNID[n]! : DEZ[Math.floor(n / 10)]! + (n % 10 ? ` e ${UNID[n % 10]}` : ""));
const HORAS = ["meia-noite", "uma", "duas", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez", "onze", "doze"];
const horaPalavra = (h: number) => HORAS[h % 12 === 0 ? 12 : h % 12]!;
export function porExtenso(h24: number, min: number): { pre: string; destaque: string; pos: string } {
  if (min === 0 && h24 === 0) return { pre: "É", destaque: "meia-noite", pos: "" };
  if (min === 0 && h24 === 12) return { pre: "É", destaque: "meio-dia", pos: "" };
  const hora = h24 % 12 === 0 ? 12 : h24 % 12;
  if (min === 0) return { pre: hora === 1 ? "É" : "São", destaque: horaPalavra(h24), pos: hora === 1 ? "hora" : "horas" };
  if (min <= 30) return { pre: hora === 1 ? "É" : "São", destaque: horaPalavra(h24), pos: min === 30 ? "e meia" : `e ${minutosPorExtenso(min)}` };
  const falta = 60 - min, prox = (h24 + 1) % 24, proxH = prox % 12 === 0 ? 12 : prox % 12;
  const alvo = prox === 0 ? "meia-noite" : prox === 12 ? "meio-dia" : `${proxH === 1 ? "a" : "as"} ${horaPalavra(prox)}`;
  return { pre: falta === 1 ? "Falta" : "Faltam", destaque: `${minutosPorExtenso(falta)}${falta === 1 ? " minuto" : ""}`, pos: prox === 0 || prox === 12 ? `para a ${alvo}` : `para ${alvo}` };
}

/* ---------- analógicos ---------- */
const ROMANOS = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
function Ponteiros({ d, rotulo, estilo, seg }: { d: Date; rotulo: string; estilo: Estilo; seg: boolean }) {
  const m = d.getMinutes(), s = d.getSeconds();
  const minimo = estilo === "Analógico mínimo";
  const p = (g: number, l: number, w: number, c: string, rabo = 0) => <line x1="100" y1={100 + rabo} x2="100" y2={100 - l} stroke={c} strokeWidth={w} strokeLinecap="round" transform={`rotate(${g} 100 100)`} />;
  const numeros = estilo === "Analógico com números" || estilo === "Romano";
  return (
    <svg viewBox="0 0 200 200" role="img" aria-label={rotulo} style={numeros ? { fontFamily: "var(--rel-fonte, inherit)" } : undefined}>
      <circle cx="100" cy="100" r="96" fill={minimo ? "none" : "rgba(10,6,20,.35)"} stroke="var(--rel-cor, #fff)" strokeOpacity={minimo ? 0.5 : 0.4} strokeWidth={minimo ? 1.2 : 1.5} />
      {minimo
        ? [0, 3, 6, 9].map((i) => <circle key={i} cx="100" cy="14" r="3" fill="var(--rel-cor, #fff)" transform={`rotate(${i * 30} 100 100)`} />)
        : numeros
          ? Array.from({ length: 12 }, (_, i) => { const a = (i * 30 * Math.PI) / 180; return <text key={i} x={100 + 76 * Math.sin(a)} y={100 - 76 * Math.cos(a)} fill="var(--rel-cor, #fff)" fontSize={estilo === "Romano" ? 17 : 21} fontWeight={600} textAnchor="middle" dominantBaseline="central">{estilo === "Romano" ? ROMANOS[i] : i === 0 ? 12 : i}</text>; })
          : Array.from({ length: 12 }, (_, i) => <line key={i} x1="100" y1="12" x2="100" y2={i % 3 ? 18 : 24} stroke="var(--rel-cor, #fff)" strokeWidth={i % 3 ? 2 : 4} transform={`rotate(${i * 30} 100 100)`} />)}
      {p((d.getHours() % 12) * 30 + m / 2, numeros ? 40 : 48, minimo ? 4 : 7, "var(--rel-cor, #fff)")}{p(m * 6, numeros ? 58 : 70, minimo ? 2.4 : 4, "var(--rel-cor, #fff)")}
      {seg && p(s * 6, 78, 1.5, "var(--rel-dest)", 14)}
      <circle cx="100" cy="100" r={minimo ? 4 : 5} fill="var(--rel-dest)" />
    </svg>
  );
}

/** O relógio no estilo escolhido, para a hora `d`. Usado na tela inicial e nas amostras do Estúdio. */
export function RelogioCorpo({ estilo, d, v }: { estilo: Estilo; d: Date; v: Visual }) {
  const t = partes(d, v);
  const rotulo = `${t.h}:${t.m}${v.relogioSeg ? `:${t.s}` : ""}${t.suf ? ` ${t.suf}` : ""}`;
  const texto = `${t.h.padStart(2, "0")}:${t.m}${v.relogioSeg ? `:${t.s}` : ""}`;
  if (ehAnalogico(estilo)) return <div className="hora-num analogico">{<Ponteiros d={d} rotulo={rotulo} estilo={estilo} seg={v.relogioSeg} />}</div>;
  if (estilo === "LED") return <div className="hora-num led-caixa"><Led texto={texto} />{t.suf && <span className="suf-bloco">{t.suf}</span>}</div>;
  if (estilo === "Pontos") return <div className="hora-num pontos-caixa"><Pontos texto={texto} />{t.suf && <span className="suf-bloco">{t.suf}</span>}</div>;
  if (estilo === "Cartões") {
    const grupos = [t.h.padStart(2, "0"), t.m, ...(v.relogioSeg ? [t.s] : [])];
    return <div className="hora-num cartoes" role="img" aria-label={rotulo}>{grupos.map((g, i) => <span key={i} className="cartoes-grupo">{[...g].map((c, k) => <span key={k} className="cartao">{c}</span>)}</span>)}</div>;
  }
  if (estilo === "Anel") {
    const dia = (t.h24 * 60 + t.min) / 1440, r1 = 92, r2 = 80, c1 = 2 * Math.PI * r1, c2 = 2 * Math.PI * r2;
    return (
      <div className="hora-num anel">
        <svg viewBox="0 0 200 200" role="img" aria-label={rotulo}>
          <circle cx="100" cy="100" r={r1} fill="none" stroke="var(--rel-cor)" strokeOpacity=".14" strokeWidth="5" />
          <circle cx="100" cy="100" r={r1} fill="none" stroke="var(--rel-dest)" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${(t.seg / 60) * c1} ${c1}`} transform="rotate(-90 100 100)" />
          <circle cx="100" cy="100" r={r2} fill="none" stroke="var(--rel-cor)" strokeOpacity=".14" strokeWidth="2" />
          <circle cx="100" cy="100" r={r2} fill="none" stroke="var(--rel-cor)" strokeWidth="2" strokeLinecap="round" strokeDasharray={`${dia * c2} ${c2}`} transform="rotate(-90 100 100)" />
          <text x="100" y="100" textAnchor="middle" dominantBaseline="central" fill="var(--rel-cor)" fontSize="42" fontWeight={300} style={{ fontFamily: "var(--rel-fonte, inherit)", fontVariantNumeric: "tabular-nums" }}>{`${t.h}:${t.m}`}</text>
          {t.suf && <text x="100" y="134" textAnchor="middle" fill="var(--rel-dest)" fontSize="14" style={{ fontFamily: "var(--rel-fonte, inherit)" }}>{t.suf}</text>}
        </svg>
      </div>
    );
  }
  if (estilo === "Por extenso") {
    const e = porExtenso(t.h24, t.min);
    return <div className="hora-num extenso" role="img" aria-label={`${e.pre} ${e.destaque} ${e.pos}`.trim()}>{e.pre && <small>{e.pre}</small>}<strong>{e.destaque}</strong>{e.pos && <small>{e.pos}</small>}</div>;
  }
  if (estilo === "Empilhado") return <div className={`hora-num ${classe(estilo)}`} role="img" aria-label={rotulo}><span>{t.h.padStart(2, "0")}</span><span>{t.m}</span>{v.relogioSeg && <span className="sg">{t.s}</span>}</div>;
  return (
    <div className={`hora-num ${classe(estilo)}${v.relogioSeg ? " com-segundos" : ""}`} role="img" aria-label={rotulo} data-texto={texto}>
      <span className="h">{t.h}</span><span className="dp">:</span><span className="m">{t.m}</span>{v.relogioSeg && <span className="sg">:{t.s}</span>}{t.suf && <small className="suf">{t.suf}</small>}
    </div>
  );
}

/** Pequeno exemplo fixo (10:09:36) de um estilo, para as cartas do Estúdio. */
const AMOSTRA = new Date(2026, 0, 1, 10, 9, 36);
export function RelogioAmostra({ estilo, v }: { estilo: Estilo; v: Visual }) {
  return <span className="rel-amostra" data-fonte={v.relogioFonte} data-segundos={v.relogioSeg} style={varsDoRelogio(v)} aria-hidden><RelogioCorpo estilo={estilo} d={AMOSTRA} v={v} /></span>;
}

/**
 * Editor do relógio (segurar o relógio na tela inicial): as mesmas opções que o app já
 * guarda em `visual` (modelo, fonte, cores, tamanho, segundos, 24 h e data), com prévia
 * viva — cada toque vale na hora, na prévia e no relógio atrás da folha.
 */
export function EditorRelogio({ visual, aoMudar, aoFechar }: { visual: Visual; aoMudar: (v: Visual) => void; aoFechar: () => void }) {
  const d = useAgora(1000);
  const mudar = (parte: Partial<Visual>) => aoMudar({ ...visual, ...parte });
  // o widget real de outro app (ex.: a barra do Google) é desenhado pelo Android POR CIMA da tela web:
  // enquanto o editor está aberto ele some, para nada ficar sobreposto à personalização
  useEffect(() => { ocultarExternos(true, "editor-relogio"); return () => ocultarExternos(false, "editor-relogio"); }, []);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") aoFechar(); };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [aoFechar]);
  const cores = (campo: "relogioCor" | "relogioDestaque", rotulo: string) => (
    <div className="relogio-editor-cores" role="group" aria-label={rotulo}>
      {CORES_RELOGIO.map(([cor, nome]) => (
        <button key={nome} type="button" className="cor-bolinha" data-padrao={!cor} aria-pressed={visual[campo] === cor}
          aria-label={`${rotulo}: ${nome}`} title={nome} style={cor ? { background: cor } : undefined}
          onClick={() => mudar({ [campo]: cor })}>{visual[campo] === cor && <Icone nome="ok" tam={18} />}</button>
      ))}
    </div>
  );
  const opcao = (titulo: string, texto: string, ligado: boolean, aoTrocar: (v: boolean) => void) => (
    <div className="relogio-editor-opcao">
      <span><strong>{titulo}</strong><small>{texto}</small></span>
      <Interruptor rotulo={titulo} ligado={ligado} aoMudar={aoTrocar} />
    </div>
  );
  return (
    <div className="relogio-editor-fundo" onClick={aoFechar}>
      <div className="relogio-editor" role="dialog" aria-modal="true" aria-label="Editar o relógio" onClick={(e) => e.stopPropagation()}>
        <span className="widget-acoes-alca" aria-hidden />
        <div className="relogio-editor-topo">
          <span className="relogio-editor-icone" aria-hidden><Icone nome="relogio" tam={22} /></span>
          <span className="relogio-editor-titulo"><strong>Editar o relógio</strong><small>Cada escolha vale na hora, sem sair daqui.</small></span>
          <button type="button" className="botao-pronto" onClick={aoFechar}><Icone nome="ok" tam={18} /><span>Pronto</span></button>
        </div>
        <div className="relogio-editor-previa" aria-hidden>
          <div className="hora relogio-editor-hora" data-fonte={visual.relogioFonte} data-estilo={visual.relogio} data-segundos={visual.relogioSeg} style={varsDoRelogio(visual)}>
            {visual.relogioData && <div className="hora-data">{d.toLocaleDateString(localeIdioma(), { weekday: "long", day: "numeric", month: "long" })}</div>}
            <RelogioCorpo estilo={visual.relogio} d={d} v={visual} />
          </div>
        </div>
        <section className="relogio-editor-secao">
          <h3>Modelo</h3>
          <div className="relogio-modelos" role="group" aria-label="Modelo do relógio">
            {RELOGIOS.map((modelo) => (
              <button key={modelo} type="button" className="relogio-modelo" aria-pressed={visual.relogio === modelo} onClick={() => mudar({ relogio: modelo })}>
                {visual.relogio === modelo && <span className="relogio-modelo-visto" aria-hidden><Icone nome="ok" tam={14} /></span>}
                <RelogioAmostra estilo={modelo} v={visual} />
                <span className="relogio-modelo-nome">{modelo}</span>
              </button>
            ))}
          </div>
        </section>
        <section className="relogio-editor-secao">
          <h3>Fonte</h3>
          <div className="relogio-fontes" role="group" aria-label="Fonte do relógio">
            {FONTES_RELOGIO.map((fonte) => (
              <button key={fonte} type="button" className="busca-chip" aria-pressed={visual.relogioFonte === fonte} onClick={() => mudar({ relogioFonte: fonte })}>{fonte}</button>
            ))}
          </div>
        </section>
        <section className="relogio-editor-secao">
          <h3>Cor</h3>
          {cores("relogioCor", "Cor do relógio")}
        </section>
        <section className="relogio-editor-secao">
          <h3>Cor de destaque</h3>
          {cores("relogioDestaque", "Cor de destaque do relógio")}
        </section>
        <section className="relogio-editor-secao">
          <h3>Tamanho</h3>
          <label className="relogio-editor-tamanho">
            <span className="num">{visual.relogioTam}%</span>
            <input type="range" aria-label="Tamanho do relógio" min={70} max={130} step={5} value={visual.relogioTam} onChange={(e) => mudar({ relogioTam: Number(e.target.value) })} />
          </label>
        </section>
        <section className="relogio-editor-secao">
          <h3>Opções</h3>
          <div className="relogio-editor-opcoes">
            {opcao("Mostrar os segundos", "Os segundos aparecem junto da hora.", visual.relogioSeg, (relogioSeg) => mudar({ relogioSeg }))}
            {opcao("Formato de 24 horas", "Desligado mostra 12 horas com AM e PM.", visual.relogio24, (relogio24) => mudar({ relogio24 }))}
            {opcao("Mostrar a data", "O dia da semana e a data acima da hora.", visual.relogioData, (relogioData) => mudar({ relogioData }))}
          </div>
        </section>
        <button type="button" className="relogio-editor-restaurar" onClick={() => { const p = visualPadrao(); mudar({ relogio: p.relogio, relogioFonte: p.relogioFonte, relogioCor: p.relogioCor, relogioDestaque: p.relogioDestaque, relogioSeg: p.relogioSeg, relogio24: p.relogio24, relogioData: p.relogioData, relogioTam: p.relogioTam }); }}>
          <Icone nome="restaurar" tam={18} /><span>Restaurar o padrão do relógio</span>
        </button>
      </div>
    </div>
  );
}

/** Data e hora grandes no meio da tela, no estilo escolhido. Segurar abre o editor do relógio. */
export function HoraGrande({ visual, aoMudarVisual }: { visual: Visual; aoMudarVisual?: (v: Visual) => void }) {
  const estilo = visual.relogio;
  const rapido = visual.relogioSeg || ehAnalogico(estilo) || estilo === "Anel";
  const d = useAgora(rapido ? 1000 : 5000);
  const [editando, setEditando] = useState(false);
  const longa = usePressaoLonga(() => { if (aoMudarVisual) setEditando(true); });
  const editavel = !!aoMudarVisual;
  return (
    <>
      <div className="hora" data-fonte={visual.relogioFonte} data-estilo={estilo} data-segundos={visual.relogioSeg} data-editavel={editavel} data-editando={editando} style={varsDoRelogio(visual)}
        {...(editavel ? { role: "button", tabIndex: 0, "aria-label": "Relógio. Segure para editar o relógio", onPointerDown: longa.onPointerDown, onPointerMove: longa.onPointerMove, onPointerUp: longa.onPointerUp, onPointerLeave: longa.onPointerLeave, onPointerCancel: longa.onPointerCancel, onContextMenu: longa.onContextMenu, onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setEditando(true); } } } : {})}>
        {visual.relogioData && <div className="hora-data">{d.toLocaleDateString(localeIdioma(), { weekday: "long", day: "numeric", month: "long" })}</div>}
        <RelogioCorpo estilo={estilo} d={d} v={visual} />
      </div>
      {editando && aoMudarVisual && <EditorRelogio visual={visual} aoMudar={aoMudarVisual} aoFechar={() => setEditando(false)} />}
    </>
  );
}

