import { iniciarPollingSelos, ligarPontoNovo, ligarSelos } from "./selos";
import { marcarDicaVista } from "./dicas";
import { EspacoSeguro } from "./telas/EspacoSeguro";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { App as AppNativo } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import {
  adicionarNaPasta, adicionarNaTela, ajustarTema, bancoPadrao, criarPasta, layoutInicial, naTela, ocultar, paraODock, reconciliar, removerDaTela, renomearPasta, tirarDaPasta, tirarDoDock,
  type AppInfo, type Banco,
} from "./dados.ts";
import { ehDinamica, type AcaoGesto, type AcaoOrbe } from "./dados.ts";
import { ligarVibracao } from "./ui";
import { definirPrefsWidgets } from "./widgets";
import { categoriaDe, criarCategoria, desfavoritar, favoritar, moverParaCategoria } from "./categorias.ts";
import { Organizar } from "./telas/Organizar";
import { Conta } from "./telas/Conta";
import { Busca } from "./telas/Busca";
import { guardarAppRecente } from "./busca.ts";
import { aparelhoLocal, guardarSessao, sair as sairDaConta, sessaoGuardada, type Sessao } from "./conta";
import { descarregarBanco, guardarBanco, guardarBancoDebounced, lerBanco } from "./armazem";
import { aplicarTema } from "./tema";
import { motor } from "./motor";
import { abrirPastaDesktop, ajustesDesktop, janelaDesktop, pastasDesktop, type PastaDesktop } from "./desktop";
import { aplicarPerfil, PERFIS_DESKTOP, type PerfilDesktop } from "./ganhos.ts";
import { guardarApps, lerApps } from "./appsGuardados";
import { Icone } from "./icones";
import { novasDesde, lerVisto, NOVIDADES, ultimoId } from "./novidades";
import { marcarPermissoesVistas, permissoesVistas, precisaApresentar } from "./apresentacao";
import { Orbe } from "./telas/Orbe";
import { Inicio } from "./telas/Inicio";
import { Gaveta } from "./telas/Gaveta";
import { Estudio, type AbaEstudio } from "./telas/Estudio";
import { desenharPronto, guardarPapel, lerFavoritos, lerPapel, PRONTOS } from "./papel";
import { Atualizacao } from "./telas/Atualizacao";
import { BUILD, ehNativo, haNovaVersao, marcarConferida, precisaConferir, procurarVersao, ultimaConferencia, type InfoVersao } from "./atualizacao";
import { CriarPasta, EscolherApps, EscolherCategoria, EscolherParceiro, FolhaPasta, MenuApp, MenuVazio, NovaCategoria, type Origem } from "./telas/Menus";
import { Apresentacao, Permissoes, Termos, Tour } from "./telas/Apresentacao";
import { Novidades } from "./telas/Novidades";
import { ocultarExternos } from "./telas/Externos";
import { motor as motorApp } from "./motor";

interface MenuAberto { pacote: string; origem: Origem; pastaId?: string }

// Desktop (Windows/Linux): tela de início em tela cheia SEM prender a pessoa —
// botões sempre visíveis para pastas/ajustes e para sair/minimizar (Esc e F11 também).
const PASTAS_DEMO: PastaDesktop[] = [
  { id: "inicio", nome: "Início" }, { id: "documentos", nome: "Documentos" }, { id: "downloads", nome: "Downloads" },
  { id: "imagens", nome: "Imagens" }, { id: "musica", nome: "Música" }, { id: "videos", nome: "Vídeos" }, { id: "area-de-trabalho", nome: "Área de trabalho" },
];
function BarraDesktop({ avisar, pastas, aoPerfil, aoDesfazerPerfil, podeDesfazer }: { avisar: (m: string) => void; pastas: PastaDesktop[]; aoPerfil: (p: PerfilDesktop) => void; aoDesfazerPerfil?: () => void; podeDesfazer?: boolean }) {
  const [menu, setMenu] = useState<null | "pastas" | "ajustes" | "perfis">(null);
  const demo = motor.nome === "demo";
  const janela = (acao: "minimizar" | "alternar-tela-cheia") => {
    if (demo) { avisar(`(demonstração) ${acao === "minimizar" ? "minimizaria a janela" : "alternaria a tela cheia"}`); return; }
    void janelaDesktop(acao).catch(() => avisar("Não consegui mexer na janela."));
  };
  useEffect(() => {
    const t = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement | null;
      const digitando = !!alvo?.closest?.("input, textarea, [contenteditable]");
      if (e.key === "F11" && !e.ctrlKey && !e.altKey && !e.metaKey && !digitando) { e.preventDefault(); janela("alternar-tela-cheia"); }
      else if (e.key === "Escape") {
        if (menu) { setMenu(null); document.querySelector<HTMLElement>(`[data-desktop-menu="${menu}"]`)?.focus(); }
        else if (document.querySelector(".ilha.aberta")) window.dispatchEvent(new CustomEvent("vspace-fechar-ilha"));
        else if (!document.querySelector("[role=dialog]")) janela("minimizar");
      }
    };
    const fora = (e: PointerEvent) => { if (menu && !(e.target as Element).closest?.(".desktop-barra, .desktop-menu")) setMenu(null); };
    window.addEventListener("keydown", t); window.addEventListener("pointerdown", fora);
    return () => { window.removeEventListener("keydown", t); window.removeEventListener("pointerdown", fora); };
  }, [menu, demo]);
  if (motor.nome === "android") return null;
  const ajustes: [string, string][] = [["sistema", "Configurações do sistema"], ["wifi", "Wi-Fi e rede"], ["bateria", "Energia e bateria"], ["inicio", "Tela inicial e área de trabalho"]];
  return (
    <>
      <div className="desktop-barra esq">
        <button type="button" className="desktop-botao" data-desktop-menu="pastas" aria-haspopup="menu" aria-expanded={menu === "pastas"} onClick={() => setMenu(menu === "pastas" ? null : "pastas")}>Pastas</button>
        <button type="button" className="desktop-botao" data-desktop-menu="ajustes" aria-haspopup="menu" aria-expanded={menu === "ajustes"} onClick={() => setMenu(menu === "ajustes" ? null : "ajustes")}>Ajustes do sistema</button>
        <button type="button" className="desktop-botao" data-desktop-menu="perfis" aria-haspopup="menu" aria-expanded={menu === "perfis"} onClick={() => setMenu(menu === "perfis" ? null : "perfis")}>Perfis</button>
      </div>
      <div className="desktop-barra dir">
        <button type="button" className="desktop-botao" onClick={() => janela("alternar-tela-cheia")}>Tela cheia (F11)</button>
        <button type="button" className="desktop-botao" onClick={() => janela("minimizar")}>Minimizar (Esc)</button>
      </div>
      {menu === "pastas" && (
        <div className="desktop-menu" role="menu" aria-label="Pastas">
          <span className="titulo">Abrir pasta</span>
          {pastas.length === 0 && <button type="button" disabled>Nenhuma pasta encontrada</button>}
          {pastas.map((p) => <button key={p.id} type="button" role="menuitem" onClick={() => { setMenu(null); if (demo) avisar(`(demonstração) abriria a pasta ${p.nome}`); else void abrirPastaDesktop(p.id).catch(() => avisar("Não consegui abrir essa pasta.")); }}>{p.nome}</button>)}
        </div>
      )}
      {menu === "perfis" && (
        <div className="desktop-menu" data-menu="perfis" role="menu" aria-label="Perfis">
          <span className="titulo">Setup inteiro em um clique</span>
          {PERFIS_DESKTOP.map((p) => <button key={p.id} type="button" role="menuitem" onClick={() => { setMenu(null); aoPerfil(p); }}><strong>{p.nome}</strong><small>{p.texto}</small></button>)}
          {podeDesfazer && <button type="button" role="menuitem" onClick={() => { setMenu(null); aoDesfazerPerfil?.(); }}><strong>Desfazer perfil</strong><small>Volta ao visual de antes</small></button>}
        </div>
      )}
      {menu === "ajustes" && (
        <div className="desktop-menu" data-menu="ajustes" role="menu" aria-label="Ajustes do sistema">
          <span className="titulo">Abrir no sistema</span>
          {ajustes.map(([id, nome]) => <button key={id} type="button" role="menuitem" onClick={() => { setMenu(null); if (demo) avisar(`(demonstração) abriria: ${nome}`); else void ajustesDesktop(id).catch(() => avisar("Não consegui abrir os ajustes do sistema.")); }}>{nome}</button>)}
        </div>
      )}
    </>
  );
}

export default function App() {
  const primeira = useRef(lerBanco() === null);
  const [banco, setBanco] = useState<Banco>(() => lerBanco() ?? bancoPadrao());
  const [apps, setApps] = useState<AppInfo[]>(() => lerApps());
  const [apresentar, setApresentar] = useState(() => precisaApresentar());
  const [permissoes, setPermissoes] = useState(() => !precisaApresentar() && !permissoesVistas());
  const [novidades, setNovidades] = useState(() => { const v = lerVisto(); return v !== null && v < ultimoId() ? novasDesde(v, NOVIDADES) : []; });
  const [gaveta, setGaveta] = useState<{ busca: boolean } | null>(null);
  const [estudio, setEstudio] = useState<false | AbaEstudio>(false);
  const [menuVazio, setMenuVazio] = useState(false);
  const [orbe, setOrbe] = useState<{ x: number; y: number } | null>(null);
  const [nova, setNova] = useState<InfoVersao | null>(null);
  const [criarPastaAberto, setCriarPastaAberto] = useState(false);
  const [favoritosAberto, setFavoritosAberto] = useState(false);
  const [addCat, setAddCat] = useState<string | null>(null);
  const [mover, setMover] = useState<string | null>(null);
  const [novaCat, setNovaCat] = useState(false);
  const [organizar, setOrganizar] = useState(false);
  const [sessao, setSessao] = useState<Sessao | null>(() => sessaoGuardada());
  const [pedirConta, setPedirConta] = useState(false);
  const [busca, setBusca] = useState(false);
  const [pastasPc, setPastasPc] = useState<PastaDesktop[]>(() => (motor.nome === "demo" ? PASTAS_DEMO : []));
  useEffect(() => { if (motor.nome === "desktop") void pastasDesktop().then(setPastasPc).catch(() => setPastasPc([])); }, []);
  const abrirPastaPc = useCallback((id: string) => {
    if (motor.nome === "demo") { falar(`(demonstração) abriria a pasta ${pastasPc.find((p) => p.id === id)?.nome ?? id}`); return; }
    void abrirPastaDesktop(id).catch(() => falar("Não consegui abrir essa pasta."));
  }, [pastasPc]);
  useEffect(() => { const f = () => setBusca(true); window.addEventListener("vspace-busca", f); return () => window.removeEventListener("vspace-busca", f); }, []);
  const [papel, setPapel] = useState<string | null>(() => lerPapel());
  const [pastaAberta, setPastaAberta] = useState<string | null>(null);
  const [menu, setMenu] = useState<MenuAberto | null>(null);
  const [agrupar, setAgrupar] = useState<string | null>(null);
  const [rever, setRever] = useState<"tour" | "termos" | null>(null);
  const [aviso, setAviso] = useState("");
  // animação do cadeado ao travar/destravar o layout
  const [cadeado, setCadeado] = useState<null | boolean>(null);
  const bloqAntes = useRef(banco.bloqueado);
  useEffect(() => {
    if (bloqAntes.current === banco.bloqueado) return;
    bloqAntes.current = banco.bloqueado;
    if (banco.tema.animBloqueio === "nenhuma") return;
    setCadeado(banco.bloqueado);
    const t = window.setTimeout(() => setCadeado(null), 1100);
    return () => window.clearTimeout(t);
  }, [banco.bloqueado]);
  const temporizador = useRef(0);
  const assinaturaWidgetsRef = useRef("");

  const falar = useCallback((m: string) => { setAviso(m); window.clearTimeout(temporizador.current); temporizador.current = window.setTimeout(() => setAviso(""), 2600); }, []);
  useEffect(() => { const f = (e: Event) => falar(String((e as CustomEvent).detail ?? "")); window.addEventListener("demo-aviso", f); return () => window.removeEventListener("demo-aviso", f); }, [falar]);

  useEffect(() => {
    aplicarTema(banco.tema);
    const raiz = document.documentElement;
    raiz.dataset.fonte = String(banco.acessibilidade.fonte);
    raiz.dataset.movimento = banco.acessibilidade.movimento;
    raiz.dataset.contraste = banco.acessibilidade.contraste;
    raiz.style.setProperty("--fonte-escala", String(banco.acessibilidade.fonte / 100));
    // Widget recém-criado grava já, sem esperar o debounce: se a tela recriar no meio da configuração,
    // a lista guardada já conhece o número novo e a reconciliação não o apaga como órfão (C-013).
    const assinatura = banco.widgets.map((w) => `${w.id}:${w.appId ?? -1}`).join("|");
    if (assinatura !== assinaturaWidgetsRef.current) { assinaturaWidgetsRef.current = assinatura; guardarBanco(banco); }
    else guardarBancoDebounced(banco);
  }, [banco]);
  // não perder o último ajuste se a tela esconder/fechar dentro da janela do debounce
  useEffect(() => {
    const descarregar = () => { if (document.hidden) descarregarBanco(); };
    document.addEventListener("visibilitychange", descarregar);
    window.addEventListener("pagehide", descarregarBanco);
    window.addEventListener("beforeunload", descarregarBanco);
    return () => { document.removeEventListener("visibilitychange", descarregar); window.removeEventListener("pagehide", descarregarBanco); window.removeEventListener("beforeunload", descarregarBanco); descarregarBanco(); };
  }, []);
  // O Android pode manter duas telas do V-Space abertas (a do botão início e a do ícone). Sem isto, a que ficou
  // parada mostra o visual antigo e grava por cima do que foi escolhido na outra.
  useEffect(() => {
    const reler = () => {
      const b = lerBanco();
      if (b) setBanco((atual) => (JSON.stringify(atual) === JSON.stringify(b) ? atual : b));
      setPapel(lerPapel());
    };
    const guardou = (e: StorageEvent) => { if (e.key === null || e.key.startsWith("vhome.")) reler(); };
    const voltou = () => { if (!document.hidden) reler(); };
    window.addEventListener("storage", guardou); document.addEventListener("visibilitychange", voltou);
    return () => { window.removeEventListener("storage", guardou); document.removeEventListener("visibilitychange", voltou); };
  }, []);
  // o relógio escolhido em Visual não aparecia para quem tinha o relógio desligado: religa uma única vez
  useEffect(() => {
    try {
      if (localStorage.getItem("vspace.relogio-religado")) return;
      localStorage.setItem("vspace.relogio-religado", "1");
      setBanco((b) => (b.relogio ? b : { ...b, relogio: true }));
    } catch { /* sem armazenamento: fica como está */ }
  }, []);

  // versão nova: confere ao abrir (no máximo a cada 6 horas) e começa a baixar sozinha
  useEffect(() => {
    if (!ehNativo() || BUILD <= 0 || !precisaConferir(ultimaConferencia(), Date.now())) return;
    void procurarVersao().then((v) => { marcarConferida(); if (haNovaVersao(BUILD, v.numero)) setNova(v); }).catch(() => undefined);
  }, []);
  const procurarAgora = useCallback(async () => {
    if (!ehNativo() || BUILD <= 0) { falar("A atualização funciona no app instalado."); return; }
    try { const v = await procurarVersao(); marcarConferida(); if (haNovaVersao(BUILD, v.numero)) setNova(v); else falar("Você já está na versão mais nova."); }
    catch (e) { falar(e instanceof Error ? e.message : "Não consegui consultar agora."); }
  }, [falar]);

  // lista de apps do aparelho: carrega ao abrir e de novo quando algo é instalado ou removido
  const carregar = useCallback(async () => {
    try {
      const lista = await motor.apps();
      if (!lista.length) return; // erro do aparelho: não apaga o layout por causa de uma lista vazia
      setApps(lista);
      guardarApps(lista);
      setBanco((b) => {
        const instalados = new Set(lista.map((a) => a.pacote));
        if (primeira.current) { primeira.current = false; const ini = layoutInicial(lista, b);
          // desktop: tela grande pede mais favoritos de cara (programas reais do sistema)
          return motor.nome === "desktop" ? { ...ini, favoritos: lista.slice(0, 12).map((a) => a.pacote) } : ini; }
        const r = reconciliar(b, instalados);
        // quem já usava o V-Space antes das categorias começa com o dock e os apps da primeira página como favoritos (uma vez só)
        try {
          if (!localStorage.getItem("vspace.favoritos-semeados")) {
            localStorage.setItem("vspace.favoritos-semeados", "1");
            if (!r.favoritos.length) { const base = [...r.layout.dock, ...(r.layout.paginas[0] ?? []).flatMap((it) => (it.tipo === "app" ? [it.pacote] : []))]; return { ...r, favoritos: [...new Set(base)].slice(0, 12) }; }
          }
        } catch { /* sem armazenamento: segue sem semear */ }
        return r;
      });
    } catch { falar("Não consegui ler a lista de apps."); }
  }, [falar]);
  useEffect(() => { void carregar(); return motor.aoMudarApps(() => { void carregar(); }); }, [carregar]);
  useEffect(() => {
    if (motor.nome !== "desktop") return;
    const voltar = () => { if (!document.hidden) void carregar(); };
    window.addEventListener("focus", voltar); document.addEventListener("visibilitychange", voltar);
    return () => { window.removeEventListener("focus", voltar); document.removeEventListener("visibilitychange", voltar); };
  }, [carregar]);

  const porPacote = useMemo(() => new Map(apps.map((a) => [a.pacote, a])), [apps]);
  const visiveis = useMemo(() => apps.filter((a) => !banco.ocultos.includes(a.pacote)), [apps, banco.ocultos]);
  const mudar = useCallback((f: (b: Banco) => Banco) => setBanco(f), []);

  const abrir = useCallback((pacote: string) => {
    setGaveta(null); setPastaAberta(null); setBusca(false);
    void motor.abrir(pacote).then(() => guardarAppRecente(pacote)).catch(() => falar(`Não consegui abrir ${porPacote.get(pacote)?.nome ?? "o app"}.`));
  }, [falar, porPacote]);

  // botão Voltar do Android: fecha o que estiver aberto; na tela inicial não faz nada (um launcher nunca "sai")
  // Papel de parede diário: uma vez por dia, passa para o próximo favorito
  useEffect(() => {
    if (!banco.tema.papelDiario) return;
    try {
      const hoje = new Date().toLocaleDateString("sv-SE");
      const [dia, idx] = (localStorage.getItem("vhome.papel-dia") ?? "").split(":");
      if (dia === hoje) return;
      const fav = lerFavoritos();
      if (fav.length < 2) return;
      const prox = ((Number(idx) || 0) + 1) % fav.length;
      if (guardarPapel(fav[prox]!)) { setPapel(fav[prox]!); localStorage.setItem("vhome.papel-dia", `${hoje}:${prox}`); }
    } catch { /* sem armazenamento: fica como está */ }
  }, [banco.tema.papelDiario]);

  useEffect(() => { ligarSelos(banco.tema.selos); ligarPontoNovo(banco.tema.pontoNovo); }, [banco.tema.selos, banco.tema.pontoNovo]);

  // Espaço seguro (banco/governo): pede o desbloqueio do aparelho; sai sozinho ao deixar o V-Space
  const [seguro, setSeguro] = useState(false);
  const [notifLigado, setNotifLigado] = useState<boolean | null>(null);
  const abrirSeguro = useCallback(async () => {
    if (motor.nome === "desktop") { falar("O Espaço seguro é só do Android por enquanto — no computador ele ainda não confirma quem é você."); return; }
    const ok = await motor.autenticar();
    if (!ok) { falar("Não consegui confirmar que é você."); return; }
    setEstudio(false); setGaveta(null); setBusca(false); setMenu(null); setPastaAberta(null);
    void motor.musicaPermitida().then(setNotifLigado);
    setSeguro(true);
  }, [falar]);
  useEffect(() => { const f = () => { if (document.hidden) setSeguro(false); }; document.addEventListener("visibilitychange", f); return () => document.removeEventListener("visibilitychange", f); }, []);
  // dois dedos deslizando para baixo na tela inicial abrem o Espaço seguro
  useEffect(() => {
    let y0 = -1;
    const ini = (e: TouchEvent) => { y0 = e.touches.length === 2 ? (e.touches[0]!.clientY + e.touches[1]!.clientY) / 2 : -1; };
    const fim = (e: TouchEvent) => {
      if (y0 < 0 || e.touches.length > 1) return;
      const t = e.changedTouches;
      if (t.length >= 1) { const dy = t[0]!.clientY - y0; if (dy > 120) { marcarDicaVista("dois-dedos"); gestoRef.current(bancoRef.current.gestos.doisBaixo); } else if (dy < -120) { marcarDicaVista("dois-dedos"); gestoRef.current(bancoRef.current.gestos.doisCima); } }
      y0 = -1;
    };
    window.addEventListener("touchstart", ini, { passive: true }); window.addEventListener("touchend", fim, { passive: true });
    return () => { window.removeEventListener("touchstart", ini); window.removeEventListener("touchend", fim); };
  }, []);
  const abrirSeguroRef = useRef(abrirSeguro);
  const temCamadaRef = useRef(false);
  const bancoRef = useRef(banco);
  bancoRef.current = banco;
  const gestoRef = useRef<(a: AcaoGesto) => void>(() => {});
  gestoRef.current = (a) => {
    if (a === "nada") return;
    if (a === "seguro") { void abrirSeguro(); return; }
    if (temCamadaRef.current) return;
    if (a === "gaveta") setGaveta({ busca: false });
    else if (a === "pesquisa") setBusca(true);
    else if (a === "estudio") setEstudio("temas");
    else if (a === "bloquear") { mudar((b) => ({ ...b, bloqueado: !b.bloqueado })); falar(bancoRef.current.bloqueado ? "Layout desbloqueado." : "Layout bloqueado."); }
  };
  useEffect(() => { (window as unknown as { __vspacePronto?: boolean }).__vspacePronto = true; }, []);
  useEffect(() => { definirPrefsWidgets(banco.prefsWidgets.unidade, banco.prefsWidgets.semana); document.documentElement.dataset.fundoExterno = banco.prefsWidgets.fundoExterno; }, [banco.prefsWidgets]);
  useEffect(() => { ligarVibracao(banco.vibrar); }, [banco.vibrar]);
  useEffect(() => { document.documentElement.dataset.barraPreta = String(banco.visual.barraPreta); }, [banco.visual.barraPreta]);
  useEffect(() => { void motor.configurarIlha({ fora: banco.visual.ilha && banco.visual.ilhaFora, avisos: banco.visual.avisos, sigilo: banco.visual.sigilo, forma: banco.visual.forma, face: banco.visual.face, barraPreta: banco.visual.barraPreta }); }, [banco.visual.ilha, banco.visual.ilhaFora, banco.visual.avisos, banco.visual.sigilo, banco.visual.forma, banco.visual.face, banco.visual.barraPreta]);
  abrirSeguroRef.current = abrirSeguro;
  const temCamada = !!(orbe || seguro || busca || pedirConta || menu || menuVazio || criarPastaAberto || nova || agrupar || rever || pastaAberta || estudio || gaveta || favoritosAberto || addCat || mover || novaCat || organizar);
  temCamadaRef.current = temCamada;
  useEffect(() => { ocultarExternos(temCamada); }, [temCamada]);
  // widget real que saiu do banco (remover, restaurar, importar): devolve o número ao Android
  const idsExternos = useRef<Set<number>>(new Set());
  useEffect(() => {
    const agora = new Set(banco.widgets.filter((w) => w.tipo === "externo" && (w.appId ?? -1) >= 0).map((w) => w.appId as number));
    for (const id of idsExternos.current) if (!agora.has(id)) void motorApp.removerWidgetExterno(id);
    idsExternos.current = agora;
  }, [banco.widgets]);
  // Conferência dos widgets externos: religa número inválido (backup de outro aparelho), marca os que precisam
  // de permissão/configuração com appId -1 (o espaço mostra Religar/Remover) e apaga números órfãos do host.
  const assinaturaExternos = banco.widgets.filter((w) => w.tipo === "externo").map((w) => `${w.id}:${w.provider ?? ""}:${w.appId ?? -1}`).join("|");
  const conferindoExternos = useRef("");
  useEffect(() => {
    if (!assinaturaExternos || conferindoExternos.current === assinaturaExternos) return;
    conferindoExternos.current = assinaturaExternos;
    const externos = bancoRef.current.widgets.filter((w) => w.tipo === "externo" && w.provider);
    if (!externos.length) return;
    const guardado = lerBanco();
    const protegidos = [...(guardado?.widgets ?? []), ...bancoRef.current.widgets].filter((w) => w.tipo === "externo" && (w.appId ?? -1) >= 0).map((w) => w.appId as number);
    void motorApp.reconciliarExternos(externos.map((w) => ({ provider: w.provider!, appId: w.appId ?? -1 })), protegidos).then((resultados) => {
      setBanco((b) => {
        let mudou = false;
        const widgets = b.widgets.map((w) => {
          const i = externos.findIndex((x) => x.id === w.id);
          if (i < 0) return w;
          const r = resultados[i];
          if (!r) return w;
          if (r.estado === "religado" && r.appId !== undefined && r.appId !== w.appId) { mudou = true; return { ...w, appId: r.appId }; }
          if ((r.estado === "precisa-permissao" || r.estado === "precisa-configurar" || r.estado === "ausente") && (w.appId ?? -1) >= 0) { mudou = true; return { ...w, appId: -1 }; }
          return w;
        });
        return mudou ? { ...b, widgets } : b;
      });
    }).catch(() => undefined);
  }, [assinaturaExternos]);
  const fecharTopo = useCallback(() => {
    if (orbe) setOrbe(null); else if (seguro) setSeguro(false); else if (menu) setMenu(null); else if (pedirConta) setPedirConta(false); else if (busca) setBusca(false); else if (organizar) setOrganizar(false); else if (novaCat) setNovaCat(false); else if (mover) setMover(null); else if (addCat) setAddCat(null); else if (favoritosAberto) setFavoritosAberto(false); else if (criarPastaAberto) setCriarPastaAberto(false); else if (nova) setNova(null); else if (menuVazio) setMenuVazio(false); else if (agrupar) setAgrupar(null); else if (rever) setRever(null); else if (pastaAberta) setPastaAberta(null); else if (estudio) setEstudio(false); else if (gaveta) setGaveta(null);
  }, [orbe, seguro, menu, busca, pedirConta, agrupar, rever, pastaAberta, estudio, gaveta, organizar, novaCat, mover, addCat, favoritosAberto, criarPastaAberto, nova, menuVazio]);
  const topo = useRef(fecharTopo); topo.current = fecharTopo;
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const h = AppNativo.addListener("backButton", () => topo.current());
    return () => { void h.then((x) => x.remove()); };
  }, []);
  // botão início apertado com o V-Space já aberto: fecha as janelas e volta à tela inicial
  useEffect(() => {
    const f = () => { setOrbe(null); setBusca(false); setPedirConta(false); setOrganizar(false); setNovaCat(false); setMover(null); setAddCat(null); setFavoritosAberto(false); setMenuVazio(false); setCriarPastaAberto(false); setMenu(null); setAgrupar(null); setRever(null); setNova(null); setPastaAberta(null); setEstudio(false); setGaveta(null); };
    const barras = () => { void motor.barras().then((b) => { const s = document.documentElement.style; s.setProperty("--barra-topo", `${b.topo}px`); s.setProperty("--barra-base", `${b.base}px`); s.setProperty("--barra-esq", `${b.esq}px`); s.setProperty("--barra-dir", `${b.dir}px`); const vv = window.visualViewport; const web = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0; s.setProperty("--teclado", `${Math.max(b.teclado, web)}px`); }); };
    window.visualViewport?.addEventListener("resize", barras);
    barras(); window.addEventListener("vspacebarras", barras); window.addEventListener("resize", barras);
    window.addEventListener("vspaceinicio", f);
    return () => { window.removeEventListener("vspaceinicio", f); window.removeEventListener("vspacebarras", barras); window.removeEventListener("resize", barras); window.visualViewport?.removeEventListener("resize", barras); };
  }, []);
  useEffect(() => { const t = (e: KeyboardEvent) => { if (e.key === "Escape" && temCamada) fecharTopo(); }; window.addEventListener("keydown", t); return () => window.removeEventListener("keydown", t); }, [temCamada, fecharTopo]);

  // selos de notificação: timer central a cada 5 s, só com selos ligados e fora do Espaço seguro
  useEffect(() => iniciarPollingSelos({ ler: () => motor.selos(), ligado: banco.tema.selos, pausado: seguro }), [banco.tema.selos, seguro]);

  // (todos os hooks ficam ACIMA dos retornos abaixo: senão o React derruba a tela ao fechar a apresentação/novidades)
  const antesDoPerfil = useRef<{ banco: Banco; papel: string | null } | null>(null);
  const [podeDesfazerPerfil, setPodeDesfazerPerfil] = useState(false);
  const aoPerfil = (perfil: PerfilDesktop) => {
    antesDoPerfil.current = { banco: bancoRef.current, papel };
    setPodeDesfazerPerfil(true);
    const pronto = PRONTOS.find((x) => x.id === perfil.papelId);
    const url = pronto ? desenharPronto(pronto) : null;
    const papelOk = url ? guardarPapel(url) : false;
    if (papelOk && url) setPapel(url);
    mudar((b) => { const r = aplicarPerfil(b, perfil); return papelOk ? r : { ...r, tema: { ...r.tema, fundo: b.tema.fundo } }; });
    falar(papelOk ? `Perfil ${perfil.nome} aplicado. Dá para desfazer em Perfis.` : `Perfil ${perfil.nome} aplicado, mas o papel de parede não coube no armazenamento.`);
  };
  const desfazerPerfil = () => {
    const a = antesDoPerfil.current; if (!a) return;
    setBanco(a.banco);
    if (a.papel && guardarPapel(a.papel)) setPapel(a.papel);
    antesDoPerfil.current = null; setPodeDesfazerPerfil(false);
    falar("Visual de antes do perfil restaurado.");
  };
  if (apresentar) return <><Apresentacao aoConcluir={() => setApresentar(false)} /><BarraDesktop avisar={falar} pastas={pastasPc} aoPerfil={aoPerfil} /></>;
  // Vetorial ID não bloqueia a home: a conta é pedida só onde faz falta (Organizar com IA) e no Estúdio › Conta.
  if (novidades.length) return <><Novidades itens={novidades} aoFechar={() => setNovidades([])} /><BarraDesktop avisar={falar} pastas={pastasPc} aoPerfil={aoPerfil} /></>;

  if (permissoes) return <div className="fixed inset-0 z-50 flex flex-col bg-fundo"><div className="mx-auto flex min-h-0 w-full max-w-lg flex-1 flex-col px-5 pb-4 pt-[max(1.5rem,env(safe-area-inset-top))]"><Permissoes aoContinuar={() => { marcarPermissoesVistas(); setPermissoes(false); }} /></div></div>;

  const appDoMenu = menu ? porPacote.get(menu.pacote) : undefined;
  const pasta = pastaAberta ? banco.layout.pastas.find((p) => p.id === pastaAberta) : undefined;
  const alvoAgrupar = agrupar ? porPacote.get(agrupar) : undefined;
  const emPasta = new Set(banco.layout.pastas.flatMap((p) => p.apps));
  const candidatos = [...naTela(banco)].filter((p) => p !== agrupar && !emPasta.has(p)).map((p) => porPacote.get(p)).filter((a): a is AppInfo => !!a);

  const candidatos0 = [...naTela(banco)].filter((p) => !emPasta.has(p)).map((p) => porPacote.get(p)).filter((a): a is AppInfo => !!a);
  const criarVarias = (pacotes: string[], nome: string) => mudar((b) => {
    const [x, y, ...resto] = pacotes; if (!x || !y) return b;
    let r = criarPasta(b, x, y, nome);
    const pasta = r.layout.pastas.find((p) => p.apps.includes(x));
    if (pasta) for (const p of resto) r = adicionarNaPasta(r, pasta.id, p);
    return r;
  });
  const usarPronto = (id: string) => {
    const p = PRONTOS.find((x) => x.id === id); if (!p) return;
    const url = desenharPronto(p);
    if (!guardarPapel(url)) { falar("Não há espaço para guardar esse papel de parede."); return; }
    setPapel(url); mudar((b) => ajustarTema(b, { fundo: "foto" }));
  };
  const doOrbe = (a: AcaoOrbe) => {
    // Direto, sem passar pelo gesto: o orbe acabou de fechar e a camada ainda consta aberta neste instante.
    if (a === "menu") setMenuVazio(true);
    else if (a === "widgets") setEstudio("widgets");
    else if (a === "papel") setEstudio("papel" as AbaEstudio);
    else if (a === "estudio") setEstudio("visual");
    else if (a === "configuracoes") setEstudio("config/visao");
    else if (a === "organizar") setOrganizar(true);
    else if (a === "gaveta") setGaveta({ busca: false });
    else if (a === "pesquisa") setBusca(true);
    else if (a === "seguro") void abrirSeguro();
    else if (a === "bloquear") { mudar((b) => ({ ...b, bloqueado: !b.bloqueado })); falar(bancoRef.current.bloqueado ? "Layout desbloqueado." : "Layout bloqueado."); }
  };
  const comAviso = (r: { banco: Banco; ok: boolean }, falha: string) => { setBanco(r.banco); if (!r.ok) falar(falha); };


  return (
    <>
      <Inicio banco={banco} aoMudarWidgets={(ws) => mudar((b) => ({ ...b, widgets: ws }))} aoMudarVisual={(visual) => mudar((b) => ({ ...b, visual }))} porPacote={porPacote} aoAbrirApp={abrir} aoMenuApp={(pacote, origem) => { marcarDicaVista("segurar"); setMenu({ pacote, origem }); }} aoAbrirPasta={setPastaAberta}
        aoGesto={(a) => gestoRef.current(a)} aoGaveta={(abrirBusca) => (abrirBusca ? setBusca(true) : setGaveta({ busca: false }))} aoEstudio={() => setEstudio("visual")} aoMenuVazio={(ponto) => { marcarDicaVista("orbe"); if (banco.orbe.ligado) setOrbe(ponto); else setMenuVazio(true); }} papel={papel}
        aoMenuFavorito={(pacote) => { marcarDicaVista("segurar"); setMenu({ pacote, origem: "favorito" }); }} aoMenuCategoria={(pacote) => { marcarDicaVista("segurar"); setMenu({ pacote, origem: "categoria" }); }}
        aoAdicionarFavorito={() => setFavoritosAberto(true)} aoAdicionarNaCategoria={setAddCat} aoOrganizar={() => setOrganizar(true)} aoNovaCategoria={() => setNovaCat(true)}
        pastasPc={motor.nome === "android" ? [] : pastasPc} aoAbrirPastaPc={abrirPastaPc} />

      {orbe && <Orbe x={orbe.x} y={orbe.y} modelo={banco.orbe.modelo} atalhos={banco.orbe.atalhos} aoFechar={() => setOrbe(null)} aoEscolher={(a) => { setOrbe(null); doOrbe(a); }} />}

      {favoritosAberto && <EscolherApps titulo="Favoritos" texto="Toque nos apps que ficam na tela inicial." botao="Salvar favoritos" candidatos={visiveis} jaMarcados={banco.favoritos} aoFechar={() => setFavoritosAberto(false)}
        aoConfirmar={(p) => { mudar((b) => ({ ...b, favoritos: p.slice(0, 16) })); if (p.length > 16) falar("O máximo é 16 favoritos."); }} />}
      {addCat && (() => { const c = banco.categorias.find((x) => x.id === addCat); return c ? <EscolherApps titulo={`Adicionar a ${c.nome}`} texto="Toque nos apps que vão para esta categoria." botao="Mover para cá" candidatos={visiveis.filter((a) => categoriaDe(banco, a) !== c.id)}
        aoFechar={() => setAddCat(null)} aoConfirmar={(p) => mudar((b) => p.reduce((acc, x) => moverParaCategoria(acc, x, c.id), b))} /> : null; })()}
      {mover && porPacote.get(mover) && <EscolherCategoria app={porPacote.get(mover)!} categorias={banco.categorias.filter((c) => !ehDinamica(c))} atual={categoriaDe(banco, porPacote.get(mover)!)} aoFechar={() => setMover(null)} aoEscolher={(id) => mudar((b) => moverParaCategoria(b, mover, id))} />}
      {novaCat && <NovaCategoria aoFechar={() => setNovaCat(false)} aoSalvar={({ nome, icone, cor, conteudo }) => { const r = criarCategoria(banco, nome, icone, { cor, conteudo }); if (!r.ok) falar("Limite de categorias atingido."); else setBanco(r.banco); }} />}
      {organizar && <Organizar banco={banco} apps={apps} token={sessao?.token ?? ""} aoPedirConta={() => { setOrganizar(false); setPedirConta(true); }} aoMudar={mudar} aoFechar={() => setOrganizar(false)} />}
      {busca && <Busca apps={visiveis} aoFechar={() => setBusca(false)} aoAbrirApp={abrir} aoMenu={(pacote) => { marcarDicaVista("segurar"); setMenu({ pacote, origem: "gaveta" }); }}
        aoAjuste={(destino) => { setBusca(false); if (destino === "@organizar") setOrganizar(true); else { setGaveta(null); setEstudio(destino as AbaEstudio); } }}
        aoWeb={(url) => { setBusca(false); void motor.abrirUrl(url).catch(() => falar("Não consegui abrir o navegador.")); }}
        pastas={motor.nome === "android" ? [] : pastasPc.map((p) => ({ id: p.id, nome: p.nome, chaves: `pasta ${p.nome.toLowerCase()}` }))}
        aoPasta={motor.nome === "android" ? undefined : (id) => { setBusca(false); abrirPastaPc(id); }}
        aoAjusteSistema={motor.nome === "android" ? undefined : (id) => { setBusca(false); if (motor.nome === "demo") falar("(demonstração) abriria os ajustes do sistema"); else void ajustesDesktop(id).catch(() => falar("Não consegui abrir os ajustes do sistema.")); }} />}
      {pedirConta && <Conta aparelho={aparelhoLocal()} motivo="Entre com o Vetorial ID para usar a inteligência artificial." aoEntrar={(s) => { guardarSessao(s); setSessao(s); setPedirConta(false); setOrganizar(true); }} aoFechar={() => setPedirConta(false)} />}

      {menuVazio && <MenuVazio papel={papel} bloqueado={banco.bloqueado} oculto={banco.menuOculto} aoAtalhos={() => setEstudio("config/atalhos")} aoTemas={() => setEstudio("temas")} aoPersonalizar={() => setEstudio("config/menu")} aoFechar={() => setMenuVazio(false)} aoUsarPronto={usarPronto} aoPapel={() => setEstudio("papel")} aoWidgets={() => setEstudio("widgets")} aoApps={() => setGaveta({ busca: false })}
        aoPasta={() => setCriarPastaAberto(true)} aoGrade={() => setEstudio("inicio")} aoIcones={() => setEstudio("icones")} aoEstudio={() => setEstudio("temas")} aoBloquear={() => { mudar((b) => ({ ...b, bloqueado: !b.bloqueado })); falar(banco.bloqueado ? "Layout desbloqueado." : "Layout bloqueado."); }} />}

      {criarPastaAberto && <CriarPasta candidatos={candidatos0} aoFechar={() => setCriarPastaAberto(false)} aoCriar={criarVarias} />}

      {gaveta && <Gaveta apps={visiveis} estilo={banco.tema.gaveta} ordem={banco.tema.ordem} aoBuscar={() => setBusca(true)} aoOrganizar={() => setOrganizar(true)} aoFechar={() => setGaveta(null)} aoAbrir={abrir} aoMenu={(pacote) => setMenu({ pacote, origem: "gaveta" })} />}

      {pasta && !menu && <FolhaPasta pasta={pasta} rotulo={banco.tema.rotulos} apps={pasta.apps.map((a) => porPacote.get(a)).filter((a): a is AppInfo => !!a)}
        aoFechar={() => setPastaAberta(null)} aoRenomear={(n) => mudar((b) => renomearPasta(b, pasta.id, n))} aoAbrir={abrir} aoMenu={(pacote) => setMenu({ pacote, origem: "pasta", pastaId: pasta.id })} />}


      {estudio && <Estudio email={sessao?.email ?? ""} aoEntrarConta={() => setPedirConta(true)} aoSairDaConta={() => { if (sessao) void sairDaConta(sessao.token); guardarSessao(null); setSessao(null); setEstudio(false); falar("Você saiu da conta. A tela inicial continua funcionando sem o Vetorial ID."); }} aoOrganizar={() => setOrganizar(true)} aoProcurar={procurarAgora} aoAbrirSeguro={() => void abrirSeguro()} abaInicial={estudio} papel={papel} aoPapel={setPapel} banco={banco} apps={apps} aoMudar={mudar} aoFechar={() => { descarregarBanco(); setEstudio(false); }} aviso={falar}
        aoRecomecar={() => mudar((b) => layoutInicial(apps, { ...bancoPadrao(), tema: b.tema, relogio: b.relogio, widgets: b.widgets, gesto: b.gesto, bloqueado: b.bloqueado, musica: b.musica, faixa: b.faixa, seguro: b.seguro, gestos: b.gestos, prefsWidgets: b.prefsWidgets, musicaOpc: b.musicaOpc, vibrar: b.vibrar, menuOculto: b.menuOculto, modo: b.modo, categorias: b.categorias, atribuidos: b.atribuidos, manuais: b.manuais }))} aoTour={() => setRever("tour")} aoTermos={() => setRever("termos")} />}
      {seguro && <EspacoSeguro apps={apps.filter((a) => banco.seguro.includes(a.pacote))} acessoNotificacoes={notifLigado}
        aoAbrir={(p) => { void motor.abrir(p).catch(() => falar("Não consegui abrir o app.")); }} aoSair={() => setSeguro(false)} aoEscolher={() => { setSeguro(false); setEstudio("config/seguro" as AbaEstudio); }} />}
      {nova && <div className="atualizacao-frente"><Atualizacao nova={nova} aoFechar={() => setNova(null)} /></div>}

      {menu && appDoMenu && (
        <MenuApp app={appDoMenu} origem={menu.origem} noDock={banco.layout.dock.includes(menu.pacote)} naTela={naTela(banco).has(menu.pacote)} bloqueado={banco.bloqueado} podeAgrupar={naTela(banco).size >= 2} favorito={banco.favoritos.includes(menu.pacote)}
          aoFavoritar={() => { if (banco.favoritos.includes(menu.pacote)) mudar((b) => desfavoritar(b, menu.pacote)); else comAviso(favoritar(banco, menu.pacote), "O máximo é 16 favoritos."); }} aoMover={() => setMover(menu.pacote)}
          aoFechar={() => setMenu(null)} aoDetalhes={() => void motor.detalhes(menu.pacote).catch(() => falar("Não consegui abrir as informações."))}
          aoRemover={() => mudar((b) => removerDaTela(b, menu.pacote))}
          aoParaODock={() => comAviso(paraODock(banco, menu.pacote), "O dock já tem 5 apps. Tire um para colocar outro.")}
          aoTirarDoDock={() => comAviso(tirarDoDock(banco, menu.pacote), "A tela inicial está cheia.")}
          aoAgrupar={() => setAgrupar(menu.pacote)}
          aoTirarDaPasta={() => comAviso(tirarDaPasta(banco, menu.pastaId ?? "", menu.pacote), "A tela inicial está cheia.")}
          aoPorNaTela={() => comAviso(adicionarNaTela(banco, menu.pacote), "A tela inicial está cheia.")}
          aoOcultar={() => { mudar((b) => ocultar(b, menu.pacote)); falar("App oculto. Para mostrar de novo: Estúdio › Gaveta."); }}
          aoDesinstalar={() => void motor.desinstalar(menu.pacote).catch(() => falar("Esse app não pode ser desinstalado aqui."))} />
      )}

      {alvoAgrupar && <EscolherParceiro app={alvoAgrupar} candidatos={candidatos} aoFechar={() => setAgrupar(null)} aoEscolher={(outro) => { mudar((b) => criarPasta(b, alvoAgrupar.pacote, outro, "Pasta")); setAgrupar(null); }} />}

      {rever === "tour" && <div className="fixed inset-0 z-50 flex flex-col bg-fundo"><div className="mx-auto flex min-h-0 w-full max-w-lg flex-1 flex-col px-5 pb-4 pt-[max(1.5rem,env(safe-area-inset-top))]"><Tour rotuloFinal="Fechar" aoTerminar={() => setRever(null)} aoFechar={() => setRever(null)} /></div></div>}
      {rever === "termos" && <Termos aoFechar={() => setRever(null)} />}

      {cadeado !== null && <div className={`cadeado-anim ${banco.tema.animBloqueio === "cadeado" ? (cadeado ? "fecha" : "abre") : banco.tema.animBloqueio}`} role="status" aria-label={cadeado ? "Layout bloqueado" : "Layout liberado"}><Icone nome="cadeado" tam={40} /><span>{cadeado ? "Layout bloqueado" : "Layout liberado"}</span></div>}

      {aviso && <div className="aviso-toast" role="status">{aviso}</div>}
      <BarraDesktop avisar={falar} pastas={pastasPc} aoPerfil={aoPerfil} aoDesfazerPerfil={desfazerPerfil} podeDesfazer={podeDesfazerPerfil} />
    </>
  );
}

