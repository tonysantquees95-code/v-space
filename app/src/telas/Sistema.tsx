import { useCallback, useEffect, useRef, useState } from "react";
import type { Banco, MusicaOpc, Widget } from "../dados.ts";
import { Icone } from "../icones";
import { motor, type Musica, type Sistema } from "../motor";
import { buscarClima, type Bateria, type Clima } from "../widgets";

/** Roda `f` agora e a cada `ms` enquanto a tela está visível (poupa bateria). */
function useSondagem(f: () => void, ms: number, ligado = true) {
  useEffect(() => {
    if (!ligado) return;
    let t = 0;
    const ciclo = () => { if (!document.hidden) f(); };
    ciclo(); t = window.setInterval(ciclo, ms);
    const volta = () => { if (!document.hidden) f(); };
    document.addEventListener("visibilitychange", volta);
    return () => { window.clearInterval(t); document.removeEventListener("visibilitychange", volta); };
  }, [f, ms, ligado]);
}

/** Mini-player: o que está tocando (Deezer, YouTube Music, Spotify…), com voltar, pausar e avançar. Aparece entre os widgets e os favoritos. */
export function MiniPlayer({ ligado, aoAbrirApp, opc = { largura: "1/1", alinhar: "esquerda", anterior: true, capa: true } }: { ligado: boolean; aoAbrirApp: (pacote: string) => void; opc?: MusicaOpc }) {
  const [m, setM] = useState<Musica>({ tem: false });
  const ler = useCallback(() => { void motor.musicaPermitida().then((p) => (p ? motor.musica() : { tem: false })).then(setM); }, []);
  useSondagem(ler, 2500, ligado);
  // arrastar para o lado tira o player da tela inicial (igual à ilha), sem fechar o app de música:
  // dispensado pausado, ele volta quando a música voltar a tocar ou trocar a faixa
  const [fora, setFora] = useState<{ sig: string; tocando: boolean } | null>(null);
  const [dx, setDx] = useState(0);
  const arrasto = useRef<{ x: number; y: number; id: number } | null>(null);
  const sig = m.tem ? `${m.titulo}|${m.artista}|${m.app}` : "";
  useEffect(() => { if (fora && (fora.sig !== sig || (!fora.tocando && m.tocando))) setFora(null); }, [sig, m.tocando, fora]);
  if (!ligado || !m.tem) return null;
  if (fora && fora.sig === sig && (fora.tocando || !m.tocando)) return null;
  const dispensar = () => setFora({ sig, tocando: !!m.tocando });
  const gestos = {
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => { if (e.button > 0) return; arrasto.current = { x: e.clientX, y: e.clientY, id: e.pointerId }; },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      const a = arrasto.current; if (!a || e.pointerId !== a.id) return;
      const ddx = e.clientX - a.x, ddy = e.clientY - a.y;
      if (Math.abs(ddx) > 12 && Math.abs(ddx) > 1.5 * Math.abs(ddy)) { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* sem captura */ } setDx(ddx); }
    },
    onPointerUp: (e: React.PointerEvent<HTMLElement>) => {
      const a = arrasto.current; arrasto.current = null;
      const ddx = a ? e.clientX - a.x : 0;
      setDx(0);
      if (Math.abs(ddx) > 72) dispensar();
    },
    onPointerCancel: () => { arrasto.current = null; setDx(0); },
  };
  const cmd = (a: "pausar" | "tocar" | "proxima" | "anterior") => { void motor.musicaComando(a).then(() => window.setTimeout(ler, 250)).catch(() => undefined); };
  return (
    <section className="player" aria-label="Tocando agora. Arraste para o lado para tirar da tela inicial" data-largura={opc.largura} data-alinhar={opc.alinhar} data-arrastando={dx !== 0}
      style={dx ? { transform: `translateX(${dx}px)`, opacity: Math.max(0.25, 1 - Math.abs(dx) / 260) } : undefined} {...gestos}>
      {opc.capa && <button type="button" className="player-capa" aria-label={`Abrir ${m.app ?? "o app de música"}`} onClick={() => m.pacote && aoAbrirApp(m.pacote)}>
        {m.capa ? <img src={m.capa} alt="" draggable={false} /> : <Icone nome="nota" tam={26} />}
      </button>}
      <div className="player-texto"><div className="player-titulo">{m.titulo || "Sem título"}</div><div className="player-sub">{[m.artista, m.app].filter(Boolean).join(" · ")}</div></div>
      <div className="player-botoes">
        {opc.anterior && <button type="button" aria-label="Faixa anterior" onClick={() => cmd("anterior")}><Icone nome="anterior" tam={22} /></button>}
        <button type="button" aria-label={m.tocando ? "Pausar" : "Tocar"} className="player-principal" onClick={() => cmd(m.tocando ? "pausar" : "tocar")}><Icone nome={m.tocando ? "pausar" : "tocar"} tam={22} /></button>
        <button type="button" aria-label="Próxima faixa" onClick={() => cmd("proxima")}><Icone nome="proxima" tam={22} /></button>
        <button type="button" aria-label="Tirar o player da tela inicial" title="Tirar da tela inicial (volta quando tocar de novo)" onClick={dispensar}><Icone nome="fechar" tam={18} /></button>
      </div>
    </section>
  );
}

/** Faixa de atalhos do canto: bateria, Wi-Fi, rede móvel, temperatura e volume. Cada um abre a tela certa do sistema. */
export function FaixaAtalhos({ banco, widgets, vertical = false }: { banco: Banco; widgets: Widget[]; vertical?: boolean }) {
  const [bat, setBat] = useState<Bateria | null>(null);
  const [sis, setSis] = useState<Sistema | null>(null);
  const [clima, setClima] = useState<Clima | null>(null);
  const lugar = widgets.find((w) => w.tipo === "clima" && w.lat !== undefined && w.lon !== undefined);
  const ler = useCallback(() => { void motor.bateria().then(setBat); void motor.sistema().then(setSis); }, []);
  useSondagem(ler, 8000, banco.faixa);
  useEffect(() => {
    if (!banco.faixa || !lugar || lugar.lat === undefined || lugar.lon === undefined) { setClima(null); return; }
    let vivo = true;
    void buscarClima(lugar.lat, lugar.lon).then((c) => { if (vivo) setClima(c); }).catch(() => undefined);
    return () => { vivo = false; };
  }, [banco.faixa, lugar?.lat, lugar?.lon]);
  if (!banco.faixa) return null;
  const nivel = bat?.nivel ?? 0;
  const anel = 2 * Math.PI * 16;
  return (
    <nav className={vertical ? "atalhos atalhos-v" : "atalhos"} aria-label="Atalhos do aparelho">
      {motor.nome === "android" && <button type="button" className="atalho" aria-label={`Bateria ${nivel}%`} onClick={() => void motor.abrirAjuste("bateria")}>
        <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden><circle cx="20" cy="20" r="16" fill="none" stroke="#ffffff33" strokeWidth="3" /><circle cx="20" cy="20" r="16" fill="none" stroke={nivel <= 20 ? "#fb7185" : "var(--color-neon)"} strokeWidth="3" strokeLinecap="round" strokeDasharray={`${(anel * nivel) / 100} ${anel}`} transform="rotate(-90 20 20)" /></svg>
        <span className="atalho-num num">{bat ? nivel : "–"}</span>
      </button>}
      <button type="button" className="atalho" aria-label={sis?.wifi ? "Wi-Fi conectado, abrir ajustes" : "Wi-Fi desligado, abrir ajustes"} data-off={sis ? !sis.wifi : false} onClick={() => void motor.abrirAjuste("wifi")}><Icone nome="wifi" tam={24} /></button>
      {motor.nome === "android" && <button type="button" className="atalho" aria-label={sis?.movel ? "Rede móvel conectada, abrir ajustes" : "Sem rede móvel, abrir ajustes"} data-off={sis ? !sis.movel : false} onClick={() => void motor.abrirAjuste("rede")}><Icone nome="sinal" tam={24} /></button>}
      {clima && <div className="atalho atalho-clima" role="img" aria-label={`Temperatura em ${lugar?.cidade ?? ""}: ${clima.temp} graus`}><span className="num">{clima.temp}°</span></div>}
      {motor.nome === "android" && <button type="button" className="atalho" aria-label={`Volume ${sis?.volume ?? 0}%, abrir controle`} onClick={() => void motor.mostrarVolume()}><Icone nome="volume" tam={22} /><span className="atalho-num num">{sis?.volume ?? 0}</span></button>}
    </nav>
  );
}
