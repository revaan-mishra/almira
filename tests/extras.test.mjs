import { test } from "node:test"; import assert from "node:assert/strict";
import { SORTS, crown, fitted, placeOf, sameOn, spots, swapped } from "../extras.js";
import { KINDS, RAILS, factsOf, railOf, rails } from "../style.js";
import { DEMO } from "../samples.js"; import { BROW, NECK, hangsIn, places, standing } from "../figure.js"; import { seeded } from "../pick.js"; import { frontLine, ringOf } from "../rail.js";
import { blank, fill, stored } from "../data.js"; import { blankMore, cleanMore } from "../more.js";
const ALL = ["hat", "scarf", "tie", "belt", "bag", "watch", "glasses", "jewel", "socks"], hits = (a, b) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1e-9 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1e-9, box = q => ({ x: q.x - q.w / 2, y: q.y - q.h / 2, w: q.w, h: q.h });
const by = id => DEMO.find(x => x.id === id), OUTFITS = []; for (const top of DEMO.filter(x => x.k === "top" && x.neck)) for (const lay of [null, by("KN-01"), by("JK-01")]) for (const bot of DEMO.filter(x => x.k === "bot").slice(0, 4)) if (top !== lay) OUTFITS.push({ top, bot, lay, sho: by("SN-01") || DEMO.find(x => x.k === "sho") });
const some = rnd => ALL.filter(() => rnd() < .6).map((kind, i) => { const r = Math.exp((rnd() - .5) * 5); return { id: "u-" + kind, k: "ext", kind: kind === "socks" && rnd() < .5 ? "tights" : kind, w: 600, h: 600 / r }; });

test("nine kinds of extras, and tights, each on a rail with a name", () => {
  for (const k of [...ALL, "tights"]) { assert.ok(KINDS.ext[k] && KINDS.ext[k].n, k); assert.ok(RAILS.some(r => r[0] === railOf("ext", k)), k); }
  assert.deepEqual(Object.keys(KINDS.ext).sort(), [...ALL, "tights"].sort()); assert.equal(factsOf({ k: "ext" }, { kind: "tights" }).kind, "tights"); assert.deepEqual([...SORTS].sort(), [...ALL].sort());
  const list = rails([{ id: "a", k: "ext", kind: "bag" }, { id: "b", k: "sho", kind: "boots" }, { id: "c", k: "ext", kind: "hat" }, { id: "d", k: "top", kind: "tee" }], x => x.kind); assert.deepEqual(list.map(r => r[1][0].id), ["d", "b", "c", "a"], "after the clothes");
});
test("tights go where socks go, and an unknown kind still has a place", () => { assert.equal(placeOf("tights"), "socks"); assert.ok(SORTS.includes(placeOf("other"))); assert.ok(SORTS.includes(placeOf(undefined))); });
test("one of each kind at a time, always in the same order", () => {
  const kind = { a: "bag", b: "hat", c: "bag", d: "socks", e: "tights" }, of = id => kind[id]; let on = swapped([], "a", of); on = swapped(on, "b", of); assert.deepEqual(on, ["b", "a"]); on = swapped(on, "c", of); assert.deepEqual(on, ["b", "c"]); on = swapped(on, "c", of); assert.deepEqual(on, ["b"], "a second press takes it off");
  assert.deepEqual(swapped(swapped([], "d", of), "e", of), ["e"], "tights instead of socks"); assert.ok(sameOn(["a", "b"], ["b", "a"])); assert.ok(sameOn(undefined, [])); assert.ok(!sameOn(["a"], ["b"]));
});
test("no two of them overlap, whatever is on and whatever shape it has", () => {
  const rnd = seeded(8); for (let n = 0; n < 3000; n++) { const list = some(rnd), o = OUTFITS[n % OUTFITS.length], at = spots(list, places(o, {}, n % 2), { floor: .95 + rnd() * .2, side: .75 + rnd() }).map(q => ({ ...box(q), kind: q.e.kind })); assert.equal(at.length, list.length); for (let i = 0; i < at.length; i++) for (let j = 0; j < i; j++) assert.ok(!hits(at[i], at[j]), at[i].kind + " and " + at[j].kind); }
});
test("a hat covers no more than the back of a collar, and nothing else touches the clothes", () => {
  const rnd = seeded(9); for (let n = 0; n < 3000; n++) {
    const o = OUTFITS[n % OUTFITS.length], open = n % 2, b = places(o, {}, open), floor = b.sho.y + b.sho.h, at = spots(some(rnd), b, { floor, side: .75 + rnd() });
    for (const q of at) for (const k of Object.keys(b)) { const p = b[k], r = box(q); if (q.e.kind !== "hat") assert.ok(!hits(r, p), q.e.kind + " on " + o[k].id); else if (hits(r, p)) assert.ok(r.y + r.h - p.y < .026, "hat on " + o[k].id); }
  }
  for (const top of DEMO.filter(x => x.k === "top" && x.neck)) { const b = places({ top }, {}), [q] = spots([{ id: "u-hat", kind: "hat", w: 300, h: 200 }], b, { floor: 1, side: 1 }), front = top.neck.l[top.neck.l.length - 1][1] / 100 * b.top.h + b.top.y; assert.ok(q.y + q.h / 2 < Math.max(front, NECK(top)) , top.id); assert.ok(q.y + q.h / 2 > BROW(top), "and it does not float " + top.id); }
});
test("they stay inside the wardrobe, also when it is narrow and everything is on", () => {
  const all = ALL.map(kind => ({ id: "u-" + kind, kind, w: 500, h: 400 })), b = places(OUTFITS[0], {}); for (const side of [.7, .8, 1.2]) for (const q of spots(all, b, { floor: 1, side })) assert.ok(Math.abs(q.x) + q.w / 2 <= side + 1e-9, q.e.kind + " at " + side);
});
test("they lie on the stand in any wardrobe, along the line where the shoes stand", () => {
  const all = ALL.map(kind => ({ id: "u-" + kind, kind, w: 500, h: 400 })); for (const [W, H] of [[324, 380], [300, 300], [390, 460], [420, 330], [490, 600], [810, 690]]) {
    const ring = ringOf({ W, H, ...hangsIn(W, H) }), line = frontLine(ring), U = ring.full; assert.equal(line.rise(0), 0); assert.ok(line.far > .5 * U, W + "x" + H + " " + line.far / U); let was = 0; for (let x = 0; x <= line.far; x += 2) { assert.ok(line.rise(x) >= was); was = line.rise(x); }
    for (const q of spots(all, places(OUTFITS[0], {}), { floor: 1, side: line.far / U, rise: m => line.rise(m * U) / U })) if (q.x) { assert.ok(Math.abs(q.x) + q.w / 2 <= line.far / U + 1e-9); assert.ok(Math.abs(q.y + q.h / 2 - (1 - line.rise(Math.abs(q.x) * U) / U)) < 1e-9); }
  }
});
test("the outfit makes room for a hat, so the ring of the hook stays free", () => {
  const hat = { id: "u-hat", kind: "hat", w: 300, h: 260 }; for (const [W, H] of [[393, 380], [360, 300], [430, 460], [700, 300], [620, 560], [900, 640]]) for (const o of OUTFITS) {
    const G = hangsIn(W, H), over = crown([hat]), s = standing(o, {}, { W, H, rail: G.rail, floor: G.floor, most: G.full, over }), [q] = spots([hat], places(o, {}), { floor: (G.floor - s.y) / s.U, side: 1 }); assert.ok(s.y + (q.y - q.h / 2) * s.U > G.rail + .06 * s.U, [W, H, o.top.id, o.lay && o.lay.id].join(" "));
  }
  assert.equal(crown([]), 0); const o = OUTFITS[0], G = hangsIn(393, 380), all = { W: 393, H: 380, rail: G.rail, floor: G.floor, most: G.full }; assert.deepEqual(standing(o, {}, { ...all, over: 0 }), standing(o, {}, all), "without one nothing moves");
});
test("nothing is too thin to see", () => { for (const kind of [...ALL, "tights"]) for (const [w, h] of [[2000, 150], [150, 2000], [800, 800]]) { const f = fitted({ kind, w, h }); assert.ok(Math.max(f.w, f.h) >= .079 && Math.max(f.w, f.h) <= .35, kind); assert.ok(Math.abs(f.w / f.h - w / h) < 1e-6, "the shape stays"); } });
test("an outfit saved without extras opens as before", () => {
  const S = blank(); S.log["2026-12-01"] = ["SH-01", "TR-01"]; S.saved = [["SH-01", "TR-01", [["KN-01", true]], "BT-01"]]; const d = stored(S), T = blank(); fill(T, d.state, d.extras); assert.deepEqual(T.log, S.log); assert.deepEqual(T.saved, S.saved);
  const M = cleanMore({ v: 1 }); assert.deepEqual(M, blankMore()); const N = cleanMore({ with: { "2026-12-01": ["u-hat1"], [JSON.stringify(S.saved[0])]: ["u-bag1", "u-hat1"] } }); assert.deepEqual(N.with["2026-12-01"], ["u-hat1"]); assert.deepEqual(N.with[JSON.stringify(S.saved[0])], ["u-bag1", "u-hat1"]);
});
