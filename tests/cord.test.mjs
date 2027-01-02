// Run from the repo folder with: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { hung, settle } from "../cord.js";

const end = P => P[P.length - 1], far = P => Math.max(...P.map(a => Math.hypot(a.x - a.home.x, a.y - a.home.y)));
/* A cord of 100 pixels from (100, 0), pulled aside and down by hand, and let go. */
const pulled = (x, y) => { let P = hung(100, 100); for (let i = 0; i < 60; i++) P = settle(P, 1 / 60, { x: 100 + x, y: 100 + y }); return P; };
for (const rate of [30, 60, 120]) test("pulled as far as it goes and let go, the cord hangs still within 3 seconds, at " + rate + " pictures a second", () => {
  let P = pulled(55, 70), out = 0; for (let i = 0; i < 3 * rate; i++) { P = settle(P, 1 / rate); assert.ok(P.every(a => Number.isFinite(a.x + a.y))); out = far(P); }
  assert.ok(out < 1, "still " + out.toFixed(2) + " pixels out");
  for (let i = 0; i < rate; i++) { P = settle(P, 1 / rate); assert.ok(far(P) < 1, "it starts again"); }
});
test("let go, it never flies up over its own hook", () => { for (const l of [50, 90, 140]) { let P = hung(100, l), top = l; for (let i = 0; i < 30; i++) P = settle(P, 1 / 60, { x: 120, y: l + 70 }); for (let i = 0; i < 240; i++) { P = settle(P, 1 / 60); top = Math.min(top, end(P).y); } assert.ok(top > 0, l + ": up to " + top.toFixed(0)); } });
test("each swing is smaller than the one before", () => {
  let P = pulled(55, 0), side = 1, top = 0; const swings = []; for (let i = 0; i < 240; i++) { P = settle(P, 1 / 60); const x = end(P).x - 100; if (Math.sign(x) !== side && Math.abs(x) > .5) { swings.push(top); top = 0; side = Math.sign(x); } top = Math.max(top, Math.abs(x)); }
  assert.ok(swings.length >= 2, "it swings"); for (let i = 1; i < swings.length; i++) assert.ok(swings[i] < swings[i - 1], swings.map(s => s.toFixed(1)).join(", "));
});
test("a cord that hangs still stays still", () => { let P = hung(100, 100); for (let i = 0; i < 600; i++) { P = settle(P, 1 / 60); assert.ok(far(P) < 1, far(P).toFixed(2) + " after " + i); } });
test("the end follows the hand, and gives a little when it is pulled further than the cord is long", () => { const e = end(pulled(20, 60)); assert.ok(Math.abs(e.x - 120) < 1 && Math.abs(e.y - 160) < 1); });
test("after a long pause it does not jump", () => { let P = pulled(55, 70); P = settle(P, 5); assert.ok(P.every(a => Number.isFinite(a.x + a.y)) && far(P) < 130); });
test("hanging still, it is as long as it should be", () => { for (const l of [38, 60, 110, 140]) { const e = end(hung(50, l)); assert.ok(Math.abs(e.y - l) < 1.5 && e.x === 50, l + ": " + e.y); } });
