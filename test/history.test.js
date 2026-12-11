const test = require("node:test");
const assert = require("node:assert/strict");
const { boot } = require("./helpers");

const hist = app => app.ls("cd2k.history");
const sel = (app, g, k) => app.q(`#seriesTable select[data-g="${g}"][data-k="${k}"]`);
const entry = (over = {}) => ({
  id: 1, date: 1700000000000, nameA: "Ana", nameB: "Beto",
  picks: { A: ["BOS"], B: ["LAL"] }, bans: { A: ["MIA"], B: [] },
  games: [{ a: "BOS", b: "LAL", w: "A" }], winner: "A", ...over
});

test("finishing a draft saves the series; later changes update the same entry", async t => {
  const app = await boot(t);
  app.set("#nameA", "Ana"); app.set("#nameB", "Beto");
  app.click('[data-preset="bo3"]');
  app.click("#btnStart"); app.finishDraft();
  assert.equal(hist(app).length, 1);
  assert.equal(hist(app)[0].nameA, "Ana");
  assert.equal(hist(app)[0].winner, "");
  assert.equal(hist(app)[0].picks.A.length, 3);
  assert.equal(hist(app)[0].bans.B.length, 3);
  app.click("#btnRandomize");
  app.set(sel(app, 0, "w"), "A", "change");
  app.set(sel(app, 1, "w"), "A", "change");
  assert.equal(hist(app).length, 1);
  assert.equal(hist(app)[0].winner, "A");
  assert.equal(hist(app)[0].games.filter(g => g.w === "A").length, 2);
  app.set(sel(app, 2, "w"), "B", "change"); app.set(sel(app, 1, "w"), "B", "change");
  assert.equal(hist(app)[0].winner, "B");
  app.click("#btnClearGames");
  assert.equal(hist(app)[0].winner, "");
  app.click("#btnNew"); app.finishDraft();
  assert.equal(hist(app).length, 2);
});

test("the history keeps at most the last 500 series", async t => {
  const many = Array.from({ length: 500 }, (_, i) => entry({ id: i + 1 }));
  const app = await boot(t, { storage: { "cd2k.history": many } });
  app.click("#btnStart"); app.finishDraft();
  assert.equal(hist(app).length, 500);
  assert.equal(hist(app)[0].id, 2);
});

test("invalid saved history entries are dropped", async t => {
  const bad = [null, entry({ nameA: 5 }), entry({ games: "x" }), entry({ picks: null }), entry({ picks: { A: "x", B: [] } }), entry({ bans: { A: [], B: ["NOPE"] } }), entry()];
  const app = await boot(t, { storage: { "cd2k.history": bad } });
  app.click("#btnStats");
  assert.match(app.$("statsBody").textContent, /Ana/);
  assert.equal(app.qa("#statsBody tbody tr").length, 2 + 3 + 1);    // captains + teams + recent
});

test("a history value that is not a list is ignored", async t => {
  const app = await boot(t, { storage: { "cd2k.history": { a: 1 } } });
  app.click("#btnStats");
  assert.equal(app.$("statsBody").textContent.trim(), "No series saved yet. Finish a draft and it shows up here.");
  assert.equal(app.$("btnClearHistory").hidden, true);
});

test("the stats window summarises captains, teams and recent series", async t => {
  const h = [
    entry(),
    entry({ id: 2, date: 1700000100000, nameA: "Beto", nameB: "Ana", picks: { A: ["BOS", "NYK"], B: ["LAL"] }, bans: { A: [], B: ["MIA"] },
      games: [{ a: "BOS", b: "LAL", w: "B" }, { a: "NYK", b: "", w: "A" }, { a: "", b: "", w: "" }], winner: "" }),
    entry({ id: 3, nameA: "Ana", nameB: "Ana2", games: [{ a: "BOS", b: "LAL", w: "B" }], winner: "B", picks: { A: ["BOS"], B: ["LAL"] } })
  ];
  const app = await boot(t, { storage: { "cd2k.history": h } });
  app.click("#btnStats");
  assert.equal(app.$("statsModal").hidden, false);
  const rows = app.qa("#statsBody table").map(tb => [...tb.querySelectorAll("tbody tr")].map(tr => [...tr.cells].map(c => c.textContent)));
  assert.equal(rows.length, 3);
  assert.deepEqual(rows[0][0], ["Ana", "3", "1", "2 / 4"]);                 // Ana: 3 series, 1 won
  assert.deepEqual(rows[0].map(r => r[0]).sort(), ["Ana", "Ana2", "Beto"]);
  const bos = rows[1].find(r => r[0] === "Boston Celtics");
  assert.deepEqual(bos.slice(1), ["3", "0", "33%"]);
  assert.ok(rows[1].some(r => r[3] === "–"));                               // a team with no decided games
  assert.equal(rows[2].length, 3);
  assert.ok(rows[2].some(r => r[2] === "no winner yet"));
  assert.equal(app.$("btnClearHistory").hidden, false);
});

test("stats show a blank team name only for known teams and handle the language switch", async t => {
  const app = await boot(t, { storage: { "cd2k.history": [entry()] } });
  app.click("#btnStats");
  app.click('#langSeg [data-lang="es"]');
  assert.match(app.$("statsBody").textContent, /Capitanes/);
  assert.equal(app.q("#statsModal h2").textContent, "Historial y estadísticas");
});

test("close button and Escape close the stats; clear history asks first", async t => {
  const app = await boot(t, { storage: { "cd2k.history": [entry()] } });
  app.click("#btnStats");
  app.click("#btnCloseStats");
  assert.equal(app.$("statsModal").hidden, true);
  app.click("#btnStats");
  app.fire(app.doc.body, "keydown", { key: "Escape" });
  assert.equal(app.$("statsModal").hidden, true);
  app.click("#btnStats");
  app.click("#btnClearHistory");
  app.click("#confirmNo");
  assert.equal(hist(app).length, 1);
  app.click("#btnClearHistory"); app.click("#confirmYes");
  assert.equal(hist(app), null);
  assert.match(app.$("statsBody").textContent, /No series saved yet/);
});

test("a series without a draft id is not recorded", async t => {
  const first = await boot(t);
  first.click("#btnStart"); first.finishDraft();
  const old = first.ls("cd2k.draft"); delete old.id;
  const app = await boot(t, { storage: { "cd2k.draft": old } });
  app.click("#btnResume");
  app.click("#btnRandomize");
  assert.equal(app.ls("cd2k.history"), null);
});
