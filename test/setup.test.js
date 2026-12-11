const test = require("node:test");
const assert = require("node:assert/strict");
const { boot } = require("./helpers");

const seqOf = app => app.qa("#seqView .step").map(b => b.textContent.replace(/^\d+/, ""));
const chips = app => app.qa(".pchip.on").map(c => c.dataset.id);

test("defaults: quick 1v1 preset, 30 current teams, start enabled", async t => {
  const app = await boot(t);
  assert.equal(app.$("seqInfo").textContent, "Picks: 1 / 1 · Bans: 2 / 2 · 6 steps (max 30).");
  assert.equal(seqOf(app).length, 6);
  assert.equal(app.qa("#presets button").length, 4);
  assert.ok(app.q('[data-preset="quick"]').classList.contains("on"));
  assert.equal(app.$("turnSec").value, "30");
  assert.equal(app.$("reserveSec").value, "0");
  assert.equal(app.$("btnResume").hidden, true);
  assert.ok(app.q("#seqView .step.sep"), "a separator is drawn between bans and picks");
});

test("presets load their sequence; the custom button leaves it untouched", async t => {
  const app = await boot(t);
  app.click('[data-preset="bo3"]');
  assert.equal(seqOf(app).length, 12);
  app.click('[data-preset="bo5"]');
  assert.equal(seqOf(app).length, 22);
  app.click('[data-preset="custom"]');
  assert.equal(seqOf(app).length, 22);
  assert.ok(app.q('[data-preset="custom"]').classList.contains("on"));
  app.click("#presets");                       // click on the container, not a button
  assert.equal(seqOf(app).length, 22);
  assert.equal(app.ls("cd2k.cfg").preset, "custom");
});

test("generate builds alternating bans and snake-order picks", async t => {
  const app = await boot(t);
  app.set("#genBans", "2"); app.set("#genPicks", "2");
  app.click("#btnGen");
  assert.deepEqual(app.ls("cd2k.cfg").seq, ["F-ban", "S-ban", "F-ban", "S-ban", "F-pick", "S-pick", "S-pick", "F-pick"]);
  assert.ok(app.q('[data-preset="custom"]').classList.contains("on"));
});

test("generate clamps invalid numbers and caps the sequence at 30 steps", async t => {
  const app = await boot(t);
  app.set("#genBans", "abc"); app.set("#genPicks", "0");
  app.click("#btnGen");
  assert.deepEqual(app.ls("cd2k.cfg").seq, ["F-pick", "S-pick"]);
  app.set("#genBans", "99"); app.set("#genPicks", "99");
  app.click("#btnGen");
  assert.equal(app.ls("cd2k.cfg").seq.length, 30);
  assert.match(app.$("seqInfo").textContent, /30 steps/);
});

test("steps can be removed, added (up to 30) and cleared", async t => {
  const app = await boot(t);
  app.click('#seqView [data-del="0"]');
  assert.equal(seqOf(app).length, 5);
  app.click('[data-add="S-pick"]');
  app.click('[data-add="F-ban"]');
  assert.equal(seqOf(app).length, 7);
  app.click(".seq-add");                           // not on a button
  assert.equal(seqOf(app).length, 7);
  app.click("#seqView");                           // not on a step
  assert.equal(seqOf(app).length, 7);
  app.set("#genBans", "10"); app.set("#genPicks", "10"); app.click("#btnGen");
  app.click('[data-add="F-ban"]');
  assert.equal(seqOf(app).length, 30);
  app.click("#btnClearSeq");
  assert.equal(seqOf(app).length, 0);
  assert.equal(app.q("#seqView .hint").textContent, "No steps yet.");
  assert.equal(app.$("btnStart").disabled, true);
});

test("start needs at least one pick in the sequence", async t => {
  const app = await boot(t);
  app.click("#btnClearSeq");
  app.click('[data-add="F-ban"]');
  assert.equal(app.$("btnStart").disabled, true);
  app.click('[data-add="F-pick"]');
  assert.equal(app.$("btnStart").disabled, false);
});

test("captain names update the 'starts first' options and fall back to the default names", async t => {
  const app = await boot(t);
  app.set("#nameA", "Ana"); app.set("#nameB", "Beto");
  assert.equal(app.$("first").options[0].textContent, "Ana");
  assert.equal(app.$("first").options[1].textContent, "Beto");
  app.set("#nameA", "   ");
  assert.equal(app.$("first").options[0].textContent, "Captain A");
});

test("pool size: the max trims the selection and is clamped to 1..total", async t => {
  const app = await boot(t);
  app.set("#poolMax", "8", "change");
  assert.equal(chips(app).length, 8);
  assert.equal(app.$("poolCount").textContent, "8 / 8 teams selected");
  app.set("#poolMax", "abc", "change");
  assert.equal(app.ls("cd2k.cfg").poolMax, 30);
  app.set("#poolMax", "-5", "change");
  assert.equal(app.ls("cd2k.cfg").poolMax, 1);
  app.set("#poolMax", "500", "change");
  assert.equal(app.ls("cd2k.cfg").poolMax, 127);
  assert.equal(app.$("poolMax").max, "127");
});

test("pool chips toggle teams, refuse to exceed the max and report it", async t => {
  const app = await boot(t, { random: [0.99] });
  app.set("#poolMax", "7", "change");
  assert.equal(chips(app).length, 7);
  const off = app.q(".pchip:not(.on)").dataset.id;
  app.click(`.pchip[data-id="${off}"]`);                  // pool is full
  assert.equal(chips(app).length, 7);
  assert.equal(app.$("poolMsg").textContent, "The pool is full (max 7). Remove a team first or raise the max.");
  assert.ok(app.$("poolMsg").classList.contains("warn"));
  const on = chips(app)[0];
  app.click(`.pchip[data-id="${on}"]`);                   // remove one
  assert.equal(chips(app).length, 6);
  assert.equal(app.$("poolMsg").textContent, "Only these teams can be picked or banned. Click a team to add or remove it.");
  assert.equal(app.$("btnStart").disabled, false);
  app.click(`.pchip[data-id="${chips(app)[0]}"]`);       // 5 of 6 needed
  assert.equal(app.$("poolMsg").textContent, "The sequence uses 6 teams: select at least 6 (you have 5).");
});

test("pool message explains when there are too few teams or the max is too low", async t => {
  const app = await boot(t);
  app.click("#poolClear");
  assert.equal(app.$("poolMsg").textContent, "The sequence uses 6 teams: select at least 6 (you have 0).");
  assert.equal(app.$("btnStart").disabled, true);
  app.set("#poolMax", "4", "change");
  assert.equal(app.$("poolMsg").textContent, "The max is lower than the 6 teams the sequence uses. Raise it.");
  assert.equal(app.$("btnStart").disabled, true);
  app.set("#poolMax", "30", "change");
  app.click("#poolRandom");
  assert.equal(app.$("poolMsg").textContent, "Only these teams can be picked or banned. Click a team to add or remove it.");
  assert.equal(app.$("poolMsg").classList.contains("warn"), false);
  assert.equal(app.$("btnStart").disabled, false);
});

test("random draw, top OVR, East, West and clear work on the active categories", async t => {
  const app = await boot(t, { random: [0.3, 0.6, 0.9] });
  app.set("#poolMax", "8", "change");
  app.click("#poolRandom");
  assert.equal(chips(app).length, 8);
  app.click("#poolTop");
  assert.equal(chips(app).length, 8);
  assert.ok(chips(app).includes("OKC"));
  app.set("#poolMax", "30", "change");
  app.click("#poolEast");
  assert.equal(chips(app).length, 15);
  assert.ok(chips(app).includes("BOS") && !chips(app).includes("LAL"));
  app.click("#poolWest");
  assert.equal(chips(app).length, 15);
  assert.ok(chips(app).includes("LAL") && !chips(app).includes("BOS"));
  app.click("#poolClear");
  assert.equal(chips(app).length, 0);
});

test("categories widen the pool universe; the last category cannot be switched off", async t => {
  const app = await boot(t);
  assert.equal(app.qa(".pchip").length, 30);
  app.click('#catSeg [data-cat="classic"]');
  assert.equal(app.qa(".pchip").length, 97);
  app.click('#catSeg [data-cat="allTime"]');
  assert.equal(app.qa(".pchip").length, 127);
  assert.deepEqual(app.qa("#catSeg button").map(b => b.textContent), ["Current30", "Classic67", "All-Time30"]);
  app.click("#catSeg");                                   // not on a button
  assert.equal(app.qa(".pchip").length, 127);
  app.click('#catSeg [data-cat="current"]');              // drops the current teams from the pool
  assert.equal(app.qa(".pchip").length, 97);
  assert.equal(chips(app).length, 0);
  app.click('#catSeg [data-cat="classic"]');              // switch classic off: only all-time left
  assert.equal(app.qa(".pchip").length, 30);
  app.click('#catSeg [data-cat="allTime"]');              // the last one cannot be switched off
  assert.equal(app.qa(".pchip").length, 30);
  assert.ok(app.qa(".pchip").every(c => c.dataset.id.startsWith("A_")));
});

test("random draw can mix categories and respects the max", async t => {
  const app = await boot(t);
  app.click('#catSeg [data-cat="classic"]');
  app.click('#catSeg [data-cat="allTime"]');
  app.set("#poolMax", "40", "change");
  app.click("#poolRandom");
  assert.equal(chips(app).length, 40);
  assert.equal(app.$("poolCount").textContent, "40 / 40 teams selected");
  app.click("#poolTop");
  assert.equal(chips(app).length, 40);
});

test("start reads and clamps the clock settings and saves the configuration", async t => {
  const app = await boot(t);
  app.set("#turnSec", "1"); app.set("#reserveSec", "5000");
  app.set("#nameA", "Ana"); app.set("#first", "B", "change");
  app.$("timerOn").checked = false;
  app.click("#btnStart");
  const cfg = app.ls("cd2k.cfg");
  assert.equal(cfg.turnSec, 5);
  assert.equal(cfg.reserveSec, 900);
  assert.equal(cfg.nameA, "Ana");
  assert.equal(cfg.first, "B");
  assert.equal(cfg.timerOn, false);
  app.click("#btnRestart"); app.click("#confirmYes");
  app.set("#turnSec", "9999"); app.set("#reserveSec", "abc"); app.$("timerOn").checked = true;
  app.click("#btnStart");
  assert.equal(app.ls("cd2k.cfg").turnSec, 600);
  assert.equal(app.ls("cd2k.cfg").reserveSec, 0);
  app.click("#btnRestart"); app.click("#confirmYes");
  app.set("#turnSec", "abc");
  app.click("#btnStart");
  assert.equal(app.ls("cd2k.cfg").turnSec, 30);
});

test("settings saved by the first version are migrated and invalid values are repaired", async t => {
  const app = await boot(t, { storage: { "cd2k.cfg": {
    preset: "Serie Bo3", nameA: "Capitán A", nameB: "Capitán B", cats: ["bogus"], poolMax: "xyz",
    pool: ["ATL", "ATL", "NOPE", "LAL65"], seq: ["F-pick", "S-pick"], first: "B", turnSec: 45, reserveSec: 20, timerOn: false
  } } });
  assert.ok(app.q('[data-preset="bo3"]').classList.contains("on"));
  assert.equal(app.$("nameA").value, "");
  assert.equal(app.$("nameB").value, "");
  assert.equal(app.$("first").value, "B");
  assert.equal(app.$("turnSec").value, "45");
  assert.equal(app.$("timerOn").checked, false);
  assert.equal(app.qa("#catSeg button.on").length, 1);
  assert.deepEqual(chips(app), ["ATL"]);
  assert.equal(app.$("poolCount").textContent, "1 / 30 teams selected");
});

test("non-array categories and pool fall back to the current teams; legacy preset names are mapped", async t => {
  const app = await boot(t, { storage: { "cd2k.cfg": { cats: "x", pool: "y", preset: "Serie Bo5", poolMax: 9999 } } });
  assert.ok(app.q('[data-preset="bo5"]').classList.contains("on"));
  assert.equal(chips(app).length, 30);
  assert.equal(app.ls("cd2k.cfg").poolMax, 9999);   // stored value untouched until the next save
  assert.equal(app.$("poolMax").value, "127");
  const legacy = await boot(t, { storage: { "cd2k.cfg": { preset: "1v1 rápido" } } });
  assert.ok(legacy.q('[data-preset="quick"]').classList.contains("on"));
});

test("a corrupt saved configuration is ignored", async t => {
  const app = await boot(t, { storage: { "cd2k.cfg": "{broken" } });
  assert.equal(app.$("turnSec").value, "30");
  assert.equal(chips(app).length, 30);
});

test("clicking on the pool area outside a chip does nothing", async t => {
  const app = await boot(t);
  app.click("#poolChips");
  assert.equal(chips(app).length, 30);
});
