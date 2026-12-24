// A ilha tem dois tipos de coisa: "andamento" (corrida, entrega, rota, cronômetro) fica fixo;
// "aviso" (mensagem, e-mail, banco) aparece um instante e a ilha volta para o que estava.
export interface AvisoParaIlha { pacote: string; titulo: string; texto: string; categoria?: string; fixo?: boolean }

const CORRIDA_ENTREGA = new Set([
  "com.ubercab", "com.ubercab.eats", "com.app99.passenger", "com.taxis99", "sinet.startup.inDriver", "com.cabify.rider",
  "br.com.brainweb.ifood", "com.grability.rappi", "com.xiaojukeji.didi.brazil.customer",
]);
const LOJAS = new Set(["com.mercadolibre", "com.shopee.br", "com.amazon.mShop.android.shopping", "br.com.correios.preatendimento", "com.alibaba.aliexpresshd"]);
const ROTA_E_TEMPO = new Set(["com.google.android.apps.maps", "com.waze", "com.google.android.deskclock"]);
const EM_ANDAMENTO = /a caminho|chega(ndo|r[aá]|u)?\b|saiu para|sa[ií]u para|entrega|motorista|entregador|pedido|preparando|corrida|viagem|embarque|encontre|placa|destino|\bmin\b|\bkm\b/i;

// mensagem, e-mail e banco pelo nome do app, para quando o app não diz a categoria
const RECADOS = new Set([
  "com.whatsapp", "com.whatsapp.w4b", "com.facebook.orca", "com.facebook.mlite", "org.telegram.messenger", "com.instagram.android",
  "com.google.android.apps.messaging", "com.samsung.android.messaging", "com.android.mms", "org.thoughtcrime.securesms",
  "com.google.android.gm", "com.microsoft.office.outlook", "com.yahoo.mobile.client.android.mail",
  "com.nu.production", "com.itau", "com.bradesco", "br.com.bb.android", "br.com.gabba.Caixa", "com.santander.app", "br.com.intermedium",
  "com.c6bank.app", "com.picpay", "com.mercadopago.wallet",
]);
const CATEGORIAS_DE_RECADO = new Set(["msg", "email", "social"]);

export type TipoNaIlha = "andamento" | "aviso";

export function tipoNaIlha(a: AvisoParaIlha): TipoNaIlha | null {
  if (a.categoria === "promo") return null;
  if (a.categoria === "navigation" || a.categoria === "stopwatch") return "andamento";
  if (CATEGORIAS_DE_RECADO.has(a.categoria ?? "") || RECADOS.has(a.pacote)) return a.fixo ? null : "aviso";
  if (ROTA_E_TEMPO.has(a.pacote)) return a.fixo ? "andamento" : null;
  if (CORRIDA_ENTREGA.has(a.pacote) || LOJAS.has(a.pacote)) return a.fixo || EM_ANDAMENTO.test(`${a.titulo} ${a.texto}`) ? "andamento" : null;
  return null;
}

/**
 * O desenho da ilha, em UM lugar só: a ilha da tela inicial (telas/Ilha.tsx + index.css, via variáveis
 * --ilha-*) e a ilha por cima dos outros apps (nativo/src/IlhaFlutuante.java, constantes ILHA_*) usam
 * exatamente estes números — é a MESMA ilha nos dois lugares (Toni, 2026-12-21). Mudou aqui, mude lá:
 * o teste app/teste/ilha.test.mjs confere os três lados e quebra se um divergir.
 * Tamanhos em px da web = dp do Android.
 */
export const ILHA_DESENHO = {
  fundo: "#050408",
  neon: "#22d3ee",
  raio: 28,
  /** forma Notch: cantos de cima menores, como extensão do recorte da câmera */
  raioNotchCima: 12,
  raioNotchBaixo: 26,
  /** barra de notificações preta: a ilha encaixa nela, sem canto em cima */
  raioBarraPretaBaixo: 26,
  /** distância do alto (abaixo da barra de notificações) */
  topo: 4,
  largura: 290,
  margem: 24,
  /** com música ou corrida a ilha alarga para caber o player */
  larguraMusica: 340,
  margemMusica: 16,
  larguraAberta: 520,
  margemAberta: 20,
  topoAltura: 46,
  topoAlturaMusica: 50,
  topoPadV: 6,
  topoPadH: 18,
  topoPadEsqMusica: 14,
  topoPadDirMusica: 2,
  topoGap: 10,
  topoGapMusica: 8,
  texto: 14,
  faixaArtista: 12,
  /** player: botões sem fundo, ícone de traço branco (nada de emoji nem círculo) */
  controleLargura: 34,
  controleAltura: 44,
  controleIcone: 18,
  controlesPadDir: 6,
  /** a carinha: olhinhos brancos com pupila, ondas neon quando a música toca */
  faceAltura: 24,
  faceGap: 5,
  olhoLargura: 15,
  olhoAltura: 19,
  pupila: 8,
  pupilaEsq: 4,
  pupilaTopo: 6,
  ondaLargura: 3,
  ondaAltura: 18,
  /** painel aberto: cartões e ações */
  itemFundo: "#ffffff14",
  itemRaio: 18,
  acaoFundo: "#ffffff1f",
  acaoRaio: 20,
  acaoAltura: 40,
} as const;

/** Corrida ou entrega: ganha o carrinho (ou a moto) andando. */
export function veiculo(a: AvisoParaIlha): "carro" | "moto" | null {
  if (LOJAS.has(a.pacote) || /ifood|rappi|ubercab\.eats/.test(a.pacote)) return "moto";
  return CORRIDA_ENTREGA.has(a.pacote) ? "carro" : null;
}
