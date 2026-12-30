// Telas que o teste visual do V-Space visita: [nome, modo, passos]. O app roda no motor de demonstração (sem celular).
import { readFileSync } from "node:fs";
const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
const TERMOS = src("apresentacao.ts").match(/VERSAO_DOS_TERMOS\s*=\s*(\d+)/)[1];

const it = (pacote) => ({ tipo: "app", pacote });
const banco = (extra = {}) => JSON.stringify({
  v: 1, modo: "grade", relogio: true, ocultos: [],
  tema: { id: "vetorial", cor: "#22d3ee", cor2: "#e879f9", fundo: "aurora", fundoCor: "#0b1020", forma: "squircle", tamanho: 56, rotulos: true, gaveta: "lista", botoes: "degrade" },
  layout: {
    colunas: 4, linhas: 5,
    dock: ["com.google.android.dialer", "com.google.android.apps.messaging", "com.android.chrome", "com.google.android.GoogleCamera"],
    pastas: [{ id: "jogos", nome: "Jogos", apps: ["demo.jogo1", "demo.jogo2"] }, { id: "dinheiro", nome: "Dinheiro", apps: ["demo.banco", "demo.carteira", "demo.pagar"] }],
    paginas: [
      [it("com.tonimarques.sextafeira"), it("tech.vetorial.vindex"), it("tech.vetorial.vortex"), it("tech.vetorial.velox"), it("tech.vetorial.vyntem"), it("tech.vetorial.voxix"), it("tech.vetorial.drive"), { tipo: "pasta", id: "jogos" }, { tipo: "pasta", id: "dinheiro" }, it("demo.galeria"), it("demo.relogio"), it("demo.calculadora"), it("demo.agenda"), it("demo.contatos"), it("demo.config"), it("demo.loja"), it("demo.video"), it("demo.zap"), it("demo.insta"), it("demo.mapas")],
      [it("demo.email"), it("demo.fotos"), it("demo.musica"), it("demo.gov")],
    ],
  },
  ...extra,
});
const comWidgets = JSON.stringify({ ...JSON.parse(banco()), widgets: [{ id: "w1", tipo: "relogio-analogico" }, { id: "w2", tipo: "clima", cidade: "Porto Alegre, Rio Grande do Sul", lat: -30.033, lon: -51.23 }, { id: "w3", tipo: "bateria" }, { id: "w4", tipo: "agenda" }] });
const grande = JSON.stringify({ ...JSON.parse(banco()), tema: { ...JSON.parse(banco()).tema, tamanho: 72, rotulos: true }, layout: { ...JSON.parse(banco()).layout, colunas: 6, linhas: 7, paginas: [JSON.parse(banco()).layout.paginas.flat()] } });
const redondo = JSON.stringify({ ...JSON.parse(banco()), tema: { ...JSON.parse(banco()).tema, forma: "circulo", rotulos: false, gaveta: "grade", fundo: "neon", cor: "#fb923c", cor2: "#f43f5e", fundoCor: "#14080a" } });

const FAVS = ["com.google.android.dialer", "com.google.android.apps.messaging", "com.android.chrome", "tech.vetorial.vindex", "com.tonimarques.sextafeira", "demo.email", "demo.fotos"];
const orbeDirecional = (extra = {}) => JSON.stringify({ ...JSON.parse(cats()), orbe: { ligado: true, espera: 350, modelo: "direcional", atalhos: ["menu", "pesquisa", "gaveta", "widgets", "estudio", "configuracoes"] }, ...extra });
const cats = (extra = {}) => JSON.stringify({ ...JSON.parse(banco()), modo: "categorias", favoritos: FAVS, widgets: [{ id: "w1", tipo: "relogio-digital" }, { id: "w2", tipo: "bateria" }], ...extra });
// segurar o vazio abre o orbe; o menu antigo está no botão Menu
const abrirMenuVazio = async (p, onde) => { await p.locator(onde).first().click({ button: "right", position: { x: 6, y: 6 } }); await p.getByRole("button", { name: "Menu", exact: true }).click(); };
const entrar = async (p, nome) => { await p.getByRole("button", { name: new RegExp(`^${nome},`) }).click(); await p.waitForTimeout(250); };

const SESSAO = JSON.stringify({ token: "demo", email: "demo@vetorial.tech", nome: "Demo" });
const DICAS_VISTAS = JSON.stringify(["categorias", "orbe", "cima", "dois-dedos", "segurar"]);
const base = { "vspace.sessao": SESSAO, "vhome.tour": "1", "vhome.termos": TERMOS, "vhome.novidades.vistas": "9999", "vhome.permissoes": "3", "vspace.dicas.v1": DICAS_VISTAS };
const CLIMA_CACHE = JSON.stringify({ chave: "-30.033,-51.23", quando: Date.now(), clima: { temp: 28, codigo: 0, max: 29, min: 20, vento: 10, dia: true } });
const _h = Array.from({ length: 24 }, (_, i) => `2026-11-19T${String(i).padStart(2, "0")}:00`);
const PREV_CACHE = JSON.stringify({ chave: "-30.033,-51.23", quando: Date.now(), dados: { hourly: { time: [..._h, ..._h.map((x) => x.replace("19T", "20T"))], temperature_2m: Array(48).fill(27), weather_code: Array(48).fill(1) }, daily: { time: ["2026-11-19", "2026-11-20", "2026-11-21", "2026-11-22", "2026-11-23", "2026-11-24"], temperature_2m_max: [29, 28, 29, 24, 27, 26], temperature_2m_min: [20, 20, 20, 19, 17, 18], weather_code: [0, 61, 1, 3, 0, 2] } } });
const W = (tipo, i, x, y, w, h, extra = {}) => ({ id: `n${i}`, tipo, x, y, w, h, estilo: "vidro", ...extra });
const CLIMA_W = { id: "c1", tipo: "clima", x: 0, y: 0, w: 4, h: 2, estilo: "vidro", cidade: "Porto Alegre", lat: -30.033, lon: -51.23 };
const livre = async (p) => { await p.waitForTimeout(150); };
// segurar de verdade (o aperto longo dispara aos 480 ms): centro do elemento, ou um ponto dele
const segurar = async (p, alvo, dx, dy) => { const b = await alvo.boundingBox(); await p.mouse.move(b.x + (dx ?? b.width / 2), b.y + (dy ?? b.height / 2)); await p.mouse.down(); await p.waitForTimeout(700); await p.mouse.up(); await p.waitForTimeout(150); return b; };
const abrirGaveta = async (p) => { await p.getByRole("button", { name: "Todos os apps" }).click(); await p.getByRole("dialog", { name: "Todos os apps" }).waitFor(); };
const abrirEstudio = async (p) => { await p.getByRole("button", { name: "Abrir o Estúdio" }).click(); await p.getByRole("dialog", { name: "Estúdio" }).waitFor(); await aba(p, "Visual"); };
const clicarRotulo = async (p, rotulo) => { await p.evaluate((r) => { const b = [...document.querySelectorAll("button")].find((x) => x.getAttribute("aria-label") === r); if (!b) throw new Error("sem botão " + r); b.scrollIntoView({ block: "center" }); b.click(); }, rotulo); };
const buscarWidget = async (p, termo) => { await p.evaluate((t) => { const i = document.querySelector('input[aria-label="Widgets de pesquisa"]'); if (!i) throw new Error("sem busca de widgets"); const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set; setter.call(i, t); i.dispatchEvent(new Event("input", { bubbles: true })); }, termo); await p.waitForTimeout(200); };
const clicarAba = async (p, nome) => { await p.evaluate((n) => { const b = [...document.querySelectorAll('[role="tab"]')].find((x) => x.textContent.trim() === n); if (!b) throw new Error("sem aba " + n); b.scrollIntoView({ block: "center" }); b.click(); }, nome); await p.waitForTimeout(200); };
const widgetsGuardados = async (p) => p.evaluate(() => { try { const j = JSON.parse(localStorage.getItem("vhome.banco") || "{}"); return (j.banco ?? j).widgets || []; } catch { return []; } });
const diagnostico = async (p) => p.evaluate(() => ({ abas: [...document.querySelectorAll('[role="tab"][aria-selected="true"]')].map((e) => e.textContent.trim()), erro: document.querySelector(".editor-painel")?.textContent.slice(0, 300), estudio: !!document.querySelector('[role="dialog"][aria-label="Estúdio"]'), tela: document.body.innerText.replace(/\s+/g, " ").slice(0, 400) }));
const aba = async (p, nome) => { await p.getByRole("tab", { name: nome, exact: true }).click(); await p.waitForTimeout(150); };
const quantos = (p) => p.locator(".pagina").first().locator(".app-cel").count();

export default {
  porta: 4183,
  espera: 700,
  guardado: (modo) => ({
    primeira: {},
    atualizou: { ...base, "vhome.novidades.vistas": "0", "vhome.banco": banco() },
    normal: base,
    completo: { ...base, "vhome.banco": banco() },
    grande: { ...base, "vhome.banco": grande },
    widgets: { ...base, "vhome.banco": comWidgets },
    widgetsLivres: { ...base, "vhome.banco": cats({ widgets: [{ id: "w1", tipo: "relogio-analogico", x: 0, y: 0, w: 2, h: 2, estilo: "fosco" }, { id: "w2", tipo: "bateria", x: 2, y: 0, w: 2, h: 2, estilo: "transparente" }, { id: "w3", tipo: "agenda", x: 0, y: 2, w: 4, h: 2, estilo: "solido" }] }) },
    redondo: { ...base, "vhome.banco": redondo },
    semConta: { "vhome.tour": "1", "vhome.termos": TERMOS, "vhome.novidades.vistas": "9999", "vhome.permissoes": "3", "vspace.dicas.v1": DICAS_VISTAS, "vhome.banco": cats() },
    dicas: { ...base, "vspace.dicas.v1": "[]", "vhome.banco": cats() },
    trilhoRotulos: { ...base, "vhome.banco": cats({ trilhoRotulos: "sempre" }) },
    orbeDirecional: { ...base, "vhome.banco": orbeDirecional() },
    externoPendente: { ...base, "vhome.banco": cats({ widgets: [
      { id: "x1", tipo: "externo", x: 0, y: 0, w: 4, h: 2, estilo: "vidro", provider: "com.google.android.calendar/Mes", appId: 101, titulo: "Agenda: Visualização por mês" },
      { id: "x2", tipo: "externo", x: 0, y: 2, w: 4, h: 2, estilo: "vidro", provider: "com.exemplo.sumiu/Widget", appId: -1, titulo: "App sumido: Widget" }] }) },
    categorias: { ...base, "vhome.banco": cats() },
    ingles: { ...base, "vspace.idioma": "en", "vhome.banco": banco() },
    inglesTour: { "vspace.idioma": "en" },
    blocos: { ...base, "vhome.banco": cats({ modo: "blocos" }) },
    minimalista: { ...base, "vhome.banco": cats({ modo: "minimalista" }) },
    barraEmbaixo: { ...base, "vhome.banco": cats({ trilho: "inferior" }) },
    permissoesNovas: { ...base, "vhome.permissoes": "0", "vhome.banco": cats() },
    categoriasBloqueado: { ...base, "vhome.banco": cats({ bloqueado: true }) },
    widgetsNovos: { ...base, "vhome.banco": cats({ widgets: [
      { id: "w1", tipo: "calendario", x: 0, y: 0, w: 4, h: 4, estilo: "vidro" }, { id: "w2", tipo: "notas", x: 0, y: 4, w: 2, h: 2, estilo: "fosco", texto: "Comprar pão\nLigar para o dentista" },
      { id: "w3", tipo: "contagem", x: 2, y: 4, w: 2, h: 2, estilo: "solido", titulo: "Viagem", data: "2027-01-10" }, { id: "w4", tipo: "frase", x: 0, y: 6, w: 4, h: 2, estilo: "vidro" },
      { id: "w5", tipo: "pomodoro", x: 0, y: 8, w: 2, h: 2, estilo: "fosco" }, { id: "w6", tipo: "mundo", x: 0, y: 10, w: 4, h: 2, estilo: "transparente" }] }) },
    catalogoRelogios: { ...base, "vhome.banco": cats({ widgets: [W("relogio-alto", 1, 0, 0, 4, 4), W("relogio-compacto", 2, 0, 4, 2, 1), W("relogio-empilhado", 3, 2, 4, 2, 2), W("relogio-vidro", 4, 0, 6, 4, 3), W("relogio-editorial", 5, 0, 9, 4, 2), W("relogio-flip", 6, 0, 11, 4, 2), W("relogio-largo", 7, 0, 13, 4, 2)] }) },
    catalogoInfo: { ...base, "vhome.banco": cats({ widgets: [CLIMA_W, W("relogio-grande", 1, 0, 2, 4, 2), W("relogio-agenda", 2, 0, 4, 4, 2), W("relogio-clima", 3, 0, 6, 4, 1), W("relogio-progresso", 4, 0, 7, 4, 2), W("saudacao", 5, 0, 9, 4, 2), W("relance", 6, 0, 11, 4, 1), W("pesquisa", 7, 0, 12, 4, 1), W("mes-dia", 8, 0, 13, 4, 2), W("semana", 9, 0, 15, 4, 2), W("proximos", 10, 0, 17, 4, 2), W("saude-bateria", 11, 0, 19, 2, 2), W("linha-status", 12, 2, 19, 2, 1)] }), "vhome.clima": CLIMA_CACHE, "vhome.previsao": PREV_CACHE },
    catalogoTempo: { ...base, "vhome.banco": cats({ widgets: [CLIMA_W, W("tempo", 1, 0, 2, 2, 2), W("orbita", 2, 2, 2, 2, 2), W("tipo-clima", 3, 0, 4, 4, 2), W("previsao", 4, 0, 6, 4, 2), W("por-hora", 5, 0, 8, 4, 1), W("relogio-vidro", 6, 0, 9, 4, 3)] }), "vhome.clima": CLIMA_CACHE, "vhome.previsao": PREV_CACHE },
    catalogoMusica: { ...base, "vhome.banco": cats({ widgets: [W("musica-capa", 1, 0, 0, 2, 2), W("musica-brilho", 2, 2, 0, 2, 2), W("musica-compacto", 3, 0, 2, 4, 1), W("musica-disco", 4, 0, 3, 4, 2), W("musica-tocando", 5, 0, 5, 4, 2)] }) },
    widgetsExterno: { ...base, "vhome.banco": cats({ widgets: [W("relogio-compacto", 1, 0, 0, 2, 1), { id: "x1", tipo: "externo", x: 0, y: 1, w: 4, h: 3, estilo: "vidro", provider: "com.google.android.calendar/Mes", appId: 101, titulo: "Agenda: Visualização por mês" }] }) },
    categoriasVazio: { ...base, "vhome.banco": cats({ favoritos: [], widgets: [] }) },
    orbeLeque: { ...base, "vhome.banco": cats({ orbe: { modelo: "leque" } }) },
    orbeLista: { ...base, "vhome.banco": cats({ orbe: { modelo: "lista" } }) },
    orbeGrade: { ...base, "vhome.banco": cats({ orbe: { modelo: "grade" } }) },
    relogioSegundos: { ...base, "vhome.banco": cats({ visual: { relogioSeg: true } }) },
    ilhaParada: { ...base, "vhome.banco": cats(), "demo.musica": "0", "demo.avisos": "0" },
    ilhaMusica: { ...base, "vhome.banco": cats(), "demo.avisos": "0" },
    trilhoSalto: { ...base, "vhome.banco": cats({ trilhoMovimento: "salto" }) },
    trilhoPilula: { ...base, "vhome.banco": cats({ trilhoMovimento: "pilula" }) },
    trilhoSaltoInferior: { ...base, "vhome.banco": cats({ trilhoMovimento: "salto", trilho: "inferior" }) },
  }[modo] ?? base),
  respostas: {},
  cenarios: [
    ["primeira-abertura", "primeira", async (p) => { await p.getByText("Bem-vindo ao V-Space").waitFor(); }],
    ["ingles-tour", "inglesTour", async (p) => { await p.getByText("Welcome to V-Space").waitFor(); await p.getByRole("button", { name: "Next ›" }).click(); await p.getByText("Home screen and dock").waitFor(); }],
    ["ingles-inicio-gaveta", "ingles", async (p) => { await p.getByRole("button", { name: "All apps" }).click(); await p.getByRole("dialog", { name: "All apps" }).waitFor(); await p.getByText("Organize into categories").waitFor(); }],
    ["ingles-estudio-ajustes", "ingles", async (p) => { await p.getByRole("button", { name: "Open Studio" }).click(); await p.getByRole("dialog", { name: "Studio" }).waitFor(); await aba(p, "Settings"); await aba(p, "Daily use"); await p.getByRole("group", { name: "Interface language" }).scrollIntoViewIfNeeded(); await p.getByRole("button", { name: "English" }).waitFor(); }],
    ["apresentacao-permissoes", "primeira", async (p) => { for (let i = 0; i < 14 && !(await p.getByText("Lista de apps instalados").isVisible()); i++) await p.getByRole("button", { name: /Próximo|Continuar/ }).click(); await p.getByText("Lista de apps instalados").waitFor(); }],
    ["apresentacao-termos", "primeira", async (p) => { for (let i = 0; i < 14 && !(await p.getByText("Lista de apps instalados").isVisible()); i++) await p.getByRole("button", { name: /Próximo|Continuar/ }).click(); await p.getByRole("button", { name: "Continuar" }).click(); await p.getByRole("heading", { name: "Termos de uso" }).waitFor(); }],
    ["o-que-ha-de-novo", "atualizou", async (p) => { await p.getByText("O que há de novo").first().waitFor(); }],
    // regressão da tela preta: fechar "O que há de novo" tem que mostrar a tela inicial (hooks fora de ordem derrubavam o app)
    ["novidades-fecha-e-mostra-inicio", "atualizou", async (p) => { await p.getByText("O que há de novo").first().waitFor(); await p.getByRole("button", { name: "Entendi" }).click(); await p.waitForSelector(".inicio", { timeout: 5000 }); }],
    ["inicio-primeira-vez", "normal", livre],
    ["inicio", "completo", livre],
    ["inicio-pagina-2", "completo", async (p) => { await p.getByRole("tab", { name: "Ir para a página 2" }).click(); await p.waitForTimeout(500); }],
    ["inicio-grade-grande", "grande", livre],
    ["inicio-redondo", "redondo", livre],
    ["menu-app", "completo", async (p) => { await p.getByRole("button", { name: "Vindex", exact: true }).first().click({ button: "right" }); await p.getByRole("dialog", { name: "Vindex" }).waitFor(); }],
    ["menu-dock", "completo", async (p) => { await p.getByRole("button", { name: "Chrome" }).click({ button: "right" }); await p.getByRole("dialog", { name: "Chrome" }).waitFor(); }],
    ["menu-desinstalar", "completo", async (p) => {
      await p.getByRole("button", { name: "Galeria", exact: true }).first().click({ button: "right" });
      await p.getByRole("button", { name: "Desinstalar" }).click(); await p.getByText("O Android vai pedir a sua confirmação").waitFor();
    }],
    ["agrupar", "completo", async (p) => {
      await p.getByRole("button", { name: "Galeria", exact: true }).first().click({ button: "right" });
      await p.getByRole("button", { name: "Agrupar em pasta…" }).click(); await p.getByRole("dialog", { name: /Agrupar Galeria/ }).waitFor();
    }],
    ["pasta-aberta", "completo", async (p) => { await p.getByRole("button", { name: "Pasta Dinheiro" }).click(); await p.getByRole("dialog", { name: /Pasta Dinheiro/ }).waitFor(); }],
    ["remover-da-tela", "completo", async (p) => {
      const antes = await quantos(p);
      await p.getByRole("button", { name: "Galeria", exact: true }).first().click({ button: "right" });
      await p.getByRole("button", { name: "Remover da tela inicial" }).click(); await p.waitForTimeout(250);
      if ((await quantos(p)) !== antes - 1) throw new Error("o app não saiu da tela inicial");
    }],
    ["colocar-no-dock", "completo", async (p) => {
      // o dock começa com 4: cabe mais um (o limite é 5)
      await p.getByRole("button", { name: "Galeria", exact: true }).first().click({ button: "right" });
      await p.getByRole("button", { name: "Colocar no dock" }).click(); await p.waitForTimeout(250);
      if ((await p.locator(".dock .dock-cel").count()) !== 6) throw new Error("o app não foi para o dock");
    }],
    ["gaveta", "completo", abrirGaveta],
    ["gaveta-grade", "redondo", abrirGaveta],
    ["gaveta-letra", "completo", async (p) => { await abrirGaveta(p); const l = p.getByRole("button", { name: "Ir para a letra V" }); if (await l.isVisible().catch(() => false)) await l.click(); await p.waitForTimeout(400); }],
    ["gaveta-busca", "completo", async (p) => { await abrirGaveta(p); await p.getByRole("button", { name: "Pesquisar", exact: true }).click(); await p.getByRole("textbox", { name: "Pesquise qualquer coisa" }).fill("cam"); await p.getByRole("dialog", { name: "Pesquisar" }).getByText("Melhor resultado").waitFor(); }],
    ["gaveta-busca-vazia", "completo", async (p) => { await abrirGaveta(p); await p.getByRole("button", { name: "Pesquisar", exact: true }).click(); await p.getByRole("textbox", { name: "Pesquise qualquer coisa" }).fill("zzzz"); await p.getByRole("tab", { name: /Aplicativos/ }).waitFor(); await p.getByRole("tab", { name: /Aplicativos/ }).click(); await p.getByText(/Nenhum app com/).waitFor(); }],
    ["busca-config", "completo", async (p) => { await abrirGaveta(p); await p.getByRole("button", { name: "Pesquisar", exact: true }).click(); await p.getByRole("textbox", { name: "Pesquise qualquer coisa" }).fill("colunas"); await p.getByRole("dialog", { name: "Pesquisar" }).getByText("Colunas e linhas").first().waitFor(); }],
    ["busca-inicial", "completo", async (p) => { await abrirGaveta(p); await p.getByRole("button", { name: "Pesquisar", exact: true }).click(); await p.getByRole("textbox", { name: "Pesquise qualquer coisa" }).waitFor(); }],
    ["busca-contatos", "completo", async (p) => { await abrirGaveta(p); await p.getByRole("button", { name: "Pesquisar", exact: true }).click(); await p.getByRole("textbox", { name: "Pesquise qualquer coisa" }).fill("mar"); await p.getByRole("button", { name: "Procurar também nos contatos" }).click(); await p.getByText("Maria Souza").waitFor(); }],
    ["trilho-lupinha-fixa", "categorias", async (p) => { const b = p.locator(".trilho-busca-fixa"); await b.waitFor(); const r = await b.boundingBox(), vp = p.viewportSize(); if (r.y + r.height > vp.height - 2) throw new Error("lupinha fora da tela"); await b.click(); await p.getByRole("dialog", { name: "Pesquisar" }).waitFor(); }],
    ["busca-segurar-app", "categorias", async (p) => { await p.locator(".trilho-busca-fixa").click(); await p.getByRole("textbox", { name: "Pesquise qualquer coisa" }).fill("cam"); const linha = p.getByRole("dialog", { name: "Pesquisar" }).getByRole("button", { name: /segure para opções/ }).first(); await linha.waitFor(); const r = await linha.boundingBox(); await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await p.mouse.down(); await p.waitForTimeout(650); await p.mouse.up(); await p.getByRole("button", { name: /nos favoritos/ }).waitFor(); await p.getByRole("button", { name: /Mover para categoria/ }).waitFor(); }],
    ["gaveta-pela-busca", "completo", async (p) => { const b = p.getByRole("button", { name: "Pesquisar apps" }); if (!(await b.isVisible())) throw new Error("PULAR"); await b.click(); await p.getByRole("dialog", { name: "Pesquisar" }).waitFor(); }],
    ["estudio-visual-inicio", "completo", async (p) => { await abrirEstudio(p); }],
    ["estudio-relogio", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Relógio"); await p.getByText("Cor de destaque").waitFor(); }],
    ["estudio-relogio-detalhes", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Relógio"); await p.getByRole("switch", { name: "Mostrar os segundos" }).click(); await p.getByRole("button", { name: "Restaurar o padrão do relógio" }).waitFor(); }],
    ["menu-tela-vazia", "completo", async (p) => { await abrirMenuVazio(p, ".pagina"); await p.getByRole("dialog", { name: "Tela inicial" }).waitFor(); }],
    ["estudio-papel", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Fundo e papel"); }],
    ["estudio-papel-pronto", "completo", async (p) => {
      await abrirEstudio(p); await aba(p, "Fundo e papel");
      await p.getByRole("button", { name: "Papel Oceano" }).click(); await aba(p, "Ajustar o papel"); await p.getByRole("slider", { name: "Desfoque" }).waitFor();
      await p.getByRole("slider", { name: "Desfoque" }).fill("8"); await p.waitForTimeout(250);
    }],
    ["estudio-papel-luz", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Ajustar o papel"); await p.getByRole("group", { name: "Luz do dia" }).scrollIntoViewIfNeeded(); }],
    ["estudio-papel-favoritos", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Fundo e papel"); await p.getByRole("button", { name: "Papel Oceano" }).click(); await p.getByRole("button", { name: "Guardar o papel atual" }).scrollIntoViewIfNeeded(); await p.getByRole("button", { name: "Guardar o papel atual" }).click(); await p.getByRole("button", { name: "Usar favorito 1" }).waitFor(); }],
    ["estudio-papel-fontes", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Fundo e papel"); await p.getByText("Aplicar no Android").scrollIntoViewIfNeeded(); }],
    ["estudio-papel-geral", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Ajustar o papel"); await p.getByRole("switch", { name: "Papel de parede diário" }).scrollIntoViewIfNeeded(); }],
    ["estudio-apps-disposicao", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Aplicativos"); await p.getByText("Ordem dos apps").waitFor(); }],
    ["estudio-apps-geral", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Aplicativos"); await aba(p, "Selos e novidades"); await p.getByRole("switch", { name: "Apps novos" }).waitFor(); }],
    ["estudio-apps-icones", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Aplicativos"); await aba(p, "Ícone de cada app"); await p.getByText("Escolha uma imagem da galeria").waitFor(); }],
    ["estudio-temas-salvos", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Visual"); await aba(p, "Meus temas"); await p.getByText("Guardar as cores de agora").waitFor(); }],
    ["estudio-temas-compartilhar", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Visual"); await aba(p, "Meus temas"); await p.getByText("Importar tema").scrollIntoViewIfNeeded(); }],
    ["estudio-inicio-superficie", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Início"); await aba(p, "Superfície e dock"); await p.getByText("Material", { exact: true }).waitFor(); }],
    ["estudio-config-gestos", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Configurações"); await aba(p, "Gestos e menu"); await p.getByText("Deslizar para baixo").waitFor(); }],
    ["estudio-config-geral", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Configurações"); await aba(p, "Uso diário"); await p.getByRole("switch", { name: "Vibrar ao segurar" }).waitFor(); }],
    ["estudio-config-menu", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Configurações"); await aba(p, "Gestos e menu"); await p.getByText("Menu de segurar na tela inicial").scrollIntoViewIfNeeded(); }],
    ["estudio-config-privacidade", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Configurações"); await aba(p, "Privacidade e segurança"); await p.getByText("O que fica no aparelho").waitFor(); }],
    ["estudio-widgets-pesquisa", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Widgets"); await p.getByLabel("Widgets de pesquisa").fill("relógio"); await p.getByRole("img", { name: /Prévia de Relógio/ }).first().waitFor(); if (await p.getByRole("img", { name: /Prévia de Bateria/ }).count()) throw new Error("a pesquisa não filtrou"); await p.getByRole("button", { name: "V-Space" }).click(); }],
    ["estudio-inicio-musica", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Início"); await aba(p, "Música e atalhos"); await p.getByText("Largura do player").waitFor(); }],
    ["estudio-temas-saturacao", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Visual"); await aba(p, "Cores"); await p.getByText("Saturação das cores").first().waitFor(); await p.getByRole("button", { name: "Preto e branco" }).click(); }],
    ["estudio-widgets-geral", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Widgets"); await aba(p, "Preferências"); await p.getByText("Unidade de temperatura").first().waitFor(); }],
    ["estudio-config-geral-icones", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Configurações"); await p.getByText("Privacidade").first().waitFor(); await p.getByText("Launcher").first().waitFor(); }],
    ["inicio-widgets", "widgets", async (p) => { const f = p.getByRole("region", { name: "Widgets" }); if (!(await f.isVisible().catch(() => false))) { await p.waitForTimeout(300); if (!(await f.isVisible().catch(() => false))) throw new Error("PULAR"); } await p.waitForTimeout(400); }],
    ["widgets-agenda", "widgets", async (p) => { await p.waitForTimeout(300); if (!(await p.getByText("Reunião de equipe").isVisible().catch(() => false))) throw new Error("PULAR"); }],
    ["widgets-novos", "widgetsNovos", async (p) => { await p.getByRole("region", { name: "Widgets" }).waitFor(); await p.getByRole("article", { name: "Calendário do mês" }).waitFor(); await p.getByRole("article", { name: "Horas pelo mundo" }).waitFor(); await p.waitForTimeout(300); }],
    ["widgets-pomodoro", "widgetsNovos", async (p) => { const a = p.getByRole("article", { name: "Foco (Pomodoro)" }); await a.scrollIntoViewIfNeeded(); await a.getByRole("button", { name: "Iniciar" }).click(); await a.getByRole("button", { name: "Pausar" }).waitFor(); }],
    ["widgets-editar-nota", "widgetsNovos", async (p) => { const a = p.getByRole("article", { name: "Notas" }); await a.scrollIntoViewIfNeeded(); await segurar(p, a, 20, 20); await p.getByRole("dialog", { name: "Mover Notas" }).getByRole("button", { name: "Editar" }).click(); const d = p.getByRole("dialog", { name: "Editar Notas" }); await d.getByRole("button", { name: "Ajustes" }).click(); await d.getByLabel("Texto da nota").fill("Olá mundo"); await a.getByText("Olá mundo").waitFor(); }],
    ["atalhos-lado", "widgetsLivres", async (p) => { if (p.viewportSize().height <= 560) throw new Error("PULAR"); await p.getByRole("navigation", { name: "Atalhos do aparelho" }).waitFor(); const a = await p.getByRole("navigation", { name: "Atalhos do aparelho" }).boundingBox(); const t = await p.getByRole("navigation", { name: "Categorias" }).boundingBox(); if (a.y + a.height > t.y + 2 || a.x < p.viewportSize().width / 2) throw new Error("os atalhos deveriam ficar à direita, acima das categorias"); const f = await p.getByRole("button", { name: "Favoritos e widgets" }).boundingBox(); const topo = await p.evaluate(() => { const n = document.querySelector(".trilho"); return n ? n.scrollTop + "/" + n.scrollHeight + "/" + n.clientHeight : "sem trilho"; }); if (process.env.MEDIR) await p.screenshot({ path: "/tmp/rail.png", clip: { x: p.viewportSize().width - 70, y: 60, width: 70, height: p.viewportSize().height - 60 } }); if (f.y < t.y - 1) throw new Error("o trilho começou rolado: Favoritos fora da vista (" + f.y + " < " + t.y + ")"); }],
    ["gaveta-arrastar-fecha", "completo", async (p) => { await p.getByRole("button", { name: "Todos os apps" }).click(); const g = p.getByRole("dialog", { name: "Todos os apps" }); await g.waitFor(); const c = await g.boundingBox(); await p.touchscreen.tap(c.x + 5, c.y + 5).catch(() => undefined); await g.dispatchEvent("touchstart", { touches: [{ identifier: 1, clientX: 100, clientY: 200, pageX: 100, pageY: 200 }], changedTouches: [{ identifier: 1, clientX: 100, clientY: 200 }] }); await g.dispatchEvent("touchend", { touches: [], changedTouches: [{ identifier: 1, clientX: 100, clientY: 340 }] }); await g.waitFor({ state: "detached" }); }],
    ["catalogo-relogios", "catalogoRelogios", async (p) => { await p.getByRole("region", { name: "Widgets" }).waitFor(); await p.waitForTimeout(500); const r = await p.evaluate(() => { const e = document.querySelector(".widgets-area"); const ruins = []; for (const w of document.querySelectorAll(".widgets-area .widget")) { if (w.scrollWidth > w.clientWidth + 2 || w.scrollHeight > w.clientHeight + 2) ruins.push(w.getAttribute("aria-label") + " " + w.scrollWidth + "x" + w.scrollHeight + " em " + w.clientWidth + "x" + w.clientHeight); } return ruins; }); if (process.env.MEDIR) await p.locator(".widgets-area").screenshot({ path: `/tmp/area-${Date.now()}.png` }); if (r.length) throw new Error("conteúdo maior que o widget: " + r.join("; ")); }],
    ["catalogo-info", "catalogoInfo", async (p) => { await p.getByRole("region", { name: "Widgets" }).waitFor(); await p.waitForTimeout(500); const r = await p.evaluate(() => { const e = document.querySelector(".widgets-area"); const ruins = []; for (const w of document.querySelectorAll(".widgets-area .widget")) { if (w.scrollWidth > w.clientWidth + 2 || w.scrollHeight > w.clientHeight + 2) ruins.push(w.getAttribute("aria-label") + " " + w.scrollWidth + "x" + w.scrollHeight + " em " + w.clientWidth + "x" + w.clientHeight); } return ruins; }); if (process.env.MEDIR) await p.locator(".widgets-area").screenshot({ path: `/tmp/area-${Date.now()}.png` }); if (r.length) throw new Error("conteúdo maior que o widget: " + r.join("; ")); }],
    ["catalogo-tempo", "catalogoTempo", async (p) => { await p.getByRole("region", { name: "Widgets" }).waitFor(); await p.waitForTimeout(500); const r = await p.evaluate(() => { const e = document.querySelector(".widgets-area"); const ruins = []; for (const w of document.querySelectorAll(".widgets-area .widget")) { if (w.scrollWidth > w.clientWidth + 2 || w.scrollHeight > w.clientHeight + 2) ruins.push(w.getAttribute("aria-label") + " " + w.scrollWidth + "x" + w.scrollHeight + " em " + w.clientWidth + "x" + w.clientHeight); } return ruins; }); if (process.env.MEDIR) await p.locator(".widgets-area").screenshot({ path: `/tmp/area-${Date.now()}.png` }); if (r.length) throw new Error("conteúdo maior que o widget: " + r.join("; ")); }],
    ["catalogo-musica", "catalogoMusica", async (p) => { await p.getByRole("region", { name: "Widgets" }).waitFor(); await p.waitForTimeout(500); const r = await p.evaluate(() => { const e = document.querySelector(".widgets-area"); const ruins = []; for (const w of document.querySelectorAll(".widgets-area .widget")) { if (w.scrollWidth > w.clientWidth + 2 || w.scrollHeight > w.clientHeight + 2) ruins.push(w.getAttribute("aria-label") + " " + w.scrollWidth + "x" + w.scrollHeight + " em " + w.clientWidth + "x" + w.clientHeight); } return ruins; }); if (process.env.MEDIR) await p.locator(".widgets-area").screenshot({ path: `/tmp/area-${Date.now()}.png` }); if (r.length) throw new Error("conteúdo maior que o widget: " + r.join("; ")); }],
    ["estudio-widgets-externos", "categoriasVazio", async (p) => { await abrirEstudio(p); await aba(p, "Widgets"); await buscarWidget(p, "Compromissos"); await p.getByRole("img", { name: /Prévia de Compromissos no dia/ }).waitFor(); await clicarRotulo(p, "Adicionar Agenda: Compromissos no dia"); await p.waitForTimeout(600); const ws = await widgetsGuardados(p); if (!ws.some((w) => /Compromissos/.test(w.titulo || ""))) throw new Error("externo não guardado: " + JSON.stringify(ws) + " " + JSON.stringify(await diagnostico(p))); await clicarAba(p, "Na tela"); await p.getByText(/Agenda: Compromissos no dia/).last().waitFor(); }],
    ["widget-externo-reserva", "widgetsExterno", async (p) => { await p.getByRole("region", { name: "Widgets" }).waitFor(); await p.getByText("Agenda: Visualização por mês").waitFor(); }],
    ["widgets-livres", "widgetsLivres", async (p) => { await p.getByRole("region", { name: "Widgets" }).waitFor(); await p.waitForTimeout(400); }],
    ["player-tocando", "widgetsLivres", async (p) => { await p.getByRole("region", { name: "Tocando agora" }).waitFor(); await p.getByText("From Now On").waitFor(); await p.getByRole("button", { name: "Pausar" }).click(); await p.getByRole("button", { name: "Tocar" }).waitFor({ timeout: 6000 }); }],
    ["atalhos-wifi", "widgetsLivres", async (p) => { if (p.viewportSize().height <= 560) throw new Error("PULAR"); await p.getByRole("button", { name: /Wi-Fi conectado/ }).click(); await p.getByText(/ajustes de wifi/).waitFor(); }],
    ["estudio-atalhos", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Início"); await aba(p, "Música e atalhos"); await p.getByRole("switch", { name: "Mostrar a faixa de atalhos" }).scrollIntoViewIfNeeded(); }],
    ["estudio-seguro", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Configurações"); await aba(p, "Privacidade e segurança"); await p.getByRole("button", { name: "Abrir o Espaço seguro" }).scrollIntoViewIfNeeded(); }],
    ["espaco-seguro", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Configurações"); await aba(p, "Privacidade e segurança"); await p.getByRole("button", { name: "Abrir o Espaço seguro" }).scrollIntoViewIfNeeded(); await p.getByRole("button", { name: "Abrir o Espaço seguro" }).click(); await p.getByRole("dialog", { name: "Espaço seguro" }).waitFor(); }],
    ["estudio-previa-volta", "completo", async (p) => { await abrirEstudio(p); if (!(await p.getByRole("button", { name: "Voltar para a tela inicial" }).isVisible())) throw new Error("PULAR"); await p.getByRole("button", { name: "Voltar para a tela inicial" }).click(); await p.getByRole("dialog", { name: "Estúdio" }).waitFor({ state: "detached" }); }],
    ["widgets-editar", "widgetsLivres", async (p) => { const a = p.getByRole("article", { name: "Bateria" }); const antes = await segurar(p, a); const depois = await a.boundingBox(); if (Math.abs(depois.x - antes.x) > 2 || Math.abs(depois.y - antes.y) > 2) throw new Error("o widget pulou ao segurar"); const caixa = p.getByRole("dialog", { name: "Mover Bateria" }); await caixa.getByRole("button", { name: "OK" }).waitFor(); await caixa.getByRole("button", { name: "Editar" }).click(); await p.getByRole("dialog", { name: "Editar Bateria" }).waitFor(); }],
    ["widgets-editar-estilo", "widgetsLivres", async (p) => { const a = p.getByRole("article", { name: "Bateria" }); await segurar(p, a); await p.getByRole("dialog", { name: "Mover Bateria" }).getByRole("button", { name: "Editar" }).click(); const d = p.getByRole("dialog", { name: "Editar Bateria" }); await d.getByRole("button", { name: "Personalizar" }).click(); await d.getByRole("button", { name: "Sólido" }).click(); await d.getByRole("button", { name: "Voltar" }).click(); await d.getByRole("button", { name: "Redimensionar" }).click(); await d.getByRole("button", { name: "Mais baixo" }).click(); await d.getByRole("button", { name: "Voltar" }).click(); await d.getByText("2×1").first().waitFor(); }],
    ["widgets-mover", "widgetsLivres", async (p) => { if (p.viewportSize().height < 560) throw new Error("PULAR"); const a = p.getByRole("article", { name: "Relógio analógico" }); const antes = await segurar(p, a); const caixa = p.getByRole("dialog", { name: "Mover Relógio analógico" }); await caixa.waitFor(); const c = await a.boundingBox(); if (Math.abs(c.x - antes.x) > 2 || Math.abs(c.y - antes.y) > 2) throw new Error("o widget pulou ao segurar para mover"); await p.mouse.move(c.x + c.width / 2, c.y + c.height / 2); await p.mouse.down(); await p.mouse.move(c.x + c.width / 2 + 40, c.y + c.height / 2 + 150, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(200); const n = await a.boundingBox(); if (Math.abs(n.y - c.y) < 20) throw new Error("o widget não se moveu"); await caixa.getByRole("button", { name: "OK" }).click(); await caixa.waitFor({ state: "detached" }); const fim = await a.boundingBox(); if (Math.abs(fim.y - n.y) > 2) throw new Error("o OK não fixou o widget onde ele foi solto"); }],
    ["widget-externo-mover", "widgetsExterno", async (p) => { const a = p.getByRole("article", { name: "Widget de app" }); await a.scrollIntoViewIfNeeded(); const antes = await segurar(p, a); const caixa = p.getByRole("dialog", { name: /Mover Agenda/ }); await caixa.waitFor(); const depois = await a.boundingBox(); if (Math.abs(depois.x - antes.x) > 2 || Math.abs(depois.y - antes.y) > 2) throw new Error("o widget externo pulou ao segurar"); await caixa.getByRole("button", { name: "Editar" }).click(); await p.getByRole("dialog", { name: "Editar Widget de app" }).waitFor(); }],
    // regressão (vídeo do Toni, 1.70): arrastar widget de outro app virava fantasma "Carregando o widget…"
    // duplicado e, com pointercancel do Android, voltava à célula de origem
    ["widget-externo-arrastar", "widgetsExterno", async (p) => { if (p.viewportSize().height < 560) throw new Error("PULAR"); const a = p.getByRole("article", { name: "Widget de app" }); await a.scrollIntoViewIfNeeded(); await segurar(p, a); await p.getByRole("dialog", { name: /Mover Agenda/ }).waitFor(); const c = await a.boundingBox(); await p.mouse.move(c.x + c.width / 2, c.y + c.height / 2); await p.mouse.down(); await p.mouse.move(c.x + c.width / 2, c.y + c.height / 2 + 150, { steps: 8 }); await p.waitForTimeout(150); if (await p.getByText(/Carregando o widget/).count()) throw new Error("fantasma Carregando durante o arrasto"); if ((await p.locator(".widget-fantasma").count()) !== 1) throw new Error("fantasma da célula de destino sumiu/duplicou"); await p.locator(".externo[data-arrastando=true]").getByText("Agenda: Visualização por mês").waitFor(); await p.evaluate(([x, y]) => window.dispatchEvent(new PointerEvent("pointercancel", { clientX: x, clientY: y, bubbles: true })), [c.x + c.width / 2, c.y + c.height / 2]); await p.mouse.up(); await p.waitForTimeout(700); const guardado = await p.evaluate(() => { const j = JSON.parse(localStorage.getItem("vhome.banco") || "{}"); return (j.banco?.widgets || j.widgets || []).find((w) => w.id === "x1"); }); if (!guardado || guardado.y <= 1) throw new Error("pointercancel fez o widget voltar ao lugar: " + JSON.stringify(guardado)); }],
    ["relogio-editar-segurando", "categorias", async (p) => { await segurar(p, p.locator(".cat-corpo > .hora")); const d = p.getByRole("dialog", { name: "Editar o relógio" }); await d.waitFor(); await d.getByRole("button", { name: "Neon", exact: true }).click(); if ((await p.locator(".cat-corpo > .hora").getAttribute("data-estilo")) !== "Neon") throw new Error("o modelo escolhido não valeu na hora"); await d.getByRole("switch", { name: "Mostrar os segundos" }).click(); await d.getByRole("button", { name: "Pronto" }).click(); await d.waitFor({ state: "detached" }); }],
    ["relogio-editar-minimalista", "minimalista", async (p) => { await segurar(p, p.locator(".mini-hora")); const d = p.getByRole("dialog", { name: "Editar o relógio" }); await d.waitFor(); await d.getByRole("button", { name: "Pronto" }).click(); await d.waitFor({ state: "detached" }); }],
    ["categorias-adicionar-botao", "categorias", async (p) => { const b = p.getByRole("button", { name: "Adicionar favoritos" }); await b.waitFor(); const estilo = await b.locator(".glifo-adiciona").evaluate((e) => { const c = getComputedStyle(e); return { borda: c.borderTopStyle, raio: parseFloat(c.borderTopLeftRadius) }; }); if (estilo.borda === "dashed" || estilo.raio < 10) throw new Error("o botão Adicionar continua quadrado tracejado"); }],
    ["estudio-widgets", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Widgets"); await p.getByRole("img", { name: /Prévia de Agenda/ }).waitFor(); }],
    ["menu-criar-pasta", "completo", async (p) => { await abrirMenuVazio(p, ".pagina"); await p.getByRole("button", { name: "Criar pasta" }).click(); await p.getByRole("dialog", { name: "Criar pasta" }).waitFor(); }],
    ["criar-pasta-feita", "completo", async (p) => {
      await abrirMenuVazio(p, ".pagina"); await p.getByRole("button", { name: "Criar pasta" }).click();
      const d = p.getByRole("dialog", { name: "Criar pasta" }); await d.getByRole("button", { name: "Galeria" }).click(); await d.getByRole("button", { name: "Relógio" }).click();
      await d.getByRole("button", { name: "Criar pasta" }).click(); await p.getByRole("button", { name: "Pasta Pasta" }).waitFor();
    }],
    ["estudio-widgets-adicionar", "categoriasVazio", async (p) => {
      await abrirEstudio(p); await aba(p, "Widgets"); await buscarWidget(p, "bateria");
      await clicarRotulo(p, "Adicionar bateria"); await p.waitForTimeout(400); await buscarWidget(p, "relógio analógico"); await clicarRotulo(p, "Adicionar relógio analógico"); await p.waitForTimeout(400); const ws = await widgetsGuardados(p); if (ws.length < 2) throw new Error("widgets não guardados: " + JSON.stringify(ws) + " " + JSON.stringify(await diagnostico(p))); await clicarAba(p, "Na tela"); if ((await p.getByRole("button", { name: /^Remover/ }).count()) !== 2) throw new Error("Na tela sem os 2 widgets: " + JSON.stringify(await diagnostico(p)));
    }],
    ["estudio-icones", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Início"); await aba(p, "Ícones"); }],
    ["estudio-inicio", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Início"); }],
    ["estudio-gaveta", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Aplicativos"); }],
    ["estudio-backup", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Configurações"); await aba(p, "Backup"); await p.getByRole("button", { name: "Salvar backup" }).waitFor(); }],
    ["estudio-launcher", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Configurações"); await aba(p, "Launcher padrão"); await p.getByText("O V-Space é o launcher padrão").waitFor(); }],
    ["estudio-gestos", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Configurações"); await aba(p, "Gestos e menu"); await p.getByRole("switch", { name: "Bloquear layout", exact: true }).waitFor(); }],
    ["estudio-cores", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Cores"); }],
    ["estudio-superficie", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Início"); await aba(p, "Superfície e dock"); await p.getByRole("slider", { name: "Cantos" }).fill("30"); await p.waitForTimeout(200); }],
    ["estudio-dock", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Início"); await aba(p, "Superfície e dock"); await p.getByRole("group", { name: "Estilo do dock" }).scrollIntoViewIfNeeded(); await p.getByRole("group", { name: "Estilo do dock" }).getByRole("button", { name: "Sólido" }).click(); await p.waitForTimeout(200); }],
    ["estudio-pastas", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Início"); await aba(p, "Superfície e dock"); await p.getByRole("group", { name: "Estilo das pastas" }).scrollIntoViewIfNeeded(); await p.getByRole("group", { name: "Estilo das pastas" }).getByRole("button", { name: "Contorno" }).click(); await p.waitForTimeout(200); }],
    ["estudio-pacote-icones", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Início"); await aba(p, "Ícones"); await p.getByRole("button", { name: "Monocromático" }).click(); await p.waitForTimeout(200); }],
    ["estudio-ocultos", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Aplicativos"); await aba(p, "Ocultos"); }],
    ["estudio-backup-refazer", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Configurações"); await aba(p, "Backup"); await p.getByRole("button", { name: "Refazer a tela inicial" }).click(); await p.getByText(/Isso refaz a tela inicial/).waitFor(); }],
    ["estudio-sobre", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Configurações"); await aba(p, "Sobre e ajuda"); }],
    ["sobre-apresentacao", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Configurações"); await aba(p, "Sobre e ajuda"); await p.getByRole("button", { name: "Rever a apresentação" }).click(); await p.getByText("Bem-vindo ao V-Space").waitFor(); }],
    ["sobre-feedback", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Configurações"); await aba(p, "Sobre e ajuda"); await p.getByRole("button", { name: "Enviar feedback" }).click(); await p.getByText(/^FEEDBACK/).waitFor(); await p.waitForTimeout(300); }],
    ["sobre-termos", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Configurações"); await aba(p, "Sobre e ajuda"); await p.getByRole("button", { name: "Termos de uso" }).click(); await p.getByText("1. O que é o V-Space").waitFor(); }],
    ["categorias-inicio", "categorias", livre],
    ["orbe", "categorias", async (p) => { await p.locator(".cat-corpo").click({ button: "right", position: { x: 6, y: 6 } }); const d = p.getByRole("dialog", { name: "Atalhos do Orbit" }); await d.waitFor(); await d.getByRole("button", { name: "Configurações" }).waitFor(); await p.waitForTimeout(300); }],
    ["orbe-estudio-funciona", "categorias", async (p) => { await p.locator(".cat-corpo").click({ button: "right", position: { x: 6, y: 6 } }); await p.getByRole("dialog", { name: "Atalhos do Orbit" }).getByRole("button", { name: "Estúdio" }).click(); await p.getByRole("dialog", { name: "Estúdio" }).waitFor(); }],
    ["orbe-configuracoes", "categorias", async (p) => { await p.locator(".cat-corpo").click({ button: "right", position: { x: 6, y: 6 } }); await p.getByRole("dialog", { name: "Atalhos do Orbit" }).getByRole("button", { name: "Configurações" }).click(); await p.getByRole("dialog", { name: "Estúdio" }).waitFor(); await p.getByText(/Toque num assunto para ir direto a ele/).waitFor(); }],
    ["orbe-leque", "orbeLeque", async (p) => { await p.locator(".cat-corpo").click({ button: "right", position: { x: 6, y: 6 } }); await p.locator(".orbe[data-modelo='leque']").waitFor(); await p.waitForTimeout(300); }],
    ["orbe-lista", "orbeLista", async (p) => { await p.locator(".cat-corpo").click({ button: "right", position: { x: 6, y: 6 } }); await p.locator(".orbe[data-modelo='lista']").waitFor(); await p.waitForTimeout(300); }],
    ["orbe-grade", "orbeGrade", async (p) => { await p.locator(".cat-corpo").click({ button: "right", position: { x: 6, y: 6 } }); await p.locator(".orbe[data-modelo='grade']").waitFor(); await p.waitForTimeout(300); }],
    ["estudio-orbit-modelos", "categorias", async (p) => { await abrirEstudio(p); await aba(p, "Configurações"); await aba(p, "Gestos e menu"); await p.getByRole("button", { name: /Leque/ }).waitFor(); }],
    ["estudio-relogio-segundos", "relogioSegundos", async (p) => { await abrirEstudio(p); await aba(p, "Relógio"); await p.getByText("Sombra longa").waitFor(); const ruins = await p.evaluate(() => [...document.querySelectorAll(".visual-carta")].filter((c) => c.scrollWidth > c.clientWidth + 2).map((c) => c.textContent.trim())); if (ruins.length) throw new Error("cartão do relógio estourando: " + ruins.join(", ")); }],
    ["relogio-segundos-inicio", "relogioSegundos", livre],
    ["saudacao-madrugada", "catalogoInfo", async (p) => { await p.getByText("Boa madrugada").waitFor(); const r = await p.evaluate(() => { const e = document.querySelector(".saud-oi"); return e ? { estourou: e.scrollWidth > e.clientWidth + 2 } : null; }); if (!r || r.estourou) throw new Error("Boa madrugada estourou do widget"); }],
    ["orbe-direcional", "orbeDirecional", async (p) => {
      await p.locator(".cat-corpo").click({ button: "right", position: { x: 6, y: 6 } });
      await p.locator(".orbe[data-modelo='direcional']").waitFor();
      const centro = await p.locator(".orbe-dpad").boundingBox();
      const alvo = await p.locator(".orbe-item[data-acao='estudio']").boundingBox();
      await p.mouse.move(centro.x + centro.width / 2, centro.y + centro.height / 2);
      await p.mouse.down();
      await p.mouse.move(alvo.x + alvo.width / 2, alvo.y + alvo.height / 2, { steps: 12 });
      await p.locator(".orbe-item.destaque[data-acao='estudio']").waitFor();
      await p.waitForTimeout(250);
    }],
    ["orbe-direcional-estudio", "orbeDirecional", async (p) => {
      await p.locator(".cat-corpo").click({ button: "right", position: { x: 6, y: 6 } });
      await p.locator(".orbe[data-modelo='direcional']").waitFor();
      const centro = await p.locator(".orbe-dpad").boundingBox();
      const alvo = await p.locator(".orbe-item[data-acao='estudio']").boundingBox();
      await p.mouse.move(centro.x + centro.width / 2, centro.y + centro.height / 2);
      await p.mouse.down();
      await p.mouse.move(alvo.x + alvo.width / 2, alvo.y + alvo.height / 2, { steps: 12 });
      await p.mouse.up();
      await p.getByRole("dialog", { name: "Estúdio" }).waitFor();
    }],
    ["trilho-salto", "trilhoSalto", async (p) => { await p.locator(".trilho-indicador.salto").waitFor(); await entrar(p, "Jogos"); await p.waitForTimeout(650); if (!(await p.locator(".trilho-indicador.salto").isVisible())) throw new Error("indicador do Salto sumiu"); }],
    ["trilho-pilula", "trilhoPilula", async (p) => { await p.locator(".trilho-indicador.pilula").waitFor(); await entrar(p, "Jogos"); await p.waitForTimeout(550); }],
    ["trilho-salto-inferior", "trilhoSaltoInferior", async (p) => { await p.locator(".trilho-indicador.salto").waitFor(); await p.waitForTimeout(300); }],
    ["estudio-trilho-movimento", "trilhoSalto", async (p) => { await abrirEstudio(p); await aba(p, "Configurações"); await aba(p, "Uso diário"); await p.getByRole("button", { name: /Salto/ }).waitFor(); const sel = p.locator(".trilho-modelo[aria-pressed='true']"); if ((await sel.getAttribute("data-modelo")) !== "salto") throw new Error("modelo Salto não está marcado"); await sel.scrollIntoViewIfNeeded(); await p.waitForTimeout(250); }],
    ["trilho-onda", "categorias", async (p) => {
      const itens = p.locator(".trilho-item");
      const caixa = await itens.nth(2).boundingBox();
      await p.mouse.move(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2);
      await p.mouse.down();
      await p.waitForTimeout(450);
      const alvo = await itens.nth(4).boundingBox();
      await p.mouse.move(alvo.x + alvo.width / 2, alvo.y + alvo.height / 2, { steps: 14 });
      await p.locator(".trilho-nome").waitFor();
      await p.waitForTimeout(250);
    }],
    ["estudio-visual-papel", "completo", async (p) => { await abrirEstudio(p); await aba(p, "Fundo e papel"); await p.getByRole("button", { name: "Papel Oceano" }).waitFor(); }],
    ["orbe-menu", "categorias", async (p) => { await abrirMenuVazio(p, ".cat-corpo"); await p.waitForTimeout(300); }],
    ["barra-embaixo", "barraEmbaixo", livre],
    ["ilha-repouso", "ilhaParada", async (p) => { await p.locator(".ilha .face").waitFor(); if (await p.locator(".ilha").getByText(/Marvin/).count()) throw new Error("a ilha não fala do Marvin"); }],
    ["ilha-musica", "ilhaMusica", async (p) => { await p.locator('.ilha[data-estado="musica"] .ilha-controles').waitFor(); await p.locator(".ilha-controles").getByRole("button", { name: "Pausar" }).waitFor(); if (await p.locator(".ilha .face .onda").count() !== 3) throw new Error("com música tocando a carinha mostra as três ondas"); }],
    ["ilha-editar-segurando", "ilhaParada", async (p) => {
      // no celular a barra de notificações tem altura (no demo é 0): com a barra preta ligada,
      // ela não pode empurrar a ilha da prévia para fora da caixa (bug da foto de 2026-12-25)
      await p.evaluate(() => document.documentElement.style.setProperty("--barra-topo", "64px"));
      await segurar(p, p.locator(".ilha-topo"));
      const d = p.getByRole("dialog", { name: "Personalizar a ilha" }); await d.waitFor();
      const previa = () => p.evaluate(() => { const c = document.querySelector(".ilha-editor-previa").getBoundingClientRect(); const i = document.querySelector(".ilha-editor-previa .ilha"); const r = i.getBoundingClientRect(); return { dentro: r.top >= c.top - 1 && r.bottom <= c.bottom + 1 && r.left >= c.left - 1 && r.right <= c.right + 1, raio: getComputedStyle(i).borderRadius, face: i.querySelector(".face")?.className ?? "" }; });
      const notch = await previa();
      if (!notch.dentro) throw new Error("a ilha da prévia ficou fora da caixa (Notch)");
      await d.getByRole("button", { name: "Pílula", exact: true }).click(); await p.waitForTimeout(450);
      if (await p.locator(".ilha-editor-previa .ilha.notch").count()) throw new Error("o formato Pílula não valeu na hora");
      const pilula = await previa();
      if (!pilula.dentro) throw new Error("a ilha da prévia ficou fora da caixa (Pílula)");
      if (pilula.raio === notch.raio) throw new Error(`a prévia não muda de formato (raio ${pilula.raio} nos dois)`);
      await d.getByRole("button", { name: "Gatinho", exact: true }).click(); await p.waitForTimeout(150);
      if (!(await previa()).face.includes("gato")) throw new Error("a carinha Gatinho não valeu na prévia");
      if (await d.getByText(/Marvin/).count()) throw new Error("o Marvin não entra na ilha");
    }],
    ["relogio-editor-modelos", "categorias", async (p) => { await segurar(p, p.locator(".cat-corpo > .hora")); const d = p.getByRole("dialog", { name: "Editar o relógio" }); await d.waitFor(); const ruins = await p.evaluate(() => [...document.querySelectorAll(".relogio-modelo")].filter((c) => { const a = c.querySelector(".rel-amostra"); const r = c.getBoundingClientRect(); return [...a.querySelectorAll("*")].some((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && (b.left < r.left - 1 || b.right > r.right + 1); }); }).map((c) => c.textContent.trim())); if (ruins.length) throw new Error("modelo do relógio estourando do cartão: " + ruins.join(", ")); }],
    ["relogio-editor-widget-externo", "widgetsExterno", async (p) => { await segurar(p, p.locator(".cat-corpo > .hora")); await p.getByRole("dialog", { name: "Editar o relógio" }).waitFor(); }],
    ["player-arrastar-fora", "widgetsLivres", async (p) => { const pl = p.getByRole("region", { name: /Tocando agora/ }); await pl.waitFor(); await pl.getByRole("button", { name: "Pausar" }).click(); await pl.getByRole("button", { name: "Tocar" }).waitFor({ timeout: 6000 }); const b = await pl.boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.mouse.move(b.x + b.width / 2 + 160, b.y + b.height / 2, { steps: 10 }); await p.mouse.up(); await pl.waitFor({ state: "detached", timeout: 4000 }); }],
    ["orbe-radial", "categorias", async (p) => { await p.locator(".cat-corpo").click({ button: "right", position: { x: 6, y: 6 } }); await p.locator(".orbe[data-radial='true'] .orbe-fatias").waitFor(); if (!(await p.locator(".orbe-numero").count())) throw new Error("Orbit radial sem teclas numeradas"); await p.keyboard.press("Escape"); await p.locator(".orbe").waitFor({ state: "detached" }); }],
    ["ilha-foco", "ilhaParada", async (p) => { await p.locator(".ilha-topo").click(); await p.getByRole("button", { name: "Começar", exact: true }).click(); await p.locator('.ilha[data-estado="foco"]').waitFor(); await p.getByText(/Foco · 2[45]:/).first().waitFor(); }],
    ["busca-conta-pastas", "categorias", async (p) => { await p.locator(".trilho-busca-fixa").click(); await p.getByRole("textbox", { name: "Pesquise qualquer coisa" }).fill("1250*3+90"); await p.getByText("= 3.840").waitFor(); await p.getByRole("textbox", { name: "Pesquise qualquer coisa" }).fill("downloads"); await p.getByRole("dialog", { name: "Pesquisar" }).getByText("Downloads").first().waitFor(); }],
    ["portais-perfis", "categorias", async (p) => { await p.getByRole("button", { name: "Abrir a pasta Downloads" }).waitFor(); await p.getByRole("button", { name: "Perfis", exact: true }).click(); await p.getByRole("menuitem", { name: /Trabalho/ }).waitFor(); }],
    ["ilha-aberta", "categorias", async (p) => { await p.locator(".ilha-topo").click(); await p.getByRole("button", { name: /^Dispensar/ }).first().waitFor(); }],
    ["ilha-resposta", "categorias", async (p) => { await p.locator(".ilha-topo").click(); await p.getByRole("button", { name: "Responder" }).click(); await p.getByPlaceholder("Sua resposta").fill("Chego às oito"); }],
    ["visual-fundo", "categorias", async (p) => { await p.getByRole("button", { name: "Abrir o Estúdio" }).click(); await p.getByRole("button", { name: "Meu fundo ou foto" }).waitFor(); }],
    ["barra-embaixo-pagina", "barraEmbaixo", async (p) => { await entrar(p, "Jogos"); }],
    ["permissoes-atualizacao", "permissoesNovas", async (p) => { await p.getByRole("heading", { name: "Permissões" }).waitFor(); }],
    ["modo-blocos", "blocos", async (p) => { await p.getByRole("button", { name: /^Favoritos, \d+ apps/ }).waitFor(); }],
    ["modo-blocos-aberto", "blocos", async (p) => { await p.getByRole("button", { name: /^Favoritos, \d+ apps/ }).click(); await p.getByRole("button", { name: "Voltar aos blocos" }).waitFor(); await p.getByRole("button", { name: "Voltar aos blocos" }).click(); await p.getByRole("button", { name: /^Favoritos, \d+ apps/ }).waitFor(); }],
    ["modo-minimalista", "minimalista", async (p) => { await p.getByRole("button", { name: "Todos os apps" }).waitFor(); }],
    ["categorias-inicio-vazio", "categoriasVazio", livre],
    ["categorias-pagina", "categorias", async (p) => { await entrar(p, "Social e notícias"); await p.getByText(/\d+ apps?$/).first().waitFor(); }],
    ["categorias-pagina-longa", "categorias", async (p) => { await entrar(p, "Ferramentas e mais"); await p.getByText(/\d+ apps?$/).first().waitFor(); }],
    ["categorias-bloqueado", "categoriasBloqueado", async (p) => { await entrar(p, "Jogos"); const n = await p.getByRole("button", { name: /^Adicionar apps a/ }).count(); if (n) throw new Error("layout bloqueado não deveria mostrar Adiciona"); }],
    ["categorias-menu-app", "categorias", async (p) => { await entrar(p, "Jogos"); await p.getByRole("button", { name: "Corrida Neon" }).click({ button: "right" }); await p.getByRole("dialog", { name: "Corrida Neon" }).waitFor(); await p.getByRole("button", { name: /nos favoritos/ }).waitFor(); }],
    ["categorias-mover", "categorias", async (p) => { await entrar(p, "Jogos"); await p.getByRole("button", { name: "Corrida Neon" }).click({ button: "right" }); await p.getByRole("button", { name: /Mover para categoria/ }).click(); await p.getByRole("dialog", { name: /Mover Corrida Neon/ }).waitFor(); }],
    ["categorias-mover-feito", "categorias", async (p) => {
      await entrar(p, "Jogos"); await p.getByRole("button", { name: "Corrida Neon" }).click({ button: "right" }); await p.getByRole("button", { name: /Mover para categoria/ }).click();
      await p.getByRole("dialog", { name: /Mover/ }).getByRole("button", { name: /Estudos/ }).click(); await p.waitForTimeout(250);
      if (await p.getByRole("button", { name: "Corrida Neon" }).count()) throw new Error("o app devia ter saído de Jogos");
      await entrar(p, "Estudos"); await p.getByRole("button", { name: "Corrida Neon" }).waitFor();
    }],
    ["categorias-adiciona", "categorias", async (p) => { await entrar(p, "Jogos"); await p.getByRole("button", { name: /^Adicionar apps a/ }).click(); await p.getByRole("dialog", { name: /Adicionar a Jogos/ }).waitFor(); }],
    ["categorias-favoritos", "categorias", async (p) => { await p.getByRole("button", { name: "Adicionar favoritos" }).click(); await p.getByRole("dialog", { name: "Favoritos" }).waitFor(); }],
    ["categorias-nova-teclado", "categorias", async (p) => { if (p.viewportSize().height < 560) throw new Error("PULAR"); await p.getByRole("button", { name: "Nova categoria" }).click(); await p.getByRole("dialog", { name: "Nova categoria" }).waitFor(); await p.evaluate(() => document.documentElement.style.setProperty("--teclado", "280px")); await p.getByPlaceholder("Ex.: Trabalho").fill("Trabalho"); await p.waitForTimeout(200); const campo = await p.getByPlaceholder("Ex.: Trabalho").boundingBox(); const vh = p.viewportSize().height; if (!campo || campo.y + campo.height > vh - 280) throw new Error("o campo ficou embaixo do teclado"); const icones = p.getByRole("dialog", { name: "Nova categoria" }).getByRole("button", { name: "Animais" }); await icones.scrollIntoViewIfNeeded(); await icones.click(); await p.getByRole("button", { name: "Salvar" }).scrollIntoViewIfNeeded(); const s = await p.getByRole("button", { name: "Salvar" }).boundingBox(); if (s.y + s.height > vh - 280 + 1) throw new Error("o botão Salvar ficou embaixo do teclado"); }],
    ["categorias-nova-recentes", "categorias", async (p) => { await p.getByRole("button", { name: "Nova categoria" }).click(); const d = p.getByRole("dialog", { name: "Nova categoria" }); await d.waitFor(); await p.getByPlaceholder("Ex.: Trabalho").fill("Novos"); await d.getByRole("button", { name: "Instalados recentemente" }).click(); await d.getByRole("button", { name: "Cor #ffd166" }).click(); await d.getByRole("button", { name: "Esportes" }).scrollIntoViewIfNeeded(); await d.getByRole("button", { name: "Sino" }).click(); await d.getByRole("button", { name: "Salvar" }).click(); await p.getByRole("button", { name: /^Novos, \d+ apps/ }).click(); await p.getByRole("heading", { name: "Novos" }).waitFor(); }],
    ["categorias-nova", "categorias", async (p) => { await p.getByRole("button", { name: "Nova categoria" }).click(); await p.getByRole("dialog", { name: "Nova categoria" }).waitFor(); await p.getByPlaceholder("Ex.: Trabalho").fill("Trabalho"); await p.waitForTimeout(150); }],
    ["categorias-nova-criada", "categorias", async (p) => { await p.getByRole("button", { name: "Nova categoria" }).click(); await p.getByPlaceholder("Ex.: Trabalho").fill("Trabalho"); await p.getByRole("button", { name: "Salvar" }).click(); await p.waitForTimeout(250); await p.getByRole("button", { name: /^Trabalho, 0 apps/ }).waitFor(); }],
    ["organizar-inicio", "categorias", async (p) => { await p.getByRole("button", { name: "Organizar com IA" }).click(); await p.getByRole("dialog", { name: "Organizar com IA" }).waitFor(); }],
    ["organizar-previa", "categorias", async (p) => { await p.getByRole("button", { name: "Organizar com IA" }).click(); await p.getByRole("button", { name: "Organizar agora" }).click(); await p.getByText(/mudam? de categoria/).waitFor({ timeout: 5000 }); }],
    ["organizar-feito", "categorias", async (p) => { await p.getByRole("button", { name: "Organizar com IA" }).click(); await p.getByRole("button", { name: "Organizar agora" }).click(); await p.getByRole("button", { name: "Aplicar" }).click(); await p.getByText(/Pronto!/).waitFor(); }],
    ["estudio-categorias-modo", "categorias", async (p) => { await abrirEstudio(p); await aba(p, "Início"); await aba(p, "Modo da tela"); }],
    ["estudio-categorias-lista", "categorias", async (p) => { await abrirEstudio(p); await aba(p, "Início"); await aba(p, "Categorias"); await p.getByRole("button", { name: "Editar Jogos" }).waitFor(); }],
    ["estudio-categorias-editar", "categorias", async (p) => { await abrirEstudio(p); await aba(p, "Início"); await aba(p, "Categorias"); await p.getByRole("button", { name: "Editar Jogos" }).click(); await p.getByRole("dialog", { name: "Editar categoria" }).waitFor(); }],
    // Vetorial ID não bloqueia a home: sem conta a tela inicial abre, e a conta é pedida no Estúdio
    ["sem-conta-home", "semConta", async (p) => { await p.waitForSelector(".inicio", { timeout: 5000 }); await p.getByRole("button", { name: "Abrir o Estúdio" }).waitFor(); }],
    ["conta-entrada", "semConta", async (p) => { await abrirEstudio(p); await aba(p, "Configurações"); await aba(p, "Conta"); await p.getByRole("button", { name: "Entrar com o Vetorial ID" }).click(); await p.getByRole("dialog", { name: "Entrar com o Vetorial ID" }).waitFor(); await p.getByRole("button", { name: "Entrar", exact: true }).waitFor(); }],
    ["conta-criar", "semConta", async (p) => { await abrirEstudio(p); await aba(p, "Configurações"); await aba(p, "Conta"); await p.getByRole("button", { name: "Entrar com o Vetorial ID" }).click(); await p.getByRole("button", { name: /Não tenho conta/ }).click(); await p.getByText("Senha de recuperação (6 números)").waitFor(); }],
    ["conta-recuperar", "semConta", async (p) => { await abrirEstudio(p); await aba(p, "Configurações"); await aba(p, "Conta"); await p.getByRole("button", { name: "Entrar com o Vetorial ID" }).click(); await p.getByRole("button", { name: "Recuperar" }).click(); await p.waitForTimeout(300); }],
    ["estudio-busca", "categorias", async (p) => { await abrirEstudio(p); await p.getByLabel("Buscar no Estúdio").fill("fonte grande"); await p.getByRole("button", { name: /Acessibilidade: fonte/ }).waitFor(); }],
    ["estudio-acessibilidade", "categorias", async (p) => { await abrirEstudio(p); await aba(p, "Configurações"); await aba(p, "Acessibilidade"); await p.getByText("Tamanho da fonte").waitFor(); }],
    ["estudio-padrao-recomendado", "categorias", async (p) => { await abrirEstudio(p); await aba(p, "Configurações"); await aba(p, "Uso diário"); await p.getByRole("button", { name: "Aplicar o padrão recomendado" }).waitFor(); }],
    ["categorias-trilho-rotulos", "trilhoRotulos", async (p) => { await p.locator(".trilho-item").first().waitFor(); if (await p.locator(".trilho-rotulo").count()) throw new Error("trilho ainda mostra nomes"); }],
    ["dicas-gestos", "dicas", async (p) => { await p.getByRole("button", { name: "Entendi", exact: true }).waitFor(); }],
    ["widget-externo-aguardando-erro", "externoPendente", async (p) => { await p.getByRole("button", { name: "Religar widget" }).waitFor(); await p.getByText(/Aparece no aparelho|Carregando o widget/).first().waitFor(); }],
    ["estudio-conta", "categorias", async (p) => { await abrirEstudio(p); await aba(p, "Configurações"); await aba(p, "Conta"); await p.getByText("demo@vetorial.tech").waitFor(); }],
    ["estudio-config-visao", "categorias", async (p) => { await abrirEstudio(p); await aba(p, "Configurações"); await aba(p, "Visão geral"); await p.getByRole("button", { name: /Gestos e menu/ }).waitFor(); await p.getByRole("button", { name: /Privacidade e segurança/ }).scrollIntoViewIfNeeded(); }],
    ["estudio-config-visao-navega", "categorias", async (p) => { await abrirEstudio(p); await aba(p, "Configurações"); await aba(p, "Visão geral"); await p.getByRole("button", { name: /Gestos e menu/ }).click(); await p.getByText("Orbit de atalhos").first().waitFor(); }],
    ["estudio-uso-diario-trilho", "categorias", async (p) => { await abrirEstudio(p); await aba(p, "Configurações"); await aba(p, "Uso diário"); await p.getByRole("group", { name: "Nome embaixo do ícone do trilho" }).scrollIntoViewIfNeeded(); }],
    ["estudio-grade-mais-colunas", "completo", async (p) => {
      await abrirEstudio(p); await aba(p, "Início"); await aba(p, "Disposição");
      await p.getByRole("button", { name: "Mais colunas" }).click(); await p.getByRole("button", { name: "Mais colunas" }).click(); await p.waitForTimeout(200);
      await p.getByRole("button", { name: "Fechar" }).first().click(); await p.waitForTimeout(250);
      if ((await p.locator(".pagina").first().evaluate((e) => getComputedStyle(e).getPropertyValue("--cols").trim())) !== "6") throw new Error("a grade não passou para 6 colunas");
    }],
  ],
};
