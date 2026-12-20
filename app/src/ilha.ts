// A ilha tem dois tipos de coisa: "andamento" (corrida, entrega, rota, cronômetro) fica fixo;
// "aviso" (mensagem, e-mail, banco) aparece um instante e a ilha volta para o que estava.
export interface AvisoParaIlha { pacote: string; titulo: string; texto: string; categoria?: string; fixo?: boolean }

const CORRIDA_ENTREGA = new Set([
  "com.ubercab", "com.ubercab.eats", "com.app99.passenger", "com.taxis99", "sinet.startup.inDriver", "com.cabify.rider",
  "br.com.brainweb.ifood", "com.grability.rappi", "com.xiaojukeji.didi.brazil.customer",
]);
const LOJAS = new Set(["com.mercadolibre", "com.shopee.br", "com.amazon.mShop.android.shopping", "br.com.correios.preatendimento", "com.alibaba.aliexpresshd"]);
const ROTA_E_TEMPO = new Set(["com.google.android.apps.maps", "com.waze", "com.google.android.deskclock"]);
const EM_ANDAMENTO = /a caminho|chega(ndo|r[aá]|u)?\b|saiu para|sa[ií]u para|entrega|motorista|entregador|pedido|preparando|corrida|viagem|\bmin\b/i;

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

/** Ilha interligada ao Marvin (Fase 1): a ilha continua a de sempre — preta, minimalista, olhinhos —
 *  sem ícone ao lado dos olhinhos (Toni não gostou; sinalização pensamos depois), sem luz dourada, sem nome escrito.
 *  SEGURANÇA: a ilha só ABRE o Marvin — nunca manda texto/comando (outro app poderia mandar "apaga…").
 *  Quem ouve, confirma e executa é o Marvin; confirmação nunca pela ilha. */
export const SEGURAR_MARVIN_MS = 800;
/** Toque: sempre abre a ilha normal (o painel de hoje), tenha Marvin ou não.
 *  O Marvin se abre pelo botãozinho dentro da ilha aberta, ou segurando a ilha (abre já falando). */
export function toqueNaIlha(_o: { marvin: boolean; parada: boolean; aberta: boolean }): "painel" {
  return "painel";
}
/** Segurar só vale parado: arrastar (puxar para baixo / jogar para a direita) cancela e o gesto antigo manda. */
export function cancelaSegurar(dx: number, dy: number): boolean {
  return Math.hypot(dx, dy) > 14;
}

/** Corrida ou entrega: ganha o carrinho (ou a moto) andando. */
export function veiculo(a: AvisoParaIlha): "carro" | "moto" | null {
  if (LOJAS.has(a.pacote) || /ifood|rappi|ubercab\.eats/.test(a.pacote)) return "moto";
  return CORRIDA_ENTREGA.has(a.pacote) ? "carro" : null;
}
