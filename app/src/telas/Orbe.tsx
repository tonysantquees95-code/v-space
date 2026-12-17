import { useEffect, useState } from "react";
import type { AcaoOrbe } from "../dados.ts";
import { Icone, type NomeIcone } from "../icones";

export const ORBE_NOMES: Record<AcaoOrbe, { nome: string; icone: NomeIcone }> = {
  menu: { nome: "Menu", icone: "lista" }, gaveta: { nome: "Apps", icone: "gaveta" }, pesquisa: { nome: "Buscar", icone: "pesquisa" },
  widgets: { nome: "Widgets", icone: "widgets" }, papel: { nome: "Papel", icone: "papel" }, estudio: { nome: "Estúdio", icone: "estudio" },
  organizar: { nome: "Organizar", icone: "brilho" }, bloquear: { nome: "Travar", icone: "cadeado" }, seguro: { nome: "Seguro", icone: "escudo" },
};
const RAIO = 104, BOTAO = 64;

/** Atalhos em roda em volta do ponto apertado, sempre inteiros dentro da tela. */
export function Orbe({ x, y, atalhos, aoEscolher, aoFechar }: { x: number; y: number; atalhos: AcaoOrbe[]; aoEscolher: (a: AcaoOrbe) => void; aoFechar: () => void }) {
  const [tela, setTela] = useState({ l: window.innerWidth, a: window.innerHeight });
  useEffect(() => { const f = () => setTela({ l: window.innerWidth, a: window.innerHeight }); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []);
  const folga = RAIO + BOTAO / 2 + 8;
  const raio = Math.min(RAIO, Math.max(64, Math.min(tela.l, tela.a - 80) / 2 - BOTAO / 2 - 8));
  const dentro = (v: number, t: number, min: number) => (t < min * 2 ? t / 2 : Math.min(t - min, Math.max(min, v)));
  const cx = dentro(x, tela.l, folga - RAIO + raio), cy = dentro(y, tela.a, folga - RAIO + raio + 32);
  return (
    <div className="orbe" role="dialog" aria-modal="true" aria-label="Atalhos" onClick={(e) => { if (e.target === e.currentTarget) aoFechar(); }} onContextMenu={(e) => e.preventDefault()}>
      <button type="button" className="orbe-centro" style={{ left: cx, top: cy }} aria-label="Fechar atalhos" onClick={aoFechar}><Icone nome="fechar" tam={22} /></button>
      {atalhos.map((a, i) => {
        const g = (i / atalhos.length) * Math.PI * 2 - Math.PI / 2;
        return (
          <button key={a} type="button" className="orbe-item" style={{ left: cx + Math.cos(g) * raio, top: cy + Math.sin(g) * raio }} onClick={() => aoEscolher(a)}>
            <Icone nome={ORBE_NOMES[a].icone} tam={24} /><span>{ORBE_NOMES[a].nome}</span>
          </button>
        );
      })}
    </div>
  );
}
