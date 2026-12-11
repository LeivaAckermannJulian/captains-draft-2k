{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store = {
  get(k, d){ try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k){ try { localStorage.removeItem(k); } catch {} }
};
const K = { cfg: "cd2k.cfg", ratings: "cd2k.ratings", draft: "cd2k.draft", sound: "cd2k.sound" };

/* ---------- Teams ---------- */
const clone = o => JSON.parse(JSON.stringify(o));
const allIds = () => window.DEFAULT_TEAMS.map(t => t.id);
let overrides = store.get(K.ratings, {});
let teams = [];
const CATS = ["current", "classic", "allTime"];
function buildTeams(){
  const base = [...window.DEFAULT_TEAMS.map(t => ({ ...t, cat: "current" })), ...window.EXTRA_TEAMS];
  teams = base.map((t, i) => {
    const o = overrides[t.id] || {};
    return { ...clone(t), shape: i % 6, ovr: o.ovr ?? t.ovr, starters: o.starters ? clone(o.starters) : clone(t.starters) };
  });
}
buildTeams();
const team = id => teams.find(t => t.id === id);
const avgStart = t => Math.round(t.starters.reduce((s, p) => s + Number(p[2] || 0), 0) / 5);
const byName = (a, b) => a.name.localeCompare(b.name);
const confName = c => t(c === "E" ? "confE" : "confW");

// Generated crest (no third-party logos): shield + per-team motif in the team colours.
const SHIELD = "M8 8H92V62C92 92 70 108 50 116C30 108 8 92 8 62Z";
const MOTIFS = [
  "M8 8H92V36H8Z",
  "M50 8H92V62C92 92 70 108 50 116Z",
  "M8 40L50 66L92 40V60L50 86L8 60Z",
  "M8 62C8 92 30 108 50 116C70 108 92 92 92 62Z",
  null,
  "M38 8H62V112L50 116L38 112Z"
];
const lbl = (y, size, sw, txt) => `<text x="50" y="${y}" text-anchor="middle" font-family="Oswald,Impact,sans-serif" font-weight="700" font-size="${size}" fill="#fff" stroke="#000" stroke-opacity=".75" stroke-width="${sw}" paint-order="stroke" stroke-linejoin="round">${esc(txt)}</text>`;
// Optional user-supplied logos: folder logos/ and images stored in this browser (IndexedDB).
const logoMap = {}, folderMap = {}, dbMap = {};
const logoUrl = tm => logoMap[tm.id.toUpperCase()] || logoMap[(tm.abbr || tm.id).toUpperCase()];
const crest = (tm, big) => {
  const u = logoUrl(tm);
  if (u) return `<span class="crest logo${big ? " big" : ""}" role="img" aria-label="${esc(tm.name)}"><img src="${esc(u)}" alt="" draggable="false">${tm.yr ? `<b>${esc(tm.yr)}</b>` : ""}</span>`;
  const m = MOTIFS[tm.shape];
  const motif = m ? `<path d="${m}" fill="${tm.c2}"/>`
    : `<path d="M16 16H84V61C84 87 66 101 50 108C34 101 16 87 16 61Z" fill="none" stroke="${tm.c2}" stroke-width="6"/>`;
  return `<svg class="crest${big ? " big" : ""}" viewBox="0 0 100 120" role="img" aria-label="${esc(tm.name)}"><path d="${SHIELD}" fill="${tm.c1}"/>${motif}<path d="M8 8H92V30C70 38 30 38 8 30Z" fill="#fff" fill-opacity=".14"/><path d="${SHIELD}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="4"/>${lbl(tm.yr ? 64 : 73, tm.yr ? 32 : 34, 6, tm.abbr || tm.id)}${tm.yr ? lbl(97, 22, 5, tm.yr) : ""}</svg>`;
};

/* ---------- Config ---------- */
const PRESETS = {
  quick: ["F-ban","S-ban","F-ban","S-ban","F-pick","S-pick"],
  bo3: ["F-ban","S-ban","F-ban","S-ban","F-pick","S-pick","S-pick","F-pick","S-ban","F-ban","S-pick","F-pick"],
  bo5: ["F-ban","S-ban","F-ban","S-ban","F-ban","S-ban","F-pick","S-pick","S-pick","F-pick","S-ban","F-ban","S-ban","F-ban","S-pick","F-pick","F-pick","S-pick","F-ban","S-ban","F-pick","S-pick"]
};
const defCfg = { nameA: "", nameB: "", first: "A", timerOn: true, turnSec: 30, reserveSec: 0, seq: PRESETS.quick.slice(), preset: "quick", poolMax: 30, pool: allIds(), cats: ["current"] };
let cfg = { ...defCfg, ...store.get(K.cfg, {}) };
// migrate settings saved by the first (Spanish-only) version
const OLD_PRESETS = { "1v1 rápido": "quick", "Serie Bo3": "bo3", "Serie Bo5": "bo5" };
if (OLD_PRESETS[cfg.preset]) cfg.preset = OLD_PRESETS[cfg.preset];
if (cfg.nameA === "Capitán A") cfg.nameA = "";
if (cfg.nameB === "Capitán B") cfg.nameB = "";
cfg.cats = (Array.isArray(cfg.cats) ? cfg.cats : ["current"]).filter(c => CATS.includes(c));
if (!cfg.cats.length) cfg.cats = ["current"];
cfg.poolMax = Math.max(1, Math.min(teams.length, parseInt(cfg.poolMax) || 30));
cfg.pool = (Array.isArray(cfg.pool) ? cfg.pool : allIds()).filter((id, i, a) => team(id) && cfg.cats.includes(team(id).cat) && a.indexOf(id) === i).slice(0, cfg.poolMax);

const capName = c => (c === "A" ? cfg.nameA : cfg.nameB) || t(c === "A" ? "capA" : "capB");

function readCfg(){
  cfg.nameA = $("nameA").value.trim();
  cfg.nameB = $("nameB").value.trim();
  cfg.first = $("first").value;
  cfg.timerOn = $("timerOn").checked;
  cfg.turnSec = Math.max(5, Math.min(600, parseInt($("turnSec").value) || 30));
  cfg.reserveSec = Math.max(0, Math.min(900, parseInt($("reserveSec").value) || 0));
  store.set(K.cfg, cfg);
}
function fillCfg(){
  $("nameA").value = cfg.nameA; $("nameB").value = cfg.nameB;
  $("first").value = cfg.first; $("timerOn").checked = cfg.timerOn;
  $("turnSec").value = cfg.turnSec; $("reserveSec").value = cfg.reserveSec;
  syncFirstLabels(); renderPresets(); renderSeq();
}
function syncFirstLabels(){
  const o = $("first").options;
  o[0].textContent = $("nameA").value.trim() || t("capA");
  o[1].textContent = $("nameB").value.trim() || t("capB");
}
function renderPresets(){
  $("presets").innerHTML = ["quick", "bo3", "bo5", "custom"].map(k =>
    `<button class="ghost small${cfg.preset === k ? " on" : ""}" data-preset="${k}">${esc(t("p_" + k))}</button>`).join("");
}
const seqCount = k => cfg.seq.filter(s => s === k).length;
function renderSeq(){
  let prevAct = null;
  $("seqView").innerHTML = cfg.seq.map((s, i) => {
    const [who, act] = s.split("-");
    const sep = prevAct && prevAct !== act ? " sep" : ""; prevAct = act;
    return `<button class="step ${who} ${act}${sep}" data-del="${i}" title="${esc(t("seqDel"))}"><span class="n">${i + 1}</span>${t(who === "F" ? "stF" : "stS")} ${act === "ban" ? "BAN" : "PICK"}</button>`;
  }).join("") || `<span class="hint">${esc(t("seqEmpty"))}</span>`;
  $("seqInfo").textContent = t("seqInfo", { pf: seqCount("F-pick"), ps: seqCount("S-pick"), bf: seqCount("F-ban"), bs: seqCount("S-ban"), total: cfg.seq.length });
  renderPool();
}
function generateSeq(bans, picks){
  // Alternating bans starting with the 1st captain; picks in snake order (F S S F F S ...).
  const seq = [];
  for (let i = 0; i < bans * 2; i++) seq.push((i % 2 ? "S" : "F") + "-ban");
  for (let i = 0; i < picks * 2; i++) {
    const r = Math.floor(i / 2), first = r % 2 === 0;
    seq.push(((i % 2 === 0) === first ? "F" : "S") + "-pick");
  }
  return seq;
}

/* ---------- Team pool (setup) ---------- */
function savePool(){ store.set(K.cfg, cfg); renderPool(); }
const universe = () => teams.filter(tm => cfg.cats.includes(tm.cat));
const catOrder = { current: 0, classic: 1, allTime: 2 };
const catSort = (a, b) => catOrder[a.cat] - catOrder[b.cat] || byName(a, b);
function renderCats(){
  $("catSeg").innerHTML = CATS.map(c => `<button type="button" class="${cfg.cats.includes(c) ? "on" : ""}" data-cat="${c}" aria-pressed="${cfg.cats.includes(c)}">${esc(t("cat_" + c))}<i>${teams.filter(x => x.cat === c).length}</i></button>`).join("");
}
function renderPool(msg){
  const need = cfg.seq.length, n = cfg.pool.length;
  $("poolMax").value = cfg.poolMax; $("poolMax").max = teams.length; renderCats();
  $("poolCount").textContent = t("poolCount", { n, max: cfg.poolMax });
  $("poolChips").innerHTML = universe().sort(catSort).map(tm => {
    const on = cfg.pool.includes(tm.id);
    return `<button type="button" class="pchip${on ? " on" : ""}" data-id="${tm.id}" aria-pressed="${on}" title="${esc(tm.name)}">${crest(tm)}<span>${esc(tm.id)}</span></button>`;
  }).join("");
  let text = t("poolHint"), warn = false;
  if (msg) { text = msg; warn = true; }
  else if (cfg.poolMax < need) { text = t("poolMaxLow", { need }); warn = true; }
  else if (n < need) { text = t("poolNeed", { need, n }); warn = true; }
  $("poolMsg").textContent = text;
  $("poolMsg").classList.toggle("warn", warn);
  const seqOk = need > 0 && need <= 30 && seqCount("F-pick") + seqCount("S-pick") > 0;
  $("btnStart").disabled = !(seqOk && n >= need && n <= cfg.poolMax);
}
const topBy = list => list.slice().sort((a, b) => b.ovr - a.ovr || byName(a, b)).slice(0, cfg.poolMax).map(x => x.id);
function shuffle(a){ a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ---------- Sound ---------- */
let soundOn = store.get(K.sound, true), actx = null;
function beep(freq = 660, dur = .12, type = "triangle"){
  if (!soundOn) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(.15, actx.currentTime);
    g.gain.exponentialRampToValueAtTime(.001, actx.currentTime + dur);
    o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + dur);
  } catch {}
}
function renderSound(){ $("btnSound").textContent = t(soundOn ? "soundOn" : "soundOff"); $("btnSound").setAttribute("aria-pressed", soundOn); }

/* ---------- Draft ---------- */
let D = null;            // persisted draft state
let sel = null;          // selected (unconfirmed) team
let hover = null;
let turnLeft = 0, paused = false, last = 0;
let view = { conf: "all", sort: "ovr", cat: "all" };

const nameOf = cap => (cap === "A" ? D.nameA : D.nameB) || t(cap === "A" ? "capA" : "capB");
const cur = () => D && D.steps[D.actions.length];
const statusOf = id => D.actions.find(a => a.teamId === id);
const inPool = id => !D.pool || D.pool.includes(id);
const available = () => teams.filter(tm => inPool(tm.id) && !statusOf(tm.id));

function newDraft(){
  readCfg();
  const firstCap = cfg.first === "coin" ? (Math.random() < .5 ? "A" : "B") : cfg.first;
  const other = firstCap === "A" ? "B" : "A";
  D = {
    nameA: cfg.nameA, nameB: cfg.nameB, firstCap, coin: cfg.first === "coin",
    timerOn: cfg.timerOn, turnSec: cfg.turnSec, pool: cfg.pool.slice(),
    steps: cfg.seq.map(s => { const [w, act] = s.split("-"); return { cap: w === "F" ? firstCap : other, act }; }),
    actions: [], reserve: { A: cfg.reserveSec, B: cfg.reserveSec }, games: null
  };
  startTurn(); save(); show("draft"); renderDraft();
  if (D.coin) toast(t("coinToast", { name: nameOf(firstCap) }));
}
function save(){ if (D) store.set(K.draft, D); }
function startTurn(){ turnLeft = D.turnSec; sel = null; paused = false; last = performance.now(); }

function commit(id, auto){
  const st = cur(); if (!st || statusOf(id) || !inPool(id)) return;
  D.actions.push({ teamId: id, cap: st.cap, act: st.act, auto: !!auto });
  beep(st.act === "ban" ? 300 : 760, .18, st.act === "ban" ? "sawtooth" : "triangle");
  if (!cur()) { finish(); return; }
  startTurn(); save(); renderDraft();
}
function undo(){
  if (!D || !D.actions.length) return;
  D.actions.pop(); D.games = null;
  startTurn(); save(); show("draft"); renderDraft();
}
function finish(){
  const pa = D.actions.filter(a => a.act === "pick" && a.cap === "A").length;
  const pb = D.actions.filter(a => a.act === "pick" && a.cap === "B").length;
  D.games = Array.from({ length: Math.min(pa, pb) }, () => ({ a: "", b: "", w: "" }));
  save(); beep(880, .3); setTimeout(() => beep(1175, .35), 160);
  show("summary"); renderSummary();
}

function tick(){
  const now = performance.now(), dt = (now - last) / 1000; last = now;
  if (!D || !cur() || !D.timerOn || paused || $("draft").hidden) return;
  const cap = cur().cap;
  if (turnLeft > 0) {
    const before = Math.ceil(turnLeft);
    turnLeft -= dt;
    if (Math.ceil(turnLeft) !== before && turnLeft <= 5 && turnLeft > 0) beep(990, .06, "square");
    if (turnLeft < 0) { D.reserve[cap] += turnLeft; turnLeft = 0; }
  } else {
    D.reserve[cap] -= dt;
  }
  if (turnLeft <= 0 && D.reserve[cap] <= 0) {
    D.reserve[cap] = 0;
    const av = available();
    const pick = sel && !statusOf(sel) && inPool(sel) ? sel : av[Math.floor(Math.random() * av.length)].id;
    commit(pick, true);
    return;
  }
  renderClock();
}
setInterval(tick, 200);

const fmt = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
function renderClock(){
  const st = cur(); if (!st) return;
  const c = $("clock");
  $("resA").textContent = fmt(D.reserve.A); $("resB").textContent = fmt(D.reserve.B);
  if (!D.timerOn) { c.textContent = "∞"; c.className = "clock"; $("progBar").style.width = "100%"; return; }
  const inRes = turnLeft <= 0;
  c.textContent = paused ? t("paused") : fmt(inRes ? D.reserve[st.cap] : turnLeft);
  c.className = "clock" + (inRes ? " reserve" : turnLeft <= 5 ? " low" : "");
  $("progBar").style.width = (inRes ? 0 : Math.max(0, turnLeft / D.turnSec * 100)) + "%";
}

function renderDraft(){
  const st = cur(); if (!st) return;
  $("tbNameA").textContent = nameOf("A"); $("tbNameB").textContent = nameOf("B");
  $("turnText").textContent = `${nameOf(st.cap)} — ${t(st.act === "ban" ? "turnBan" : "turnPick")} (${D.actions.length + 1}/${D.steps.length})`;
  $("turnText").className = st.cap;
  document.querySelector(".tb-side.a").classList.toggle("on", st.cap === "A");
  document.querySelector(".tb-side.b").classList.toggle("on", st.cap === "B");
  $("btnConfirm").textContent = t(st.act === "ban" ? "confirmBan" : "confirmPick");
  $("btnConfirm").disabled = !sel;
  $("btnUndo").disabled = !D.actions.length;
  $("btnPause").hidden = !D.timerOn;
  $("btnPause").textContent = t(paused ? "unpause" : "pause");
  renderCatFilter(); renderSide("A"); renderSide("B"); renderGrid(); renderDetail(); renderClock();
}
function renderCatFilter(){
  const cats = CATS.filter(c => teams.some(tm => tm.cat === c && inPool(tm.id)));
  const box = $("catFilter");
  box.hidden = cats.length < 2;
  if (view.cat !== "all" && !cats.includes(view.cat)) view.cat = "all";
  box.innerHTML = ["all", ...cats].map(c => `<button data-cat="${c}" class="${view.cat === c ? "on" : ""}">${esc(t(c === "all" ? "all" : "cat_" + c))}</button>`).join("");
}

function renderSide(cap){
  const el = $("side" + cap);
  el.classList.toggle("active", cur()?.cap === cap);
  const nextIdx = D.actions.length;
  const mine = D.steps.map((s, i) => ({ ...s, i })).filter(s => s.cap === cap);
  const slot = (s, kind) => {
    const a = D.actions[s.i], tm = a && team(a.teamId);
    const cls = `slot ${kind}${tm ? " filled" : ""}${s.i === nextIdx ? " next" : ""}`;
    if (!tm) return `<div class="${cls}">${kind === "pick" ? `<span class="hint" style="margin:0">${esc(t("slotPick", { n: s.i + 1 }))}</span>` : ""}</div>`;
    if (kind === "ban") return `<div class="${cls}" title="${esc(tm.name)}${a.auto ? " (" + esc(t("auto")) + ")" : ""}">${crest(tm)}</div>`;
    return `<div class="${cls}">${crest(tm)}<div class="who"><b>${esc(tm.name)}</b><small>OVR ${tm.ovr}${a.auto ? " · " + esc(t("auto")) : ""}</small></div></div>`;
  };
  const picks = mine.filter(s => s.act === "pick"), bans = mine.filter(s => s.act === "ban");
  const got = picks.map(s => D.actions[s.i]).filter(Boolean).map(a => team(a.teamId));
  el.innerHTML = `<h3>${esc(t("titlePicks"))}</h3><div class="slots">${picks.map(s => slot(s, "pick")).join("")}</div>` +
    (bans.length ? `<h3>${esc(t("titleBans"))}</h3><div class="bans">${bans.map(s => slot(s, "ban")).join("")}</div>` : "") +
    (got.length ? `<div class="avg">${esc(t("avgOvr"))} <b>${Math.round(got.reduce((s, tm) => s + tm.ovr, 0) / got.length)}</b></div>` : "");
}

function renderGrid(){
  let list = teams.filter(tm => inPool(tm.id) && (view.conf === "all" || tm.conf === view.conf) && (view.cat === "all" || tm.cat === view.cat));
  list.sort(view.sort === "ovr" ? (a, b) => b.ovr - a.ovr || byName(a, b) : byName);
  $("grid").innerHTML = list.map(tm => {
    const s = statusOf(tm.id);
    const cls = s ? ` used ${s.act}-${s.cap}` : tm.id === sel ? " sel" : "";
    const tag = s ? `<span class="tag">${s.act === "ban" ? "ban" : "pick"}</span>` : "";
    return `<div class="tile${cls}" data-id="${tm.id}" tabindex="${s ? -1 : 0}" role="button" aria-label="${esc(tm.name)} OVR ${tm.ovr}${s ? " (" + esc(t("unavailable")) + ")" : ""}">${tag}${crest(tm)}<div class="nm">${esc(tm.name)}</div><div class="ov">${tm.ovr}<small>OVR</small></div></div>`;
  }).join("");
}

function detailHTML(tm){
  return `${crest(tm, true)}<div><h4>${esc(tm.name)}</h4><div class="meta">${esc(tm.cat === "current" ? t("detailMeta", { ovr: tm.ovr, conf: confName(tm.conf), avg: avgStart(tm) }) : t("detailMetaCat", { cat: t("cat_" + tm.cat), ovr: tm.ovr, conf: confName(tm.conf), avg: avgStart(tm) }))}</div>
  <div class="five">${tm.starters.map(p => `<div class="pl"><i>${esc(p[1])}</i><span title="${esc(p[0])}">${esc(p[0])}</span><b>${Number(p[2]) || "–"}</b></div>`).join("")}</div></div>`;
}
function renderDetail(){
  const tm = team(hover || sel);
  $("detail").innerHTML = tm ? detailHTML(tm) : `<div class="empty">${esc(t("detailEmpty"))}</div>`;
}

/* ---------- Summary ---------- */
function renderSummary(){
  $("sumTitle").textContent = `${nameOf("A")} vs ${nameOf("B")}`;
  $("sumCols").innerHTML = ["A", "B"].map(cap => {
    const ts = D.actions.filter(a => a.cap === cap && a.act === "pick").map(a => team(a.teamId));
    const avg = ts.length ? Math.round(ts.reduce((s, tm) => s + tm.ovr, 0) / ts.length) : "–";
    return `<div class="sum-col ${cap.toLowerCase()}"><h3>${esc(nameOf(cap))}</h3><div class="hint" style="margin:0 0 8px">${esc(t(ts.length === 1 ? "count1" : "countN", { n: ts.length }))} · ${esc(t("sumAvg", { v: avg }))}</div>` +
      ts.map(tm => `<div class="sum-team">${detailHTML(tm)}</div>`).join("") + `</div>`;
  }).join("");
  const bans = D.actions.filter(a => a.act === "ban");
  $("sumBans").innerHTML = bans.length ? bans.map(a => { const tm = team(a.teamId); return `<span title="${esc(t("banOf", { team: tm.name, name: nameOf(a.cap) }))}">${crest(tm)}</span>`; }).join("") : `<span class="hint">${esc(t("noBans"))}</span>`;
  renderSeries();
}
function renderSeries(){
  const g = D.games || [];
  $("seriesCard").hidden = !g.length;
  if (!g.length) return;
  const picks = cap => D.actions.filter(a => a.cap === cap && a.act === "pick").map(a => a.teamId);
  const opts = (cap, row) => {
    const usedElse = g.filter((x, i) => i !== row).map(x => x[cap.toLowerCase()]);
    const v = g[row][cap.toLowerCase()];
    return `<option value="">—</option>` + picks(cap).filter(id => !usedElse.includes(id) || id === v)
      .map(id => `<option value="${id}"${id === v ? " selected" : ""}>${esc(team(id).name)}</option>`).join("");
  };
  $("seriesTable").innerHTML = `<thead><tr><th>${esc(t("game"))}</th><th>${esc(nameOf("A"))}</th><th>${esc(nameOf("B"))}</th><th>${esc(t("winner"))}</th></tr></thead><tbody>` +
    g.map((x, i) => `<tr><td>${i + 1}</td>
      <td><select data-g="${i}" data-k="a" aria-label="${esc(t("teamOf", { name: nameOf("A"), n: i + 1 }))}">${opts("A", i)}</select></td>
      <td><select data-g="${i}" data-k="b" aria-label="${esc(t("teamOf", { name: nameOf("B"), n: i + 1 }))}">${opts("B", i)}</select></td>
      <td><select data-g="${i}" data-k="w" aria-label="${esc(t("winnerOf", { n: i + 1 }))}"><option value="">—</option><option value="A"${x.w === "A" ? " selected" : ""}>${esc(nameOf("A"))}</option><option value="B"${x.w === "B" ? " selected" : ""}>${esc(nameOf("B"))}</option></select></td></tr>`).join("") + `</tbody>`;
  const wa = g.filter(x => x.w === "A").length, wb = g.filter(x => x.w === "B").length;
  const need = Math.floor(g.length / 2) + 1;
  $("seriesScore").textContent = `${nameOf("A")} ${wa} – ${wb} ${nameOf("B")}` +
    (wa >= need ? ` · ${t("winsSeries", { name: nameOf("A") })}` : wb >= need ? ` · ${t("winsSeries", { name: nameOf("B") })}` : "");
}

/* ---------- Ratings ---------- */
function renderRatings(){
  const id = $("rTeam").value || teams[0].id, tm = team(id);
  $("rForm").innerHTML = `<div class="rteam">${crest(tm, true)}<label><span>${esc(t("ovrTeam"))}</span><input type="number" min="40" max="99" id="rOvr" value="${tm.ovr}"></label><div class="hint">${esc(t("avgStarters"))}: <b id="rAvg">${avgStart(tm)}</b></div></div>
    <div class="rrow headr"><span>${esc(t("starter"))}</span><span>${esc(t("pos"))}</span><span>${esc(t("ovr"))}</span></div>` +
    tm.starters.map((p, i) => `<div class="rrow"><input data-p="${i}" data-f="0" value="${esc(p[0])}" aria-label="${esc(t("starterName", { n: i + 1 }))}"><input data-p="${i}" data-f="1" value="${esc(p[1])}" maxlength="5" aria-label="${esc(t("starterPos", { n: i + 1 }))}"><input data-p="${i}" data-f="2" type="number" min="40" max="99" value="${Number(p[2]) || ""}" aria-label="${esc(t("starterOvr", { n: i + 1 }))}"></div>`).join("");
}
function saveTeam(id){
  const tm = team(id);
  overrides[id] = { ovr: tm.ovr, starters: tm.starters };
  store.set(K.ratings, overrides);
}

/* ---------- General UI ---------- */
function show(name){ ["setup", "draft", "summary"].forEach(s => $(s).hidden = s !== name); window.scrollTo(0, 0); }
let askCb = null;
function ask(text, cb){ $("confirmText").textContent = text; askCb = cb; $("confirmModal").hidden = false; $("confirmYes").focus(); }
function toast(text){ $("turnText").textContent = text; setTimeout(() => D && cur() && renderDraft(), 1800); }

function onLang(){
  applyStatic(); renderSound(); syncFirstLabels(); fillRatingTeams(); renderPresets(); renderSeq();
  if (D && cur() && !$("draft").hidden) renderDraft();
  if (D && !cur() && !$("summary").hidden) renderSummary();
  if (!$("ratingsModal").hidden) renderRatings();
}
$("langSeg").addEventListener("click", e => { const b = e.target.closest("[data-lang]"); if (!b) return; setLang(b.dataset.lang); onLang(); });

// Setup
applyStatic(); fillCfg(); renderSound();
["nameA", "nameB"].forEach(id => $(id).addEventListener("input", syncFirstLabels));
$("presets").addEventListener("click", e => {
  const b = e.target.closest("[data-preset]"); if (!b) return;
  cfg.preset = b.dataset.preset;
  if (PRESETS[cfg.preset]) cfg.seq = PRESETS[cfg.preset].slice();
  renderPresets(); renderSeq(); store.set(K.cfg, cfg);
});
$("btnGen").addEventListener("click", () => {
  const bans = Math.max(0, Math.min(10, parseInt($("genBans").value) || 0));
  const picks = Math.max(1, Math.min(10, parseInt($("genPicks").value) || 1));
  cfg.seq = generateSeq(bans, picks).slice(0, 30); cfg.preset = "custom";
  renderPresets(); renderSeq(); store.set(K.cfg, cfg);
});
$("seqView").addEventListener("click", e => {
  const b = e.target.closest("[data-del]"); if (!b) return;
  cfg.seq.splice(+b.dataset.del, 1); cfg.preset = "custom"; renderPresets(); renderSeq(); store.set(K.cfg, cfg);
});
document.querySelector(".seq-add").addEventListener("click", e => {
  const b = e.target.closest("[data-add]"); if (!b || cfg.seq.length >= 30) return;
  cfg.seq.push(b.dataset.add); cfg.preset = "custom"; renderPresets(); renderSeq(); store.set(K.cfg, cfg);
});
$("btnClearSeq").addEventListener("click", () => { cfg.seq = []; cfg.preset = "custom"; renderPresets(); renderSeq(); store.set(K.cfg, cfg); });

// Pool
$("poolMax").addEventListener("change", () => {
  cfg.poolMax = Math.max(1, Math.min(teams.length, parseInt($("poolMax").value) || 30));
  cfg.pool = cfg.pool.slice(0, cfg.poolMax); savePool();
});
$("catSeg").addEventListener("click", e => {
  const b = e.target.closest("[data-cat]"); if (!b) return;
  const c = b.dataset.cat, i = cfg.cats.indexOf(c);
  if (i >= 0) { if (cfg.cats.length === 1) return; cfg.cats.splice(i, 1); cfg.pool = cfg.pool.filter(id => team(id).cat !== c); }
  else cfg.cats.push(c);
  savePool();
});
$("poolChips").addEventListener("click", e => {
  const b = e.target.closest("[data-id]"); if (!b) return;
  const id = b.dataset.id, i = cfg.pool.indexOf(id);
  if (i >= 0) { cfg.pool.splice(i, 1); savePool(); }
  else if (cfg.pool.length >= cfg.poolMax) renderPool(t("poolFull", { max: cfg.poolMax }));
  else { cfg.pool.push(id); savePool(); }
});
$("poolRandom").addEventListener("click", () => { cfg.pool = shuffle(universe().map(x => x.id)).slice(0, cfg.poolMax); savePool(); });
$("poolTop").addEventListener("click", () => { cfg.pool = topBy(universe()); savePool(); });
$("poolEast").addEventListener("click", () => { cfg.pool = topBy(universe().filter(tm => tm.conf === "E")); savePool(); });
$("poolWest").addEventListener("click", () => { cfg.pool = topBy(universe().filter(tm => tm.conf === "W")); savePool(); });
$("poolClear").addEventListener("click", () => { cfg.pool = []; savePool(); });

$("btnStart").addEventListener("click", newDraft);
$("btnResume").addEventListener("click", () => {
  if (!D) return;
  if (cur()) { startTurn(); show("draft"); renderDraft(); } else { show("summary"); renderSummary(); }
});

// Draft
function select(id){
  sel = id; hover = null;
  document.querySelectorAll("#grid .tile").forEach(el => el.classList.toggle("sel", el.dataset.id === id));
  $("btnConfirm").disabled = !sel;
  renderDetail();
}
$("grid").addEventListener("click", e => {
  const tile = e.target.closest(".tile"); if (!tile || tile.classList.contains("used")) return;
  if (sel === tile.dataset.id) return;
  select(tile.dataset.id); beep(520, .05);
});
$("grid").addEventListener("dblclick", e => {
  const tile = e.target.closest(".tile"); if (!tile || tile.classList.contains("used")) return;
  commit(tile.dataset.id);
});
$("grid").addEventListener("mouseover", e => {
  const tile = e.target.closest(".tile"); const id = tile ? tile.dataset.id : null;
  if (id !== hover) { hover = id; renderDetail(); }
});
$("grid").addEventListener("mouseleave", () => { hover = null; renderDetail(); });
$("grid").addEventListener("keydown", e => {
  const tile = e.target.closest(".tile"); if (!tile || tile.classList.contains("used")) return;
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    if (sel === tile.dataset.id) commit(sel); else select(tile.dataset.id);
  }
});
$("btnConfirm").addEventListener("click", () => sel && commit(sel));
$("btnUndo").addEventListener("click", undo);
$("btnPause").addEventListener("click", () => { paused = !paused; last = performance.now(); renderDraft(); });
$("btnRestart").addEventListener("click", () => ask(t("askRestart"), () => { store.del(K.draft); D = null; show("setup"); $("btnResume").hidden = true; }));
$("confSeg").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; view.conf = b.dataset.conf; [...$("confSeg").children].forEach(x => x.classList.toggle("on", x === b)); renderGrid(); });
$("catFilter").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; view.cat = b.dataset.cat; renderCatFilter(); renderGrid(); });
$("sortSeg").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; view.sort = b.dataset.sort; [...$("sortSeg").children].forEach(x => x.classList.toggle("on", x === b)); renderGrid(); });

// Summary
$("seriesTable").addEventListener("change", e => {
  const s = e.target.closest("select"); if (!s) return;
  D.games[+s.dataset.g][s.dataset.k] = s.value; save(); renderSeries();
});
$("btnRandomize").addEventListener("click", () => {
  if (!D || !D.games || !D.games.length) return;
  const n = D.games.length;
  const pick = cap => shuffle(D.actions.filter(a => a.cap === cap && a.act === "pick").map(a => a.teamId)).slice(0, n);
  const a = pick("A"), b = pick("B");
  D.games = D.games.map((g, i) => ({ a: a[i] || "", b: b[i] || "", w: "" }));
  save(); renderSeries(); beep(700, .1);
});
$("btnClearGames").addEventListener("click", () => { if (!D || !D.games) return; D.games = D.games.map(() => ({ a: "", b: "", w: "" })); save(); renderSeries(); });
$("btnNew").addEventListener("click", newDraft);
$("btnBackSetup").addEventListener("click", () => { show("setup"); $("btnResume").hidden = !D; });

// Ratings
function fillRatingTeams(){
  const keep = $("rTeam").value;
  $("rTeam").innerHTML = CATS.map(c => `<optgroup label="${esc(t("cat_" + c))}">${teams.filter(x => x.cat === c).sort(byName).map(tm => `<option value="${tm.id}">${esc(tm.name)}</option>`).join("")}</optgroup>`).join("");
  if (keep) $("rTeam").value = keep;
}
fillRatingTeams();
$("btnRatings").addEventListener("click", () => { paused = true; renderRatings(); $("ratingsModal").hidden = false; if (D && cur() && !$("draft").hidden) renderDraft(); });
$("btnCloseRatings").addEventListener("click", () => {
  $("ratingsModal").hidden = true; last = performance.now();
  if (D && cur() && !$("draft").hidden) renderDraft();
  if (D && !cur() && !$("summary").hidden) renderSummary();
  renderPool();
});
$("rTeam").addEventListener("change", renderRatings);
$("rForm").addEventListener("input", e => {
  const id = $("rTeam").value, tm = team(id), el = e.target;
  if (el.id === "rOvr") tm.ovr = Math.max(40, Math.min(99, parseInt(el.value) || tm.ovr));
  else if (el.dataset.p) {
    const p = tm.starters[+el.dataset.p], f = +el.dataset.f;
    p[f] = f === 2 ? (parseInt(el.value) || 0) : el.value.slice(0, 40);
  }
  $("rAvg").textContent = avgStart(tm);
  saveTeam(id);
});
$("btnResetTeam").addEventListener("click", () => { delete overrides[$("rTeam").value]; store.set(K.ratings, overrides); buildTeams(); renderRatings(); });
$("btnResetAll").addEventListener("click", () => ask(t("askResetAll"), () => { overrides = {}; store.del(K.ratings); buildTeams(); renderRatings(); }));
$("btnExport").addEventListener("click", () => {
  $("ioText").value = JSON.stringify(Object.fromEntries(teams.map(tm => [tm.id, { ovr: tm.ovr, starters: tm.starters }])), null, 1);
  $("ioMsg").textContent = t("ioShown");
});
$("btnCopy").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText($("ioText").value); $("ioMsg").textContent = t("copied"); }
  catch { $("ioText").select(); $("ioMsg").textContent = t("selected"); }
});
$("btnImport").addEventListener("click", () => {
  try {
    const data = JSON.parse($("ioText").value); let n = 0;
    for (const [id, v] of Object.entries(data)) {
      if (!team(id) || typeof v !== "object") continue;
      const ovr = parseInt(v.ovr);
      const st = Array.isArray(v.starters) && v.starters.length === 5
        ? v.starters.map(p => [String(p[0] ?? "").slice(0, 40), String(p[1] ?? "").slice(0, 5), parseInt(p[2]) || 0]) : null;
      overrides[id] = { ovr: ovr >= 40 && ovr <= 99 ? ovr : team(id).ovr, starters: st || team(id).starters };
      n++;
    }
    store.set(K.ratings, overrides); buildTeams(); renderRatings();
    $("ioMsg").textContent = t("imported", { n });
  } catch { $("ioMsg").textContent = t("badJson"); }
});

// Sound and confirmations
$("btnSound").addEventListener("click", () => { soundOn = !soundOn; store.set(K.sound, soundOn); renderSound(); beep(); });
$("confirmNo").addEventListener("click", () => { $("confirmModal").hidden = true; askCb = null; });
$("confirmYes").addEventListener("click", () => { $("confirmModal").hidden = true; const cb = askCb; askCb = null; cb && cb(); });
document.addEventListener("keydown", e => {
  if (e.key === "Escape") { $("confirmModal").hidden = true; if (!$("ratingsModal").hidden) $("btnCloseRatings").click(); }
  if (e.key === "Enter" && !$("draft").hidden && sel && !e.target.closest(".tile,input,select,textarea,button")) commit(sel);
});

// Logos
const idbOpen = () => new Promise((res, rej) => { try { const r = indexedDB.open("cd2k", 1); r.onupgradeneeded = () => r.result.createObjectStore("logos"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } });
async function dbAll(){ const db = await idbOpen(); return new Promise(res => { const out = {}, c = db.transaction("logos").objectStore("logos").openCursor(); c.onsuccess = () => { const cu = c.result; if (cu) { out[cu.key] = cu.value; cu.continue(); } else res(out); }; c.onerror = () => res(out); }); }
async function dbPut(k, v){ const db = await idbOpen(); return new Promise((res, rej) => { const tx = db.transaction("logos", "readwrite"); tx.objectStore("logos").put(v, k); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); }
async function dbClear(){ const db = await idbOpen(); return new Promise((res, rej) => { const tx = db.transaction("logos", "readwrite"); tx.objectStore("logos").clear(); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); }
function rebuildLogos(){ Object.keys(logoMap).forEach(k => delete logoMap[k]); Object.assign(logoMap, folderMap, dbMap); }
function rerender(){
  renderSeq();
  if (D && cur() && !$("draft").hidden) renderDraft();
  if (D && !cur() && !$("summary").hidden) renderSummary();
  if (!$("ratingsModal").hidden) renderRatings();
}
const logoCount = () => t("logosCount", { n: Object.keys(logoMap).length });
async function loadFolderLogos(){
  let names = null;
  try { const r = await fetch("logos/index.json"); if (r.ok) { const j = await r.json(); if (Array.isArray(j)) names = j.filter(n => typeof n === "string" && /^[\w-]+\.(png|webp|svg|jpe?g)$/i.test(n)); } } catch {}
  if (!names) names = [...new Set(teams.map(x => x.abbr || x.id))].map(c => c + ".png");
  await Promise.all(names.map(n => new Promise(res => {
    const im = new Image();
    im.onload = () => { folderMap[n.replace(/\.[^.]+$/, "").toUpperCase()] = "logos/" + n; res(); };
    im.onerror = res; im.src = "logos/" + n;
  })));
}
async function addLogoFiles(files){
  const keys = new Set(teams.flatMap(x => [x.id.toUpperCase(), (x.abbr || x.id).toUpperCase()]));
  let added = 0, skipped = 0, saveFail = false;
  for (const f of files) {
    const key = f.name.replace(/\.[^.]+$/, "").toUpperCase();
    if (!f.type.startsWith("image/") || f.size > 2e6 || !keys.has(key)) { skipped++; continue; }
    const url = await new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(f); });
    dbMap[key] = url; added++;
    try { await dbPut(key, url); } catch { saveFail = true; }
  }
  rebuildLogos(); rerender();
  $("logoMsg").textContent = t("logosAdded", { n: added, s: skipped }) + " " + logoCount() + (saveFail ? " " + t("logosNoSave") : "");
}
async function initLogos(){
  try { Object.assign(dbMap, await dbAll()); } catch {}
  await loadFolderLogos();
  rebuildLogos();
  if (Object.keys(logoMap).length) rerender();
}
$("btnPickLogos").addEventListener("click", () => $("logoFiles").click());
$("logoFiles").addEventListener("change", e => { addLogoFiles([...e.target.files]); e.target.value = ""; });
$("btnClearLogos").addEventListener("click", async () => {
  Object.keys(dbMap).forEach(k => delete dbMap[k]);
  try { await dbClear(); } catch {}
  rebuildLogos(); rerender(); $("logoMsg").textContent = logoCount();
});
$("ratingsModal").addEventListener("dragover", e => e.preventDefault());
$("ratingsModal").addEventListener("drop", e => { e.preventDefault(); if (e.dataTransfer && e.dataTransfer.files.length) addLogoFiles([...e.dataTransfer.files]); });
$("btnRatings").addEventListener("click", () => { $("logoMsg").textContent = logoCount(); });
initLogos();

// Saved draft
const saved = store.get(K.draft, null);
if (saved && Array.isArray(saved.steps) && Array.isArray(saved.actions)) { D = saved; $("btnResume").hidden = false; }
}
