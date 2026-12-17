import { useCallback, useEffect, useRef, useState } from "react";
import { Icone } from "../icones";
import { motor, type AvisoDoAparelho, type Musica } from "../motor";
import type { Visual } from "../visual.ts";
import { vaiParaIlha } from "../ilha.ts";
import { useAgora } from "./Relogio";

function Rosto({ face, viva }: { face: Visual["face"]; viva: boolean }) {
  if (face === "Nenhum") return null;
  const ondas = (n: number) => Array.from({ length: n }, (_, i) => <i key={i} className="onda" style={{ animationDelay: `-${(i * 0.23) % 1.1}s` }} />);
  return (
    <span className={`face ${face === "Redondos" ? "redondo" : face === "Gatinho" ? "gato" : face === "Visor" ? "visor" : ""} ${viva ? "viva" : ""}`} aria-hidden>
      {face === "Ondas" ? ondas(6) : <><i className="olho" /><i className="olho" />{viva && ondas(3)}</>}
    </span>
  );
}

/** A ilha no alto: o que está tocando e as notificações. Toque abre; na notificação, toque abre o app e arrastar para o lado dispensa. */
export function Ilha({ visual, musicaLigada, aoAbrirApp }: { visual: Visual; musicaLigada: boolean; aoAbrirApp: (pacote: string) => void }) {
  const agora = useAgora(5000);
  const [liberada, setLiberada] = useState(true);
  const [avisos, setAvisos] = useState<AvisoDoAparelho[]>([]);
  const [musica, setMusica] = useState<Musica>({ tem: false });
  const [aberta, setAberta] = useState(false);
  const x0 = useRef<number | null>(null);
  const ler = useCallback(() => {
    void motor.musicaPermitida().then((p) => {
      setLiberada(p);
      if (!p) { setAvisos([]); setMusica({ tem: false }); return; }
      if (visual.avisos) void motor.avisos().then((l) => setAvisos(l.filter(vaiParaIlha).slice(0, 20))); else setAvisos([]);
      if (musicaLigada) void motor.musica().then(setMusica); else setMusica({ tem: false });
    });
  }, [visual.avisos, musicaLigada]);
  useEffect(() => {
    const ciclo = () => { if (!document.hidden) ler(); };
    ciclo(); const t = window.setInterval(ciclo, 2500);
    document.addEventListener("visibilitychange", ciclo);
    return () => { window.clearInterval(t); document.removeEventListener("visibilitychange", ciclo); };
  }, [ler]);

  const novo = avisos[0];
  const texto = novo ? (visual.sigilo ? `${novo.app}: nova notificação` : `${novo.titulo || novo.app}${novo.texto ? ` · ${novo.texto}` : ""}`) : musica.tem ? musica.titulo || "Tocando" : "";
  const parada = !novo && !musica.tem;
  const dispensar = (id: string) => { setAvisos((l) => l.filter((a) => a.id !== id)); void motor.dispensarAviso(id); };
  const comando = (a: "pausar" | "tocar" | "proxima" | "anterior") => { void motor.musicaComando(a).then(() => window.setTimeout(ler, 250)).catch(() => undefined); };
  return (
    <>
      {aberta && <button type="button" className="ilha-fora" aria-label="Fechar a ilha" onClick={() => setAberta(false)} />}
      <section className={`ilha ${visual.forma === "Notch" ? "notch" : ""} ${aberta ? "aberta" : ""}`} aria-label="Ilha">
        <button type="button" className="ilha-topo" data-parada={parada} aria-label={parada ? "Ilha, nada acontecendo" : undefined} aria-expanded={aberta} onClick={() => setAberta((v) => !v)}>
          <Rosto face={visual.face} viva={!!(musica.tem && musica.tocando)} />
          {!parada && <span className="ilha-texto">{texto}</span>}
          {(!parada || visual.face === "Nenhum") && <span className="ilha-fim num">{avisos.length > 1 ? `${avisos.length} novas` : agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</span>}
        </button>
        {aberta && (
          <div className="ilha-corpo">
            {musica.tem && (
              <div className="ilha-item ilha-musica">
                <span className="ilha-txt"><b>{musica.titulo || "Sem título"}</b><small>{[musica.artista, musica.app].filter(Boolean).join(" · ")}</small></span>
                <button type="button" aria-label="Faixa anterior" onClick={() => comando("anterior")}><Icone nome="anterior" tam={20} /></button>
                <button type="button" aria-label={musica.tocando ? "Pausar" : "Tocar"} onClick={() => comando(musica.tocando ? "pausar" : "tocar")}><Icone nome={musica.tocando ? "pausar" : "tocar"} tam={20} /></button>
                <button type="button" aria-label="Próxima faixa" onClick={() => comando("proxima")}><Icone nome="proxima" tam={20} /></button>
              </div>
            )}
            {avisos.map((a) => (
              <div key={a.id} className="ilha-item" onTouchStart={(e) => { x0.current = e.touches[0]!.clientX; }}
                onTouchEnd={(e) => { const x = x0.current; x0.current = null; if (!a.fixo && x !== null && Math.abs(e.changedTouches[0]!.clientX - x) > 80) dispensar(a.id); }}>
                <button type="button" className="ilha-txt" onClick={() => { setAberta(false); void motor.abrirAviso(a.id).then((ok) => { if (!ok) aoAbrirApp(a.pacote); }); }}>
                  <b>{visual.sigilo ? a.app : a.titulo || a.app}</b><small>{visual.sigilo ? "Conteúdo oculto" : [a.app, a.texto].filter(Boolean).join(" · ")}</small>
                </button>
                {!a.fixo && <button type="button" aria-label={`Dispensar ${a.titulo || a.app}`} onClick={() => dispensar(a.id)}><Icone nome="fechar" tam={18} /></button>}
              </div>
            ))}
            {!liberada && <button type="button" className="ilha-item ilha-liberar" onClick={() => void motor.pedirMusica()}>Liberar o acesso às notificações</button>}
            {liberada && !avisos.length && !musica.tem && <p className="ilha-vazia">Nada acontecendo agora.</p>}
          </div>
        )}
      </section>
    </>
  );
}
