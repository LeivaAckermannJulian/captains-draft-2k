const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, createBus } = require("./helpers");

// The host page creates the room and picks a role: "A" host captain, "B" guest captain, "S" spectator/organizer.
async function openRoom(t, bus, me = "A", opts = {}) {
  const host = await boot(t, { peer: bus, ...opts });
  host.click("#btnCreateRoom");
  await host.settle(12);
  if (me) host.click(`#roleCards [data-me="${me}"]`);
  return host;
}
const linkOf = (host, role) => new URL(host.q(`#roomLinks [data-role="${role}"] input`).value).search;
// Captain guests choose a nickname first; spectators connect straight away.
const submit = (g, nick = "") => { g.set("#nickGuest", nick); g.fire("#joinForm", "submit"); };
async function join(t, bus, host, role, opts = {}) {
  const { nick = "", ...rest } = opts;
  const g = await boot(t, { peer: bus, search: linkOf(host, role), ...rest });
  if (role !== "S") submit(g, nick);
  await g.settle(12);
  await host.settle(12);
  return g;
}
const settleAll = async (...apps) => { for (let i = 0; i < 2; i++) for (const a of apps) await a.settle(10); };
const tile = (app, i = 0) => app.qa("#grid .tile:not(.used)")[i];
const status = (host, role) => host.q(`#roomLinks [data-role="${role}"] em`).textContent;
const turnCap = host => { const d = host.ls("cd2k.draft"); return d.steps[d.actions.length].cap; };
async function play(host, guest, n) {
  for (let i = 0; i < n; i++) {
    (turnCap(host) === "A" ? host : guest).pickFirst();
    await settleAll(host, guest);
  }
}
async function startOnline(host, ...guests) {
  host.click("#btnRoomStart");
  await settleAll(host, ...guests);
}

test("creating an online draft opens the role dialog; the room becomes ready and shows only the role cards", async t => {
  const bus = createBus();
  const host = await boot(t, { peer: bus });
  host.click("#btnCreateRoom");
  assert.equal(host.$("roomModal").hidden, false);
  assert.equal(host.$("roomMsg").textContent, "Opening room…");
  assert.equal(host.qa("#roleCards button:not(:disabled)").length, 0);
  await host.settle(12);
  assert.equal(host.$("roomMsg").textContent, "");
  assert.deepEqual(host.qa("#roleCards button").map(b => b.lastChild.textContent), ["Host captain", "Guest captain", "Spectator"]);
  assert.equal(host.qa("#roleCards button:not(:disabled)").length, 3);
  assert.equal(host.qa("#roomLinks .room-row").length, 0);
  assert.equal(host.$("btnRoomStart").hidden, true);
  assert.equal(host.$("roleBadge").textContent, "Hosting room");
  assert.equal(host.q("#roomModal h2").textContent, "Choose your role");
});

test("choosing the host captain role shows one URL for the other captain and one for spectators", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus, "A");
  assert.equal(host.$("roleBadge").textContent, "You: Host captain");
  assert.equal(host.qa("#roleCards button:not(:disabled)").length, 0);
  assert.ok(host.q('#roleCards [data-me="A"]').classList.contains("on"));
  host.click("#roleCards");                                          // not on a card
  assert.deepEqual(host.qa("#roomLinks .room-row p").map(p => p.firstChild.textContent), ["Send this URL to the other captain:", "Send this URL to the spectators:"]);
  const urls = host.qa("#roomLinks input").map(i => new URL(i.value));
  assert.deepEqual(urls.map(u => u.searchParams.get("as")), ["B", "S"]);
  assert.match(urls[0].searchParams.get("room"), /^cd2k-[0-9a-z]{6}$/);
  assert.equal(host.$("btnRoomStart").hidden, false);
  assert.equal(host.$("btnRoomStart").disabled, true);
  assert.equal(host.$("roomNeed").textContent, "Waiting for both captains to join…");
  assert.ok(bus.peers.has(urls[0].searchParams.get("room")));
});

test("as the guest captain the host shares the host-captain URL; as organizer both captain URLs", async t => {
  const guestSide = await openRoom(t, createBus(), "B");
  assert.deepEqual(guestSide.qa("#roomLinks input").map(i => new URL(i.value).searchParams.get("as")), ["A", "S"]);
  const organizer = await openRoom(t, createBus(), "S");
  assert.equal(organizer.$("roleBadge").textContent, "Spectator");
  assert.deepEqual(organizer.qa("#roomLinks .room-row p").map(p => p.firstChild.textContent),
    ["Send this URL to the host captain:", "Send this URL to the guest captain:", "Send this URL to the spectators:"]);
  assert.deepEqual(organizer.qa("#roomLinks input").map(i => new URL(i.value).searchParams.get("as")), ["A", "B", "S"]);
});

test("the dialog can be closed and reopened from the button or the badge; closing the room destroys it", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  host.click("#btnCloseRoomModal");
  assert.equal(host.$("roomModal").hidden, true);
  host.click("#btnCreateRoom");                                      // already hosting: reopen
  assert.equal(host.$("roomModal").hidden, false);
  host.click("#btnCloseRoomModal");
  host.click("#roleBadge");
  assert.equal(host.$("roomModal").hidden, false);
  assert.equal(bus.peers.size, 1);
  host.fire(host.doc.body, "keydown", { key: "Escape" });
  assert.equal(host.$("roomModal").hidden, true);
  host.click("#btnCreateRoom");
  host.click("#btnCloseRoom");
  assert.equal(host.$("roomModal").hidden, true);
  assert.equal(host.$("roleBadge").hidden, true);
  assert.equal(bus.peers.size, 0);
  host.click("#roleBadge");                                          // no room any more: nothing happens
  assert.equal(host.$("roomModal").hidden, true);
  assert.equal(host.qa("#roleCards button:not(:disabled)").length, 0);
});

test("the guest captain joins from the URL and the host can start", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  const b = await join(t, bus, host, "B");
  assert.ok(b.visible("lobby"));
  assert.equal(b.$("lobbyMsg").textContent, "Connected. Waiting for the host to start the draft…");
  assert.equal(b.$("roleBadge").textContent, "You: Guest captain");
  assert.ok(["btnRatings", "btnStats", "btnTour"].every(id => b.$(id).hidden));
  assert.equal(status(host, "B"), "1 connected");
  assert.equal(host.$("btnRoomStart").disabled, false);
  assert.equal(host.$("roomNeed").textContent, "");
  const s = await join(t, bus, host, "S");
  assert.equal(s.$("roleBadge").textContent, "Spectator");
  assert.equal(status(host, "S"), "1 connected");
});

test("an organizer needs both captains to join before starting", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus, "S");
  const a = await join(t, bus, host, "A");
  assert.equal(host.$("btnRoomStart").disabled, true);
  const b = await join(t, bus, host, "B");
  assert.equal(host.$("btnRoomStart").disabled, false);
  await startOnline(host, a, b);
  assert.ok(a.visible("draft") && b.visible("draft"));
  assert.equal(a.$("tagA").textContent, "Host captain · you");
  host.pickFirst();                                                  // the organizer cannot pick
  tile(host) && host.dbl(tile(host));
  await settleAll(host, a, b);
  assert.equal(host.ls("cd2k.draft").actions.length, 0);
  a.pickFirst();
  await settleAll(host, a, b);
  assert.equal(host.ls("cd2k.draft").actions.length, 1);
});

test("a captain slot that is already taken is refused; spectators are unlimited", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  const room = new URL(host.q("#roomLinks input").value).searchParams.get("room");
  const asA = await boot(t, { peer: bus, search: `?room=${room}&as=A` });   // the host is already captain A
  submit(asA);
  await settleAll(asA, host);
  assert.equal(asA.$("lobbyMsg").textContent, "That captain slot is already taken. Ask the host for another link.");
  await join(t, bus, host, "B");
  const dup = await join(t, bus, host, "B");
  assert.equal(dup.$("lobbyMsg").textContent, "That captain slot is already taken. Ask the host for another link.");
  await join(t, bus, host, "S");
  await join(t, bus, host, "S");
  assert.equal(status(host, "S"), "2 connected");
});

test("an unknown or missing role joins as spectator", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  const room = new URL(host.q("#roomLinks input").value).searchParams.get("room");
  const g = await boot(t, { peer: bus, search: `?room=${room}&as=Z` });
  const h = await boot(t, { peer: bus, search: `?room=${room}` });
  await settleAll(g, h, host);
  assert.equal(g.$("roleBadge").textContent, "Spectator");
  assert.equal(h.$("roleBadge").textContent, "Spectator");
});

test("each captain picks only on their own turn and everyone sees the same draft", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  host.set("#nickHost", "Ana");
  const b = await join(t, bus, host, "B", { nick: "Beto" }), s = await join(t, bus, host, "S");
  await startOnline(host, b, s);
  assert.equal(host.$("roomModal").hidden, true);
  for (const g of [host, b, s]) { assert.ok(g.visible("draft")); assert.equal(g.$("turnText").textContent, "Ana — bans (1/6)"); }
  assert.equal(host.$("tagA").textContent, "Host captain · you");
  assert.equal(host.$("tagB").textContent, "Guest captain");
  assert.equal(b.$("tagB").textContent, "Guest captain · you");
  assert.equal(b.$("tagA").textContent, "Host captain");
  assert.equal(b.$("btnUndo").hidden, true);
  assert.equal(b.$("btnRestart").hidden, true);
  assert.equal(b.$("btnPause").hidden, true);
  assert.equal(host.$("btnUndo").hidden, false);
  // Beto and the spectator cannot act on Ana's turn
  b.click(tile(b)); b.dbl(tile(b)); s.click(tile(s));
  await settleAll(host, b, s);
  assert.equal(host.ls("cd2k.draft").actions.length, 0);
  assert.equal(b.$("btnConfirm").disabled, true);
  // Ana selects: everybody sees it; then confirms
  const pick = tile(host, 2).dataset.id;
  host.click(tile(host, 2));
  await settleAll(host, b, s);
  assert.ok(b.q(`#grid .tile[data-id="${pick}"]`).classList.contains("sel"));
  assert.equal(host.$("btnConfirm").disabled, false);
  host.click("#btnConfirm");
  await settleAll(host, b, s);
  for (const g of [host, b, s]) assert.ok(g.q(`#grid .tile[data-id="${pick}"]`).classList.contains("used"));
  assert.equal(b.$("turnText").textContent, "Beto — bans (2/6)");
  // now Ana cannot act and Beto can (select, confirm)
  host.click(tile(host)); host.dbl(tile(host));
  await settleAll(host, b, s);
  assert.equal(host.ls("cd2k.draft").actions.length, 1);
  const mine = tile(b, 1).dataset.id;
  b.click(tile(b, 1));
  await settleAll(host, b, s);
  assert.equal(b.$("btnConfirm").disabled, false);
  assert.ok(host.q(`#grid .tile[data-id="${mine}"]`).classList.contains("sel"));
  b.click("#btnConfirm");
  await settleAll(host, b, s);
  assert.equal(host.ls("cd2k.draft").actions[1].teamId, mine);
});

test("the host as guest captain acts on the second captain's turns", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus, "B");
  const a = await join(t, bus, host, "A");
  await startOnline(host, a);
  assert.equal(host.$("tagB").textContent, "Guest captain · you");
  host.pickFirst();                                                  // A's turn: ignored
  assert.equal(host.ls("cd2k.draft").actions.length, 0);
  a.pickFirst();
  await settleAll(host, a);
  host.pickFirst();
  assert.equal(host.ls("cd2k.draft").actions.length, 2);
});

test("a whole series online: guests see the summary read-only and the host controls the matchups", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  host.click('[data-preset="bo3"]');
  const b = await join(t, bus, host, "B"), s = await join(t, bus, host, "S");
  await startOnline(host, b, s);
  await play(host, b, 12);
  await settleAll(host, b, s);
  assert.ok(b.visible("summary") && s.visible("summary"));
  assert.ok(["btnRandomize", "btnClearGames", "btnNew", "btnBackSetup", "btnToTour"].every(id => b.$(id).hidden));
  assert.ok(b.qa("#seriesTable select").every(x => x.disabled));
  assert.equal(host.$("btnRoomStart").hidden, false);                // a new draft can start from the dialog
  host.click("#btnRandomize");
  await settleAll(host, b, s);
  assert.ok(b.qa('#seriesTable select[data-k="a"]').every(x => x.value));
  host.set('#seriesTable select[data-g="0"][data-k="w"]', "A", "change");
  await settleAll(host, b, s);
  assert.match(b.$("seriesScore").textContent, /1 – 0/);
});

test("pause, undo and restart on the host reach the guests", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  const b = await join(t, bus, host, "B");
  await startOnline(host, b);
  host.pickFirst();
  await settleAll(host, b);
  host.click("#btnPause");
  await settleAll(host, b);
  assert.equal(b.$("clock").textContent, "Paused");
  host.click("#btnPause");
  host.click("#btnUndo");
  await settleAll(host, b);
  assert.equal(b.qa("#grid .tile.used").length, 0);
  host.click("#btnRestart"); host.click("#confirmYes");
  await settleAll(host, b);
  assert.ok(b.visible("lobby"));
  assert.equal(b.$("lobbyMsg").textContent, "Connected. Waiting for the host to start the draft…");
  assert.equal(host.$("btnRoomStart").hidden, false);
});

test("the clock runs on guests between updates and follows the host every second", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  const b = await join(t, bus, host, "B");
  host.set("#reserveSec", "10");
  await startOnline(host, b);
  assert.equal(b.$("clock").textContent, "0:30");
  b.advance(4);
  assert.equal(b.$("clock").textContent, "0:26");
  host.advance(1.2);
  await settleAll(host, b);
  assert.equal(b.$("clock").textContent, "0:29");
  b.advance(31);
  assert.equal(b.$("clock").className, "clock reserve");
  b.advance(20);
  assert.equal(b.$("resA").textContent, "0:00");
  b.advance(1);                                                      // guests never force picks: the host does
  assert.equal(host.ls("cd2k.draft").actions.length, 0);
});

test("guests do not tick without a draft or while paused", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  const b = await join(t, bus, host, "B");
  b.advance(5);
  await startOnline(host, b);
  host.click("#btnPause");
  await settleAll(host, b);
  b.advance(5);
  assert.equal(b.$("clock").textContent, "Paused");
});

test("a guest that joins mid-draft receives the current state straight away", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  const b = await join(t, bus, host, "B");
  await startOnline(host, b);
  host.pickFirst();
  const late = await join(t, bus, host, "S");
  assert.ok(late.visible("draft"));
  assert.equal(late.qa("#grid .tile.used").length, 1);
});

test("host selection and clock updates do not rebuild the guest grid", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  const b = await join(t, bus, host, "B");
  await startOnline(host, b);
  const el = tile(b);
  host.click(tile(host, 3));
  host.advance(1.2);
  await settleAll(host, b);
  assert.equal(tile(b), el);
  assert.ok(b.q("#grid .tile.sel"));
});

test("ratings edited by the host are used by the guests", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  host.click("#btnRatings"); host.set("#rTeam", "BOS", "change"); host.set("#rOvr", "55"); host.click("#btnCloseRatings");
  const b = await join(t, bus, host, "B");
  await startOnline(host, b);
  assert.equal(b.q('#grid .tile[data-id="BOS"] .ov').firstChild.textContent, "55");
});

test("host protocol: invalid, out-of-turn and repeated messages are ignored", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  const room = new URL(host.q("#roomLinks input").value).searchParams.get("room");
  const raw = async role => {
    const p = new bus.Peer(); const c = p.connect(room); c.got = [];
    c.on("data", m => c.got.push(m));
    c.on("open", () => c.send({ t: "hello", as: role }));
    await host.settle(10); return c;
  };
  const sneaky = new bus.Peer(); const early = sneaky.connect(room);
  await host.settle(10);
  early.send({ t: "commit", id: "BOS" });                           // before hello
  const taken = await raw("A");
  assert.deepEqual(taken.got, [{ t: "deny" }]);
  const b = await raw("B");
  host.click("#btnRoomStart");
  await host.settle(10);
  for (const m of [null, "text", 5, { t: "commit" }, { t: "commit", id: 5 }, { t: "sel", id: "NOPE" }, { t: "other", id: "BOS" }, { t: "hello", as: "A" }, { t: "commit", id: "BOS" }, { t: "sel", id: "BOS" }]) b.send(m);
  await host.settle(10);
  assert.equal(host.ls("cd2k.draft").actions.length, 0);             // it is the host captain's turn
  host.pickFirst();                                                  // now B's turn
  const used = host.ls("cd2k.draft").actions[0].teamId;
  b.send({ t: "sel", id: "NOPE" }); b.send({ t: "commit", id: used });
  await host.settle(10);
  assert.equal(host.ls("cd2k.draft").actions.length, 1);
  const mine = tile(host, 1).dataset.id;
  b.send({ t: "sel", id: mine });
  await host.settle(10);
  assert.ok(host.q(`#grid .tile[data-id="${mine}"]`).classList.contains("sel"));
  b.send({ t: "commit", id: mine });
  await host.settle(10);
  assert.equal(host.ls("cd2k.draft").actions[1].teamId, mine);
});

test("when a guest leaves the host sees the slot free again", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  await join(t, bus, host, "B");
  assert.equal(host.$("btnRoomStart").disabled, false);
  bus.dropAll();
  await host.settle();
  assert.equal(status(host, "B"), "waiting");
  assert.equal(host.$("btnRoomStart").disabled, true);
});

test("guests are told when the connection to the host is lost", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  const lobby = await join(t, bus, host, "B");
  bus.dropAll();
  await lobby.settle();
  assert.equal(lobby.$("lobbyMsg").textContent, "The connection to the host was lost.");
  assert.equal(lobby.$("roleBadge").textContent, "Disconnected");
  lobby.click('#langSeg [data-lang="es"]');
  assert.equal(lobby.$("lobbyMsg").textContent, "Se perdió la conexión con el anfitrión.");
  const bus2 = createBus();
  const h2 = await openRoom(t, bus2);
  const g2 = await join(t, bus2, h2, "B");
  await startOnline(h2, g2);
  bus2.dropAll();
  await g2.settle();
  assert.equal(g2.$("roleBadge").textContent, "Disconnected");
  assert.ok(g2.visible("draft"));
});

test("copy buttons use the clipboard and fall back to selecting the link", async t => {
  const bus = createBus(); const written = [];
  const host = await openRoom(t, bus, "A", { clipboard: { writeText: async v => { written.push(v); } } });
  host.click("#roomLinks"); host.click("#roomLinks input");
  host.click("#roomLinks [data-copy]");
  await host.settle();
  assert.equal(written.length, 1);
  assert.match(written[0], /&as=B$/);
  assert.equal(host.$("roomMsg").textContent, "Copied.");
  const h2 = await openRoom(t, createBus(), "A", { clipboard: { writeText: async () => { throw new Error("no"); } } });
  h2.click("#roomLinks [data-copy]");
  await h2.settle();
  assert.equal(h2.$("roomMsg").textContent, "Selected: press Ctrl+C to copy.");
});

test("everything in the room dialog and the badge is translated", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus, null);
  host.click('#langSeg [data-lang="es"]');
  assert.equal(host.$("roleBadge").textContent, "Sala abierta");
  assert.equal(host.q("#roomModal h2").textContent, "Elegí tu rol");
  assert.deepEqual(host.qa("#roleCards button").map(b => b.lastChild.textContent), ["Capitán anfitrión", "Capitán invitado", "Espectador"]);
  host.click('#roleCards [data-me="A"]');
  assert.equal(host.$("roleBadge").textContent, "Vos: Capitán anfitrión");
  assert.equal(host.$("btnRoomStart").textContent, "Empezar draft");
  const b = await join(t, bus, host, "B");
  b.click('#langSeg [data-lang="es"]');
  assert.equal(b.$("lobbyMsg").textContent, "Conectado. Esperando que el anfitrión empiece el draft…");
  assert.equal(b.$("roleBadge").textContent, "Vos: Capitán invitado");
  await startOnline(host, b);
  assert.equal(host.$("tagA").textContent, "Capitán anfitrión · vos");
});

test("starting a room while a draft is running keeps that draft; Start appears again when it ends", async t => {
  const bus = createBus();
  const host = await boot(t, { peer: bus });
  host.click("#btnStart");
  host.click("#btnCreateRoom"); await host.settle(12);
  host.click('#roleCards [data-me="A"]');
  assert.equal(host.$("btnRoomStart").hidden, true);
  assert.equal(host.$("roomNeed").textContent, "");
  assert.equal(host.$("tagA").textContent, "Host captain · you");
  for (let i = 0; i < 6; i++) host.advance(31);
  assert.ok(host.visible("summary"));
  assert.equal(host.$("btnRoomStart").hidden, false);
});

test("errors: the room cannot be opened, the peer library is missing", async t => {
  const failing = createBus(); failing.fail = "unavailable-id";
  const h1 = await boot(t, { peer: failing });
  h1.click("#btnCreateRoom"); await h1.settle(12);
  assert.equal(h1.$("roomMsg").textContent, "Connection error (unavailable-id).");
  assert.equal(h1.$("roomModal").hidden, false);
  assert.equal(h1.$("roleBadge").hidden, true);
  assert.equal(h1.qa("#roleCards button:not(:disabled)").length, 0);
  const typeless = createBus(); typeless.fail = "notype";
  const h2 = await boot(t, { peer: typeless });
  h2.click("#btnCreateRoom"); await h2.settle(12);
  assert.equal(h2.$("roomMsg").textContent, "Connection error (error).");
  const incompat = createBus(); incompat.fail = "browser-incompatible";
  const h3 = await boot(t, { peer: incompat });
  h3.click("#btnCreateRoom"); await h3.settle(12);
  assert.match(h3.$("roomMsg").textContent, /blocks online rooms \(WebRTC\)/);

  const none = await boot(t, { vendor: "empty" });
  none.click("#btnCreateRoom"); await none.settle(12);
  assert.equal(none.$("roomMsg").textContent, "Could not load the online module.");
  const gone = await boot(t, { vendor: "missing", allowErrors: true });
  gone.click("#btnCreateRoom"); await gone.settle(12);
  assert.equal(gone.$("roomMsg").textContent, "Could not load the online module.");
  gone.win.Peer = createBus().Peer;                                  // the library becomes available: retry works
  gone.click("#btnCreateRoom"); await gone.settle(12);
  assert.equal(gone.$("roomMsg").textContent, "");
  assert.equal(gone.qa("#roleCards button:not(:disabled)").length, 3);
});

test("errors for guests: the room does not exist, no library, no WebRTC", async t => {
  const solo = await boot(t, { peer: createBus(), search: "?room=cd2k-nothere&as=B" });
  submit(solo);
  await solo.settle(15);
  assert.equal(solo.$("lobbyMsg").textContent, "Connection error (peer-unavailable).");
  const noLib = await boot(t, { vendor: "empty", search: "?room=x&as=B" });
  submit(noLib);
  await noLib.settle(12);
  assert.equal(noLib.$("lobbyMsg").textContent, "Could not load the online module.");
  const incompat = createBus(); incompat.fail = "browser-incompatible";
  const guest = await boot(t, { peer: incompat, search: "?room=x&as=A" });
  submit(guest);
  await guest.settle(12);
  assert.match(guest.$("lobbyMsg").textContent, /blocks online rooms \(WebRTC\)/);
});

test("a preloaded Peer library is used without loading the script", async t => {
  const bus = createBus();
  const host = await boot(t, { peer: bus, preloadPeer: true, vendor: "missing" });
  host.click("#btnCreateRoom"); await host.settle(12);
  assert.equal(host.qa("#roleCards button:not(:disabled)").length, 3);
});

test("guests ignore malformed messages and reset on an empty or invalid state", async t => {
  const bus = createBus();
  const raw = new bus.Peer("rawhost");
  let conn = null;
  raw.on("connection", c => { conn = c; });
  const g = await boot(t, { peer: bus, search: "?room=rawhost&as=A" });
  submit(g);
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
  const base = { id: 1, nameA: "", nameB: "", steps, reserve: { A: 0, B: 0 }, timerOn: true, turnSec: 30, pool: null };
  conn.send({ t: "state", D: { ...base, actions: [], games: null }, sel: "BOS", paused: false, turnLeft: 12.4, ov: {} });
  await g.settle(10);
  assert.ok(g.visible("draft"));
  assert.equal(g.$("clock").textContent, "0:13");
  assert.equal(g.qa("#grid .tile").length, 127);                      // no pool means every team
  const done = [{ teamId: "BOS", cap: "A", act: "ban" }, { teamId: "LAL", cap: "B", act: "pick" }];
  conn.send({ t: "state", D: { ...base, actions: done, games: [{ a: "", b: "", w: "" }] }, sel: null, paused: false, turnLeft: 0 });
  await g.settle(10);
  assert.ok(g.visible("summary"));
  conn.send({ t: "state", D: { ...base, actions: done, games: [{ a: "", b: "", w: "A" }] }, sel: null, paused: false, turnLeft: 0 });
  await g.settle(10);
  assert.match(g.$("seriesScore").textContent, /1 – 0/);
  conn.send({ t: "deny" });
  await g.settle(10);
  assert.ok(g.visible("lobby"));
});

test("guests never save the host's draft", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  const b = await join(t, bus, host, "B");
  assert.equal(b.$("btnTour").hidden, true);
  await startOnline(host, b);
  assert.equal(b.ls("cd2k.draft"), null);
});

test("the captains' names form disappears while hosting and comes back when the room closes", async t => {
  const bus = createBus();
  const host = await boot(t, { peer: bus });
  assert.equal(host.$("capsRow").hidden, false);
  assert.equal(host.$("first").options[0].textContent, "Captain A");
  host.click("#btnCreateRoom"); await host.settle(12);
  assert.equal(host.$("capsRow").hidden, true);                     // the room is open: nicknames replace the names form
  assert.deepEqual([...host.$("first").options].map(o => o.textContent).slice(0, 2), ["Host captain", "Guest captain"]);
  host.click("#btnCloseRoom");
  assert.equal(host.$("capsRow").hidden, false);
  assert.equal(host.$("first").options[0].textContent, "Captain A");
});

test("the host nickname is asked in the dialog for captains only and is remembered", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus, null, { storage: { "cd2k.nick": "\"Saved\"" } });
  assert.equal(host.$("nickRow").hidden, true);
  host.click('#roleCards [data-me="A"]');
  assert.equal(host.$("nickRow").hidden, false);
  assert.equal(host.$("nickHost").value, "Saved");
  assert.equal(host.$("nickHost").placeholder, "Nickname");
  const spectator = await openRoom(t, createBus(), "S");
  assert.equal(spectator.$("nickRow").hidden, true);
  const none = await openRoom(t, createBus(), "B");
  assert.equal(none.$("nickHost").value, "");
});

test("online drafts use the nicknames and leave the offline names untouched", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus, "A", { storage: { "cd2k.cfg": { nameA: "Offline A", nameB: "Offline B" } } });
  host.set("#nickHost", "  Ana  ");
  const b = await join(t, bus, host, "B", { nick: "Beto" });
  await startOnline(host, b);
  const d = host.ls("cd2k.draft");
  assert.deepEqual([d.nameA, d.nameB], ["Ana", "Beto"]);
  assert.equal(host.$("tbNameA").textContent, "Ana");
  assert.equal(b.$("tbNameB").textContent, "Beto");
  assert.equal(host.$("nameA").value, "Offline A");
  assert.equal(host.ls("cd2k.cfg").nameB, "Offline B");
  assert.equal(host.ls("cd2k.nick"), "Ana");
  assert.equal(b.ls("cd2k.nick"), "Beto");
});

test("an organizer uses the nicknames of both captains; empty nicknames fall back to the default names", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus, "S");
  const a = await join(t, bus, host, "A", { nick: "x".repeat(30) });
  const b = await join(t, bus, host, "B");
  await startOnline(host, a, b);
  const d = host.ls("cd2k.draft");
  assert.equal(d.nameA, "x".repeat(20));
  assert.equal(d.nameB, "");
  assert.equal(host.$("tbNameB").textContent, "Captain B");
  assert.equal(host.ls("cd2k.nick"), null);                         // an organizer has no nickname of their own
});

test("the guest form is shown for captains before connecting, remembers the nickname and is translated", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  const g = await boot(t, { peer: bus, search: linkOf(host, "B"), storage: { "cd2k.nick": "\"Beto\"" } });
  await g.settle(10);
  assert.equal(g.$("joinForm").hidden, false);
  assert.equal(g.$("nickGuest").value, "Beto");
  assert.equal(g.$("lobbyMsg").textContent, "Choose your nickname to join the draft.");
  assert.equal(status(host, "B"), "waiting");                        // not connected yet
  g.click('#langSeg [data-lang="es"]');
  assert.equal(g.$("lobbyMsg").textContent, "Elegí tu apodo para entrar al draft.");
  assert.equal(g.q("#joinForm button").textContent, "Entrar");
  g.fire("#joinForm", "submit");
  await settleAll(g, host);
  assert.equal(g.$("joinForm").hidden, true);
  assert.equal(status(host, "B"), "1 connected");
  const spec = await boot(t, { peer: bus, search: linkOf(host, "S") });
  await spec.settle(10);
  assert.equal(spec.$("joinForm").hidden, true);                    // spectators need no nickname
});

test("a guest that says hello with something other than a text nickname gets an empty one", async t => {
  const bus = createBus();
  const host = await openRoom(t, bus);
  const room = new URL(host.q("#roomLinks input").value).searchParams.get("room");
  const p = new bus.Peer(); const c = p.connect(room);
  c.on("open", () => c.send({ t: "hello", as: "B", nick: 5 }));
  await host.settle(10);
  host.click("#btnRoomStart");
  assert.equal(host.ls("cd2k.draft").nameB, "");
});

test("a saved draft the host has not resumed is not shown to guests; Start stays available", async t => {
  const bus = createBus();
  const first = await boot(t, { peer: bus });
  first.click("#btnStart"); first.pickFirst();
  const saved = first.win.localStorage.getItem("cd2k.draft");
  const host = await boot(t, { peer: bus, storage: { "cd2k.draft": saved } });
  assert.equal(host.$("btnResume").hidden, false);
  host.click("#btnCreateRoom"); await host.settle(12);
  host.click('#roleCards [data-me="A"]');
  const b = await join(t, bus, host, "B");
  assert.ok(b.visible("lobby"));                                     // the old draft is not on air
  assert.equal(host.$("btnRoomStart").hidden, false);
  assert.equal(host.$("btnRoomStart").disabled, false);
  // a guest cannot act on the stale draft
  const room = new URL(host.q("#roomLinks input").value).searchParams.get("room");
  const raw = new bus.Peer(); const c = raw.connect(room);
  c.on("open", () => { c.send({ t: "hello", as: "S" }); c.send({ t: "commit", id: "BOS" }); });
  await host.settle(10);
  assert.equal(host.ls("cd2k.draft").actions.length, 1);
  // resuming puts it on air...
  host.click("#btnResume");
  await settleAll(host, b);
  assert.ok(b.visible("draft"));
  assert.equal(b.qa("#grid .tile.used").length, 1);
  assert.equal(host.$("btnRoomStart").hidden, true);
  // ...and going back to setup takes it off air again
  for (let i = 0; i < 5; i++) host.advance(31);
  assert.ok(host.visible("summary"));
  host.click("#btnBackSetup");
  await settleAll(host, b);
  assert.ok(b.visible("lobby"));
  assert.equal(host.$("btnRoomStart").hidden, false);
  host.click("#btnRoomStart");
  await settleAll(host, b);
  assert.ok(b.visible("draft"));
  assert.equal(b.qa("#grid .tile.used").length, 0);
});
