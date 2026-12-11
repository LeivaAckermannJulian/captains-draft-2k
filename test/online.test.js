const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, createBus } = require("./helpers");

async function openRoom(t, bus, opts = {}) {
  const host = await boot(t, { peer: bus, ...opts });
  host.click("#btnCreateRoom");
  await host.settle(12);
  return host;
}
const linkOf = (host, role) => new URL(host.qa("#roomLinks input")[{ A: 0, B: 1, S: 2 }[role]].value).search;
async function join(t, bus, host, role, opts = {}) {
  const g = await boot(t, { peer: bus, search: linkOf(host, role), ...opts });
  await g.settle(12);
  await host.settle(12);
  return g;
}
const settleAll = async (...apps) => { for (let i = 0; i < 2; i++) for (const a of apps) await a.settle(10); };
const tile = (app, i = 0) => app.qa("#grid .tile:not(.used)")[i];

test("the host creates a room and gets one link per role", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  assert.equal(host.$("roomOn").hidden, false);
  assert.equal(host.$("roomOff").hidden, true);
  assert.equal(host.$("roomMsg").textContent, "Room open. Share the links below.");
  assert.equal(host.$("roleBadge").textContent, "Hosting room");
  const inputs = host.qa("#roomLinks input").map(i => i.value);
  assert.equal(inputs.length, 3);
  const room = new URL(inputs[0]).searchParams.get("room");
  assert.match(room, /^cd2k-[0-9a-z]{6}$/);
  assert.deepEqual(inputs.map(u => new URL(u).searchParams.get("as")), ["A", "B", "S"]);
  assert.ok(bus.peers.has(room));
  host.click("#btnCreateRoom");                                      // already hosting: ignored
  await host.settle();
  assert.equal(bus.peers.size, 1);
});

test("closing the room destroys the connection and restores the button", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  host.click("#btnCloseRoom");
  assert.equal(host.$("roomOff").hidden, false);
  assert.equal(host.$("roleBadge").hidden, true);
  assert.equal(bus.peers.size, 0);
  assert.equal(host.$("roomMsg").textContent, "");
});

test("guests join with their link, see the lobby, and the host sees who is connected", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  const a = await join(t, bus, host, "A");
  assert.ok(a.visible("lobby"));
  assert.equal(a.$("lobbyMsg").textContent, "Connected. Waiting for the host to start the draft…");
  assert.equal(a.$("roleBadge").textContent, "You: Captain A");
  assert.ok(["btnRatings", "btnStats", "btnTour"].every(id => a.$(id).hidden));
  assert.match(host.q("#roomLinks .room-row em").textContent, /1 connected/);
  const b = await join(t, bus, host, "B");
  const s = await join(t, bus, host, "S");
  assert.equal(b.$("roleBadge").textContent, "You: Captain B");
  assert.equal(s.$("roleBadge").textContent, "Spectator");
  assert.deepEqual(host.qa("#roomLinks em").map(e => e.textContent), ["1 connected", "1 connected", "1 connected"]);
});

test("a second guest cannot take a captain slot that is already taken", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  await join(t, bus, host, "A");
  const dup = await join(t, bus, host, "A");
  assert.equal(dup.$("lobbyMsg").textContent, "That captain slot is already taken. Ask the host for another link.");
  const spec2 = await join(t, bus, host, "S");
  const spec3 = await join(t, bus, host, "S");
  assert.equal(spec3.$("lobbyMsg").textContent, "Connected. Waiting for the host to start the draft…");
  assert.match(host.qa("#roomLinks em")[2].textContent, /2 connected/);
  void spec2;
});

test("an unknown or missing role joins as spectator", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  const room = new URL(host.qa("#roomLinks input")[0].value).searchParams.get("room");
  const g = await boot(t, { peer: bus, search: `?room=${room}&as=Z` });
  const h = await boot(t, { peer: bus, search: `?room=${room}` });
  await settleAll(g, h, host);
  assert.equal(g.$("roleBadge").textContent, "Spectator");
  assert.equal(h.$("roleBadge").textContent, "Spectator");
});

test("captains pick on their own turn; the host and every guest stay in sync", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  const a = await join(t, bus, host, "A"), b = await join(t, bus, host, "B"), s = await join(t, bus, host, "S");
  host.set("#nameA", "Ana"); host.set("#nameB", "Beto");
  host.click("#btnStart");
  await settleAll(host, a, b, s);
  for (const g of [a, b, s]) { assert.ok(g.visible("draft")); assert.equal(g.$("turnText").textContent, "Ana — bans (1/6)"); }
  assert.equal(a.$("btnUndo").hidden, true);
  assert.equal(a.$("btnRestart").hidden, true);
  assert.equal(a.$("btnPause").hidden, true);
  assert.equal(host.$("btnUndo").hidden, false);
  // B cannot act on A's turn, neither can the spectator
  const t0 = tile(b).dataset.id;
  b.click(tile(b)); b.dbl(tile(b)); s.click(tile(s));
  await settleAll(host, a, b, s);
  assert.equal(host.ls("cd2k.draft").actions.length, 0);
  assert.equal(b.$("btnConfirm").disabled, true);
  // A selects: everyone sees the selection, and confirms
  const pick = tile(a, 2).dataset.id;
  a.click(tile(a, 2));
  await settleAll(host, a, b, s);
  assert.ok(host.q(`#grid .tile[data-id="${pick}"]`).classList.contains("sel"));
  assert.ok(b.q(`#grid .tile[data-id="${pick}"]`).classList.contains("sel"));
  assert.equal(a.$("btnConfirm").disabled, false);
  a.click("#btnConfirm");
  await settleAll(host, a, b, s);
  for (const g of [host, a, b, s]) assert.ok(g.q(`#grid .tile[data-id="${pick}"]`).classList.contains("used"));
  assert.equal(b.$("turnText").textContent, "Beto — bans (2/6)");
  assert.equal(b.$("btnConfirm").disabled, true);
  b.dbl(tile(b));                                                    // double click commits for B
  await settleAll(host, a, b, s);
  assert.equal(host.ls("cd2k.draft").actions.length, 2);
  assert.notEqual(host.ls("cd2k.draft").actions[1].teamId, t0 === pick ? "" : "x");
});

test("a whole series online: guests see the summary read-only and the host controls the matchups", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  const a = await join(t, bus, host, "A"), s = await join(t, bus, host, "S");
  host.click('[data-preset="bo3"]');
  host.click("#btnStart");
  await settleAll(host, a, s);
  host.finishDraft();
  await settleAll(host, a, s);
  assert.ok(a.visible("summary") && s.visible("summary"));
  assert.ok(["btnRandomize", "btnClearGames", "btnNew", "btnBackSetup", "btnToTour"].every(id => a.$(id).hidden));
  assert.ok(a.qa("#seriesTable select").every(x => x.disabled));
  host.click("#btnRandomize");
  await settleAll(host, a, s);
  assert.ok(a.qa('#seriesTable select[data-k="a"]').every(x => x.value));
  host.set('#seriesTable select[data-g="0"][data-k="w"]', "A", "change");
  await settleAll(host, a, s);
  assert.match(a.$("seriesScore").textContent, /1 – 0/);
});

test("pause, undo and restart on the host reach the guests", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  const a = await join(t, bus, host, "A");
  host.click("#btnStart"); host.pickFirst();
  await settleAll(host, a);
  host.click("#btnPause");
  await settleAll(host, a);
  assert.equal(a.$("clock").textContent, "Paused");
  host.click("#btnPause");
  host.click("#btnUndo");
  await settleAll(host, a);
  assert.equal(a.qa("#grid .tile.used").length, 0);
  host.click("#btnRestart"); host.click("#confirmYes");
  await settleAll(host, a);
  assert.ok(a.visible("lobby"));
  assert.equal(a.$("lobbyMsg").textContent, "Connected. Waiting for the host to start the draft…");
});

test("the clock runs on guests between updates and follows the host every second", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  const a = await join(t, bus, host, "A");
  host.set("#reserveSec", "10");
  host.click("#btnStart");
  await settleAll(host, a);
  assert.equal(a.$("clock").textContent, "0:30");
  a.advance(4);
  assert.equal(a.$("clock").textContent, "0:26");
  host.advance(1.2);                                                  // host broadcasts the new second
  await settleAll(host, a);
  assert.equal(a.$("clock").textContent, "0:29");
  a.advance(31);                                                      // runs into the reserve
  assert.equal(a.$("clock").className, "clock reserve");
  a.advance(20);
  assert.equal(a.$("resA").textContent, "0:00");
  a.advance(1);                                                       // guest never forces picks: the host does
  assert.equal(host.ls("cd2k.draft").actions.length, 0);
});

test("guests do not tick without a draft, while paused, or on the lobby", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  const a = await join(t, bus, host, "A");
  a.advance(5);
  host.click("#btnStart"); host.click("#btnPause");
  await settleAll(host, a);
  a.advance(5);
  assert.equal(a.$("clock").textContent, "Paused");
});

test("a guest that joins mid-draft receives the current state straight away", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  host.click("#btnStart"); host.pickFirst(); host.pickFirst();
  const late = await join(t, bus, host, "S");
  assert.ok(late.visible("draft"));
  assert.equal(late.qa("#grid .tile.used").length, 2);
});

test("host selection and non-grid updates do not rebuild the guest grid", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  const a = await join(t, bus, host, "A");
  host.click("#btnStart");
  await settleAll(host, a);
  const el = tile(a);
  host.click(tile(host, 3));
  host.advance(1.2);
  await settleAll(host, a);
  assert.equal(tile(a), el);                                          // same DOM node: soft update only
  assert.ok(a.q("#grid .tile.sel"));
});

test("ratings edited by the host are used by the guests", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  host.click("#btnRatings"); host.set("#rTeam", "BOS", "change"); host.set("#rOvr", "55"); host.click("#btnCloseRatings");
  const a = await join(t, bus, host, "A");
  host.click("#btnStart");
  await settleAll(host, a);
  assert.equal(a.q('#grid .tile[data-id="BOS"] .ov').firstChild.textContent, "55");
});

test("host protocol: invalid, out-of-turn and repeated messages are ignored", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  const room = new URL(host.qa("#roomLinks input")[0].value).searchParams.get("room");
  const raw = async role => {
    const p = new bus.Peer(); const c = p.connect(room);
    c.on("open", () => c.send({ t: "hello", as: role }));
    await host.settle(10); return c;
  };
  const sneaky = new bus.Peer(); const early = sneaky.connect(room);
  await host.settle(10);
  early.send({ t: "commit", id: "BOS" });                           // before hello
  const b = await raw("B");
  host.click("#btnStart");
  await host.settle(10);
  for (const m of [null, "text", 5, { t: "commit" }, { t: "commit", id: 5 }, { t: "sel", id: "NOPE" }, { t: "other", id: "BOS" }, { t: "hello", as: "A" }, { t: "commit", id: "BOS" }, { t: "sel", id: "BOS" }]) b.send(m);
  await host.settle(10);
  assert.equal(host.ls("cd2k.draft").actions.length, 0);             // B's turn is not now
  host.pickFirst(); host.pickFirst();                                 // turn 3 belongs to A
  const used = host.ls("cd2k.draft").actions[0].teamId, free = tile(host).dataset.id;
  b.send({ t: "sel", id: "NOPE" }); b.send({ t: "commit", id: free });
  await host.settle(10);
  assert.equal(host.ls("cd2k.draft").actions.length, 2);
  host.pickFirst();                                                    // now it is B's turn
  b.send({ t: "sel", id: "NOPE" }); b.send({ t: "commit", id: used });  // invalid team / team already used
  await host.settle(10);
  assert.equal(host.ls("cd2k.draft").actions.length, 3);
  const mine = tile(host, 1).dataset.id;
  b.send({ t: "sel", id: mine });
  await host.settle(10);
  assert.ok(host.q(`#grid .tile[data-id="${mine}"]`).classList.contains("sel"));
  b.send({ t: "commit", id: mine });
  await host.settle(10);
  assert.equal(host.ls("cd2k.draft").actions[3].teamId, mine);
});

test("the host room survives guests leaving", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  await join(t, bus, host, "A");
  assert.match(host.qa("#roomLinks em")[0].textContent, /1 connected/);
  bus.dropAll();
  await host.settle();
  assert.equal(host.qa("#roomLinks em")[0].textContent, "waiting");
});

test("guests are told when the connection to the host is lost", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  const lobby = await join(t, bus, host, "A");
  bus.dropAll();
  await lobby.settle();
  assert.equal(lobby.$("lobbyMsg").textContent, "The connection to the host was lost.");
  assert.equal(lobby.$("roleBadge").textContent, "Disconnected");
  lobby.click('#langSeg [data-lang="es"]');
  assert.equal(lobby.$("lobbyMsg").textContent, "Se perdió la conexión con el anfitrión.");
  const bus2 = createBus();
  const h2 = await openRoom(t, bus2);
  const g2 = await join(t, bus2, h2, "S");
  h2.click("#btnStart");
  await settleAll(h2, g2);
  bus2.dropAll();
  await g2.settle();
  assert.equal(g2.$("roleBadge").textContent, "Disconnected");
  assert.ok(g2.visible("draft"));
});

test("copy buttons use the clipboard and fall back to selecting the link", async t => {
  const bus = createBus(); const written = [];
  const host = await openRoom(t, bus, { clipboard: { writeText: async v => { written.push(v); } } });
  host.click("#roomLinks"); host.click("#roomLinks input");
  host.click("#roomLinks [data-copy]");
  await host.settle();
  assert.equal(written.length, 1);
  assert.equal(host.$("roomMsg").textContent, "Copied.");
  const bus2 = createBus();
  const h2 = await openRoom(t, bus2, { clipboard: { writeText: async () => { throw new Error("no"); } } });
  h2.click("#roomLinks [data-copy]");
  await h2.settle();
  assert.equal(h2.$("roomMsg").textContent, "Selected: press Ctrl+C to copy.");
});

test("language and badge refresh with the room open", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  host.click('#langSeg [data-lang="es"]');
  assert.equal(host.$("roleBadge").textContent, "Sala abierta");
  assert.equal(host.q("#roomLinks b").textContent, "Capitán A");
  const a = await join(t, bus, host, "A");
  a.click('#langSeg [data-lang="es"]');
  assert.equal(a.$("lobbyMsg").textContent, "Conectado. Esperando que el anfitrión empiece el draft…");
  assert.equal(a.$("roleBadge").textContent, "Vos: Capitán A");
});

test("errors: the room cannot be opened, the peer library is missing, the room does not exist", async t => {
  const failing = createBus(); failing.fail = "unavailable-id";
  const h1 = await boot(t, { peer: failing });
  h1.click("#btnCreateRoom"); await h1.settle(12);
  assert.equal(h1.$("roomMsg").textContent, "Connection error (unavailable-id).");
  assert.equal(h1.$("roomOff").hidden, false);
  assert.equal(h1.$("roleBadge").hidden, true);
  const typeless = createBus(); typeless.fail = "notype";
  const h2 = await boot(t, { peer: typeless });
  h2.click("#btnCreateRoom"); await h2.settle(12);
  assert.equal(h2.$("roomMsg").textContent, "Connection error (error).");

  const none = await boot(t, { vendor: "empty" });
  none.click("#btnCreateRoom"); await none.settle(12);
  assert.equal(none.$("roomMsg").textContent, "Could not load the online module.");
  const gone = await boot(t, { vendor: "missing", allowErrors: true });
  gone.click("#btnCreateRoom"); await gone.settle(12);
  assert.equal(gone.$("roomMsg").textContent, "Could not load the online module.");
  const bus = createBus();
  gone.win.Peer = bus.Peer;                                           // the library becomes available: retry works
  gone.click("#btnCreateRoom"); await gone.settle(12);
  assert.equal(gone.$("roomMsg").textContent, "Room open. Share the links below.");

  const solo = await boot(t, { peer: createBus(), search: "?room=cd2k-nothere&as=A" });
  await solo.settle(15);
  assert.equal(solo.$("lobbyMsg").textContent, "Connection error (peer-unavailable).");
  const noLib = await boot(t, { vendor: "empty", search: "?room=x&as=B" });
  await noLib.settle(12);
  assert.equal(noLib.$("lobbyMsg").textContent, "Could not load the online module.");
});

test("a preloaded Peer library is used without loading the script", async t => {
  const bus = createBus();
  const host = await boot(t, { peer: bus, preloadPeer: true, vendor: "missing" });
  host.click("#btnCreateRoom"); await host.settle(12);
  assert.equal(host.$("roomOn").hidden, false);
});

test("guests ignore malformed messages and reset on an empty or invalid state", async t => {
  const bus = createBus();
  const raw = new bus.Peer("rawhost");
  let conn = null;
  raw.on("connection", c => { conn = c; });
  const g = await boot(t, { peer: bus, search: "?room=rawhost&as=A" });
  await g.settle(15);
  assert.ok(conn);
  for (const m of [null, "x", { t: "nope" }]) conn.send(m);
  conn.send({ t: "state", D: null, ov: 5, turnLeft: "x" });
  await g.settle(10);
  assert.ok(g.visible("lobby"));
  conn.send({ t: "state", D: { steps: "x", actions: [] } });
  await g.settle(10);
  assert.ok(g.visible("lobby"));
  const steps = [{ cap: "A", act: "ban" }, { cap: "B", act: "pick" }];
  conn.send({ t: "state", D: { id: 1, nameA: "", nameB: "", steps, actions: [], reserve: { A: 0, B: 0 }, timerOn: true, turnSec: 30, pool: null, games: null }, sel: "BOS", paused: false, turnLeft: 12.4, ov: {} });
  await g.settle(10);
  assert.ok(g.visible("draft"));
  assert.equal(g.$("clock").textContent, "0:13");
  assert.equal(g.qa("#grid .tile").length, 127);                      // no pool means every team
  conn.send({ t: "state", D: { id: 1, nameA: "", nameB: "", steps, actions: [{ teamId: "BOS", cap: "A", act: "ban" }, { teamId: "LAL", cap: "B", act: "pick" }], reserve: { A: 0, B: 0 }, timerOn: true, turnSec: 30, pool: null, games: [{ a: "", b: "", w: "" }] }, sel: null, paused: false, turnLeft: 0 });
  await g.settle(10);
  assert.ok(g.visible("summary"));
  conn.send({ t: "state", D: { id: 1, nameA: "", nameB: "", steps, actions: [{ teamId: "BOS", cap: "A", act: "ban" }, { teamId: "LAL", cap: "B", act: "pick" }], reserve: { A: 0, B: 0 }, timerOn: true, turnSec: 30, pool: null, games: [{ a: "", b: "", w: "A" }] }, sel: null, paused: false, turnLeft: 0 });
  await g.settle(10);
  assert.match(g.$("seriesScore").textContent, /1 – 0/);
  conn.send({ t: "deny" });
  await g.settle(10);
  assert.ok(g.visible("lobby"));
});

test("a guest cannot rebuild the bracket or stats: those buttons are hidden", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  const a = await join(t, bus, host, "A");
  assert.equal(a.$("btnTour").hidden, true);
  assert.equal(a.ls("cd2k.draft"), null);
  host.click("#btnStart");
  await settleAll(host, a);
  assert.equal(a.ls("cd2k.draft"), null);                            // guests never save the host's draft
});

test("a browser without WebRTC gets an explanation instead of a cryptic code", async t => {
  const bus = createBus(); bus.fail = "browser-incompatible";
  const host = await boot(t, { peer: bus });
  host.click("#btnCreateRoom"); await host.settle(12);
  assert.match(host.$("roomMsg").textContent, /blocks online rooms \(WebRTC\)/);
  const guest = await boot(t, { peer: bus, search: "?room=x&as=A" });
  await guest.settle(12);
  assert.match(guest.$("lobbyMsg").textContent, /blocks online rooms \(WebRTC\)/);
});
