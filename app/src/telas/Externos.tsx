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
const ocultosPor = new Set<string>();
let laco = 0;
let ultimo = "";
let fimEventos: (() => void) | null = null;
let releitura = 0;
let sujo = true;
let ultimoQuadro = 0;
const marcarSujo = () => { sujo = true; agendar(); };

/** Várias janelas podem pedir para esconder ao mesmo tempo (camadas do app, editor do relógio, editor da ilha):
 * cada uma usa a sua chave e o widget real só volta quando todas soltarem. */
export function ocultarExternos(valor: boolean, chave = "app") { if (valor) ocultosPor.add(chave); else ocultosPor.delete(chave); sujo = true; agendar(); }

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

let timerQuadro = 0;
/** Sem widget mudando, nada de rAF a 60 fps: acorda no máximo a cada 500 ms (e na hora quando algo marca sujo). */
function agendar() {
  if (!registro.size || laco || timerQuadro) return;
  if (sujo) laco = requestAnimationFrame(quadro);
  else timerQuadro = window.setTimeout(() => { timerQuadro = 0; laco = requestAnimationFrame(quadro); }, 500);
}
function quadro(agora = 0) {
  laco = 0;
  if (!sujo && agora - ultimoQuadro < 500) { agendar(); return; }
  sujo = false; ultimoQuadro = agora;
  const itens: ItemExterno[] = [];
  if (!ocultosPor.size && !document.hidden) {
    for (const [id, els] of registro) {
      const el = [...els].filter((e) => e.isConnected).sort((a, b) => { const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(); return rb.width * rb.height - ra.width * ra.height; })[0];
      if (!el) continue;
      const art = el.closest("article");
      // arrastando: o widget real sai e fica a reserva; só selecionado, ele continua visível (o toque atravessa para as alças)
      if (art && (art.getAttribute("data-movendo") === "true" || art.getAttribute("data-editando") === "true")) continue; // movendo ou com o editor aberto, o widget real sai: quem manda é a folha de edição
      const ed = art?.getAttribute("data-selecionado") === "true";
      const r = el.getBoundingClientRect(), v = visivel(el);
      if (!v) continue;
      const f = (n: number) => Math.round(n * 10) / 10;
      itens.push({ id, x: f(r.left), y: f(r.top), w: f(r.width), h: f(r.height), cx: f(v.left), cy: f(v.top), cw: f(v.width), ch: f(v.height), ...(ed ? { ed: true } : {}) });
    }
  }
  const chave = JSON.stringify(itens);
  if (chave !== ultimo) {
    ultimo = chave;
    void motor.mostrarExternos(itens).then((e) => window.dispatchEvent(new CustomEvent("vspace-externo-estado", { detail: e })));
  }
  agendar();
}

const marcarSujoArrastando = (e: PointerEvent) => { if (e.buttons) marcarSujo(); };
function ligar() {
  if (laco || timerQuadro) { agendar(); return; }
  ultimo = "";
  sujo = true; agendar();
  // o Android só diz que não conseguiu desenhar depois de um tempo: pergunta de novo a cada 2 s
  releitura = window.setInterval(() => { ultimo = ""; sujo = true; }, 2000);
  window.addEventListener("scroll", marcarSujo, true);
  window.addEventListener("resize", marcarSujo);
  window.addEventListener("pointermove", marcarSujoArrastando, true);
  fimEventos = motor.aoEventoExterno({
    longo: (id) => window.dispatchEvent(new CustomEvent("vspace-widget-longo", { detail: id })),
    rolar: (dy) => { const el = [...registro.values()].flatMap((v) => [...v]).find((e) => e.isConnected); const r = rolador(el ?? null); if (r) r.scrollTop += dy; },
  });
}
function desligar() {
  if (registro.size) return;
  cancelAnimationFrame(laco); laco = 0;
  window.clearTimeout(timerQuadro); timerQuadro = 0;
  clearInterval(releitura);
  window.removeEventListener("scroll", marcarSujo, true);
  window.removeEventListener("resize", marcarSujo);
  window.removeEventListener("pointermove", marcarSujoArrastando, true);
  fimEventos?.(); fimEventos = null;
  ultimo = "[]";
  void motor.mostrarExternos([]);
}

export function ExternoCorpo({ w, movendo, aoReligar, aoRemover }: { w: Widget; movendo?: boolean; aoReligar?: () => void; aoRemover?: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const id = w.appId ?? -1;
  const [problema, setProblema] = useState("");
  const [pronto, setPronto] = useState(false);
  const [espera, setEspera] = useState(0);
  // conta a espera: passando de 6 s, aparecem "Tentar de novo" e "Remover"
  useEffect(() => {
    if (pronto || id < 0) { setEspera(0); return; }
    const t = window.setInterval(() => setEspera((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [pronto, id]);
  useEffect(() => {
    const f = (e: Event) => {
      // arrastando/editando, o widget real sai da lista de propósito: isso não é "carregando" nem erro,
      // então o estado anterior fica como está (senão a reserva vira um fantasma "Carregando o widget…")
      const art = ref.current?.closest("article");
      if (art && (art.getAttribute("data-movendo") === "true" || art.getAttribute("data-editando") === "true")) return;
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
  // durante o arrasto o Android esconde o widget real: a reserva mostra só o nome do que está
  // sendo movido, sem skeleton nem texto de espera — um fantasma só, o da célula de destino
  if (movendo) return <div ref={ref} className="externo" data-externo={id} data-arrastando="true"><b className="truncate">{w.titulo ?? "Widget de app"}</b></div>;
  const precisaReligar = id < 0;
  const demorando = !pronto && !problema && !precisaReligar && espera > 6;
  const mostrarAcoes = precisaReligar || !!problema || demorando;
  return (
    <div ref={ref} className="externo" data-externo={id} data-aguardando={!pronto && !problema && !precisaReligar} data-problema={!!problema || precisaReligar} aria-busy={!pronto && !problema && !precisaReligar}>
      {/* com o widget já desenhado por cima, o texto de espera sai (senão aparece por trás de widgets transparentes, como a busca do Google) */}
      {!pronto && (
        <>
          <b className="truncate">{w.titulo ?? "Widget de app"}</b>
          {!problema && !precisaReligar && <span className="externo-skeleton" aria-hidden><i /><i /><i /></span>}
          <span className="widget-leve" role={problema || precisaReligar ? "alert" : "status"}>
            {precisaReligar
              ? "Perdeu a ligação com o Android (backup de outro aparelho?). Religue para voltar."
              : problema || (motor.nome === "android" ? (demorando ? `O app do widget está demorando (${espera} s)…` : "Carregando o widget…") : "Aparece no aparelho (demonstração)")}
          </span>
          {mostrarAcoes && (
            <span className="externo-acoes">
              {precisaReligar && aoReligar && <button type="button" className="busca-chip externo-de-novo" onClick={aoReligar}>Religar widget</button>}
              {!precisaReligar && motor.nome === "android" && <button type="button" className="busca-chip externo-de-novo" onClick={() => { setEspera(0); setProblema(""); void motor.tentarWidgetDeNovo(id); }}>Tentar de novo</button>}
              {aoRemover && <button type="button" className="busca-chip externo-de-novo externo-remover" aria-label={`Remover ${w.titulo ?? "widget de app"}`} onClick={aoRemover}>Remover</button>}
            </span>
          )}
        </>
      )}
    </div>
  );
}

/**
 * Prévias da galeria com cache no aparelho (null = o app não tem prévia): imagem vale 30 dias,
 * "sem prévia" vale 1 dia. Pedidas poucas por vez, só quando o cartão aparece, sem repetir pedido igual.
 */
interface PreviaGuardada { img: string | null; quando: number }
const CHAVE_PREVIAS = "vspace.previas-widgets.v1";
const VALIDADE_IMG = 30 * 24 * 3600 * 1000;
const VALIDADE_SEM = 24 * 3600 * 1000;
const previas = new Map<string, PreviaGuardada>();
let previasLidas = false;
let gravarPreviasTimer = 0;
function lerPreviasGuardadas(): void {
  if (previasLidas) return;
  previasLidas = true;
  try {
    const j = JSON.parse(localStorage.getItem(CHAVE_PREVIAS) ?? "{}") as Record<string, unknown>;
    const agora = Date.now();
    for (const [provider, v] of Object.entries(j)) {
      if (!/^[\w.]+\/[\w.$]+$/.test(provider) || !v || typeof v !== "object") continue;
      const o = v as { img?: unknown; quando?: unknown };
      const img = typeof o.img === "string" && o.img.length < 600_000 && /^[A-Za-z0-9+/=]+$/.test(o.img) ? o.img : null;
      const quando = typeof o.quando === "number" && Number.isFinite(o.quando) ? o.quando : 0;
      if (agora - quando < (img ? VALIDADE_IMG : VALIDADE_SEM)) previas.set(provider, { img, quando });
    }
  } catch { /* cache ilegível: pede de novo */ }
}
function gravarPrevias(): void {
  if (gravarPreviasTimer) window.clearTimeout(gravarPreviasTimer);
  gravarPreviasTimer = window.setTimeout(() => {
    gravarPreviasTimer = 0;
    try {
      // teto de tamanho: ficam as mais recentes até ~1,5 MB de texto
      const itens = [...previas.entries()].sort((a, b) => b[1].quando - a[1].quando);
      const saida: Record<string, PreviaGuardada> = {};
      let total = 0;
      for (const [provider, v] of itens) {
        total += provider.length + (v.img?.length ?? 0) + 32;
        if (total > 1_500_000) break;
        saida[provider] = v;
      }
      localStorage.setItem(CHAVE_PREVIAS, JSON.stringify(saida));
    } catch { /* sem espaço: o cache em memória continua valendo nesta abertura */ }
  }, 400);
}
function previaGuardada(provider: string): string | null | undefined {
  lerPreviasGuardadas();
  const v = previas.get(provider);
  if (!v) return undefined;
  if (Date.now() - v.quando >= (v.img ? VALIDADE_IMG : VALIDADE_SEM)) { previas.delete(provider); return undefined; }
  return v.img;
}
const fila: (() => void)[] = [];
const pedidos = new Map<string, Promise<string | null>>();
let ativas = 0;
function pedirPrevia(provider: string): Promise<string | null> {
  const guardada = previaGuardada(provider);
  if (guardada !== undefined) return Promise.resolve(guardada);
  const emCurso = pedidos.get(provider);
  if (emCurso) return emCurso;
  const pedido = new Promise<string | null>((ok) => {
    const rodar = () => {
      ativas++;
      void motor.previaExterna(provider).then((p) => {
        const img = p ?? null;
        previas.set(provider, { img, quando: Date.now() });
        gravarPrevias();
        ok(img);
      }).finally(() => { ativas--; pedidos.delete(provider); fila.shift()?.(); });
    };
    if (ativas < 2) rodar(); else fila.push(rodar);
  });
  pedidos.set(provider, pedido);
  return pedido;
}

/** Prévia do widget na galeria. Sem imagem do app, mostra um cartão com a letra do app e o tamanho, nunca um espaço vazio. */
export function PreviaExterna({ info }: { info: ExternoInfo }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [img, setImg] = useState<string | null | undefined>(info.previa ?? previaGuardada(info.provider));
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
