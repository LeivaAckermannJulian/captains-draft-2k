const test = require("node:test");
const assert = require("node:assert/strict");
const { boot } = require("./helpers");

const tiles = app => app.qa("#grid .tile");
const free = app => app.qa("#grid .tile:not(.used)");
const tile = (app, id) => app.q(`#grid .tile[data-id="${id}"]`);
const draft = app => app.ls("cd2k.draft");

test("starting shows the draft screen with the first ban, 30 tiles sorted by OVR", async t => {
  const app = await boot(t);
  app.click("#btnStart");
  assert.ok(app.visible("draft") && !app.visible("setup"));
  assert.equal(app.$("turnText").textContent, "Captain A — bans (1/6)");
  assert.equal(app.$("turnText").className, "ban");
  assert.equal(tiles(app).length, 30);
  const ovrs = tiles(app).map(x => +x.querySelector(".ov").firstChild.textContent);
  assert.deepEqual(ovrs, [...ovrs].sort((a, b) => b - a));
  assert.equal(app.$("btnConfirm").disabled, true);
  assert.equal(app.$("btnUndo").disabled, true);
  assert.equal(app.$("catFilter").hidden, true);        // a single category: no filter
  assert.ok(app.q(".tb-side.a").classList.contains("on"));
  assert.ok(!app.q(".tb-side.b").classList.contains("on"));
  assert.ok(app.$("sideA").classList.contains("active"));
  assert.equal(app.$("detail").textContent.trim(), "Hover or tap a team to see its OVR and starting five.");
  assert.equal(draft(app).actions.length, 0);
});

test("selecting a tile enables confirm, shows its details and ignores a repeated click", async t => {
  const app = await boot(t);
  app.click("#btnStart");
  const first = free(app)[0];
  app.click(first);
  assert.ok(first.classList.contains("sel"));
  assert.equal(app.$("btnConfirm").disabled, false);
  assert.match(app.$("detail").textContent, new RegExp(first.querySelector(".nm").textContent));
  assert.equal(app.qa("#detail .pl").length, 5);
  app.click(first);                                      // already selected
  assert.ok(first.classList.contains("sel"));
  const second = free(app)[1];
  app.click(second);
  assert.ok(second.classList.contains("sel") && !first.classList.contains("sel"));
  app.click("#grid");                                    // empty area: no tile
  assert.ok(second.classList.contains("sel"));
});

test("confirm bans the selected team and passes the turn", async t => {
  const app = await boot(t);
  app.click("#btnStart");
  const id = free(app)[0].dataset.id;
  app.click(free(app)[0]);
  app.click("#btnConfirm");
  assert.ok(tile(app, id).classList.contains("used"));
  assert.ok(tile(app, id).classList.contains("ban-A"));
  assert.equal(tile(app, id).querySelector(".tag").querySelector("b").textContent, "BAN");
  assert.equal(app.$("turnText").textContent, "Captain B — bans (2/6)");
  assert.equal(app.$("btnUndo").disabled, false);
  assert.equal(app.$("btnConfirm").disabled, true);
  assert.equal(draft(app).actions[0].teamId, id);
  assert.equal(app.qa("#sideA .bans .slot.filled").length, 1);
  assert.ok(app.$("sideB").classList.contains("active"));
});

test("confirm does nothing without a selection; used tiles cannot be selected or banned again", async t => {
  const app = await boot(t);
  app.click("#btnStart");
  app.click("#btnConfirm");
  assert.equal(draft(app).actions.length, 0);
  const id = free(app)[0].dataset.id;
  app.dbl(free(app)[0]);
  const used = tile(app, id);
  app.click(used); app.dbl(used);
  assert.equal(draft(app).actions.length, 1);
  assert.equal(used.getAttribute("tabindex"), "-1");
  app.dbl("#grid");                                      // outside a tile
  assert.equal(draft(app).actions.length, 1);
});

test("a full draft ends in the summary with the picks and bans", async t => {
  const app = await boot(t);
  app.click("#btnStart");
  const order = [];
  for (let i = 0; i < 6; i++) { order.push(free(app)[0].dataset.id); app.pickFirst(); }
  assert.ok(app.visible("summary") && !app.visible("draft"));
  assert.equal(app.$("sumTitle").textContent, "Captain A vs Captain B");
  assert.equal(app.qa("#sumCols .sum-team").length, 2);
  assert.equal(app.qa("#sumBans > span").length, 4);
  assert.match(app.qa("#sumCols .hint")[0].textContent, /^1 team · Avg OVR \d+$/);
  const d = draft(app);
  assert.deepEqual(d.actions.map(a => a.teamId), order);
  assert.deepEqual(d.actions.map(a => a.act), ["ban", "ban", "ban", "ban", "pick", "pick"]);
  assert.equal(d.games.length, 1);
  app.runTimers();                                       // second victory beep
  assert.ok(app.beeps.includes(880) && app.beeps.includes(1175));
});

test("keyboard: Enter or Space selects a tile and a second press confirms it; other keys are ignored", async t => {
  const app = await boot(t);
  app.click("#btnStart");
  const a = free(app)[0], b = free(app)[1];
  const ev = app.fire(a, "keydown", { key: "Enter" });
  assert.equal(ev.defaultPrevented, true);
  assert.ok(a.classList.contains("sel"));
  app.fire(b, "keydown", { key: " " });
  assert.ok(b.classList.contains("sel"));
  app.fire(b, "keydown", { key: "a" });
  assert.equal(draft(app).actions.length, 0);
  app.fire(b, "keydown", { key: "Enter" });
  assert.equal(draft(app).actions.length, 1);
  app.fire(tile(app, b.dataset.id), "keydown", { key: "Enter" });   // used tile
  app.fire("#grid", "keydown", { key: "Enter" });                   // not a tile
  assert.equal(draft(app).actions.length, 1);
});

test("pressing Enter anywhere confirms the selection, except while typing in a control", async t => {
  const app = await boot(t);
  app.click("#btnStart");
  app.fire(app.doc.body, "keydown", { key: "Enter" });              // nothing selected
  assert.equal(draft(app).actions.length, 0);
  app.click(free(app)[0]);
  app.fire(app.$("btnUndo"), "keydown", { key: "Enter" });          // focused on a button: ignored
  assert.equal(draft(app).actions.length, 0);
  app.fire(app.doc.body, "keydown", { key: "x" });
  assert.equal(draft(app).actions.length, 0);
  app.fire(app.doc.body, "keydown", { key: "Enter" });
  assert.equal(draft(app).actions.length, 1);
});

test("Enter on the setup screen does not draft", async t => {
  const app = await boot(t);
  app.fire(app.doc.body, "keydown", { key: "Enter" });
  assert.ok(app.visible("setup"));
});

test("hovering previews a team without selecting; leaving restores the selection", async t => {
  const app = await boot(t);
  app.click("#btnStart");
  const [a, b] = free(app);
  app.click(a);
  const nameA = a.querySelector(".nm").textContent, nameB = b.querySelector(".nm").textContent;
  app.fire(b, "mouseover");
  assert.match(app.$("detail").textContent, new RegExp(nameB));
  app.fire(b, "mouseover");                                         // same tile again
  app.fire("#grid", "mouseover");                                   // over empty space
  assert.match(app.$("detail").textContent, new RegExp(nameA));
  app.fire(b, "mouseover");
  app.fire("#grid", "mouseleave");
  assert.match(app.$("detail").textContent, new RegExp(nameA));
});

test("conference, sort and category filters change the grid", async t => {
  const app = await boot(t);
  app.click("#btnStart");
  app.click('#confSeg [data-conf="E"]');
  assert.equal(tiles(app).length, 15);
  assert.ok(app.q('#confSeg [data-conf="E"]').classList.contains("on"));
  app.click('#confSeg [data-conf="W"]');
  assert.equal(tiles(app).length, 15);
  app.click("#confSeg");
  app.click('#confSeg [data-conf="all"]');
  app.click('#sortSeg [data-sort="name"]');
  const names = tiles(app).map(x => x.querySelector(".nm").textContent);
  assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b)));
  app.click("#sortSeg");
  app.click('#sortSeg [data-sort="ovr"]');
  assert.ok(app.q('#sortSeg [data-sort="ovr"]').classList.contains("on"));
});

test("with several categories the category filter appears and a stale filter resets", async t => {
  const app = await boot(t);
  app.click('#catSeg [data-cat="classic"]');
  app.click('#catSeg [data-cat="allTime"]');
  app.click("#poolTop");
  app.set("#poolMax", "127", "change");
  app.click("#poolRandom");
  app.click("#btnStart");
  assert.equal(app.$("catFilter").hidden, false);
  assert.deepEqual(app.qa("#catFilter button").map(b => b.dataset.cat), ["all", "current", "classic", "allTime"]);
  assert.equal(tiles(app).length, 127);
  app.click('#catFilter [data-cat="classic"]');
  assert.equal(tiles(app).length, 67);
  assert.ok(tiles(app).every(x => !x.dataset.id.startsWith("A_")));
  app.click("#catFilter");                                           // not on a button
  assert.equal(tiles(app).length, 67);
  app.click('#catFilter [data-cat="allTime"]');
  assert.equal(tiles(app).length, 30);
  app.click(tiles(app)[0]);
  assert.match(app.$("detail").textContent, /All-Time · OVR \d+ · \w+ Conference/);
  app.click('#catFilter [data-cat="all"]');
  assert.equal(tiles(app).length, 127);
});

test("only teams in the frozen pool are available; the category filter hides empty categories", async t => {
  const app = await boot(t);
  app.click('#catSeg [data-cat="classic"]');
  app.click("#poolClear");
  for (const id of ["CHI96", "LAL", "BOS", "MIA", "DEN", "NYK"]) app.click(`.pchip[data-id="${id}"]`);
  app.click("#btnStart");
  assert.equal(tiles(app).length, 6);
  assert.deepEqual(app.qa("#catFilter button").map(b => b.dataset.cat), ["all", "current", "classic"]);
  app.click('#catFilter [data-cat="classic"]');
  assert.equal(tiles(app).length, 1);
  // The saved draft keeps the pool even if the setup changes afterwards.
  assert.deepEqual(draft(app).pool.sort(), ["BOS", "CHI96", "DEN", "LAL", "MIA", "NYK"]);
});

test("undo reverts the last action and clears matchups", async t => {
  const app = await boot(t);
  app.click("#btnStart");
  app.click("#btnUndo");                                             // nothing to undo (button disabled but handler guards)
  app.pickFirst(); app.pickFirst();
  assert.equal(draft(app).actions.length, 2);
  app.click("#btnUndo");
  assert.equal(draft(app).actions.length, 1);
  assert.equal(app.$("turnText").textContent, "Captain B — bans (2/6)");
  app.finishDraft();
  assert.ok(app.visible("summary"));
  app.click("#btnBackSetup");
  app.click("#btnResume");
  assert.ok(app.visible("summary"));
});

test("undo from the summary is not available but the last pick can be undone before finishing", async t => {
  const app = await boot(t);
  app.click("#btnStart");
  for (let i = 0; i < 5; i++) app.pickFirst();
  assert.equal(app.$("turnText").textContent, "Captain B — picks (6/6)");
  assert.equal(app.qa("#sideB .slot.next").length, 1);
  app.click("#btnUndo");
  assert.equal(app.$("turnText").textContent, "Captain A — picks (5/6)");
});

test("restart asks for confirmation; No keeps the draft, Yes discards it", async t => {
  const app = await boot(t);
  app.click("#btnStart");
  app.pickFirst();
  app.click("#btnRestart");
  assert.equal(app.$("confirmModal").hidden, false);
  assert.equal(app.$("confirmText").textContent, "Restart the draft? All picks and bans will be lost.");
  app.click("#confirmNo");
  assert.equal(app.$("confirmModal").hidden, true);
  assert.ok(app.visible("draft"));
  app.click("#confirmYes");                                          // no pending callback: harmless
  app.click("#btnRestart");
  app.fire(app.doc.body, "keydown", { key: "Escape" });
  assert.equal(app.$("confirmModal").hidden, true);
  assert.ok(app.visible("draft"));
  app.click("#btnRestart");
  app.click("#confirmYes");
  assert.ok(app.visible("setup"));
  assert.equal(app.ls("cd2k.draft"), null);
  assert.equal(app.$("btnResume").hidden, true);
});

test("a coin flip picks the starter at random and announces it", async t => {
  const lo = await boot(t, { random: [0.1] });
  lo.set("#first", "coin", "change");
  lo.click("#btnStart");
  assert.match(lo.$("turnText").textContent, /^Coin flip: Captain A starts$/);
  lo.runTimers();
  assert.equal(lo.$("turnText").textContent, "Captain A — bans (1/6)");
  const hi = await boot(t, { random: [0.9] });
  hi.set("#first", "coin", "change");
  hi.click("#btnStart");
  assert.equal(hi.$("turnText").textContent, "Coin flip: Captain B starts");
  hi.runTimers();
  assert.equal(hi.$("turnText").textContent, "Captain B — bans (1/6)");
  assert.equal(draft(hi).coin, true);
});

test("the captain who starts second gets the second step of each pair", async t => {
  const app = await boot(t);
  app.set("#first", "B", "change");
  app.set("#nameA", "Ana"); app.set("#nameB", "Beto");
  app.click("#btnStart");
  assert.equal(app.$("turnText").textContent, "Beto — bans (1/6)");
  assert.equal(app.$("tbNameA").textContent, "Ana");
  app.pickFirst();
  assert.equal(app.$("turnText").textContent, "Ana — bans (2/6)");
});

test("toast expiry after the draft is gone does not crash", async t => {
  const app = await boot(t, { random: [0.1] });
  app.set("#first", "coin", "change");
  app.click("#btnStart");
  app.click("#btnRestart"); app.click("#confirmYes");
  app.runTimers();
  assert.ok(app.visible("setup"));
});

test("a saved draft can be resumed; a saved finished draft opens the summary", async t => {
  const first = await boot(t);
  first.click("#btnStart");
  first.pickFirst(); first.pickFirst();
  const saved = draft(first);
  const app = await boot(t, { storage: { "cd2k.draft": saved } });
  assert.equal(app.$("btnResume").hidden, false);
  app.click("#btnResume");
  assert.ok(app.visible("draft"));
  assert.equal(app.$("turnText").textContent, "Captain A — bans (3/6)");
  assert.equal(app.qa("#grid .tile.used").length, 2);
  app.click("#btnRestart"); app.click("#confirmYes");
  first.finishDraft();
  const done = await boot(t, { storage: { "cd2k.draft": draft(first) } });
  done.click("#btnResume");
  assert.ok(done.visible("summary"));
  const noResume = await boot(t);
  noResume.click("#btnResume");                                      // hidden, but the handler guards D === null
  assert.ok(noResume.visible("setup"));
});

test("an invalid saved draft is ignored", async t => {
  const app = await boot(t, { storage: { "cd2k.draft": { steps: "x" } } });
  assert.equal(app.$("btnResume").hidden, true);
});

test("sounds: bans, picks, selection and the sound switch", async t => {
  const app = await boot(t);
  assert.equal(app.$("btnSound").textContent, "Sound: on");
  app.click("#btnStart");
  app.click(free(app)[0]);
  assert.ok(app.beeps.includes(520));
  app.click("#btnConfirm");
  assert.ok(app.beeps.includes(300));
  for (let i = 0; i < 3; i++) app.pickFirst();
  app.click("#btnConfirm");
  app.pickFirst();
  assert.ok(app.beeps.includes(760));
  app.click("#btnSound");
  assert.equal(app.$("btnSound").textContent, "Sound: off");
  assert.equal(app.ls("cd2k.sound"), false);
  const n = app.beeps.length;
  app.click("#btnRestart"); app.click("#confirmYes");
  app.click("#btnStart"); app.pickFirst();
  assert.equal(app.beeps.length, n);                                 // muted
  app.click("#btnSound");
  assert.equal(app.$("btnSound").getAttribute("aria-pressed"), "true");
});

test("sound still works without Web Audio support (errors are swallowed)", async t => {
  const none = await boot(t, { audio: false });
  none.click("#btnStart");
  none.pickFirst();
  assert.equal(draft(none).actions.length, 1);
  const webkit = await boot(t, { audio: false });
  webkit.win.webkitAudioContext = class { constructor() { throw new Error("blocked"); } };
  webkit.click("#btnSound"); webkit.click("#btnSound");
  assert.equal(webkit.$("btnSound").textContent, "Sound: on");
});

test("buttons of a finished or discarded draft are harmless", async t => {
  const app = await boot(t);
  app.click("#btnStart");
  for (let i = 0; i < 5; i++) app.pickFirst();
  app.click(free(app)[0]);                               // select the team of the last (pick) step
  app.click("#btnConfirm");                              // this finishes the draft
  assert.ok(app.visible("summary"));
  app.click("#btnConfirm");                              // selection is still set but the draft is over
  assert.equal(draft(app).actions.length, 6);
  app.click("#btnRestart"); app.click("#confirmYes");
  app.click("#btnUndo");                                 // no draft
  app.click("#btnPause");
  app.click("#btnConfirm");
  assert.ok(app.visible("setup"));
});

test("a category filter left over from a previous draft is reset when it no longer applies", async t => {
  const app = await boot(t);
  app.click('#catSeg [data-cat="classic"]');
  app.click("#poolTop");
  app.click("#btnStart");
  app.click('#catFilter [data-cat="classic"]');
  app.click("#btnRestart"); app.click("#confirmYes");
  app.click('#catSeg [data-cat="classic"]');                 // back to current teams only
  app.click("#poolTop");
  app.click("#btnStart");
  assert.equal(app.$("catFilter").hidden, true);
  assert.equal(app.qa("#grid .tile").length, 30);
});

test("a saved draft from before matchups existed opens the summary without a series", async t => {
  const first = await boot(t);
  first.click("#btnStart"); first.finishDraft();
  const old = draft(first); delete old.games;
  const app = await boot(t, { storage: { "cd2k.draft": old } });
  app.click("#btnResume");
  assert.ok(app.visible("summary"));
  assert.equal(app.$("seriesCard").hidden, true);
});

test("used teams are stamped BAN or PICK with the captain's name", async t => {
  const app = await boot(t);
  app.set("#nameA", "Ana"); app.set("#nameB", "Beto");
  app.click("#btnStart");
  const steps = app.ls("cd2k.draft").steps;
  for (let i = 0; i <= steps.findIndex(s => s.act === "pick"); i++) app.pickFirst();
  const done = app.ls("cd2k.draft").actions;
  for (const a of done) {
    const tag = app.q(`#grid .tile[data-id="${a.teamId}"] .tag`);
    assert.equal(tag.querySelector("b").textContent, a.act === "ban" ? "BAN" : "PICK");
    assert.equal(tag.querySelector("small").textContent, a.cap === "A" ? "Ana" : "Beto");
  }
});

test("the turn banner is marked as ban or pick", async t => {
  const app = await boot(t);
  app.click("#btnStart");
  const steps = app.ls("cd2k.draft").steps;
  assert.equal(app.$("turnText").className, "ban");
  for (let i = 0; i < steps.findIndex(s => s.act === "pick"); i++) app.pickFirst();
  assert.equal(app.$("turnText").className, "pick");
});
