// Run from the repo folder with: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { SLACK, give, landing, ring, row, speed, spring, taken } from "../drag.js";

const near = (a, b, by = .001) => assert.ok(Math.abs(a - b) <= by, a + " is not " + b);
/* Where stage.js draws a piece that stands d places from the middle. */
const drawn = (d, n, slot) => { const N = Math.max(n, 7); return N * slot / (2 * Math.PI) * Math.sin(d * 2 * Math.PI / N); };
test("the piece in the middle of a wheel moves as far as the finger", () => {
  for (const n of [2, 6, 12, 40]) for (const dx of [-70, -20, 5, 50, 75]) near(drawn(0 - ring(n, 160).at(-dx), n, 160), dx);
});
test("a wheel's places and pixels turn into each other, with no jump between two pieces", () => {
  for (const n of [2, 7, 12]) { const r = ring(n, 160); for (let at = -3; at < 3; at += .13) near(r.at(r.px(at)), at); near(r.px(.4999), r.px(.5001), .1); near(r.px(5), 5 * r.S); }
  const f = row(120); assert.equal(f.at(60), .5); assert.equal(f.px(-2), -240);
});
test("the first pixels are caught up without a jump", () => {
  assert.equal(taken(SLACK), 0); near(taken(-SLACK), 0); near(taken(4 * SLACK - .001), 4 * SLACK, .01); assert.equal(taken(100), 100); assert.equal(taken(-100), -100);
  for (let x = 0; x < 60; x++) assert.ok(taken(x + 1) >= taken(x) && taken(x + 1) - taken(x) < 1.4);
});
test("a piece with nothing to change to gives a little, less and less", () => {
  assert.equal(give(0, 50), 0); assert.ok(give(30, 50) > 5 && give(30, 50) < 30); assert.ok(give(2000, 50) < 50); assert.equal(give(-80, 50), -give(80, 50)); assert.ok(give(200, 50) - give(100, 50) < give(100, 50));
});
test("a small slow drag goes back and one past the middle stays", () => { assert.equal(landing(.2, .3), 0); near(landing(-.2, -.3), 0); assert.equal(landing(.6, 0), 1); assert.equal(landing(-.6, 0), -1); });
test("a short quick flick moves on by one, however fast", () => { assert.equal(landing(.15, 3), 1); assert.equal(landing(-.15, -3), -1); assert.equal(landing(.3, 60), 1); assert.equal(landing(.9, 60), 1); });
test("flicks in a row each move one, also while the last one is still landing", () => { assert.equal(landing(1.4, 4, 1, .5), 2); assert.equal(landing(.9, 4, 1, .3), 2); assert.equal(landing(-.9, -4, -1, -.3), -2); near(landing(.2, -4, 1, -.4), 0); assert.equal(landing(.9, .5, 1, .3), 1); });
test("a flick back changes its mind", () => near(landing(.7, -4), 0));
test("the spring starts where the finger was, at its speed", () => { const s = spring(.4, 1, 5); near(s.at(0), .4); near((s.at(.1) - s.at(0)) / .0001, 5, .1); });
test("the spring settles on the piece, soon and without a big bounce", () => {
  for (const [from, to, v] of [[.4, 1, 0], [.15, 1, 4], [.15, 1, 40], [.3, 0, -1], [.5, 0, 6], [1, 1, 0]]) { const s = spring(from, to, v); assert.ok(s.ms > 0 && s.ms < 700, s.ms); near(s.at(s.ms), to, .003); for (let t = s.ms; t < 2000; t += 20) near(s.at(t), to, .003); }
  let over = 0; const s = spring(.4, 1, 3); for (let t = 0; t < s.ms; t++) over = Math.max(over, s.at(t) - 1); assert.ok(over > 0 && over < .06, over);
});
test("speed comes from the last moment only", () => {
  near(speed([[0, 0], [16, 10], [32, 20], [48, 30]], 50), 625); assert.equal(speed([[0, 0], [16, 10], [32, 20]], 300), 0); assert.equal(speed([[0, 0]], 5), 0);
  assert.ok(speed([[0, 0], [400, 2], [416, 12], [432, 22]], 436) > 400); assert.ok(speed([[0, 50], [16, 30], [32, 10]], 34) < 0);
});
