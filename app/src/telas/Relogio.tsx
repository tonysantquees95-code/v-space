import { useEffect, useState } from "react";
import type { Visual } from "../visual.ts";

export function useAgora(ms = 1000): Date {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => { const t = window.setInterval(() => setAgora(new Date()), ms); return () => window.clearInterval(t); }, [ms]);
  return agora;
}
export const classe = (e: Visual["relogio"]) => ({ Fino: "fino", Ultrafino: "ultrafino", Negrito: "negrito", Empilhado: "empilhado", Neon: "neon", "Degradê": "degrade", Contorno: "contorno", Vidro: "cristal", "Analógico": "analogico" })[e];

function Ponteiros({ d, rotulo }: { d: Date; rotulo: string }) {
  const m = d.getMinutes(), s = d.getSeconds();
  const p = (g: number, l: number, w: number, c: string) => <line x1="100" y1="100" x2="100" y2={100 - l} stroke={c} strokeWidth={w} strokeLinecap="round" transform={`rotate(${g} 100 100)`} />;
  return (
    <svg viewBox="0 0 200 200" role="img" aria-label={rotulo}>
      <circle cx="100" cy="100" r="96" fill="rgba(10,6,20,.35)" stroke="#fff6" strokeWidth="1.5" />
      {Array.from({ length: 12 }, (_, i) => <line key={i} x1="100" y1="12" x2="100" y2={i % 3 ? 18 : 24} stroke="#fff" strokeWidth={i % 3 ? 2 : 4} transform={`rotate(${i * 30} 100 100)`} />)}
      {p((d.getHours() % 12) * 30 + m / 2, 48, 7, "#fff")}{p(m * 6, 70, 4, "#fff")}{p(s * 6, 78, 1.5, "var(--color-neon)")}
      <circle cx="100" cy="100" r="5" fill="var(--color-neon)" />
    </svg>
  );
}

/** Data e hora grandes no meio da tela, no estilo escolhido. */
export function HoraGrande({ estilo }: { estilo: Visual["relogio"] }) {
  const d = useAgora(estilo === "Analógico" ? 1000 : 5000);
  const h = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  return (
    <div className="hora">
      <div className="hora-data">{d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</div>
      <div className={`hora-num ${classe(estilo)}`}>
        {estilo === "Analógico" ? <Ponteiros d={d} rotulo={h} /> : estilo === "Empilhado" ? <><span>{h.slice(0, 2)}</span><span>{h.slice(3)}</span></> : h}
      </div>
    </div>
  );
}
