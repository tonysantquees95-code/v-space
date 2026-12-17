import { useRef, useState } from "react";
import { aplicarOrganizacao, classificarLocal, previaOrganizacao } from "../categorias.ts";
import type { AppInfo, Banco } from "../dados.ts";
import { Icone } from "../icones";
import { organizarComIA, SemSessao, TEMPO_IA_MS } from "../organizar";
import { Aviso, Botao, Folha } from "../ui";
import { Glifo } from "./IconeApp";

type Fase = { f: "inicio" } | { f: "pensando" } | { f: "erro"; msg: string; login?: boolean } | { f: "previa"; mapa: Record<string, string> } | { f: "feito"; antes: Banco; mudaram: number };

/** "Organizar com IA": pede, mostra o que vai mudar, aplica e dá para desfazer. Nada muda sem a pessoa tocar em Aplicar. */
export function Organizar({ banco, apps, token, aoPedirConta, aoMudar, aoFechar }: { banco: Banco; apps: AppInfo[]; token: string; aoPedirConta: () => void; aoMudar: (f: (b: Banco) => Banco) => void; aoFechar: () => void }) {
  const [fase, setFase] = useState<Fase>({ f: "inicio" });
  const nomeDe = (id: string) => banco.categorias.find((c) => c.id === id)?.nome ?? id;
  // cada pedido tem um número: resposta que chega depois de a pessoa desistir é ignorada
  const vez = useRef(0);
  const pedir = async () => {
    const minha = ++vez.current;
    setFase({ f: "pensando" });
    // limite próprio: no aparelho o pedido já ficou sem responder e sem dar erro
    let relogio = 0;
    const limite = new Promise<never>((_, falha) => { relogio = window.setTimeout(() => falha(new Error("A IA demorou demais para responder.")), TEMPO_IA_MS); });
    try { const mapa = await Promise.race([organizarComIA(banco, apps, token), limite]); if (minha === vez.current) setFase({ f: "previa", mapa }); }
    catch (e) { if (minha === vez.current) setFase({ f: "erro", msg: e instanceof Error ? e.message : "Não consegui organizar agora.", login: e instanceof SemSessao }); }
    finally { window.clearTimeout(relogio); }
  };
  const semIA = () => { vez.current++; setFase({ f: "previa", mapa: mapaDoAparelho() }); };
  // sem IA: cada app que você não mexeu à mão vai para a categoria que o aparelho reconhece
  const mapaDoAparelho = () => Object.fromEntries(apps.filter((a) => !banco.manuais.includes(a.pacote)).map((a) => [a.pacote, classificarLocal(a)]));
  const previa = fase.f === "previa" ? previaOrganizacao(banco, apps, fase.mapa) : [];
  return (
    <Folha titulo="Organizar com IA" aoFechar={aoFechar} alta={fase.f === "previa" && previa.length > 6}>
      <p className="mb-3 text-sm text-suave">Seus apps em ordem em segundos. Só os nomes dos apps são analisados; o que você mudou à mão não é mexido.</p>
      {fase.f === "inicio" && (
        <div className="space-y-3">
          <Botao variante="primario" className="w-full" onClick={() => void pedir()}><span className="inline-flex items-center gap-2"><Icone nome="brilho" tam={20} />Organizar agora</span></Botao>
          <Botao className="w-full" onClick={semIA}>Organizar pelo aparelho, sem IA</Botao>
        </div>
      )}
      {fase.f === "pensando" && (
        <div className="space-y-3">
          <p role="status" className="py-4 text-center text-suave">Organizando seus apps… (até 30 segundos)</p>
          <Botao className="w-full" onClick={semIA}>Organizar pelo aparelho, sem IA</Botao>
        </div>
      )}
      {fase.f === "erro" && (
        <div className="space-y-3">
          <Aviso tom="erro">{fase.msg}</Aviso>
          {fase.login ? <Botao variante="primario" className="w-full" onClick={aoPedirConta}>Entrar com o Vetorial ID</Botao> : <Botao variante="primario" className="w-full" onClick={() => void pedir()}>Tentar de novo</Botao>}
          <Botao className="w-full" onClick={semIA}>Organizar pelo aparelho, sem IA</Botao>
          <Botao className="w-full" onClick={aoFechar}>Fechar</Botao>
        </div>
      )}
      {fase.f === "previa" && (previa.length === 0 ? (
        <div className="space-y-3"><Aviso tom="ok">Já está tudo no lugar certo.</Aviso><Botao className="w-full" onClick={aoFechar}>Fechar</Botao></div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm">{previa.length} {previa.length === 1 ? "app muda" : "apps mudam"} de categoria:</p>
          <ul className="flex flex-col">
            {previa.map((x) => (
              <li key={x.app.pacote} className="flex min-h-12 items-center gap-3 rounded-2xl px-1">
                <span className="menu-glifo"><Glifo app={x.app} /></span>
                <span className="min-w-0 flex-1"><span className="block truncate">{x.app.nome}</span><span className="block truncate text-xs text-suave">{nomeDe(x.de)} → {nomeDe(x.para)}</span></span>
              </li>
            ))}
          </ul>
          <div className="flex gap-3">
            <Botao className="flex-1" onClick={aoFechar}>Cancelar</Botao>
            <Botao variante="primario" className="flex-1" onClick={() => { const r = aplicarOrganizacao(banco, apps, fase.mapa); aoMudar((b) => aplicarOrganizacao(b, apps, fase.mapa).banco); setFase({ f: "feito", antes: banco, mudaram: r.mudaram }); }}>Aplicar</Botao>
          </div>
        </div>
      ))}
      {fase.f === "feito" && (
        <div className="space-y-3">
          <Aviso tom="ok">Pronto! {fase.mudaram} {fase.mudaram === 1 ? "app mudou" : "apps mudaram"} de categoria.</Aviso>
          <div className="flex gap-3">
            <Botao className="flex-1" onClick={() => { aoMudar((b) => ({ ...b, atribuidos: fase.antes.atribuidos, manuais: fase.antes.manuais })); aoFechar(); }}>Desfazer</Botao>
            <Botao variante="primario" className="flex-1" onClick={aoFechar}>Fechar</Botao>
          </div>
        </div>
      )}
    </Folha>
  );
}
