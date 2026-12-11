const test = require("node:test");
const assert = require("node:assert/strict");
const { boot } = require("./helpers");

const ratings = app => app.ls("cd2k.ratings");
const rowInput = (app, p, f) => app.q(`#rForm input[data-p="${p}"][data-f="${f}"]`);

test("the editor lists every team grouped by category and shows the selected team", async t => {
  const app = await boot(t);
  app.click("#btnRatings");
  assert.equal(app.$("ratingsModal").hidden, false);
  assert.deepEqual(app.qa("#rTeam optgroup").map(g => g.label), ["Current", "Classic", "All-Time"]);
  assert.equal(app.qa("#rTeam option").length, 127);
  assert.equal(app.qa("#rForm .rrow:not(.headr)").length, 5);
  assert.equal(app.$("rOvr").value, String(app.win.DEFAULT_TEAMS.find(x => x.name === app.$("rTeam").selectedOptions[0].textContent).ovr));
  app.click("#btnCloseRatings");
  assert.equal(app.$("ratingsModal").hidden, true);
});

test("editing the team OVR is clamped, saved and reflected in the draft", async t => {
  const app = await boot(t);
  app.click("#btnRatings");
  app.set("#rTeam", "BOS", "change");
  app.set("#rOvr", "88");
  assert.equal(ratings(app).BOS.ovr, 88);
  app.set("#rOvr", "150");
  assert.equal(ratings(app).BOS.ovr, 99);
  app.set("#rOvr", "10");
  assert.equal(ratings(app).BOS.ovr, 40);
  app.set("#rOvr", "");                                  // invalid: keeps the current value
  assert.equal(ratings(app).BOS.ovr, 40);
  app.set("#rOvr", "77");
  app.click("#btnCloseRatings");
  app.click("#btnStart");
  assert.equal(app.q('#grid .tile[data-id="BOS"] .ov').firstChild.textContent, "77");
});

test("editing starters updates names, positions, ratings and the average", async t => {
  const app = await boot(t);
  app.click("#btnRatings");
  app.set("#rTeam", "LAL", "change");
  const before = app.$("rAvg").textContent;
  app.set(rowInput(app, 0, 0), "A".repeat(60));
  assert.equal(ratings(app).LAL.starters[0][0].length, 40);
  app.set(rowInput(app, 0, 1), "SG");
  assert.equal(ratings(app).LAL.starters[0][1], "SG");
  app.set(rowInput(app, 0, 2), "99");
  app.set(rowInput(app, 1, 2), "99");
  app.set(rowInput(app, 2, 2), "99");
  app.set(rowInput(app, 3, 2), "99");
  app.set(rowInput(app, 4, 2), "99");
  assert.equal(app.$("rAvg").textContent, "99");
  assert.notEqual(app.$("rAvg").textContent, before);
  app.set(rowInput(app, 4, 2), "abc");                   // invalid number becomes 0
  assert.equal(ratings(app).LAL.starters[4][2], 0);
  assert.equal(app.$("rAvg").textContent, "79");
  app.fire("#rForm", "input");                           // an input event on the form itself
  assert.equal(ratings(app).LAL.starters[4][2], 0);
});

test("a starter with no rating shows a dash in the draft details", async t => {
  const app = await boot(t);
  app.click("#btnRatings");
  app.set("#rTeam", "LAL", "change");
  app.set(rowInput(app, 0, 2), "0");
  assert.equal(rowInput(app, 0, 2).value, "0");
  app.click("#btnCloseRatings");
  app.click("#btnStart");
  app.fire('#grid .tile[data-id="LAL"]', "mouseover");
  assert.match(app.$("detail").textContent, /–/);
});

test("saved rating edits are applied on load", async t => {
  const app = await boot(t, { storage: { "cd2k.ratings": { BOS: { ovr: 61, starters: [["X", "PG", 70], ["Y", "SG", 70], ["Z", "SF", 70], ["W", "PF", 70], ["V", "C", 70]] } } } });
  app.click("#btnStart");
  assert.equal(app.q('#grid .tile[data-id="BOS"] .ov').firstChild.textContent, "61");
});

test("reset team restores one team; reset all asks first", async t => {
  const app = await boot(t);
  app.click("#btnRatings");
  app.set("#rTeam", "BOS", "change");
  const orig = app.$("rOvr").value;
  app.set("#rOvr", "50");
  app.set("#rTeam", "MIA", "change");
  app.set("#rOvr", "51");
  app.click("#btnResetTeam");
  assert.equal(app.$("rOvr").value, app.win.DEFAULT_TEAMS.find(x => x.id === "MIA").ovr + "");
  assert.equal(ratings(app).MIA, undefined);
  assert.equal(ratings(app).BOS.ovr, 50);
  app.click("#btnResetAll");
  assert.equal(app.$("confirmModal").hidden, false);
  app.click("#confirmNo");
  assert.equal(ratings(app).BOS.ovr, 50);
  app.click("#btnResetAll"); app.click("#confirmYes");
  assert.equal(ratings(app), null);
  app.set("#rTeam", "BOS", "change");
  assert.equal(app.$("rOvr").value, orig);
});

test("export shows the JSON and import applies valid entries while skipping the rest", async t => {
  const app = await boot(t);
  app.click("#btnRatings");
  app.click("#btnExport");
  const data = JSON.parse(app.$("ioText").value);
  assert.equal(Object.keys(data).length, 127);
  assert.equal(app.$("ioMsg").textContent, "Copy this text to save or share it.");
  const starters = [["A", "PG", 80], ["B", "SG", 81], ["C", "SF", 82], ["D", "PF", 83], ["E", "C", 84]];
  app.$("ioText").value = JSON.stringify({
    BOS: { ovr: 91, starters },
    LAL: { ovr: 10, starters: [["only one"]] },
    MIA: { ovr: 70, starters: [[null, undefined, "x"], ["a"], ["b"], ["c"], ["d"]] },
    NOPE: { ovr: 80 },
    NYK: null,
    DEN: 5,
    PHX: { ovr: "abc" }
  });
  app.click("#btnImport");
  assert.equal(app.$("ioMsg").textContent, "Imported 4 teams.");
  assert.equal(ratings(app).BOS.ovr, 91);
  assert.equal(ratings(app).BOS.starters[3][0], "D");
  assert.equal(ratings(app).LAL.ovr, app.win.DEFAULT_TEAMS.find(x => x.id === "LAL").ovr);
  assert.deepEqual(ratings(app).MIA.starters[0], ["", "", 0]);
  assert.equal(ratings(app).PHX.ovr, app.win.DEFAULT_TEAMS.find(x => x.id === "PHX").ovr);
  assert.equal(ratings(app).NYK, undefined);
});

test("import rejects text that is not valid JSON", async t => {
  const app = await boot(t);
  app.click("#btnRatings");
  app.$("ioText").value = "not json";
  app.click("#btnImport");
  assert.equal(app.$("ioMsg").textContent, "That text is not valid JSON.");
  app.$("ioText").value = "null";
  app.click("#btnImport");
  assert.equal(app.$("ioMsg").textContent, "That text is not valid JSON.");
});

test("copy uses the clipboard when available and falls back to selecting the text", async t => {
  const written = [];
  const ok = await boot(t, { clipboard: { writeText: async v => { written.push(v); } } });
  ok.click("#btnRatings"); ok.click("#btnExport"); ok.click("#btnCopy");
  await ok.settle();
  assert.equal(written.length, 1);
  assert.equal(ok.$("ioMsg").textContent, "Copied.");
  const bad = await boot(t, { clipboard: { writeText: async () => { throw new Error("denied"); } } });
  bad.click("#btnRatings"); bad.click("#btnExport"); bad.click("#btnCopy");
  await bad.settle();
  assert.equal(bad.$("ioMsg").textContent, "Selected: press Ctrl+C to copy.");
  const none = await boot(t);
  none.click("#btnRatings"); none.click("#btnCopy");
  await none.settle();
  assert.match(none.$("ioMsg").textContent, /Selected/);
});

test("Escape closes the ratings editor and the confirmation, returning to the screen underneath", async t => {
  const app = await boot(t);
  app.click("#btnStart");
  app.click("#btnRatings");
  assert.equal(app.$("btnPause").textContent, "Resume");
  app.fire(app.doc.body, "keydown", { key: "Escape" });
  assert.equal(app.$("ratingsModal").hidden, true);
  app.fire(app.doc.body, "keydown", { key: "Escape" });             // nothing open
  assert.ok(app.visible("draft"));
  app.finishDraft();
  app.click("#btnRatings");
  app.click("#btnCloseRatings");
  assert.ok(app.visible("summary"));
  assert.equal(app.$("sumTitle").textContent, "Captain A vs Captain B");
});

test("editing a rating while a draft is running updates the tiles after closing", async t => {
  const app = await boot(t);
  app.click("#btnStart");
  app.click("#btnRatings");
  app.set("#rTeam", "BOS", "change");
  app.set("#rOvr", "45");
  app.click("#btnCloseRatings");
  assert.equal(app.q('#grid .tile[data-id="BOS"] .ov').firstChild.textContent, "45");
});

test("closing the editor refreshes the pool chips on the setup screen", async t => {
  const app = await boot(t);
  app.click("#btnRatings");
  app.click("#btnCloseRatings");
  assert.equal(app.qa(".pchip").length, 30);
});

test("a starter without a rating is shown with an empty rating box", async t => {
  const app = await boot(t);
  app.click("#btnRatings");
  app.set("#rTeam", "LAL", "change");
  app.set(rowInput(app, 0, 2), "0");
  app.set("#rTeam", "BOS", "change");
  app.set("#rTeam", "LAL", "change");
  assert.equal(rowInput(app, 0, 2).value, "");
});
