import { test } from "node:test";
import assert from "node:assert/strict";
import { limparOrbe, orbePadrao, MAX_ORBE } from "../src/dados.ts";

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
