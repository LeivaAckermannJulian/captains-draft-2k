const test = require("node:test");
const assert = require("node:assert/strict");
const { boot } = require("./helpers");

test("English is the default language", async t => {
  const app = await boot(t);
  assert.equal(app.win.getLang(), "en");
  assert.equal(app.q("h2").textContent, "Captains");
  assert.equal(app.q('#langSeg [data-lang="en"]').classList.contains("on"), true);
});

test("both dictionaries have exactly the same keys", async t => {
  const app = await boot(t);
  const { en, es } = app.win.I18N_DICT;
  assert.equal(Object.keys(es).sort().join(), Object.keys(en).sort().join());
  for (const k of Object.keys(en)) assert.ok(en[k] && es[k], k);
});

test("t() interpolates variables, keeps unknown placeholders and falls back to English or the key", async t => {
  const app = await boot(t);
  const { t: tr } = app.win;
  assert.equal(tr("poolCount", { n: 3, max: 8 }), "3 / 8 teams selected");
  assert.equal(tr("poolCount", { n: 3 }), "3 / {max} teams selected");
  assert.equal(tr("poolCount"), "{n} / {max} teams selected");
  assert.equal(tr("does.not.exist"), "does.not.exist");
  app.win.setLang("es");
  delete app.win.I18N_DICT.es.clear;
  assert.equal(tr("clear"), "Clear");           // falls back to the English text
  assert.equal(tr("captains"), "Capitanes");
});

test("switching to Spanish translates the interface and is remembered", async t => {
  const app = await boot(t);
  app.click('#langSeg [data-lang="es"]');
  assert.equal(app.doc.documentElement.lang, "es");
  assert.equal(app.q("h2").textContent, "Capitanes");
  assert.equal(app.$("nameA").placeholder, "Capitán A");
  assert.equal(app.$("first").options[0].textContent, "Capitán A");
  assert.equal(app.$("btnStart").textContent, "Empezar draft");
  assert.equal(app.q('[data-preset="quick"]').textContent, "1v1 rápido");
  assert.equal(app.$("btnSound").textContent, "Sonido: sí");
  assert.equal(app.ls("cd2k.lang"), "es");
  assert.equal(app.q('#langSeg [data-lang="es"]').classList.contains("on"), true);
  app.click('#langSeg [data-lang="en"]');
  assert.equal(app.q("h2").textContent, "Captains");
  assert.equal(app.ls("cd2k.lang"), "en");
});

test("clicking inside the language group but not on a button does nothing; unknown languages are ignored", async t => {
  const app = await boot(t);
  app.fire("#langSeg", "click");
  assert.equal(app.win.getLang(), "en");
  app.win.setLang("fr");
  assert.equal(app.win.getLang(), "en");
  assert.equal(app.ls("cd2k.lang"), null);
});

test("a stored language is applied on load; invalid or corrupt values fall back to English", async t => {
  const es = await boot(t, { storage: { "cd2k.lang": "\"es\"" } });
  assert.equal(es.win.getLang(), "es");
  assert.equal(es.q("h2").textContent, "Capitanes");
  const bad = await boot(t, { storage: { "cd2k.lang": "\"xx\"" } });
  assert.equal(bad.win.getLang(), "en");
  const corrupt = await boot(t, { storage: { "cd2k.lang": "{not json" } });
  assert.equal(corrupt.win.getLang(), "en");
});

test("the language can be changed with the draft, the summary and the ratings window open", async t => {
  const app = await boot(t);
  app.click("#btnStart");
  assert.equal(app.$("turnText").textContent, "Captain A — bans (1/6)");
  app.click('#langSeg [data-lang="es"]');
  assert.equal(app.$("turnText").textContent, "Capitán A — banea (1/6)");
  assert.equal(app.$("btnConfirm").textContent, "Banear");
  app.finishDraft();
  assert.ok(app.visible("summary"));
  app.click('#langSeg [data-lang="en"]');
  assert.equal(app.$("sumTitle").textContent, "Captain A vs Captain B");
  assert.match(app.$("sumCols").textContent, /1 team · Avg OVR/);
  app.click("#btnRatings");
  app.click('#langSeg [data-lang="es"]');
  assert.match(app.$("rForm").textContent, /OVR equipo/);
  assert.equal(app.qa("#rTeam optgroup")[0].label, "Actuales");
});

test("saving the language does not break when storage is unavailable", async t => {
  const app = await boot(t, { brokenStorage: true });
  app.click('#langSeg [data-lang="es"]');
  assert.equal(app.win.getLang(), "es");
});
