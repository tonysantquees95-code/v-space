import { useCallback, useEffect, useRef, useState } from "react";
import { Icone } from "../icones";
import { motor, type AvisoDoAparelho, type Musica } from "../motor";
import type { Visual } from "../visual.ts";
import { tipoNaIlha, veiculo, toqueNaIlha, cancelaSegurar, SEGURAR_MARVIN_MS } from "../ilha.ts";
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

/** O M orbital do Marvin em âmbar: a marca da super ilha (mesma identidade do app dele). */
function MarcaMarvin({ tam = 28 }: { tam?: number }) {
  return (
    <span className="marvin-marca" style={{ width: tam, height: tam }} aria-hidden>
      <svg viewBox="0 0 40 40" width={tam} height={tam}>
        <ellipse cx="20" cy="20" rx="17" ry="7.5" fill="none" stroke="#f5b544" strokeWidth="1.6" opacity=".85" transform="rotate(-18 20 20)" />
        <circle cx="20" cy="20" r="10.5" fill="#1a1206" stroke="#f5b544" strokeWidth="1.4" />
        <path d="M14.5 25.5v-11l5.5 6 5.5-6v11" fill="none" stroke="#ffd88a" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="34.5" cy="14.5" r="2.2" fill="#f5b544" />
      </svg>
    </span>
  );
}

const PASSAGEM_MS = 7000;
const ARRASTO = 36;

/** A ilha no alto. Corrida, entrega e música ficam; mensagem, e-mail e banco passam e voltam. Arrastar para baixo abre a resposta. */
export function Ilha({ visual, musicaLigada, aoAbrirApp }: { visual: Visual; musicaLigada: boolean; aoAbrirApp: (pacote: string) => void }) {
  const agora = useAgora(5000);
  const [liberada, setLiberada] = useState(true);
  const [avisosTodos, setAvisosTodos] = useState<AvisoDoAparelho[]>([]);
  const [musicaBruta, setMusica] = useState<Musica>({ tem: false });
  // o que a pessoa jogou para o lado: some da ilha até aparecer algo novo
  const [ocultos, setOcultos] = useState<string[]>([]);
  const [musicaFora, setMusicaFora] = useState<{ sig: string; tocando: boolean } | null>(null);
  const x0 = useRef(0);
  const [aberta, setAberta] = useState(false);
  const [passando, setPassando] = useState<string | null>(null);
  const [respondendo, setRespondendo] = useState<string | null>(null);
  const [rascunho, setRascunho] = useState("");
  const [retorno, setRetorno] = useState("");
  const [marvin, setMarvin] = useState(false);
  const [segurando, setSegurando] = useState(false);
  const [ouvindo, setOuvindo] = useState(false);
  const segurarTimer = useRef(0);
  const segurou = useRef(false);
  const dedo = useRef<{ x: number; y: number } | null>(null);
  const vistos = useRef<Set<string> | null>(null);
  const y0 = useRef<number | null>(null);
  const arrastou = useRef(false);
  const ler = useCallback(() => {
    void motor.marvinInstalado().then(setMarvin).catch(() => setMarvin(false));
    void motor.musicaPermitida().then((p) => {
      setLiberada(p);
      if (!p) { setAvisosTodos([]); setMusica({ tem: false }); return; }
      if (visual.avisos) void motor.avisos().then((l) => {
        const lista = l.filter((a) => tipoNaIlha(a));
        const marca = (a: AvisoDoAparelho) => `${a.id}|${a.titulo}|${a.texto}`;
        const recados = lista.filter((a) => tipoNaIlha(a) === "aviso");
        const novo = vistos.current && recados.find((a) => !vistos.current!.has(marca(a)));
        vistos.current = new Set(recados.map(marca));
        setAvisosTodos(lista.slice(0, 20));
        if (novo) setPassando(novo.id);
      }); else setAvisosTodos([]);
      if (musicaLigada) void motor.musica().then(setMusica); else setMusica({ tem: false });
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

  const sigMusica = musicaBruta.tem ? `${musicaBruta.titulo}|${musicaBruta.artista}|${musicaBruta.app}` : "";
  // jogada para o lado tocando, só volta com outra faixa; jogada pausada, volta também quando voltar a tocar
  const musicaOculta = !!musicaFora && musicaFora.sig === sigMusica && (musicaFora.tocando || !musicaBruta.tocando);
  const musica: Musica = musicaOculta ? { tem: false } : musicaBruta;
  const avisos = avisosTodos.filter((a) => !ocultos.includes(a.id));
  useEffect(() => { if (musicaFora && (musicaFora.sig !== sigMusica || (!musicaFora.tocando && musicaBruta.tocando))) setMusicaFora(null); }, [sigMusica, musicaBruta.tocando, musicaFora]);
  useEffect(() => { setOcultos((o) => o.filter((id) => avisosTodos.some((a) => a.id === id))); }, [avisosTodos]);
  const recado = avisos.find((a) => a.id === passando);
  const andamento = avisos.find((a) => tipoNaIlha(a) === "andamento");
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
  const enviar = (id: string) => {
    const t = rascunho.trim(); if (!t) return;
    void motor.responderAviso(id, t).then((ok) => {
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
  // Super ilha: só ABRE o Marvin (janela ou já ouvindo). Nunca manda texto/comando — quem ouve/confirma/executa é ele.
  const abrirMarvin = useCallback((jaOuvindo: boolean) => {
    setAberta(false);
    if (jaOuvindo) { setOuvindo(true); window.setTimeout(() => setOuvindo(false), 1600); }
    void motor.abrirMarvin(jaOuvindo).then((ok) => { if (!ok) { setMarvin(false); setOuvindo(false); } });
  }, []);
  const pararSegurar = () => { window.clearTimeout(segurarTimer.current); setSegurando(false); dedo.current = null; };
  useEffect(() => () => window.clearTimeout(segurarTimer.current), []);
  // Segurar ~800ms parado = Marvin já ouvindo, com barra de progresso. Arrastar cancela (puxar p/ baixo e jogar p/ direita seguem mandando).
  const gestosMarvin = marvin && !aberta ? {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      dedo.current = { x: e.clientX, y: e.clientY }; segurou.current = false; setSegurando(true);
      window.clearTimeout(segurarTimer.current);
      segurarTimer.current = window.setTimeout(() => {
        segurou.current = true; setSegurando(false); dedo.current = null;
        try { navigator.vibrate?.(18); } catch { /* sem vibração */ }
        abrirMarvin(true);
      }, SEGURAR_MARVIN_MS);
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (dedo.current && cancelaSegurar(e.clientX - dedo.current.x, e.clientY - dedo.current.y)) pararSegurar();
    },
    onPointerUp: pararSegurar,
    onPointerCancel: pararSegurar,
    onPointerLeave: pararSegurar,
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  } : {};
  const comando = (a: "pausar" | "tocar" | "proxima" | "anterior") => { void motor.musicaComando(a).then(() => window.setTimeout(ler, 250)).catch(() => undefined); };
  const controles = (tam: number) => (
    <>
      <button type="button" aria-label="Faixa anterior" onClick={() => comando("anterior")}><Icone nome="anterior" tam={tam} /></button>
      <button type="button" aria-label={musica.tocando ? "Pausar" : "Tocar"} onClick={() => comando(musica.tocando ? "pausar" : "tocar")}><Icone nome={musica.tocando ? "pausar" : "tocar"} tam={tam} /></button>
      <button type="button" aria-label="Próxima faixa" onClick={() => comando("proxima")}><Icone nome="proxima" tam={tam} /></button>
    </>
  );
  const estado = recado ? "recado" : carro ? "corrida" : tocando ? "musica" : parada ? "parada" : "andamento";

  return (
    <>
      {aberta && <button type="button" className="ilha-fora" aria-label="Fechar a ilha" onClick={() => setAberta(false)} />}
      <section className={`ilha ${visual.forma === "Notch" ? "notch" : ""} ${aberta ? "aberta" : ""} ${marvin ? "super" : ""} ${segurando ? "segurando" : ""} ${ouvindo ? "ouvindo" : ""}`} data-estado={estado} data-marvin={marvin || undefined} aria-label={marvin ? "Super ilha do Marvin" : "Ilha"}>
        <div className="ilha-barra" {...puxar(principal)}>
          <button type="button" className="ilha-topo" data-parada={parada} {...gestosMarvin}
            aria-label={marvin && parada && !aberta ? "Super ilha: toque para abrir o Marvin, segure para falar com ele" : parada ? (recados.length ? `Ilha, ${recados.length} não lidas` : "Ilha, nada acontecendo") : undefined} aria-expanded={aberta}
            onClick={() => {
              if (arrastou.current) { arrastou.current = false; return; }
              if (segurou.current) { segurou.current = false; return; }
              if (toqueNaIlha({ marvin, parada, aberta }) === "marvin") abrirMarvin(false);
              else setAberta((v) => !v);
            }}>
            {marvin && <MarcaMarvin tam={parada && !aberta ? 32 : 26} />}
            {marvin && parada && !aberta
              ? <span className="ilha-marvin-txt"><b>{ouvindo ? "Marvin ouvindo…" : segurando ? "Segure… já vou ouvir" : "Marvin"}</b><small>{ouvindo ? "Pode falar" : segurando ? "Solte para cancelar" : "Toque abre · segure para falar"}</small></span>
              : marvin ? null : <Rosto face={visual.face} viva={!!(musica.tem && musica.tocando)} livre={parada && !aberta} />}
            {tocando && <span className="ilha-texto ilha-faixa"><b>{texto}</b><small>{musica.artista || musica.app}</small></span>}
            {!parada && !tocando && <span className="ilha-texto">{texto}</span>}
            {!tocando && !(marvin && parada && !aberta) && (!parada || visual.face === "Nenhum") && <span className="ilha-fim num">{agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</span>}
            {!aberta && !recado && recados.length > 0 && <span className="ilha-conta num">{recados.length}</span>}
            {carro && <Carrinho tipo={carro} />}
          </button>
          {tocando && !aberta && <span className="ilha-controles">{controles(18)}</span>}
          {segurando && <span className="ilha-progresso" aria-hidden><i /></span>}
        </div>
        {aberta && (
          <div className="ilha-corpo">
            {marvin && (
              <div className="ilha-marvin">
                <button type="button" className="ilha-marvin-abrir" onClick={() => abrirMarvin(false)}>
                  <MarcaMarvin tam={38} />
                  <span className="ilha-txt"><b>Falar com o Marvin</b><small>Abre a janela dele · segurar a ilha abre já ouvindo</small></span>
                </button>
                <button type="button" className="ilha-marvin-ouvir" aria-label="Abrir o Marvin já ouvindo" onClick={() => abrirMarvin(true)}>
                  <span className="marvin-ondas" aria-hidden><i /><i /><i /><i /></span>
                  <span>Ouvir agora</span>
                </button>
              </div>
            )}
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
            {retorno && <p className="ilha-vazia" role="status">{retorno}</p>}
            {!liberada && <button type="button" className="ilha-item ilha-liberar" onClick={() => void motor.pedirMusica()}>Liberar o acesso às notificações</button>}
            {liberada && !avisos.length && !musica.tem && !marvin && <p className="ilha-vazia">Nada acontecendo agora.</p>}
          </div>
        )}
      </section>
    </>
  );
}
