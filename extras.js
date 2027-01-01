/* Extras: what finishes an outfit. Hats, scarves, ties, belts, bags, watches, glasses, jewellery, socks and tights. One of each kind at a time, always a photo of the real thing, never a drawing.
   A hat sits over the hook, where a head would be, and covers no more than the back of a collar. Everything else lies on the stand by the feet, along its front edge, so nothing else ever touches the clothes. */
import { places } from "./figure.js?v=51";
/* The most room each kind takes, in units (see figure.js), and in which order they are listed. */
const ROOM = { hat: [.3, .2], glasses: [.14, .08], scarf: [.16, .28], tie: [.08, .28], belt: [.14, .14], watch: [.08, .14], jewel: [.09, .1], bag: [.22, .25], socks: [.12, .15] }, LEFT = ["belt", "tie", "watch", "glasses"], RIGHT = ["bag", "scarf", "socks", "jewel"], GAP = .035, OVER = .024;
export const SORTS = Object.keys(ROOM);
/* Tights go where socks go. A kind nobody knows is laid down like a bag. */
export const placeOf = kind => kind === "tights" ? "socks" : SORTS.includes(kind) ? kind : "bag";
/* How big one is. Something long and thin, such as a belt laid out straight, may be longer, or it would hardly be seen. */
export function fitted(e) { const [w, h] = ROOM[placeOf(e.kind)], k = Math.max(Math.min(w / e.w, h / e.h), Math.min(.03 / Math.min(e.w, e.h), .32 / Math.max(e.w, e.h))); return { e, w: e.w * k, h: e.h * k }; }
/* What is on after a press on this one: it goes on instead of the other of its kind, or comes off. kind: tells what an id is. */
export function swapped(on, id, kind) { const at = x => SORTS.indexOf(placeOf(kind(x))), rest = on.filter(x => x !== id && at(x) !== at(id)); return (on.includes(id) ? rest : [...rest, id]).sort((a, b) => at(a) - at(b)); }
export const sameOn = (a, b) => JSON.stringify([...(a || [])].sort()) === JSON.stringify([...(b || [])].sort());
/* How far a hat reaches over the clothes, so an outfit can leave room for it below the rail. */
export const crown = list => { const h = list.find(e => e.kind === "hat"); return h ? fitted(h).h - OVER : 0; };
/* Where each one goes: its middle, in units from the waist and the centre line, and its size. at: where the clothes are, from places() in figure.js. floor: how far below the waist the shoes stand. side: how far there is room to each side; when a row is too long for that, all of it gets smaller. rise: how much higher the stand's front edge is that far aside. */
export function spots(list, at, { floor, side = 1 / 0, rise = m => .36 * m * m }) {
  const all = list.map(fitted), out = [], hat = all.find(q => q.e.kind === "hat"), up = Math.min(...[at.top, at.lay].filter(Boolean).map(b => b.y)); if (hat) out.push({ ...hat, x: 0, y: (up < 0 ? up : -.9) + OVER - hat.h / 2 });
  for (const [way, kinds] of [[-1, LEFT], [1, RIGHT]]) {
    const row = kinds.map(k => all.find(q => q !== hat && placeOf(q.e.kind) === k)).filter(Boolean); if (!row.length) continue;
    const low = floor - rise(Math.min(side, 1)) - Math.max(...row.map(q => q.h)), reach = Object.values(at).filter(b => b.y + b.h > low).map(b => way < 0 ? -b.x : b.x + b.w), from = Math.max(.24, ...reach) + .03, k = Math.min(1, Math.max(.05, side - from) / (row.reduce((n, q) => n + q.w, 0) + GAP * (row.length - 1))); let x = from;
    for (const q of row) { const w = q.w * k, h = q.h * k, m = x + w / 2; out.push({ e: q.e, w, h, x: way * m, y: floor - rise(m) - h / 2 }); x += w + GAP * k; }
  }
  return out;
}
/* The same for a whole outfit, whose layer may be worn open or closed. Without a floor of its own it stands on the soles of the shoes. */
export function extrasAt(list, o, imgs, how) {
  if (!list.length) return []; const at = places(o, imgs, 0), { sho, bot } = at; if (o.top && o.lay) at.top.y = Math.min(at.top.y, places({ top: o.top, lay: o.lay }, imgs, 1).top.y);
  return spots(list, at, { floor: sho ? sho.y + sho.h : bot ? Math.max(.9, bot.y + bot.h + .04) : .9, ...how });
}
/* Draws them. drop: how far above their place they still are. */
export function layDown(g, all, imgs, { x, y, U, drop = 0 }) { for (const q of all) { const img = imgs[q.e.id]; if (img) g.drawImage(img, x + (q.x - q.w / 2) * U, y + (q.y - q.h / 2 - drop) * U, q.w * U, q.h * U); } }

/* ── from the first sketch ──
   Extras used to be kept apart, in a store of their own. They move to the closet once; done() then takes the old store away. The ids stay recognisable, so a move that was cut short can start again without making anything twice. */
const SKETCH = "almira-sketch-extras";
export function sketched() {
  return new Promise(ok => {
    let r; try { r = indexedDB.open(SKETCH, 1); } catch (e) { ok(null); return; } r.onupgradeneeded = () => r.transaction.abort(); r.onerror = e => { e.preventDefault(); ok(null); };      // there is none, and this makes none
    r.onsuccess = () => { const d = r.result; if (!d.objectStoreNames.contains("x")) { d.close(); ok(null); return; } const q = d.transaction("x").objectStore("x").getAll(), end = v => { d.close(); ok(v); }; q.onerror = () => end(null); q.onsuccess = () => end({ list: q.result.filter(x => x && x.blob).map(x => ({ id: "u-" + (String(x.id).toLowerCase().replace(/[^a-z0-9]/g, "") + "0000").slice(0, 12), kind: x.kind, on: x.on === true, blob: x.blob })), done: () => new Promise(gone => { const z = indexedDB.deleteDatabase(SKETCH); z.onsuccess = z.onerror = z.onblocked = () => gone(); }) }); };
  });
}
