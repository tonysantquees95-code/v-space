import { escurecimentoDoPapel, luzDoPapel, medirLuminanciaPapel } from "../papel";
import { useEffect, useRef, useState } from "react";
import { DICAS, lerDicasVistas, marcarDicaVista, marcarTodasDicasVistas, proximaDica, type DicaId } from "../dicas";
import { assinarRelogio } from "../selos";
import { CATEGORIAS_PADRAO, type AcaoGesto, type AppInfo, type Banco } from "../dados.ts";
import { appsDaCategoria, contagens } from "../categorias.ts";
import { usosDosApps } from "../busca.ts";
import { ehDinamica } from "../dados.ts";
import { Icone } from "../icones";
import { comportamentoRolagem, usePressaoLonga } from "../ui";
import { Glifo, IconeApp, PastaCel } from "./IconeApp";
import { AreaWidgets } from "./Widgets";
import { HoraGrande } from "./Relogio";
import { Ilha } from "./Ilha";
import { COR_DA_CENA, imagemDaCena } from "../paisagens.js";
import { FaixaAtalhos, MiniPlayer } from "./Sistema";

function useRelogio(): Date {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => assinarRelogio(20_000, () => setAgora(new Date())), []);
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
const hora = (d: Date) => d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
const data = (d: Date) => d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });

interface Props {
  banco: Banco; porPacote: Map<string, AppInfo>;
  aoAbrirApp: (pacote: string) => void; aoMenuApp: (pacote: string, origem: "tela" | "dock") => void; aoAbrirPasta: (id: string) => void;
  aoGaveta: (busca: boolean) => void; aoGesto?: (a: AcaoGesto) => void; aoEstudio: () => void; aoMenuVazio: (p: { x: number; y: number }) => void; papel: string | null;
  aoMudarWidgets?: (ws: Banco["widgets"]) => void; aoMenuFavorito?: (pacote: string) => void; aoMenuCategoria?: (pacote: string) => void; aoAdicionarFavorito?: () => void; aoAdicionarNaCategoria?: (id: string) => void; aoOrganizar?: () => void; aoNovaCategoria?: () => void; abaInicial?: string; semDicas?: boolean;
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
  const rotuloCurto = (nome: string) => nome.split(/\s+/)[0] ?? nome;
  return (
    <div className="cat-area" data-trilho={banco.trilho}
      onTouchStart={(e) => { const c = e.touches[0]!; arrasto.current = (e.target as Element).closest?.(".widgets-area, .widget-acoes, .lado") ? null : { x: c.clientX, y: c.clientY }; }}
      onTouchEnd={(e) => { const s = arrasto.current; arrasto.current = null; if (!s) return; const c = e.changedTouches[0]!; const dx = c.clientX - s.x, dy = c.clientY - s.y; if (Math.abs(dx) > 70 && Math.abs(dy) < 55) trocar(dx < 0 ? 1 : -1); }}>
      <div className="cat-corpo" {...eventosVazio}>
        {banco.relogio && <HoraGrande visual={banco.visual} />}
        <div className="cat-rolagem" {...eventosVazio}>
          <div className="cat-baixo" {...eventosVazio}>
            {ativa ? (
              <header className="cat-cabeca"><h2 className="cat-titulo" style={ativa.cor ? { color: ativa.cor } : undefined}>{ativa.nome}</h2><p className="cat-sub">{lista.length} {lista.length === 1 ? "app" : "apps"}{ativa.conteudo === "mais-usados" && !lista.length ? " · abra apps pelo V-Space e eles aparecem aqui" : ""}</p></header>
            ) : (
              <><AreaWidgets widgets={banco.widgets} bloqueado={banco.bloqueado} aoMudar={props.aoMudarWidgets ?? nada} /><MiniPlayer ligado={banco.musica} aoAbrirApp={aoAbrirApp} opc={banco.musicaOpc} /><h2 className="cat-secao">Favoritos</h2></>
            )}
            <div className="cat-grade" {...eventosVazio}>
          {lista.map((a) => <IconeApp key={a.pacote} app={a} rotulo={t.rotulos} className="app-cel" aoAbrir={() => aoAbrirApp(a.pacote)} aoLonga={() => (ativa ? (aoMenuCategoria ?? nada) : (aoMenuFavorito ?? nada))(a.pacote)} />)}
          {pode && !ehDinamica(ativa ?? undefined) && <button type="button" className="app-cel" onClick={() => (ativa ? (aoAdicionarNaCategoria ?? nada)(ativa.id) : (aoAdicionarFavorito ?? nada)())} aria-label={ativa ? `Adicionar apps a ${ativa.nome}` : "Adicionar favoritos"}>
            <span className="glifo glifo-adiciona" aria-hidden><Icone nome="mais" tam={26} /></span>{t.rotulos && <span className="app-rotulo">Adiciona</span>}
          </button>}
        </div>
            {!ativa && !lista.length && !pode && <p className="cat-vazio">Nenhum favorito ainda.</p>}
          </div>
        </div>
      </div>
      <div className="lado">
      <FaixaAtalhos banco={banco} widgets={banco.widgets} vertical={banco.trilho === "lateral"} />
      <nav className="trilho" aria-label="Categorias" data-rotulos={banco.trilhoRotulos}>
        <button type="button" className="trilho-item" aria-pressed={aba === "inicio"} aria-label="Favoritos e widgets" onClick={() => setAba("inicio")}><Icone nome="estrela" tam={22} /><span className="trilho-rotulo" aria-hidden>Favoritos</span></button>
        {visiveis.map((c) => <button key={c.id} type="button" className="trilho-item" style={c.cor ? ({ "--cor-cat": c.cor } as React.CSSProperties) : undefined} data-cor={!!c.cor} aria-pressed={aba === c.id} aria-label={`${c.nome}, ${cont[c.id] ?? 0} apps`} onClick={() => setAba(c.id)}><Icone nome={c.icone} tam={22} /><span className="trilho-rotulo" aria-hidden>{rotuloCurto(c.nome)}</span></button>)}
        {pode && <button type="button" className="trilho-item trilho-tracejado" aria-label="Nova categoria" onClick={aoNovaCategoria ?? nada}><Icone nome="mais" tam={20} /><span className="trilho-rotulo" aria-hidden>Nova</span></button>}
        <button type="button" className="trilho-item" aria-label="Organizar com IA" onClick={aoOrganizar ?? nada}><Icone nome="brilho" tam={22} /><span className="trilho-rotulo" aria-hidden>IA</span></button>
        <button type="button" className="trilho-item" aria-label="Pesquisar apps" onClick={() => aoGaveta(true)}><Icone nome="pesquisa" tam={22} /><span className="trilho-rotulo" aria-hidden>Buscar</span></button>
        <button type="button" className="trilho-item" aria-label="Abrir o Estúdio" onClick={props.aoEstudio}><Icone nome="engrenagem" tam={22} /><span className="trilho-rotulo" aria-hidden>Estúdio</span></button>
      </nav>
      </div>
      {!props.semDicas && <DicaGestos ordem={["categorias", "orbe", "cima", "dois-dedos", "segurar"]} trilhoInferior={banco.trilho === "inferior"} />}
    </div>
  );
}

/** Minimalista: hora e data grandes, widgets e os favoritos como texto. */
function CorpoMinimalista(props: Props) {
  const { banco, porPacote, aoAbrirApp, aoMenuFavorito, aoGaveta, aoMenuVazio } = props;
  const agora = useRelogio();
  const vazio = usePressaoLonga(aoMenuVazio, banco.orbe.ligado ? banco.orbe.espera : 480);
  const favoritos = banco.favoritos.map((p) => porPacote.get(p)).filter((a): a is AppInfo => !!a && !banco.ocultos.includes(a.pacote));
  return (
    <div className="mini-corpo" onPointerDown={(e) => { if (e.target === e.currentTarget) vazio.onPointerDown(e); }} onPointerMove={vazio.onPointerMove} onPointerUp={vazio.onPointerUp} onPointerLeave={vazio.onPointerLeave} onPointerCancel={vazio.onPointerCancel}>
      <div className="mini-hora num">{agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</div>
      <div className="mini-data">{agora.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</div>
      <AreaWidgets widgets={banco.widgets} bloqueado={banco.bloqueado} aoMudar={props.aoMudarWidgets ?? (() => undefined)} />
      <MiniPlayer ligado={banco.musica} aoAbrirApp={aoAbrirApp} opc={banco.musicaOpc} />
      <ul className="mini-lista">
        {favoritos.map((a) => <li key={a.pacote}><LinhaTexto app={a} aoAbrir={() => aoAbrirApp(a.pacote)} aoLonga={() => (aoMenuFavorito ?? (() => undefined))(a.pacote)} /></li>)}
        <li><button type="button" className="mini-item mini-todos" onClick={() => aoGaveta(false)}>Todos os apps</button></li>
        <li><button type="button" className="mini-item mini-todos" onClick={() => aoGaveta(true)}>Pesquisar</button></li>
      </ul>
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
  const agora = useRelogio();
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
    <div className="inicio" data-ilha={v.ilha} style={v.cena ? ({ "--color-neon": COR_DA_CENA[v.cena] } as React.CSSProperties) : undefined} onTouchStart={(e) => { const c = e.touches[0]!; const r = (e.target as Element).closest?.(".cat-rolagem, .cat-corpo"); toque.current = r && r.scrollHeight > r.clientHeight + 4 ? null : { x: c.clientX, y: c.clientY }; }}
      onTouchEnd={(e) => { const i = toque.current; toque.current = null; if (!i) return; const c = e.changedTouches[0]!; const dx = c.clientX - i.x, dy = c.clientY - i.y; if (dy < -70 && Math.abs(dx) < 60 && banco.gesto !== "nada") { marcarDicaVista("cima"); aoGaveta(banco.gesto === "pesquisa"); }
        else if (dy > 90 && Math.abs(dx) < 60) aoGesto?.(banco.gestos.baixo);
        else if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && !(e.target as Element).closest?.("button,a,input,textarea,.widget,[role=button],.cat-corpo")) {
          const agora = Date.now(); const u = toqueDuplo.current;
          if (u && agora - u.t < 320 && Math.abs(u.x - c.clientX) < 40 && Math.abs(u.y - c.clientY) < 40) { toqueDuplo.current = null; aoGesto?.(banco.gestos.duplo); } else toqueDuplo.current = { t: agora, x: c.clientX, y: c.clientY };
        } }}>
      {cena && <div className="cena" aria-hidden style={{ backgroundImage: `url("${cena}")` }} />}
      {!v.cena && t.fundo === "foto" && papel && <><div className="papel" aria-hidden style={{ backgroundImage: `url(${papel})`, filter: `blur(${t.desfoque}px) saturate(${t.saturacao}%)` }} /><div className="papel-escuro" aria-hidden data-papel-claro={luminanciaPapel !== null && luminanciaPapel > 0.35} style={{ opacity: escurecimento }} /><div className="papel-tom" aria-hidden style={tomDoPapel(t)} /></>}
      {v.ilha && <Ilha visual={v} musicaLigada={banco.musica} aoAbrirApp={aoAbrirApp} />}
      {banco.modo !== "categorias" && <header className="inicio-topo" data-ilha={v.ilha}>
        {banco.relogio && banco.modo !== "minimalista" ? <HoraGrande visual={v} /> : <div />}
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
