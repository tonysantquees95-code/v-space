import test from "node:test";
import assert from "node:assert/strict";
import { normalizarIdioma, traduzir, TRADUCOES } from "../src/idioma.ts";
import { TOUR, TERMOS } from "../src/apresentacao.ts";

test("idioma: português é o padrão, só 'en' liga o inglês", () => {
  assert.equal(normalizarIdioma(undefined), "pt");
  assert.equal(normalizarIdioma(null), "pt");
  assert.equal(normalizarIdioma("pt"), "pt");
  assert.equal(normalizarIdioma("fr"), "pt");
  assert.equal(normalizarIdioma("en"), "en");
});

test("idioma: em português nada muda", () => {
  assert.equal(traduzir("Estúdio", "pt"), "Estúdio");
  assert.equal(traduzir("Todos os apps", "pt"), "Todos os apps");
});

test("idioma: telas principais em inglês", () => {
  assert.equal(traduzir("Estúdio", "en"), "Studio");
  assert.equal(traduzir("Todos os apps", "en"), "All apps");
  assert.equal(traduzir("Configurações", "en"), "Settings");
  assert.equal(traduzir("Uso diário", "en"), "Daily use");
  assert.equal(traduzir("Personalizar a ilha", "en"), "Customize the island");
  assert.equal(traduzir("Entrar com o Vetorial ID", "en"), "Sign in with Vetorial ID");
  assert.equal(traduzir("O que há de novo", "en"), "What's new");
});

test("idioma: frases com número/nome seguem o padrão", () => {
  assert.equal(traduzir("Pesquisar em 87 apps", "en"), "Search in 87 apps");
  assert.equal(traduzir("Tela 2 de 11", "en"), "Screen 2 of 11");
  assert.equal(traduzir("Pasta Dinheiro", "en"), "Folder Dinheiro");
  assert.equal(traduzir("Permitir: Contatos", "en"), "Allow: Contacts");
});

test("idioma: texto da pessoa e nome de app não são mexidos", () => {
  assert.equal(traduzir("Comprar pão", "en"), "Comprar pão");
  assert.equal(traduzir("Maria: estou a caminho", "en"), "Maria: estou a caminho");
  assert.equal(traduzir("", "en"), "");
});

test("idioma: tour e termos inteiros têm tradução", () => {
  for (const passo of TOUR) {
    assert.ok(TRADUCOES[passo.titulo], `tour sem tradução: ${passo.titulo}`);
    assert.ok(TRADUCOES[passo.texto], `tour sem tradução: ${passo.texto.slice(0, 40)}`);
    for (const linha of passo.como ?? []) assert.ok(TRADUCOES[linha], `tour sem tradução: ${linha.slice(0, 40)}`);
  }
  for (const termo of TERMOS) {
    assert.ok(TRADUCOES[termo.titulo], `termo sem tradução: ${termo.titulo}`);
    assert.ok(TRADUCOES[termo.texto], `termo sem tradução: ${termo.titulo}`);
  }
});
