// Desktop (Windows/Linux): tela de início em tela cheia, sem prender a pessoa e
// sem comando livre vindo da interface.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ler = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const conf = JSON.parse(ler("desktop/src-tauri/tauri.conf.json"));
const rust = ler("desktop/src-tauri/src/main.rs");
const desktopTs = ler("app/src/desktop.ts");
const appTsx = ler("app/src/App.tsx");

test("desktop abre em tela cheia como tela de início", () => {
  const janela = conf.app.windows[0];
  assert.equal(janela.fullscreen, true);
  assert.equal(conf.productName, "V-Space");
  assert.deepEqual(conf.bundle.targets.sort(), ["appimage", "deb", "nsis"]);
});

test("CSP do desktop sem unsafe-eval nem curinga", () => {
  const csp = conf.app.security.csp;
  assert.ok(!csp.includes("unsafe-eval"));
  assert.ok(!/(^|\s)\*(\s|;|$)/.test(csp));
  assert.ok(csp.includes("frame-src https://venus-servidor.tonysantquees95.workers.dev"));
});

test("saída óbvia: botões visíveis, F11 e Esc", () => {
  assert.ok(appTsx.includes("Tela cheia (F11)"));
  assert.ok(appTsx.includes("Minimizar (Esc)"));
  assert.ok(appTsx.includes('"F11"') && appTsx.includes('"Escape"'));
  // Esc não minimiza por cima de uma janela aberta
  assert.ok(appTsx.includes('querySelector("[role=dialog]")'));
});

test("pastas e ajustes do sistema na tela inicial, só abrir", () => {
  assert.ok(appTsx.includes("Pastas") && appTsx.includes("Ajustes do sistema"));
  assert.ok(rust.includes("listar_pastas") && rust.includes("abrir_pasta") && rust.includes("abrir_ajustes"));
  // nada destrutivo no lado desktop
  assert.ok(!/remove_file|remove_dir|rename\(/.test(rust));
  // a única escrita é o backup exportado em Downloads, com nome saneado
  assert.equal((rust.match(/fs::write/g) ?? []).length, 1);
  assert.ok(rust.includes("salvar_backup"));
});

test("interface não manda comando nem caminho livre", () => {
  // abrir_programa só aceita id que a própria varredura encontrou
  assert.ok(rust.includes("programas_com_cache().iter().any(|p| p.id == id)"));
  // pastas e ajustes por lista fixa de ids
  assert.ok(rust.includes("pastas_conhecidas().into_iter().find"));
  assert.ok(rust.includes('match tela.as_str()'));
  // sem shell: nenhum sh -c / cmd /C
  assert.ok(!/Command::new\("(sh|bash|cmd|powershell)"/.test(rust));
  // URL só https dos dois lados
  assert.ok(rust.includes('starts_with("https://")'));
  assert.ok(desktopTs.includes("https:"));
});

test("motor desktop não finge o que é só do Android", () => {
  assert.ok(desktopTs.includes('nome: "desktop"'));
  assert.ok(desktopTs.includes("widgetsExternos: async () => []"));
  assert.ok(desktopTs.includes("musica: async () => ({ tem: false })"));
  assert.ok(desktopTs.includes("não substitui a área de trabalho"));
});

test("auditoria: ícones do bundle existem e comandos pesados são async", async () => {
  const { existsSync } = await import("node:fs");
  // Ícones são binários não versionados: no CI eles não vêm no checkout,
  // então gera a partir de app/assets/icon-only.png antes de conferir.
  if (conf.bundle.icon.some((icone) => !existsSync(new URL(`../../desktop/src-tauri/${icone}`, import.meta.url)))) {
    const { execFileSync } = await import("node:child_process");
    const { fileURLToPath } = await import("node:url");
    execFileSync(process.execPath, [fileURLToPath(new URL("../../desktop/gerar-icones.mjs", import.meta.url))], { stdio: "inherit" });
  }
  for (const icone of conf.bundle.icon) assert.ok(existsSync(new URL(`../../desktop/src-tauri/${icone}`, import.meta.url)), icone);
  assert.ok(rust.includes("async fn listar_programas") && rust.includes("async fn abrir_programa"));
  assert.ok(rust.includes("Name[pt_BR]=") && rust.includes("TryExec=") && rust.includes("user-dirs.dirs"));
  assert.ok(appTsx.includes("vspace-fechar-ilha") && appTsx.includes("Desfazer perfil"));
});

test("regressão CI 2026-12-24: barra desktop e pausa de animação não quebram o celular", () => {
  const css = ler("app/src/index.css");
  const busca = ler("app/src/telas/Busca.tsx");
  // a janela aberta dentro da tela inicial anima até o fim (não congela 26px abaixo)
  assert.ok(css.includes('.inicio [role="dialog"] * { animation-play-state: running !important; }'));
  // em janela estreita a tela inicial reserva espaço para a barra não cobrir dock/trilho
  assert.ok(css.includes("body:has(.desktop-barra) .inicio { padding-bottom:"));
  // demonstração simula o Android: segurar para opções e convite de contatos valem nela;
  // só o computador fala em programa/clique direito e não pede contatos
  assert.ok(busca.includes('motor.nome === "desktop" ? "Abrir programa · clique direito para opções" : "Abrir aplicativo · segure para opções"'));
  assert.ok(css.includes(".cat-corpo > .hora .hora-num, .inicio-topo .hora .hora-num { font-size: clamp(56px, 9vh, 84px) !important; }"));
  // Estúdio desktop não põe cabeçalho/topo/painel lado a lado nem estica os widgets
  assert.ok(!css.includes(".editor { flex-direction: row; }"));
  assert.ok(!css.includes("grid-template-columns: repeat(auto-fit, minmax(240px, 420px))"));
  assert.ok(css.includes("@media (max-width: 1100px)"));
  assert.ok(busca.includes('motor.nome !== "desktop" && (aba === "tudo" || aba === "apps") && contatosOk === false'));
});
