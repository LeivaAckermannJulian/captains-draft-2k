const test = require("node:test");
const assert = require("node:assert/strict");
const { boot } = require("./helpers");

const draft = app => app.ls("cd2k.draft");
const tiles = app => app.qa("#grid .tile");
const over = app => app.qa("#grid .tile.over");
const chips = app => app.qa(".pchip.on").map(c => c.dataset.id);
const ovrOf = (app, id) => app.win.DEFAULT_TEAMS.find(x => x.id === id).ovr;
const picksOnly = app => { app.click("#btnClearSeq"); app.click('[data-add="F-pick"]'); app.click('[data-add="S-pick"]'); };

test("no-repeat: used teams are remembered after a series and removed from the next pool", async t => {
  const app = await boot(t);
  app.$("noRepeat").checked = true; app.fire("#noRepeat", "change");
  assert.equal(app.$("usedInfo").textContent, "0 teams already used.");
  assert.equal(app.$("btnResetUsed").hidden, true);
  app.click("#btnStart"); app.finishDraft();
  const used = app.ls("cd2k.cfg").used;
  assert.equal(used.length, 2);                                       // the two picks
  app.click("#btnBackSetup");
  assert.equal(app.$("usedInfo").textContent, "2 teams already used.");
  assert.equal(app.qa(".pchip.used").length, 2);
  assert.equal(app.$("btnResetUsed").hidden, false);
  app.click("#btnStart");
  assert.equal(draft(app).pool.length, 28);
  assert.ok(draft(app).pool.every(id => !used.includes(id)));
  assert.equal(tiles(app).length, 28);
});

test("no-repeat: not enough unused teams disables start with an explanation; reset brings them back", async t => {
  const app = await boot(t, { storage: { "cd2k.cfg": { noRepeat: true, used: ["BOS", "LAL", "MIA", "NYK", "DEN"].concat(app0()) } } });
  function app0() { return ["ATL", "BKN", "CHA", "CHI", "CLE", "DAL", "DET", "GSW", "HOU", "IND", "LAC", "MEM", "MIL", "MIN", "NOP", "OKC", "ORL", "PHI", "PHX", "POR", "SAC", "SAS", "TOR", "UTA", "WAS"]; }
  assert.equal(app.$("btnStart").disabled, true);
  assert.match(app.$("poolMsg").textContent, /select at least 6 \(you have 0\)/);
  app.click("#btnResetUsed");
  assert.equal(app.$("btnStart").disabled, false);
  assert.equal(app.ls("cd2k.cfg").used.length, 0);
});

test("with no-repeat off the picks are not recorded", async t => {
  const app = await boot(t);
  app.click("#btnStart"); app.finishDraft();
  assert.deepEqual(app.ls("cd2k.cfg").used, []);
});

test("saved rule settings are cleaned on load", async t => {
  const app = await boot(t, { storage: { "cd2k.cfg": { noRepeat: "yes", ovrCap: "9999", used: ["BOS", "BOS", "NOPE"] } } });
  assert.equal(app.$("noRepeat").checked, false);
  assert.equal(app.$("ovrCap").value, "2000");
  const none = await boot(t, { storage: { "cd2k.cfg": { used: "x", ovrCap: -3 } } });
  assert.equal(none.$("ovrCap").value, "0");
  const on = await boot(t, { storage: { "cd2k.cfg": { noRepeat: true, used: ["BOS", "BOS", "NOPE"] } } });
  assert.equal(on.$("usedInfo").textContent, "1 teams already used.");
});

test("OVR limit: a limit lower than the cheapest possible picks blocks the start", async t => {
  const app = await boot(t);
  app.set("#ovrCap", "10", "change");
  assert.equal(app.$("btnStart").disabled, true);
  assert.match(app.$("poolMsg").textContent, /^The OVR limit \(10\) is too low: even the weakest teams add up to \d+\.$/);
  assert.equal(app.ls("cd2k.cfg").ovrCap, 10);
  app.set("#ovrCap", "0", "change");
  assert.equal(app.$("btnStart").disabled, false);
});

test("OVR limit: over-limit teams are disabled and cannot be picked; bans are unaffected", async t => {
  const app = await boot(t);
  picksOnly(app);
  app.set("#ovrCap", "80", "change");
  app.click("#btnStart");
  const high = app.win.DEFAULT_TEAMS.filter(x => x.ovr > 80);
  assert.equal(over(app).length, high.length);
  assert.ok(high.length > 0);
  assert.equal(over(app)[0].getAttribute("tabindex"), "-1");
  assert.match(over(app)[0].getAttribute("aria-label"), /Over the OVR limit/);
  assert.equal(over(app)[0].title, "Over the OVR limit");
  assert.equal(app.$("sideA").textContent.includes("OVR left: 80 / 80"), true);
  const blocked = over(app)[0];
  app.click(blocked); app.dbl(blocked); app.fire(blocked, "keydown", { key: "Enter" });
  assert.equal(draft(app).actions.length, 0);
  assert.equal(app.$("btnConfirm").disabled, true);
  const ok = tiles(app).find(x => !x.classList.contains("over"));
  app.dbl(ok);
  assert.equal(draft(app).actions.length, 1);
  assert.match(app.$("sideA").textContent, /OVR left: \d+ \/ 80/);
});

test("OVR limit: bans can target any team", async t => {
  const app = await boot(t);
  app.click('[data-preset="quick"]');
  app.set("#ovrCap", "400", "change");
  app.click("#btnStart");
  assert.equal(over(app).length, 0);
});

test("OVR limit accounts for the picks still to come", async t => {
  const app = await boot(t);
  app.click("#btnClearSeq");
  for (const s of ["F-pick", "S-pick", "S-pick", "F-pick"]) app.click(`[data-add="${s}"]`);
  const sorted = app.win.DEFAULT_TEAMS.map(x => x.ovr).sort((a, b) => a - b);
  app.set("#ovrCap", String(sorted[0] + sorted[1]), "change");
  assert.equal(app.$("btnStart").disabled, false);
  app.click("#btnStart");
  assert.equal(over(app).length, app.win.DEFAULT_TEAMS.filter(x => x.ovr > sorted[1]).length);
});

test("OVR limit: automatic picks only choose allowed teams and a deadlock falls back to any team", async t => {
  const app = await boot(t, { random: [0.999] });
  picksOnly(app);
  app.click("#poolClear");
  const pair = ["BOS", "LAL"].sort((a, b) => ovrOf(app, a) - ovrOf(app, b));
  assert.ok(ovrOf(app, pair[0]) < ovrOf(app, pair[1]));
  for (const id of pair) app.click(`.pchip[data-id="${id}"]`);
  app.set("#ovrCap", String(ovrOf(app, pair[0])), "change");
  app.click("#btnStart");
  assert.equal(over(app).length, 1);
  app.advance(31);                                                     // random pick must be the only allowed team
  assert.equal(draft(app).actions[0].teamId, pair[0]);
  assert.equal(over(app).length, 0);                                    // B has no allowed team: everything is open
  app.click(tiles(app).find(x => !x.classList.contains("used")));
  app.click("#btnConfirm");
  assert.equal(draft(app).actions[1].teamId, pair[1]);
  assert.ok(app.visible("summary"));
});

test("a selected team that is over the limit is replaced by an allowed one when time runs out", async t => {
  const app = await boot(t, { random: [0] });
  picksOnly(app);
  app.set("#ovrCap", "80", "change");
  app.click("#btnStart");
  app.click(tiles(app).find(x => !x.classList.contains("over")));
  app.advance(31);
  assert.ok(ovrOf(app, draft(app).actions[0].teamId) <= 80);
});
