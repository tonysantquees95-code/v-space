import { useEffect, useRef, useState } from "react";
import { motor, type ExternoInfo, type ItemExterno } from "../motor";
import type { Widget } from "../dados.ts";

/**
 * Widgets reais de outros apps. O Android desenha o widget POR CIMA da tela web; aqui a tela só reserva o espaço
 * (um retângulo) e, a cada quadro, conta ao Android onde ele está e qual parte está visível (cortada pela rolagem).
 * Janelas abertas e a edição escondem o widget real e deixam só a reserva.
 */
/** Um mesmo widget pode estar na home E na miniatura do Estúdio: guarda todos os retângulos e usa o maior (a home). */
const registro = new Map<number, Set<HTMLElement>>();
let oculto = false;
let laco = 0;
let ultimo = "";
let fimEventos: (() => void) | null = null;
let releitura = 0;
let sujo = true;
let ultimoQuadro = 0;
const marcarSujo = () => { sujo = true; };

export function ocultarExternos(valor: boolean) { oculto = valor; }

const rolavel = (el: HTMLElement): boolean => { const s = getComputedStyle(el).overflowY; return (s === "auto" || s === "scroll") && el.scrollHeight > el.clientHeight + 1; };
function rolador(el: HTMLElement | null): HTMLElement | null { for (let p = el?.parentElement ?? null; p; p = p.parentElement) if (rolavel(p)) return p; return null; }

/** Parte do retângulo que não é cortada por nenhum ancestral com rolagem ou corte (e pela tela). */
function visivel(el: HTMLElement): DOMRect | null {
  const r = el.getBoundingClientRect();
  let x1 = r.left, y1 = r.top, x2 = r.right, y2 = r.bottom;
  x1 = Math.max(x1, 0); y1 = Math.max(y1, 0); x2 = Math.min(x2, window.innerWidth); y2 = Math.min(y2, window.innerHeight);
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const s = getComputedStyle(p);
    if (s.overflowY !== "visible" || s.overflowX !== "visible") {
      const b = p.getBoundingClientRect();
      x1 = Math.max(x1, b.left); y1 = Math.max(y1, b.top); x2 = Math.min(x2, b.right); y2 = Math.min(y2, b.bottom);
    }
  }
  return x2 - x1 >= 2 && y2 - y1 >= 2 ? new DOMRect(x1, y1, x2 - x1, y2 - y1) : null;
}

function quadro(agora = 0) {
  laco = requestAnimationFrame(quadro);
  if (!sujo && agora - ultimoQuadro < 500) return;
  sujo = false; ultimoQuadro = agora;
  const itens: ItemExterno[] = [];
  if (!oculto && !document.hidden) {
    for (const [id, els] of registro) {
      const el = [...els].filter((e) => e.isConnected).sort((a, b) => { const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(); return rb.width * rb.height - ra.width * ra.height; })[0];
      if (!el) continue;
      const art = el.closest("article");
      // arrastando: o widget real sai e fica a reserva; só selecionado, ele continua visível (o toque atravessa para as alças)
      if (art && art.getAttribute("data-movendo") === "true") continue;
      const ed = art?.getAttribute("data-selecionado") === "true";
      const r = el.getBoundingClientRect(), v = visivel(el);
      if (!v) continue;
      const f = (n: number) => Math.round(n * 10) / 10;
      itens.push({ id, x: f(r.left), y: f(r.top), w: f(r.width), h: f(r.height), cx: f(v.left), cy: f(v.top), cw: f(v.width), ch: f(v.height), ...(ed ? { ed: true } : {}) });
    }
  }
  const chave = JSON.stringify(itens);
  if (chave === ultimo) return;
  ultimo = chave;
  void motor.mostrarExternos(itens).then((e) => window.dispatchEvent(new CustomEvent("vspace-externo-estado", { detail: e })));
}

function ligar() {
  if (laco) return;
  ultimo = "";
  laco = requestAnimationFrame(quadro);
  // o Android só diz que não conseguiu desenhar depois de um tempo: pergunta de novo a cada 2 s
  releitura = window.setInterval(() => { ultimo = ""; sujo = true; }, 2000);
  window.addEventListener("scroll", marcarSujo, true);
  window.addEventListener("resize", marcarSujo);
  window.addEventListener("pointermove", marcarSujo, true);
  fimEventos = motor.aoEventoExterno({
    longo: (id) => window.dispatchEvent(new CustomEvent("vspace-widget-longo", { detail: id })),
    rolar: (dy) => { const el = [...registro.values()].flatMap((v) => [...v]).find((e) => e.isConnected); const r = rolador(el ?? null); if (r) r.scrollTop += dy; },
  });
}
function desligar() {
  if (!laco || registro.size) return;
  cancelAnimationFrame(laco); laco = 0;
  clearInterval(releitura);
  window.removeEventListener("scroll", marcarSujo, true);
  window.removeEventListener("resize", marcarSujo);
  window.removeEventListener("pointermove", marcarSujo, true);
  fimEventos?.(); fimEventos = null;
  ultimo = "[]";
  void motor.mostrarExternos([]);
}

export function ExternoCorpo({ w }: { w: Widget }) {
  const ref = useRef<HTMLDivElement>(null);
  const id = w.appId ?? -1;
  const [problema, setProblema] = useState("");
  const [pronto, setPronto] = useState(false);
  const [espera, setEspera] = useState(0);
  // conta a espera: passando de 6 s, aparece "Tentar de novo"
  useEffect(() => {
    if (pronto) { setEspera(0); return; }
    const t = window.setInterval(() => setEspera((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [pronto]);
  useEffect(() => {
    const f = (e: Event) => {
      const m = (e as CustomEvent<Record<string, string>>).detail ?? {}; const t = m[String(id)] ?? m["*"] ?? "";
      setPronto(t === "ok");
      setProblema(t && t !== "ok" && t !== "aguardando" ? t : "");
    };
    window.addEventListener("vspace-externo-estado", f);
    return () => window.removeEventListener("vspace-externo-estado", f);
  }, [id]);
  useEffect(() => {
    const el = ref.current;
    if (!el || id < 0) return;
    const conjunto = registro.get(id) ?? new Set<HTMLElement>();
    conjunto.add(el); registro.set(id, conjunto); sujo = true; ligar();
    return () => { conjunto.delete(el); if (!conjunto.size) registro.delete(id); sujo = true; desligar(); };
  }, [id]);
  return (
    <div ref={ref} className="externo" data-externo={id} data-aguardando={!pronto && !problema} aria-busy={!pronto}>
      {/* com o widget já desenhado por cima, o texto de espera sai (senão aparece por trás de widgets transparentes, como a busca do Google) */}
      {!pronto && <b className="truncate">{w.titulo ?? "Widget de app"}</b>}
      {!pronto && <span className="widget-leve">{problema || (motor.nome === "android" ? (espera > 6 ? `O app do widget está demorando (${espera} s)…` : "Carregando o widget…") : "Aparece no aparelho (demonstração)")}</span>}
      {!pronto && motor.nome === "android" && espera > 6 && <button type="button" className="busca-chip externo-de-novo" onClick={() => { setEspera(0); void motor.tentarWidgetDeNovo(id); }}>Tentar de novo</button>}
    </div>
  );
}

/** Prévias já pedidas (null = o app não tem prévia); pedidas poucas por vez, só quando o cartão aparece na galeria. */
const previas = new Map<string, string | null>();
const fila: (() => void)[] = [];
let ativas = 0;
function pedirPrevia(provider: string): Promise<string | null> {
  return new Promise((ok) => {
    const rodar = () => {
      ativas++;
      void motor.previaExterna(provider).then((p) => { previas.set(provider, p ?? null); ok(p ?? null); }).finally(() => { ativas--; fila.shift()?.(); });
    };
    if (ativas < 2) rodar(); else fila.push(rodar);
  });
}

/** Prévia do widget na galeria. Sem imagem do app, mostra um cartão com a letra do app e o tamanho, nunca um espaço vazio. */
export function PreviaExterna({ info }: { info: ExternoInfo }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [img, setImg] = useState<string | null | undefined>(info.previa ?? previas.get(info.provider));
  useEffect(() => {
    if (img !== undefined) return;
    const el = caixa.current; if (!el) return;
    let cancelado = false;
    const ver = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      ver.disconnect();
      void pedirPrevia(info.provider).then((p) => { if (!cancelado) setImg(p); });
    }, { rootMargin: "200px" });
    ver.observe(el);
    return () => { cancelado = true; ver.disconnect(); };
  }, [img, info.provider]);
  return (
    <div ref={caixa} className="externo-previa-caixa">
      {img ? <img src={`data:image/png;base64,${img}`} alt="" draggable={false} className="externo-previa" />
        : <div className="externo externo-cartao" data-carregando={img === undefined}><span className="externo-letra" aria-hidden>{(info.app || info.nome).charAt(0).toUpperCase()}</span><b className="truncate">{info.nome}</b><span className="widget-leve truncate">{info.app}</span></div>}
    </div>
  );
}
