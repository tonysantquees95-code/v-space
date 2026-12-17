import test from "node:test";
import assert from "node:assert/strict";
import { tipoNaIlha, veiculo } from "../src/ilha.ts";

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
