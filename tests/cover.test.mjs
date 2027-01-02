// Run from the repo folder with: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { archIn, closeUp, spread, threadTo } from "../cover.js";
import { torn } from "../calendar.js";

/* Every screen Almira is looked at on: how wide and high the wardrobe is there, and the least room for the names. */
const SCREENS = { phone: [402, 479, 118, 16], tall: [402, 640, 118, 16], small: [360, 306, 104, 16], sideways: [420, 382, 112, 12], computer: [856, 724, 184, 0], short: [482, 604, 184, 0] };
for (const [name, [W, H, col, edge]] of Object.entries(SCREENS)) {
  const a = archIn({ W, H, col, edge });
  test("the arch stands inside the page, with room for the names: " + name, () => {
    assert.ok(a.x >= col - .01 || a.w <= W * .46 + .01, "names have " + a.x); assert.ok(a.x + a.w <= W - edge + .01); assert.ok(a.w >= 120, a.w); assert.ok(a.h / a.w > 1.2, "it stands up"); assert.ok(a.rx * 2 <= a.w + .01 && a.ry < a.h / 2);
    assert.ok(a.x - a.side <= 264.01, "and the names are never far from it: " + (a.x - a.side));
  });
  test("the outfit is as near as it can be, and still whole: " + name, () => {
    const floor = H * .88, rail = H * .066, hang = { rail, floor, mid: W / 2, half: 90 }, top = 4, { z, x, y } = closeUp(a, hang, top);
    assert.ok(Math.abs(x + z * hang.mid - (a.x + a.w / 2)) < .01, "in the middle of the arch"); assert.ok(y + z * rail > top + 20, "under its top"); assert.ok(y + z * floor < top + H - 12, "its feet on the floor"); assert.ok(z * 2 * hang.half <= a.w, "between its sides");
    const wide = closeUp(a, { ...hang, half: 400 }, top); assert.ok(wide.z < z && wide.z * 800 <= a.w, "a wide one stays further off");
  });
}
test("names keep clear of each other and stay on the page", () => {
  for (const list of [[{ at: 10, h: 17 }, { at: 12, h: 34 }, { at: 200, h: 17 }, { at: 480, h: 34 }], [{ at: 300, h: 34 }, { at: 301, h: 34 }, { at: 302, h: 17 }], [{ at: 900, h: 17 }, { at: 901, h: 17 }]]) {
    const from = 150, to = 460, gap = 10, y = spread(list, { from, to, gap }); assert.ok(y[0] - list[0].h >= from - .01, "under the calendar"); assert.ok(y[y.length - 1] <= to + .01, "over the sheet"); for (let i = 1; i < y.length; i++) assert.ok(y[i] - list[i].h - y[i - 1] >= gap - .01, "room between " + i);
  }
  assert.deepEqual(spread([{ at: 200, h: 17 }, { at: 300, h: 17 }], { from: 100, to: 400, gap: 10 }), [200, 300]);      // with room enough each one is where it wants to be
});
test("a thread begins under its name and ends on its piece", () => { const d = threadTo(16, 90, 200, [180, 240]), n = d.match(/-?[\d.]+/g).map(Number); assert.ok(d.startsWith("M16 200") && /180 240$/.test(d), d); assert.ok(n.every(Number.isFinite)); });
test("a page comes off when it is pulled far enough down, and leans towards the hand", () => {
  assert.equal(torn(0, 0, 1, 84).loose, 0); assert.ok(torn(2, 30, 1, 84).loose < 1); assert.equal(torn(4, 90, 1, 84).loose, 1); assert.ok(torn(0, 50, 1, 84).turn > 0 && torn(0, 50, -1, 84).turn < 0); let last = 0; for (let y = 0; y < 100; y += 10) { const { loose } = torn(0, y, 1, 84); assert.ok(loose >= last); last = loose; }
});
