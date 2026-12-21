import { useEffect, useRef, useState } from "react";
import { acaoNaDirecao, type AcaoOrbe, type ModeloOrbe } from "../dados.ts";
import { Icone, type NomeIcone } from "../icones";

export const ORBE_NOMES: Record<AcaoOrbe, { nome: string; curto?: string; icone: NomeIcone }> = {
  menu: { nome: "Menu", icone: "lista" }, gaveta: { nome: "Apps", icone: "gaveta" }, pesquisa: { nome: "Buscar", icone: "pesquisa" },
  widgets: { nome: "Widgets", icone: "widgets" }, papel: { nome: "Papel", icone: "papel" }, estudio: { nome: "Estúdio", icone: "estudio" },
  // No círculo, "Configurações" estourava a caixa: o rótulo curto cabe inteiro; o nome
  // completo fica no aria-label, na lista e na dica do modelo direcional.
  configuracoes: { nome: "Configurações", curto: "Ajustes", icone: "engrenagem" },
  organizar: { nome: "Organizar", icone: "brilho" }, bloquear: { nome: "Travar", icone: "cadeado" }, seguro: { nome: "Seguro", icone: "escudo" },
};
export const MODELOS_ORBE_NOMES: Record<ModeloOrbe, { nome: string; texto: string }> = {
  direcional: { nome: "Direcional", texto: "Segure, arraste para a direção e solte" },
  roda: { nome: "Roda", texto: "Círculo em volta do dedo" },
  leque: { nome: "Leque", texto: "Arco aberto para cima" },
  lista: { nome: "Lista", texto: "Cartão com nomes por extenso" },
  grade: { nome: "Grade", texto: "Painel de ícones, 3 por linha" },
};
const RAIO = 112, BOTAO = 68;

/** Orbit: atalhos ao segurar um espaço vazio, no modelo escolhido, sempre inteiros dentro da tela. */
export function Orbe({ x, y, modelo, atalhos, aoEscolher, aoFechar }: { x: number; y: number; modelo: ModeloOrbe; atalhos: AcaoOrbe[]; aoEscolher: (a: AcaoOrbe) => void; aoFechar: () => void }) {
  const [tela, setTela] = useState({ l: window.innerWidth, a: window.innerHeight });
  useEffect(() => { const f = () => setTela({ l: window.innerWidth, a: window.innerHeight }); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []);
  const dentro = (v: number, t: number, min: number) => (t < min * 2 ? t / 2 : Math.min(t - min, Math.max(min, v)));
  const raioBase = modelo === "leque" ? 134 : RAIO;
  const raio = Math.min(raioBase, Math.max(72, Math.min(tela.l, tela.a - 80) / 2 - BOTAO / 2 - 8));
  const cx = dentro(x, tela.l, raio + BOTAO / 2 + 8), cy = dentro(y, tela.a, raio + BOTAO / 2 + 40);
  const fechar = (e: React.MouseEvent) => { if (e.target === e.currentTarget) aoFechar(); };
  // Direcional: o dedo que segurou continua na tela quando o Orbit abre. Arrastar aponta
  // (destaca a opção naquela direção) e soltar longe do centro entra; soltar no centro
  // mantém aberto para tocar ou arrastar de novo. Toque simples numa opção também entra.
  const direcional = modelo === "direcional";
  const [destaque, setDestaque] = useState<AcaoOrbe | null>(null);
  const [vetor, setVetor] = useState<{ dx: number; dy: number } | null>(null);
  const escolhido = useRef(false);
  const escolher = (a: AcaoOrbe) => { if (escolhido.current) return; escolhido.current = true; aoEscolher(a); };
  useEffect(() => {
    if (!direcional) return;
    let ativo = true; // o dedo do aperto longo ainda está na tela
    let moveu = false; // soltar sem arrastar (ou o clique que abriu) mantém o Orbit aberto
    const mover = (e: PointerEvent) => {
      if (!ativo) return;
      if (Math.hypot(e.clientX - x, e.clientY - y) > 12) moveu = true;
      const dx = e.clientX - cx, dy = e.clientY - cy;
      setVetor(Math.hypot(dx, dy) >= 28 ? { dx, dy } : null);
      setDestaque(acaoNaDirecao(atalhos, dx, dy, 28));
    };
    const soltar = (e: PointerEvent) => {
      if (!ativo) return;
      ativo = false;
      if (!moveu) return;
      const a = acaoNaDirecao(atalhos, e.clientX - cx, e.clientY - cy);
      setDestaque(null); setVetor(null);
      if (a) escolher(a);
    };
    const apertar = () => { ativo = true; moveu = false; };
    window.addEventListener("pointerdown", apertar);
    window.addEventListener("pointermove", mover);
    window.addEventListener("pointerup", soltar);
    window.addEventListener("pointercancel", soltar);
    return () => { window.removeEventListener("pointerdown", apertar); window.removeEventListener("pointermove", mover); window.removeEventListener("pointerup", soltar); window.removeEventListener("pointercancel", soltar); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [direcional, cx, cy, atalhos]);
  const item = (a: AcaoOrbe, estilo?: React.CSSProperties) => (
    <button key={a} type="button" className={`orbe-item${direcional && destaque === a ? " destaque" : ""}`} data-acao={a} style={estilo} aria-label={ORBE_NOMES[a].nome} onClick={() => escolher(a)}>
      <Icone nome={ORBE_NOMES[a].icone} tam={24} /><span>{ORBE_NOMES[a].curto ?? ORBE_NOMES[a].nome}</span>
    </button>
  );

  if (modelo === "lista" || modelo === "grade") {
    const largura = Math.min(tela.l - 24, modelo === "lista" ? 300 : 330);
    const esquerda = dentro(x, tela.l, largura / 2 + 12) - largura / 2;
    const alturaEstimada = modelo === "lista" ? atalhos.length * 54 + 64 : Math.ceil(atalhos.length / 3) * 82 + 64;
    const topo = Math.max(12, Math.min(y - alturaEstimada / 2, tela.a - alturaEstimada - 12));
    return (
      <div className="orbe" data-modelo={modelo} role="dialog" aria-modal="true" aria-label="Atalhos do Orbit" onClick={fechar} onContextMenu={(e) => e.preventDefault()}>
        <div className="orbe-painel" style={{ left: esquerda, top: topo, width: largura }}>
          <div className="orbe-painel-topo"><strong>Orbit</strong><span>Toque numa opção</span>
            <button type="button" className="orbe-fechar" aria-label="Fechar atalhos" onClick={aoFechar}><Icone nome="fechar" tam={20} /></button></div>
          <div className={modelo === "lista" ? "orbe-lista" : "orbe-grade"}>
            {atalhos.map((a) => modelo === "lista" ? (
              <button key={a} type="button" className="orbe-linha" data-acao={a} onClick={() => escolher(a)}>
                <span className="orbe-linha-icone"><Icone nome={ORBE_NOMES[a].icone} tam={22} /></span>
                <span>{ORBE_NOMES[a].nome}</span><Icone nome="seta" tam={16} />
              </button>
            ) : item(a))}
          </div>
        </div>
      </div>
    );
  }

  const leque = modelo === "leque";
  return (
    <div className="orbe" data-modelo={modelo} role="dialog" aria-modal="true" aria-label="Atalhos do Orbit" style={{ "--orbe-botao": `${atalhos.length > 7 ? 54 : 62}px` } as React.CSSProperties} onClick={fechar} onContextMenu={(e) => e.preventDefault()}>
      <span className="orbe-anel" aria-hidden style={{ left: cx, top: cy, width: raio * 2, height: raio * 2 }} />
      {direcional && vetor && <span className="orbe-raio" aria-hidden style={{ left: cx, top: cy, width: raio, transform: `rotate(${Math.atan2(vetor.dy, vetor.dx)}rad)` }} />}
      {direcional ? (
        <button type="button" className="orbe-centro orbe-dpad" style={{ left: cx, top: cy }} aria-label="Fechar atalhos" onClick={aoFechar}>
          <span className="orbe-dpad-seta cima" aria-hidden><Icone nome="seta" tam={16} /></span>
          <span className="orbe-dpad-seta direita" aria-hidden><Icone nome="seta" tam={16} /></span>
          <span className="orbe-dpad-seta baixo" aria-hidden><Icone nome="seta" tam={16} /></span>
          <span className="orbe-dpad-seta esquerda" aria-hidden><Icone nome="seta" tam={16} /></span>
          <span className="orbe-dpad-meio" aria-hidden />
        </button>
      ) : (
        <button type="button" className="orbe-centro" style={{ left: cx, top: cy }} aria-label="Fechar atalhos" onClick={aoFechar}><Icone nome="fechar" tam={22} /><span>Fechar</span></button>
      )}
      {direcional && <span className="orbe-dica" style={{ left: cx, top: Math.min(tela.a - 28, cy + raio + 58) }}>{destaque ? ORBE_NOMES[destaque].nome : "Arraste para uma direção e solte"}</span>}
      {atalhos.map((a, i) => {
        const g = leque
          ? Math.PI + (atalhos.length === 1 ? Math.PI / 2 : (i / (atalhos.length - 1)) * Math.PI)
          : (i / atalhos.length) * Math.PI * 2 - Math.PI / 2;
        return item(a, { left: cx + Math.cos(g) * raio, top: cy + Math.sin(g) * raio });
      })}
    </div>
  );
}
