const test = require("node:test");
const assert = require("node:assert/strict");
const { boot } = require("./helpers");

const draft = app => app.ls("cd2k.draft");
async function bo3(t, opts) {
  const app = await boot(t, opts);
  app.click('[data-preset="bo3"]');
  app.click("#btnStart");
  app.finishDraft();
  assert.ok(app.visible("summary"));
  return app;
}
const sel = (app, g, k) => app.q(`#seriesTable select[data-g="${g}"][data-k="${k}"]`);

test("the series table has one row per game and the series card is shown", async t => {
  const app = await bo3(t);
  assert.equal(app.$("seriesCard").hidden, false);
  assert.equal(app.qa("#seriesTable tbody tr").length, 3);
  assert.equal(app.$("seriesScore").textContent, "Captain A 0 – 0 Captain B");
  assert.equal(app.qa("#sumCols .sum-team").length, 6);
  assert.match(app.qa("#sumCols .hint")[0].textContent, /^3 teams · Avg OVR \d+$/);
  assert.equal(app.qa("#sumBans > span").length, 6);
});

test("choosing teams hides them from the other rows; the winner updates the score and the series result", async t => {
  const app = await bo3(t);
  const id = [...sel(app, 0, "a").options].find(o => o.value).value;
  app.set(sel(app, 0, "a"), id, "change");
  assert.equal(draft(app).games[0].a, id);
  assert.equal(sel(app, 0, "a").value, id);
  assert.equal([...sel(app, 1, "a").options].some(o => o.value === id), false);
  app.set(sel(app, 0, "w"), "A", "change");
  assert.equal(app.$("seriesScore").textContent, "Captain A 1 – 0 Captain B");
  app.set(sel(app, 1, "w"), "A", "change");
  assert.equal(app.$("seriesScore").textContent, "Captain A 2 – 0 Captain B · Captain A wins!");
  app.set(sel(app, 1, "w"), "B", "change");
  app.set(sel(app, 2, "w"), "B", "change");
  assert.equal(app.$("seriesScore").textContent, "Captain A 1 – 2 Captain B · Captain B wins!");
  app.fire("#seriesTable", "change");                    // not on a select
  assert.equal(draft(app).games[0].w, "A");
});

test("randomize fills every game with a different team per captain and resets winners", async t => {
  const app = await bo3(t);
  app.set(sel(app, 0, "w"), "A", "change");
  app.click("#btnRandomize");
  const g = draft(app).games;
  assert.equal(g.length, 3);
  assert.equal(new Set(g.map(x => x.a)).size, 3);
  assert.equal(new Set(g.map(x => x.b)).size, 3);
  assert.ok(g.every(x => x.a && x.b && x.w === ""));
  const picksA = draft(app).actions.filter(a => a.cap === "A" && a.act === "pick").map(a => a.teamId);
  assert.deepEqual([...g.map(x => x.a)].sort(), [...picksA].sort());
  assert.ok(app.beeps.includes(700));
  assert.equal(sel(app, 0, "a").value, g[0].a);
});

test("randomize reshuffles the matchups on every click", async t => {
  const app = await bo3(t);
  const seen = new Set();
  for (let i = 0; i < 12; i++) { app.click("#btnRandomize"); seen.add(JSON.stringify(draft(app).games)); }
  assert.ok(seen.size > 1);
});

test("clear matchups empties teams and winners", async t => {
  const app = await bo3(t);
  app.click("#btnRandomize");
  app.set(sel(app, 0, "w"), "B", "change");
  app.click("#btnClearGames");
  assert.deepEqual(draft(app).games, [0, 1, 2].map(() => ({ a: "", b: "", w: "" })));
  assert.equal(app.$("seriesScore").textContent, "Captain A 0 – 0 Captain B");
});

test("randomize and clear are no-ops without a draft or without games", async t => {
  const app = await boot(t);
  app.click("#btnRandomize"); app.click("#btnClearGames");             // no draft yet
  app.click("#btnStart");
  app.click("#btnRandomize"); app.click("#btnClearGames");             // draft in progress: games is null
  assert.equal(draft(app).games, null);
  app.click("#btnRestart"); app.click("#confirmYes");
  app.click("#btnRandomize"); app.click("#btnClearGames");             // draft discarded
  assert.equal(app.ls("cd2k.draft"), null);
  const solo = await boot(t);
  solo.click("#btnClearSeq"); solo.click('[data-add="F-pick"]');
  solo.click("#btnStart"); solo.finishDraft();
  assert.ok(solo.visible("summary"));
  assert.equal(solo.$("seriesCard").hidden, true);                    // only one captain picked: no games
  assert.deepEqual(draft(solo).games, []);
  solo.click("#btnRandomize"); solo.click("#btnClearGames");
  assert.match(solo.qa("#sumCols .hint")[1].textContent, /^0 teams · Avg OVR –$/);
  assert.equal(solo.$("sumBans").textContent, "No bans.");
});

test("uneven pick counts give as many games as the smaller side", async t => {
  const app = await boot(t);
  app.click("#btnClearSeq");
  for (const s of ["F-pick", "S-pick", "F-pick"]) app.click(`[data-add="${s}"]`);
  app.click("#btnStart"); app.finishDraft();
  assert.equal(draft(app).games.length, 1);
  app.click("#btnRandomize");
  assert.ok(draft(app).games[0].a && draft(app).games[0].b);
});

test("new draft from the summary starts again with the same setup; back goes to setup with Resume", async t => {
  const app = await bo3(t);
  app.click("#btnBackSetup");
  assert.ok(app.visible("setup"));
  assert.equal(app.$("btnResume").hidden, false);
  app.click("#btnResume");
  assert.ok(app.visible("summary"));
  app.click("#btnNew");
  assert.ok(app.visible("draft"));
  assert.equal(draft(app).actions.length, 0);
  assert.equal(draft(app).games, null);
});

test("the summary survives changing the language and a reload, with the matchups intact", async t => {
  const app = await bo3(t);
  app.click("#btnRandomize");
  const games = draft(app).games;
  app.click('#langSeg [data-lang="es"]');
  assert.equal(app.$("sumTitle").textContent, "Capitán A vs Capitán B");
  const again = await boot(t, { storage: { "cd2k.draft": draft(app) } });
  again.click("#btnResume");
  assert.deepEqual(again.ls("cd2k.draft").games, games);
  assert.equal(again.qa("#seriesTable tbody tr").length, 3);
});
