// Run from the repo folder with: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { hangsIn } from "../figure.js";
import { landing, aside, gaps, ringOf, spotOf, stopFor } from "../rail.js";

/* The room inside the wardrobe at the window sizes it was measured at, from 320x480 to 1920x1080. */
const BOXES = "266x195 306x275 306x331 320x261 334x377 334x553 345x423 371x448 405x241 413x273 593x529 354x233 354x273 303x332 409x332 489x322 663x735 733x815 478x542 683x504 812x709 986x833 974x956".split(" ").map(s => s.split("x").map(Number));
const every = f => { for (const [W, H] of BOXES) f(ringOf({ W, H, ...hangsIn(W, H) }), W + "x" + H); };
/* Half the width of an outfit at full size. The widest one there can be fills the wardrobe: see standing in figure.js. */
const half = (ring, w) => Math.min(w * ring.full, ring.W * .475);

test("the outfit in front stands in the middle at full size, and what is further round is smaller and further out", () => every((ring, at) => {
  const [a, b] = [spotOf(ring, 0), spotOf(ring, 1)]; assert.equal(a.s, 1, at); assert.equal(a.x, ring.W / 2, at); assert.ok(b.s < 1 && b.s > .4, at); assert.ok(b.x > a.x && b.x < ring.W, at);
  for (const d of [.3, 1, 1.4]) assert.ok(Math.abs(spotOf(ring, d).x + spotOf(ring, -d).x - ring.W) < 1e-6, at + ": the same on both sides");
}));
test("no gap is ever under 6 pixels, however wide the clothes are", () => every((ring, at) => {
  for (let f = .15; f < 1.4; f += .05) for (let s = .15; s < 1.4; s += .05) for (const g of gaps(ring, [half(ring, s), half(ring, f), half(ring, s)])) assert.ok(g >= 6, at + ": " + g + " with " + [f, s]);
}));
test("an outfit at the side never runs off the wardrobe", () => every((ring, at) => {
  for (let f = .15; f < 1.4; f += .05) for (let s = .15; s < 1.4; s += .05) { const q = aside(ring, half(ring, f), half(ring, s)); if (q.shown) assert.ok(q.x + q.w <= ring.W / 2 - 2, at + " with " + [f, s]); }
}));
test("ordinary clothes always have an outfit at each side", () => every((ring, at) => { for (const [f, s] of [[.4, .4], [.48, .45], [.51, .51]]) assert.equal(gaps(ring, [half(ring, s), half(ring, f), half(ring, s)]).length, 2, at + " with " + [f, s]); }));
test("clothes that fit stay exactly where the ring has them", () => { const ring = ringOf({ W: 812, H: 709, ...hangsIn(812, 709) }), q = aside(ring, half(ring, .45), half(ring, .45)); assert.equal(q.k, 1); assert.ok(Math.abs(q.x - (spotOf(ring, 1).x - ring.W / 2)) < 1e-6); });

test("ordinary clothes at the side hang from the ring, not beside it", () => every((ring, at) => { const on = spotOf(ring, 1).x - ring.W / 2; for (const f of [.39, .44, .49]) for (const w of [.39, .44, .49]) { const q = aside(ring, half(ring, f), half(ring, w)); assert.ok(Math.abs(q.x - on) <= 7, at + ": " + (q.x - on).toFixed(1) + " pixels off with " + [f, w]); } }));
test("what cannot hang near the ring stays out of sight", () => every((ring, at) => { const on = spotOf(ring, 1).x - ring.W / 2; for (let f = .15; f < 1.4; f += .05) for (let w = .15; w < 1.4; w += .05) { const q = aside(ring, half(ring, f), half(ring, w)); if (q.shown) assert.ok(Math.abs(q.x - on) <= Math.max(8, ring.W * .02) + 1e-6, at + ": " + (q.x - on).toFixed(1) + " pixels off with " + [f, w]); } }));

test("on a computer even a shirt with its arms spread is seen at the side", () => { for (const [W, H] of [[683, 504], [812, 709], [974, 956]]) { const ring = ringOf({ W, H, ...hangsIn(W, H) }); assert.ok(aside(ring, .44 * ring.full, .75 * ring.full).shown, W + "x" + H); } });

/* ── where the rail stops ── */
test("the rail stops at the nearest place that has an outfit", () => {
  const has = i => i >= -1 && i <= 2; assert.equal(stopFor(1.2, 0, has), 1); assert.equal(stopFor(3, 0, has), 2); assert.equal(stopFor(-3, 0, has), -1); assert.equal(stopFor(2.4, 0, () => true), 2);
  assert.equal(stopFor(9, 0, () => true), 3, "never more than three on"); assert.equal(stopFor(2, 5, i => i === 5), 5, "one outfit stays where it is");
  assert.equal(stopFor(3, 0, i => i === 0 || i === 2 || i === 3), 0, "it does not run over an empty place");
});

/* ── a swipe ── */
test("a swipe brings the next outfit, however long the finger stays on it", () => { for (const by of [.1, .3, .6, .9, 1.05]) for (const speed of [1.5, 3, 5, 8]) { assert.equal(landing(by, 0, speed), 1, by + " at " + speed); assert.equal(landing(7 - by, 7, -speed), 6, -by + " at " + -speed); } });
test("a hard flick goes one further, and a long pull goes as far as it was pulled", () => { assert.equal(landing(.8, 0, 14), 2); assert.equal(landing(-.8, 0, -14), -2); assert.equal(landing(1.7, 0, 3), 2); assert.equal(landing(2.4, 0, 0), 2); });
test("a finger that turns back, or hardly moves, changes nothing", () => { assert.equal(landing(.6, 0, -4), 0); assert.equal(landing(-.6, 0, 4), 0); assert.equal(landing(.3, 0, .4), 0); assert.equal(landing(3, 3, 0), 3); });
