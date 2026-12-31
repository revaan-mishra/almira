// Where the clothes lie in the case (trip.js), and what a day of a trip is kept as.
import test from "node:test";
import assert from "node:assert/strict";
import { bagOf, lieDown } from "../trip.js";
import { aKind, because, tagText } from "../buy.js";

const many = (n, id, w, h) => Array.from({ length: n }, (_, i) => ({ id: id + i, w: w * (1 + i % 3 * .1), h })), CASES = [[1, 0, 0], [1, 1, 1], [3, 2, 2], [4, 1, 1], [7, 4, 2], [12, 6, 4], [20, 9, 5], [0, 2, 1]];
for (const [wide, most, least] of [[336, 340, 96], [270, 340, 96], [578, 500, 118], [420, 340, 96]]) test("nothing lies outside the case or on anything else, " + wide + " wide", () => {
  for (const [a, b, c] of CASES) { const all = { over: many(a, "t", .8, .8), low: many(b, "b", .62, 1.05), sho: many(c, "s", .42, .24) }, { high, at, U } = lieDown(all, { wide, most, least }); assert.equal(at.length, a + b + c);
    for (const p of at) { assert.ok(p.x >= 0 && p.x + p.w <= wide + .5 && p.y >= 0 && p.y + p.h <= high + .5, [a, b, c, p.id, p.x, p.w].join()); const of = [...all.over, ...all.low, ...all.sho].find(x => x.id === p.id); assert.ok(Math.abs(p.w / of.w - U) < .01, "true to size"); for (const q of at) if (p !== q) assert.ok(p.x + p.w <= q.x + .5 || q.x + q.w <= p.x + .5 || p.y + p.h <= q.y + .5 || q.y + q.h <= p.y + .5, p.id + " on " + q.id); }
    if (a + b + c <= 7 && wide > 300) assert.ok(U > least, "few pieces lie large"); }
});
test("the bag holds each piece once", () => { assert.deepEqual(bagOf({ days: [{ v: "a", o: ["t", "b", [["l", true]], "s"] }, { v: "a", o: ["l", "b"] }, { v: "b", o: ["d", "d"] }] }), ["t", "b", "l", "s", "d"]); });
test("a price as it stands on a tag, and a reason in plain words", () => {
  assert.deepEqual([tagText(45), tagText(39.5), tagText(undefined), tagText(0), tagText(1250)], ["45", "39.50", "", "0", "1250"]); assert.deepEqual(["Hoodie", "Overshirt", "Joggers", "Dress", "T-shirt"].map(aKind), ["a hoodie", "an overshirt", "joggers", "a dress", "a T-shirt"]);
  const hoodie = { k: "top", kind: "hoodie", fit: 3 }, formal = { k: "sho", kind: "formal", fit: 1 }, knit = { k: "top", kind: "knit", fit: 2 }; assert.equal(because(hoodie, formal, "dressy"), "Too dressy for a hoodie"); assert.equal(because(formal, hoodie, "dressy"), "Too sporty for dress shoes"); assert.equal(because({ k: "sho", kind: "other", fit: 2 }, { k: "bot", kind: "joggers" }, "dressy"), "Too sporty for shoes"); assert.equal(because(hoodie, knit, "seldom"), "Too thick to wear together"); assert.equal(because({ k: "lay", kind: "coat" }, { k: "bot", kind: "shorts" }, "seldom"), "Hardly ever worn together"); assert.equal(because({ k: "lay", kind: "jacket", fit: 1 }, { ...knit, fit: 3 }, "bulky"), "Too bulky to go under it"); assert.equal(because(hoodie, { k: "lay", kind: "jacket", fit: 1 }, "bulky"), "Too slim to go over it");
});
