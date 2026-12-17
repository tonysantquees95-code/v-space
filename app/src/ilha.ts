// O que merece a ilha: só o que se mexe (corrida, entrega, rota, cronômetro). Mensagem, banco e e-mail ficam na barra do Android.
export interface AvisoParaIlha { pacote: string; titulo: string; texto: string; categoria?: string; fixo?: boolean }

const CORRIDA_ENTREGA = new Set([
  "com.ubercab", "com.ubercab.eats", "com.app99.passenger", "com.taxis99", "sinet.startup.inDriver", "com.cabify.rider",
  "br.com.brainweb.ifood", "com.grability.rappi", "com.xiaojukeji.didi.brazil.customer",
]);
const LOJAS = new Set(["com.mercadolibre", "com.shopee.br", "com.amazon.mShop.android.shopping", "br.com.correios.preatendimento", "com.alibaba.aliexpresshd"]);
const ROTA_E_TEMPO = new Set(["com.google.android.apps.maps", "com.waze", "com.google.android.deskclock"]);
const EM_ANDAMENTO = /a caminho|chega(ndo|r[aá]|u)?\b|saiu para|sa[ií]u para|entrega|motorista|entregador|pedido|preparando|corrida|viagem|\bmin\b/i;

export function vaiParaIlha(a: AvisoParaIlha): boolean {
  if (a.categoria === "promo" || a.categoria === "msg" || a.categoria === "email" || a.categoria === "social") return false;
  if (a.categoria === "navigation" || a.categoria === "stopwatch") return true;
  if (ROTA_E_TEMPO.has(a.pacote)) return !!a.fixo;
  if (CORRIDA_ENTREGA.has(a.pacote) || LOJAS.has(a.pacote)) return !!a.fixo || EM_ANDAMENTO.test(`${a.titulo} ${a.texto}`);
  return false;
}
