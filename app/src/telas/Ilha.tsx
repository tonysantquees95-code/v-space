import { localeIdioma } from "../idioma";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icone } from "../icones";
import { motor, type AvisoDoAparelho, type Musica } from "../motor";
import { FACES, type Visual } from "../visual.ts";
import { Interruptor, usePressaoLonga } from "../ui";
import { ocultarExternos } from "./Externos";
import { tipoNaIlha, veiculo, ILHA_DESENHO } from "../ilha.ts";
import { corMedia, estadoDaIlha, relogioDoFoco } from "../ganhos.ts";
import { useAgora } from "./Relogio";

const TRUQUES = ["esquerda", "direita", "cima", "baixo", "sonolento", "surpreso", "vesgo", "pulinho", "girar", "piscadas"] as const;

/** Parada, a carinha faz uma gracinha diferente de vez em quando, sempre escolhida ao acaso e nunca a mesma duas vezes seguidas. */
function useTruque(ativo: boolean): string {
  const [truque, setTruque] = useState("");
  useEffect(() => {
    if (!ativo || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { setTruque(""); return; }
    let ultimo = ""; let t = 0;
    const proximo = () => {
      t = window.setTimeout(() => {
        const opcoes = TRUQUES.filter((x) => x !== ultimo);
        ultimo = opcoes[Math.floor(Math.random() * opcoes.length)]!;
        setTruque(ultimo);
        t = window.setTimeout(() => { setTruque(""); proximo(); }, 2200);
      }, 2500 + Math.random() * 5500);
    };
    proximo();
    return () => { window.clearTimeout(t); setTruque(""); };
  }, [ativo]);
  return truque;
}

function Rosto({ face, viva, livre }: { face: Visual["face"]; viva: boolean; livre: boolean }) {
  const truque = useTruque(livre && (face === "Olhinhos" || face === "Redondos" || face === "Gatinho" || face === "Visor"));
  if (face === "Nenhum") return null;
  const ondas = (n: number) => Array.from({ length: n }, (_, i) => <i key={i} className="onda" style={{ animationDelay: `-${(i * 0.23) % 1.1}s` }} />);
  return (
    <span data-truque={truque || undefined} className={`face ${face === "Redondos" ? "redondo" : face === "Gatinho" ? "gato" : face === "Visor" ? "visor" : ""} ${viva ? "viva" : ""}`} aria-hidden>
      {face === "Ondas" ? ondas(6) : <><i className="olho" /><i className="olho" />{viva && ondas(3)}</>}
    </span>
  );
}

function Carrinho({ tipo }: { tipo: "carro" | "moto" }) {
  return (
    <span className="ilha-pista" aria-hidden>
      <svg className="ilha-veiculo" viewBox="0 0 32 18" width="30" height="17">
        {tipo === "carro"
          ? <path fill="currentColor" d="M3 12V9l3-1 4-5h10l5 5 4 1.500V12z" />
          : <path fill="currentColor" d="M5 11l4-4h5l3 3h4l-2-6h5v2h-2l3 6-8 1H9zM3 2h8v5H3z" />}
        <circle cx="9" cy="13.5" r="3" fill="#fff" /><circle cx="24" cy="13.5" r="3" fill="#fff" />
      </svg>
    </span>
  );
}

/** O desenho da ilha (ilha.ts) virando variáveis do CSS: a mesma fonte que a ilha flutuante usa. */
const varsDaIlha = {
  "--ilha-fundo": ILHA_DESENHO.fundo,
  "--ilha-raio": `${ILHA_DESENHO.raio}px`,
  "--ilha-raio-notch-cima": `${ILHA_DESENHO.raioNotchCima}px`,
  "--ilha-raio-notch-baixo": `${ILHA_DESENHO.raioNotchBaixo}px`,
  "--ilha-raio-barra-preta": `${ILHA_DESENHO.raioBarraPretaBaixo}px`,
  "--ilha-topo": `${ILHA_DESENHO.topo}px`,
  "--ilha-largura": `${ILHA_DESENHO.largura}px`,
  "--ilha-margem": `${ILHA_DESENHO.margem}px`,
  "--ilha-largura-musica": `${ILHA_DESENHO.larguraMusica}px`,
  "--ilha-margem-musica": `${ILHA_DESENHO.margemMusica}px`,
  "--ilha-largura-aberta": `${ILHA_DESENHO.larguraAberta}px`,
  "--ilha-margem-aberta": `${ILHA_DESENHO.margemAberta}px`,
  "--ilha-topo-altura": `${ILHA_DESENHO.topoAltura}px`,
  "--ilha-topo-altura-musica": `${ILHA_DESENHO.topoAlturaMusica}px`,
  "--ilha-topo-pad-v": `${ILHA_DESENHO.topoPadV}px`,
  "--ilha-topo-pad-h": `${ILHA_DESENHO.topoPadH}px`,
  "--ilha-topo-pad-esq-musica": `${ILHA_DESENHO.topoPadEsqMusica}px`,
  "--ilha-topo-pad-dir-musica": `${ILHA_DESENHO.topoPadDirMusica}px`,
  "--ilha-topo-gap": `${ILHA_DESENHO.topoGap}px`,
  "--ilha-topo-gap-musica": `${ILHA_DESENHO.topoGapMusica}px`,
  "--ilha-texto": `${ILHA_DESENHO.texto}px`,
  "--ilha-faixa-artista": `${ILHA_DESENHO.faixaArtista}px`,
  "--ilha-controle-largura": `${ILHA_DESENHO.controleLargura}px`,
  "--ilha-controle-altura": `${ILHA_DESENHO.controleAltura}px`,
  "--ilha-controles-pad-dir": `${ILHA_DESENHO.controlesPadDir}px`,
  "--ilha-face-altura": `${ILHA_DESENHO.faceAltura}px`,
  "--ilha-face-gap": `${ILHA_DESENHO.faceGap}px`,
  "--ilha-olho-largura": `${ILHA_DESENHO.olhoLargura}px`,
  "--ilha-olho-altura": `${ILHA_DESENHO.olhoAltura}px`,
  "--ilha-pupila": `${ILHA_DESENHO.pupila}px`,
  "--ilha-pupila-esq": `${ILHA_DESENHO.pupilaEsq}px`,
  "--ilha-pupila-topo": `${ILHA_DESENHO.pupilaTopo}px`,
  "--ilha-onda-largura": `${ILHA_DESENHO.ondaLargura}px`,
  "--ilha-onda-altura": `${ILHA_DESENHO.ondaAltura}px`,
  "--ilha-item-fundo": ILHA_DESENHO.itemFundo,
  "--ilha-item-raio": `${ILHA_DESENHO.itemRaio}px`,
  "--ilha-acao-fundo": ILHA_DESENHO.acaoFundo,
  "--ilha-acao-raio": `${ILHA_DESENHO.acaoRaio}px`,
  "--ilha-acao-altura": `${ILHA_DESENHO.acaoAltura}px`,
} as React.CSSProperties;

const PASSAGEM_MS = 7000;
const ARRASTO = 36;

/** A ilha no alto. Corrida, entrega e música ficam; mensagem, e-mail e banco passam e voltam. Arrastar para baixo abre a resposta. */
export function Ilha({ visual, musicaLigada, aoAbrirApp, aoMudarVisual }: { visual: Visual; musicaLigada: boolean; aoAbrirApp: (pacote: string) => void; aoMudarVisual?: (v: Visual) => void }) {
  const agora = useAgora(5000);
  const [liberada, setLiberada] = useState(true);
  const [avisosTodos, setAvisosTodos] = useState<AvisoDoAparelho[]>([]);
  const [musicaBruta, setMusica] = useState<Musica>({ tem: false });
  // o que a pessoa jogou para o lado: some da ilha até aparecer algo novo
  const [ocultos, setOcultos] = useState<string[]>([]);
  const [musicaFora, setMusicaFora] = useState<{ sig: string; tocando: boolean } | null>(null);
  const x0 = useRef(0);
  const [aberta, setAberta] = useState(false);
  const [editando, setEditando] = useState(false);
  const segurarIlha = usePressaoLonga(() => { if (aoMudarVisual) { setAberta(false); setEditando(true); } });
  const [passando, setPassando] = useState<string | null>(null);
  const estadosNovos = motor.nome !== "android";
  // Foco de 25 min na ilha: sobrevive ao colapso e a fechar/abrir (fica o fim guardado).
  const [focoFim, setFocoFim] = useState<number | null>(() => { try { const v = Number(localStorage.getItem("vspace.foco-fim")); return v > Date.now() ? v : null; } catch { return null; } });
  const [focoAgora, setFocoAgora] = useState(Date.now());
  useEffect(() => {
    if (!focoFim) return;
    const t = window.setInterval(() => setFocoAgora(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [focoFim]);
  const focoRestante = focoFim ? Math.max(0, (focoFim - focoAgora) / 1000) : 0;
  const focoAtivo = estadosNovos && !!focoFim && focoRestante > 0;
  const [alertaVisto, setAlertaVisto] = useState(true);
  const [focoTerminou, setFocoTerminou] = useState(false);
  useEffect(() => {
    if (focoFim && focoRestante <= 0) {
      setFocoFim(null); setFocoTerminou(true); setAlertaVisto(false);
      try { localStorage.removeItem("vspace.foco-fim"); } catch { /* sem armazenamento */ }
    }
  }, [focoFim, focoRestante]);
  const alternarFoco = () => {
    if (focoAtivo) { setFocoFim(null); try { localStorage.removeItem("vspace.foco-fim"); } catch { /* sem armazenamento */ } }
    else { const fim = Date.now() + 25 * 60_000; setFocoFim(fim); setFocoAgora(Date.now()); try { localStorage.setItem("vspace.foco-fim", String(fim)); } catch { /* sem armazenamento */ } }
  };
  // Cor derivada da capa: amostra a imagem e tinge a ilha (ondas, borda e brilho).
  const [corCapa, setCorCapa] = useState<string | null>(null);
  const capaAtual = musicaBruta.tem ? musicaBruta.capa : undefined;
  useEffect(() => {
    if (!estadosNovos || !capaAtual) { setCorCapa(null); return; }
    let vivo = true;
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement("canvas"); c.width = 24; c.height = 24;
        const x = c.getContext("2d"); if (!x) return;
        x.drawImage(img, 0, 0, 24, 24);
        if (vivo) setCorCapa(corMedia(x.getImageData(0, 0, 24, 24).data));
      } catch { if (vivo) setCorCapa(null); }
    };
    img.onerror = () => { if (vivo) setCorCapa(null); };
    img.src = capaAtual;
    return () => { vivo = false; };
  }, [capaAtual, estadosNovos]);
  // Alerta não visto: recado que chegou e a ilha ainda não foi aberta depois dele fica aceso.
  useEffect(() => { if (passando && !aberta) setAlertaVisto(false); }, [passando, aberta]);
  useEffect(() => { if (aberta) { setAlertaVisto(true); setFocoTerminou(false); } }, [aberta]);
  const [respondendo, setRespondendo] = useState<string | null>(null);
  const [rascunho, setRascunho] = useState("");
  const [retorno, setRetorno] = useState("");
  const vistos = useRef<Set<string> | null>(null);
  const y0 = useRef<number | null>(null);
  const arrastou = useRef(false);
  const geracao = useRef(0);
  const ler = useCallback(() => {
    const g = ++geracao.current;
    void motor.musicaPermitida().then((p) => {
      if (g !== geracao.current) return;
      setLiberada(p);
      if (!p) { setAvisosTodos([]); setMusica({ tem: false }); return; }
      if (visual.avisos) void motor.avisos().then((l) => {
        if (g !== geracao.current) return;
        const lista = l.filter((a) => tipoNaIlha(a));
        const marca = (a: AvisoDoAparelho) => `${a.id}|${a.titulo}|${a.texto}`;
        const recados = lista.filter((a) => tipoNaIlha(a) === "aviso");
        const novo = vistos.current && recados.find((a) => !vistos.current!.has(marca(a)));
        vistos.current = new Set(recados.map(marca));
        setAvisosTodos((antes) => {
          const nova = lista.slice(0, 20);
          const chave = (l: AvisoDoAparelho[]) => l.map((a) => `${a.id}|${a.titulo}|${a.texto}`).join("\n");
          return chave(antes) === chave(nova) ? antes : nova; // mesma leitura: sem re-render (era parte do piscar)
        });
        if (novo) setPassando(novo.id);
      }); else setAvisosTodos([]);
      if (musicaLigada) void motor.musica().then((m) => { if (g === geracao.current) setMusica((antes) => (antes.tem === m.tem && antes.titulo === m.titulo && antes.artista === m.artista && antes.tocando === m.tocando && antes.capa === m.capa ? antes : m)); }); else setMusica({ tem: false });
    });
  }, [visual.avisos, musicaLigada]);
  useEffect(() => {
    const ciclo = () => { if (!document.hidden) ler(); };
    ciclo(); const t = window.setInterval(ciclo, 2500);
    const pararApps = motor.aoMudarApps(ciclo);
    document.addEventListener("visibilitychange", ciclo);
    return () => { window.clearInterval(t); pararApps(); document.removeEventListener("visibilitychange", ciclo); };
  }, [ler]);
  useEffect(() => {
    if (!passando) return;
    const t = window.setTimeout(() => setPassando(null), PASSAGEM_MS);
    return () => window.clearTimeout(t);
  }, [passando]);
  useEffect(() => { if (!aberta) { setRespondendo(null); setRascunho(""); setRetorno(""); } }, [aberta]);
  useEffect(() => { const f = () => setAberta(false); window.addEventListener("vspace-fechar-ilha", f); return () => window.removeEventListener("vspace-fechar-ilha", f); }, []);

  const sigMusica = musicaBruta.tem ? `${musicaBruta.titulo}|${musicaBruta.artista}|${musicaBruta.app}` : "";
  // jogada para o lado tocando, só volta com outra faixa; jogada pausada, volta também quando voltar a tocar
  const musicaOculta = !!musicaFora && musicaFora.sig === sigMusica && (musicaFora.tocando || !musicaBruta.tocando);
  const musica: Musica = musicaOculta ? { tem: false } : musicaBruta;
  const avisos = avisosTodos.filter((a) => !ocultos.includes(a.id));
  useEffect(() => { if (musicaFora && (musicaFora.sig !== sigMusica || (!musicaFora.tocando && musicaBruta.tocando))) setMusicaFora(null); }, [sigMusica, musicaBruta.tocando, musicaFora]);
  useEffect(() => { setOcultos((o) => o.filter((id) => avisosTodos.some((a) => a.id === id))); }, [avisosTodos]);
  const recado = avisos.find((a) => a.id === passando);
  // histerese da corrida/entrega: o app republica a notificação a cada atualização e a leitura pode
  // pegar o vão (ou um texto que não classifica) — a ilha segura o andamento por 20 s em vez de piscar
  // para os olhinhos e voltar. Só some de vez quando o vão passa da graça ou a pessoa joga para o lado.
  const andamentoLido = avisos.find((a) => tipoNaIlha(a) === "andamento");
  const ultimoAndamento = useRef<{ aviso: AvisoDoAparelho; ate: number } | null>(null);
  if (andamentoLido) ultimoAndamento.current = { aviso: andamentoLido, ate: Date.now() + 20_000 };
  const andamento = andamentoLido ?? (ultimoAndamento.current && Date.now() < ultimoAndamento.current.ate && !ocultos.includes(ultimoAndamento.current.aviso.id) ? ultimoAndamento.current.aviso : undefined);
  const recados = avisos.filter((a) => tipoNaIlha(a) === "aviso");
  const principal = recado ?? andamento;
  const tocando = !principal && musica.tem;
  const parada = !principal && !musica.tem;
  const carro = principal && !recado ? veiculo(principal) : null;
  const oculto = (a: AvisoDoAparelho) => visual.sigilo ? "Conteúdo oculto" : a.texto;
  const texto = principal ? (visual.sigilo ? `${principal.app}: nova notificação` : `${principal.titulo || principal.app}${principal.texto ? ` · ${principal.texto}` : ""}`) : musica.tem ? musica.titulo || "Tocando" : "";

  const tirar = (id: string) => { setAvisosTodos((l) => l.filter((a) => a.id !== id)); if (respondendo === id) setRespondendo(null); };
  const dispensar = (id: string) => { tirar(id); void motor.dispensarAviso(id); };
  const lido = (a: AvisoDoAparelho) => { void motor.marcarLido(a.id).then((ok) => { if (ok) tirar(a.id); else setRetorno("Não consegui marcar como lido. Abra o app."); }); };
  const abrir = (a: AvisoDoAparelho) => { setAberta(false); void motor.abrirAviso(a.id).then((ok) => { if (!ok) aoAbrirApp(a.pacote); }); };
  const responder = (a: AvisoDoAparelho) => {
    setAberta(true); setPassando(null); setRetorno("");
    if (a.responder === "caixa") { setRespondendo(a.id); setRascunho(""); }
    else if (a.responder === "app") { setAberta(false); void motor.abrirResposta(a.id).then((ok) => { if (!ok) aoAbrirApp(a.pacote); }); }
  };
  const enviando = useRef(false);
  const enviar = (id: string) => {
    const t = rascunho.trim(); if (!t || enviando.current) return;
    enviando.current = true;
    void motor.responderAviso(id, t).then((ok) => {
      enviando.current = false;
      if (ok) { setRespondendo(null); setRascunho(""); setRetorno("Resposta enviada."); window.setTimeout(ler, 600); }
      else setRetorno("Não consegui enviar. Abra o app.");
    });
  };
  const jogarFora = (a?: AvisoDoAparelho) => {
    if (a) { if (tipoNaIlha(a) === "aviso") dispensar(a.id); else setOcultos((o) => [...o, a.id]); setPassando(null); }
    else if (musicaBruta.tem) setMusicaFora({ sig: sigMusica, tocando: !!musicaBruta.tocando });
  };
  // arrastar para baixo: abre a ilha e, se for um recado, já abre a resposta
  const puxar = (a?: AvisoDoAparelho) => ({
    onTouchStart: (e: React.TouchEvent) => { x0.current = e.touches[0]!.clientX; const rolada = (e.currentTarget.closest(".ilha-corpo")?.scrollTop ?? 0) > 0; y0.current = rolada ? null : e.touches[0]!.clientY; arrastou.current = false; },
    onTouchEnd: (e: React.TouchEvent) => {
      const y = y0.current; y0.current = null;
      const dx = e.changedTouches[0]!.clientX - x0.current;
      if (y !== null && dx > ARRASTO * 1.8 && dx > 1.5 * Math.abs(e.changedTouches[0]!.clientY - y)) {
        // arrastar para a direita: tira da ilha (música, corrida, recado), e ela volta ao normal
        arrastou.current = true; e.stopPropagation();
        const el = (e.currentTarget as HTMLElement).closest<HTMLElement>(".ilha-cartao, .ilha-musica, .ilha");
        if (el) { el.style.transition = "transform .18s ease-in, opacity .18s"; el.style.transform = "translateX(110%)"; el.style.opacity = "0"; }
        window.setTimeout(() => { if (el) { el.style.transition = "none"; el.style.transform = ""; el.style.opacity = ""; } jogarFora(a); }, 180);
        return;
      }
      if (y === null || e.changedTouches[0]!.clientY - y < ARRASTO) return;
      arrastou.current = true; e.stopPropagation();
      if (a && tipoNaIlha(a) === "aviso") responder(a); else setAberta(true);
    },
  });
  const comando = (a: "pausar" | "tocar" | "proxima" | "anterior") => { void motor.musicaComando(a).then(() => window.setTimeout(ler, 250)).catch(() => undefined); };
  const controles = (tam: number) => (
    <>
      <button type="button" aria-label="Faixa anterior" onClick={() => comando("anterior")}><Icone nome="anterior" tam={tam} /></button>
      <button type="button" aria-label={musica.tocando ? "Pausar" : "Tocar"} onClick={() => comando(musica.tocando ? "pausar" : "tocar")}><Icone nome={musica.tocando ? "pausar" : "tocar"} tam={tam} /></button>
      <button type="button" aria-label="Próxima faixa" onClick={() => comando("proxima")}><Icone nome="proxima" tam={tam} /></button>
    </>
  );
  const estadoBase = recado ? "recado" : carro ? "corrida" : tocando ? "musica" : parada ? "parada" : "andamento";
  const estadoNovo = estadoDaIlha({ recado: !!recado, andamento: !!andamento && !recado, musica: tocando, foco: focoAtivo, naoVistos: alertaVisto ? 0 : recados.length + (focoTerminou ? 1 : 0) });
  const estado = estadosNovos && !carro ? (estadoNovo === "repouso" ? "parada" : estadoNovo) : estadoBase;

  return (
    <>
      {aberta && <button type="button" className="ilha-fora" aria-label="Fechar a ilha" onClick={() => setAberta(false)} />}
      <section className={`ilha ${visual.forma === "Notch" ? "notch" : ""} ${aberta ? "aberta" : ""}`} data-estado={estado} aria-label="Ilha" style={corCapa && tocando ? { ...varsDaIlha, "--ilha-cor": corCapa } as React.CSSProperties : varsDaIlha}>
        <div className="ilha-barra" {...puxar(principal)}>
          <button type="button" className="ilha-topo" data-parada={parada}
            aria-label={`Ilha: ${focoAtivo ? `foco, faltam ${relogioDoFoco(focoRestante)}` : texto || (recados.length ? `${recados.length} não lidas` : "nada acontecendo")}. Enter abre; segure para personalizar`} aria-expanded={aberta}
            onPointerDown={segurarIlha.onPointerDown} onPointerMove={segurarIlha.onPointerMove} onPointerUp={segurarIlha.onPointerUp} onPointerLeave={segurarIlha.onPointerLeave} onPointerCancel={segurarIlha.onPointerCancel} onContextMenu={segurarIlha.onContextMenu}
            onClick={() => {
              if (segurarIlha.foiLongo()) return;
              if (arrastou.current) { arrastou.current = false; return; }
              setAberta((v) => !v);
            }}>
            <Rosto face={visual.face} viva={!!(musica.tem && musica.tocando)} livre={parada && !aberta} />
            {tocando && <span className="ilha-texto ilha-faixa"><b>{texto}</b><small>{musica.artista || musica.app}</small></span>}
            {!parada && !tocando && <span className="ilha-texto">{texto}</span>}
            {focoAtivo && !principal && <span className="ilha-texto ilha-foco"><b>Foco</b><small className="num">{relogioDoFoco(focoRestante)}</small></span>}
            {focoTerminou && parada && <span className="ilha-texto ilha-foco"><b>Foco terminou</b><small>25 minutos completos</small></span>}
            {!tocando && (!parada || visual.face === "Nenhum") && <span className="ilha-fim num">{agora.toLocaleTimeString(localeIdioma(), { hour: "2-digit", minute: "2-digit" })}</span>}
            {!aberta && !recado && recados.length > 0 && <span className="ilha-conta num">{recados.length}</span>}
            {carro && <Carrinho tipo={carro} />}
          </button>
          {tocando && !aberta && <span className="ilha-controles">{controles(ILHA_DESENHO.controleIcone)}</span>}
        </div>
        {aberta && (
          <div className="ilha-corpo">
            {musica.tem && (
              <div className="ilha-item ilha-musica" {...puxar()}>
                <span className="ilha-txt"><b>{musica.titulo || "Sem título"}</b><small>{[musica.artista, musica.app].filter(Boolean).join(" · ")}</small></span>
                {controles(20)}
              </div>
            )}
            {avisos.map((a) => {
              const eRecado = tipoNaIlha(a) === "aviso";
              return (
                <div key={a.id} className="ilha-cartao" {...puxar(a)}>
                  <div className="ilha-item">
                    <button type="button" className="ilha-txt" onClick={() => { if (arrastou.current) { arrastou.current = false; return; } abrir(a); }}>
                      <b>{visual.sigilo ? a.app : a.titulo || a.app}</b><small>{visual.sigilo ? oculto(a) : [a.app, a.texto].filter(Boolean).join(" · ")}</small>
                    </button>
                    {!a.fixo && <button type="button" aria-label={`Dispensar ${a.titulo || a.app}`} onClick={() => dispensar(a.id)}><Icone nome="fechar" tam={18} /></button>}
                  </div>
                  {eRecado && (a.responder || a.podeLer) && respondendo !== a.id && (
                    <div className="ilha-acoes">
                      {a.responder && <button type="button" onClick={() => responder(a)}>Responder</button>}
                      {a.podeLer && <button type="button" onClick={() => lido(a)}>Marcar como lido</button>}
                    </div>
                  )}
                  {respondendo === a.id && (
                    <form className="ilha-resposta" onSubmit={(e) => { e.preventDefault(); enviar(a.id); }}>
                      <input autoFocus aria-label={`Responder ${a.titulo || a.app}`} placeholder="Sua resposta" maxLength={1000} enterKeyHint="send" value={rascunho} onChange={(e) => setRascunho(e.target.value)} />
                      <button type="submit" disabled={!rascunho.trim()}>Enviar</button>
                    </form>
                  )}
                </div>
              );
            })}
            {estadosNovos && (
              <div className="ilha-item ilha-foco-item">
                <span className="ilha-txt"><b>{focoAtivo ? `Foco · ${relogioDoFoco(focoRestante)}` : "Foco de 25 minutos"}</b><small>{focoAtivo ? "A contagem fica na ilha, mesmo fechada." : "Um toque e a ilha guarda o tempo para você."}</small></span>
                <button type="button" className="ilha-foco-botao" onClick={alternarFoco}>{focoAtivo ? "Parar" : "Começar"}</button>
              </div>
            )}
            {retorno && <p className="ilha-vazia" role="status">{retorno}</p>}
            {!liberada && (motor.nome === "desktop"
              ? <p className="ilha-vazia">No computador, a ilha mostra o foco e o relógio. Música e notificações do sistema chegam numa próxima versão.</p>
              : <button type="button" className="ilha-item ilha-liberar" onClick={() => void motor.pedirMusica()}>Liberar o acesso às notificações</button>)}
            {aoMudarVisual && <button type="button" className="ilha-item ilha-liberar" onClick={() => { setAberta(false); setEditando(true); }}>Personalizar a ilha</button>}
            {liberada && !avisos.length && !musica.tem && <p className="ilha-vazia">Nada acontecendo agora.</p>}
          </div>
        )}
      </section>
      {editando && aoMudarVisual && <EditorIlha visual={visual} aoMudar={aoMudarVisual} aoFechar={() => setEditando(false)} />}
    </>
  );
}

/**
 * Editor da ilha (segurar a ilha, igual ao relógio e aos widgets): as mesmas opções do
 * Estúdio › Visual › Ilha, com prévia viva — cada toque vale na hora.
 */
function EditorIlha({ visual, aoMudar, aoFechar }: { visual: Visual; aoMudar: (v: Visual) => void; aoFechar: () => void }) {
  const mudar = (parte: Partial<Visual>) => aoMudar({ ...visual, ...parte });
  // widget real de outro app é desenhado por cima da tela web: some enquanto o editor está aberto
  useEffect(() => { ocultarExternos(true, "editor-ilha"); return () => ocultarExternos(false, "editor-ilha"); }, []);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") aoFechar(); };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [aoFechar]);
  const opcao = (titulo: string, texto: string, ligado: boolean, aoTrocar: (v: boolean) => void) => (
    <div className="relogio-editor-opcao">
      <span><strong>{titulo}</strong><small>{texto}</small></span>
      <Interruptor rotulo={titulo} ligado={ligado} aoMudar={aoTrocar} />
    </div>
  );
  const escolhas = <T extends string>(rotulo: string, valor: T, opcoes: readonly T[], aoTrocar: (v: T) => void) => (
    <div className="ilha-editor-escolhas" role="group" aria-label={rotulo}>
      {opcoes.map((o) => <button key={o} type="button" className="busca-chip" aria-pressed={valor === o} onClick={() => aoTrocar(o)}>{o}</button>)}
    </div>
  );
  return (
    <div className="relogio-editor-fundo" onClick={aoFechar}>
      <div className="relogio-editor" role="dialog" aria-modal="true" aria-label="Personalizar a ilha" onClick={(e) => e.stopPropagation()}>
        <span className="widget-acoes-alca" aria-hidden />
        <div className="relogio-editor-topo">
          <span className="relogio-editor-icone" aria-hidden><Icone nome="celular" tam={22} /></span>
          <span className="relogio-editor-titulo"><strong>Personalizar a ilha</strong><small>Cada escolha vale na hora, sem sair daqui.</small></span>
          <button type="button" className="botao-pronto" onClick={aoFechar}><Icone nome="ok" tam={18} /><span>Pronto</span></button>
        </div>
        <div className="relogio-editor-previa ilha-editor-previa" aria-hidden>
          <section className={`ilha ${visual.forma === "Notch" ? "notch" : ""}`} data-estado="parada" style={varsDaIlha}>
            <div className="ilha-barra"><span className="ilha-topo" data-parada="true"><Rosto face={visual.face} viva={false} livre={false} />{visual.face === "Nenhum" && <span className="ilha-fim num">09:41</span>}</span></div>
          </section>
        </div>
        <section className="relogio-editor-secao">
          <h3>Formato</h3>
          {escolhas("Formato da ilha", visual.forma, ["Pílula", "Notch"] as const, (forma) => mudar({ forma }))}
        </section>
        <section className="relogio-editor-secao">
          <h3>Carinha</h3>
          {escolhas("Carinha da ilha", visual.face, FACES, (face) => mudar({ face }))}
        </section>
        <section className="relogio-editor-secao">
          <h3>Opções</h3>
          <div className="ilha-editor-opcoes">
            {motor.nome === "android" && opcao("Ilha por cima dos outros apps", "Só aparece quando chega notificação ou atividade nova, mostra e some. Fixa, só na tela inicial.", visual.ilhaFora, (ilhaFora) => { mudar({ ilhaFora }); if (ilhaFora) void motor.sobreporPermitido().then((ok) => { if (!ok) void motor.pedirSobrepor(); }); })}
            {motor.nome === "android" && opcao("Barra de notificações preta", "Pinta a barra de cima de preto e encaixa a ilha nela, como no recorte da câmera.", visual.barraPreta, (barraPreta) => mudar({ barraPreta }))}
            {motor.nome === "android" && opcao("Notificações na ilha", "Corridas e entregas ficam fixas. Mensagens, e-mail e banco passam e a ilha volta.", visual.avisos, (avisos) => mudar({ avisos }))}
            {motor.nome === "android" && opcao("Esconder o conteúdo", "Mostra só o nome do app.", visual.sigilo, (sigilo) => mudar({ sigilo }))}
          </div>
        </section>
      </div>
    </div>
  );
}
