import { loadImage, cutout, measure, toBlob, readURL, split, join } from "./cut.js";
import { blank, cleanIds, cleanLog, cleanOwn, keeper, merge, packBackup, readBackup } from "./data.js";
import { pickOutfit } from "./pick.js";

/* ───────────── the pieces this closet came with ─────────────
   w/h are the cut-out's pixels, bw/ww the share of that width taken by the body (tops) or waistband (bottoms),
   ax where its centre line sits, dy how far the hem sits above the image's lower edge. Added pieces carry the same fields, measured on upload. */
const T0 = [
  { c: "KN-01", n: "Zip cardigan, charcoal rib", m: "JW Anderson × Uniqlo", w: 960, h: 922, bw: .62, ax: .527, tone: "#4a4a50", L: 24, C: 1 },
  { c: "SH-02", n: "Dress shirt, pale blue", m: "Uniqlo", w: 890, h: 960, bw: .58, ax: .507, tone: "#abb0cc", L: 71, C: 13 },
  { c: "TS-02", dy: .05, n: "Half-zip, black rib", m: "", w: 918, h: 960, bw: .60, ax: .5, tone: "#151515", L: 4, C: 0 },
  { c: "TS-01", dy: .06, n: "Half-zip, olive rib", m: "", w: 960, h: 850, bw: .56, ax: .505, tone: "#5e4b2d", L: 29, C: 17, earth: 1 },
  { c: "PO-02", n: "Tipped polo, black", m: "Original Penguin", w: 806, h: 960, bw: .68, ax: .525, tone: "#1b1a18", L: 7, C: 1 },
  { c: "HD-01", n: "Zip hoodie, navy", m: "Tommy Hilfiger", w: 823, h: 960, bw: .62, ax: .5, tone: "#2c3047", L: 21, C: 6 },
  { c: "OS-01", n: "Crewneck knit, black", m: "", w: 960, h: 877, bw: .62, ax: .52, tone: "#242328", L: 13, C: 2 },
  { c: "SH-01", n: "Oxford shirt, short sleeve", m: "Supreme", w: 960, h: 940, bw: .66, ax: .527, tone: "#a8b4d6", L: 73, C: 16 },
  { c: "KN-02", dy: .05, n: "Half-zip, brown", m: "Le 31", w: 826, h: 960, bw: .64, ax: .5, tone: "#5b3b2d", L: 26, C: 13, earth: 1 },
  { c: "PO-01", n: "Striped polo, red", m: "", w: 896, h: 960, bw: .66, ax: .46, tone: "#a81d1e", L: 34, C: 63, pat: "stripe" },
  { c: "LS-01", dy: .02, n: "Merino crew, forest", m: "Uniqlo", w: 960, h: 878, bw: .66, ax: .51, tone: "#2f3a2f", L: 23, C: 5 },
  { c: "KN-03", dy: .03, n: "Knit polo, grey", m: "H&M", w: 895, h: 960, bw: .58, ax: .44, tone: "#6a6660", L: 35, C: 4 }
];
const B0 = [
  { c: "TR-01", n: "Pleated wide trouser, black", m: "", w: 659, h: 960, ww: .55, ax: .47, tone: "#27272b", L: 18, C: 2 },
  { c: "TR-02", n: "Pinstripe wide trouser, navy", m: "Howell", w: 712, h: 960, ww: .53, ax: .468, tone: "#2d3041", L: 20, C: 2, pat: "pinstripe" },
  { c: "EZ-02", n: "Drawstring trouser, black", m: "", w: 589, h: 960, ww: .63, ax: .477, tone: "#2b2827", L: 16, C: 1 },
  { c: "CG-01", n: "Cargo pant, brown", m: "", w: 601, h: 960, ww: .62, ax: .5, tone: "#5d4638", L: 31, C: 13, earth: 1 },
  { c: "DN-01", n: "Wide jean, indigo", m: "", w: 756, h: 960, ww: .50, ax: .45, tone: "#2a3a68", L: 22, C: 21, denim: 1 },
  { c: "EZ-01", n: "Easy pant, washed navy", m: "", w: 888, h: 960, ww: .47, ax: .508, tone: "#3c3d4a", L: 23, C: 2 }
];
const DEMO = [...T0.map(x => ({ ...x, k: "top" })), ...B0.map(x => ({ ...x, k: "bot" }))].map(x => ({ ...x, id: x.c, src: "img/" + x.c + ".webp", demo: true }));
const DEMO_ID = new Set(DEMO.map(x => x.id));

const $ = id => document.getElementById(id);
const mod = (a, n) => ((a % n) + n) % n;
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const setText = (e, t) => { if (e.textContent !== t) e.textContent = t; };

/* ───────────── dates ───────────── */
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MO = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pad = (v, k = 2) => String(v).padStart(k, "0");
const ymd = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const addDays = (d, k) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + k);
const fmt = d => WD[d.getDay()] + " " + d.getDate() + " " + MO[d.getMonth()];
const ISO = /^\d{4}-\d\d-\d\d$/;

/* ───────────── state: this browser first; a signed-in viewer who may write also gets a private copy that follows them ───────────── */
// Keep these storage names: renaming them would hide clothes and logs already saved.
const KEY = "hunting-tooth-v2", OLD = "hunting-tooth-v1";
const S = blank();
let box = null; try { box = localStorage; } catch (e) { }                    // a browser may refuse storage altogether; box.getItem then fails inside keeper, which copes
const keep = keeper(box, KEY, S), localSave = () => keep.put();
if (!keep.pull()) try {
  const o = JSON.parse(localStorage.getItem(KEY) ? "null" : localStorage.getItem(OLD) || "null");       // the first version logged a day number on a fixed 84-day cycle: turn each into the pair it stood for
  if (o && typeof o === "object") {
    const bots = [...B0, null];
    if (o.log && typeof o.log === "object") for (const k of Object.keys(o.log)) { const n = o.log[k]; if (ISO.test(k) && Number.isInteger(n) && n >= 0 && n < 84 && bots[n % 7]) S.log[k] = [T0[n % 12].c, bots[n % 7].c]; }
    S.dirty = cleanIds(o.wash).filter(c => DEMO_ID.has(c)); S.sound = o.sound !== false; localSave();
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
const urls = new Map(), blobs = new Map(), synced = new Set();
let keeps = true;                                           // false when the browser refuses to store photos
async function loadOwn() {                                  // true when a photo turned up that was not loaded before
  let more = false;
  await Promise.all(S.own.filter(x => !urls.has(x.id)).map(async x => { try { const r = await idb.get(x.id); if (r && r.blob && !urls.has(x.id)) { more = true; blobs.set(x.id, r.blob); urls.set(x.id, URL.createObjectURL(r.blob)); if (r.synced) synced.add(x.id); } } catch (e) { keeps = false; } }));
  return more;
}

let cloud = null, cloudReady = false, writing = false, again = false, edited = false;
const payload = () => JSON.parse(JSON.stringify({ v: 2, log: S.log, dirty: S.dirty, hidden: S.hidden, own: S.own }));
async function push() {
  if (!cloud || !cloudReady) return; if (writing) { again = true; return; } writing = true;
  try { await cloud.set(payload()); } catch (e) { if (e && e.code === "invalid_argument") { cloud = null; storeNote(); } }
  writing = false; if (again) { again = false; push(); }
}
function save() { edited = true; const ok = localSave(); push(); return ok; }
/* Every change goes through edit(): take in what other tabs saved, make the change, save, redraw. Returns false when the browser would not store it. */
const pieces = () => JSON.stringify([S.own, S.hidden]);
function show(was, focus) { sndShow(); if (pieces() === was) { renderAll(); return; } rebuild(focus); loadOwn().then(more => { if (more) rebuild(focus); }); }
function edit(change, focus) { const was = pieces(); keep.pull(); change(); const ok = save(); show(was, focus); return ok; }
function catchUp() { const was = pieces(); if (keep.pull()) show(was); }
addEventListener("storage", e => { if (e.key === KEY) catchUp(); }); addEventListener("focus", catchUp); addEventListener("pageshow", catchUp);
document.addEventListener("visibilitychange", () => { if (!document.hidden) catchUp(); });
async function sendPhoto(id) {
  const meta = S.own.find(x => x.id === id), blob = blobs.get(id); if (!cloud || !cloudReady || !meta || !blob || synced.has(id)) return;
  try { const rec = await split(await loadImage(blob, 720), meta.tone); await cloud.collection("img").doc(id).set(rec); synced.add(id); idb.put(id, { blob, synced: true }).catch(() => { }); } catch (e) { }
}
async function fetchPhoto(id) {
  if (!cloud) return false;
  try { const s = await cloud.collection("img").doc(id).get(); if (!s.exists) return false; const blob = await join(s.data()); blobs.set(id, blob); urls.set(id, URL.createObjectURL(blob)); synced.add(id); idb.put(id, { blob, synced: true }).catch(() => { }); return true; } catch (e) { return false; }
}
function adopt(d) {
  const was = JSON.stringify(payload()), c = { log: cleanLog(d.log), dirty: cleanIds(d.dirty), hidden: cleanIds(d.hidden).filter(x => DEMO_ID.has(x)), own: cleanOwn(d.own) };
  const have = new Set(c.own.map(x => x.id));
  if (!cloudReady && edited) {                             // changes made here before the first answer are kept alongside what was stored
    S.log = cleanLog({ ...c.log, ...S.log }); S.dirty = cleanIds([...c.dirty, ...S.dirty]); S.hidden = cleanIds([...c.hidden, ...S.hidden]); S.own = [...c.own, ...S.own.filter(x => !have.has(x.id))];
  } else {
    const mine = S.own.filter(x => !have.has(x.id) && !synced.has(x.id) && blobs.has(x.id));   // added on this device and not sent yet
    for (const x of S.own) if (!have.has(x.id) && synced.has(x.id)) { idb.del(x.id).catch(() => { }); const u = urls.get(x.id); if (u) URL.revokeObjectURL(u); urls.delete(x.id); blobs.delete(x.id); synced.delete(x.id); }   // removed on another device
    S.log = c.log; S.dirty = c.dirty; S.hidden = c.hidden; S.own = [...c.own, ...mine];
  }
  const now = JSON.stringify(payload());
  if (now !== was) { localSave(); rebuild(); }
  const missing = S.own.filter(x => !urls.has(x.id));
  if (missing.length) Promise.all(missing.map(x => fetchPhoto(x.id))).then(r => { if (r.some(Boolean)) rebuild(); });
  return now !== JSON.stringify({ v: 2, ...c });
}
async function initCloud() {
  try {
    if (!window.claude || !window.claude.use) return;
    const [db, user] = await Promise.all([window.claude.use("db"), window.claude.use("user")]);
    if (!db || !user) return; const uid = await user.id(); if (!uid) return;
    cloud = db.doc("data/users/" + uid + "/state");
    cloud.onSnapshot(snap => {
      let differs = false;
      if (snap.exists && !snap.metadata.hasPendingWrites) { const d = snap.data(); if (d && d.v === 2) differs = adopt(d); }
      if (!snap.metadata.fromCache && !cloudReady) {
        cloudReady = true; storeNote();
        const any = edited || S.own.length || S.dirty.length || S.hidden.length || Object.keys(S.log).length;
        if (snap.exists ? differs : any) push();
        S.own.forEach(x => sendPhoto(x.id));
      }
    }, () => { cloud = null; storeNote(); });
  } catch (e) { cloud = null; }
}
function storeNote() {
  $("store").textContent = cloud && cloudReady ? "Your pieces and your log are saved privately to your account and follow you to other devices." : keeps ? "Your pieces and your log are saved in this browser. They stay on this device." : "This browser is not keeping added photos, so pieces you add will be gone after a reload.";
}

/* ───────────── the closet and its two wheels ─────────────
   hold is the id of the held piece: turn the wheel to another piece and the hold is let go (see renderAll). */
let TOPS = [], BOTS = [];
const BY = new Map();
const Wt = { kind: "top", pos: 0, vel: 0, tgt: 0, n: 0, last: 0, drag: false, spin: null, hold: null, els: [], items: [], ph: null };
const Wb = { kind: "bot", pos: 0, vel: 0, tgt: 0, n: 0, last: 0, drag: false, spin: null, hold: null, els: [], items: [], ph: null };
const curIdx = w => w.n ? mod(w.tgt, w.n) : -1, curItem = w => w.n ? w.items[mod(w.tgt, w.n)] : null;
const near = (d, n) => { d = mod(d, n); return d > n / 2 ? d - n : d; };
const nv = w => Math.max(w.n, 7);                          // a wheel is drawn with at least seven teeth, so a small closet still sits on a wide arc
const isDirty = it => !!it && S.dirty.includes(it.id);
let spinning = false;

const stage = $("stage"), rail = $("rail"), gT = $("gT"), gB = $("gB");
const HANGER = '<svg viewBox="0 0 200 120" aria-hidden="true"><path d="M100 34v-8a11 11 0 1 0-11-11"/><path d="M100 34 18 74a6 6 0 0 0 3 11h158a6 6 0 0 0 3-11Z"/></svg>';
function mkG(it, i, kind) {
  const e = el("div", "g " + kind + (it.photo ? " photo" : "")); e.dataset.k = kind; e.dataset.i = i;
  const im = new Image(); im.alt = ""; im.draggable = false; im.decoding = "async"; im.src = it.src;
  e.append(im, el("span", "tag", it.c), el("span", "stamp", "Dirty")); return e;
}
function mkPh(kind) { const e = el("div", "g free " + kind); e.dataset.k = kind; e.dataset.i = -1; e.innerHTML = HANGER; e.append(el("span", "tag", kind === "top" ? "No tops yet · add one" : "No bottoms yet · add one")); return e; }
function rebuild(focus) {
  const keep = [curItem(Wt), curItem(Wb)].map(x => x && x.id), was = [curIdx(Wt), curIdx(Wb)];
  const all = [...S.own.filter(x => urls.has(x.id)).map(x => ({ ...x, src: urls.get(x.id) })), ...DEMO.filter(x => !S.hidden.includes(x.id))];
  TOPS = all.filter(x => x.k === "top"); BOTS = all.filter(x => x.k === "bot");
  BY.clear(); for (const x of DEMO) BY.set(x.id, x); for (const x of S.own) BY.set(x.id, x);
  rail.textContent = "";
  [Wt, Wb].forEach((w, j) => {
    w.items = j ? BOTS : TOPS; w.n = w.items.length; w.els = w.items.map((it, i) => mkG(it, i, w.kind)); w.ph = w.n ? null : mkPh(w.kind);
    rail.append(...w.els); if (w.ph) rail.append(w.ph);
    let i = w.items.findIndex(x => x.id === focus); if (i < 0) i = w.items.findIndex(x => x.id === keep[j]); if (i < 0) i = Math.max(0, Math.min(was[j], w.n - 1));
    w.tgt = w.pos = w.last = i; w.vel = 0; w.spin = null; w.drag = false; if (w.n < 2) w.hold = null;
  });
  spinning = false; buildMap(); buildParts(); layout(); renderAll();
}

const G = { W: 0, H: 0, cx: 0, cy: 0, p: 300, R1: 0, R2: 0, sep: 0, sepT: 0 };
const OV = .035, TOPMAX = .94, BOTMAX = 1.06;
function gearPath(R, N, phase) {
  const m = 2 * R / N, Ra = R + m * .9, Rr = R - m * 1.1, dl = 2 * Math.PI / N; let d = "";
  for (let k = 0; k < N; k++) { const a = phase + k * dl; for (const [r, o] of [[Rr, -.27], [Ra, -.13], [Ra, .13], [Rr, .27]]) { const an = a + o * dl; d += (d ? "L" : "M") + (r * Math.cos(an)).toFixed(1) + " " + (r * Math.sin(an)).toFixed(1); } }
  return d + "Z";
}
function spokes(R, N, r0, r1, phase) { let s = ""; for (let k = 0; k < N; k++) { const a = phase + (k + .5) * 2 * Math.PI / N, c = Math.cos(a), q = Math.sin(a); s += '<line x1="' + (r0 * c).toFixed(1) + '" y1="' + (r0 * q).toFixed(1) + '" x2="' + (r1 * c).toFixed(1) + '" y2="' + (r1 * q).toFixed(1) + '"/>'; } return s; }
const WIDE = 1024, SIDE = 392;
function layout() {
  const r = stage.getBoundingClientRect(); G.W = r.width; G.H = r.height; if (!G.W) return;
  const wide = G.W >= WIDE, plate = $("panel").getBoundingClientRect();
  const y0 = wide ? 72 : 62, y1 = wide ? G.H - 26 : Math.max(y0 + 200, plate.top - r.top - 12);
  const pW = wide ? Math.min(520, Math.max(240, (G.W - SIDE) * .43)) : Math.min(360, G.W * .74);
  G.p = Math.min(pW, (y1 - y0) / (TOPMAX + BOTMAX - 2 * OV - .12));
  const used = (TOPMAX + BOTMAX - 2 * OV - .12) * G.p;
  G.cx = wide ? (G.W - SIDE) / 2 + 8 : G.W / 2; G.cy = y0 + (y1 - y0 - used) / 2 + (TOPMAX - OV) * G.p;
  const n1 = nv(Wt), n2 = nv(Wb); G.R1 = n1 * G.p / (2 * Math.PI); G.R2 = n2 * G.p / (2 * Math.PI);
  const size = (e, w, h, ox, oy) => { e._w = w; e._h = h; e.style.width = w + "px"; e.style.height = h + "px"; e.style.transformOrigin = ox + "px " + oy + "px"; };
  TOPS.forEach((it, i) => { const w = .5 * G.p / it.bw, h = w * it.h / it.w; size(Wt.els[i], w, h, it.ax * w, h); });
  BOTS.forEach((it, i) => { const w = .4 * G.p / it.ww, h = w * it.h / it.w; size(Wb.els[i], w, h, it.ax * w, 0); });
  if (Wt.ph) size(Wt.ph, .46 * G.p, .276 * G.p, .23 * G.p, .276 * G.p); if (Wb.ph) size(Wb.ph, .46 * G.p, .276 * G.p, .23 * G.p, 0);
  gT.innerHTML = '<path class="body" d="' + gearPath(G.R1, n1 * 5, Math.PI / 2) + '"/>';
  gB.innerHTML = '<path class="body" d="' + gearPath(G.R2, n2 * 5, -Math.PI / 2 + Math.PI / (n2 * 5)) + '"/>';
  draw();
}
function place(w, R, up) {
  const N = nv(w);
  if (w.ph) { const e = w.ph; e.style.visibility = "visible"; e.style.opacity = 1; e.style.transform = "translate(" + (G.cx - e._w / 2).toFixed(1) + "px," + (up ? G.cy - .2 * G.p - e._h : G.cy + .2 * G.p).toFixed(1) + "px)"; return; }
  for (let i = 0; i < w.n; i++) {
    const e = w.els[i]; let d = i - w.pos; d -= w.n * Math.round(d / w.n); const ad = Math.abs(d);
    if (ad > 2.25) { if (e._v !== 0) { e.style.visibility = "hidden"; e._v = 0; } continue; }
    if (e._v !== 1) { e.style.visibility = "visible"; e._v = 1; }
    const th = d * 2 * Math.PI / N, it = w.items[i];
    const x = G.cx + R * Math.sin(th), lift = R * (1 - Math.cos(th));
    const s = 1 - .24 * Math.min(ad, 1) - .08 * Math.min(Math.max(ad - 1, 0), 1);
    let o = ad < 1 ? 1 - .58 * ad : Math.max(0, .42 * (1.7 - ad) / .7);
    if (w.n < 5) o *= Math.max(0, Math.min(1, (w.n / 2 - ad) / .4));       // a piece leaving one side of a small wheel fades before it returns on the other
    const tx = x - it.ax * e._w, ty = up ? G.cy - G.sep - lift + OV * G.p - e._h * (1 - (it.dy || 0)) : G.cy + G.sep + lift - OV * G.p;
    e.style.transform = "translate(" + tx.toFixed(2) + "px," + ty.toFixed(2) + "px) rotate(" + ((up ? -.5 : .4) * th).toFixed(4) + "rad) scale(" + s.toFixed(4) + ")";
    e.style.opacity = o.toFixed(3); e.style.zIndex = (up ? 30 : 20) - Math.round(ad * 4);
    e.style.setProperty("--f", Math.min(1, ad * 3).toFixed(2));
  }
}
const rc = $("roller"), rx = rc.getContext("2d");
function drawRoller() {
  const d = Math.min(2, devicePixelRatio || 1), W = rc.clientWidth, H = rc.clientHeight; if (!W) return;
  if (rc.width !== Math.round(W * d) || rc.height !== Math.round(H * d)) { rc.width = Math.round(W * d); rc.height = Math.round(H * d); }
  rx.setTransform(d, 0, 0, d, 0, 0); rx.clearRect(0, 0, W, H);
  const N = 64, a0 = (Wt.pos + Wb.pos) * .42, y = 14, h = H - 28, x0 = 6, w = W - 24, R = w / 2, cx = x0 + R, step = 2 * Math.PI / N;
  rx.save(); rx.beginPath(); rx.roundRect(x0, y, w, h, 3); rx.clip();
  const g = rx.createLinearGradient(x0, 0, x0 + w, 0); [[0, "#5d5e10"], [.14, "#a9aa20"], [.42, "#e9ea4a"], [.6, "#dfe02e"], [.88, "#9fa01d"], [1, "#54550e"]].forEach(c => g.addColorStop(c[0], c[1]));
  rx.fillStyle = g; rx.fillRect(x0, y, w, h);
  for (let k = 0; k < N; k++) { const t = mod(a0 + k * step, 2 * Math.PI) - Math.PI; if (Math.abs(t) > Math.PI / 2) continue; const x = cx + R * Math.sin(t), c = Math.cos(t); rx.fillStyle = "rgba(40,41,4,.62)"; rx.fillRect(x, y, Math.max(.6, 3.4 * c), h); rx.fillStyle = "rgba(255,255,220,.55)"; rx.fillRect(x + Math.max(.6, 3.4 * c), y, Math.max(.3, 1.1 * c), h); }
  const v = rx.createLinearGradient(0, y, 0, y + 9); v.addColorStop(0, "rgba(28,30,4,.42)"); v.addColorStop(1, "rgba(28,30,4,0)"); rx.fillStyle = v; rx.fillRect(x0, y, w, 9);
  rx.restore();
}
function draw() {
  drawRoller();
  place(Wt, G.R1, true); place(Wb, G.R2, false);
  gT.setAttribute("transform", "translate(" + G.cx.toFixed(1) + " " + (G.cy - G.sep - G.R1).toFixed(1) + ") rotate(" + (Wt.pos * 360 / nv(Wt)).toFixed(3) + ")");
  gB.setAttribute("transform", "translate(" + G.cx.toFixed(1) + " " + (G.cy + G.sep + G.R2).toFixed(1) + ") rotate(" + (-Wb.pos * 360 / nv(Wb)).toFixed(3) + ")");
}

/* ───────────── motion: a spring per wheel, a run-down when spun, a click per tooth ───────────── */
const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
let running = false, lastTs = 0, AC = null, lastTick = 0, handled = false;
function unlock() { handled = true; if (AC || !S.sound) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume(); } catch (e) { AC = null; } }
function tick(w, land) {
  if (!AC || !S.sound || AC.state !== "running") return; const t = AC.currentTime, hi = w === Wt;
  if (!land) { if (t - lastTick < .026) return; lastTick = t; }
  const o = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain(), len = land ? .16 : .05;
  o.type = "square"; o.frequency.setValueAtTime(land ? (hi ? 520 : 390) : (hi ? 1900 : 1250), t); o.frequency.exponentialRampToValueAtTime(land ? (hi ? 180 : 130) : (hi ? 700 : 460), t + len * .6);
  f.type = "bandpass"; f.frequency.value = land ? 600 : (hi ? 2400 : 1500); f.Q.value = land ? 1.2 : 3;
  g.gain.setValueAtTime(land ? .11 : .05, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(f); f.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + len + .01);
}
function frame(ts) {
  const dt = Math.min(.034, (ts - lastTs) / 1000 || .016); lastTs = ts; let live = false, landed = false;
  for (const w of [Wt, Wb]) {
    if (w.drag) live = true;
    else if (w.spin) {
      const u = Math.min(1, (ts - w.spin.t0) / w.spin.dur), e = 1 - Math.pow(1 - u, 4);
      w.pos = w.spin.from + (w.spin.to - w.spin.from) * e; w.vel = 0;
      if (u >= 1) { w.pos = w.tgt; w.spin = null; tick(w, true); landed = true; } live = true;
    }
    else if (still) { w.pos = w.tgt; w.vel = 0; }
    else { const a = 150 * (w.tgt - w.pos) - 20 * w.vel; w.vel += a * dt; w.pos += w.vel * dt; if (Math.abs(w.tgt - w.pos) < .0006 && Math.abs(w.vel) < .004) { w.pos = w.tgt; w.vel = 0; } else live = true; }
    const r = Math.round(w.pos); if (r !== w.last) { w.last = r; tick(w); if (spinning) liveCodes(); }
  }
  const ds = G.sepT - G.sep; if (Math.abs(ds) > .05) { G.sep += ds * Math.min(1, dt * 14); live = true; } else G.sep = G.sepT;
  draw();
  if (spinning && !Wt.spin && !Wb.spin) { spinning = false; G.sepT = 0; renderAll(); live = true; } else if (landed) liveCodes();
  if (live) requestAnimationFrame(frame); else { running = false; rail.classList.remove("moving"); }
}
function kick() { if (!running) { running = true; rail.classList.add("moving"); lastTs = performance.now(); requestAnimationFrame(frame); } }
function changed() { renderAll(); kick(); }
function turn(w, d) { if (w.n > 1 && !spinning) { w.tgt += d; changed(); } }
function gotoTB(t, b) { if (spinning) return; if (t >= 0 && Wt.n) Wt.tgt += near(t - curIdx(Wt), Wt.n); if (b >= 0 && Wb.n) Wb.tgt += near(b - curIdx(Wb), Wb.n); changed(); }
function gotoIds(t, b) { gotoTB(TOPS.findIndex(x => x.id === t), BOTS.findIndex(x => x.id === b)); }

/* Spin: pick.js chooses a clean outfit, with recent outfits and much-worn pieces less likely but never ruled out; each free wheel runs on to its piece. Colours are not matched. */
function spin() {
  unlock(); if (spinning) return;
  if (!Wt.n || !Wb.n) { toast("Add a top and a bottom first"); return; }
  if (Wt.hold && Wb.hold) { toast("Both wheels are held. Release one to spin."); return; }
  const now = performance.now(), wheel = w => ({ ids: w.items.map(x => x.id), cur: curIdx(w), hold: w.hold }); let moved = false;
  const { top, bot, notes } = pickOutfit({ top: wheel(Wt), bot: wheel(Wb), dirty: S.dirty, log: S.log, today: ymd(new Date()) });
  for (const [w, to] of [[Wt, top], [Wb, bot]]) {
    if (to === null) continue;
    let k = mod(to - curIdx(w), w.n); const least = w === Wt ? 13 : 17; while (k < least) k += w.n;
    w.tgt += k; moved = true;
    if (still) { w.pos = w.tgt; w.last = Math.round(w.pos); } else w.spin = { from: w.pos, to: w.tgt, t0: now, dur: (w === Wt ? 1500 : 2150) + Math.min(700, k * 9) };
  }
  if (notes.length) toast(notes.join(". "));
  if (!moved) return;
  if (still) { renderAll(); draw(); return; }
  spinning = true; G.sepT = Math.max(5, G.p * .022); renderAll(); kick();
}

/* drag a wheel on its own; press a neighbour to bring it to the centre */
let dg = null;
stage.addEventListener("pointerdown", e => {
  if (e.button || spinning) return; const r = stage.getBoundingClientRect();
  dg = { x0: e.clientX, w: e.clientY - r.top < G.cy ? Wt : Wb, moved: false, p0: 0, lx: e.clientX, lt: performance.now(), v: 0, tgt: e.target };
  try { stage.setPointerCapture(e.pointerId); } catch (_) { }
});
stage.addEventListener("pointermove", e => {
  if (!dg || dg.w.n < 2) return; let dx = e.clientX - dg.x0;
  if (!dg.moved) { if (Math.abs(dx) < 6) return; dg.moved = true; dg.p0 = dg.w.pos; dg.x0 = e.clientX; dx = 0; dg.w.drag = true; dg.w.vel = 0; G.sepT = Math.max(6, G.p * .028); stage.classList.add("drag"); unlock(); }
  const now = performance.now(), k = 1 / (G.p * .9);
  if (now > dg.lt) dg.v = .7 * dg.v + .3 * (-(e.clientX - dg.lx) * k / ((now - dg.lt) / 1000));
  dg.lx = e.clientX; dg.lt = now; dg.w.pos = dg.p0 - dx * k; kick();
});
function endDrag(e) {
  if (!dg) return; const d = dg; dg = null; stage.classList.remove("drag");
  if (d.moved) { const w = d.w; w.drag = false; G.sepT = 0; const fl = performance.now() - d.lt < 90 ? Math.max(-2.5, Math.min(2.5, d.v * .16)) : 0; w.tgt = Math.round(w.pos + fl); w.vel = 0; changed(); }
  else if (e.type === "pointerup") {
    unlock(); const g = d.tgt.closest && d.tgt.closest(".g"); if (!g) return;
    const i = +g.dataset.i, w = g.dataset.k === "top" ? Wt : Wb; if (i < 0) { openDlg(w.kind); return; }
    const dl = near(i - curIdx(w), w.n); if (dl) turn(w, dl);
  }
}
stage.addEventListener("pointerup", endDrag); stage.addEventListener("pointercancel", endDrag);
let acc = 0, lastStep = 0, lastWheel = 0;
stage.addEventListener("wheel", e => {
  e.preventDefault(); const now = performance.now(); if (now - lastWheel > 220) acc = 0; lastWheel = now;
  acc += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
  if (Math.abs(acc) > 46 && now - lastStep > 115) { unlock(); turn(e.clientY - stage.getBoundingClientRect().top < G.cy ? Wt : Wb, acc > 0 ? 1 : -1); acc = 0; lastStep = now; }
}, { passive: false });
addEventListener("keydown", e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key;
  if (k === "Escape") { if (!$("dlg").hidden) leaveDlg(); else if (!$("ed").hidden) closeEdit(); else if (!$("fit").hidden) closeFit(); else view("outfit"); return; }
  if (!$("dlg").hidden || !$("ed").hidden || !onOutfit()) return;
  const tag = e.target && e.target.tagName;
  if (k === "ArrowRight" || k === "ArrowLeft") { unlock(); turn(e.shiftKey ? Wb : Wt, k === "ArrowRight" ? 1 : -1); e.preventDefault(); }
  else if ((k === " " || k === "Spacebar") && tag !== "BUTTON" && tag !== "INPUT") { e.preventDefault(); spin(); }
});

/* ───────────── reading a fit: a description of the two colours, never a verdict ───────────── */
function read(T, B) {
  const r = [], d = T.L - B.L;
  if (T.L < 22 && B.L < 22 && T.C < 9 && B.C < 9) r.push("All dark");
  else if (d > 26) r.push("Light over dark"); else if (d < -26) r.push("Dark over light");
  else if (Math.abs(d) < 9) r.push("Tonal"); else r.push("Low contrast");
  if (T.earth && B.earth) r.push("earth on earth"); else if (T.C > 40) r.push("colour leads"); else if (B.denim) r.push("denim");
  if (T.pat && B.pat) r.push(T.pat + " on " + B.pat); else if (T.pat || B.pat) r.push(T.pat || B.pat);
  return r.join(" · ");
}
const counts = () => { const per = {}, pair = {}; for (const k in S.log) { const [t, b] = S.log[k]; per[t] = (per[t] || 0) + 1; per[b] = (per[b] || 0) + 1; pair[t + "|" + b] = (pair[t + "|" + b] || 0) + 1; } return { per, pair }; };
const codeOf = id => { const x = BY.get(id); return x ? x.c : "gone"; };
const title = it => it.n || (it.k === "top" ? "Untitled top" : "Untitled bottom");
const times = n => n ? n === 1 ? "Worn once" : n === 2 ? "Worn twice" : "Worn " + n + " times" : "Not worn yet";
const lastWorn = id => { const k = Object.keys(S.log).filter(k => S.log[k].includes(id)).sort().pop(); if (!k) return ""; const [y, m, d] = k.split("-").map(Number); return k === ymd(new Date()) ? ", today" : ", last on " + d + " " + MO[m - 1]; };
const full = it => it.n ? it.n + (it.m ? " · " + it.m : "") : (it.k === "top" ? "Top" : "Bottom");

/* ───────────── panels ───────────── */
const mapEl = $("map"); let cells = [], rowLabels = [], headEls = [];
const pic = it => { const im = new Image(); im.alt = ""; im.loading = "lazy"; im.src = it.src; return im; };
function buildMap() {
  mapEl.textContent = ""; cells = []; rowLabels = []; headEls = []; const NT = TOPS.length, NB = BOTS.length;
  if (!NT || !NB) { mapEl.style.gridTemplateColumns = "1fr"; mapEl.append(el("p", null, "Add at least one top and one bottom to see your pairs.")); return; }
  mapEl.style.gridTemplateColumns = (innerWidth < WIDE ? "48px" : "250px") + " repeat(" + NB + ",minmax(18px,1fr))"; mapEl.append(el("span"));
  BOTS.forEach(b => { const h = el("span", "h"); h.append(pic(b), el("span", null, title(b))); mapEl.append(h); headEls.push(h); });
  TOPS.forEach((t, ti) => { const r = el("span", "r"); r.append(pic(t), el("span", null, title(t))); mapEl.append(r); rowLabels.push(r); cells.push([]);
    BOTS.forEach((b, bi) => { const c = el("button", "c"); c.type = "button"; c.dataset.t = ti; c.dataset.b = bi; c.style.setProperty("--a", t.tone); c.style.setProperty("--b", b.tone); c.append(el("i"), el("b")); mapEl.append(c); cells[ti].push(c); }); });
}
mapEl.addEventListener("click", e => { const c = e.target.closest(".c"); if (c) { unlock(); view("outfit"); gotoTB(+c.dataset.t, +c.dataset.b); } });

const partsEl = $("parts"); let partRows = {};
function buildParts() {
  partsEl.textContent = ""; partRows = {};
  const sec = (head, items, kind) => {
    partsEl.append(el("h3", null, head));
    items.forEach((it, i) => {
      const li = el("li"), b = el("button", "pr"); b.type = "button"; b.dataset.k = kind; b.dataset.i = i;
      const pw = el("span", "pw"); b.append(pic(it), el("span", "pn", title(it)), pw);
      const w = el("button", "tg", "Needs a wash"); w.type = "button"; w.dataset.id = it.id;
      const x = el("button", "rm", "Remove"); x.type = "button"; x.dataset.id = it.id; const row = el("div", "row"); row.append(w, x);
      if (!it.demo) { const d = el("button", "ed", "Edit"); d.type = "button"; d.dataset.id = it.id; x.before(d); }
      li.append(b, row); partsEl.append(li); partRows[it.id] = { li, pw, w };
    });
  };
  sec("Tops", TOPS, "top"); sec("Bottoms", BOTS, "bot");
  const sm = $("samples"); sm.textContent = "";
  const shown = DEMO.filter(x => !S.hidden.includes(x.id)).length, link = (t, fn) => { const b = el("button", "lnk", t); b.type = "button"; b.onclick = fn; return b; };
  if (shown) sm.append("These sample clothes came with the app. You can ", link("clear all " + shown + " samples", () => { let h, d; edit(() => { h = S.hidden; d = S.dirty; S.hidden = DEMO.map(x => x.id); S.dirty = d.filter(c => !DEMO_ID.has(c)); }); toast("Samples cleared. Add your own from a photo.", "Undo", () => edit(() => { S.hidden = h; S.dirty = d; })); }), ".");
  if (S.hidden.length) { if (shown) sm.append(" "); sm.append(link("Bring back the " + S.hidden.length + " removed", () => edit(() => { S.hidden = []; })), "."); }
  storeNote();
}
let askT = 0;
partsEl.addEventListener("click", e => {
  const x = e.target.closest(".rm");
  if (x) {
    if (!x.classList.contains("ask")) { partsEl.querySelectorAll(".rm.ask").forEach(o => { o.classList.remove("ask"); o.textContent = "Remove"; }); x.classList.add("ask"); x.textContent = "Remove for good?"; clearTimeout(askT); askT = setTimeout(() => { x.classList.remove("ask"); x.textContent = "Remove"; }, 3500); return; }
    clearTimeout(askT); removePiece(x.dataset.id); return;
  }
  const d = e.target.closest(".ed"); if (d) { openEdit(d.dataset.id); return; }
  const w = e.target.closest(".tg"); if (w) { toggleDirty(w.dataset.id); return; }
  const b = e.target.closest(".pr"); if (b) { unlock(); view("outfit"); const wh = b.dataset.k === "top" ? Wt : Wb, dl = near(+b.dataset.i - curIdx(wh), wh.n); if (dl) turn(wh, dl); }
});
const weekEl = $("week");
weekEl.addEventListener("click", e => {
  const b = e.target.closest("button"), day = b && b.dataset.day; if (!day || spinning) return; unlock(); const v = S.log[day];
  if (v) { gotoIds(v[0], v[1]); toast(dayName(day, true), "Clear this day", () => clearDay(day)); }
  else { const T = curItem(Wt), B = curItem(Wb); if (T && B) logDay(day, T.id, B.id); }
});

function liveCodes() {
  const at = w => w.n ? w.items[mod(Math.round(w.pos), w.n)] : null, a = at(Wt), b = at(Wb);
  setText($("pTop"), a ? title(a) : "No tops yet"); setText($("pBot"), b ? title(b) : "No bottoms yet");
}
function renderAll() {
  const now = new Date(), key = ymd(now), T = curItem(Wt), B = curItem(Wb), { per, pair } = counts(), today = S.log[key];
  const wornNow = !!(today && T && B && today[0] === T.id && today[1] === B.id);
  for (const w of [Wt, Wb]) { const it = curItem(w); if (w.hold && (!it || it.id !== w.hold)) w.hold = null; }
  if (spinning) liveCodes(); else { setText($("pTop"), T ? title(T) : "No tops yet"); setText($("pBot"), B ? title(B) : "No bottoms yet"); }
  for (const [n, w, it] of [["Top", Wt, T], ["Bot", Wb, B]]) {
    setText($("m" + n), spinning && !w.hold ? "\u00a0" : it ? times(per[it.id]) + lastWorn(it.id) : "Add one from a photo");
    const h = $("h" + n), d = $("w" + n); h.setAttribute("aria-pressed", !!w.hold); setText(h, w.hold ? "Held" : "Hold"); h.disabled = w.n < 2 || spinning; d.setAttribute("aria-pressed", isDirty(it)); setText(d, isDirty(it) ? "In the wash" : "Needs a wash"); d.disabled = !it || spinning;
  }
  const bw = $("bWear"); bw.disabled = !T || !B || spinning; bw.setAttribute("aria-pressed", wornNow); setText(bw, wornNow ? "Wearing this today" : "Wear this today");
  $("b3d").disabled = !T || !B || spinning; $("bSpin").disabled = spinning || !T || !B; $("bSpin").classList.toggle("off", !T || !B);
  const ct = TOPS.filter(x => !isDirty(x)).length, cb = BOTS.filter(x => !isDirty(x)).length, nd = TOPS.length + BOTS.length - ct - cb;
  setText($("ready"), fmt(now) + ". " + ct * cb + (ct * cb === 1 ? " outfit" : " outfits") + " ready to wear.");
  setText($("cStat"), many(TOPS.length, "top") + ", " + many(BOTS.length, "bottom") + (nd ? ", " + nd + " in the wash" : ""));
  let worn = 0; for (const t of TOPS) for (const b of BOTS) if (pair[t.id + "|" + b.id]) worn++;
  setText($("mStat"), "You've worn " + worn + " of " + TOPS.length * BOTS.length + " pairs. Dark squares show how many times.");
  weekEl.textContent = "";
  for (let j = 6; j >= 0; j--) {
    const d = addDays(now, -j), day = ymd(d), v = S.log[day], li = el("li"), bt = el("button"), p = el("span", "pair"); bt.type = "button";
    if (v) { for (const id of v) { const x = BY.get(id), u = x && (x.src || urls.get(id)); if (u) p.append(pic({ src: u })); } } else { bt.disabled = !T || !B; li.className = "none"; } bt.dataset.day = day;
    bt.setAttribute("aria-label", fmt(d) + (v ? ": " + v.map(i => BY.get(i) ? title(BY.get(i)) : "removed").join(" and ") : ": nothing logged. Press to log the outfit on screen"));
    bt.append(p, el("span", j ? "" : "now", j ? WD[d.getDay()] : "Today")); li.append(bt); weekEl.append(li);
  }
  const ti = curIdx(Wt), bi = curIdx(Wb);
  for (let t = 0; t < cells.length; t++) for (let b = 0; b < cells[t].length; b++) {
    const c = cells[t][b], tt = TOPS[t], bb = BOTS[b], cnt = pair[tt.id + "|" + bb.id] || 0, dd = isDirty(tt) || isDirty(bb);
    c.className = "c" + (t === ti && b === bi ? " cur" : "") + (cnt ? " worn" : "") + (dd ? " dirty" : ""); c.title = title(tt) + " with " + title(bb) + ". " + times(cnt) + (dd ? ". In the wash" : ""); c.setAttribute("aria-label", c.title); setText(c.lastChild, cnt ? String(cnt) : "");
  }
  rowLabels.forEach((r, i) => r.classList.toggle("on", i === ti)); headEls.forEach((h, i) => h.classList.toggle("on", i === bi));
  for (const it of [...TOPS, ...BOTS]) { const r = partRows[it.id]; if (!r) continue; const w = isDirty(it); r.li.className = w ? "dirty" : ""; setText(r.pw, times(per[it.id]) + lastWorn(it.id)); r.w.setAttribute("aria-pressed", w); setText(r.w, w ? "In the wash" : "Needs a wash"); }
  for (const w of [Wt, Wb]) w.els.forEach((e, i) => { e.classList.toggle("dirty", isDirty(w.items[i])); });
  $("laundry").hidden = $("laundry2").hidden = !nd;
  if (!$("fit").hidden) renderFit();
}

/* ───────────── actions ───────────── */
let toastT = 0;
function toast(m, label, act) {
  const t = $("toast"); t.textContent = m; t.classList.toggle("act", !!act);
  if (act) { const b = el("button", null, label); b.type = "button"; b.onclick = () => { t.classList.remove("on"); act(); }; t.append(b); }
  t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), act ? 7000 : 2800);
}
function setDirty(ids, on) { edit(() => { S.dirty = S.dirty.filter(c => !ids.includes(c)); if (on) S.dirty.push(...ids); }); }
function toggleDirty(id) { if (id) setDirty([id], !S.dirty.includes(id)); }    // to the state the button offered, whatever another tab did since
function removePiece(id) {
  const it = BY.get(id); if (!it) return;
  if (!it.demo) {
    idb.del(id).catch(() => { }); const u = urls.get(id); if (u) URL.revokeObjectURL(u); urls.delete(id); blobs.delete(id);
    if (cloud && synced.has(id)) cloud.collection("img").doc(id).delete().catch(() => { }); synced.delete(id);
  }
  edit(() => { if (it.demo) S.hidden = cleanIds([...S.hidden, id]); else S.own = S.own.filter(x => x.id !== id); S.dirty = S.dirty.filter(c => c !== id); }); toast(title(it) + " removed");
}
const hold = w => { const it = curItem(w); w.hold = w.hold || !it ? null : it.id; renderAll(); };
$("hTop").onclick = () => hold(Wt); $("hBot").onclick = () => hold(Wb);
$("wTop").onclick = () => { const T = curItem(Wt); if (T) toggleDirty(T.id); }; $("wBot").onclick = () => { const B = curItem(Wb); if (B) toggleDirty(B.id); };
$("laundry").onclick = $("laundry2").onclick = () => { let was; edit(() => { was = S.dirty; S.dirty = []; }); toast(many(was.filter(c => BY.has(c)).length, "piece") + " clean and back in the spin", "Undo", () => setDirty(was, true)); };
$("bSpin").onclick = spin;
const dayName = (day, cap) => { if (day === ymd(new Date())) return cap ? "Today" : "today"; const [y, m, d] = day.split("-").map(Number); return fmt(new Date(y, m - 1, d)); };
const setDay = (day, v) => edit(() => { if (v) S.log[day] = v; else delete S.log[day]; });
function logDay(day, t, b) {
  let was; edit(() => { was = S.log[day]; S.log[day] = [t, b]; });
  const wet = [t, b].filter(id => S.dirty.includes(id)).map(id => title(BY.get(id)));
  toast((was && (was[0] !== t || was[1] !== b) ? "Replaced the outfit for " : "Logged for ") + dayName(day) + (wet.length ? ". Still in the wash: " + wet.join(" and ") : ""), "Undo", () => setDay(day, was));
}
function clearDay(day) { let was; edit(() => { was = S.log[day]; delete S.log[day]; }); if (was) toast("Cleared " + dayName(day), "Undo", () => setDay(day, was)); }
$("bWear").onclick = () => {
  unlock(); const T = curItem(Wt), B = curItem(Wb); if (!T || !B || spinning) return; const day = ymd(new Date()), v = S.log[day];
  if (v && v[0] === T.id && v[1] === B.id) clearDay(day); else logDay(day, T.id, B.id);
};
$("b3d").onclick = () => { unlock(); openFit(); };
const sndShow = () => { $("snd").textContent = S.sound ? "Sound on" : "Sound off"; };
$("snd").onclick = () => { const on = !S.sound; edit(() => { S.sound = on; }); if (S.sound) { unlock(); tick(Wt); } };
sndShow();
function view(name) { document.querySelectorAll("nav button").forEach(b => b.setAttribute("aria-pressed", b.dataset.view === name)); $("vCloset").hidden = name !== "closet"; $("vPairs").hidden = name !== "pairs"; cover(); }
/* What lies behind an open screen or window cannot be pressed or reached with the keyboard. */
const onOutfit = () => $("vCloset").hidden && $("vPairs").hidden && $("fit").hidden;
function cover() { const box = !$("dlg").hidden || !$("ed").hidden; document.querySelector("header").inert = $("vCloset").inert = $("vPairs").inert = $("fit").inert = box; $("stage").inert = $("panel").inert = box || !onOutfit(); }
document.querySelector("nav").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { closeFit(); view(b.dataset.view); } });

/* ───────────── adding a piece from a photo ───────────── */
const D = { queue: [], src: null, res: null, raf: 0, added: 0, busy: false };
const kindOf = () => (document.querySelector('#dlgF input[name=kind]:checked') || {}).value, keepOf = () => document.querySelector('#dlgF input[name=cut]:checked').value === "keep";
function nextCode(kind) { const used = new Set([...BY.values()].map(x => x.c)), pre = kind === "top" ? "TP-" : "BT-"; let n = (kind === "top" ? TOPS : BOTS).length + 1; while (used.has(pre + pad(n))) n++; return pre + pad(n); }
function dMsg(t, warn) { const m = $("dMsg"); m.textContent = t || ""; m.classList.toggle("warn", !!warn); }
function clearPhoto(msg) {
  D.src = D.res = null; $("drop").classList.add("empty"); $("prev").hidden = true; $("dropT").textContent = "Choose photos, or drop them here";
  $("dlgF").classList.add("bare"); $("dAdd").disabled = true; $("dSkip").hidden = true; $("nm").value = ""; $("cd").value = ""; $("tol").value = 50; $("tolRow").hidden = false;
  document.querySelector('#dlgF input[name=cut][value=cut]').checked = true; dMsg(msg || "");
}
function openDlg(kind) { view("outfit"); D.queue = []; D.added = 0; clearPhoto(); if (kind) document.querySelector('#dlgF input[name=kind][value=' + kind + ']').checked = true; if (!kindOf()) document.querySelector('#dlgF input[name=kind][value=top]').checked = true; $("dlg").hidden = false; cover(); $("file").focus({ preventScroll: true }); }
function closeDlg() { $("dlg").hidden = true; D.queue = []; D.src = D.res = null; cover(); $("add").focus({ preventScroll: true }); }
function leaveDlg() { if (D.busy) return; if (D.src) dMsg("Press Close to leave without adding " + (D.queue.length ? many(D.queue.length + 1, "photo") : "this photo") + ".", true); else closeDlg(); }    // a stray click or Escape does not throw photos away
function compute(first) {
  if (!D.src) return; const keep = keepOf(); D.res = cutout(D.src, { tol: +$("tol").value, keep });
  const c = D.res.canvas, pv = $("prev"); pv.width = c.width; pv.height = c.height; pv.getContext("2d").drawImage(c, 0, 0); pv.hidden = false;
  if (first && D.res.note) document.querySelectorAll('#dlgF input[name=kind]').forEach(r => { r.checked = false; });     // the photo's shape says nothing about the piece, so ask
  else if (first || !kindOf()) { const k = c.height / c.width > 1.22 ? "bot" : "top"; document.querySelector('#dlgF input[name=kind][value=' + k + ']').checked = true; $("cd").value = nextCode(k); }
  $("tolRow").hidden = keep || D.res.mode === "alpha";
  dMsg(D.res.note ? D.res.note + " Choose another photo, or pick Top or Bottom to add this one as a full picture." : (D.res.mode === "alpha" ? "Already cut out, so it comes in as it is." : D.queue.length ? D.queue.length + (D.queue.length === 1 ? " more photo" : " more photos") + " waiting after this one." : ""), !!D.res.note);
  $("drop").classList.remove("empty"); $("dropT").textContent = "Press to change the photo"; $("dAdd").disabled = !kindOf(); $("dSkip").hidden = !D.queue.length; $("dlgF").classList.remove("bare");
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
$("dlgF").addEventListener("change", e => { if (e.target.name === "cut") compute(false); if (e.target.name === "kind") $("dAdd").disabled = !D.res; if (e.target.name === "kind" && /^(TP|BT)-\d+$/.test($("cd").value)) $("cd").value = nextCode(kindOf()); });
$("dlgF").addEventListener("submit", async e => {
  e.preventDefault(); if (!D.res || D.busy) return; D.busy = true; $("dAdd").disabled = true;
  try {
    const kind = kindOf(), m = measure(D.res.canvas, kind, D.res.mode), id = "u-" + (Math.random().toString(36) + "00000000").slice(2, 10);
    const code = $("cd").value.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 8) || nextCode(kind), name = $("nm").value.trim().slice(0, 60);
    const blob = await toBlob(D.res.canvas);
    blobs.set(id, blob); urls.set(id, URL.createObjectURL(blob));
    try { await idb.put(id, { blob, synced: false }); } catch (err) { keeps = false; }
    edit(() => S.own.push({ id, k: kind, c: code, n: name, ...m }), id); D.added++; sendPhoto(id); toast((name || "New piece") + " added");
    await nextPhoto();
  } catch (err) { dMsg("That piece could not be saved. Try a smaller photo.", true); $("dAdd").disabled = false; }
  D.busy = false;
});
$("dSkip").onclick = nextPhoto; $("dClose").onclick = closeDlg;
$("dlg").addEventListener("pointerdown", e => { if (e.target === $("dlg")) leaveDlg(); });
$("add").onclick = () => openDlg(); 

/* ───────────── changing a piece's name or type ───────────── */
let edId = null;
function openEdit(id) {
  const x = S.own.find(o => o.id === id); if (!x) return; edId = id; $("edN").value = x.n; document.querySelector("#edF input[value=" + x.k + "]").checked = true; $("edMsg").textContent = "";
  $("ed").hidden = false; cover(); $("edN").focus();
}
function closeEdit() { const b = partsEl.querySelector('.ed[data-id="' + edId + '"]'); $("ed").hidden = true; edId = null; cover(); if (b) b.focus({ preventScroll: true }); }
$("edF").addEventListener("submit", async e => {
  e.preventDefault(); const id = edId, x = S.own.find(o => o.id === id); if (!x) { closeEdit(); return; }
  const n = $("edN").value.trim().slice(0, 60), k = document.querySelector("#edF input[name=ek]:checked").value; let more = {};
  if (k !== x.k) try { more = { ...measure(await loadImage(blobs.get(id)), k, x.photo ? "photo" : "cut"), k, c: nextCode(k) }; }      // a waistband sits elsewhere than a hem, so measure again
  catch (err) { $("edMsg").textContent = "The photo could not be read, so the type stays as it was."; return; }
  if (edId !== id) return;
  edit(() => { const y = S.own.find(o => o.id === id); if (y) Object.assign(y, more, { n }); }); closeEdit(); toast("Saved");
});
$("edX").onclick = closeEdit; $("ed").addEventListener("pointerdown", e => { if (e.target === $("ed")) closeEdit(); });

/* ───────────── backups ───────────── */
const many = (n, one) => n + " " + one + (n === 1 ? "" : "s");
let filing = false;
async function backup() {
  if (filing) return; filing = true;
  try {
    catchUp(); await loadOwn(); const photos = {}; for (const x of S.own) if (blobs.has(x.id)) photos[x.id] = await readURL(blobs.get(x.id));
    const lost = S.own.filter(x => !photos[x.id]).length, a = el("a"), u = URL.createObjectURL(new Blob([packBackup(S, photos, new Date().toISOString())], { type: "application/json" }));
    a.href = u; a.download = "almira-backup-" + ymd(new Date()) + ".json"; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
    toast(lost ? "Backup made, but " + many(lost, "photo") + " could not be read" : "Backup made. Look in your downloads.");
  } catch (e) { toast("The backup could not be made"); }
  filing = false;
}
async function restore(file) {
  if (filing) return; filing = true; const put = [];
  const undo = () => put.forEach(id => { idb.del(id).catch(() => { }); URL.revokeObjectURL(urls.get(id)); urls.delete(id); blobs.delete(id); });
  try {
    const r = readBackup(await file.text()); if (r.error) { toast(r.error); filing = false; return; }
    catchUp(); await loadOwn(); const have = new Set(S.own.map(x => x.id));
    for (const x of r.state.own) if (!have.has(x.id) || !urls.has(x.id)) {   // photos first, so the closet never lists a piece it cannot show
      const blob = await (await fetch(r.photos[x.id])).blob(); await idb.put(x.id, { blob, synced: false }); put.push(x.id); blobs.set(x.id, blob); urls.set(x.id, URL.createObjectURL(blob));
    }
    let was = null, days = 0;
    const ok = edit(() => { was = { ...S }; const next = merge(S, r.state); days = Object.keys(next.log).length - Object.keys(S.log).length; Object.assign(S, next, { hidden: next.hidden.filter(c => DEMO_ID.has(c)) }); });
    if (!ok) { edit(() => Object.assign(S, was)); throw new Error("full"); }
    if (put.length) rebuild();
    const got = [put.length && many(put.length, "piece"), days && many(days, "logged day")].filter(Boolean).join(" and ");
    toast((got ? "Restored " + got : "Your closet already has everything in that backup") + (r.lost ? ". " + many(r.lost, "piece") + " had no photo in the file" : ""));
  } catch (e) { undo(); rebuild(); toast("That could not be restored, so nothing was changed. The browser may be out of room."); }
  filing = false;
}
$("bBackup").onclick = backup; $("bRestore").onclick = () => $("fRestore").click();
$("fRestore").addEventListener("change", e => { const f = e.target.files[0]; e.target.value = ""; if (f) restore(f); });

/* ───────────── the fit, standing up ───────────── */
let fitMod = null, fitApi = null, fitNow = null;
const imgs = new Map();
function imgOf(it) {
  if (!imgs.has(it.src)) imgs.set(it.src, new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = it.src; }));
  return imgs.get(it.src);
}
function renderFit() {
  if (!fitNow) return; const T = BY.get(fitNow.t), B = BY.get(fitNow.b); if (!T || !B) { closeFit(); return; }
  const v = S.log[ymd(new Date())], logged = !!(v && v[0] === T.id && v[1] === B.id);
  setText($("fNames"), title(T) + "\n" + title(B)); setText($("fKick"), logged ? "You're wearing this today. Drag to turn it." : "Drag to turn it.");
  const both = isDirty(T) && isDirty(B), fd = $("fDirty"); fd.disabled = both; setText(fd, both ? "Both in the wash" : "Both need a wash");
  $("fUndo").hidden = !logged; $("fWear").hidden = logged;
}
async function openFit() {
  const T = curItem(Wt), B = curItem(Wb); if (!T || !B) return; view("outfit"); const me = fitNow = { t: T.id, b: B.id };
  $("fit").hidden = false; $("fitFlat").hidden = true; renderFit(); cover(); $("fDone").focus({ preventScroll: true });
  try { fitMod = fitMod || await import("./fit.js"); fitApi = fitApi || fitMod.createFit($("fitC"), { still, OV }); } catch (e) { fitApi = null; }
  const [a, b] = await Promise.all([imgOf(T), imgOf(B)]); if (fitNow !== me) return;
  if (fitApi && a && b) { $("fitC").hidden = false; fitApi.show(T, B, a, b); }
  else {                                                   // no 3D here: lay the two pieces flat, one over the other
    $("fitC").hidden = true; const box = $("fitFlat"), r = $("fit").getBoundingClientRect(), wT = .5 / T.bw, wB = .4 / B.ww, hT = wT * T.h / T.w, hB = wB * B.h / B.w;
    const U = Math.min((r.width - 40) / Math.max(wT, wB), (r.height - 190) / (hT + hB)); box.textContent = ""; box.hidden = false;
    if (a) { const i = a.cloneNode(); i.alt = ""; i.style.width = wT * U + "px"; i.style.position = "relative"; i.style.zIndex = 2; box.append(i); }
    if (b) { const i = b.cloneNode(); i.alt = ""; i.style.width = wB * U + "px"; i.style.marginTop = -(2 * OV + (T.dy || 0) * hT) * U + "px"; box.append(i); }
  }
}
function closeFit() { const back = $("fit").contains(document.activeElement); $("fit").hidden = true; fitNow = null; if (fitApi) fitApi.stop(); cover(); if (back) $("b3d").focus({ preventScroll: true }); }
$("fDone").onclick = closeFit;
$("fWear").onclick = () => { if (fitNow) logDay(ymd(new Date()), fitNow.t, fitNow.b); };
$("fUndo").onclick = () => clearDay(ymd(new Date()));
$("fDirty").onclick = () => { if (!fitNow) return; setDirty([fitNow.t, fitNow.b], true); toast("Both moved to the wash"); };

/* ───────────── start ───────────── */
function openToday() { const v = S.log[ymd(new Date())]; if (v) [Wt, Wb].forEach((w, j) => { const i = w.items.findIndex(x => x.id === v[j]); if (i >= 0) w.tgt = w.pos = w.last = i; }); }
rebuild(); openToday(); renderAll();
if (!still) { Wt.pos -= 2.4; Wb.pos -= 2.4; }
kick();
new ResizeObserver(() => { layout(); if (fitApi && !$("fit").hidden) fitApi.resize(); }).observe(stage);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
let dayKey = ymd(new Date());
setInterval(() => { const k = ymd(new Date()); if (k !== dayKey) { dayKey = k; renderAll(); } }, 60000);
loadOwn().then(() => { if (S.own.some(x => urls.has(x.id))) { rebuild(); if (!handled) { openToday(); changed(); } } storeNote(); initCloud(); });
