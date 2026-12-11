const test = require("node:test");
const assert = require("node:assert/strict");
const { IDBFactory } = require("fake-indexeddb");
const { boot } = require("./helpers");

const png = (win, name, opts = {}) => {
  const f = new win.File(["x"], name, { type: opts.type ?? "image/png" });
  if (opts.size) Object.defineProperty(f, "size", { value: opts.size });
  return f;
};
const upload = async (app, files) => {
  Object.defineProperty(app.$("logoFiles"), "files", { value: files, configurable: true });
  app.fire("#logoFiles", "change");
  await app.settle(12);
};
const imgs = app => app.qa(".pchip img").map(i => i.getAttribute("src"));
const msg = app => app.$("logoMsg").textContent;

test("without logo files the generated crests are used", async t => {
  const app = await boot(t);
  assert.equal(app.qa(".pchip svg.crest").length, 30);
  assert.equal(app.qa(".pchip img").length, 0);
  app.click("#btnRatings");
  assert.equal(msg(app), "0 logos loaded");
});

test("logos found in the logos/ folder replace the crests (probed by team code)", async t => {
  const app = await boot(t, { logoFiles: ["LAL.png", "BOS.png"] });
  assert.deepEqual(imgs(app).sort(), ["logos/BOS.png", "logos/LAL.png"]);
  assert.equal(app.qa(".pchip svg.crest").length, 28);
  app.click("#btnRatings");
  assert.equal(msg(app), "2 logos loaded");
});

test("a team code logo also covers classic and all-time teams and keeps their year badge", async t => {
  const app = await boot(t, { logoFiles: ["CHI.png"] });
  app.click('#catSeg [data-cat="classic"]');
  const chip = app.q('.pchip[data-id="CHI96"]');
  assert.equal(chip.querySelector("img").getAttribute("src"), "logos/CHI.png");
  assert.equal(chip.querySelector("b").textContent, "'96");
  app.click('#catSeg [data-cat="allTime"]');
  assert.equal(app.q('.pchip[data-id="A_CHI"] img').getAttribute("src"), "logos/CHI.png");
});

test("a logo named by id applies to that team only", async t => {
  const app = await boot(t, { logoFiles: ["CHI96.png"], fetch: async () => ({ ok: true, json: async () => ["CHI96.png"] }) });
  app.click('#catSeg [data-cat="classic"]');
  assert.equal(app.q('.pchip[data-id="CHI96"] img').getAttribute("src"), "logos/CHI96.png");
  assert.equal(app.q('.pchip[data-id="CHI98"] svg.crest') !== null, true);
});

test("logos/index.json lists the files to load; unsafe or odd names are ignored", async t => {
  const app = await boot(t, {
    logoFiles: ["ATL.png", "x.webp", "../evil.png"],
    fetch: async () => ({ ok: true, json: async () => ["ATL.png", "x.webp", "../evil.png", 5, "notes.txt"] })
  });
  app.click("#btnRatings");
  assert.equal(msg(app), "2 logos loaded");
  assert.equal(app.q('.pchip[data-id="ATL"] img').getAttribute("src"), "logos/ATL.png");
});

test("when index.json is missing, invalid or unreadable the team codes are probed instead", async t => {
  for (const fetch of [
    async () => ({ ok: false }),
    async () => ({ ok: true, json: async () => ({ not: "an array" }) }),
    async () => { throw new Error("offline"); },
    async () => ({ ok: true, json: async () => { throw new Error("bad json"); } })
  ]) {
    const app = await boot(t, { logoFiles: ["MIA.png"], fetch });
    assert.deepEqual(imgs(app), ["logos/MIA.png"]);
  }
});

test("logos are shown in the draft grid, the sides, the details and the summary", async t => {
  const app = await boot(t, { logoFiles: ["LAL.png", "BOS.png", "MIA.png"] });
  app.click("#btnStart");
  assert.ok(app.q('#grid .tile[data-id="LAL"] img'));
  app.click('#grid .tile[data-id="LAL"]');
  assert.ok(app.q("#detail .crest.big img"));
  app.finishDraft();
  assert.ok(app.qa("#sumCols img").length + app.qa("#sumBans img").length > 0 || app.qa("#sumCols svg.crest").length > 0);
});

test("uploading images stores them, skips unknown or invalid files and refreshes the screen", async t => {
  const idb = new IDBFactory();
  const app = await boot(t, { idb });
  app.click("#btnRatings");
  await upload(app, [
    png(app.win, "LAL.png"),
    png(app.win, "chi96.PNG"),
    png(app.win, "unknown.png"),
    png(app.win, "BOS.txt", { type: "text/plain" }),
    png(app.win, "MIA.png", { size: 3e6 })
  ]);
  assert.equal(msg(app), "Added 2, skipped 3 (name not recognised, not an image, or over 2 MB). 2 logos loaded");
  assert.ok(imgs(app).some(s => s.startsWith("data:image/png")));
  assert.equal(app.$("logoFiles").value, "");
  const again = await boot(t, { idb });                // a new visit keeps them
  assert.equal(again.qa('.pchip[data-id="LAL"] img').length, 1);
  again.click("#btnRatings");
  assert.equal(msg(again), "2 logos loaded");
});

test("uploads refresh the draft and the summary that are open behind the editor", async t => {
  const app = await boot(t);
  app.click("#btnStart");
  app.click("#btnRatings");
  await upload(app, [png(app.win, "LAL.png")]);
  assert.ok(app.q('#grid .tile[data-id="LAL"] img'));
  app.click("#btnCloseRatings");
  app.finishDraft();
  app.click("#btnRatings");
  await upload(app, [png(app.win, "BOS.png")]);
  assert.ok(app.visible("summary"));
  assert.equal(app.$("ratingsModal").hidden, false);
});

test("images can also be dropped on the editor; drops without files and drag-over are harmless", async t => {
  const app = await boot(t);
  app.click("#btnRatings");
  const over = app.fire("#ratingsModal", "dragover");
  assert.equal(over.defaultPrevented, true);
  const none = app.fire("#ratingsModal", "drop");
  assert.equal(none.defaultPrevented, true);
  const empty = new app.win.Event("drop", { bubbles: true, cancelable: true });
  empty.dataTransfer = { files: [] };
  app.q("#ratingsModal").dispatchEvent(empty);
  const ev = new app.win.Event("drop", { bubbles: true, cancelable: true });
  ev.dataTransfer = { files: [png(app.win, "NYK.png")] };
  app.q("#ratingsModal").dispatchEvent(ev);
  await app.settle(12);
  assert.match(msg(app), /^Added 1, skipped 0/);
  assert.equal(app.qa('.pchip[data-id="NYK"] img').length, 1);
});

test("the choose-images button opens the file picker", async t => {
  const app = await boot(t);
  let clicked = 0;
  app.$("logoFiles").addEventListener("click", e => { clicked++; e.preventDefault(); });
  app.click("#btnPickLogos");
  assert.equal(clicked, 1);
});

test("remove my logos clears only the uploaded ones", async t => {
  const idb = new IDBFactory();
  const app = await boot(t, { idb, logoFiles: ["BOS.png"] });
  app.click("#btnRatings");
  await upload(app, [png(app.win, "LAL.png")]);
  assert.equal(imgs(app).length, 2);
  app.click("#btnClearLogos");
  await app.settle(12);
  assert.equal(msg(app), "1 logos loaded");
  assert.deepEqual(imgs(app), ["logos/BOS.png"]);
  const again = await boot(t, { idb });
  assert.equal(again.qa(".pchip img").length, 0);
});

test("without IndexedDB logos still work for the visit and the user is told they were not saved", async t => {
  const app = await boot(t, { idb: false });
  app.click("#btnRatings");
  await upload(app, [png(app.win, "LAL.png")]);
  assert.match(msg(app), /Added 1, skipped 0.* 1 logos loaded Logos work for this visit but could not be saved in this browser\.$/);
  assert.equal(app.qa('.pchip[data-id="LAL"] img').length, 1);
  app.click("#btnClearLogos");
  await app.settle(12);
  assert.equal(msg(app), "0 logos loaded");
});

// A scriptable IndexedDB to exercise the failure paths of each request type.
function fakeIdb(mode) {
  const later = fn => setImmediate(fn);
  return {
    open() {
      const req = { error: new Error("open failed") };
      later(() => {
        if (mode === "open") return req.onerror && req.onerror();
        req.result = {
          createObjectStore() {},
          transaction() {
            const tx = { error: new Error("tx failed") };
            tx.objectStore = () => ({
              openCursor() { const c = {}; later(() => c.onerror && c.onerror()); return c; },
              put() { if (mode === "tx") later(() => tx.onerror && tx.onerror()); else later(() => tx.oncomplete && tx.oncomplete()); },
              clear() { if (mode === "tx") later(() => tx.onerror && tx.onerror()); else later(() => tx.oncomplete && tx.oncomplete()); }
            });
            return tx;
          }
        };
        req.onupgradeneeded && req.onupgradeneeded();
        req.onsuccess && req.onsuccess();
      });
      return req;
    }
  };
}

test("an IndexedDB that cannot be opened is tolerated", async t => {
  const app = await boot(t, { idb: fakeIdb("open") });
  assert.equal(app.qa(".pchip").length, 30);
  app.click("#btnRatings");
  await upload(app, [png(app.win, "LAL.png")]);
  assert.match(msg(app), /could not be saved/);
});

test("cursor and transaction errors are tolerated", async t => {
  const app = await boot(t, { idb: fakeIdb("tx") });
  assert.equal(app.qa(".pchip").length, 30);          // loading the stored logos failed quietly
  app.click("#btnRatings");
  await upload(app, [png(app.win, "LAL.png")]);
  assert.match(msg(app), /could not be saved/);
  app.click("#btnClearLogos");
  await app.settle(12);
  assert.equal(msg(app), "0 logos loaded");
});
