// Busca universal: apps, configurações do próprio V-Space e web. Lógica pura (testada em app/teste).
import { normalizar, type AppInfo } from "./dados.ts";

export interface Ajuste { titulo: string; onde: string; destino: string; chaves: string }
/** Para onde cada configuração leva: "secao/parte" do Estúdio, ou "@organizar" (abre o Organizar com IA). */
export const AJUSTES: Ajuste[] = [
  { titulo: "As cores vêm de", onde: "Visual · Cores", destino: "visual/cores", chaves: "cor cores acento neon tema" },
  { titulo: "Colunas e linhas", onde: "Início · Disposição", destino: "inicio/grade", chaves: "colunas linhas grade tamanho disposicao" },
  { titulo: "Relógio na tela inicial", onde: "Visual · Relógio", destino: "visual/relogio", chaves: "relogio hora data mostrar esconder" },
  { titulo: "Forma do ícone", onde: "Início · Ícones", destino: "inicio/icones", chaves: "forma icone circulo squircle quadrado redondo" },
  { titulo: "Cor do ícone", onde: "Início · Ícones", destino: "inicio/icones", chaves: "cor icone mono tingido vivo" },
  { titulo: "Pacote de ícones", onde: "Início · Ícones", destino: "inicio/icones", chaves: "pacote icones estilo original mono tingido vivo" },
  { titulo: "Tamanho do ícone e nomes", onde: "Início · Ícones", destino: "inicio/icones", chaves: "tamanho icone rotulo rotulos etiqueta nome" },
  { titulo: "Cantos arredondados", onde: "Início · Superfície e dock", destino: "inicio/superficie", chaves: "cantos raio arredondado vidro desfoque superficie" },
  { titulo: "Estilo do dock", onde: "Início · Superfície e dock", destino: "inicio/dock", chaves: "dock barra inferior" },
  { titulo: "Estilo das pastas", onde: "Início · Superfície e dock", destino: "inicio/pastas", chaves: "pasta pastas" },
  { titulo: "Tela inicial: categorias ou grade", onde: "Início · Modo da tela", destino: "categorias/modo", chaves: "modo categorias grade favoritos trilho" },
  { titulo: "Suas categorias", onde: "Início · Categorias", destino: "categorias/lista", chaves: "categoria categorias salas renomear criar apagar ordem" },
  { titulo: "Organizar com IA", onde: "Início · Categorias", destino: "@organizar", chaves: "organizar ia inteligencia artificial separar categorias automatico" },
  { titulo: "Estilo da gaveta", onde: "Aplicativos · Gaveta", destino: "apps/gaveta", chaves: "gaveta lista grade letras" },
  { titulo: "Apps ocultos", onde: "Aplicativos · Ocultos", destino: "apps/ocultos", chaves: "ocultos esconder oculto mostrar" },
  { titulo: "Papel de parede", onde: "Visual · Fundo e papel", destino: "visual/papel", chaves: "papel parede fundo foto galeria wallpaper" },
  { titulo: "Desfoque, escurecimento, cor e vinheta", onde: "Visual · Ajustar o papel", destino: "visual/papel-editor", chaves: "desfoque blur escuro escurecimento saturacao temperatura vinheta cor" },
  { titulo: "Adicionar widget", onde: "Widgets · Adicionar", destino: "widgets/adicionar", chaves: "widget widgets relogio clima bateria agenda" },
  { titulo: "Gerenciar widgets", onde: "Widgets · Na tela", destino: "widgets/gerenciar", chaves: "widget widgets remover" },
  { titulo: "Vetorial ID (conta)", onde: "Configurações · Conta", destino: "config/conta", chaves: "conta vetorial id entrar sair login" },
  { titulo: "Gesto de deslizar para cima", onde: "Configurações · Gestos e menu", destino: "config/gestos", chaves: "gesto deslizar cima pesquisa gaveta" },
  { titulo: "Faixa de atalhos (Wi-Fi, volume, bateria)", onde: "Início · Música e atalhos", destino: "config/atalhos", chaves: "atalhos wifi volume bateria faixa temperatura rede" },
  { titulo: "Player de música na tela inicial", onde: "Início · Música e atalhos", destino: "config/atalhos", chaves: "musica player tocando deezer spotify youtube notificacoes" },
  { titulo: "Bloquear layout", onde: "Configurações · Gestos e menu", destino: "config/gestos", chaves: "bloquear layout travar trava" },
  { titulo: "Backup e restauração", onde: "Configurações · Backup", destino: "config/backup", chaves: "backup restaurar exportar importar salvar" },
  { titulo: "Saturação das cores dos ícones", onde: "Visual · Cores", destino: "visual/cores", chaves: "saturacao cores preto branco suave esmaecido icones" },
  { titulo: "Player de música", onde: "Início · Música e atalhos", destino: "inicio/musica", chaves: "musica player largura capa faixa anterior tocando" },
  { titulo: "Unidade de temperatura e semana", onde: "Widgets · Preferências", destino: "widgets/geral", chaves: "celsius fahrenheit temperatura semana domingo segunda widgets fundo" },
  { titulo: "Gestos da tela inicial", onde: "Configurações · Gestos e menu", destino: "config/gestos", chaves: "gestos deslizar baixo toque duplo dois dedos" },
  { titulo: "Personalizar o menu de segurar", onde: "Configurações · Gestos e menu", destino: "config/menu", chaves: "menu segurar tela inicial opcoes" },
  { titulo: "Privacidade", onde: "Configurações · Privacidade e segurança", destino: "config/privacidade", chaves: "privacidade permissoes dados" },
  { titulo: "Vibrar ao segurar", onde: "Configurações · Uso diário", destino: "config/geral", chaves: "vibrar vibracao haptico" },
  { titulo: "Temas guardados", onde: "Visual · Meus temas", destino: "visual/salvos", chaves: "tema salvo guardar meus temas favoritos" },
  { titulo: "Compartilhar e importar tema", onde: "Visual · Meus temas", destino: "visual/compartilhar", chaves: "compartilhar importar codigo tema animacao bloqueio cadeado" },
  { titulo: "Superfície (vidro, acrílico, cor)", onde: "Início · Superfície e dock", destino: "inicio/superficie", chaves: "vidro acrilico superficie intensidade transparencia dock widget" },
  { titulo: "Abrir pasta como janela", onde: "Início · Superfície e dock", destino: "inicio/pastas", chaves: "pasta abrir janela folha" },
  { titulo: "Ícone de cada app", onde: "Aplicativos · Ícone de cada app", destino: "apps/icones", chaves: "icone icones trocar imagem personalizar app" },
  { titulo: "Ordem da gaveta", onde: "Aplicativos · Gaveta", destino: "apps/gaveta", chaves: "ordem ordenar az recentes usados gaveta" },
  { titulo: "Espaço seguro (banco e governo)", onde: "Configurações · Privacidade e segurança", destino: "config/seguro", chaves: "seguro espaco banco governo privado protegido segundo", },
  { titulo: "Launcher padrão", onde: "Configurações · Launcher padrão", destino: "config/padrao", chaves: "padrao launcher inicio voltar anterior" },
  { titulo: "Procurar atualização", onde: "Configurações · Sobre e ajuda", destino: "config/sobre", chaves: "atualizar atualizacao versao nova" },
  { titulo: "Sobre o V-Space", onde: "Configurações · Sobre e ajuda", destino: "config/sobre", chaves: "sobre termos apresentacao tour ajuda" },
  { titulo: "Fundo e cenas", onde: "Visual · Fundo e papel", destino: "visual/fundo", chaves: "fundo cena cenas papel visual" },
  { titulo: "Estilos, fontes e cores do relógio", onde: "Visual · Relógio", destino: "visual/relogio", chaves: "relogio estilos fontes cor destaque segundos 24 horas tamanho led pontos cartoes anel extenso analogico romano" },
  { titulo: "Ilha no alto da tela", onde: "Visual · Ilha", destino: "visual/ilha", chaves: "ilha musica notificacoes corrida entrega carinha barra preta sobrepor" },
  { titulo: "Luz do dia no papel", onde: "Visual · Ajustar o papel", destino: "visual/papel-luz", chaves: "luz dia sol papel parede" },
  { titulo: "Papéis favoritos", onde: "Visual · Fundo e papel", destino: "visual/papel-favoritos", chaves: "favoritos papel parede guardar" },
  { titulo: "Fontes do papel e aplicar no Android", onde: "Visual · Fundo e papel", destino: "visual/papel-fontes", chaves: "fontes galeria aplicar android bloqueio papel" },
  { titulo: "Papel diário", onde: "Visual · Ajustar o papel", destino: "visual/papel-geral", chaves: "papel diario trocar dia geral" },
  { titulo: "Selos e ponto em app novo", onde: "Aplicativos · Selos e novidades", destino: "apps/geral", chaves: "selos notificacao ponto novo apps geral" },
  { titulo: "Acessibilidade: fonte, movimento e contraste", onde: "Configurações · Acessibilidade", destino: "config/acessibilidade", chaves: "acessibilidade fonte grande texto movimento reduzido animacao contraste papel claro talkback" },
  { titulo: "Rótulos do trilho de categorias", onde: "Configurações · Uso diário", destino: "config/geral", chaves: "trilho rotulos nomes categorias barra lateral embaixo ativa" },
  { titulo: "Movimento do trilho: Onda, Salto ou Pílula", onde: "Configurações · Uso diário", destino: "config/geral", chaves: "trilho movimento onda salto pilula deslizante circulo entalhe barra lateral categorias animacao" },
  { titulo: "Padrão recomendado", onde: "Configurações · Uso diário", destino: "config/geral", chaves: "padrao recomendado opinativo pronto organizar jeito usar" },
  { titulo: "Dicas de gestos", onde: "Configurações · Gestos e menu", destino: "config/gestos", chaves: "dicas gestos ajuda primeira vez mostrar de novo" },
  { titulo: "Visão geral das configurações", onde: "Configurações · Visão geral", destino: "config/visao", chaves: "configuracoes ajustes visao geral mapa assuntos estudio" },
  { titulo: "Idioma / Language", onde: "Configurações · Uso diário", destino: "config/geral", chaves: "idioma language ingles english portugues traducao locale" },
];

/** 3 = o texto começa com a busca; 2 = alguma palavra começa; 1 = contém; 0 = não casa. */
export function pontuar(texto: string, q: string): number {
  const t = normalizar(texto), b = normalizar(q);
  if (!b) return 0;
  if (t.startsWith(b)) return 3;
  const palavras = t.split(/[^a-z0-9]+/).filter(Boolean);
  if (palavras.some((p) => p.startsWith(b))) return 2;
  if (t.includes(b)) return 1;
  // vários termos em qualquer ordem: "code visual" acha "Visual Studio Code"
  const termos = b.split(/\s+/).filter(Boolean);
  if (termos.length > 1 && termos.every((termo) => palavras.some((p) => p.startsWith(termo)) || t.includes(termo))) return 1;
  return 0;
}

/** Apps que casam, do melhor para o pior; empate: os abertos há pouco primeiro, depois ordem alfabética. */
export function buscarApps(apps: AppInfo[], q: string, recentes: string[] = []): AppInfo[] {
  const r = (p: string) => { const i = recentes.indexOf(p); return i < 0 ? 99 : i; };
  return apps.map((a) => ({ a, p: pontuar(a.nome, q) })).filter((x) => x.p > 0)
    .sort((x, y) => y.p - x.p || r(x.a.pacote) - r(y.a.pacote) || normalizar(x.a.nome).localeCompare(normalizar(y.a.nome), "pt-BR") || x.a.pacote.localeCompare(y.a.pacote)).map((x) => x.a);
}

const SO_ANDROID = new Set(["Launcher padrão", "Espaço seguro (banco e governo)", "Fontes do papel e aplicar no Android", "Selos e ponto em app novo"]);
export function buscarAjustes(q: string, android = true): Ajuste[] {
  const termos = normalizar(q).split(/\s+/).filter(Boolean);
  if (!termos.length) return [];
  const pontos = (a: Ajuste): number => {
    let total = 0;
    for (const termo of termos) {
      const p = Math.max(pontuar(a.titulo, termo) * 2, pontuar(a.onde, termo), a.chaves.split(" ").some((c) => c.startsWith(termo)) ? 1 : 0);
      if (!p) return 0;
      total += p;
    }
    return total;
  };
  return AJUSTES.filter((a) => android || !SO_ANDROID.has(a.titulo)).map((a) => ({ a, p: pontos(a) })).filter((x) => x.p > 0).sort((x, y) => y.p - x.p).map((x) => x.a);
}

export interface LinkWeb { id: string; nome: string; url: string }
export function linksWeb(q: string, android = true): LinkWeb[] {
  const t = q.trim().slice(0, 200);
  if (!t) return [];
  const e = encodeURIComponent(t);
  return [
    { id: "google", nome: `Pesquise na web por “${t}”`, url: `https://www.google.com/search?q=${e}` },
    ...(android ? [{ id: "play", nome: `Pesquisar “${t}” no Google Play`, url: `https://play.google.com/store/search?q=${e}&c=apps` }] : []),
    { id: "youtube", nome: `Pesquisar “${t}” no YouTube`, url: `https://www.youtube.com/results?search_query=${e}` },
    { id: "mapas", nome: `Procurar “${t}” no Google Maps`, url: `https://www.google.com/maps/search/?api=1&query=${e}` },
    { id: "wiki", nome: `Procurar “${t}” na Wikipédia`, url: `https://pt.wikipedia.org/w/index.php?search=${e}` },
  ];
}

/** Põe o item no começo da lista, sem repetir, até `max` itens. */
export function registrarRecente(lista: string[], item: string, max = 8): string[] {
  const i = item.trim();
  if (!i) return lista;
  return [i, ...lista.filter((x) => x !== i)].slice(0, max);
}

const CH_BUSCAS = "vspace.buscas", CH_APPS = "vspace.recentes";
const ler = (k: string): string[] => { try { const v = JSON.parse(localStorage.getItem(k) ?? "[]"); return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, 20) : []; } catch { return []; } };
const gravar = (k: string, v: string[]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem armazenamento */ } };
export const buscasRecentes = (): string[] => ler(CH_BUSCAS);
export const guardarBusca = (q: string): void => gravar(CH_BUSCAS, registrarRecente(ler(CH_BUSCAS), q, 8));
export const limparBuscas = (): void => gravar(CH_BUSCAS, []);
export const appsRecentes = (): string[] => ler(CH_APPS);
export const guardarAppRecente = (pacote: string): void => { gravar(CH_APPS, registrarRecente(ler(CH_APPS), pacote, 12)); contarUso(pacote); };
/** Quantas vezes cada app foi aberto pelo V-Space (alimenta a categoria "Mais usados"; nada sai do aparelho). */
const CH_USOS = "vspace.usos";
export function usosDosApps(): Record<string, number> {
  try { const v = JSON.parse(localStorage.getItem(CH_USOS) ?? "{}"); if (!v || typeof v !== "object") return {}; const r: Record<string, number> = {}; for (const [k, n] of Object.entries(v as Record<string, unknown>)) if (typeof n === "number" && Number.isFinite(n) && n > 0 && k.length < 200) r[k] = Math.min(100000, Math.floor(n)); return r; } catch { return {}; }
}
function contarUso(pacote: string): void {
  try { const u = usosDosApps(); u[pacote] = (u[pacote] ?? 0) + 1; const top = Object.entries(u).sort((a, b) => b[1] - a[1]).slice(0, 300); localStorage.setItem(CH_USOS, JSON.stringify(Object.fromEntries(top))); } catch { /* sem armazenamento */ }
}

/** Pastas e ajustes do sistema na busca (desktop): digitar encontra e Enter abre. */
export interface ItemSistema { id: string; nome: string; chaves: string }
export const AJUSTES_SISTEMA: ItemSistema[] = [
  { id: "sistema", nome: "Configurações do sistema", chaves: "configuracoes ajustes sistema painel controle" },
  { id: "wifi", nome: "Wi-Fi e rede", chaves: "wifi rede internet bluetooth conexao" },
  { id: "bateria", nome: "Energia e bateria", chaves: "energia bateria brilho tela suspensao" },
  { id: "inicio", nome: "Tela inicial e área de trabalho", chaves: "inicio area trabalho desktop papel parede" },
];
export function buscarItensSistema<T extends ItemSistema>(itens: readonly T[], q: string): T[] {
  const termos = normalizar(q).split(/\s+/).filter(Boolean);
  if (!termos.length) return [];
  return itens.filter((i) => termos.every((t) => pontuar(i.nome, t) > 0 || i.chaves.split(" ").some((c) => c.startsWith(t))));
}
