import { useEffect, useMemo, useRef, useState } from "react";
import type { AppInfo } from "../dados.ts";
import { AJUSTES_SISTEMA, appsRecentes, buscarAjustes, buscarApps, buscarItensSistema, buscasRecentes, guardarBusca, limparBuscas, linksWeb, type Ajuste, type ItemSistema, type LinkWeb } from "../busca.ts";
import { calcular, formatarNumero } from "../ganhos.ts";
import { Icone, type NomeIcone } from "../icones";
import { Glifo } from "./IconeApp";
import { motor, type Contato } from "../motor";
import { usePressaoLonga } from "../ui";

type Aba = "tudo" | "apps" | "config" | "web";

function Linha({ icone, titulo, sub, aoClicar, glifo, aoLonga }: { icone?: NomeIcone; titulo: string; sub: string; aoClicar: () => void; glifo?: AppInfo; aoLonga?: () => void }) {
  // segurar um aplicativo abre as opções dele (favoritos, pasta/categoria etc.), igual ao resto do V-Space
  const l = usePressaoLonga(() => aoLonga?.());
  const gestos = aoLonga ? { onPointerDown: l.onPointerDown, onPointerMove: l.onPointerMove, onPointerUp: l.onPointerUp, onPointerLeave: l.onPointerLeave, onPointerCancel: l.onPointerCancel, onContextMenu: l.onContextMenu } : {};
  return (
    <button type="button" onClick={() => { if (!l.foiLongo()) aoClicar(); }} {...gestos} className="flex min-h-14 w-full select-none items-center gap-3 rounded-2xl px-2 text-left hover:bg-white/5">
      <span className="menu-glifo">{glifo ? <Glifo app={glifo} /> : <span className="grid size-10 place-items-center rounded-full bg-white/10"><Icone nome={icone ?? "pesquisa"} tam={20} /></span>}</span>
      <span className="min-w-0 flex-1"><span className="block truncate">{titulo}</span><span className="block truncate text-xs text-suave">{sub}</span></span>
    </button>
  );
}

function Recente({ app, aoAbrir, aoLonga }: { app: AppInfo; aoAbrir: () => void; aoLonga?: () => void }) {
  const l = usePressaoLonga(() => aoLonga?.());
  const gestos = aoLonga ? { onPointerDown: l.onPointerDown, onPointerMove: l.onPointerMove, onPointerUp: l.onPointerUp, onPointerLeave: l.onPointerLeave, onPointerCancel: l.onPointerCancel, onContextMenu: l.onContextMenu } : {};
  return <button type="button" aria-label={app.nome} onClick={() => { if (!l.foiLongo()) aoAbrir(); }} {...gestos} className="flex w-[72px] flex-none select-none flex-col items-center gap-1 rounded-2xl py-1"><span className="menu-glifo"><Glifo app={app} /></span><span className="max-w-full truncate text-xs">{app.nome}</span></button>;
}

/** Busca universal: apps, configurações do V-Space e web. O campo fica no alto (o teclado não cobre) e o melhor resultado logo abaixo. */
export function Busca({ apps, aoFechar, aoAbrirApp, aoAjuste, aoWeb, aoMenu, pastas = [], aoPasta, aoAjusteSistema }: { apps: AppInfo[]; aoFechar: () => void; aoAbrirApp: (pacote: string) => void; aoAjuste: (destino: string) => void; aoWeb: (url: string) => void; aoMenu?: (pacote: string) => void; pastas?: ItemSistema[]; aoPasta?: (id: string) => void; aoAjusteSistema?: (id: string) => void }) {
  const [q, setQ] = useState("");
  const [aba, setAba] = useState<Aba>("tudo");
  const [buscas, setBuscas] = useState<string[]>(() => buscasRecentes());
  const campo = useRef<HTMLInputElement>(null);
  const [contatosOk, setContatosOk] = useState<boolean | null>(null);
  const [contatos, setContatos] = useState<Contato[]>([]);
  useEffect(() => { void motor.contatosPermitidos().then(setContatosOk); }, []);
  useEffect(() => { campo.current?.focus(); }, []);
  useEffect(() => { const t = (e: KeyboardEvent) => { if (e.key === "Escape") aoFechar(); }; window.addEventListener("keydown", t); return () => window.removeEventListener("keydown", t); }, [aoFechar]);

  useEffect(() => {
    if (!contatosOk || q.trim().length < 2) { setContatos([]); return; }
    let vivo = true;
    const t = window.setTimeout(() => { void motor.buscarContatos(q.trim()).then((r) => { if (vivo) setContatos(r); }); }, 200);
    return () => { vivo = false; window.clearTimeout(t); };
  }, [q, contatosOk]);

  const recentes = useMemo(() => appsRecentes(), []);
  const porPacote = useMemo(() => new Map(apps.map((a) => [a.pacote, a])), [apps]);
  const termo = q.trim();
  const achadosApps = useMemo(() => buscarApps(apps, termo, recentes), [apps, termo, recentes]);
  const achadosAjustes = useMemo(() => buscarAjustes(termo, motor.nome === "android"), [termo]);
  const web = useMemo(() => linksWeb(termo, motor.nome === "android"), [termo]);
  const conta = useMemo(() => calcular(termo), [termo]);
  const achadasPastas = useMemo(() => buscarItensSistema(pastas, termo), [pastas, termo]);
  const achadosSistema = useMemo(() => (aoAjusteSistema ? buscarItensSistema(AJUSTES_SISTEMA, termo) : []), [termo, aoAjusteSistema]);
  const [copiado, setCopiado] = useState(false);
  useEffect(() => { setCopiado(false); }, [termo]);
  const copiarConta = () => { if (conta === null) return; const txt = formatarNumero(conta); void (navigator.clipboard?.writeText(txt) ?? Promise.reject(new Error("sem clipboard"))).then(() => setCopiado(true)).catch(() => setCopiado(false)); };

  const abrirApp = (a: AppInfo) => { guardarBusca(termo); aoAbrirApp(a.pacote); };
  const abrirAjuste = (a: Ajuste) => { guardarBusca(termo); aoAjuste(a.destino); };
  const abrirWeb = (l: LinkWeb) => { guardarBusca(termo); aoWeb(l.url); };
  const exato = (nome: string) => nome.toLowerCase() === termo.toLowerCase();
  const pastaExata = achadasPastas.find((p) => exato(p.nome));
  const sistemaExato = achadosSistema.find((i) => exato(i.nome) || i.chaves.split(" ").includes(termo.toLowerCase()));
  const appExato = achadosApps.find((a) => exato(a.nome));
  const melhor = conta !== null ? { tipo: "conta" as const }
    : pastaExata && aoPasta ? { tipo: "pasta" as const, pasta: pastaExata }
    : sistemaExato && !appExato ? { tipo: "sistema" as const, item: sistemaExato }
    : achadosApps[0] ? { tipo: "app" as const, app: achadosApps[0] }
    : achadasPastas[0] && aoPasta ? { tipo: "pasta" as const, pasta: achadasPastas[0] }
    : achadosSistema[0] ? { tipo: "sistema" as const, item: achadosSistema[0] }
    : achadosAjustes[0] ? { tipo: "ajuste" as const, ajuste: achadosAjustes[0] }
    : web[0] ? { tipo: "web" as const, link: web[0] } : null;
  const abrirMelhor = () => {
    if (aba === "apps") { if (achadosApps[0]) abrirApp(achadosApps[0]); return; }
    if (aba === "config") { if (achadosAjustes[0]) abrirAjuste(achadosAjustes[0]); return; }
    if (aba === "web") { if (web[0]) abrirWeb(web[0]); return; }
    if (!melhor) return; if (melhor.tipo === "conta") copiarConta(); else if (melhor.tipo === "app") abrirApp(melhor.app); else if (melhor.tipo === "pasta") { guardarBusca(termo); aoPasta?.(melhor.pasta.id); } else if (melhor.tipo === "sistema") { guardarBusca(termo); aoAjusteSistema?.(melhor.item.id); } else if (melhor.tipo === "ajuste") abrirAjuste(melhor.ajuste); else abrirWeb(melhor.link); };

  const rotuloAba = (a: Aba, n?: number) => ({ tudo: "Tudo", apps: "Aplicativos", config: "Configurações", web: "Web" }[a] + (n !== undefined && a !== "tudo" && a !== "web" ? ` ${n}` : ""));
  const secao = (t: string, filhos: React.ReactNode) => <section className="mb-3"><h3 className="px-2 pb-1 text-sm text-suave">{t}</h3>{filhos}</section>;
  const verApps = (aba === "tudo" ? achadosApps.slice(0, 6) : achadosApps).filter((a) => !(aba === "tudo" && melhor?.tipo === "app" && a.pacote === melhor.app.pacote));
  const verAjustes = aba === "tudo" ? achadosAjustes.slice(0, 3) : achadosAjustes;
  const verWeb = aba === "tudo" ? web.slice(0, 2) : web;

  return (
    <div className="busca" role="dialog" aria-modal="true" aria-label="Pesquisar">
      <div className="busca-barra">
        <label className="busca-campo">
          <Icone nome="pesquisa" tam={20} />
          <input ref={campo} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pesquise qualquer coisa" aria-label="Pesquise qualquer coisa" enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false}
            onKeyDown={(e) => { if (e.key === "Enter") abrirMelhor(); }} />
          {q ? <button type="button" aria-label="Limpar a busca" onClick={() => { setQ(""); campo.current?.focus(); }} className="grid size-9 flex-none place-items-center text-suave"><Icone nome="fechar" tam={18} /></button> : null}
        </label>
        <button type="button" onClick={aoFechar} aria-label="Fechar a pesquisa" className="botao-vidro"><Icone nome="fechar" /></button>
      </div>
      {termo && (
        <div className="flex flex-none gap-2 overflow-x-auto px-3 pb-2" role="tablist" aria-label="Tipo de resultado">
          {(["tudo", "apps", "config", "web"] as Aba[]).map((a) => <button key={a} type="button" role="tab" aria-selected={aba === a} onClick={() => { setAba(a); campo.current?.focus(); }} className="busca-chip busca-aba">{rotuloAba(a, a === "apps" ? achadosApps.length : a === "config" ? achadosAjustes.length : undefined)}</button>)}
        </div>
      )}
      <p className="sr-only" aria-live="polite">{termo ? `${achadosApps.length + achadosAjustes.length + achadasPastas.length + achadosSistema.length} resultados para ${termo}` : ""}</p>
      <div className="busca-lista">
        <div className="busca-conteudo">
          {!termo ? (
            <>
              {buscas.length > 0 && secao("Pesquisas recentes", (
                <div className="flex flex-wrap items-center gap-2 px-2">
                  {buscas.map((b) => <button key={b} type="button" onClick={() => { setQ(b); campo.current?.focus(); }} className="busca-chip"><Icone nome="pesquisa" tam={16} />{b}</button>)}
                  <button type="button" onClick={() => { limparBuscas(); setBuscas([]); }} className="ml-auto min-h-11 px-2 text-sm text-neon">Limpar</button>
                </div>
              ))}
              {secao("Aplicativos recentes", recentes.length ? (
                <div className="flex gap-2 overflow-x-auto px-1 pb-1">
                  {recentes.map((p) => porPacote.get(p)).filter((a): a is AppInfo => !!a).slice(0, 8).map((a) => (
                    <Recente key={a.pacote} app={a} aoAbrir={() => abrirApp(a)} aoLonga={aoMenu ? () => aoMenu(a.pacote) : undefined} />
                  ))}
                </div>
              ) : <p className="px-2 text-sm text-suave">Os apps que você abrir aparecem aqui.</p>)}
            </>
          ) : (
            <>
              {aba === "tudo" && melhor && secao(motor.nome === "android" ? "Melhor resultado · a tecla Pesquisar abre" : "Melhor resultado · Enter abre", (
                <div className="rounded-2xl border border-borda bg-white/5">
                  {melhor.tipo === "app" && <Linha glifo={melhor.app} titulo={melhor.app.nome} sub={motor.nome === "desktop" ? "Abrir programa · clique direito para opções" : "Abrir aplicativo · segure para opções"} aoClicar={() => abrirApp(melhor.app)} aoLonga={aoMenu ? () => aoMenu(melhor.app.pacote) : undefined} />}
                  {melhor.tipo === "ajuste" && <Linha icone="engrenagem" titulo={melhor.ajuste.titulo} sub={melhor.ajuste.onde} aoClicar={() => abrirAjuste(melhor.ajuste)} />}
                  {melhor.tipo === "web" && <Linha icone="pesquisa" titulo={melhor.link.nome} sub="Abre no seu navegador" aoClicar={() => abrirWeb(melhor.link)} />}
                  {melhor.tipo === "conta" && conta !== null && <Linha icone="brilho" titulo={`${termo} = ${formatarNumero(conta)}`} sub={copiado ? "Resultado copiado" : "Enter copia o resultado"} aoClicar={copiarConta} />}
                  {melhor.tipo === "pasta" && <Linha icone="pasta" titulo={melhor.pasta.nome} sub="Abrir pasta no gerenciador de arquivos" aoClicar={() => { guardarBusca(termo); aoPasta?.(melhor.pasta.id); }} />}
                  {melhor.tipo === "sistema" && <Linha icone="engrenagem" titulo={melhor.item.nome} sub="Abrir nos ajustes do sistema" aoClicar={() => { guardarBusca(termo); aoAjusteSistema?.(melhor.item.id); }} />}
                </div>
              ))}
              {(aba === "tudo" || aba === "config") && verAjustes.length > 0 && secao("Configurações do V-Space", verAjustes.map((a) => <Linha key={a.titulo} icone="engrenagem" titulo={a.titulo} sub={a.onde} aoClicar={() => abrirAjuste(a)} />))}
              {aba === "tudo" && achadasPastas.length > 0 && aoPasta && secao("Pastas", achadasPastas.map((p) => <Linha key={p.id} icone="pasta" titulo={p.nome} sub="Abrir pasta no gerenciador de arquivos" aoClicar={() => { guardarBusca(termo); aoPasta(p.id); }} />))}
              {aba === "tudo" && achadosSistema.length > 0 && secao("Ajustes do sistema", achadosSistema.map((i) => <Linha key={i.id} icone="engrenagem" titulo={i.nome} sub="Abrir nos ajustes do sistema" aoClicar={() => { guardarBusca(termo); aoAjusteSistema?.(i.id); }} />))}
              {(aba === "tudo" || aba === "apps") && contatos.length > 0 && secao("Contatos", contatos.map((x) => <Linha key={x.nome + x.numero} icone="telefone" titulo={x.nome} sub={`${x.numero} · toque para ligar`} aoClicar={() => { guardarBusca(termo); void motor.discar(x.numero); }} />))}
              {motor.nome !== "desktop" && (aba === "tudo" || aba === "apps") && contatosOk === false && termo.length >= 2 && (
                <div className="mb-3 rounded-2xl border border-borda bg-white/5 p-3 text-sm text-suave">
                  <p>Quer achar contatos aqui também? O Android vai pedir para o V-Space ver seus contatos. A busca é feita no aparelho; nada é guardado nem enviado.</p>
                  <button type="button" onClick={() => void motor.pedirContatos().then(setContatosOk)} className="mt-2 min-h-11 rounded-full bg-neon/20 px-4 text-neon">Procurar também nos contatos</button>
                </div>
              )}
              {(aba === "tudo" || aba === "apps") && verApps.length > 0 && secao("Aplicativos", verApps.map((a) => <Linha key={a.pacote} glifo={a} titulo={a.nome} sub={motor.nome === "desktop" ? "Abrir programa · clique direito para opções" : "Abrir aplicativo · segure para opções"} aoClicar={() => abrirApp(a)} aoLonga={aoMenu ? () => aoMenu(a.pacote) : undefined} />))}
              {(aba === "tudo" || aba === "web") && secao(aba === "web" ? "Pesquisar em" : "Web", verWeb.map((l) => <Linha key={l.id} icone="pesquisa" titulo={l.nome} sub="Abre no seu navegador" aoClicar={() => abrirWeb(l)} />))}
              {aba === "config" && !verAjustes.length && <p className="px-2 text-sm text-suave">Nenhuma configuração com “{termo}”.</p>}
              {aba === "apps" && !verApps.length && <p className="px-2 text-sm text-suave">Nenhum app com “{termo}”.</p>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
