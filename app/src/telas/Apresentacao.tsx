import { Icone, type NomeIcone } from "../icones";
import { useCallback, useEffect, useRef, useState } from "react";
import { aceitarTermos, marcarPermissoesVistas, marcarTourVisto, TERMOS, TOUR } from "../apresentacao";
import { marcarVisto, ultimoId } from "../novidades";
import { motor } from "../motor";
import { LogoV } from "../icones";
import { definirIdioma, idiomaAtual } from "../idioma";

type Fase = "tour" | "permissoes" | "termos";

/** Primeira abertura: conhecer as funções, entender as permissões e aceitar os termos. */
export function Apresentacao({ aoConcluir }: { aoConcluir: () => void }) {
  const [fase, setFase] = useState<Fase>("tour");
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-fundo">
      <div className="mx-auto flex min-h-0 w-full max-w-lg flex-1 flex-col px-5 pb-4 pt-[max(1.5rem,env(safe-area-inset-top))]">
        {fase === "tour" && <Tour aoTerminar={() => setFase("permissoes")} />}
        {fase === "permissoes" && <Permissoes aoVoltar={() => setFase("tour")} aoContinuar={() => setFase("termos")} />}
        {fase === "termos" && <Termos aoVoltar={() => setFase("permissoes")} aoAceitar={() => { aceitarTermos(); marcarTourVisto(); marcarPermissoesVistas(); marcarVisto(ultimoId()); aoConcluir(); }} />}
      </div>
    </div>
  );
}

/** Telas passando (deslize ou botões): cada função e como usar. Também abre pelo Estúdio. */
export function Tour({ aoTerminar, rotuloFinal = "Continuar", aoFechar }: { aoTerminar: () => void; rotuloFinal?: string; aoFechar?: () => void }) {
  const [i, setI] = useState(0);
  const inicio = useRef<number | null>(null);
  const p = TOUR[i]!;
  const ultimo = i === TOUR.length - 1;
  const ir = (d: number) => setI((x) => Math.max(0, Math.min(TOUR.length - 1, x + d)));
  return (
    <div className="flex min-h-0 flex-1 flex-col" onTouchStart={(e) => { inicio.current = e.touches[0]!.clientX; }}
      onTouchEnd={(e) => { if (inicio.current === null) return; const dx = e.changedTouches[0]!.clientX - inicio.current; inicio.current = null; if (Math.abs(dx) > 50) ir(dx < 0 ? 1 : -1); }}>
      <div className="flex items-center justify-between gap-2">
        <LogoV tam={32} />
        <div role="group" aria-label="Idioma / Language" className="flex gap-2">
          {(["pt", "en"] as const).map((i) => (
            <button key={i} type="button" aria-pressed={idiomaAtual() === i} onClick={() => { if (i !== idiomaAtual()) definirIdioma(i); }}
              className={`min-h-11 rounded-full border-2 px-4 text-sm ${idiomaAtual() === i ? "border-neon bg-neon/25 font-bold text-white" : "border-white/20 bg-white/5 text-suave"}`}>{i === "pt" ? "Português" : "English"}</button>
          ))}
        </div>
        {aoFechar ? <button onClick={aoFechar} aria-label="Fechar" className="grid min-h-11 min-w-11 place-items-center text-xl text-suave">✕</button>
          : <button onClick={aoTerminar} className="min-h-11 px-3 text-sm text-suave">Pular</button>}
      </div>
      <div className="rolagem flex min-h-0 flex-1 flex-col items-center [justify-content:safe_center] gap-4 overflow-y-auto text-center">
        <div className="shrink-0 grid h-24 w-24 flex-none place-items-center rounded-3xl border border-borda bg-painel text-neon shadow-[0_0_40px_-10px_var(--color-neon)]" aria-hidden><Icone nome={p.icone} tam={48} /></div>
        <h1 className="text-2xl font-extrabold">{p.titulo}</h1>
        <p className="text-suave">{p.texto}</p>
        {p.como && <ul className="w-full space-y-2 rounded-2xl border border-borda bg-painel p-4 text-left text-sm">{p.como.map((c) => <li key={c} className="flex gap-2"><span className="text-neon">›</span><span>{c}</span></li>)}</ul>}
      </div>
      <div className="mb-4 flex justify-center gap-2" aria-label={`Tela ${i + 1} de ${TOUR.length}`}>{TOUR.map((_, k) => <span key={k} className={`h-1.5 rounded-full transition-all ${k === i ? "w-8 bg-neon" : "w-3 bg-white/20"}`} />)}</div>
      <div className="flex gap-3">
        <button disabled={i === 0} onClick={() => ir(-1)} className="min-h-12 rounded-[var(--raio-botao,0.75rem)] border border-borda px-5 disabled:opacity-30">‹ Voltar</button>
        <button onClick={() => (ultimo ? aoTerminar() : ir(1))} className="btn-primario min-h-12 flex-1 rounded-[var(--raio-botao,0.75rem)] bg-neon font-extrabold text-[#04121c]">{ultimo ? rotuloFinal : "Próximo ›"}</button>
      </div>
    </div>
  );
}

type Chave = "padrao" | "notificacoes" | "sobrepor" | "contatos" | "agenda" | "instalar";
const PEDIDOS: { chave: Chave; icone: NomeIcone; titulo: string; texto: string }[] = [
  { chave: "padrao", icone: "casa", titulo: "V-Space como tela inicial", texto: "Para o botão Início abrir o V-Space. O Android mostra uma caixa para você escolher, e dá para voltar ao anterior quando quiser." },
  { chave: "notificacoes", icone: "sino", titulo: "Acesso às notificações", texto: "Para a ilha mostrar música, corridas e mensagens (e você responder por ela), e para o número nos ícones. O texto aparece só na tela: não é guardado nem sai do aparelho." },
  { chave: "sobrepor", icone: "celular", titulo: "Aparecer sobre outros apps", texto: "Para a ilha continuar visível quando você está em outro app, com música, corrida e mensagens. Ela só aparece quando há algo para mostrar, e dá para desligar em Estúdio › Visual › Ilha." },
  { chave: "contatos", icone: "social", titulo: "Contatos", texto: "Para achar uma pessoa pela pesquisa. A busca é no aparelho; nada é guardado nem enviado." },
  { chave: "agenda", icone: "agenda", titulo: "Agenda", texto: "Para o widget Agenda mostrar os próximos compromissos. Só leitura, nada sai do aparelho." },
  { chave: "instalar", icone: "restaurar", titulo: "Instalar atualizações", texto: "Para o V-Space se atualizar por dentro, pelo botão Atualizar." },
];
const CONFERIR: Record<Chave, () => Promise<boolean>> = { padrao: () => motor.ehPadrao(), notificacoes: () => motor.musicaPermitida(), sobrepor: () => motor.sobreporPermitido(), contatos: () => motor.contatosPermitidos(), agenda: () => motor.agendaPermitida(), instalar: () => motor.instalacaoPermitida() };
const PEDIR: Record<Chave, () => Promise<unknown>> = { padrao: () => motor.pedirPadrao(), notificacoes: () => motor.pedirMusica(), sobrepor: () => motor.pedirSobrepor(), contatos: () => motor.pedirContatos(), agenda: () => motor.pedirAgenda(), instalar: () => motor.pedirInstalacao() };

/** Todas as permissões de uma vez, cada uma com o seu porquê. A pessoa pode seguir sem liberar alguma. */
export function Permissoes({ aoVoltar, aoContinuar }: { aoVoltar?: () => void; aoContinuar: () => void }) {
  const [liberado, setLiberado] = useState<Partial<Record<Chave, boolean>>>({});
  const conferir = useCallback(() => { for (const { chave } of PEDIDOS) void CONFERIR[chave]().then((v) => setLiberado((l) => ({ ...l, [chave]: v }))).catch(() => undefined); }, []);
  // a pessoa sai para os ajustes do Android e volta: confere de novo
  useEffect(() => {
    conferir();
    window.addEventListener("focus", conferir); document.addEventListener("visibilitychange", conferir);
    return () => { window.removeEventListener("focus", conferir); document.removeEventListener("visibilitychange", conferir); };
  }, [conferir]);
  const pedir = (c: Chave) => { void PEDIR[c]().then(conferir).catch(() => undefined); };
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div><h1 className="text-2xl font-extrabold">Permissões</h1><p className="mt-1 text-sm text-suave">Toque em Permitir em cada uma. Veja para que serve antes.</p></div>
      <div className="rolagem min-h-0 flex-1 space-y-3 overflow-y-auto">
        {PEDIDOS.map((p) => (
          <div key={p.chave} className="rounded-2xl border border-borda bg-painel p-4">
            <b><Icone nome={p.icone} tam={18} className="mr-2 inline-block align-[-0.2em] text-neon" />{p.titulo}</b>
            <p className="mt-1 text-sm text-suave">{p.texto}</p>
            {liberado[p.chave]
              ? <p className="mt-3 flex min-h-11 items-center gap-2 text-sm font-bold text-neon"><Icone nome="ok" tam={16} />Liberado</p>
              : <button type="button" onClick={() => pedir(p.chave)} aria-label={`Permitir: ${p.titulo}`} className="mt-3 min-h-11 rounded-[var(--raio-botao,0.75rem)] border border-neon px-4 text-sm font-medium text-neon">Permitir</button>}
            {p.chave === "notificacoes" && !liberado[p.chave] && <p className="mt-2 text-xs text-suave">Se o Android não deixar ligar: abra as informações do app V-Space, toque nos três pontinhos e em “Permitir configurações restritas”.</p>}
          </div>
        ))}
        <p className="text-sm text-suave">A lista de apps instalados (para mostrar seus apps) e a internet (clima, atualizações e “Organizar com IA”) já vêm liberadas. A lista fica no aparelho; em “Organizar com IA” vão só os nomes dos apps, quando você toca no botão.</p>
      </div>
      <div className="flex gap-3">
        {aoVoltar && <button onClick={aoVoltar} className="min-h-12 rounded-[var(--raio-botao,0.75rem)] border border-borda px-5">‹ Voltar</button>}
        <button onClick={aoContinuar} className="btn-primario min-h-12 flex-1 rounded-[var(--raio-botao,0.75rem)] bg-neon font-extrabold text-[#04121c]">Continuar</button>
      </div>
    </div>
  );
}

/** Termos de uso: na primeira vez é preciso aceitar; depois dá para reler pelo Estúdio. */
export function Termos({ aoAceitar, aoVoltar, aoFechar }: { aoAceitar?: () => void; aoVoltar?: () => void; aoFechar?: () => void }) {
  const [ok, setOk] = useState(false);
  return (
    <div className={`flex min-h-0 flex-1 flex-col gap-3 ${aoFechar ? "fixed inset-0 z-50 bg-fundo p-5" : ""}`}>
      <h1 className="text-2xl font-extrabold">Termos de uso</h1>
      <div className="rolagem min-h-0 flex-1 space-y-4 overflow-y-auto rounded-2xl border border-borda bg-painel p-4 text-sm text-suave" tabIndex={0}>
        {TERMOS.map((t) => <section key={t.titulo}><h2 className="mb-1 font-bold text-texto">{t.titulo}</h2><p>{t.texto}</p></section>)}
      </div>
      {aoAceitar ? (
        <>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm"><input type="checkbox" className="size-5 accent-cyan-300" checked={ok} onChange={(e) => setOk(e.target.checked)} />Li e aceito os termos de uso do V-Space.</label>
          <div className="flex gap-3">
            {aoVoltar && <button onClick={aoVoltar} className="min-h-12 rounded-[var(--raio-botao,0.75rem)] border border-borda px-5">‹ Voltar</button>}
            <button disabled={!ok} onClick={aoAceitar} className="btn-primario min-h-12 flex-1 rounded-[var(--raio-botao,0.75rem)] bg-neon font-extrabold text-[#04121c] disabled:opacity-40">Aceitar e continuar</button>
          </div>
        </>
      ) : <button onClick={aoFechar} className="btn-primario min-h-12 rounded-[var(--raio-botao,0.75rem)] bg-neon font-extrabold text-[#04121c]">Fechar</button>}
    </div>
  );
}
