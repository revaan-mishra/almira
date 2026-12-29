/* Extras: what finishes an outfit. Hats, scarves, ties, belts, bags, watches, glasses, jewellery and socks. One of each kind at a time, always a photo of the real thing, never a drawing.
   In this sketch they are kept apart from the closet, in a store of their own, so nothing saved changes. */
import { cutout, loadImage, toBlob } from "./cut.js?v=27";
import { NECK } from "./figure.js?v=27";
export const EXTRAS = { hat: "Hat", scarf: "Scarf", tie: "Tie", belt: "Belt", bag: "Bag", watch: "Watch", glasses: "Glasses", jewel: "Jewellery", socks: "Socks" };
/* Where each kind goes, in units from the waist and the centre line, and the most room it takes. A hat sits over the hook, where a head would be. A scarf and a tie hang from the neck. Everything else lies on the stand by the feet, along its front edge, so it never covers an outfit. */
const ROOM = { hat: [.3, .2], scarf: [.3, .62], tie: [.1, .52], bag: [.22, .25], belt: [.13, .13], watch: [.08, .14], glasses: [.14, .08], jewel: [.09, .1], socks: [.12, .15] }, LEFT = ["belt", "watch", "glasses"], RIGHT = ["bag", "socks", "jewel"];
/* floor: how far below the waist the shoes stand. leg: how far the trousers reach to the side. */
export function spots(list, { top, lay }, { floor, leg }) {
  const neck = top ? Math.min(NECK(top), lay ? NECK(lay, true) : 1 / 0) : -.95, sized = list.map(e => { const [mw, mh] = ROOM[e.kind], k = Math.min(mw / e.w, mh / e.h); return { e, w: e.w * k, h: e.h * k }; }), out = [];
  for (const q of sized) if (q.e.kind === "hat") out.push({ ...q, x: 0, y: neck + .035 - q.h / 2 }); else if (q.e.kind === "scarf" || q.e.kind === "tie") out.push({ ...q, x: 0, y: neck + (q.e.kind === "tie" ? .055 : .01) + q.h / 2 });
  for (const [side, kinds] of [[-1, LEFT], [1, RIGHT]]) { let x = Math.max(.27, leg + .03); for (const k of kinds) { const q = sized.find(z => z.e.kind === k); if (!q) continue; const m = x + q.w / 2; out.push({ ...q, x: side * m, y: floor - .36 * m * m - q.h / 2 }); x += q.w + .035; } }
  return out;
}
const db = () => new Promise((ok, no) => { const r = indexedDB.open("almira-sketch-extras", 1); r.onupgradeneeded = () => r.result.createObjectStore("x", { keyPath: "id" }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const ask = async (mode, f) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction("x", mode), r = f(t.objectStore("x")); t.oncomplete = () => { d.close(); ok(r.result); }; t.onerror = () => { d.close(); no(t.error); }; }); };
export function makeExtras(changed) {
  let all = []; const image = blob => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(blob); });
  const put = x => ask("readwrite", s => s.put({ id: x.id, kind: x.kind, blob: x.blob, on: x.on })).catch(() => { });
  ask("readonly", s => s.getAll()).then(async list => { for (const x of list || []) try { const img = await image(x.blob); all.push({ ...x, img, w: img.naturalWidth, h: img.naturalHeight }); } catch (e) { } if (all.length) changed(); }).catch(() => { });
  return {
    all: () => all, on: () => all.filter(x => x.on), async add(kind, file) { const r = cutout(await loadImage(file), { pair: kind === "socks" }), blob = await toBlob(r.canvas), img = await image(blob), x = { id: "x" + Date.now().toString(36), kind, blob, img, w: img.naturalWidth, h: img.naturalHeight, on: false }; all.push(x); this.putOn(x, true); return r.note; },
    putOn(x, on) { for (const y of all) if (y.kind === x.kind && y.on && y !== x) { y.on = false; put(y); } x.on = on; put(x); changed(); }, remove(x) { all = all.filter(y => y !== x); ask("readwrite", s => s.delete(x.id)).catch(() => { }); changed(); }
  };
}
