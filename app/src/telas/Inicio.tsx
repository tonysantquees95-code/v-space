import { localeIdioma } from "../idioma";
import { escurecimentoDoPapel, luzDoPapel, medirLuminanciaPapel } from "../papel";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { DICAS, lerDicasVistas, marcarDicaVista, marcarTodasDicasVistas, proximaDica, type DicaId } from "../dicas";
import { assinarRelogio } from "../selos";
import { CATEGORIAS_PADRAO, type AcaoGesto, type AppInfo, type Banco } from "../dados.ts";
import { appsDaCategoria, contagens } from "../categorias.ts";
import { appsRecentes, usosDosApps } from "../busca.ts";
import { ehDinamica } from "../dados.ts";
import { Icone } from "../icones";
import { comportamentoRolagem, usePressaoLonga } from "../ui";
import { Glifo, IconeApp, PastaCel } from "./IconeApp";
import { AreaWidgets } from "./Widgets";
import { EditorRelogio, HoraGrande, varsDoRelogio } from "./Relogio";
import type { Visual } from "../visual.ts";
import { Ilha } from "./Ilha";
import { COR_DA_CENA, imagemDaCena } from "../paisagens.js";
import { FaixaAtalhos, MiniPlayer } from "./Sistema";

function useRelogio(ms = 20_000): Date {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => assinarRelogio(ms, () => setAgora(new Date())), [ms]);
  return agora;
}

/** Dica contextual de gesto: uma por vez, descartável e persistida; some também quando o gesto é feito. */
function DicaGestos({ ordem, trilhoInferior = false }: { ordem: readonly DicaId[]; trilhoInferior?: boolean }) {
  const [vistas, setVistas] = useState<DicaId[]>(() => lerDicasVistas());
  useEffect(() => {
    const f = (e: Event) => setVistas(((e as CustomEvent<DicaId[]>).detail ?? lerDicasVistas()));
    window.addEventListener("vspace-dicas", f);
    return () => window.removeEventListener("vspace-dicas", f);
  }, []);
  const id = proximaDica(vistas, ordem);
  if (!id) return null;
  const dica = DICAS[id];
  return (
    <aside className="dica-gesto" data-trilho-inferior={trilhoInferior} role="status" aria-label={`Dica: ${dica.titulo}`}>
      <span className="dica-texto"><b>{dica.titulo}</b><span>{dica.texto}</span></span>
      <span className="dica-acoes">
        <button type="button" onClick={() => setVistas(marcarTodasDicasVistas())}>Não mostrar</button>
        <button type="button" className="dica-entendi" onClick={() => setVistas(marcarDicaVista(id))}>Entendi</button>
      </span>
    </aside>
  );
}
const hora = (d: Date) => d.toLocaleTimeString(localeIdioma(), { hour: "2-digit", minute: "2-digit" });
const data = (d: Date) => d.toLocaleDateString(localeIdioma(), { weekday: "long", day: "numeric", month: "long" });

interface Props {
  banco: Banco; porPacote: Map<string, AppInfo>;
  aoAbrirApp: (pacote: string) => void; aoMenuApp: (pacote: string, origem: "tela" | "dock") => void; aoAbrirPasta: (id: string) => void;
  aoGaveta: (busca: boolean) => void; aoGesto?: (a: AcaoGesto) => void; aoEstudio: () => void; aoMenuVazio: (p: { x: number; y: number }) => void; papel: string | null;
  aoMudarWidgets?: (ws: Banco["widgets"]) => void; aoMudarVisual?: (v: Visual) => void; aoMenuFavorito?: (pacote: string) => void; aoMenuCategoria?: (pacote: string) => void; aoAdicionarFavorito?: () => void; aoAdicionarNaCategoria?: (id: string) => void; aoOrganizar?: () => void; aoNovaCategoria?: () => void; abaInicial?: string; semDicas?: boolean;
  /** Desktop: pastas-portais na tela inicial (espelho das pastas reais; só abrir, nunca apagar) */
  pastasPc?: { id: string; nome: string }[]; aoAbrirPastaPc?: (id: string) => void;
}

/** Pastas-portais do computador (desktop): espelho das pastas reais, só abrir. */
export function PortaisPc({ pastas, aoAbrir }: { pastas?: { id: string; nome: string }[]; aoAbrir?: (id: string) => void }) {
  if (!pastas?.length) return null;
  return (
    <section className="portais" aria-label="Pastas do computador">
      <h2 className="cat-secao">Pastas</h2>
      <div className="portais-grade">
        {pastas.map((p) => (
          <button key={p.id} type="button" className="portal" onClick={() => aoAbrir?.(p.id)} aria-label={`Abrir a pasta ${p.nome}`}>
            <span className="portal-icone" aria-hidden><Icone nome="pasta" tam={22} /></span>
            <span className="portal-nome">{p.nome}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

/** Trilho + página: a tela inicial só com widgets e favoritos; cada categoria é uma página. */
function CorpoCategorias(props: Props) {
  const { banco, porPacote, aoAbrirApp, aoMenuFavorito, aoMenuCategoria, aoGaveta, aoMenuVazio, aoAdicionarFavorito, aoAdicionarNaCategoria, aoOrganizar, aoNovaCategoria, abaInicial } = props;
  const [aba, setAba] = useState(abaInicial ?? "inicio");
  const vazio = usePressaoLonga((p) => { marcarDicaVista("orbe"); aoMenuVazio(p); }, banco.orbe.ligado ? banco.orbe.espera : 480);
  const t = banco.tema;
  const todos = [...porPacote.values()];
  const usos = usosDosApps();
  const cont = contagens(banco, todos, usos);
  const padrao = new Set(CATEGORIAS_PADRAO.map((c) => c.id));
  // categoria que a pessoa criou aparece mesmo vazia; as de fábrica só quando têm app
  const visiveis = banco.categorias.filter((c) => (cont[c.id] ?? 0) > 0 || c.id === aba || !padrao.has(c.id));
  const ativa = aba === "inicio" ? null : banco.categorias.find((c) => c.id === aba) ?? null;
  const nada = () => undefined;
  const soNoVazio = (e: { target: unknown; currentTarget: unknown }) => e.target === e.currentTarget;
  const lista = ativa ? appsDaCategoria(banco, todos, ativa.id, usos) : banco.favoritos.map((p) => porPacote.get(p)).filter((a): a is AppInfo => !!a && !banco.ocultos.includes(a.pacote));
  const eventosVazio = { onPointerDown: (e: React.PointerEvent) => { if (soNoVazio(e)) vazio.onPointerDown(e); }, onPointerMove: vazio.onPointerMove, onPointerUp: vazio.onPointerUp, onPointerLeave: vazio.onPointerLeave, onPointerCancel: vazio.onPointerCancel, onContextMenu: (e: React.MouseEvent) => { if (soNoVazio(e)) vazio.onContextMenu(e); else e.preventDefault(); } };
  const pode = !banco.bloqueado;
  // deslizar para o lado troca de categoria (favoritos ← → categorias, na ordem do trilho)
  const ordem = ["inicio", ...visiveis.map((c) => c.id)];
  const arrasto = useRef<{ x: number; y: number } | null>(null);
  const trocar = (delta: 1 | -1) => { const k = ordem.indexOf(aba); const n = ordem[k + delta]; if (n) { marcarDicaVista("categorias"); setAba(n); } };
  // Trilho fininho, só ícone: tocar vai direto (com transição); segurar faz a barra crescer
  // e, correndo o dedo pela lateral, ela ondula/amplia onde está o dedo (efeito dock),
  // mudando de pasta ao vivo. O nome aparece numa pílula só durante a onda.
  const lateral = banco.trilho === "lateral";
  const itensTrilho = [
    { id: "inicio", nome: "Favoritos", icone: "estrela" as const, cor: undefined as string | undefined, acao: false },
    ...visiveis.map((c) => ({ id: c.id, nome: c.nome, icone: c.icone, cor: c.cor, acao: false })),
    ...(pode ? [{ id: "@nova", nome: "Nova categoria", icone: "mais" as const, cor: undefined, acao: true }] : []),
    { id: "@ia", nome: "Organizar com IA", icone: "brilho" as const, cor: undefined, acao: true },
    // na barra lateral a lupinha fica fixa embaixo, fora da rolagem (pedido do Toni: achar app rápido);
    // na barra de baixo ela segue dentro do trilho, grudada na ponta
    ...(lateral ? [] : [{ id: "@buscar", nome: "Pesquisar apps", icone: "pesquisa" as const, cor: undefined, acao: true }]),
    { id: "@estudio", nome: "Estúdio", icone: "engrenagem" as const, cor: undefined, acao: true },
  ];
  const [onda, setOnda] = useState<{ foco: string; pos: number } | null>(null);
  // Modelos de movimento do trilho (Estúdio › Configurações › Geral): onda (padrão), salto e pílula.
  // Salto/pílula têm um indicador viajante (círculo elevado com entalhe / cápsula) que carrega o ícone
  // da pasta ativa, viaja ao trocar e acompanha o dedo ao correr pela lateral.
  const movimento = banco.trilhoMovimento ?? "onda";
  const focoTrilho = onda?.foco ?? aba;
  const itemFoco = itensTrilho.find((i) => i.id === focoTrilho);
  const navTrilhoRef = useRef<HTMLElement | null>(null);
  const ladoRef = useRef<HTMLDivElement | null>(null);
  const [indicador, setIndicador] = useState<{ x: number; y: number; ex: number; ey: number } | null>(null);
  const medirIndicador = () => {
    const nav = navTrilhoRef.current, lado = ladoRef.current;
    if (!nav || !lado || movimento === "onda" || !itemFoco) { setIndicador(null); return; }
    const el = nav.querySelector<HTMLElement>(`[data-trilho-id="${CSS.escape(focoTrilho)}"]`);
    if (!el) { setIndicador(null); return; }
    const r = el.getBoundingClientRect(), l = lado.getBoundingClientRect(), n = nav.getBoundingClientRect();
    // correndo o dedo, o indicador acompanha a posição do dedo (limitada ao trilho); parado, encaixa no item
    const limite = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
    const cx = onda && !lateral ? limite(onda.pos, n.left + 24, n.right - 24) : r.left + r.width / 2;
    const cy = onda && lateral ? limite(onda.pos, n.top + 24, n.bottom - 24) : r.top + r.height / 2;
    setIndicador({ x: cx - l.left, y: cy - l.top, ex: cx - n.left, ey: cy - n.top });
  };
  useLayoutEffect(medirIndicador, [movimento, focoTrilho, onda?.pos, lateral, itensTrilho.length, aba]);
  useEffect(() => {
    const aoRedimensionar = () => medirIndicador();
    window.addEventListener("resize", aoRedimensionar);
    return () => window.removeEventListener("resize", aoRedimensionar);
  });
  const ondaRef = useRef<{ timer: number; ativo: boolean; x: number; y: number; suprimirAte: number }>({ timer: 0, ativo: false, x: 0, y: 0, suprimirAte: 0 });
  const centrosRef = useRef<Map<string, number>>(new Map());
  const medirCentros = (nav: HTMLElement) => {
    centrosRef.current.clear();
    nav.querySelectorAll<HTMLElement>("[data-trilho-id]").forEach((el) => {
      const r = el.getBoundingClientRect();
      centrosRef.current.set(el.dataset.trilhoId!, lateral ? r.top + r.height / 2 : r.left + r.width / 2);
    });
  };
  const focoNaPosicao = (pos: number) => {
    let melhor: string | null = null, dist = Infinity;
    centrosRef.current.forEach((centro, id) => { const d = Math.abs(centro - pos); if (d < dist) { dist = d; melhor = id; } });
    return melhor;
  };
  const aplicarFoco = (id: string | null, pos: number) => {
    if (!id) return;
    setOnda({ foco: id, pos });
    const item = itensTrilho.find((i) => i.id === id);
    if (item && !item.acao && id !== aba) { marcarDicaVista("categorias"); setAba(id); }
  };
  const executarAcaoTrilho = (id: string) => {
    if (id === "@nova") (aoNovaCategoria ?? nada)();
    else if (id === "@ia") (aoOrganizar ?? nada)();
    else if (id === "@buscar") aoGaveta(true);
    else if (id === "@estudio") props.aoEstudio();
  };
  const eventosTrilho = {
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (e.button > 0) return;
      const nav = e.currentTarget, pos = lateral ? e.clientY : e.clientX, id = e.pointerId;
      ondaRef.current.x = e.clientX; ondaRef.current.y = e.clientY;
      window.clearTimeout(ondaRef.current.timer);
      ondaRef.current.timer = window.setTimeout(() => {
        ondaRef.current.ativo = true;
        try { nav.setPointerCapture(id); navigator.vibrate?.(12); } catch { /* sem captura/vibração */ }
        medirCentros(nav);
        aplicarFoco(focoNaPosicao(pos), pos);
      }, 240);
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      const pos = lateral ? e.clientY : e.clientX;
      if (!ondaRef.current.ativo) {
        if (Math.hypot(e.clientX - ondaRef.current.x, e.clientY - ondaRef.current.y) > 14) window.clearTimeout(ondaRef.current.timer);
        return;
      }
      medirCentros(e.currentTarget);
      aplicarFoco(focoNaPosicao(pos), pos);
    },
    onPointerUp: () => {
      window.clearTimeout(ondaRef.current.timer);
      if (!ondaRef.current.ativo) return;
      ondaRef.current.ativo = false;
      ondaRef.current.suprimirAte = Date.now() + 350;
      const foco = onda?.foco;
      setOnda(null);
      if (foco) executarAcaoTrilho(foco);
    },
    onPointerCancel: () => { window.clearTimeout(ondaRef.current.timer); ondaRef.current.ativo = false; setOnda(null); },
    onClickCapture: (e: React.MouseEvent) => { if (Date.now() < ondaRef.current.suprimirAte) { e.preventDefault(); e.stopPropagation(); } },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  };
  const estiloOnda = (id: string): React.CSSProperties | undefined => {
    if (!onda || movimento !== "onda") return undefined;
    const centro = centrosRef.current.get(id);
    if (centro === undefined) return undefined;
    const d = Math.abs(centro - onda.pos);
    const escala = 1 + (lateral ? 0.62 : 0.35) * Math.exp(-((d / 58) ** 2));
    return { transform: `scale(${escala})`, zIndex: Math.round(escala * 10) };
  };
  return (
    <div className="cat-area" data-trilho={banco.trilho}
      onTouchStart={(e) => { const c = e.touches[0]!; arrasto.current = (e.target as Element).closest?.(".widgets-area, .widget-acoes, .widget-mover-caixa, .relogio-editor-fundo, .lado") ? null : { x: c.clientX, y: c.clientY }; }}
      onTouchEnd={(e) => { const s = arrasto.current; arrasto.current = null; if (!s) return; const c = e.changedTouches[0]!; const dx = c.clientX - s.x, dy = c.clientY - s.y; if (Math.abs(dx) > 70 && Math.abs(dy) < 55) trocar(dx < 0 ? 1 : -1); }}>
      <div className="cat-corpo" {...eventosVazio}>
        {banco.relogio && <HoraGrande visual={banco.visual} aoMudarVisual={banco.bloqueado ? undefined : props.aoMudarVisual} />}
        <div className="cat-rolagem" {...eventosVazio}>
          <div className="cat-baixo" {...eventosVazio}>
            {ativa ? (
              <header className="cat-cabeca cat-abre" key={`cab-${aba}`}><h2 className="cat-titulo" style={ativa.cor ? { color: ativa.cor } : undefined}>{ativa.nome}</h2><p className="cat-sub">{lista.length} {lista.length === 1 ? "app" : "apps"}{ativa.conteudo === "mais-usados" && !lista.length ? " · abra apps pelo V-Space e eles aparecem aqui" : ""}</p></header>
            ) : (
              <><AreaWidgets widgets={banco.widgets} bloqueado={banco.bloqueado} aoMudar={props.aoMudarWidgets ?? nada} /><MiniPlayer ligado={banco.musica} aoAbrirApp={aoAbrirApp} opc={banco.musicaOpc} />
              <PortaisPc pastas={props.pastasPc} aoAbrir={props.aoAbrirPastaPc} />
              {!!props.pastasPc?.length && (() => { const rec = appsRecentes().map((x) => porPacote.get(x)).filter((a): a is AppInfo => !!a && !banco.ocultos.includes(a.pacote)).slice(0, 8); return rec.length ? (
                    <section className="recentes" aria-label="Programas recentes"><h2 className="cat-secao">Recentes</h2>
                    <div className="recentes-prateleira">
                      {rec.map((a) => <button key={a.pacote} type="button" className="recente-chip" onClick={() => aoAbrirApp(a.pacote)}><Glifo app={a} /><span>{a.nome}</span></button>)}
                    </div></section>
                  ) : null; })()}
              <h2 className="cat-secao">Favoritos</h2></>
            )}
            <div className="cat-grade cat-abre" key={`grade-${aba}`} {...eventosVazio}>
          {lista.map((a) => <IconeApp key={a.pacote} app={a} rotulo={t.rotulos} className="app-cel" aoAbrir={() => aoAbrirApp(a.pacote)} aoLonga={() => (ativa ? (aoMenuCategoria ?? nada) : (aoMenuFavorito ?? nada))(a.pacote)} />)}
          {pode && !ehDinamica(ativa ?? undefined) && <button type="button" className="app-cel" onClick={() => (ativa ? (aoAdicionarNaCategoria ?? nada)(ativa.id) : (aoAdicionarFavorito ?? nada)())} aria-label={ativa ? `Adicionar apps a ${ativa.nome}` : "Adicionar favoritos"}>
            <span className="glifo glifo-adiciona" aria-hidden><Icone nome="mais" tam={26} /></span>{t.rotulos && <span className="app-rotulo">Adicionar</span>}
          </button>}
        </div>
            {!ativa && !lista.length && !pode && <p className="cat-vazio">Nenhum favorito ainda.</p>}
          </div>
        </div>
      </div>
      <div className="lado" ref={ladoRef}>
      <FaixaAtalhos banco={banco} widgets={banco.widgets} vertical={banco.trilho === "lateral"} />
      <nav ref={navTrilhoRef} className={`trilho${onda && movimento === "onda" ? " trilho-onda" : ""}${onda ? " trilho-correndo" : ""}`} data-movimento={movimento} data-posicao={banco.trilho}
        style={movimento === "salto" && indicador ? ({ "--entalhe-x": `${indicador.ex}px`, "--entalhe-y": `${indicador.ey}px` } as React.CSSProperties) : undefined}
        aria-label="Categorias" {...eventosTrilho}>
        {itensTrilho.map((i) => (
          <button key={i.id} type="button" data-trilho-id={i.id} className={`trilho-item${i.id === "@nova" ? " trilho-tracejado" : ""}${onda?.foco === i.id ? " foco" : ""}`}
            style={{ ...(i.cor ? ({ "--cor-cat": i.cor } as React.CSSProperties) : {}), ...estiloOnda(i.id) }} data-cor={!!i.cor}
            title={i.nome} aria-current={!i.acao && aba === i.id ? "page" : undefined} aria-label={i.id === "@estudio" ? "Abrir o Estúdio" : i.id === "inicio" ? "Favoritos e widgets" : i.acao ? i.nome : `${i.nome}, ${cont[i.id] ?? 0} apps`}
            onClick={() => (i.acao ? executarAcaoTrilho(i.id) : setAba(i.id))}><span className="trilho-icone" data-oculto={movimento !== "onda" && !!indicador && focoTrilho === i.id || undefined}><Icone nome={i.icone} tam={22} /></span></button>
        ))}
      </nav>
      {movimento !== "onda" && indicador && itemFoco && (
        <span className={`trilho-indicador ${movimento}${onda ? " correndo" : ""}`} data-posicao={banco.trilho} aria-hidden
          style={{ transform: `translate(${indicador.x}px, ${indicador.y}px) translate(-50%, -50%)`, ...(itemFoco.cor ? ({ "--cor-cat": itemFoco.cor } as React.CSSProperties) : {}) }}>
          <Icone nome={itemFoco.icone} tam={movimento === "salto" ? 26 : 23} />
        </span>
      )}
        {onda && <span className="trilho-nome" aria-hidden style={lateral ? { top: onda.pos } : { left: onda.pos }}>{itensTrilho.find((i) => i.id === onda.foco)?.nome}</span>}
        {lateral && (
          <button type="button" className="trilho-busca-fixa" aria-label="Pesquisar apps" onClick={() => aoGaveta(true)}>
            <Icone nome="pesquisa" tam={22} />
          </button>
        )}
      </div>
      {!props.semDicas && <DicaGestos ordem={["categorias", "orbe", "cima", "dois-dedos", "segurar"]} trilhoInferior={banco.trilho === "inferior"} />}
    </div>
  );
}

/** Minimalista: hora e data grandes, widgets e os favoritos como texto. */
function CorpoMinimalista(props: Props) {
  const { banco, porPacote, aoAbrirApp, aoMenuFavorito, aoGaveta, aoMenuVazio } = props;
  const visual = banco.visual;
  const agora = useRelogio(visual.relogioSeg ? 1000 : 20_000);
  const vazio = usePressaoLonga(aoMenuVazio, banco.orbe.ligado ? banco.orbe.espera : 480);
  const [editandoRelogio, setEditandoRelogio] = useState(false);
  const segurarRelogio = usePressaoLonga(() => { if (props.aoMudarVisual && !banco.bloqueado) setEditandoRelogio(true); });
  const favoritos = banco.favoritos.map((p) => porPacote.get(p)).filter((a): a is AppInfo => !!a && !banco.ocultos.includes(a.pacote));
  const horaMini = agora.toLocaleTimeString(localeIdioma(), { hour: "2-digit", minute: "2-digit", ...(visual.relogioSeg ? { second: "2-digit" as const } : {}), hourCycle: visual.relogio24 ? "h23" : "h12" });
  return (
    <div className="mini-corpo" onPointerDown={(e) => { if (e.target === e.currentTarget) vazio.onPointerDown(e); }} onPointerMove={vazio.onPointerMove} onPointerUp={vazio.onPointerUp} onPointerLeave={vazio.onPointerLeave} onPointerCancel={vazio.onPointerCancel}>
      <div className="mini-hora num" data-editando={editandoRelogio} style={varsDoRelogio(visual)} role="button" tabIndex={0} aria-label="Relógio. Segure para editar o relógio"
        onPointerDown={segurarRelogio.onPointerDown} onPointerMove={segurarRelogio.onPointerMove} onPointerUp={segurarRelogio.onPointerUp} onPointerLeave={segurarRelogio.onPointerLeave} onPointerCancel={segurarRelogio.onPointerCancel} onContextMenu={segurarRelogio.onContextMenu}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (props.aoMudarVisual && !banco.bloqueado) setEditandoRelogio(true); } }}>{horaMini}</div>
      {visual.relogioData && <div className="mini-data">{agora.toLocaleDateString(localeIdioma(), { weekday: "long", day: "numeric", month: "long" })}</div>}
      {editandoRelogio && props.aoMudarVisual && <EditorRelogio visual={visual} aoMudar={props.aoMudarVisual} aoFechar={() => setEditandoRelogio(false)} />}
      <AreaWidgets widgets={banco.widgets} bloqueado={banco.bloqueado} aoMudar={props.aoMudarWidgets ?? (() => undefined)} />
      <MiniPlayer ligado={banco.musica} aoAbrirApp={aoAbrirApp} opc={banco.musicaOpc} />
      <ul className="mini-lista">
        {favoritos.map((a) => <li key={a.pacote}><LinhaTexto app={a} aoAbrir={() => aoAbrirApp(a.pacote)} aoLonga={() => (aoMenuFavorito ?? (() => undefined))(a.pacote)} /></li>)}
        <li><button type="button" className="mini-item mini-todos" onClick={() => aoGaveta(false)}>Todos os apps</button></li>
        <li><button type="button" className="mini-item mini-todos" onClick={() => aoGaveta(true)}>Pesquisar</button></li>
      </ul>
      <PortaisPc pastas={props.pastasPc} aoAbrir={props.aoAbrirPastaPc} />
    </div>
  );
}
function LinhaTexto({ app, aoAbrir, aoLonga }: { app: AppInfo; aoAbrir: () => void; aoLonga: () => void }) {
  const l = usePressaoLonga(aoLonga);
  return <button type="button" className="mini-item" onClick={() => { if (!l.foiLongo()) aoAbrir(); }} onPointerDown={l.onPointerDown} onPointerMove={l.onPointerMove} onPointerUp={l.onPointerUp} onPointerLeave={l.onPointerLeave} onPointerCancel={l.onPointerCancel} onContextMenu={(e) => { e.preventDefault(); aoLonga(); }}>{app.nome}</button>;
}

/** Blocos: cada categoria vira um bloco colorido; tocar abre a categoria. */
function CorpoBlocos(props: Props) {
  const { banco, porPacote } = props;
  const [aberta, setAberta] = useState<string | null>(null);
  const todos = [...porPacote.values()];
  const usos = usosDosApps();
  const cont = contagens(banco, todos, usos);
  if (aberta) return <div className="blocos-aberta"><button type="button" className="blocos-voltar" aria-label="Voltar aos blocos" onClick={() => setAberta(null)}><Icone nome="seta" tam={18} className="rotate-180" />Blocos</button><CorpoCategorias {...props} abaInicial={aberta} /></div>;
  const favs = banco.favoritos.map((p) => porPacote.get(p)).filter((a): a is AppInfo => !!a && !banco.ocultos.includes(a.pacote));
  const cats = banco.categorias.filter((c) => (cont[c.id] ?? 0) > 0);
  const bloco = (id: string, nome: string, apps: AppInfo[], cor?: string) => (
    <button key={id} type="button" className="bloco" style={{ "--cor-bloco": cor ?? "var(--color-neon)" } as React.CSSProperties} aria-label={`${nome}, ${apps.length} apps`} onClick={() => setAberta(id)}>
      <span className="bloco-icones" aria-hidden>{apps.slice(0, 4).map((a) => <Glifo key={a.pacote} app={a} />)}</span>
      <span className="bloco-nome">{nome}</span><span className="bloco-qtd">{apps.length} {apps.length === 1 ? "app" : "apps"}</span>
    </button>
  );
  return (
    <div className="blocos-corpo">
      <AreaWidgets widgets={banco.widgets} bloqueado={banco.bloqueado} aoMudar={props.aoMudarWidgets ?? (() => undefined)} />
      <div className="blocos-grade">
        {bloco("inicio", "Favoritos", favs)}
        {cats.map((c) => bloco(c.id, c.nome, appsDaCategoria(banco, todos, c.id, usos), c.cor))}
      </div>
      <PortaisPc pastas={props.pastasPc} aoAbrir={props.aoAbrirPastaPc} />
    </div>
  );
}

/** Temperatura (quente/fria) e vinheta do papel de parede: uma camada de cor e outra de bordas escuras. */
export function tomDoPapel(t: { temperatura: number; vinheta: number; luz?: "nenhuma" | "sol" | "dia" | "noite" }, agora = new Date()): React.CSSProperties {
  const luz = luzDoPapel(t.luz ?? "nenhuma", agora.getHours() + agora.getMinutes() / 60);
  const camadaLuz = `linear-gradient(rgba(${luz.cor}, ${luz.alfa}), rgba(${luz.cor}, ${luz.alfa}))`;
  const k = Math.abs(t.temperatura) / 100; // até 0,5
  const cor = t.temperatura >= 0 ? `rgba(255, 150, 40, ${k})` : `rgba(70, 140, 255, ${k})`;
  const v = t.vinheta / 100;
  return { background: `radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,${v}) 100%), linear-gradient(${cor}, ${cor}), ${camadaLuz}` };
}
export function Inicio(props: Props) {
  const { banco, porPacote, aoAbrirApp, aoMenuApp, aoAbrirPasta, aoGaveta, aoGesto, aoEstudio, aoMenuVazio, papel } = props;
  const toqueDuplo = useRef<{ t: number; x: number; y: number } | null>(null);
  const pager = useRef<HTMLDivElement>(null);
  const [pg, setPg] = useState(0);
  const toque = useRef<{ x: number; y: number } | null>(null);
  const vazio = usePressaoLonga(aoMenuVazio, banco.orbe.ligado ? banco.orbe.espera : 480);
  const soNoVazio = (e: { target: unknown; currentTarget: unknown }) => e.target === e.currentTarget;
  const { colunas, linhas, paginas, dock, pastas } = banco.layout;
  const t = banco.tema;
  const v = banco.visual;
  const cena = v.cena ? imagemDaCena(v.cena, Math.min(720, Math.round(window.innerWidth * 2)), Math.min(1600, Math.round(window.innerHeight * 2))) : "";

  const irPara = (i: number) => { const el = pager.current; if (el) el.scrollTo({ left: i * el.clientWidth, behavior: comportamentoRolagem() }); };
  const [luminanciaPapel, setLuminanciaPapel] = useState<number | null>(null);
  useEffect(() => {
    let vivo = true;
    if (!papel || t.fundo !== "foto" || v.cena) { setLuminanciaPapel(null); return; }
    void medirLuminanciaPapel(papel).then((l) => { if (vivo) setLuminanciaPapel(l); });
    return () => { vivo = false; };
  }, [papel, t.fundo, v.cena]);
  const escurecimento = escurecimentoDoPapel(luminanciaPapel, t.escuro, banco.acessibilidade.escurecerPapelClaro, banco.acessibilidade.contraste === "alto");

  return (
    <div className="inicio" data-ilha={v.ilha} style={v.cena ? ({ "--color-neon": COR_DA_CENA[v.cena] } as React.CSSProperties) : undefined} onTouchStart={(e) => { const c = e.touches[0]!; const r = (e.target as Element).closest?.(".cat-rolagem, .cat-corpo"); toque.current = document.documentElement.dataset.editandoWidget || (e.target as Element).closest?.(".widgets-area, .relogio-editor-fundo, .widget-mover-caixa, .widget-acoes") || (r && r.scrollHeight > r.clientHeight + 4) ? null : { x: c.clientX, y: c.clientY }; }}
      onTouchEnd={(e) => { const i = toque.current; toque.current = null; if (!i || document.documentElement.dataset.editandoWidget) return; const c = e.changedTouches[0]!; const dx = c.clientX - i.x, dy = c.clientY - i.y; if (dy < -70 && Math.abs(dx) < 60 && banco.gesto !== "nada") { marcarDicaVista("cima"); aoGaveta(banco.gesto === "pesquisa"); }
        else if (dy > 90 && Math.abs(dx) < 60) aoGesto?.(banco.gestos.baixo);
        else if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && !(e.target as Element).closest?.("button,a,input,textarea,.widget,[role=button],.cat-corpo")) {
          const agora = Date.now(); const u = toqueDuplo.current;
          if (u && agora - u.t < 320 && Math.abs(u.x - c.clientX) < 40 && Math.abs(u.y - c.clientY) < 40) { toqueDuplo.current = null; aoGesto?.(banco.gestos.duplo); } else toqueDuplo.current = { t: agora, x: c.clientX, y: c.clientY };
        } }}>
      {cena && <div className="cena" aria-hidden style={{ backgroundImage: `url("${cena}")` }} />}
      {!v.cena && t.fundo === "foto" && papel && <><div className="papel" aria-hidden style={{ backgroundImage: `url(${papel})`, filter: `blur(${t.desfoque}px) saturate(${t.saturacao}%)` }} /><div className="papel-escuro" aria-hidden data-papel-claro={luminanciaPapel !== null && luminanciaPapel > 0.35} style={{ opacity: escurecimento }} /><div className="papel-tom" aria-hidden style={tomDoPapel(t)} /></>}
      {v.ilha && <Ilha visual={v} musicaLigada={banco.musica} aoAbrirApp={aoAbrirApp} aoMudarVisual={banco.bloqueado ? undefined : props.aoMudarVisual} />}
      {banco.modo !== "categorias" && <header className="inicio-topo" data-ilha={v.ilha}>
        {banco.relogio && banco.modo !== "minimalista" ? <HoraGrande visual={v} aoMudarVisual={banco.bloqueado ? undefined : props.aoMudarVisual} /> : <div />}
        <button type="button" onClick={aoEstudio} aria-label="Abrir o Estúdio" className="botao-vidro inicio-estudio"><Icone nome="estudio" /></button>
      </header>}
      {banco.modo === "grade" && <FaixaAtalhos banco={banco} widgets={banco.widgets} />}

      {banco.modo === "categorias" ? <CorpoCategorias {...props} /> : banco.modo === "blocos" ? <CorpoBlocos {...props} /> : banco.modo === "minimalista" ? <CorpoMinimalista {...props} /> : (
        <>
      <div className="widgets-grade"><AreaWidgets widgets={banco.widgets} bloqueado={banco.bloqueado} aoMudar={props.aoMudarWidgets ?? (() => undefined)} /><MiniPlayer ligado={banco.musica} aoAbrirApp={aoAbrirApp} opc={banco.musicaOpc} /></div>

      <div className="pager" ref={pager} onScroll={(e) => { const el = e.currentTarget; setPg(Math.round(el.scrollLeft / Math.max(1, el.clientWidth))); }}>
        {paginas.map((itens, i) => (
          <section key={i} className="pagina" aria-label={`Página ${i + 1} de ${paginas.length}`} style={{ "--cols": colunas, "--rows": linhas } as React.CSSProperties}
            onPointerDown={(e) => { if (soNoVazio(e)) vazio.onPointerDown(e); }} onPointerMove={vazio.onPointerMove} onPointerUp={vazio.onPointerUp} onPointerLeave={vazio.onPointerLeave} onPointerCancel={vazio.onPointerCancel}
            onContextMenu={(e) => { if (soNoVazio(e)) vazio.onContextMenu(e); else e.preventDefault(); }}>
            {itens.map((it) => {
              if (it.tipo === "pasta") {
                const p = pastas.find((x) => x.id === it.id);
                if (!p) return null;
                return <div className="cel" key={`p-${p.id}`}><PastaCel pasta={p} rotulo={t.rotulos} apps={p.apps.map((a) => porPacote.get(a)).filter((a): a is AppInfo => !!a)} aoAbrir={() => aoAbrirPasta(p.id)} /></div>;
              }
              const a = porPacote.get(it.pacote);
              if (!a) return null;
              return <div className="cel" key={it.pacote}><IconeApp app={a} rotulo={t.rotulos} aoAbrir={() => aoAbrirApp(a.pacote)} aoLonga={() => aoMenuApp(a.pacote, "tela")} /></div>;
            })}
          </section>
        ))}
      </div>

      {paginas.length > 1 && (
        <div className="pontos" role="tablist" aria-label="Páginas">
          {paginas.map((_, i) => <button key={i} type="button" role="tab" aria-selected={i === pg} aria-label={`Ir para a página ${i + 1}`} onClick={() => irPara(i)} className="ponto"><span className={i === pg ? "ativo" : ""} /></button>)}
        </div>
      )}

      <button type="button" className="busca-pilula" onClick={() => aoGaveta(true)}><Icone nome="pesquisa" tam={20} /><span>Pesquisar apps</span></button>

      <nav className="dock" aria-label="Dock">
        {dock.map((p) => { const a = porPacote.get(p); return a ? <IconeApp key={p} app={a} rotulo={false} className="dock-cel" aoAbrir={() => aoAbrirApp(p)} aoLonga={() => aoMenuApp(p, "dock")} /> : null; })}
        <button type="button" className="dock-cel" onClick={() => aoGaveta(false)} aria-label="Todos os apps"><span className="glifo glifo-gaveta" aria-hidden><Icone nome="gaveta" tam={26} /></span></button>
      </nav>
        </>
      )}
      {!props.semDicas && banco.modo !== "categorias" && <DicaGestos ordem={["orbe", "cima", "dois-dedos", "segurar"]} />}
    </div>
  );
}
