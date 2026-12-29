// Run from the repo folder with: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { beside, BROW, extent, feet, hang, NECK, OV, places, room, standing, tuck } from "../figure.js";

const inside = (span, at) => { const { k, dx } = room(span, at), left = at.x + dx + span.x0 * at.U * k, right = at.x + dx + span.x1 * at.U * k; assert.ok(left >= at.edge - .001 && right <= at.width - at.edge + .001, left + " to " + right); return { k, dx }; };
test("an outfit that fits stays where it is, at full size", () => assert.deepEqual(room({ x0: -.3, x1: .5 }, { width: 500, x: 220, U: 400, edge: 20 }), { k: 1, dx: 0, dy: 0 }));
test("one that sticks out at a side is moved, not made smaller", () => { const { k, dx } = inside({ x0: -.3, x1: .7 }, { width: 500, x: 220, U: 400, edge: 20 }); assert.equal(k, 1); assert.ok(dx < 0); });
test("one that is too wide is made just small enough", () => { const { k } = inside({ x0: -.65, x1: .75 }, { width: 460, x: 170, U: 380, edge: 20 }); assert.ok(k < 1 && k > .7); });

/* ── the waist: no gap between a hem and a waistband ── */
const photo = edge => (x, y) => x > 5 && x < 95 && edge(x, y), TOP = { k: "top", w: 600, h: 600, bw: .7, ax: .5 }, BOT = { k: "bot", w: 600, h: 960, ww: .6, ax: .5 };
const low = (it, dy) => { const h = (it.k === "top" ? .5 / it.bw : .4 / it.ww) * it.h / it.w; return (i) => OV + dy * h - i / 100 * h; };      // how far past the waist line cloth reaches where the photo has i rows of nothing
test("a hem that reaches the photo's edge all along stays where it was", () => { assert.equal(tuck({ ...TOP, dy: .02 }, photo(() => true)), .02); assert.equal(tuck(BOT, photo(() => true)), 0); });
test("a hem that curves up at one side is lowered until it reaches the waist there", () => { const d = tuck(TOP, photo((x, y) => y < 92 + (x < 50 ? 0 : 6))); assert.ok(d > 0 && low(TOP, d)(8) > 0, d); });
test("a waistband that dips in the middle is raised until it reaches the waist there", () => { const d = tuck(BOT, photo((x, y) => y >= (x > 40 && x < 60 ? 7 : 0))); assert.ok(d > 0 && low(BOT, d)(7) > 0, d); });
test("doing it twice changes nothing more", () => { const on = photo((x, y) => y < 90), d = tuck(TOP, on); assert.equal(tuck({ ...TOP, dy: d }, on), d); });
test("full pictures, layers and shoes are left alone", () => { for (const x of [{ ...TOP, photo: true }, { ...TOP, k: "lay" }, { ...TOP, k: "sho" }]) assert.equal(tuck({ ...x, dy: .05 }, photo((x, y) => y < 80)), .05); });
test("a photo with hardly any cloth cannot push a piece away", () => assert.ok(tuck(TOP, photo((x, y) => y < 62)) <= .16));
const upDown = (span, at) => { const { k, dy } = room({ x0: -.3, x1: .3, ...span }, { width: 900, x: 450, edge: 10, waist: U => (at.high - 2 * U) / 2 + U, ...at }), u = at.U * k, y = (at.high - 2 * u) / 2 + u + dy; assert.ok(y + span.y0 * u >= -.001 && y + span.y1 * u <= at.high + .001, y + span.y0 * u + " to " + (y + span.y1 * u)); return { k, dy }; };
test("a high collar moves the outfit down, and does not make it smaller", () => { const { k, dy } = upDown({ y0: -1.07, y1: .9 }, { high: 400, U: 200 }); assert.equal(k, 1); assert.ok(dy > 13 && dy < 15); });
test("an outfit with room above and below stays where it is", () => assert.deepEqual(upDown({ y0: -.8, y1: .9 }, { high: 400, U: 200 }), { k: 1, dy: 0 }));
test("one taller than its picture is made smaller, no more than it takes", () => assert.ok(Math.abs(upDown({ y0: -1.2, y1: 1 }, { high: 400, U: 200 }).k - 400 / 440) < 1e-9));

/* ── shoes ── */
/* A photo that only has to say where it has cloth. */
globalThis.OffscreenCanvas ??= class { getContext() { let on; return { drawImage(img) { on = img.on; }, getImageData: () => { const data = new Uint8ClampedArray(40000); for (let y = 0; y < 100; y++) for (let x = 0; x < 100; x++) data[(y * 100 + x) * 4 + 3] = on(x, y) ? 255 : 0; return { data }; } }; } };
const front = { id: "f", w: 400, h: 430 }, side = { id: "s", w: 900, h: 420 }, legsOf = { id: "b", k: "bot", w: 600, h: 960, ww: .6, ax: .5 };
const imgs = { f: { on: (x, y) => x < 44 || x > 56 }, s: { on: () => true }, b: { on: (x, y) => y < 40 ? x > 15 && x < 85 : x > 12 && x < 42 || x > 58 && x < 88 } };
test("a photo from the front is split, and each shoe stands under its own leg", () => {
  const f = feet(front, legsOf, imgs); assert.equal(f.length, 2); assert.ok(f[0].x < -.07 && f[1].x > .07, f.map(q => q.x).join()); assert.ok(f[0].x + f[0].w / 2 < f[1].x - f[1].w / 2 + .02, "they do not stand in each other"); assert.equal(f[0].u1, f[1].u0); assert.ok(f[0].u1 > .44 && f[0].u1 < .57);
});
test("a photo from the side stays together, in the middle", () => assert.deepEqual(feet(side, legsOf, imgs).map(q => [q.u0, q.u1, q.x]), [[0, 1, 0]]));
test("shoes that touch in a photo from the front stay together too", () => assert.equal(feet({ ...front, id: "t" }, legsOf, { ...imgs, t: { on: () => true } }).length, 1));
test("without trousers the shoes still stand apart", () => { const f = feet(front, null, imgs); assert.equal(f.length, 2); assert.equal(f[0].x, -f[1].x); });

/* ── dresses and jumpsuits: a piece that is top and bottom at once ── */
const gown = { id: "g", k: "one", w: 600, h: 1100, bw: .55, ww: .7, ax: .5, dy: 0, neck: { l: [[40, 1], [50, 8]], r: [[60, 1], [50, 8]], back: 3 } }, suitOf = { ...gown, id: "j", w: 500, h: 1500 }, shirt = { id: "t", k: "top", w: 600, h: 700, bw: .66, ax: .5, dy: 0, neck: { l: [[40, 1]], r: [[60, 1]], back: 5 } }, coat = { id: "c", k: "lay", w: 700, h: 900, bw: .6, ax: .5, dy: 0, seam: [[50, 20], [50, 98]], neck: { l: [[40, 1], [50, 20]], r: [[60, 1], [50, 20]], back: 4 } };
const cloths = { ...imgs, g: { on: (x, y) => x > 20 && x < 80 }, j: { on: (x, y) => y < 50 ? x > 25 && x < 75 : x > 25 && x < 47 || x > 53 && x < 75 } };
test("a dress hangs by its neck where a shirt does, and is as long as it is", () => {
  const p = places({ top: gown }, cloths).top; assert.ok(Math.abs(NECK(gown) - NECK(shirt)) < .1, NECK(gown) + " " + NECK(shirt)); assert.ok(Math.abs(p.h / p.w - 1100 / 600) < 1e-9 && p.y + p.h > .3 && p.y === BROW(gown), JSON.stringify(p)); assert.ok(Math.abs(p.w * gown.bw - .46) < 1e-9);
});
test("nothing hangs past the ankles, however narrow it was measured", () => { const p = places({ top: { ...gown, bw: .25 } }, cloths).top; assert.ok(p.y + p.h < .92 && p.y + p.h > .8, p.y + p.h); });
test("shoes stand under a dress in the middle, and under the legs of a jumpsuit", () => {
  const f = feet(front, gown, cloths); assert.deepEqual(f.map(q => q.x), [-.085, .085]); const s = beside(front, gown, cloths), p = places({ top: gown, sho: front }, cloths); assert.ok(Math.abs(s.x) < .001 && s.y > p.top.y + p.top.h - s.h * .5); assert.equal(p.sho.y, s.y - s.h / 2);
  const legs = feet(front, suitOf, cloths); assert.equal(legs.length, 2); assert.ok(Math.abs(legs[0].x + legs[1].x) < .02 && legs[1].x > .073, JSON.stringify(legs));
});
test("a jacket hangs over a dress as it does over a shirt, and the dress comes up to its neck", () => {
  for (const open of [0, 1]) { const alone_ = places({ top: gown }, cloths).top, p = places({ top: gown, lay: coat }, cloths, open), q = places({ top: shirt, lay: coat }, cloths, open), H = hang(gown, coat, open), k = p.top.h / alone_.h, foot = .89; assert.ok(Math.abs(p.lay.y - q.lay.y) < .08 && p.lay.h === q.lay.h); assert.ok(k > 1 && k < 1.2 && Math.abs(p.top.w / alone_.w - k) < 1e-9);
    assert.ok(Math.abs(p.lay.y + coat.neck.back / 100 * p.lay.h - (p.top.y + gown.neck.back / 100 * p.top.h)) < 1e-9); assert.ok(Math.abs((foot - p.top.y - p.top.h) / k - (foot - alone_.y - alone_.h)) < .01); assert.ok(p.lay.y + p.lay.h < p.top.y + p.top.h && !H.hood); }
});
test("all of a wide dress counts when room is made for it, also under a jacket", () => {
  const wide = { ...gown, bw: .3, h: 700 }, a = extent({ top: wide }, cloths), b = extent({ top: wide, lay: coat }, cloths), half = places({ top: wide }, cloths).top.w / 2; assert.ok(a.x1 >= half - 1e-9 && b.x1 >= half - 1e-9); const s = standing({ top: gown, sho: front }, cloths, { W: 300, H: 600, rail: 40, floor: 540 }); assert.ok(s.y + s.e.y0 * s.U > 40 && s.y + s.e.y1 * s.U < 540);
});
