// Run from the repo folder with: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { edges, guessLine, lineOf, shapeFrom } from "../layer.js";
import { DEMO } from "../samples.js";

/* A flat drawing of a jacket: a collar from 40 to 60 across, shoulders from 8 down, a body from 20 to 80. hole: the neck cut away. */
const drawn = hole => (x, y) => y < 8 ? x >= 40 && x <= 60 && !(hole && y < 7 && x > 44 && x < 56) : y < 97 && x >= 20 && x <= 80;
test("the guess finds the collar, the middle and the hem", () => {
  const [lx, ly, rx, ry, mx, my, hx, hy] = guessLine(drawn(false), .5, .8);
  assert.ok(lx >= 39 && lx <= 43 && rx >= 57 && rx <= 61, lx + " " + rx); assert.ok(ly <= 2 && ry <= 2); assert.ok(Math.abs(mx - 50) <= 1 && my > 4 && my < 20); assert.equal(hx, 50); assert.ok(hy >= 95 && hy <= 97);
});
test("with the neck cut away the guess takes the inner side of the collar", () => { const [lx, , rx, , , my] = guessLine(drawn(true), .5, .8); assert.ok(lx >= 43 && lx <= 45 && rx >= 55 && rx <= 57, lx + " " + rx); assert.ok(my >= 9); });
test("a hood is seen as one, and the neck is put below it", () => {
  const w = y => y < 20 ? 15 : y < 28 ? 12 : 30, [lx, ly, rx, , , my] = guessLine((x, y) => y < 97 && Math.abs(x - 50) <= w(y), .5, .8); assert.ok(ly > 17 && ly < 28, ly); assert.ok(lx > 38 && rx < 62 && my > ly + 8);
});
test("a photo with nothing to go on still gives a neck in the middle", () => { const g = guessLine(() => true, .5, 1); assert.ok(g.every(n => n >= 0 && n <= 100)); assert.ok(g[0] < g[4] && g[4] < g[2]); });
test("four points make a neck and a front line, and give the points back", () => {
  const line = [40, 1, 60, 1, 50, 9, 51, 96]; assert.deepEqual(lineOf(shapeFrom(line, true)), line); assert.equal(shapeFrom(line, false).seam, undefined);
});
test("closed, both fronts stay where the photo has them; open, they part and never cross", () => {
  for (const it of DEMO.filter(x => x.seam)) {
    assert.ok(edges(it, 300, 300, 0).every(e => e.g === 0)); const rows = edges(it, 300, 300, 1).filter(e => e.on); assert.ok(rows.at(-1).g > 20, it.id); assert.ok(rows.every(e => e.l <= e.r + 1 && e.g >= 0), it.id);
  }
});
test("every sample worn over a top has a neck to show it through", () => { for (const x of DEMO.filter(x => x.k === "lay" || x.f.over)) { assert.ok(x.neck.l.length > 1 && x.neck.r.length > 1, x.id); assert.equal(!!x.seam, !!x.f.open, x.id); } });
