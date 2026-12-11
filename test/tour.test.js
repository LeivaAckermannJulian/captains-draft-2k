const test = require("node:test");
const assert = require("node:assert/strict");
const { boot } = require("./helpers");

const names = n => Array.from({ length: n }, (_, i) => "P" + (i + 1));
async function create(t, list, opts = {}, shuffle = false) {
  const app = await boot(t, opts);
  app.click("#btnTour");
  app.$("tourNames").value = list.join("\n");
  app.$("tourShuffle").checked = shuffle;
  app.click("#btnTourCreate");
  return app;
}
const tour = app => app.ls("cd2k.tour");
const matches = app => app.qa("#bracket .match");
const titles = app => app.qa("#bracket .round h3").map(h => h.textContent);
const sel = (app, g, k) => app.q(`#seriesTable select[data-g="${g}"][data-k="${k}"]`);

test("the tournament screen opens from the header and returns to setup", async t => {
  const app = await boot(t);
  app.click("#btnTour");
  assert.ok(app.visible("tour") && !app.visible("setup"));
  assert.equal(app.$("tourForm").hidden, false);
  assert.equal(app.$("tourView").hidden, true);
  assert.equal(app.$("tourNames").placeholder, "One name per line");
  app.click("#btnTourBack");
  assert.ok(app.visible("setup"));
});

test("creating a bracket validates the number of captains and duplicate names", async t => {
  const app = await boot(t);
  app.click("#btnTour");
  app.$("tourNames").value = "Solo";
  app.click("#btnTourCreate");
  assert.equal(app.$("tourMsg").textContent, "Enter at least 2 captains.");
  app.$("tourNames").value = names(17).join("\n");
  app.click("#btnTourCreate");
  assert.equal(app.$("tourMsg").textContent, "Up to 16 captains.");
  app.$("tourNames").value = "Ana\n ana \nBeto";
  app.click("#btnTourCreate");
  assert.equal(app.$("tourMsg").textContent, "Captain names must be different.");
  assert.equal(tour(app), null);
  app.$("tourNames").value = "Ana\n\n  Beto  \n" + "x".repeat(30);
  app.$("tourShuffle").checked = false;
  app.click("#btnTourCreate");
  assert.equal(app.$("tourMsg").textContent, "");
  assert.deepEqual(tour(app).players, ["Ana", "Beto", "x".repeat(20)]);
});

test("brackets of 2, 3, 4, 8 and 16 captains have the right rounds and byes", async t => {
  const two = await create(t, names(2));
  assert.deepEqual(titles(two), ["Final"]);
  const three = await create(t, names(3));
  assert.deepEqual(titles(three), ["Semifinals", "Final"]);
  assert.equal(three.qa("#bracket .mrow.tbd").length, 2);             // the bye slot and the final slot waiting
  assert.equal(three.qa("#bracket [data-play]").length, 1);
  assert.equal(tour(three).rounds[0][0].w, "P1");                      // top seed advances
  assert.equal(tour(three).rounds[1][0].a, "P1");
  const eight = await create(t, names(8));
  assert.deepEqual(titles(eight), ["Quarterfinals", "Semifinals", "Final"]);
  assert.equal(matches(eight).length, 7);
  const sixteen = await create(t, names(16));
  assert.deepEqual(titles(sixteen), ["Round of 16", "Quarterfinals", "Semifinals", "Final"]);
  assert.equal(matches(sixteen).length, 15);
  const five = await create(t, names(5));
  assert.equal(tour(five).rounds[0].filter(m => m.w).length, 3);       // three byes
});

test("seeding can be shuffled", async t => {
  const app = await create(t, names(4), { random: [0, 0, 0] }, true);
  assert.notDeepEqual(tour(app).players, names(4));
  assert.deepEqual([...tour(app).players].sort(), names(4));
});

test("playing a match starts a draft with both captains, and the series result advances the winner", async t => {
  const app = await create(t, ["Ana", "Beto", "Caro", "Dani"]);
  app.click('#bracket [data-play="0,0"]');
  assert.ok(app.visible("draft"));
  const d = app.ls("cd2k.draft");
  assert.deepEqual([d.nameA, d.nameB], ["Ana", "Dani"]);
  assert.deepEqual(d.tourMatch, { r: 0, i: 0 });
  app.finishDraft();
  assert.equal(app.$("btnToTour").hidden, false);
  app.set(sel(app, 0, "w"), "B", "change");
  assert.equal(tour(app).rounds[0][0].w, "Dani");
  assert.equal(tour(app).rounds[1][0].a, "Dani");
  app.click("#btnToTour");
  assert.ok(app.visible("tour"));
  assert.equal(app.q('.mrow.win').textContent, "Dani");
  assert.equal(app.qa('#bracket [data-play="0,0"]').length, 0);       // finished matches cannot be replayed
});

test("a whole tournament produces a champion; changing an early result clears later ones", async t => {
  const app = await create(t, ["Ana", "Beto", "Caro", "Dani"]);
  app.click('#bracket [data-win="0,0,a"]');
  app.click('#bracket [data-win="0,1,b"]');
  assert.equal(tour(app).rounds[1][0].a, "Ana");
  assert.equal(tour(app).rounds[1][0].b, "Caro");
  app.click('#bracket [data-win="1,0,b"]');
  assert.equal(app.$("tourChamp").hidden, false);
  assert.equal(app.$("tourChamp").textContent, "Champion: Caro");
  app.click('#bracket [data-win="0,1,a"]');                              // Beto instead of Caro
  assert.equal(tour(app).rounds[1][0].w, "");
  assert.equal(app.$("tourChamp").hidden, true);
  app.click("#bracket");                                                   // not on a button
  assert.equal(tour(app).rounds[1][0].b, "Beto");
});

test("a match that is already in the bracket keeps its winner if the same captain still wins", async t => {
  const app = await create(t, ["Ana", "Beto"]);
  app.click('#bracket [data-win="0,0,a"]');
  app.click('#bracket [data-win="0,0,a"]');
  assert.equal(tour(app).rounds[0][0].w, "Ana");
});

test("starting a match while another draft is running asks first", async t => {
  const app = await create(t, ["Ana", "Beto"]);
  app.click("#btnTourBack");
  app.click("#btnStart");
  app.click("#btnTour");
  app.click('#bracket [data-play="0,0"]');
  assert.equal(app.$("confirmModal").hidden, false);
  assert.equal(app.$("confirmText").textContent, "A draft is in progress. Replace it with this match?");
  app.click("#confirmNo");
  assert.equal(app.ls("cd2k.draft").tourMatch, null);
  app.click('#bracket [data-play="0,0"]'); app.click("#confirmYes");
  assert.deepEqual(app.ls("cd2k.draft").tourMatch, { r: 0, i: 0 });
  assert.equal(app.ls("cd2k.draft").nameA, "Ana");
});

test("a series result for names that are not in the match is ignored", async t => {
  const app = await create(t, ["Ana", "Beto"]);
  app.click("#btnTourBack");
  app.click('[data-preset="quick"]');
  app.click("#btnStart"); app.finishDraft();                                // plain draft, no tour match
  app.set(sel(app, 0, "w"), "A", "change");
  assert.equal(tour(app).rounds[0][0].w, "");
  app.click("#btnBackSetup");
  app.click("#btnTour");
  app.click('#bracket [data-play="0,0"]');
  app.click("#confirmYes");
  app.finishDraft();
  app.set("#nameA", "Zed");                                                 // edit after the fact
  app.$("btnToTour").hidden = false;
  app.set(sel(app, 0, "w"), "A", "change");
  assert.equal(tour(app).rounds[0][0].w, "Ana");
});

test("the bracket is saved, translated and can be reset", async t => {
  const first = await create(t, names(4));
  const app = await boot(t, { storage: { "cd2k.tour": tour(first) } });
  app.click("#btnTour");
  assert.equal(matches(app).length, 3);
  app.click('#langSeg [data-lang="es"]');
  assert.deepEqual(titles(app), ["Semifinales", "Final"]);
  app.click("#btnTourReset"); app.click("#confirmNo");
  assert.ok(tour(app));
  app.click("#btnTourReset"); app.click("#confirmYes");
  assert.equal(tour(app), null);
  assert.equal(app.$("tourForm").hidden, false);
});

test("the back-to-bracket button needs a tournament match and a host", async t => {
  const app = await boot(t);
  app.click("#btnStart"); app.finishDraft();
  assert.equal(app.$("btnToTour").hidden, true);
});

test("an invalid saved tournament is ignored", async t => {
  const app = await boot(t, { storage: { "cd2k.tour": { rounds: [] } } });
  app.click("#btnTour");
  assert.equal(app.$("tourForm").hidden, false);
  const none = await boot(t, { storage: { "cd2k.tour": "x" } });
  none.click("#btnTour");
  assert.equal(none.$("tourForm").hidden, false);
});
