import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { tipoNaIlha, veiculo, ILHA_DESENHO } from "../src/ilha.ts";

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
  assert.equal(tipoNaIlha(a("com.ubercab", "Encontre seu motorista · placa ABC1D23")), "andamento");
  assert.equal(tipoNaIlha(a("com.google.android.apps.maps", "Vire à direita", { categoria: "navigation", fixo: true })), "andamento");
  assert.equal(tipoNaIlha(a("com.qualquer.app", "Olá")), null);
  assert.equal(veiculo(a("com.ubercab", "")), "carro");
  assert.equal(veiculo(a("br.com.brainweb.ifood", "")), "moto");
});

// A ilha é uma só (Toni, 2026-12-21): a da tela inicial e a por cima dos outros apps têm o mesmo
// desenho, vindo de ILHA_DESENHO. Se um número mudar num lado só, este teste quebra.
const JAVA = readFileSync(new URL("../../nativo/src/IlhaFlutuante.java", import.meta.url), "utf8");
const CSS = readFileSync(new URL("../src/index.css", import.meta.url), "utf8");

const DO_JAVA = {
  ILHA_FUNDO: "fundo", ILHA_NEON: "neon", ILHA_RAIO: "raio", ILHA_RAIO_NOTCH_CIMA: "raioNotchCima",
  ILHA_RAIO_NOTCH_BAIXO: "raioNotchBaixo", ILHA_RAIO_BARRA_PRETA_BAIXO: "raioBarraPretaBaixo",
  ILHA_TOPO: "topo", ILHA_LARGURA: "largura", ILHA_MARGEM: "margem", ILHA_LARGURA_MUSICA: "larguraMusica",
  ILHA_MARGEM_MUSICA: "margemMusica", ILHA_LARGURA_ABERTA: "larguraAberta", ILHA_MARGEM_ABERTA: "margemAberta",
  ILHA_TOPO_ALTURA: "topoAltura", ILHA_TOPO_ALTURA_MUSICA: "topoAlturaMusica", ILHA_TOPO_PAD_V: "topoPadV",
  ILHA_TOPO_PAD_H: "topoPadH", ILHA_TOPO_PAD_ESQ_MUSICA: "topoPadEsqMusica", ILHA_TOPO_PAD_DIR_MUSICA: "topoPadDirMusica",
  ILHA_TOPO_GAP: "topoGap", ILHA_TOPO_GAP_MUSICA: "topoGapMusica", ILHA_TEXTO: "texto",
  ILHA_FAIXA_ARTISTA: "faixaArtista", ILHA_CONTROLE_LARGURA: "controleLargura", ILHA_CONTROLE_ALTURA: "controleAltura",
  ILHA_CONTROLE_ICONE: "controleIcone", ILHA_CONTROLES_PAD_DIR: "controlesPadDir", ILHA_FACE_ALTURA: "faceAltura",
  ILHA_FACE_GAP: "faceGap", ILHA_OLHO_LARGURA: "olhoLargura", ILHA_OLHO_ALTURA: "olhoAltura",
  ILHA_PUPILA: "pupila", ILHA_PUPILA_ESQ: "pupilaEsq", ILHA_PUPILA_TOPO: "pupilaTopo",
  ILHA_ONDA_LARGURA: "ondaLargura", ILHA_ONDA_ALTURA: "ondaAltura", ILHA_ITEM_FUNDO: "itemFundo",
  ILHA_ITEM_RAIO: "itemRaio", ILHA_ACAO_FUNDO: "acaoFundo", ILHA_ACAO_RAIO: "acaoRaio", ILHA_ACAO_ALTURA: "acaoAltura",
};

test("ilha única: as constantes da ilha flutuante são as de ILHA_DESENHO, todas", () => {
  const achadas = {};
  for (const m of JAVA.matchAll(/static final int (ILHA_[A-Z_]+) = (0x[0-9A-Fa-f]+|\d+);/g)) achadas[m[1]] = m[2];
  assert.deepEqual(Object.keys(achadas).sort(), Object.keys(DO_JAVA).sort(), "constante ILHA_* a mais ou a menos no Java");
  assert.deepEqual(Object.values(DO_JAVA).sort(), Object.keys(ILHA_DESENHO).sort(), "ILHA_DESENHO e o mapa do teste divergiram");
  for (const [constante, chave] of Object.entries(DO_JAVA)) {
    const esperado = ILHA_DESENHO[chave];
    if (typeof esperado === "number") assert.equal(Number(achadas[constante]), esperado, `${constante} deveria ser ${esperado}`);
    else {
      // cor: #RRGGBB ou #RRGGBBAA no desenho, 0xAARRGGBB no Java
      const hex = esperado.replace("#", "");
      const argb = hex.length === 8 ? hex.slice(6) + hex.slice(0, 6) : "ff" + hex;
      assert.equal(achadas[constante].toLowerCase(), "0x" + argb.toLowerCase(), `${constante} deveria ser ${esperado}`);
    }
  }
});

test("ilha única: as reservas do CSS (--ilha-*) são as de ILHA_DESENHO", () => {
  const reserva = (nome) => {
    const m = CSS.match(new RegExp(`var\\(--ilha-${nome},\\s*([^)]+)\\)`));
    assert.ok(m, `index.css sem reserva para --ilha-${nome}`);
    return m[1].trim();
  };
  const px = (nome, chave) => assert.equal(reserva(nome), `${ILHA_DESENHO[chave]}px`, `--ilha-${nome}`);
  px("raio", "raio"); px("raio-notch-cima", "raioNotchCima"); px("raio-notch-baixo", "raioNotchBaixo");
  px("raio-barra-preta", "raioBarraPretaBaixo"); px("topo", "topo"); px("largura", "largura");
  px("margem", "margem"); px("largura-musica", "larguraMusica"); px("margem-musica", "margemMusica");
  px("largura-aberta", "larguraAberta"); px("margem-aberta", "margemAberta");
  px("topo-altura", "topoAltura"); px("topo-altura-musica", "topoAlturaMusica");
  px("topo-pad-v", "topoPadV"); px("topo-pad-h", "topoPadH");
  px("topo-pad-esq-musica", "topoPadEsqMusica"); px("topo-pad-dir-musica", "topoPadDirMusica");
  px("topo-gap", "topoGap"); px("topo-gap-musica", "topoGapMusica"); px("texto", "texto");
  px("faixa-artista", "faixaArtista"); px("controle-largura", "controleLargura");
  px("controle-altura", "controleAltura"); px("controles-pad-dir", "controlesPadDir");
  px("face-altura", "faceAltura"); px("face-gap", "faceGap");
  px("olho-largura", "olhoLargura"); px("olho-altura", "olhoAltura");
  px("pupila", "pupila"); px("pupila-esq", "pupilaEsq"); px("pupila-topo", "pupilaTopo");
  px("onda-largura", "ondaLargura"); px("onda-altura", "ondaAltura");
  px("item-raio", "itemRaio"); px("acao-raio", "acaoRaio"); px("acao-altura", "acaoAltura");
  assert.equal(reserva("fundo"), ILHA_DESENHO.fundo);
  assert.equal(reserva("item-fundo"), ILHA_DESENHO.itemFundo);
  assert.equal(reserva("acao-fundo"), ILHA_DESENHO.acaoFundo);
});

test("ilha única: a flutuante desenha a carinha e o player de traço, sem emoji", () => {
  assert.ok(!/[⏮⏸⏭🛵🚗✕]/.test(JAVA), "player da ilha flutuante voltou a ser emoji");
  for (const pedaco of ["class Rosto", "class Icone", '"anterior"', '"pausar"', '"tocar"', '"proxima"'])
    assert.ok(JAVA.includes(pedaco), `IlhaFlutuante.java sem ${pedaco}`);
});

test("ilha sem Marvin: nenhuma integração sobrou no código", () => {
  const pastas = [new URL("../src/", import.meta.url), new URL("../../nativo/src/", import.meta.url)];
  for (const pasta of pastas) {
    for (const nome of readdirSync(pasta, { recursive: true })) {
      if (!/\.(ts|tsx|css|java)$/.test(nome) || nome.endsWith("novidades.ts")) continue; // novidades guarda o histórico
      const texto = readFileSync(new URL(nome, pasta), "utf8");
      assert.ok(!/marvin/i.test(texto), `${nome} ainda fala do Marvin`);
    }
  }
});

test("ilha por cima de outros apps é só espiada passageira (Toni, 2026-12-24)", () => {
  assert.ok(JAVA.includes("espiadaChave") && JAVA.includes("espiadaAte"), "flutuante sem espiada passageira");
  assert.ok(JAVA.includes("ultimoAndamentoAte"), "flutuante sem histerese do andamento");
});

test("editar widget: externo some, gesto de apps desliga e loop não gira a 60 fps", () => {
  const ler = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
  assert.ok(ler("../src/telas/Widgets.tsx").includes('ocultarExternos(!!sel && modo === "editar", "editor-widget")'));
  assert.ok(ler("../src/telas/Widgets.tsx").includes("editandoWidget"));
  assert.ok(ler("../src/telas/Inicio.tsx").includes('".widgets-area,'));
  assert.ok(ler("../src/telas/Externos.tsx").includes('data-editando") === "true"'));
  assert.ok(!ler("../src/telas/Externos.tsx").includes("laco = requestAnimationFrame(quadro);\n  if (!sujo"));
});

test("prévia do editor da ilha: a barra preta não empurra nem achata a ilha da caixa", () => {
  // foto de 2026-12-25: com a barra preta ligada, html[data-barra-preta] .ilha (mais específica)
  // vencia a regra da prévia e jogava a ilha para baixo da caixa, cortada pelo overflow.
  const barra = CSS.indexOf('html[data-barra-preta="true"] .ilha');
  const previa = CSS.indexOf("html .ilha-editor-previa .ilha,");
  const previaNotch = CSS.indexOf("html .ilha-editor-previa .ilha.notch { border-radius:");
  assert.ok(barra >= 0 && previa > barra, "regra da prévia precisa vir depois da barra preta, com html na frente");
  assert.ok(previaNotch > barra, "prévia Notch precisa do próprio raio, depois da barra preta");
  const regra = CSS.slice(previa, CSS.indexOf("}", previa));
  assert.ok(regra.includes("top: auto"), "prévia parada na caixa");
  assert.ok(regra.includes(".ilha.notch"), "o Notch também fica parado: a regra da barra para .ilha.notch é ainda mais específica");
  assert.ok(CSS.includes("html .ilha-editor-previa .ilha { border-radius: var(--ilha-raio,"), "prévia no formato Pílula");
});
