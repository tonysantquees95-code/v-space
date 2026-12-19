import test from "node:test";
import assert from "node:assert/strict";
import { tipoNaIlha, veiculo, toqueNaIlha, cancelaSegurar, SEGURAR_MARVIN_MS } from "../src/ilha.ts";

const a = (pacote, titulo, extra = {}) => ({ pacote, titulo, texto: "", ...extra });
test("ilha: mensagem, e-mail e banco são avisos passageiros", () => {
  assert.equal(tipoNaIlha(a("com.whatsapp", "Maria: estou a caminho")), "aviso");
  assert.equal(tipoNaIlha(a("com.nu.production", "Pix recebido")), "aviso");
  assert.equal(tipoNaIlha(a("com.google.android.gm", "Seu pedido saiu para entrega")), "aviso");
  assert.equal(tipoNaIlha(a("com.whatsapp", "WhatsApp Web ativo", { fixo: true })), null);
});
test("ilha: corrida, entrega e rota ficam; propaganda não entra", () => {
  assert.equal(tipoNaIlha(a("com.ubercab", "Motorista a caminho")), "andamento");
  assert.equal(tipoNaIlha(a("br.com.brainweb.ifood", "Seu pedido saiu para entrega")), "andamento");
  assert.equal(tipoNaIlha(a("br.com.brainweb.ifood", "Cupom de 20% hoje")), null);
  assert.equal(tipoNaIlha(a("com.app99.passenger", "Sua corrida", { fixo: true })), "andamento");
  assert.equal(tipoNaIlha(a("com.google.android.apps.maps", "Vire à direita", { categoria: "navigation", fixo: true })), "andamento");
  assert.equal(tipoNaIlha(a("com.qualquer.app", "Olá")), null);
  assert.equal(veiculo(a("com.ubercab", "")), "carro");
  assert.equal(veiculo(a("br.com.brainweb.ifood", "")), "moto");
});

test("super ilha: toque parada abre o Marvin; com conteúdo ou sem Marvin, abre o painel", () => {
  assert.equal(toqueNaIlha({ marvin: true, parada: true, aberta: false }), "marvin");
  assert.equal(toqueNaIlha({ marvin: true, parada: false, aberta: false }), "painel");
  assert.equal(toqueNaIlha({ marvin: true, parada: true, aberta: true }), "painel");
  assert.equal(toqueNaIlha({ marvin: false, parada: true, aberta: false }), "painel");
});
test("super ilha: segurar é ~800ms e arrastar cancela (gestos antigos mandam)", () => {
  assert.equal(SEGURAR_MARVIN_MS, 800);
  assert.equal(cancelaSegurar(0, 0), false);
  assert.equal(cancelaSegurar(5, 5), false);
  assert.equal(cancelaSegurar(0, 40), true);
  assert.equal(cancelaSegurar(70, 0), true);
});
