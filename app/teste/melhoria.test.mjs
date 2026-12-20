import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { aplicarPadraoOpinativo, bancoPadrao, limparAcessibilidade, limparBanco } from "../src/dados.ts";
import { DICA_IDS, limparDicasVistas, proximaDica } from "../src/dicas.ts";
import { AJUSTES, buscarAjustes } from "../src/busca.ts";
import { escurecimentoDoPapel, luminanciaMedia } from "../src/papel.ts";

test("acessibilidade e rótulos do trilho: padrão e limpeza", () => {
  const b = bancoPadrao();
  assert.equal(b.trilhoRotulos, "ativa");
  assert.deepEqual(b.acessibilidade, { fonte: 100, movimento: "sistema", contraste: "normal", escurecerPapelClaro: true });
  assert.deepEqual(limparAcessibilidade({ fonte: 999, movimento: "x", contraste: "alto", escurecerPapelClaro: false }),
    { fonte: 100, movimento: "sistema", contraste: "alto", escurecerPapelClaro: false });
  const c = limparBanco({ trilhoRotulos: "sempre", acessibilidade: { fonte: 130, movimento: "reduzido" } });
  assert.equal(c.trilhoRotulos, "sempre");
  assert.equal(c.acessibilidade.fonte, 130);
  assert.equal(c.acessibilidade.movimento, "reduzido");
  assert.equal(limparBanco({ trilhoRotulos: "talvez" }).trilhoRotulos, "ativa");
  assert.equal(b.trilhoMovimento, "onda");
  assert.equal(limparBanco({ trilhoMovimento: "salto" }).trilhoMovimento, "salto");
  assert.equal(limparBanco({ trilhoMovimento: "pilula" }).trilhoMovimento, "pilula");
  assert.equal(limparBanco({ trilhoMovimento: "voando" }).trilhoMovimento, "onda");
});

test("padrão recomendado: arruma o jeito de usar e preserva o da pessoa", () => {
  const antes = {
    ...bancoPadrao(),
    modo: "grade",
    trilho: "inferior",
    trilhoRotulos: "nunca",
    favoritos: ["a.b"],
    ocultos: ["c.d"],
    acessibilidade: { fonte: 130, movimento: "reduzido", contraste: "alto", escurecerPapelClaro: false },
  };
  const depois = aplicarPadraoOpinativo(antes);
  assert.equal(depois.modo, "categorias");
  assert.equal(depois.trilho, "lateral");
  assert.equal(depois.trilhoRotulos, "ativa");
  assert.equal(depois.relogio, true);
  assert.equal(depois.musica, true);
  assert.equal(depois.faixa, true);
  assert.deepEqual(depois.favoritos, ["a.b"]);
  assert.deepEqual(depois.ocultos, ["c.d"]);
  assert.deepEqual(depois.acessibilidade, antes.acessibilidade);
});

test("dicas de gestos: whitelist e próxima na ordem", () => {
  assert.deepEqual(limparDicasVistas(["orbe", "lixo", "orbe", 7]), ["orbe"]);
  assert.deepEqual(limparDicasVistas("orbe"), []);
  assert.equal(proximaDica([], DICA_IDS), "categorias");
  assert.equal(proximaDica(["categorias", "orbe"]), "cima");
  assert.equal(proximaDica([...DICA_IDS]), null);
});

test("busca do Estúdio: todo painel tem destino e termos novos acham", () => {
  const estudio = readFileSync(new URL("../src/telas/Estudio.tsx", import.meta.url), "utf8");
  const casos = new Set([...estudio.matchAll(/case "([a-z]+\/[a-z]+)"/g)].map((m) => m[1]));
  const destinos = new Set(AJUSTES.map((a) => a.destino));
  for (const caso of casos) assert.ok(destinos.has(caso), `painel sem busca: ${caso}`);
  assert.ok(buscarAjustes("fonte grande").some((a) => a.destino === "config/acessibilidade"));
  assert.ok(buscarAjustes("trilho").some((a) => a.destino === "config/geral"));
  assert.ok(buscarAjustes("padrao recomendado").some((a) => a.destino === "config/geral"));
  assert.ok(buscarAjustes("relogio").some((a) => a.destino === "visual/relogio"));
});

test("papel claro: luminância e escurecimento automático", () => {
  assert.equal(luminanciaMedia(new Uint8ClampedArray([0, 0, 0, 255])), 0);
  assert.ok(Math.abs(luminanciaMedia(new Uint8ClampedArray([255, 255, 255, 255])) - 1) < 0.001);
  assert.equal(escurecimentoDoPapel(0.1, 30, true), 0.3);
  assert.ok(escurecimentoDoPapel(0.9, 30, true) > 0.6);
  assert.equal(escurecimentoDoPapel(0.9, 30, false), 0.3);
  assert.equal(escurecimentoDoPapel(null, 30, true, true), 0.45);
});
