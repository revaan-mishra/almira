// Run from the repo folder with: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { pickOutfit } from "../pick.js";

const wheel = (ids, cur = 0, hold = false) => ({ ids, cur, hold });
const T3 = ["t0", "t1", "t2"], B3 = ["b0", "b1", "b2"];
const TODAY = "2026-12-22";

/* Steps rnd evenly through 0..1, so every outcome shows up in proportion to its chance without real randomness. */
function tally(opts, n = 2000) {
  const out = {};
  for (let i = 0; i < n; i++) { const r = pickOutfit({ today: TODAY, ...opts, rnd: () => (i + .5) / n }); const k = r.top + "," + r.bot; out[k] = (out[k] || 0) + 1; }
  return out;
}
const share = (seen, side, i) => { let hit = 0, all = 0; for (const k in seen) { all += seen[k]; if (+k.split(",")[side] === i) hit += seen[k]; } return hit / all; };

/* ── what a spin already did ── */
test("both wheels leave the piece they were on", () => {
  for (const k in tally({ top: wheel(T3), bot: wheel(B3) })) assert.match(k, /^[12],[12]$/);
});
test("a held wheel does not turn, even when its piece is in the wash", () => {
  const seen = tally({ top: wheel(T3, 0, true), bot: wheel(B3), dirty: ["t0"] });
  assert.deepEqual(Object.keys(seen).sort(), ["null,1", "null,2"]);
});
test("pieces in the wash are passed over", () => {
  for (const k in tally({ top: wheel(T3), bot: wheel(B3), dirty: ["t1", "b2"] })) assert.equal(k, "2,1");
});
test("the only clean top stays, with a note", () => {
  const r = pickOutfit({ top: wheel(T3), bot: wheel(B3), dirty: ["t1", "t2"], today: TODAY });
  assert.equal(r.top, null); assert.notEqual(r.bot, null); assert.deepEqual(r.notes, ["Only one clean top"]);
});
test("with every bottom in the wash the wheel still turns, with a note", () => {
  const r = pickOutfit({ top: wheel(T3), bot: wheel(B3), dirty: B3, today: TODAY });
  assert.ok(r.bot === 1 || r.bot === 2); assert.deepEqual(r.notes, ["Every bottom is in the wash"]);
});
test("a closet of one top and one bottom has nowhere to turn", () => {
  const r = pickOutfit({ top: wheel(["t0"]), bot: wheel(["b0"]), today: TODAY });
  assert.deepEqual(r, { top: null, bot: null, notes: ["Only one top in the closet", "Only one bottom in the closet"] });
});

/* ── repeats are allowed, but less likely ── */
/* Held on t0 with two bottoms to land on, so b1's share compares its pair directly with a pair never worn (b2). */
const odds = log => { const s = share(tally({ top: wheel(T3, 0, true), bot: wheel(B3), log }), 1, 1); return s / (1 - s); };
const near = (got, want) => assert.ok(Math.abs(got - want) < .02, got + " should be about " + want);
/* The same wears on both bottoms, so only the pair's own date differs. */
const wornOn = day => ({ [day]: ["t0", "b1"], "2026-12-01": ["t2", "b2"] });

test("yesterday's outfit can come up, at a fifth of the chance", () => near(odds(wornOn("2026-12-21")), .2));
test("today's outfit can come up, at a fifth of the chance", () => near(odds(wornOn("2026-12-22")), .2));
test("the chance climbs back through the week", () => near(odds(wornOn("2026-12-18")), .6));
test("an outfit worn a week ago is back to its full chance", () => near(odds(wornOn("2026-12-15")), 1));
test("the latest wear is the one that counts", () => {
  near(odds({ "2026-12-02": ["t0", "b1"], "2026-12-21": ["t0", "b1"], "2026-12-01": ["t2", "b2"], "2026-12-03": ["t2", "b2"] }), .2);
});
test("a piece worn yesterday in another outfit is not held back for that", () => {
  near(odds({ "2026-12-21": ["t1", "b1"], "2026-12-01": ["t2", "b2"] }), 1);
});
test("a tiny closet still turns both wheels after a recent wear", () => {
  assert.deepEqual(Object.keys(tally({ top: wheel(["t0", "t1"]), bot: wheel(["b0", "b1"]), log: { "2026-12-21": ["t1", "b1"] } })), ["1,1"]);
});

/* ── less-worn pieces come up a little more ── */
const wearsOf = (id, days) => Object.fromEntries(days.map(d => [d, ["t1", id]]));
test("a favourite never drops below half the chance of the least-worn piece", () => {
  near(odds(wearsOf("b1", ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"])), .5);
});
test("wears more than thirty days old no longer count", () => {
  near(odds(wearsOf("b1", ["2026-11-20", "2026-11-21", "2026-11-22"])), 1);
  near(odds(wearsOf("b1", ["2026-11-23"])), .5);
});
