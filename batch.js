/* Many photos at once: all of them on one screen, cut out. Rev presses the T-shirts and says T-shirt, and so on; names fill in by themselves.
   A photo that was chosen is written down at once and waits until it is in the closet or taken out, so nothing is lost when the app closes halfway. */
import { cutout, loadImage, loadLarge, measure, toBlob } from "./cut.js?v=53";
import { KINDS } from "./style.js?v=53";

export const MOST = 50, WAIT = "almira-wait"; const RAW = "~w", BIG = "~o", PLACES = [["top", "Top"], ["bot", "Bottom"], ["one", "One-piece"], ["lay", "Layer"], ["sho", "Shoes"], ["ext", "Extra"]], TWO = ["socks", "tights", "jewel"];
const low = t => /^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t, up = t => t ? t[0].toUpperCase() + t.slice(1) : t;
export const callIt = (colour, kind) => colour ? up(colour) + " " + low(kind) : kind;
/* What a piece probably is, by its shape alone. */
export const placeFor = (w, h) => h / w > 1.22 ? "bot" : h / w < .8 ? "sho" : "top";
/* The list of what waits: { id, raw } is only a photo so far; the others are cut out. look: Rev should look at it. at: where the piece was in the larger copy. */
export function cleanWaits(text) {
  let a; try { a = JSON.parse(text); } catch (e) { return []; } if (!Array.isArray(a)) return []; const out = [], seen = new Set(), size = v => Number.isInteger(v) && v > 0 && v < 20000;
  for (const x of a.slice(0, 500)) {
    if (!x || typeof x !== "object" || !/^u-[a-z0-9]{4,12}$/.test(x.id) || seen.has(x.id)) continue; if (x.raw === true) { seen.add(x.id); out.push({ id: x.id, raw: true }); continue; }
    if (!["cut", "alpha", "photo"].includes(x.mode) || !size(x.w) || !size(x.h) || !/^#[0-9a-f]{6}$/i.test(x.tone)) continue; seen.add(x.id); const named = KINDS[x.k] && Object.hasOwn(KINDS[x.k], x.kind);
    out.push({ id: x.id, mode: x.mode, w: x.w, h: x.h, tone: x.tone, ...(x.look === true && { look: true }), ...(named && { k: x.k, kind: x.kind }), ...(x.hand === true && { hand: true }), ...(Array.isArray(x.at) && x.at.length === 2 && x.at.every(v => Number.isInteger(v) && v >= 0 && v < 20000) && { at: x.at }) });
  }
  return out;
}

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }, OKAY = '<svg class="ok" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11"/><path d="M7 12.500l3.500 3.500L17 9"/></svg>', count = (n, w) => n + " " + w + (n === 1 ? "" : "s");
/* box: the window (#bt in index.html). app: what it needs from Almira:
   put(key, blob) -> kept or not, get(key) -> blob, del(keys), box: where the list is written, fix: see fix.js, twin(canvas, kind) -> the piece that looks like it, colour(tone), add([{ id, k, kind, n, m, blob }]), bin(id), unbin(id), toast, changed(), left(n) when it closes with n waiting, full(): no room. */
export function makeBatch(box, app) {
  const $ = q => box.querySelector(q), list = $("#btL"), go = $("#btGo"), msg = $("#btM"), acts = $("#btA"), chips = $("#btC"), places = $("#btK"), files = new Map(), urls = new Map(), chosen = new Set(); let all = [], on = false, tab = "top", mine = false, held = null, busy = false, turn = 0, added = 0, note = "";
  const read = () => { try { return cleanWaits(app.box.getItem(WAIT)); } catch (e) { return []; } }, bare = ({ id, raw, mode, w, h, tone, look, k, kind, hand, at }) => raw ? { id, raw } : { id, mode, w, h, tone, look, k, kind, hand, at }, save = () => { try { if (all.length) app.box.setItem(WAIT, JSON.stringify(all.map(bare))); else app.box.removeItem(WAIT); } catch (e) { } app.changed(); };
  const named = () => all.filter(x => x.k), open_ = () => all.filter(x => !x.k && !x.raw), picked = () => all.filter(x => chosen.has(x.id)), url = async x => { if (!urls.has(x.id)) { const b = await app.get(x.id); if (!b) return null; urls.set(x.id, URL.createObjectURL(b)); } return urls.get(x.id); }, drop = id => { if (urls.has(id)) URL.revokeObjectURL(urls.get(id)); urls.delete(id); files.delete(id); };
  const label = x => x.raw ? "Reading" : x.twin ? "Like one you have" : x.k ? callIt(app.colour(x.tone), KINDS[x.k][x.kind].n) : x.look ? "Look at this one" : "";
  function tile(x) {
    let li = list.querySelector('[data-id="' + x.id + '"]'); if (!li) { li = el("li"); li.dataset.id = x.id; const b = el("button"); b.type = "button"; b.onclick = () => press(x.id); b.insertAdjacentHTML("beforeend", OKAY); li.append(b, el("span")); list.append(li); }
    const b = li.firstChild, t = label(x), im = b.querySelector("img"); li.lastChild.textContent = t; li.classList.toggle("look", !!x.look && !x.k || !!x.twin); b.disabled = !!x.raw; b.setAttribute("aria-pressed", chosen.has(x.id)); b.setAttribute("aria-label", "Photo " + (all.indexOf(x) + 1) + (t ? ", " + t : ", no kind yet"));
    if (!x.raw && (!im || im.dataset.v !== String(x.v || 0))) url(x).then(u => { if (!u || !li.isConnected) return; const i = b.querySelector("img") || el("img"); i.alt = ""; i.draggable = false; i.dataset.v = x.v || 0; i.src = u; if (!i.parentNode) b.prepend(i); });
  }
  function show() {
    for (const li of [...list.children]) if (!all.some(x => x.id === li.dataset.id)) li.remove(); for (const id of [...chosen]) if (!all.some(x => x.id === id)) chosen.delete(id); all.forEach(tile); const n = picked().length, left = open_().length, ready = named().length, reading = all.filter(x => x.raw).length;
    $("h2").textContent = all.length ? count(all.length, "photo") : "Add photos"; go.textContent = ready ? "Add " + ready : "Add"; go.disabled = !ready || busy;
    const what = held && KINDS[held.k][held.kind].n; msg.textContent = note || (held ? "Press each photo of this kind, then " + what + " again to finish." : n ? n + " chosen. Now say what " + (n === 1 ? "it is." : "they are.") : reading ? "Reading " + count(reading, "photo") + "." : left ? "Press all the T-shirts, or slide across them. Then press T-shirt below." : ready ? "All of them have a name." : ""); note = "";
    const [rest, by, out] = acts.children; rest.hidden = !left || open_().every(x => chosen.has(x.id)); by.hidden = n !== 1; out.hidden = !n; for (const r of places.querySelectorAll("input")) r.checked = r.value === tab;
    if (chips.dataset.k !== tab) { chips.dataset.k = tab; chips.textContent = ""; for (const id in KINDS[tab]) { const b = el("button", null, KINDS[tab][id].n); b.type = "button"; b.dataset.kind = id; b.onclick = () => kindPress(tab, id); chips.append(b); } chips.scrollLeft = 0; } for (const b of chips.children) { b.disabled = !all.length; b.setAttribute("aria-pressed", !!held && held.k === tab && held.kind === b.dataset.kind); }
  }
  /* A kind that is pressed while nothing is chosen stays pressed, and every photo pressed after it is one. Pressed once more, or with another place, it lets go. */
  function kindPress(k, kind) { if (picked().length) { held = null; say(k, kind); return; } held = held && held.k === k && held.kind === kind ? null : { k, kind }; show(); }
  function give(l) { if (l.length === 1 && l[0].k === held.k && l[0].kind === held.kind) { const x = l[0]; delete x.k; delete x.kind; delete x.twin; save(); show(); return; } const { k, kind } = held; for (const x of l) chosen.add(x.id); say(k, kind); }
  function press(id) { if (held) { give(all.filter(x => x.id === id)); return; } if (chosen.has(id)) chosen.delete(id); else chosen.add(id); if (!chosen.size) mine = false; else if (chosen.size === 1 && !mine) { const x = picked()[0]; tab = x.k || placeFor(x.w, x.h); } show(); }
  const draw = async (id, max) => { const b = await app.get(id); return b ? loadImage(b, max) : null; };
  /* What a cut-out is, once it is made: kept under its own name, with its size and colour. */
  async function keep(x, r, mode) { const blob = await toBlob(r.canvas), m = measure(r.canvas, "top", mode); if (!(await app.put(x.id, blob))) { if (!x.raw) app.full(); return false; } drop(x.id); Object.assign(x, { mode, w: m.w, h: m.h, tone: m.tone, v: (x.v || 0) + 1 }); if (r.x === undefined) delete x.at; else x.at = [r.x, r.y]; return true; }
  /* No room for more: what was read stays, and the rest is left out instead of waiting for ever. Those photos are still where they were chosen. */
  function noRoom() { const l = all.filter(x => x.raw); all = all.filter(x => !x.raw); for (const x of l) { drop(x.id); app.del([x.id, x.id + RAW, x.id + BIG]); } save(); note = "This browser has no room for more photos. The other " + l.length + (l.length === 1 ? " was" : " were") + " left out."; if (on) show(); }
  /* One photo after the other, so the screen stays quick. The larger copy is made last, and only then does the photo itself go. */
  async function work() {
    const me = ++turn; let bad = 0; for (let x; me === turn && (x = all.find(y => y.raw)); ) {
      let src = null; const f = files.get(x.id) || await app.get(x.id + RAW).catch(() => null); try { src = await loadImage(f); } catch (e) { } if (me !== turn) return; if (!all.includes(x)) continue;
      if (!src) { all = all.filter(y => y !== x); bad++; app.del([x.id, x.id + RAW]); save(); note = (bad === 1 ? "One file" : bad + " files") + " could not be read as a photo. JPG, PNG and WebP work."; if (on) show(); continue; }
      const r = cutout(src); if (!(await keep(x, r, r.mode))) { noRoom(); return; } delete x.raw; if (r.note || r.edge || r.unsure || r.mode === "photo") x.look = true; await app.put(x.id + BIG, await loadLarge(f).catch(() => null)); files.delete(x.id); app.del([x.id + RAW]); save(); if (on) show(); await new Promise(r => setTimeout(r));
    }
  }
  /* Two shoes are two shapes, so a pair is cut out again as one. */
  async function pair(x) { if (x.hand || x.mode !== "cut" || !x.at) return; const src = await draw(x.id + BIG); if (!src) return; const r = cutout(src, { pair: true }); if (r.mode === "cut" && all.includes(x) && await keep(x, r, r.mode)) { save(); if (on) tile(x); } }
  function say(k, kind) {
    const l = picked(); if (!l.length) return; for (const x of l) { x.k = k; x.kind = kind; delete x.twin; } chosen.clear(); mine = false; save(); show();
    (async () => { for (const x of l) { if (k === "sho" || TWO.includes(kind)) await pair(x); const c = await draw(x.id), y = c && await app.twin(c, kind); if (x.kind === kind && all.includes(x)) { x.twin = !!y; if (on) tile(x); } } })().catch(() => { });
  }
  function takeOut() {
    const l = picked(), was = [...all]; if (!l.length) return; all = all.filter(x => !l.includes(x)); chosen.clear(); save(); show(); for (const x of l) { app.bin(x.id); if (x.raw) app.del([x.id + RAW]); }
    app.toast(count(l.length, "photo") + " taken out", "Undo", () => { for (const x of l) app.unbin(x.id); all = [...was.filter(x => all.includes(x) || l.includes(x)), ...all.filter(x => !was.includes(x))]; save(); list.textContent = ""; show(); });
  }
  async function byHand() {
    const x = picked()[0]; if (!x) return; const cut = await draw(x.id), whole = x.at && await draw(x.id + BIG); if (!cut || !all.includes(x)) return; const pair = x.k === "sho" || TWO.includes(x.kind), back = () => { box.inert = false; acts.children[1].focus({ preventScroll: true }); }; box.inert = true;
    app.fix.open({ photo: whole || cut, cut, x: whole ? x.at[0] : 0, y: whole ? x.at[1] : 0, hand: !whole || !!x.hand, left: back, again: c => whole ? cutout(c, { pair }) : { canvas: c, x: 0, y: 0 }, done: async r => { back(); const same = whole && r.photo.width === whole.width && r.photo.height === whole.height; if (!(await keep(x, { canvas: r.canvas, ...(same && { x: r.x, y: r.y }) }, r.hand || x.mode === "photo" && whole ? "cut" : x.mode))) return; if (r.hand) x.hand = true; else delete x.hand; delete x.look; save(); if (on) show(); } });
  }
  async function add() {
    const l = named(); if (!l.length || busy) return; busy = true; show(); const out = [];
    try { for (const x of l) { const blob = await app.get(x.id), c = blob && await loadImage(blob, 4000); if (c) out.push({ id: x.id, k: x.k, kind: x.kind, n: callIt(app.colour(x.tone), KINDS[x.k][x.kind].n), m: measure(c, x.k, x.mode), blob }); } if (out.length) app.add(out); } catch (e) { busy = false; note = "Those could not be added. Try again."; show(); return; }
    const gone = new Set(out.map(x => x.id)); all = all.filter(x => !gone.has(x.id)); for (const id of gone) drop(id); added += gone.size; busy = false; save(); if (all.length) { note = gone.size + (gone.size === 1 ? " is" : " are") + " in the closet. " + (all.length === 1 ? "One still waits" : all.length + " still wait") + " for a name."; show(); } else close();
  }
  function begin() { on = true; added = 0; chosen.clear(); mine = false; held = null; list.textContent = ""; box.hidden = false; show(); const h = $("h2"); h.tabIndex = -1; h.focus({ preventScroll: true }); app.changed(); work(); }
  function close() { if (!on) return; on = false; box.hidden = true; list.textContent = ""; for (const id of [...urls.keys()]) { URL.revokeObjectURL(urls.get(id)); urls.delete(id); } app.changed(); app.left(all.length, added); }
  for (const [k, t] of PLACES) { const l = el("label"), i = el("input"); i.type = "radio"; i.name = "btk"; i.value = k; i.onchange = () => { tab = k; mine = true; held = null; show(); }; l.append(i, el("span", null, t)); places.append(l); }
  const [rest, by, out] = acts.children; rest.onclick = () => { held = null; for (const x of open_()) chosen.add(x.id); if (!mine) { const x = picked()[0]; tab = placeFor(x.w, x.h); } show(); }; by.onclick = byHand; out.onclick = takeOut; go.onclick = add; $("#btX").onclick = close;
  /* A slide across the photos chooses all it passes, as in Photos. Up and down scrolls. Starting on a chosen one, it lets go instead. */
  let slide = null; const at = (x, y) => { const li = document.elementFromPoint(x, y)?.closest("#btL li"); return li ? all.findIndex(o => o.id === li.dataset.id) : -1; };
  list.addEventListener("pointerdown", e => { slide = null; if (!e.isPrimary || e.button) return; const i = at(e.clientX, e.clientY); if (i >= 0) slide = { i, x: e.clientX, y: e.clientY, was: null }; });
  list.addEventListener("pointermove", e => {
    if (!slide || !e.isPrimary) return; const dx = Math.abs(e.clientX - slide.x), dy = Math.abs(e.clientY - slide.y); if (!slide.was) { if (dx < 14 || dx < dy * 1.2) { if (dy > 20) slide = null; return; } slide.was = new Set(chosen); slide.add = !!held || !chosen.has(all[slide.i].id); try { list.setPointerCapture(e.pointerId); } catch (x) { } }
    const j = at(e.clientX, e.clientY); if (j < 0 || j === slide.j) return; slide.j = j; chosen.clear(); for (const id of slide.was) chosen.add(id); for (const x of all.slice(Math.min(slide.i, j), Math.max(slide.i, j) + 1)) if (!x.raw) { if (slide.add) chosen.add(x.id); else chosen.delete(x.id); } if (!held && chosen.size && !mine) { const x = picked()[0]; tab = x.k || placeFor(x.w, x.h); } show();
  });
  const lift = () => { const s = slide; slide = null; if (!s || !s.was) return; addEventListener("click", hush, { capture: true, once: true }); setTimeout(() => removeEventListener("click", hush, true), 60); if (held && picked().length) say(held.k, held.kind); }, hush = e => { e.preventDefault(); e.stopPropagation(); };      // the press that ends a slide is no press
  list.addEventListener("pointerup", lift); list.addEventListener("pointercancel", lift);
  return {
    /* New photos. Each is written down before anything is done with it. */
    async start(fs) {
      if (!all.length) all = read(); const some = fs.slice(0, Math.max(0, MOST - all.length)), fresh = some.map(f => { const id = "u-" + (Math.random().toString(36) + "00000000").slice(2, 10); files.set(id, f); return { id, raw: true }; }); all.push(...fresh); if (some.length < fs.length) note = "Fifty at a time. Add the other " + (fs.length - some.length) + " afterwards."; save(); if (on) show(); else begin();
      for (const x of fresh) if (x.raw) await app.put(x.id + RAW, files.get(x.id)).then(() => { if (!x.raw) app.del([x.id + RAW]); }).catch(() => { });
    },
    open() { all = read(); if (all.length) begin(); }, close, get on() { return on; }, waiting: () => on || all.length ? all.length : read().length
  };
}
