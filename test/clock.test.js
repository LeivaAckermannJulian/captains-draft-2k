const test = require("node:test");
const assert = require("node:assert/strict");
const { boot } = require("./helpers");

const draft = app => app.ls("cd2k.draft");
const free = app => app.qa("#grid .tile:not(.used)");

test("the clock counts down and shows the progress bar", async t => {
  const app = await boot(t);
  app.click("#btnStart");
  assert.equal(app.$("clock").textContent, "0:30");
  assert.equal(app.$("progBar").style.width, "100%");
  app.advance(10);
  assert.equal(app.$("clock").textContent, "0:20");
  assert.equal(app.$("clock").className, "clock");
  assert.equal(Math.round(parseFloat(app.$("progBar").style.width)), 67);
});

test("the last five seconds are flagged and tick", async t => {
  const app = await boot(t);
  app.click("#btnStart");
  app.advance(25.5);
  assert.equal(app.$("clock").className, "clock low");
  assert.ok(app.beeps.includes(990));
  const n = app.beeps.length;
  app.advance(0.2);                                      // same second: no extra tick
  assert.equal(app.beeps.length, n);
  app.advance(1);
  assert.equal(app.beeps.length, n + 1);
});

test("when time runs out a random team is chosen from the pool and marked as automatic", async t => {
  const app = await boot(t, { random: [0.5] });
  app.click("#btnStart");
  const av = free(app).map(x => x.dataset.id);
  app.advance(31);
  const d = draft(app);
  assert.equal(d.actions.length, 1);
  assert.equal(d.actions[0].auto, true);
  assert.ok(av.includes(d.actions[0].teamId));
  assert.equal(app.$("turnText").textContent, "Captain B — bans (2/6)");
  assert.equal(app.$("clock").textContent, "0:30");
  assert.match(app.q("#sideA .bans .slot.filled").title, /\(random\)$/);
});

test("on timeout the selected team is taken instead of a random one", async t => {
  const app = await boot(t);
  app.click("#btnStart");
  const pick = free(app)[3];
  app.click(pick);
  app.advance(31);
  assert.equal(draft(app).actions[0].teamId, pick.dataset.id);
  assert.equal(draft(app).actions[0].auto, true);
});

test("automatic picks are labelled in the captain's pick list", async t => {
  const app = await boot(t);
  app.set("#genBans", "0"); app.set("#genPicks", "1"); app.click("#btnGen");
  app.click("#btnStart");
  app.advance(31);
  assert.match(app.$("sideA").textContent, /OVR \d+ · random/);
  app.advance(31);
  assert.ok(app.visible("summary"));
});

test("reserve time is used after the turn time and then forces the pick", async t => {
  const app = await boot(t);
  app.set("#reserveSec", "10");
  app.click("#btnStart");
  assert.equal(app.$("resA").textContent, "0:10");
  assert.equal(app.$("resB").textContent, "0:10");
  app.advance(35);                                       // 30 s of turn + 5 s of reserve
  assert.equal(draft(app).actions.length, 0);
  assert.equal(app.$("clock").className, "clock reserve");
  assert.equal(app.$("clock").textContent, "0:05");
  assert.equal(app.$("progBar").style.width, "0%");
  assert.equal(app.$("resA").textContent, "0:05");
  app.advance(2);
  assert.equal(app.$("resA").textContent, "0:03");
  assert.equal(draft(app).actions.length, 0);
  app.advance(4);
  assert.equal(draft(app).actions.length, 1);
  assert.equal(draft(app).reserve.A, 0);
  assert.equal(app.$("resB").textContent, "0:10");
});

test("a turn that ends exactly at zero with no reserve left is forced", async t => {
  const app = await boot(t);
  app.click("#btnStart");
  app.advance(30);
  assert.equal(draft(app).actions.length, 1);
});

test("pausing freezes the clock; resuming continues from the same time", async t => {
  const app = await boot(t);
  app.click("#btnStart");
  app.advance(5);
  app.click("#btnPause");
  assert.equal(app.$("btnPause").textContent, "Resume");
  assert.equal(app.$("clock").textContent, "Paused");
  app.advance(100);                                      // ignored while paused
  assert.equal(draft(app).actions.length, 0);
  app.click("#btnPause");
  assert.equal(app.$("btnPause").textContent, "Pause");
  app.advance(1);
  assert.equal(app.$("clock").textContent, "0:24");
});

test("without a timer the clock shows infinity, there is no pause button and nothing is forced", async t => {
  const app = await boot(t);
  app.$("timerOn").checked = false;
  app.click("#btnStart");
  assert.equal(app.$("clock").textContent, "∞");
  assert.equal(app.$("progBar").style.width, "100%");
  assert.equal(app.$("btnPause").hidden, true);
  app.advance(500);
  assert.equal(draft(app).actions.length, 0);
});

test("the clock does not run on the setup screen, with no draft, or after the draft is over", async t => {
  const app = await boot(t);
  app.advance(5);                                        // no draft at all
  app.click("#btnStart");
  app.click("#btnBackSetup");                            // not in summary: use Resume path instead
  app.click("#btnRestart"); app.click("#confirmYes");
  app.advance(100);
  assert.ok(app.visible("setup"));
  const done = await boot(t);
  done.click("#btnStart"); done.finishDraft();
  done.advance(100);
  assert.ok(done.visible("summary"));
});

test("a saved draft opened on the setup screen does not tick; resuming restarts the turn", async t => {
  const first = await boot(t);
  first.click("#btnStart"); first.pickFirst();
  const app = await boot(t, { storage: { "cd2k.draft": draft(first) } });
  app.advance(100);                                      // draft hidden: ignored
  app.click("#btnResume");
  assert.equal(app.$("clock").textContent, "0:30");
  assert.equal(draft(app).actions.length, 1);
});

test("opening the ratings editor pauses the clock and closing it restarts the tick reference", async t => {
  const app = await boot(t);
  app.click("#btnStart");
  app.advance(3);
  app.click("#btnRatings");
  assert.equal(app.$("clock").textContent, "Paused");
  app.advance(50);
  assert.equal(draft(app).actions.length, 0);
  app.click("#btnCloseRatings");
  app.click("#btnPause");                                // un-pause
  app.advance(1);
  assert.equal(app.$("clock").textContent, "0:26");
});

test("bans and picks keep going until the end with the timer forcing every turn", async t => {
  const app = await boot(t);
  app.click("#btnStart");
  for (let i = 0; i < 6; i++) app.advance(31);
  assert.ok(app.visible("summary"));
  assert.ok(draft(app).actions.every(a => a.auto));
  assert.equal(new Set(draft(app).actions.map(a => a.teamId)).size, 6);
});
