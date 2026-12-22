// Ganhos rápidos desktop: Orbit radial, calculadora, estados da ilha, cor da capa e perfis.
import { test } from "node:test";
import assert from "node:assert/strict";
import { alvosOrbit, aplicarPerfil, calcular, corMedia, estadoDaIlha, fatiaOrbit, formatarNumero, PERFIS_DESKTOP, relogioDoFoco } from "../src/ganhos.ts";
import { bancoPadrao } from "../src/dados.ts";

test("Orbit radial: no máximo 8 alvos e Configurações nunca some", () => {
  const muitos = ["menu", "gaveta", "pesquisa", "widgets", "papel", "estudio", "organizar", "bloquear", "configuracoes"];
  const alvos = alvosOrbit(muitos);
  assert.equal(alvos.length, 8);
  assert.ok(alvos.includes("configuracoes"));
  assert.deepEqual(alvosOrbit(["menu", "menu", "pesquisa"]), ["menu", "pesquisa"]);
});

test("Orbit radial: fatia inteira é alvo, zona morta e fora do anel cancelam", () => {
  // 8 fatias: alto=0, direita=2, baixo=4, esquerda=6 (primeira opção no alto, horário)
  assert.equal(fatiaOrbit(8, 0, -100, 40, 170), 0);
  assert.equal(fatiaOrbit(8, 100, 0, 40, 170), 2);
  assert.equal(fatiaOrbit(8, 0, 100, 40, 170), 4);
  assert.equal(fatiaOrbit(8, -100, 0, 40, 170), 6);
  assert.equal(fatiaOrbit(8, 70, -70, 40, 170), 1);
  // zona morta no centro e fora do anel externo: soltar cancela sem custo
  assert.equal(fatiaOrbit(8, 5, -5, 40, 170), null);
  assert.equal(fatiaOrbit(8, 0, -300, 40, 170), null);
  assert.equal(fatiaOrbit(0, 0, -100, 40, 170), null);
});

test("calculadora da busca: conta simples sem eval", () => {
  assert.equal(calcular("12,5 * 4 + 2"), 52);
  assert.equal(calcular("(3 + 4) × 2"), 14);
  assert.equal(calcular("100 ÷ 4"), 25);
  assert.equal(calcular("2^10"), 1024);
  assert.equal(calcular("-5 + 3"), -2);
  assert.equal(calcular("10 % 3"), 1);
  assert.equal(calcular("42"), null); // número solto não é conta
  assert.equal(calcular("1/0"), null);
  assert.equal(calcular("2 +"), null);
  assert.equal(calcular("alert(1)"), null);
  assert.equal(calcular(""), null);
  assert.equal(formatarNumero(1234.5), "1.234,5");
  // auditoria 2026-12-21: casos brasileiros e de porcentagem
  assert.equal(calcular("1.234,56+1"), 1235.56);
  assert.equal(calcular(".5+1"), 1.5);
  assert.equal(calcular("5.+1"), 6);
  assert.equal(calcular("200+10%"), 200.1);
  assert.equal(calcular("50%*200"), 100);
  assert.equal(calcular("2(3+4)"), 14);
  assert.equal(calcular("-2^2"), -4);
  assert.equal(calcular("0-0,00000000001"), 0);
  assert.equal(relogioDoFoco(NaN), "00:00");
});

test("ilha: prioridade dos estados e alerta não visto", () => {
  const base = { recado: false, andamento: false, musica: false, foco: false, naoVistos: 0 };
  assert.equal(estadoDaIlha(base), "repouso");
  assert.equal(estadoDaIlha({ ...base, naoVistos: 2 }), "alerta");
  assert.equal(estadoDaIlha({ ...base, foco: true, naoVistos: 2 }), "foco");
  assert.equal(estadoDaIlha({ ...base, musica: true, foco: true }), "foco"); // contagem não some atrás da música
  assert.equal(estadoDaIlha({ ...base, andamento: true, musica: true }), "andamento");
  assert.equal(estadoDaIlha({ ...base, recado: true, andamento: true }), "recado");
  assert.equal(relogioDoFoco(25 * 60), "25:00");
  assert.equal(relogioDoFoco(61), "01:01");
  assert.equal(relogioDoFoco(-5), "00:00");
});

test("cor da capa: média viva, ignora transparente e quase preto", () => {
  const pixels = new Uint8ClampedArray([
    255, 0, 0, 255, // vermelho vivo
    0, 0, 0, 255, // quase preto: ignora
    0, 255, 0, 0, // transparente: ignora
  ]);
  assert.equal(corMedia(pixels), "#ff0000");
  assert.equal(corMedia(new Uint8ClampedArray([0, 0, 0, 255])), null);
  assert.equal(corMedia(new Uint8ClampedArray([])), null);
});

test("perfis de um clique: trocam visual sem tocar em apps e layout", () => {
  const banco = bancoPadrao();
  banco.favoritos = ["demo.a", "demo.b"];
  for (const perfil of PERFIS_DESKTOP) {
    const novo = aplicarPerfil(banco, perfil);
    assert.equal(novo.modo, perfil.modo);
    assert.equal(novo.tema.fundo, "foto");
    assert.deepEqual(novo.favoritos, ["demo.a", "demo.b"]);
    assert.deepEqual(novo.layout, banco.layout);
    assert.deepEqual(novo.categorias, banco.categorias);
    assert.equal(novo.visual.ilha, true);
  }
});
