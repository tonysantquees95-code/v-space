import { test } from "node:test";
import assert from "node:assert/strict";
import { limparOrbe, orbePadrao, MAX_ORBE, acaoNaDirecao } from "../src/dados.ts";

test("orbe: valores estranhos voltam ao padrão e o Menu sempre fica", () => {
  assert.deepEqual(limparOrbe(undefined), orbePadrao());
  assert.equal(limparOrbe({ espera: 3000 }).espera, 1000);
  assert.equal(limparOrbe({ espera: 2000 }).espera, 2000);
  assert.deepEqual(limparOrbe({ atalhos: ["pesquisa", "gaveta", "x", "gaveta"] }).atalhos, ["pesquisa", "gaveta", "menu", "configuracoes"]);
  assert.equal(limparOrbe({ modelo: "leque" }).modelo, "leque");
  assert.equal(limparOrbe({ modelo: "x" }).modelo, "roda");
  assert.ok(limparOrbe({ atalhos: ["pesquisa"] }).atalhos.includes("configuracoes"));
  assert.ok(limparOrbe({ atalhos: ["pesquisa", "gaveta", "widgets", "papel", "estudio", "organizar", "bloquear", "seguro", "menu"] }).atalhos.length <= MAX_ORBE);
});

test("orbe direcional: arrastar para a direção escolhe, centro não escolhe", () => {
  const a = ["menu", "pesquisa", "gaveta", "widgets", "estudio", "configuracoes"];
  assert.equal(limparOrbe({ modelo: "direcional" }).modelo, "direcional");
  assert.equal(acaoNaDirecao(a, 0, -80), "menu");        // cima = primeira opção
  assert.equal(acaoNaDirecao(a, 70, -70), "pesquisa");   // cima-direita gira no sentido da roda
  assert.equal(acaoNaDirecao(a, 0, 80), "widgets");      // baixo = metade da roda
  assert.equal(acaoNaDirecao(a, -70, -70), "configuracoes"); // cima-esquerda = última
  assert.equal(acaoNaDirecao(a, 5, -5), null);           // soltou no centro: não escolhe
  assert.equal(acaoNaDirecao([], 0, -80), null);
});
