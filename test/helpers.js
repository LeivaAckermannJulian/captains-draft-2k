// Test harness: loads index.html in jsdom with the real scripts (instrumented for coverage).
const fs = require("fs"), path = require("path");
const assert = require("node:assert/strict");
const { JSDOM, VirtualConsole, requestInterceptor } = require("jsdom");
const { createInstrumenter } = require("istanbul-lib-instrument");
const libCoverage = require("istanbul-lib-coverage");
const { IDBFactory } = require("fake-indexeddb");

const ROOT = path.join(__dirname, "..");
const COVERED = new Set(["app.js", "i18n.js", "teams.js", "teams-extra.js"]);
const instrumenter = createInstrumenter({ coverageVariable: "__coverage__", esModules: false, compact: false, produceSourceMap: false });
const covMap = libCoverage.createCoverageMap({});

process.on("exit", () => {
  const dir = path.join(ROOT, ".coverage");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `cov-${process.pid}.json`), JSON.stringify(covMap));
});

// Serves the project files from disk (instrumenting the app scripts); everything else is an empty response.
let vendorMode = "fake";           // how vendor/peerjs.min.js behaves: fake (exposes the test Peer), empty (loads but no Peer), missing (404)
const interceptor = requestInterceptor(request => {
  const u = new URL(request.url);
  if (u.origin !== "http://localhost") return new Response("", { status: 204 });
  const name = decodeURIComponent(u.pathname).replace(/^\//, "");
  if (name === "vendor/peerjs.min.js") {
    if (vendorMode === "missing") return new Response("", { status: 404 });
    return new Response(vendorMode === "fake" ? "window.Peer = window.__FakePeer;" : "", { headers: { "Content-Type": "application/javascript" } });
  }
  const file = path.join(ROOT, name);
  if (name === "styles.css") return new Response("", { headers: { "Content-Type": "text/css" } });
  let src = fs.readFileSync(file, "utf8");
  if (COVERED.has(name)) src = instrumenter.instrumentSync(src, file);
  return new Response(src, { headers: { "Content-Type": "application/javascript" } });
});

const tickNow = () => new Promise(r => setImmediate(r));
const sleep = ms => new Promise(r => setTimeout(r, ms));

/**
 * Boots the app. Options:
 *   storage      { key: value } preloaded into localStorage (values are JSON-encoded unless strings)
 *   brokenStorage  localStorage throws on every access
 *   idb          an IDBFactory to share between boots, or false for "no IndexedDB"
 *   fetch        fake window.fetch (default: none)
 *   logoFiles    names that "exist" in the logos/ folder for the fake Image loader
 *   clipboard    fake navigator.clipboard
 *   audio        false to leave AudioContext undefined
 *   random       array of values returned (cyclically) by Math.random
 */
// In-memory stand-in for PeerJS: peers find each other by id and messages are JSON-cloned like on a real network.
function createBus() {
  const peers = new Map(), conns = [];
  const later = fn => setImmediate(fn);
  class Emitter { constructor() { this.h = {}; } on(e, f) { (this.h[e] = this.h[e] || []).push(f); return this; } emit(e, ...a) { (this.h[e] || []).forEach(f => f(...a)); } }
  class Conn extends Emitter {
    constructor(owner) { super(); this.owner = owner; this.other = null; this.sent = []; }
    send(m) { const c = JSON.parse(JSON.stringify(m)); this.sent.push(c); later(() => this.other && this.other.emit("data", c)); }
  }
  class Peer extends Emitter {
    constructor(id) {
      super();
      this.id = id || "guest" + (peers.size + 1);
      peers.set(this.id, this);
      later(() => bus.fail ? this.emit("error", bus.fail === "notype" ? {} : { type: bus.fail }) : this.emit("open", this.id));
    }
    connect(id) {
      const c = new Conn(this);
      later(() => {
        const host = peers.get(id);
        if (!host) { this.emit("error", { type: "peer-unavailable" }); return; }
        const hc = new Conn(host); c.other = hc; hc.other = c; conns.push(c, hc);
        host.emit("connection", hc); c.emit("open"); hc.emit("open");
      });
      return c;
    }
    destroy() { peers.delete(this.id); this.destroyed = true; }
  }
  const bus = { Peer, peers, conns, fail: null, dropAll() { conns.forEach(c => c.emit("close")); } };
  return bus;
}

async function boot(t, opts = {}) {
  vendorMode = opts.vendor || "fake";
  const clock = { t: 1000 };
  const timers = [];
  const beeps = [];
  const errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", e => { if (!/Could not load link/.test(e.message)) errors.push(e); });
  const app = { clock, timers, beeps, errors };
  const dom = new JSDOM(fs.readFileSync(path.join(ROOT, "index.html"), "utf8"), {
    url: "http://localhost/" + (opts.search || ""),
    runScripts: "dangerously",
    resources: { interceptors: [interceptor] },
    pretendToBeVisual: true,
    virtualConsole,
    beforeParse(win) {
      app.win = win;
      win.scrollTo = () => {};
      Object.defineProperty(win.performance, "now", { value: () => clock.t, configurable: true });
      win.setInterval = fn => { app.tickFn = fn; return 1; };
      win.setTimeout = (fn, ms) => { timers.push({ fn, ms }); return timers.length; };
      if (opts.brokenStorage) {
        Object.defineProperty(win, "localStorage", { get() { throw new Error("storage disabled"); }, configurable: true });
      } else {
        for (const [k, v] of Object.entries(opts.storage || {})) win.localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
      }
      if (opts.random) { let i = 0; win.Math.random = () => opts.random[i++ % opts.random.length]; }
      if (opts.audio !== false) {
        win.AudioContext = class {
          constructor() { this.currentTime = 0; this.destination = {}; }
          createOscillator() { const o = { type: "", frequency: { value: 0 }, connect: x => x, start() { beeps.push(o.frequency.value); }, stop() {} }; return o; }
          createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: x => x }; }
        };
      }
      if (opts.idb !== false) win.indexedDB = opts.idb || new IDBFactory();
      if (opts.fetch) win.fetch = opts.fetch;
      if (opts.peer) { win.__FakePeer = opts.peer.Peer; if (opts.preloadPeer) win.Peer = opts.peer.Peer; }
      if (opts.clipboard) Object.defineProperty(win.navigator, "clipboard", { value: opts.clipboard, configurable: true });
      const present = new Set(opts.logoFiles || []);
      win.Image = class {
        set src(v) {
          const name = String(v).replace(/^logos\//, "");
          win.setTimeout(() => (present.has(name) ? this.onload : this.onerror)?.(), 0);
        }
      };
    }
  });
  await new Promise(r => dom.window.addEventListener("load", r));
  const win = dom.window, doc = win.document;

  Object.assign(app, {
    dom, doc,
    $: id => doc.getElementById(id),
    q: s => doc.querySelector(s),
    qa: s => [...doc.querySelectorAll(s)],
    click(el) { (typeof el === "string" ? app.q(el) : el).click(); },
    fire(el, type, init = {}) {
      el = typeof el === "string" ? app.q(el) : el;
      const Ctor = type === "keydown" ? win.KeyboardEvent : /^(dblclick|mouseover|mouseleave)$/.test(type) ? win.MouseEvent : win.Event;
      const ev = new Ctor(type, { bubbles: type !== "mouseleave", cancelable: true, ...init });
      el.dispatchEvent(ev);
      return ev;
    },
    set(el, value, type = "input") { el = typeof el === "string" ? app.q(el) : el; el.value = value; app.fire(el, type); },
    runTimers() { const q = timers.splice(0); q.forEach(x => x.fn()); return q.length; },
    async settle(n = 8) { for (let i = 0; i < n; i++) { await tickNow(); app.runTimers(); } await sleep(5); for (let i = 0; i < 4; i++) { await tickNow(); app.runTimers(); } },
    advance(sec) { clock.t += sec * 1000; app.tickFn(); },
    dbl(el) { app.fire(el, "dblclick"); },
    pickFirst() { app.dbl(app.q("#grid .tile:not(.used)")); },
    finishDraft() { for (let i = 0; i < 60 && app.visible("draft"); i++) app.pickFirst(); },
    visible: id => !doc.getElementById(id).hidden,
    ls: k => { const v = win.localStorage.getItem(k); return v === null ? null : JSON.parse(v); },
    close() { if (win.__coverage__) covMap.merge(win.__coverage__); win.close(); }
  });
  t.after(() => { app.close(); if (!opts.allowErrors) assert.deepEqual(errors.map(e => e.message), []); });
  await app.settle();
  return app;
}

module.exports = { boot, sleep, ROOT, createBus };
