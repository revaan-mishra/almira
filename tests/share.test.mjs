// Run from the repo folder with: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { askWords, rivals, toned } from "../share.js";
import { blank, cleanAsk, keeper, withPiece } from "../data.js";
import { merge, packBackup, readBackup } from "../backup.js";

const Q = { k: "sho", ids: ["DS-01", "TN-01", "RD-01"], o: ["SH-02", "CG-01", [["KN-01", true]], "DS-01"], why: "Dinner on Friday" };
function browser() { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, v); }, removeItem: k => { m.delete(k); } }; }

test("the words ask for a letter, and say what it is for", () => {
  assert.equal(askWords("sho", 3, "Dinner on Friday"), "Which shoes? Dinner on Friday. A, B or C?"); assert.equal(askWords("bot", 2, ""), "Which bottoms? A or B?"); assert.equal(askWords("top", 2, "Work. "), "Which top? Work. A or B?");
});
test("a question is still there after a reload, and goes once it is answered", () => {
  const box = browser(), S = blank(), keep = keeper(box, "closet", "more", S); S.ask = Q; keep.put(); const T = blank(), again = keeper(box, "closet", "more", T); again.pull(); assert.deepEqual(T.ask, Q);
  T.ask = null; again.put(); keep.pull(); assert.equal(S.ask, null); assert.ok(!box.getItem("more").includes("ask"));
});
test("nothing about questions is stored where an older copy of the app looks", () => { const box = browser(), S = blank(); S.ask = Q; keeper(box, "closet", "more", S).put(); assert.ok(!box.getItem("closet").includes("DS-01")); });
test("a question that makes no sense is dropped", () => {
  for (const q of [null, "x", [], { ...Q, k: "hat" }, { ...Q, ids: ["DS-01"] }, { ...Q, ids: ["DS-01", "DS-01"] }, { ...Q, ids: null }, { ...Q, o: ["SH-02"] }, { ...Q, o: "ab" }]) assert.equal(cleanAsk(q), null);
  const long = cleanAsk({ ...Q, ids: ["a", "b", "c", "d"], why: "x".repeat(90) }); assert.equal(long.ids.length, 3); assert.equal(long.why.length, 40);
});
test("restoring a backup keeps the question that is open here", () => { const S = { ...blank(), ask: Q }, r = readBackup(packBackup(S, {}, "x")); assert.deepEqual(r.state.ask, Q); const here = { ...blank(), log: { "2026-12-22": ["a", "b"] }, ask: { ...Q, k: "top" } }; assert.equal(merge(here, r.state).ask.k, "top"); });
test("the answer changes one piece and leaves the rest", () => {
  assert.deepEqual(withPiece(Q.o, "sho", "TN-01"), ["SH-02", "CG-01", [["KN-01", true]], "TN-01"]); assert.deepEqual(withPiece(Q.o, "top", "TS-01"), ["TS-01", "CG-01", [["KN-01", true]], "DS-01"]);
  assert.deepEqual(withPiece(["a", "b"], "lay", "c", true), ["a", "b", [["c", true]], null]); assert.deepEqual(withPiece(["a", "b"], "bot", "d"), ["a", "d"]);
});
test("a dress is asked about by itself, and changing it changes the whole outfit", () => { assert.equal(askWords("top", 2, "", true), "Which one? A or B?"); assert.deepEqual(withPiece(["g", "g", [["c", true]], "s"], "top", "h"), ["h", "h", [["c", true]], "s"]); assert.deepEqual(withPiece(["g", "g", [], "s"], "sho", "r"), ["g", "g", [], "r"]); });
test("the other choices go well and do not look alike", () => {
  const p = (id, score, L) => ({ id, score, L, a: 0, b: 0 }), on = p("black", 1, 5), got = rivals([on, p("black2", 1, 6), p("tan", .8, 50), p("white", .7, 95), p("odd", .01, 70)], on).map(x => x.id); assert.deepEqual(got, ["tan", "white"]);
  assert.equal(rivals([on, p("tan", 0, 50)], on).length, 1); assert.equal(rivals([p("a", 1, 5), p("b", 1, 90), p("c", 1, 50), p("d", 1, 52)], undefined, 3).length, 3);
});
test("the photo treatment leaves see-through parts alone and stays in range", () => { const d = toned(new Uint8ClampedArray([200, 100, 50, 255, 9, 9, 9, 0, 255, 255, 255, 255, 0, 0, 0, 128])); assert.deepEqual([...d.slice(4, 8)], [9, 9, 9, 0]); assert.equal(d[3], 255); assert.equal(d[8], 255); assert.equal(d[12], 0); assert.ok(d[0] < 200 && d[2] > 50); });
