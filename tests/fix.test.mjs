// The sums behind Fix by hand (fix.js). What it paints is checked in a browser.
import test from "node:test";
import assert from "node:assert/strict";
import { closer, cropTo, fitted, spot } from "../fix.js";

test("the photo fits into the space, in the middle", () => { const near = (a, b) => Object.keys(b).forEach(k => assert.ok(Math.abs(a[k] - b[k]) < 1e-9, k + " " + a[k])); near(fitted(720, 960, 400, 500), { s: 500 / 960, x: 12.5, y: 0 }); near(fitted(900, 300, 300, 300), { s: 1 / 3, x: 0, y: 100 }); });
test("looking closer keeps what is under the fingers in its place", () => {
  const a = { s: .5, x: 20, y: 10 }, base = { s: .5, x: 20, y: 10 }, b = closer(a, 2, 120, 90, base); assert.equal(b.s, 1); const p = spot(a, 120, 90), q = spot(b, 120, 90); assert.ok(Math.abs(p[0] - q[0]) < 1e-9 && Math.abs(p[1] - q[1]) < 1e-9);
});
test("no further away than the whole photo, and no closer than eight times", () => { const base = { s: .5, x: 20, y: 10 }; assert.deepEqual(closer(base, .2, 50, 50, base), base); assert.equal(closer(base, 100, 50, 50, base).s, 4); });
test("a corner of the crop moves by itself, stays on the photo and leaves something", () => {
  const r = { x: 0, y: 0, w: 200, h: 300 }; assert.deepEqual(cropTo(r, "se", 150, 120, 200, 300), { x: 0, y: 0, w: 150, h: 120 }); assert.deepEqual(cropTo(r, "nw", 40, 50, 200, 300), { x: 40, y: 50, w: 160, h: 250 }); assert.deepEqual(cropTo(r, "ne", 900, -40, 200, 300), r); assert.deepEqual(cropTo(r, "se", 5, 5, 200, 300), { x: 0, y: 0, w: 60, h: 60 }); assert.deepEqual(cropTo(r, "sw", 190, 300, 200, 300), { x: 140, y: 0, w: 60, h: 300 });
});
