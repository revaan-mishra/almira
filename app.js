import { loadImage, cutout, measure, toBlob, readURL } from "./cut.js?v=9";
import { blank, cleanIds, FACE, keeper, merge, outfit, packBackup, photosOf, readBackup, sameOutfit, withPiece } from "./data.js?v=9";
import { ideas, lookbook, pickOutfit, seeded } from "./pick.js?v=9";
import { KINDS, describe, factsOf, looksOf, rater, startVibes, wear } from "./style.js?v=9";
import { DEMO, FIRST18, T0, B0 } from "./samples.js?v=9";
import { cloth, draw, extent } from "./figure.js?v=9";
import { guessLine, lineOf, shapeFrom } from "./layer.js?v=9";
import { ORDER, W, cur, look, makeStage } from "./stage.js?v=9";
import { LETTERS, WHICH, askPicture, askWords, laidPicture, rivals } from "./share.js?v=9";

const DEMO_ID = new Set(DEMO.map(x => x.id));

const $ = id => document.getElementById(id);
const mod = (a, n) => ((a % n) + n) % n;
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const setText = (e, t) => { if (e.textContent !== t) e.textContent = t; };

/* ───────────── dates ───────────── */
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], MO = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pad = (v, k = 2) => String(v).padStart(k, "0");
const ymd = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const addDays = (d, k) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + k);
const ISO = /^\d{4}-\d\d-\d\d$/;

/* ───────────── state: kept in this browser and nowhere else ───────────── */
// Keep these storage names: renaming them would hide clothes and logs already saved.
const KEY = "hunting-tooth-v2", OLD = "hunting-tooth-v1", MORE = "almira-extras", NOW = "almira-now";      // NOW: what was on when the page was last open
const S = blank();
let box = null; try { box = localStorage; } catch (e) { }                    // a browser may refuse storage altogether; box.getItem then fails inside keeper, which copes
const firstVisit = (() => { try { return ![KEY, OLD, MORE, NOW].some(k => box.getItem(k)); } catch (e) { return false; } })();
const keep = keeper(box, KEY, MORE, S);
if (!keep.pull()) try {
  const o = JSON.parse(localStorage.getItem(KEY) ? "null" : localStorage.getItem(OLD) || "null");       // the first version logged a day number on a fixed 84-day cycle: turn each into the pair it stood for
  if (o && typeof o === "object") {
    const bots = [...B0, null];
    if (o.log && typeof o.log === "object") for (const k of Object.keys(o.log)) { const n = o.log[k]; if (ISO.test(k) && Number.isInteger(n) && n >= 0 && n < 84 && bots[n % 7]) S.log[k] = [T0[n % 12].c, bots[n % 7].c]; }
    S.dirty = cleanIds(o.wash).filter(c => DEMO_ID.has(c)); S.sound = o.sound !== false; keep.put();
  }
} catch (e) { }

/* photos of added pieces live in the browser's database, keyed by piece id */
const idb = (() => {
  let p = null;
  const open = () => p || (p = new Promise((res, rej) => { try { const r = indexedDB.open("hunting-tooth", 1); r.onupgradeneeded = () => r.result.createObjectStore("g"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }));
  const tx = (mode, fn) => open().then(db => new Promise((res, rej) => { const t = db.transaction("g", mode), q = fn(t.objectStore("g")); t.oncomplete = () => res(q && q.result); t.onerror = t.onabort = () => rej(t.error); }));
  const lim = q => Promise.race([q, new Promise((_, rej) => setTimeout(() => rej(new Error("slow")), 5000))]);      // a frame that may not use the database can leave a request unanswered
  return { get: k => lim(tx("readonly", s => s.get(k))), put: (k, v) => lim(tx("readwrite", s => s.put(v, k))), del: k => lim(tx("readwrite", s => s.delete(k))) };
})();
const urls = new Map(), blobs = new Map(), have = (k, blob) => { dropPhoto(k); blobs.set(k, blob); urls.set(k, URL.createObjectURL(blob)); }, dropPhoto = k => { if (urls.has(k)) URL.revokeObjectURL(urls.get(k)); urls.delete(k); blobs.delete(k); delete pics[k]; };
let keeps = true;                                           // false when the browser refuses to store photos
async function loadOwn() {                                  // true when a photo turned up that was not loaded before
  let more = false;
  await Promise.all(S.own.flatMap(photosOf).filter(k => !urls.has(k)).map(async k => { try { const r = await idb.get(k); if (r && r.blob && !urls.has(k)) { more = true; have(k, r.blob); } } catch (e) { keeps = false; } }));
  return more;
}

/* Every change goes through edit(): take in what other tabs saved, make the change, save, redraw. Returns false when the browser would not store it. */
const pieces = () => JSON.stringify([S.own, S.hidden, S.facts]);
function show(was, focus) { sndShow(); if (W.front !== S.front) { W.front = S.front; if (!st.busy()) st.paint(); } if (pieces() === was) { renderAll(); return; } rebuild(focus); loadOwn().then(more => { if (more) rebuild(focus); }); }
let unsaved = 0;
function edit(change, focus) {
  const was = pieces(); keep.pull(); change(); const ok = keep.put(); show(was, focus); clearTimeout(unsaved);
  if (!ok) unsaved = setTimeout(() => toast("This browser would not save that change, so it will be gone after a reload. A backup keeps it.", "Save a backup", backup));      // after whatever the caller has to say
  return ok;
}
function catchUp() { const was = pieces(); if (keep.pull()) show(was); }
addEventListener("storage", e => { if (e.key === KEY || e.key === MORE) catchUp(); }); addEventListener("focus", catchUp); addEventListener("pageshow", catchUp);
document.addEventListener("visibilitychange", () => { if (!document.hidden) catchUp(); });
/* Safari clears what a site has saved after a week of browsing without a visit, unless it was opened from the Home Screen. */
const forgets = () => /apple/i.test(navigator.vendor || "") && !matchMedia("(display-mode:standalone)").matches;
function storeNote() {
  $("store").textContent = keeps ? "Your pieces and your log are saved in this browser. They stay on this device." + (S.own.length && forgets() ? " This browser can clear them if you don't open Almira for a week, so save a backup." : "") : "This browser is not keeping added photos, so pieces you add will be gone after a reload.";
}

/* ───────────── the closet: every piece, and the pegs it can hang on ───────────── */
const BY = new Map(), pics = {}, coming = new Map(), shapes = new Map(), cv = $("cv");
const still = matchMedia("(prefers-reduced-motion:reduce)").matches, facts = it => factsOf(it, S.facts[it.id]), opens = it => !!it && facts(it).open, worn = it => wear(it, S.facts[it.id]);
/* Loads a photo once. Resolves either way, so one lost photo never stops the rest. */
function photo(it) {
  if (it && it.front) return Promise.all([it, it.front].map(x => photo({ id: x.id, src: x.src }))); if (!it || !it.src) return Promise.resolve(); if (coming.has(it.src)) return coming.get(it.src);
  const p = new Promise(res => { const im = new Image(); im.onload = () => { pics[it.id] = im; res(); if (!st.busy()) st.paint(); }; im.onerror = () => res(); im.src = it.src; }); coming.set(it.src, p); return p;
}
const wanted = list => Promise.all(list.filter(Boolean).map(photo));
/* A piece with its neck, and with its front line if it opens: what Rev set, or what came with a sample, or a guess from the outline. */
function shape(it) {
  const said = (S.facts[it.id] || {}).line, op = opens(it), key = [it.src, said, op].join(), layered = it.k === "lay" || facts(it).over; if (shapes.has(key)) return shapes.get(key); let r;
  if (said) r = shapeFrom(said, op); else if (it.neck && (!layered || it.neck.l.length > 1)) { const m = it.neck.l[it.neck.l.length - 1]; r = { neck: it.neck, ...(op && { seam: it.seam || [m, [it.ax * 100, 98]] }) }; } else r = shapeFrom(guessLine(cloth(pics[it.id]), it.ax, it.w / it.h), op);
  const full = { ...it, ...r, seam: op ? r.seam : undefined }; shapes.set(key, full); return full;
}

/* ───────────── sound ───────────── */
let AC = null, lastTick = 0, handled = false;
function unlock() { handled = true; if (AC || !S.sound) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume(); } catch (e) { AC = null; } }
function tick(k, land) {
  if (!AC || !S.sound || AC.state !== "running") return; const t = AC.currentTime, hi = k === "top";
  if (!land) { if (t - lastTick < .026) return; lastTick = t; }
  const o = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain(), len = land ? .16 : .05;
  o.type = "square"; o.frequency.setValueAtTime(land ? (hi ? 520 : 390) : (hi ? 1900 : 1250), t); o.frequency.exponentialRampToValueAtTime(land ? (hi ? 180 : 130) : (hi ? 700 : 460), t + len * .6);
  f.type = "bandpass"; f.frequency.value = land ? 600 : (hi ? 2400 : 1500); f.Q.value = land ? 1.2 : 3;
  g.gain.setValueAtTime(land ? .11 : .05, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(f); f.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + len + .01);
}

/* ───────────── what is on now ─────────────
   at: the kind being chosen by hand, or null. vibe: the one Spin aims for. own: built by hand, so no vibe's name fits it. */
const st = makeStage(cv, { pics, shape, wanted, tick, still }), N = { at: null, vibe: null, own: false };
st.lift(() => N.at === "top" && !!cur("lay") && !W.open);      // while a top is being chosen, a closed layer comes off so the top can be seen
const SLOT = { lay: "Layer", top: "Top", bot: "Bottom", sho: "Shoes" }, ONE = { lay: "layer", top: "top", bot: "bottom", sho: "pair of shoes" };
const TOPS = () => W.top.items, BOTS = () => W.bot.items, title = it => it.n || "Untitled " + (it.k === "sho" ? "shoes" : ONE[it.k]), dressed = () => !!cur("top") && !!cur("bot");
const here = () => ({ t: W.top.i, b: W.bot.i, l: W.lay.i, s: W.sho.i, open: W.open }), got = o => ({ top: TOPS()[o.t], bot: BOTS()[o.b], lay: W.lay.items[o.l], sho: W.sho.items[o.s], open: o.open });
const asSaved = ({ top, bot, lay, sho, open }) => top && bot ? outfit(top.id, bot.id, lay ? [[lay.id, !!open]] : [], sho && sho.id) : null, saved = () => asSaved(got(here()));
/* A saved outfit as pieces to draw. A piece whose photo is gone is left out. */
const asPieces = v => { const f = id => { const x = BY.get(id); return x && x.src ? x : null; }, l = v[2] && v[2][0]; return { top: f(v[0]), bot: f(v[1]), lay: l && f(l[0]), sho: v[3] && f(v[3]), open: !!(l && l[1]) }; };
const idsIn = v => [v[0], v[1], ...(v[2] || []).map(x => x[0]), v[3]].filter(Boolean);
const hangs = id => { const x = BY.get(id); return !!x && ORDER.some(k => place(k, id) >= 0); };
const place = (k, id) => W[k].items.findIndex(x => (x && x.id) === (id || undefined) || !x && !id);

function rebuild(focus) {
  W.front = S.front; const was = ORDER.map(k => cur(k) && cur(k).id), cleared = FIRST18.every(c => S.hidden.includes(c)), out = x => S.hidden.includes(x.id) || cleared && !FIRST18.includes(x.id);
  BY.clear(); const both = x => x.front ? { ...x, front: { ...x, ...x.front, id: x.id + FACE, face: true, front: null } } : x; for (const x of DEMO) BY.set(x.id, both(x)); for (const x of S.own) BY.set(x.id, both({ ...x, src: urls.get(x.id), ...(x.front && { front: { ...x.front, src: urls.get(x.id + FACE) } }) }));
  const all = [...S.own.map(x => BY.get(x.id)).filter(x => x.src), ...DEMO.filter(x => !out(x)).map(x => BY.get(x.id))], of = k => all.filter(x => x.k === k);
  W.top.items = of("top"); W.bot.items = of("bot"); W.sho.items = of("sho"); W.lay.items = [null, ...of("lay"), ...of("top").filter(x => facts(x).over)];
  ORDER.forEach((k, j) => { const w = W[k]; let i = w.items.findIndex(x => x && x.id === was[j]); if (i < 0 || !was[j]) { if (was[j]) w.hold = false; i = k === "lay" ? 0 : Math.max(0, Math.min(w.i, w.items.length - 1)); } w.i = i; });
  const f = focus && BY.get(focus); if (f && place(f.k, focus) >= 0) { W[f.k].i = place(f.k, focus); W[f.k].hold = true; N.own = true; if (f.k === "lay") W.open = opens(f); }
  if (!$("sh").hidden && SH.order.some(id => !BY.get(id) || !BY.get(id).src)) closeShare();      // another tab took away a piece on offer
  sensible(); wanted(all).then(() => { if (!st.busy()) st.paint(); }); st.settle(); buildMap(); buildParts(); size(); renderAll();
}
/* One piece cannot be the top and the layer at once, and only a piece that opens can be open. */
function sensible() { if (cur("lay") && cur("lay") === cur("top")) { W.lay.i = 0; W.lay.hold = false; } if (!opens(cur("lay"))) W.open = false; }

/* ───────────── choosing: vibes and Spin ───────────── */
const vibes = () => S.vibes || startVibes(), vibeNow = () => vibes().find(v => v.id === N.vibe) || null;
const hung = () => Object.fromEntries(ORDER.map(k => [k, W[k].items.map(x => x && worn(x))])), raters = P => { const all = vibes(); return all.map(v => rater(v, P, all)); };      // each vibe is weighed against the others, so they don't all land on the same outfits
const wheelOf = k => ({ ids: W[k].items.map(x => x && x.id), cur: W[k].i, hold: W[k].hold });
const closet = () => ({ top: wheelOf("top"), bot: wheelOf("bot"), ...(W.lay.items.length > 1 && { lay: { ...wheelOf("lay"), open: W.open, opens: W.lay.items.map(opens) } }), ...(W.sho.items.length && { sho: wheelOf("sho") }), log: S.log, today: ymd(new Date()) });
const recent = [], been = [];                              // what the last spins showed and which vibes they were in, so both move on
const note = () => { recent.unshift(ORDER.map(k => cur(k) && cur(k).id).filter(Boolean)); recent.length = Math.min(recent.length, 6); };
const kept = () => ORDER.filter(k => W[k].hold), full = () => ORDER.every(k => W[k].hold || W[k].items.length < 2), free = () => { for (const k of ORDER) W[k].hold = false; };
const tell = t => { const s = t || stays(); setText($("say"), s); $("spin").classList.toggle("told", !!t); $("spin").classList.toggle("stay", !t && !!s); };
const dayN = () => Math.round(Date.parse(ymd(new Date())) / 864e5);
function choose(id) { if (full()) free(); N.own = false; N.vibe = id; N.at = null; been.push(id); }
async function show_(o, spun) { const done = await st.land({ l: 0, s: 0, open: false, ...o }, spun, words); if (done) { note(); words(); } }
/* What Spin will leave alone, said on the button itself. */
function stays() {
  const on = kept(), left = ORDER.filter(k => !W[k].hold && W[k].items.length > 1), n = k => SLOT[k].toLowerCase(); if (!on.length || !dressed()) return ""; if (!left.length) return "Everything is locked";
  if (on.length > 1 && left.length === 1) return "Only the " + n(left[0]) + (left[0] === "sho" ? " change" : " changes"); const real = on.filter(cur), none = real.length < on.length; if (!real.length) return "No layer";
  const t = real.map(n).join(" and "); return t[0].toUpperCase() + t.slice(1) + (real.length > 1 || real[0] === "sho" ? " stay" : " stays") + (none ? ", no layer" : "");
}
/* Spin: another outfit in this vibe, around whatever is locked. sharp: the first look in a new vibe is chosen more strictly. */
function spin(sharp) {
  unlock(); if (st.busy()) return; if (!dressed()) { tell("Add a top and bottom first"); return; }
  if (full()) { N.at = null; words(); tell(kept().length ? "Unlock a piece first" : "Add more clothes first"); return; }
  if (sharp !== true) before(); N.own = false; N.at = null; words(); const v = vibeNow(), rate = v && rater(v, hung(), vibes()), r = pickOutfit({ ...closet(), recent, ...(rate && { rate: sharp === true ? l => rate(l).map(c => c ** 3) : rate }) });
  const em = $("spin").querySelector("em"), t0 = performance.now(); if (!still) requestAnimationFrame(function roll(t) { const u = Math.max(0, Math.min(1, (t - t0) / 1700)); em.style.setProperty("--r", -418 * (1 - (1 - u) ** 4) + "px"); if (u < 1) requestAnimationFrame(roll); });
  show_({ t: r.top ?? W.top.i, b: r.bot ?? W.bot.i, l: r.lay ?? W.lay.i, s: r.sho ?? W.sho.i, open: (r.lay ?? null) === null ? W.open : r.open }, true);
}
/* Another vibe: the same closet, and whatever is locked, in the vibe not seen for the longest. */
function nextVibe() {
  if (st.busy()) return; const all = vibes(); if (!dressed() || !all.length || full() && kept().length) { spin(); return; } const n = all.length, last = v => been.lastIndexOf(v.id), turn = v => mod(all.indexOf(v) * 3 + dayN(), n), rest = all.filter(v => v.id !== N.vibe || N.own || n === 1).sort((a, b) => last(a) - last(b) || turn(a) - turn(b));
  before(); choose(rest[0].id); spin(true);
}
/* Undo: the outfit before this one, with its locks and its vibe. */
const past = [], isOn = v => sameOutfit(v, saved());
function before() { const v = saved(); if (!v) return; past.push({ v, hold: ORDER.map(k => W[k].hold), vibe: N.vibe, own: N.own }); if (past.length > 50) past.shift(); }
const canUndo = () => past.some(p => !isOn(p.v) && idsIn(p.v).every(hangs));
function undoLook() {
  if (st.busy()) return; let p = past.pop(); while (p && (isOn(p.v) || !idsIn(p.v).every(hangs))) p = past.pop(); if (!p) { words(); return; } unlock();
  ORDER.forEach((k, i) => { W[k].hold = p.hold[i]; }); N.vibe = p.vibe; N.own = p.own; N.at = null; words(); show_(placesOf(p.v));
}

/* ───────────── building it by hand ─────────────
   What goes on by hand goes on at once and is locked: Spin and the vibes work around it. */
function puton(k, i) {
  if (st.busy() || i < 0) return; unlock();
  wanted([W[k].items[i]]).then(() => { before(); st.swap(() => { W[k].i = i; if (k === "lay") { W.open = opens(cur("lay")); if (cur("lay") && cur("lay") === cur("top")) W.top.i = Math.max(0, TOPS().findIndex(x => x !== cur("lay"))); } if (!W[k].hold) N.snap = k; W[k].hold = true; N.own = true; sensible(); }); note(); words(); });
}
function tray(k) { if (st.busy()) return; if (k && !W[k].items.some(Boolean)) { openDlg(k); return; } N.at = k; words(); if (cur("lay")) st.dress(); }
function step(k, d) { const list = W[k].items, n = list.length, clash = x => x && (k === "lay" && x === cur("top") || k === "top" && x === cur("lay")); if (n < 2) return; let i = W[k].i; do i = mod(i + d, n); while (clash(list[i]) && i !== W[k].i); if (i !== W[k].i) puton(k, i); }
function flip(open) { const l = cur("lay"); if (!opens(l) || st.busy() || W.open === open) return; W.open = open; sw(); st.flip(); words(); }

const oc = $("oc"), ocO = $("ocO"), ocC = $("ocC"); oc.remove();      // Open or Closed belongs to the layer, so it lives with the layer's own controls and never on top of the clothes
function sw() { oc.classList.toggle("shutd", !W.open); ocO.setAttribute("aria-pressed", W.open); ocC.setAttribute("aria-pressed", !W.open); }
ocO.onclick = () => flip(true); ocC.onclick = () => flip(false);
const btn = (cls, t, fn) => { const b = el("button", cls, t); b.type = "button"; b.onclick = fn; return b; };
/* The lock on a piece. Its word stays the same; the padlock closes and the button fills. */
const PADLOCK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path class="un" d="M4.900 8V4a3.100 3.100 0 0 1 6.200 0v.8"/><path class="on" d="M4.900 8V5.300a3.100 3.100 0 0 1 6.200 0V8"/><rect x="2.500" y="7.300" width="11" height="7.700" rx="1.600"/></svg>';
function lockBtn(k) { const b = btn("t lk" + (N.snap === k ? " snap" : ""), null, () => { unlock(); W[k].hold = !W[k].hold; if (W[k].hold) N.snap = k; words(); }); b.innerHTML = PADLOCK; b.append(el("span", null, "Lock")); b.dataset.f = k + "lock"; b.setAttribute("aria-pressed", W[k].hold); b.setAttribute("aria-label", "Lock the " + ONE[k]); return b; }
const lower = n => n.charAt(0).toLowerCase() + n.slice(1).split(",")[0];
function acts(k, x, change) {
  const d = el("div", "do"), add = (t, fn, on, say) => { const b = btn("t", t, fn); b.dataset.f = k + say; if (on != null) b.setAttribute("aria-pressed", on); d.append(b); };
  if (change) add(x ? "Change" : k === "lay" && W.lay.items.length > 1 ? "Add a layer" : "Add one", () => tray(k), null, "change");
  if (W[k].items.length > 1 && (x || W[k].hold)) d.append(lockBtn(k));
  if (k === "sho" && x && x.front && x.front.src) { add("Turn", turn, null, "turn"); d.lastChild.setAttribute("aria-label", "Turn the shoes to the " + (W.front ? "side" : "front")); }
  if (!change && x && dressed() && askable(saved(), k)) add("Ask a friend", () => openShare(saved(), k), null, "ask");
  return d;
}
/* Shoes seen from the side or from the front: one choice for every pair, kept for next time. */
function turn() { if (st.busy()) return; st.swap(() => edit(() => { S.front = !S.front; })); words(); }
/* The left side (on a phone, the row of pictures): what is on, or the tray to choose from. */
function words() {
  sw(); tell(""); const v = vibeNow(), host = $("wear"), f = host.contains(document.activeElement) ? document.activeElement.dataset.f : null, old = $("grid"), scroll = old && old.dataset.k === N.at ? old.scrollTop : null;
  setText($("vibe"), !dressed() ? "Your closet" : N.own || !v ? "Your own" : v.n); $("stage").setAttribute("aria-label", "On now: " + (ORDER.map(k => cur(k) && title(cur(k))).filter(Boolean).join(", ") || "nothing yet"));
  const rows = ORDER.filter(k => k !== "sho" || W.sho.items.length), canOpen = opens(cur("lay")); host.textContent = ""; $("app").classList.toggle("build", !!N.at); host.classList.toggle("four", rows.length > 3); host.classList.toggle("sw", canOpen && !N.at);
  if (!N.at) {
    for (const k of rows) {
      const x = cur(k), r = el("div", "r"), p = btn("pic" + (x ? "" : " none"), null, () => tray(k)), tx = el("div"); p.dataset.f = k + "pic"; p.setAttribute("aria-label", (x ? "Change " + SLOT[k].toLowerCase() + ": " + title(x) : "Add a " + ONE[k]));
      p.append(x ? pic(look(x)) : el("i", null, "+"), el("span", "slot", SLOT[k])); tx.append(el("b", null, x ? title(x) : k === "lay" ? "No layer" : "No " + ONE[k] + " yet"), acts(k, x, true)); r.append(p, tx); if (k === "lay" && canOpen) { r.classList.add("opens"); r.append(oc); } host.append(r);
    }
    if (kept().length > 1) { const b = btn("t loose", "Unlock all", () => { free(); words(); }); b.dataset.f = "free"; host.append(b); }
  } else {
    const k = N.at, x = cur(k), tabs = el("div", "tabs"), grid = el("div"), now = el("div", "now"); tabs.setAttribute("role", "tablist"); grid.id = "grid"; grid.dataset.k = k;
    for (const j of rows) { const b = btn(null, SLOT[j], () => tray(j)); b.setAttribute("role", "tab"); b.setAttribute("aria-selected", j === k); b.dataset.f = "tab" + j; tabs.append(b); } const done = btn("t", "Done", () => tray(null)); done.dataset.f = "done"; tabs.append(done);
    W[k].items.forEach((y, i) => { if (y && (k === "lay" && y === cur("top") || k === "top" && y === cur("lay"))) return; const b = btn("pic" + (y ? "" : " none"), y ? null : "No layer", () => puton(k, i)); if (y) b.append(pic(look(y))); b.dataset.f = k + i; b.setAttribute("aria-label", y ? title(y) : "No layer"); b.setAttribute("aria-pressed", i === W[k].i); grid.append(b); });
    now.append(el("b", null, x ? title(x) : "No layer")); if (k === "lay" && canOpen) { now.classList.add("opens"); now.append(oc); } now.append(acts(k, x, false)); if (k === "lay" && x && !canOpen) now.append(el("p", null, "No zip or buttons all the way down, so it stays closed."));
    if (k === "top" && cur("lay") && !W.open) now.append(el("p", null, "Your " + lower(title(cur("lay"))) + " goes back on when you're done.")); host.append(tabs, grid, now); if (scroll != null) grid.scrollTop = scroll;
  }
  if (f) { const e = host.querySelector('[data-f="' + f + '"]') || host.querySelector("button"); if (e) e.focus({ preventScroll: true }); }
  N.snap = null; wearing(); asked(); $("undo").disabled = !canUndo(); remember(); watch();
}
function wearing() { const w = sameOutfit(S.log[ymd(new Date())], saved()), l = $("log"); setText(l, w ? "Wearing it today" : "Wear it today"); l.setAttribute("aria-pressed", w && dressed()); l.disabled = $("d3").disabled = $("share").disabled = !dressed(); $("next").hidden = !vibes().length; }

/* Room for the outfit. On a phone the controls sit below it, and choosing by hand must not make it jump, so the tray takes the same height. */
let rest = 0;
function size() {
  const wide = innerWidth >= 1024, app = $("app"); if (!wide) { if (!N.at || !rest) { rest = Math.max($("low").offsetHeight, innerHeight > 740 ? 300 : 0); app.style.setProperty("--rest", rest + "px"); } app.style.setProperty("--low", rest + 56 + "px"); }
  st.size(wide ? innerHeight > 740 ? 84 : 64 : 56, wide ? 36 : innerHeight > 740 ? 6 : 20, wide);
}
/* A press on the outfit opens the same choice as Change; a swipe goes straight to the next piece. */
let down = null;
cv.addEventListener("pointermove", e => { if (!down) cv.style.cursor = st.under(e.offsetX, e.offsetY) ? "pointer" : ""; });
cv.addEventListener("pointerdown", e => { if (!e.button) down = { x: e.clientX, y: e.clientY, k: st.under(e.offsetX, e.offsetY) }; });
cv.addEventListener("pointercancel", () => { down = null; });
cv.addEventListener("pointerup", e => { const d = down; down = null; if (!d || !d.k) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (Math.abs(dx) > 40 && Math.abs(dx) > 2 * Math.abs(dy)) step(d.k, dx < 0 ? 1 : -1); else if (Math.hypot(dx, dy) < 10) tray(d.k); });
/* Leaves whatever is on top: a window, then a screen, then the tray. Escape does this, and so does Back on an Android phone while something is open over the outfit. */
function leave() { if (!$("dlg").hidden) leaveDlg(); else if (!$("ed").hidden) closeEdit(); else if (!$("vb").hidden) closeVb(); else if (!$("sh").hidden) closeShare(); else if (!$("fit").hidden) closeFit(); else if (!onOutfit()) view("outfit"); else if (N.at) tray(null); }
let watcher = null; const touch = matchMedia("(pointer:coarse)").matches;
function watch() {
  if (!touch || !window.CloseWatcher) return; const open = boxed() || !!N.at;
  if (open && !watcher) { watcher = new CloseWatcher(); watcher.onclose = () => { watcher = null; leave(); watch(); }; } else if (!open && watcher) { watcher.onclose = null; watcher.destroy(); watcher = null; }
}
addEventListener("keydown", e => {
  const k = e.key, field = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target && e.target.tagName); if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && k.toLowerCase() === "z" && !field && !boxed() && onOutfit()) { e.preventDefault(); undoLook(); return; }
  if (e.metaKey || e.ctrlKey || e.altKey) return; if (k === "Escape") { e.preventDefault(); leave(); return; }
  if (boxed() || !onOutfit()) return; const tag = e.target && e.target.tagName;
  if (k === "ArrowRight" || k === "ArrowLeft") { step(e.shiftKey ? "bot" : N.at || "top", k === "ArrowRight" ? 1 : -1); e.preventDefault(); }
  else if ((k === " " || k === "Spacebar") && tag !== "BUTTON" && tag !== "INPUT") { e.preventDefault(); spin(); }
});
$("spin").onclick = () => spin(); $("undo").onclick = undoLook; $("next").onclick = nextVibe;

/* ───────────── closet and pairs ───────────── */
const counts = () => { const per = {}, pair = {}; for (const k in S.log) { const v = S.log[k]; for (const id of new Set(idsIn(v))) per[id] = (per[id] || 0) + 1; pair[v[0] + "|" + v[1]] = (pair[v[0] + "|" + v[1]] || 0) + 1; } return { per, pair }; };
const times = n => n ? n === 1 ? "Worn once" : n === 2 ? "Worn twice" : "Worn " + n + " times" : "Not worn yet";
const lastWorn = id => { const k = Object.keys(S.log).filter(k => idsIn(S.log[k]).includes(id)).sort().pop(); if (!k) return ""; const [, m, d] = k.split("-").map(Number); return k === ymd(new Date()) ? ", today" : ", last on " + d + " " + MO[m - 1]; };
const pic = it => { const im = new Image(); im.alt = ""; im.loading = "lazy"; im.draggable = false; im.src = it.src; return im; };
const mapEl = $("map"); let cells = [], rowLabels = [], headEls = [];
function buildMap() {
  mapEl.textContent = ""; cells = []; rowLabels = []; headEls = []; const NB = BOTS().length;
  if (!TOPS().length || !NB) { mapEl.style.gridTemplateColumns = "1fr"; mapEl.append(el("p", null, "Add at least one top and one bottom to see your pairs.")); return; }
  mapEl.style.gridTemplateColumns = (innerWidth < 1024 ? "48px" : "250px") + " repeat(" + NB + ",minmax(18px,1fr))"; mapEl.append(el("span"));
  BOTS().forEach(b => { const h = el("span", "h"); h.append(pic(b), el("span", null, title(b))); mapEl.append(h); headEls.push(h); });
  TOPS().forEach((t, ti) => { const r = el("span", "r"); r.append(pic(t), el("span", null, title(t))); mapEl.append(r); rowLabels.push(r); cells.push([]);
    BOTS().forEach((b, bi) => { const c = el("button", "c"); c.type = "button"; c.dataset.t = ti; c.dataset.b = bi; c.style.setProperty("--a", t.tone); c.style.setProperty("--b", b.tone); c.append(el("i"), el("b")); mapEl.append(c); cells[ti].push(c); }); });
}
mapEl.addEventListener("click", e => {
  const c = e.target.closest(".c"); if (!c || st.busy()) return; unlock(); view("outfit"); before(); N.at = null; N.own = true; const t = +c.dataset.t, l = cur("lay") === TOPS()[t] ? 0 : W.lay.i; W.top.hold = W.bot.hold = true; if (l !== W.lay.i) W.lay.hold = false;
  show_({ t, b: +c.dataset.b, l, s: W.sho.i, open: W.open && l > 0 });
});

const partsEl = $("parts"); let partRows = {};
function buildParts() {
  partsEl.textContent = ""; partRows = {}; const all = { lay: W.lay.items.filter(x => x && x.k === "lay"), top: TOPS(), bot: BOTS(), sho: W.sho.items };
  for (const [k, head] of [["lay", "Layers"], ["top", "Tops"], ["bot", "Bottoms"], ["sho", "Shoes"]]) {
    partsEl.append(el("h3", null, head)); if (!all[k].length) { const li = el("li", "empty"); li.append(btn("lnk", "Add a " + ONE[k], () => openDlg(k))); partsEl.append(li); }
    for (const it of all[k]) {
      const li = el("li"), pw = el("span", "pw"), row = el("div", "row"), b = btn("pr", null, () => { view("outfit"); N.at = null; puton(k, place(k, it.id)); }); b.append(pic(it), el("span", "pn", title(it)), pw);
      const act = (cls, t) => { const x = el("button", cls, t); x.type = "button"; x.dataset.id = it.id; x.setAttribute("aria-label", t + " " + title(it)); row.append(x); }; act("ed", "Edit"); act("rm", "Remove"); li.append(b, row); partsEl.append(li); partRows[it.id] = pw;
    }
  }
  const sm = $("samples"); sm.textContent = ""; const shown = [...BY.values()].filter(x => x.demo && Object.values(all).some(a => a.includes(x))).length, link = (t, fn) => btn("lnk", t, fn);
  if (shown) sm.append("These sample clothes came with the app. You can ", link("clear all " + shown + " samples", () => { let h; edit(() => { h = S.hidden; S.hidden = DEMO.map(x => x.id); }); toast("Samples cleared. Add your own from a photo.", "Undo", () => edit(() => { S.hidden = h; })); }), ".");
  if (shown < DEMO.length) { if (shown) sm.append(" "); sm.append(link("Bring back the " + (DEMO.length - shown) + " removed", () => edit(() => { S.hidden = []; })), "."); }
  storeNote();
}
let askT = 0;
partsEl.addEventListener("click", e => {
  const x = e.target.closest(".rm"), d = e.target.closest(".ed"); if (d) openEdit(d.dataset.id); if (!x) return;
  if (!x.classList.contains("ask")) { partsEl.querySelectorAll(".rm.ask").forEach(o => { o.classList.remove("ask"); o.textContent = "Remove"; }); x.classList.add("ask"); x.textContent = "Remove for good?"; clearTimeout(askT); askT = setTimeout(() => { x.classList.remove("ask"); x.textContent = "Remove"; }, 3500); return; }
  clearTimeout(askT); removePiece(x.dataset.id);
});
const many = (n, one, more) => n + " " + (n === 1 ? one : more || one + "s");
function renderAll() {
  words(); const { per, pair } = counts(), T = TOPS(), B = BOTS();
  setText($("cStat"), [[W.lay.items.filter(x => x && x.k === "lay").length, "layer"], [T.length, "top"], [B.length, "bottom"]].map(a => many(...a)).join(", ") + ", " + many(W.sho.items.length, "pair of shoes", "pairs of shoes"));
  let n = 0; for (const t of T) for (const b of B) if (pair[t.id + "|" + b.id]) n++; setText($("mStat"), "You've worn " + n + " of " + T.length * B.length + " pairs. Dark squares show how many times.");
  cells.forEach((row, t) => row.forEach((c, b) => { const k = pair[T[t].id + "|" + B[b].id] || 0; c.className = "c" + (t === W.top.i && b === W.bot.i ? " cur" : "") + (k ? " worn" : ""); c.title = title(T[t]) + " with " + title(B[b]) + ". " + times(k); c.setAttribute("aria-label", c.title); setText(c.lastChild, k ? String(k) : ""); }));
  rowLabels.forEach((r, i) => r.classList.toggle("on", i === W.top.i)); headEls.forEach((h, i) => h.classList.toggle("on", i === W.bot.i));
  for (const id in partRows) setText(partRows[id], times(per[id]) + lastWorn(id));
  if (!$("vWeek").hidden) week(); if (!$("fit").hidden) renderFit();
}

/* ───────────── actions ───────────── */
let toastT = 0;
function toast(m, label, act) {
  const t = $("toast"); t.textContent = m; t.classList.toggle("act", !!act);
  if (act) { const b = el("button", null, label); b.type = "button"; b.onclick = () => { t.classList.remove("on"); act(); }; t.append(b); }
  t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), act ? 7000 : 2800);
}
function removePiece(id) {
  const it = BY.get(id); if (!it) return;
  if (!it.demo) for (const k of photosOf(it)) { idb.del(k).catch(() => { }); dropPhoto(k); }
  edit(() => { if (it.demo) S.hidden = cleanIds([...S.hidden, id]); else { S.own = S.own.filter(x => x.id !== id); delete S.facts[id]; } }); toast(title(it) + " removed");
}
const dayName = (day, cap) => { const now = new Date(); if (day === ymd(now)) return cap ? "Today" : "today"; if (day === ymd(addDays(now, -1))) return cap ? "Yesterday" : "yesterday"; const [y, m, d] = day.split("-").map(Number); return DAYS[new Date(y, m - 1, d).getDay()]; };
const setDay = (day, v) => edit(() => { if (v) S.log[day] = v; else delete S.log[day]; });
function logDay(day, v) { let was; edit(() => { was = S.log[day]; S.log[day] = v; }); toast((was && !sameOutfit(was, v) ? "Replaced the outfit for " : "Logged for ") + dayName(day), "Undo", () => setDay(day, was)); }
function clearDay(day) { let was; edit(() => { was = S.log[day]; delete S.log[day]; }); if (was) toast("Cleared " + dayName(day), "Undo", () => setDay(day, was)); }
$("log").onclick = () => { unlock(); if (!dressed() || st.busy()) return; const day = ymd(new Date()), v = saved(); if (sameOutfit(S.log[day], v)) clearDay(day); else logDay(day, v); };
$("d3").onclick = () => { unlock(); if (!st.busy()) openFit(); };
const sndShow = () => { $("snd").textContent = S.sound ? "Turn sound off" : "Turn sound on"; };
$("snd").onclick = () => { const on = !S.sound; edit(() => { S.sound = on; }); if (S.sound) { unlock(); tick("top"); } };
sndShow();
const VIEWS = { closet: "vCloset", pairs: "vPairs", book: "vBook", week: "vWeek" };
function view(name) { document.querySelectorAll("nav button").forEach(b => b.setAttribute("aria-pressed", b.dataset.view === name || b.dataset.view === "outfit" && (name === "book" || name === "week"))); for (const v in VIEWS) $(VIEWS[v]).hidden = v !== name; cover(); trail(name); }
/* What lies behind an open screen or window cannot be pressed or reached with the keyboard. */
const onOutfit = () => [...Object.values(VIEWS), "fit"].every(id => $(id).hidden), boxed = () => ["dlg", "ed", "vb", "sh"].some(id => !$(id).hidden);
function cover() { const box = boxed(); for (const id of ["fit", ...Object.values(VIEWS)]) $(id).inert = box; $("head").inert = box || !$("vBook").hidden || !$("vWeek").hidden; $("stage").inert = $("low").inert = box || !onOutfit(); watch(); }
/* Each screen has an address, so Back returns to the outfit instead of leaving, and a reload stays where it was. Only the outfit and one screen are ever in the history. */
const AT = { closet: ["#closet", "Closet"], pairs: ["#pairs", "Pairs"], book: ["#vibes", "Vibes"], week: ["#week", "Your week"], fit: ["#3d", "In 3D"] }; let at_ = "outfit", going = false, moving = false;
function trail(name) {
  at_ = name; const [h, t] = AT[name] || ["", ""]; document.title = t ? t + " – Almira" : "Almira"; if (going || moving || location.hash === h) return;
  if (h) { if (location.hash) history.replaceState(history.state, "", h); else history.pushState({ in: true }, "", h); } else if (history.state && history.state.in) { going = true; history.back(); } else history.replaceState(null, "", location.pathname + location.search);
}
function goTo(name) {
  if (name === at_) return; moving = true; if (!$("fit").hidden) closeFit(); if (name === "book" || name === "week" || name === "fit") { view("outfit"); $({ book: "all", week: "week", fit: "d3" }[name]).onclick(); } else view(name); moving = false; trail(at_);
}
const fromAddress = () => Object.keys(AT).find(k => AT[k][0] === location.hash) || "outfit";
addEventListener("popstate", () => { if (going) { going = false; trail(at_); return; } if (boxed()) { leave(); trail(at_); return; } goTo(fromAddress()); });
document.querySelector("nav").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { closeFit(); view(b.dataset.view); } });
$("home").onclick = () => { closeFit(); view("outfit"); if (N.at) tray(null); };
document.querySelectorAll(".shut").forEach(b => { b.onclick = () => { const id = $("vBook").hidden ? "week" : "all"; view("outfit"); $(id).focus({ preventScroll: true }); }; });

/* ───────────── a row of outfits on one waistline: the lookbook and the week ───────────── */
function hang(o) {
  const c = el("canvas"); if (!o) return c;
  wanted([o.top, o.bot, o.lay, o.sho]).then(() => requestAnimationFrame(() => {
    const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight, f = x => x && pics[x.id] ? shape(x) : null, p = { top: f(o.top), bot: f(o.bot), lay: f(o.lay), sho: f(look(o.sho)) }; if (!w || !p.top && !p.bot) return; c.width = w * d; c.height = h * d;
    const e = extent(p, pics), all = W.sho.items.length ? 2.16 : 2.12, U = Math.min(w / .82, h / all), k = Math.min(1, (w - 14) / ((e.x1 - e.x0) * U)); draw(c.getContext("2d"), p, pics, { x: (w / 2 - (e.x0 + e.x1) / 2 * U * k) * d, y: h * 1.04 / all * d, U: U * k * d, open: o.open ? 1 : 0 });
  })); return c;
}
let bookRun = 0, editing = false;                           // opening the lookbook draws new looks; renaming a vibe while it is open does not
function openBook(fresh) {
  if (!dressed()) { spin(); return; } if (fresh === true || $("vBook").hidden) bookRun = Math.floor(Math.random() * 2 ** 31); const all = vibes(), c = closet(), P = hung(), stuck = full() && kept().length > 0; if (stuck) for (const k of ["top", "bot", "lay", "sho"]) if (c[k]) c[k].hold = false;
  const looks = lookbook({ ...c, raters: raters(P), looks: list => looksOf(list, P), rnd: seeded(bookRun) }), host = $("looks"), mine = onScreen(); host.textContent = "";
  $("bookP").textContent = editing ? "Add the outfit you have on to a vibe, and Spin finds more like it." : stuck ? "Everything is locked, so these start fresh." : kept().length ? "Built around what you locked." : ""; $("bkEdit").textContent = editing ? "Done editing" : "Edit"; $("mix").hidden = editing; $("vBook").classList.toggle("editing", editing);
  all.forEach((v, i) => {
    const o = looks[i], li = el("li"), b = btn(null, null, () => { unlock(); view("outfit"); before(); choose(v.id); words(); if (o) show_(o); }); b.setAttribute("aria-pressed", !N.own && N.vibe === v.id); b.disabled = editing; b.append(hang(o && got(o)), el("b", null, v.n)); li.append(b);
    if (editing) {
      const row = el("div", "do"), act = (t, fn, on) => { const x = btn("t", t, fn); x.setAttribute("aria-label", t + ": " + v.n); if (on != null) x.setAttribute("aria-pressed", on); row.append(x); }, has = v.like.some(y => sameOutfit(y.o, mine.o));
      act(has ? "Added" : "Add outfit", () => { const was = S.vibes; setVibes(a => a.map(y => y.id !== v.id ? y : { ...y, like: has ? y.like.filter(z => !sameOutfit(z.o, mine.o)) : [...y.like, mine] })); openBook(); toast((has ? "Taken out of " : "Added to ") + v.n, "Undo", () => putVibes(was)); }, has);
      act("Rename", () => openVb(v.id)); act("Remove", () => { const was = S.vibes; setVibes(a => a.filter(x => x.id !== v.id)); if (N.vibe === v.id) N.own = true; openBook(); words(); toast(v.n + " removed", "Undo", () => putVibes(was)); }); li.append(row);
    } host.append(li);
  });
  const gone = startVibes().filter(v => !all.some(x => x.id === v.id)), foot = $("bookN"); foot.textContent = ""; if (editing) foot.append(btn("t", "New vibe from this outfit", () => openVb()));
  if (gone.length && (editing || !all.length)) foot.append(btn("t", "Bring back " + gone.map(v => v.n).join(", "), () => { setVibes(a => [...a, ...gone]); openBook(); words(); }));
  if ($("vBook").hidden) { view("book"); $("vBook").scrollTop = 0; $("vBook").querySelector(".shut").focus({ preventScroll: true }); }
}
$("all").onclick = () => { if (st.busy()) return; editing = false; openBook(true); }; $("mix").onclick = () => openBook(true); $("bkEdit").onclick = () => { editing = !editing; openBook(); };
function week() {
  const host = $("days"), now = new Date(), on = saved(), at = host.contains(document.activeElement) && document.activeElement.dataset.f; host.textContent = "";
  for (let j = 6; j >= 0; j--) {
    const day = ymd(addDays(now, -j)), v = S.log[day], same = !!v && sameOutfit(v, on), li = el("li"), b = btn(v ? null : "none", null, () => { unlock(); if (same) clearDay(day); else if (on) logDay(day, on); }); b.dataset.f = day; b.disabled = !on && !v; b.setAttribute("aria-pressed", same); b.setAttribute("aria-label", dayName(day, true) + (v ? ": " + idsIn(v).map(i => BY.get(i) ? title(BY.get(i)) : "a removed piece").join(", ") : ": nothing logged"));
    b.append(hang(v && asPieces(v)), el("b", null, dayName(day, true))); li.append(b); const row = el("div", "do"); if (v && !same) { const p = btn("t", "Put it on", () => { unlock(); view("outfit"); bring(v); }); p.setAttribute("aria-label", "Put on the outfit from " + dayName(day)); row.append(p); }
    if (v && asPieces(v).top && asPieces(v).bot) { const s = btn("t", "Share", () => openShare(v, null, true)); s.setAttribute("aria-label", "Share the outfit from " + dayName(day)); row.append(s); } if (row.firstChild) li.append(row); host.append(li);
  }
  if (at) { const e = host.querySelector('[data-f="' + at + '"]'); if (e) e.focus({ preventScroll: true }); }
}
$("week").onclick = () => { if (st.busy()) return; week(); view("week"); week(); $("vWeek").scrollTop = 0; $("vWeek").querySelector(".shut").focus({ preventScroll: true }); };
/* A saved outfit back on: pieces that have left the closet stay as they are. */
const placesOf = v => { const l = v[2] && v[2][0], or = (i, d) => i < 0 ? d : i, li = l ? or(place("lay", l[0]), 0) : 0; return { t: or(place("top", v[0]), W.top.i), b: or(place("bot", v[1]), W.bot.i), l: li, s: v[3] ? or(place("sho", v[3]), W.sho.i) : W.sho.i, open: !!(li && l[1] && opens(W.lay.items[li])) }; };
function bring(v) { if (st.busy()) return; before(); free(); N.at = null; N.own = true; words(); show_(placesOf(v)); }

/* ───────────── sharing: a question for a friend, or the outfit itself ─────────────
   The picture is ready before anything is pressed: browsers open their share menu only straight after a press. */
const SH = { v: null, mode: "ask", k: "sho", ids: [], order: [], run: 0, file: null, back: null };
const SAYS = { ask: "Your friend just answers with a letter.", show: "Every piece on its own, so people can see what you have on." };
/* What could go in one place of an outfit: never the piece that is already on as its top or its layer. */
const fits = (v, k) => { const no = k === "lay" ? v[0] : k === "top" ? ((v[2] || [])[0] || [])[0] : null; return W[k].items.filter(x => x && x.src && x.id !== no); }, askable = (v, k) => !!v && fits(v, k).length > 1;
const inPlace = (v, k) => k === "top" ? v[0] : k === "bot" ? v[1] : k === "lay" ? ((v[2] || [])[0] || [])[0] : v[3];
/* The piece that is on, and two that also go with the rest. What is made to go over something rarely goes under a layer. */
function suggest(v, k) {
  const list = fits(v, k), P = hung(), at = placesOf(v), slot = { top: "t", bot: "b", lay: "l", sho: "s" }[k], looks = list.map(x => ({ ...at, l: at.l || null, s: W.sho.items.length ? at.s : null, [slot]: place(k, x.id), ...(k === "lay" && { open: opens(x) }) })), one = !N.own && vibeNow();
  const rates = (one ? [rater(one, P, vibes())] : raters(P)).map(r => r(looks)), score = list.map((_, i) => rates.reduce((n, r) => n + r[i] / Math.max(1e-9, ...r), 0)), all = list.map((x, i) => { const { L, a, b } = worn(x); return { id: x.id, score: score[i] * (k === "top" && at.l && facts(x).over ? .1 : 1), L, a, b }; }), on = all.find(x => x.id === inPlace(v, k));
  return [on, ...rivals(all, on, on ? 2 : 3)].filter(Boolean).map(x => x.id);
}
const address = () => /\.[a-z]{2,}$/i.test(location.hostname) ? (location.host + location.pathname).replace(/index\.html$/, "").replace(/\/+$/, "") : "";
const shMsg = (t, warn) => { setText($("shM"), t || ""); $("shM").classList.toggle("warn", !!warn); };
const canSend = f => { try { return !!navigator.share && navigator.canShare({ files: [f] }); } catch (e) { return false; } }, canCopy = () => !!(navigator.clipboard && navigator.clipboard.write && window.ClipboardItem);
function shReady(file) { SH.file = file; for (const id of ["shGo", "shCopy", "shSave"]) $(id).disabled = !file; }
async function drawShare() {
  const me = ++SH.run, ask = SH.mode === "ask"; shReady(null); if (ask && SH.ids.length < 2) { shMsg("Pick one more."); return; } shMsg("");
  const p = asPieces(SH.v), list = ask ? SH.ids.map(id => look(BY.get(id))) : [], why = $("shWhy").value.trim(), at = address(); await wanted([p.top, p.bot, p.lay, p.sho, ...list]); if (document.fonts) await Promise.all(["650 expanded 92px Mona", "500 44px Mona"].map(f => document.fonts.load(f))).catch(() => { }); if (me !== SH.run) return;
  try {
    const f = x => x && pics[x.id] ? shape(x) : null, o = { top: f(p.top), bot: f(p.bot), lay: f(p.lay), sho: f(look(p.sho)), open: p.open }, c = ask ? askPicture(o, SH.k, list, pics, { why, at }) : laidPicture(o, pics, { at }), b = await toBlob(c, "image/png"); if (me !== SH.run) return;
    const im = $("shP"), old = im.src; im.src = URL.createObjectURL(b); if (old) URL.revokeObjectURL(old); im.alt = ask ? WHICH[SH.k] + " " + SH.ids.map((id, i) => LETTERS[i] + ": " + title(BY.get(id))).join(", ") : "The outfit: " + ORDER.map(k => p[k] && title(p[k])).filter(Boolean).join(", ");
    shReady(new File([b], "almira-" + (ask ? "question" : "outfit") + ".png", { type: "image/png" })); $("shGo").hidden = !canSend(SH.file); $("shCopy").hidden = !canCopy(); $("shCopy").classList.toggle("pri", $("shGo").hidden); $("shSave").classList.toggle("pri", $("shGo").hidden && $("shCopy").hidden);
  } catch (e) { if (me === SH.run) shMsg("That picture could not be made.", true); }
}
function shPieces() {
  const host = $("shIds"), f = host.contains(document.activeElement) && document.activeElement.dataset.id; host.textContent = "";
  for (const id of SH.order) { const x = BY.get(id), i = SH.ids.indexOf(id), b = btn("pic", null, () => { if (i >= 0) SH.ids.splice(i, 1); else SH.ids.splice(2, 1, id); shPieces(); drawShare(); }); b.dataset.id = id; b.append(pic(look(x))); if (i >= 0) b.append(el("i", null, LETTERS[i])); b.setAttribute("aria-pressed", i >= 0); b.setAttribute("aria-label", title(x) + (i >= 0 ? ", " + LETTERS[i] : "")); host.append(b); }
  if (f) { const e = host.querySelector('[data-id="' + f + '"]'); if (e) e.focus({ preventScroll: true }); }
}
function shKind(k) { SH.k = k; SH.ids = suggest(SH.v, k); SH.order = [...SH.ids, ...fits(SH.v, k).map(x => x.id).filter(id => !SH.ids.includes(id))]; document.querySelector("#shK input[value=" + k + "]").checked = true; $("shIds").scrollTop = 0; shPieces(); }
function shMode(m) { SH.mode = m; document.querySelector("#shF input[name=shm][value=" + m + "]").checked = true; $("shAsk").hidden = m !== "ask"; setText($("shS"), SAYS[m]); drawShare(); }
/* v: a saved outfit. k: the piece in doubt, if one is. past: this one has been worn, so there is nothing left to ask. */
function openShare(v, k, past) {
  if (!v || st.busy()) return; const some = past ? [] : ORDER.filter(j => askable(v, j)); SH.v = v; SH.back = document.activeElement; $("toast").classList.remove("on"); $("shWhy").value = ""; $("shModes").hidden = !some.length; SH.order = [];
  document.querySelectorAll("#shK input").forEach(i => { i.parentNode.hidden = !some.includes(i.value); }); if (some.length) shKind(some.includes(k) ? k : some.includes("sho") ? "sho" : some[0]);
  $("sh").hidden = false; cover(); shMode(some.length ? "ask" : "show"); (some.length ? document.querySelector("#shF input[name=shm]:checked") : $("shX")).focus({ preventScroll: true });
}
function closeShare() { SH.run++; shReady(null); $("sh").hidden = true; const im = $("shP"); if (im.src) URL.revokeObjectURL(im.src); im.removeAttribute("src"); im.alt = ""; cover(); const b = SH.back; (b && b.isConnected ? b : $("share")).focus({ preventScroll: true }); }
/* A question that went out waits on the Outfit screen until there is an answer. */
function gone(t) {
  if (SH.mode !== "ask") { if (t) shMsg(t); else closeShare(); return; } const q = { k: SH.k, ids: [...SH.ids], o: SH.v, why: $("shWhy").value.trim() }; closeShare(); edit(() => { S.ask = q; }); toast((t ? t + " " : "") + "Your question waits here for the answer.");
}
$("shGo").onclick = () => { const f = SH.file; if (!f) return; navigator.share({ files: [f], ...(SH.mode === "ask" && { text: askWords(SH.k, SH.ids.length, $("shWhy").value.trim()) }) }).then(() => gone(), e => { if (!e || e.name !== "AbortError") shMsg("The share menu did not open. Copy or save the picture instead.", true); }); };
$("shCopy").onclick = () => { const f = SH.file; if (f) navigator.clipboard.write([new ClipboardItem({ "image/png": f })]).then(() => gone("Copied. Paste it in a chat."), () => shMsg("The picture could not be copied. Save it instead.", true)); };
$("shSave").onclick = () => { const f = SH.file; if (!f) return; const a = el("a"), u = URL.createObjectURL(f); a.href = u; a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); gone("Saved. Look in your downloads."); };
$("shF").addEventListener("change", e => { if (e.target.name === "shm") shMode(e.target.value); else if (e.target.name === "shk") { shKind(e.target.value); drawShare(); } });
let whyT = 0; $("shWhy").addEventListener("input", () => { shReady(null); clearTimeout(whyT); whyT = setTimeout(() => { if (!$("sh").hidden) drawShare(); }, 200); }); $("shF").addEventListener("submit", e => e.preventDefault());
$("shX").onclick = closeShare; $("sh").addEventListener("pointerdown", e => { if (e.target === $("sh")) closeShare(); }); $("share").onclick = () => { unlock(); openShare(saved()); };
/* The open question. Pressing the letter a friend gave puts the outfit it was about back on, with that piece. */
function asked() {
  const q = S.ask, host = $("asked"), was = host.hidden, left = q ? q.ids.filter(id => { const x = BY.get(id); return x && x.src && place(q.k, id) >= 0; }) : []; host.hidden = !left.length || !dressed(); host.textContent = "";
  if (!host.hidden) { const top = el("div", "qh"), row = el("div", "qs"), no = btn("t", "Forget it", () => { edit(() => { S.ask = null; }); toast("Question dropped", "Undo", () => edit(() => { S.ask = q; })); }); top.append(el("b", null, WHICH[q.k]), el("span", null, "What did they say?"), no); for (const id of left) { const x = BY.get(id), l = LETTERS[q.ids.indexOf(id)], b = btn("pic", null, () => answer(id)); b.append(pic(look(x)), el("i", null, l)); b.setAttribute("aria-label", "They said " + l + ": " + title(x)); row.append(b); } host.append(top, row); }
  if (was !== host.hidden) size();
}
function answer(id) {
  const q = S.ask, before = saved(), x = BY.get(id); if (!q || !x || st.busy()) return; unlock(); edit(() => { S.ask = null; }); bring(id === inPlace(q.o, q.k) ? q.o : withPiece(q.o, q.k, id, opens(x)));      // the piece that was on goes back as it was, open or closed
  W[q.k].hold = true;
  toast("Put on: " + title(x), "Undo", () => { if (st.busy()) return; edit(() => { S.ask = q; }); if (before) bring(before); });
}

/* ───────────── vibes: naming them, and starting a new one from the outfit on screen ───────────── */
function putVibes(v) { edit(() => { S.vibes = v; }); if (!$("vBook").hidden) openBook(); }
function setVibes(change) { edit(() => { S.vibes = change(JSON.parse(JSON.stringify(vibes()))); }); }
let vbId = null, vbBack = null;
const onScreen = () => dressed() ? { o: saved(), d: describe({ top: worn(cur("top")), bot: worn(cur("bot")), lay: cur("lay") && worn(cur("lay")), open: W.open, sho: cur("sho") && worn(cur("sho")) }) } : null;
function openVb(id) {
  vbId = id || null; vbBack = document.activeElement; const v = vibes().find(x => x.id === id); if (!v && !dressed()) return;
  $("vbT").textContent = v ? "Rename " + v.n : "Start a new vibe"; $("vbP").textContent = v ? "" : "Spin will find more outfits like the one you have on."; $("vbS").textContent = v ? "Save" : "Add"; $("vbM").textContent = ""; $("vbN").value = v ? v.n : ""; $("vb").hidden = false; cover(); $("vbN").focus(); $("vbN").select();
}
function closeVb() { $("vb").hidden = true; cover(); if (vbBack && vbBack.isConnected) vbBack.focus({ preventScroll: true }); else if (!$("vBook").hidden) $("bkEdit").focus({ preventScroll: true }); }
$("vbF").addEventListener("submit", e => {
  e.preventDefault(); const n = $("vbN").value.trim().slice(0, 24), was = S.vibes, id = vbId; if (!n) { $("vbM").textContent = "Give it a name first."; return; }
  if (vibes().some(v => v.id !== id && v.n.toLowerCase() === n.toLowerCase())) { $("vbM").textContent = "You already have a vibe called " + n + "."; return; }
  if (id) setVibes(a => a.map(v => v.id === id ? { ...v, n } : v)); else { const shown = onScreen(), v = { id: "v-" + (Math.random().toString(36) + "000000").slice(2, 10), n, like: [shown] }; setVibes(a => [...a, v]); N.vibe = v.id; N.own = false; been.push(v.id); }
  closeVb(); if (!$("vBook").hidden) openBook(); words(); toast(id ? "Renamed to " + n : n + " is ready. Spin finds more like this.", "Undo", () => { putVibes(was); words(); });
});
$("vbX").onclick = closeVb; $("vb").addEventListener("pointerdown", e => { if (e.target === $("vb")) closeVb(); });

/* ───────────── what a piece is: one tap for the kind, the rest filled in from it ───────────── */
const DETAILS = [["fit", "Fit", [[1, "Slim"], [2, "Regular"], [3, "Loose"]]], ["dress", "Dressiness", [[1, "Casual"], [2, "Smart casual"], [3, "Smart"]]], ["weight", "Weight", [[1, "Light"], [2, "Medium"], [3, "Heavy"]]], ["pat", "Pattern", [[0, "Plain"], [1, "Fine"], [2, "Bold"]]]];
/* The photo with four dots on it: where a layer opens. Almira guesses; a dragged dot is remembered. */
function lineBox(host) {
  const box = el("div", "where"), c = el("canvas"), svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), path = document.createElementNS("http://www.w3.org/2000/svg", "path"); let line = null, front = false, moved = false; svg.setAttribute("viewBox", "0 0 100 100"); svg.setAttribute("preserveAspectRatio", "none"); svg.append(path); box.append(c, svg);
  const show = () => { const [a, b, d, e, m, n, h, i] = line; path.setAttribute("d", "M" + a + " " + b + "L" + m + " " + n + "L" + d + " " + e + (front ? "M" + m + " " + n + "L" + h + " " + i : "")); dots.forEach((x, j) => { x.style.left = line[j * 2] + "%"; x.style.top = line[j * 2 + 1] + "%"; x.hidden = j === 3 && !front; }); };
  const put = (j, x, y) => { line[j * 2] = Math.max(0, Math.min(100, x)); line[j * 2 + 1] = Math.max(0, Math.min(100, y)); moved = true; show(); };
  const dots = ["Left end of the collar", "Right end of the collar", "Where the two sides meet", "Front line at the hem"].map((n, j) => {
    const b = el("button", "dot"); b.type = "button"; b.setAttribute("aria-label", n + ". Move with the arrow keys"); box.append(b);
    b.addEventListener("pointerdown", e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.focus({ preventScroll: true }); }); b.addEventListener("pointermove", e => { if (!b.hasPointerCapture(e.pointerId)) return; const r = box.getBoundingClientRect(); put(j, (e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100); });
    b.addEventListener("keydown", e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); put(j, line[j * 2] + d[0], line[j * 2 + 1] + d[1]); }); return b;
  });
  host.append(box);
  return { clear() { moved = false; line = null; }, set(img, l, opens) { const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, k = Math.min(1, 480 / Math.max(w, h)); c.width = w * k; c.height = h * k; c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); if (!moved) line = [...l]; front = opens; show(); }, opens(v) { front = v; if (line) show(); }, get: () => moved ? line : null };
}
function pieceForm(host, name) {
  let type = null, photo = null; const input = (kind, group, value, text) => { const l = el("label"), i = el("input"); i.type = kind; i.name = name + group; i.value = value; l.append(i, el("span", null, text)); return l; };
  const kinds = el("fieldset"), chips = el("div", "chips"), more = el("details"), sum = el("summary"), read = g => { const i = host.querySelector("input[name=" + name + g + "]:checked"); return i && i.value; }, tick = g => host.querySelector("input[name=" + name + g + "]");
  const layer = el("fieldset"), both = el("div", "chips"), over = input("checkbox", "over", 1, "Also works as a layer"), open = input("checkbox", "open", 1, "Opens all the way down"), spot = el("div", "spot"), hint = el("p", null, "Drag the dots if they are off the collar or the front.");
  kinds.append(el("legend", null, "What is it?"), chips); both.append(over, open); layer.append(el("legend", null, "As a layer"), both, spot); const where = lineBox(spot); spot.append(hint); more.append(sum);
  for (const [g, label, opts] of DETAILS) { const f = el("fieldset"), seg = el("div", "seg"); f.dataset.g = g; f.append(el("legend", null, label)); opts.forEach(o => seg.append(input("radio", g, ...o))); f.append(seg); more.append(f); }
  host.append(kinds, layer, more);
  const put = (g, v) => { const i = host.querySelector("input[name=" + name + g + '][value="' + v + '"]'); if (i) i.checked = true; };
  const say = () => { sum.textContent = DETAILS.filter(d => d[0] !== "fit" || type !== "sho").map(([g, , opts]) => { const t = (opts.find(o => String(o[0]) === read(g)) || opts[1])[1]; return t + (g === "fit" ? " fit" : g === "weight" ? " weight" : g === "pat" && t !== "Plain" ? " pattern" : ""); }).join(", ").toLowerCase().replace(/^./, c => c.toUpperCase()); };
  const usual = f => { for (const g of ["fit", "dress", "weight"]) put(g, f[g]); say(); }, isLayer = () => type === "lay" || type === "top" && tick("over").checked;
  const layers = () => { layer.hidden = type !== "top" && type !== "lay"; over.hidden = type === "lay"; open.hidden = !isLayer(); spot.hidden = !isLayer() || !photo; where.opens(tick("open").checked); };
  host.addEventListener("change", e => { const g = e.target.name.slice(name.length); if (g === "kind") { usual(KINDS[type][e.target.value]); tick("open").checked = !!KINDS[type][e.target.value].open; } else say(); layers(); });
  return {
    set(k, f) { type = k; chips.textContent = ""; for (const id in KINDS[k]) chips.append(input("radio", "kind", id, KINDS[k][id].n)); const v = f || factsOf({ k }); put("kind", KINDS[k][v.kind] ? v.kind : "other"); put("pat", v.pat); usual(v); tick("over").checked = !!v.over; tick("open").checked = f ? !!v.open : k === "lay"; more.open = false; more.querySelector("[data-g=fit]").hidden = k === "sho"; layers(); },
    /* The photo to put the dots on. line: where they start. */
    photo(img, line) { photo = img; where.set(img, line, tick("open").checked); layers(); }, fresh() { photo = null; where.clear(); },
    get: () => ({ kind: read("kind"), fit: +read("fit"), dress: +read("dress"), weight: +read("weight"), pat: +read("pat"), ...(type === "top" && { over: tick("over").checked }), ...(isLayer() && { open: tick("open").checked }), ...(isLayer() && where.get() && { line: where.get() }) })
  };
}
const addForm = pieceForm($("dKind"), "a"), edForm = pieceForm($("eKind"), "e");

/* ───────────── adding a piece from a photo ───────────── */
const D = { queue: [], src: null, res: null, raf: 0, added: 0, busy: false, said: null }, PRE = { top: "TP-", bot: "BT-", lay: "LY-", sho: "SH-" };      // said: the kind Rev chose, which a guess must not undo
const TIP = { top: "Lay it flat on a plain floor, bed or wall and take the photo from above.", lay: "Zip or button it up, lay it flat on a plain floor or bed and take the photo from above. Almira opens it for you.", sho: "Stand the pair on a plain floor and take the photo from the side, a little above. Edit lets you add a front view later." }; TIP.bot = TIP.top;
const kindOf = () => (document.querySelector('#dlgF input[name=kind]:checked') || {}).value, setKind = k => { document.querySelectorAll('#dlgF input[name=kind]').forEach(r => { r.checked = r.value === k; }); tip(); }, keepOf = () => document.querySelector('#dlgF input[name=cut]:checked').value === "keep";
const tip = () => setText($("dlgP"), TIP[kindOf() || "top"] + " The background is cut away here in your browser.");
function nextCode(kind) { const used = new Set([...BY.values()].map(x => x.c)); let n = S.own.filter(x => x.k === kind).length + 1; while (used.has(PRE[kind] + pad(n))) n++; return PRE[kind] + pad(n); }
function dMsg(t, warn) { const m = $("dMsg"); m.textContent = t || ""; m.classList.toggle("warn", !!warn); }
function clearPhoto(msg) {
  D.src = D.res = null; addForm.fresh(); $("drop").classList.add("empty"); $("prev").hidden = true; $("dropT").textContent = "Choose photos, or drop them here";
  $("dlgF").classList.add("bare"); $("dAdd").disabled = true; $("dSkip").hidden = true; $("nm").value = ""; $("tol").value = 50; $("tolRow").hidden = false;
  document.querySelector('#dlgF input[name=cut][value=cut]').checked = true; dMsg(msg || "");
}
let dBack = null;
function openDlg(kind) { dBack = document.activeElement; D.queue = []; D.added = 0; D.said = kind || null; clearPhoto(); setKind(kind || "top"); addForm.set(kindOf()); $("dlg").hidden = false; cover(); $("file").focus({ preventScroll: true }); }
function closeDlg() { $("dlg").hidden = true; D.queue = []; D.src = D.res = null; cover(); (dBack && dBack.isConnected ? dBack : $("add")).focus({ preventScroll: true }); }
function leaveDlg() { if (D.busy) return; if (D.src) dMsg("Press Close to leave without adding " + (D.queue.length ? many(D.queue.length + 1, "photo") : "this photo") + ".", true); else closeDlg(); }    // a stray click or Escape does not throw photos away
function cutNow() { D.res = cutout(D.src, { tol: +$("tol").value, keep: keepOf(), pair: kindOf() === "sho" }); }
function compute(first) {
  if (!D.src) return; cutNow(); const shapeOf = () => { const c = D.res.canvas; return c.height / c.width > 1.22 ? "bot" : "top"; };
  if (first && !D.said && D.res.note) setKind(null);          // the photo's shape says nothing about the piece, so ask
  else if (first && !D.said || !kindOf()) { setKind(shapeOf()); }
  if (first) addForm.set(kindOf() || "top");
  const c = D.res.canvas, pv = $("prev"), k = kindOf(); pv.width = c.width; pv.height = c.height; pv.getContext("2d").drawImage(c, 0, 0); pv.hidden = false;
  if (k !== "bot" && k !== "sho") addForm.photo(c, guessLine(cloth(c), measure(c, "top", D.res.mode).ax, c.width / c.height));
  $("tolRow").hidden = keepOf() || D.res.mode === "alpha";
  dMsg(D.res.note ? D.res.note + (k ? " Choose another photo, or add this one as a full picture." : " Choose another photo, or say what it is to add this one as a full picture.") : D.res.mode === "alpha" ? "Already cut out, so it comes in as it is." : D.queue.length ? D.queue.length + (D.queue.length === 1 ? " more photo" : " more photos") + " waiting after this one." : "", !!D.res.note);
  $("drop").classList.remove("empty"); $("dropT").textContent = "Press to change the photo"; $("dAdd").disabled = !k; $("dSkip").hidden = !D.queue.length; $("dlgF").classList.remove("bare");
}
async function nextPhoto() {
  const f = D.queue.shift();
  if (!f) { clearPhoto(D.added ? D.added + (D.added === 1 ? " piece added." : " pieces added.") + " Choose more, or close." : ""); return; }
  clearPhoto("Reading the photo…");
  try { D.src = await loadImage(f); } catch (e) { clearPhoto(); dMsg("That file could not be read as a photo. JPG, PNG and WebP work.", true); if (D.queue.length) setTimeout(nextPhoto, 900); return; }
  compute(true);
}
function takeFiles(list) { const fs = [...list].filter(f => /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(f.name)); if (!fs.length) { dMsg("Those are not photos.", true); return; } D.queue.push(...fs); nextPhoto(); }
$("file").addEventListener("change", e => { takeFiles(e.target.files); e.target.value = ""; });
const drop = $("drop");
drop.addEventListener("dragover", e => { e.preventDefault(); drop.classList.add("over"); }); drop.addEventListener("dragleave", () => drop.classList.remove("over"));
drop.addEventListener("drop", e => { e.preventDefault(); drop.classList.remove("over"); if (e.dataTransfer && e.dataTransfer.files) takeFiles(e.dataTransfer.files); });
$("tol").addEventListener("input", () => { cancelAnimationFrame(D.raf); D.raf = requestAnimationFrame(() => compute(false)); });
$("dlgF").addEventListener("change", e => { if (e.target.name === "cut") compute(false); if (e.target.name === "kind") { D.said = kindOf(); tip(); addForm.set(D.said); compute(false); } });
$("dlgF").addEventListener("submit", async e => {
  e.preventDefault(); if (!D.res || D.busy || !kindOf()) return; D.busy = true; $("dAdd").disabled = true;
  try {
    const kind = kindOf(), m = measure(D.res.canvas, kind, D.res.mode), id = "u-" + (Math.random().toString(36) + "00000000").slice(2, 10), name = $("nm").value.trim().slice(0, 60);
    const blob = await toBlob(D.res.canvas);
    have(id, blob);
    try { await idb.put(id, { blob }); } catch (err) { keeps = false; }
    hold(); const more = addForm.get(); edit(() => { S.own.push({ id, k: kind, c: nextCode(kind), n: name, ...m }); S.facts[id] = more; }, id); D.added++; toast((name || "New " + ONE[kind]) + " added");
    if (D.said === "top" || D.said === "bot") D.said = null; await nextPhoto();
  } catch (err) { dMsg("That piece could not be saved. Try a smaller photo.", true); $("dAdd").disabled = false; }
  D.busy = false;
});
$("dSkip").onclick = nextPhoto; $("dClose").onclick = closeDlg;
$("dlg").addEventListener("pointerdown", e => { if (e.target === $("dlg")) leaveDlg(); });
$("add").onclick = () => openDlg();

/* ───────────── changing a piece: its name and type when it is Rev's own, what it is for any piece ───────────── */
let edId = null, face;                                      // face: a new front view for shoes, null once it is taken away, undefined while nothing changed
function showFace(k) {
  const x = BY.get(edId), img = face ? face.c : face === undefined && x && pics[x.id + FACE], c = $("faceC"); $("edFace").hidden = k !== "sho" || !x || !!x.demo; c.hidden = $("faceX").hidden = !img; setText($("faceB"), img ? "Change photo" : "Add a photo");
  if (img) { c.width = img.width; c.height = img.height; c.getContext("2d").drawImage(img, 0, 0); }
}
$("faceB").onclick = () => $("faceF").click(); $("faceX").onclick = () => { face = null; showFace("sho"); $("faceB").focus(); };
$("faceF").addEventListener("change", async e => {
  const f = e.target.files[0], id = edId; e.target.value = ""; if (!f) return; setText($("edMsg"), "");
  try { const r = cutout(await loadImage(f), { pair: true }); if (edId !== id) return; face = { c: r.canvas }; showFace("sho"); setText($("edMsg"), r.note || ""); } catch (err) { setText($("edMsg"), "That file could not be read as a photo. JPG, PNG and WebP work."); }
});
const edPhoto = (x, k) => { const im = pics[x.id]; if (im && k !== "bot" && k !== "sho") { const s = k === x.k && (S.facts[x.id] || {}).line; edForm.photo(im, s || (x.neck && x.neck.l.length > 1 ? lineOf(x) : guessLine(cloth(im), k === "bot" ? .5 : x.ax, x.w / x.h))); } };
function openEdit(id) {
  const x = BY.get(id); if (!x) return; edId = id; $("edN").value = x.n; $("edOwn").hidden = $("edType").hidden = !!x.demo; $("edT").textContent = x.demo ? title(x) : "Edit this piece"; edForm.fresh();
  document.querySelector("#edF input[name=ek][value=" + x.k + "]").checked = true; $("edMsg").textContent = ""; edForm.set(x.k, facts(x)); edPhoto(x, x.k); face = undefined; showFace(x.k);
  $("ed").hidden = false; cover(); (x.demo ? $("eKind").querySelector("input:checked") : $("edN")).focus();
}
function closeEdit() { const b = partsEl.querySelector('.ed[data-id="' + edId + '"]'); $("ed").hidden = true; edId = null; cover(); if (b) b.focus({ preventScroll: true }); }
$("edType").addEventListener("change", e => { const x = BY.get(edId); edForm.fresh(); edForm.set(e.target.value, e.target.value === x.k ? facts(x) : undefined); edPhoto(x, e.target.value); showFace(e.target.value); });
$("edF").addEventListener("submit", async e => {
  e.preventDefault(); const id = edId, x = BY.get(id), more = edForm.get(); if (!x || !x.demo && !S.own.some(o => o.id === id)) { closeEdit(); return; }
  const n = $("edN").value.trim().slice(0, 60), k = document.querySelector("#edF input[name=ek]:checked").value; let again = {};
  if (k !== x.k) try { again = { ...measure(await loadImage(blobs.get(id)), k, x.photo ? "photo" : "cut"), k, c: nextCode(k) }; }      // a waistband sits elsewhere than a hem, so measure again
  catch (err) { $("edMsg").textContent = "The photo could not be read, so the type stays as it was."; return; }
  const shoes = k === "sho" && !x.demo, gone = x.front && (!shoes || face === null), now = shoes && face; let blob;
  if (now) try { blob = await toBlob(now.c); } catch (err) { $("edMsg").textContent = "The front view could not be saved. Try a smaller photo."; return; }
  if (edId !== id) return;
  if (now) { have(id + FACE, blob); again.front = { w: now.c.width, h: now.c.height }; idb.put(id + FACE, { blob }).catch(() => { keeps = false; storeNote(); }); } else if (gone) { dropPhoto(id + FACE); idb.del(id + FACE).catch(() => { }); }
  edit(() => { S.facts[id] = k === x.k ? { ...S.facts[id], ...more } : more; const y = S.own.find(o => o.id === id); if (y) { if (gone) delete y.front; Object.assign(y, again, { n }); } }); if (now) rebuild(); closeEdit(); toast("Saved");
});
$("edX").onclick = closeEdit; $("ed").addEventListener("pointerdown", e => { if (e.target === $("ed")) closeEdit(); });

/* ───────────── backups ───────────── */
let filing = false;
/* Asks the browser not to clear the closet when it runs short of room. */
const hold = () => { try { navigator.storage.persist().catch(() => { }); } catch (e) { } };
async function backup() {
  if (filing) return; filing = true;
  try {
    catchUp(); await loadOwn(); const photos = {}; for (const k of S.own.flatMap(photosOf)) if (blobs.has(k)) photos[k] = await readURL(blobs.get(k));
    const lost = S.own.filter(x => !photos[x.id]).length, a = el("a"), u = URL.createObjectURL(new Blob([packBackup(S, photos, new Date().toISOString())], { type: "application/json" }));
    a.href = u; a.download = "almira-backup-" + ymd(new Date()) + ".json"; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
    toast(lost ? "Backup made, but " + many(lost, "photo") + " could not be read" : "Backup made. Look in your downloads.");
  } catch (e) { toast("The backup could not be made"); }
  filing = false;
}
async function restore(file) {
  if (filing) return; filing = true; const put = [];
  const undo = () => put.forEach(k => { idb.del(k).catch(() => { }); dropPhoto(k); });
  try {
    const r = readBackup(await file.text()); if (r.error) { toast(r.error); filing = false; return; }
    catchUp(); await loadOwn(); const here = new Map(S.own.map(x => [x.id, x])); let back = 0;
    for (const x of r.state.own) for (const k of photosOf(x)) if (!urls.has(k) && (!here.has(x.id) || photosOf(here.get(x.id)).includes(k))) {   // photos first, so the closet never lists a piece it cannot show
      const blob = await (await fetch(r.photos[k])).blob(); await idb.put(k, { blob }); put.push(k); have(k, blob); if (k === x.id) back++;
    }
    let was = null, days = 0;
    const ok = edit(() => { was = { ...S }; const next = merge(S, r.state); days = Object.keys(next.log).length - Object.keys(S.log).length; Object.assign(S, next, { hidden: next.hidden.filter(c => DEMO_ID.has(c)) }); });
    if (!ok) { edit(() => Object.assign(S, was)); throw new Error("full"); }
    if (put.length) { hold(); rebuild(); }
    const got = [back && many(back, "piece"), days && many(days, "logged day")].filter(Boolean).join(" and ");
    toast((got ? "Restored " + got : "Your closet already has everything in that backup") + (r.lost ? ". " + many(r.lost, "piece") + " had no photo in the file" : ""));
  } catch (e) { undo(); rebuild(); toast("That could not be restored, so nothing was changed. The browser may be out of room."); }
  filing = false;
}
$("bBackup").onclick = backup; $("bRestore").onclick = () => $("fRestore").click();
$("fRestore").addEventListener("change", e => { const f = e.target.files[0]; e.target.value = ""; if (f) restore(f); });

/* ───────────── the fit, standing up ───────────── */
let fitMod = null, fitApi = null, fitNow = null;
function renderFit() {
  if (!fitNow) return; const v = fitNow, p = asPieces(v), logged = sameOutfit(S.log[ymd(new Date())], v); if (!p.top || !p.bot) { closeFit(); return; }
  setText($("fNames"), ORDER.map(k => p[k] && title(p[k])).filter(Boolean).join("\n")); setText($("fKick"), logged ? "You're wearing this today. Drag to turn it." : "Drag to turn it."); $("fUndo").hidden = !logged; $("fWear").hidden = logged;
}
async function openFit() {
  const me = fitNow = saved(); if (!me) return; const p = asPieces(me); $("fit").hidden = false; $("fitFlat").hidden = true; renderFit(); cover(); trail("fit"); $("fDone").focus({ preventScroll: true });
  try { fitMod = fitMod || await import("./fit.js?v=9"); fitApi = fitApi || fitMod.createFit($("fitC"), { still }); } catch (e) { fitApi = null; }
  await wanted([p.top, p.bot, p.lay, p.sho]); if (fitNow !== me) return; const f = x => x && pics[x.id] ? shape(x) : null, o = { top: f(p.top), bot: f(p.bot), lay: f(p.lay), sho: f(look(p.sho)), open: p.open };
  if (fitApi && o.top && o.bot) { $("fitC").hidden = false; fitApi.show(o, pics); }
  else { $("fitC").hidden = true; const box = $("fitFlat"); box.textContent = ""; box.hidden = false; box.append(hang(p)); }      // no 3D here: the same outfit, flat
}
function closeFit() { if ($("fit").hidden) return; const back = $("fit").contains(document.activeElement); $("fit").hidden = true; fitNow = null; if (fitApi) fitApi.stop(); cover(); trail("outfit"); if (back) $("d3").focus({ preventScroll: true }); }
$("fDone").onclick = closeFit; $("fWear").onclick = () => { if (fitNow) logDay(ymd(new Date()), fitNow); }; $("fUndo").onclick = () => clearDay(ymd(new Date()));

/* ───────────── start ───────────── */
/* What is on, with its locks, is remembered for the rest of the day: a reload, or a phone that let go of the page, changes nothing. */
let ready = false, last = null; try { const o = JSON.parse(box.getItem(NOW)); if (o && o.day === ymd(new Date()) && Array.isArray(o.v) && outfit(...o.v)) last = { ...o, v: outfit(...o.v) }; } catch (e) { }
function remember() { const v = ready && !st.busy() && saved(); if (v) try { box.setItem(NOW, JSON.stringify({ day: ymd(new Date()), v, hold: ORDER.map(k => W[k].hold), vibe: N.vibe, own: N.own })); } catch (e) { } }
/* Open dressed: in what was on last, or in what was logged for today, or else in a look for the day, each day in the next vibe. It stays the same all day. */
function openToday() {
  const v = S.log[ymd(new Date())], set = o => { W.top.i = o.t; W.bot.i = o.b; W.lay.i = o.l || 0; W.sho.i = o.s || 0; W.open = !!o.open; sensible(); st.settle(); }, all = vibes(), n = dayN(); if (!dressed()) return;
  if (last && idsIn(last.v).every(hangs)) { N.own = last.own === true; N.vibe = typeof last.vibe === "string" ? last.vibe : null; set(placesOf(last.v)); if (Array.isArray(last.hold)) ORDER.forEach((k, i) => { W[k].hold = last.hold[i] === true; }); note(); return; }
  if (v && place("top", v[0]) >= 0 && place("bot", v[1]) >= 0) { N.own = true; N.vibe = all.length ? all[n % all.length].id : null; set(placesOf(v)); note(); return; }
  if (!all.length) return; const P = hung(), [look] = ideas({ ...closet(), raters: raters(P), looks: list => looksOf(list, P), n: 1, from: n % all.length, rnd: seeded(n) }); if (!look) return; N.vibe = all[look.v].id; N.own = false; been.push(N.vibe); set(look.o); note();
}
rebuild(); openToday(); renderAll(); size(); if (fromAddress() !== "fit") goTo(fromAddress());
let shape0 = ""; new ResizeObserver(() => { const now = [innerWidth, innerHeight].join(); size(); if (now !== shape0) { shape0 = now; if (!$("vWeek").hidden) week(); if (!$("vBook").hidden) openBook(); } if (fitApi && !$("fit").hidden) fitApi.resize(); }).observe($("app"));
if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
let dayKey = ymd(new Date());
setInterval(() => { const k = ymd(new Date()); if (k !== dayKey) { dayKey = k; renderAll(); } }, 60000);
loadOwn().then(() => { if (S.own.some(x => urls.has(x.id))) { rebuild(); if (!handled) { openToday(); renderAll(); } } storeNote(); ready = true; remember(); if (fromAddress() === "fit") goTo("fit");
  if (firstVisit) setTimeout(() => { if (!handled && onOutfit() && !boxed()) { toast("These are samples.", "Add your own", () => openDlg()); addEventListener("pointerdown", e => { if (!$("toast").contains(e.target)) $("toast").classList.remove("on"); }, { once: true, capture: true }); } }, 1200);
});
/* On the web, a copy of the files is kept so Almira opens without a connection (see sw.js). The first visit fills it. */
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").then(async () => {
  if (navigator.serviceWorker.controller) return; await wanted([...BY.values()].filter(x => x.demo)); const here = new URL("./", location).href, had = performance.getEntriesByType("resource").map(e => e.name).filter(u => u.startsWith(here) && !u.endsWith("/sw.js"));
  await (await caches.open("almira-files")).addAll([...new Set([here, ...had, ...["fit.js?v=9", "manifest.webmanifest", "favicon.ico", "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png"].map(f => new URL(f, here).href)])]);
}).catch(() => { });
