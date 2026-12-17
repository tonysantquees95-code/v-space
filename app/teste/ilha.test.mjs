import test from "node:test";
import assert from "node:assert/strict";
import { vaiParaIlha } from "../src/ilha.ts";

const a = (pacote, titulo, extra = {}) => ({ pacote, titulo, texto: "", ...extra });
test("ilha: mensagens, banco e e-mail ficam fora", () => {
  assert.equal(vaiParaIlha(a("com.whatsapp", "Maria: estou a caminho")), false);
  assert.equal(vaiParaIlha(a("com.nu.production", "Pix recebido")), false);
  assert.equal(vaiParaIlha(a("com.google.android.gm", "Seu pedido saiu para entrega")), false);
});
test("ilha: corrida, entrega e rota entram; propaganda não", () => {
  assert.equal(vaiParaIlha(a("com.ubercab", "Motorista a caminho")), true);
  assert.equal(vaiParaIlha(a("br.com.brainweb.ifood", "Seu pedido saiu para entrega")), true);
  assert.equal(vaiParaIlha(a("br.com.brainweb.ifood", "Cupom de 20% hoje")), false);
  assert.equal(vaiParaIlha(a("com.app99.passenger", "Sua corrida", { fixo: true })), true);
  assert.equal(vaiParaIlha(a("com.google.android.apps.maps", "Vire à direita", { categoria: "navigation", fixo: true })), true);
});
