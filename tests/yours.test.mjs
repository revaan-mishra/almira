// Run from the repo folder with: node --test
process.env.TZ = "Europe/Amsterdam";
import test from "node:test";
import assert from "node:assert/strict";
import { aWear, addDays, colourName, COLOURS, counts, month, ymd, yearOf } from "../yours.js";
import { DEMO } from "../samples.js";

test("colours get the names people use", () => {
  const is = { "#0b0b0c": "black", "#1a1a1a": "black", "#ffffff": "white", "#f4f2ee": "white", "#8a8a8a": "grey", "#4a4a50": "grey", "#b2b2b6": "grey", "#cfd2d0": "white", "#2f3a2f": "green", "#2c3047": "navy", "#1f2a44": "navy", "#2d3a56": "navy", "#3b6fb5": "blue", "#8fb3dd": "blue", "#4f6f94": "blue", "#3f6b43": "green", "#5b6b3a": "green", "#9fc0a0": "green", "#5b3b2d": "brown", "#7a5230": "brown", "#3f2c20": "brown", "#d9c7a8": "beige", "#cbb79a": "beige", "#e8dcc8": "beige", "#b3202a": "red", "#7d1f28": "red", "#e9a7b8": "pink", "#f3c8d0": "pink", "#6b3f86": "purple", "#a583c4": "purple", "#e8c53a": "yellow", "#f2dd7a": "yellow", "#e0762b": "orange", "#d98a3d": "orange" };
  for (const t in is) assert.equal(colourName(t), is[t], t);
});
test("every colour there is has one of the names", () => { for (let r = 0; r < 256; r += 15) for (let g = 0; g < 256; g += 15) for (let b = 0; b < 256; b += 15) assert.ok(COLOURS.includes(colourName("#" + [r, g, b].map(v => v.toString(16).padStart(2, "0")).join("")))); });
test("the clothes that came with the app are called what their names say", () => {
  const says = { navy: "navy", black: "black", brown: "brown", white: "white", grey: "grey", charcoal: "grey", blue: "blue", red: "red", green: "green", tan: "brown", beige: "beige" }, off = []; let n = 0;
  for (const x of DEMO) { const w = Object.keys(says).find(c => new RegExp("\\b" + c + "\\b", "i").test(x.n)); if (!w) continue; n++; if (colourName(x.tone) !== says[w]) off.push(x.n + " " + x.tone + ": " + colourName(x.tone)); }
  assert.ok(n > 10); assert.deepEqual(off, []);
});

/* ── days ── */
test("a wearing lands on the day it is where Rev is, on both sides of midnight and of a time change", () => {
  assert.equal(ymd(new Date("2026-03-28T23:59:59+01:00")), "2026-03-28"); assert.equal(ymd(new Date("2026-03-29T00:00:10+01:00")), "2026-03-29"); assert.equal(ymd(new Date("2026-03-29T03:30:00+02:00")), "2026-03-29"); assert.equal(ymd(new Date("2026-10-25T23:59:00+01:00")), "2026-10-25");
  assert.equal(ymd(addDays(new Date("2026-03-28T23:30:00+01:00"), 1)), "2026-03-29"); assert.equal(ymd(addDays(new Date("2026-03-30T00:15:00+02:00"), -1)), "2026-03-29"); assert.equal(ymd(addDays(new Date("2026-10-25T00:15:00+02:00"), 1)), "2026-10-26"); assert.equal(ymd(addDays(new Date("2026-10-26T00:15:00+01:00"), -1)), "2026-10-25");
});

/* ── a month of outfits ── */
const flat = w => w.flat().map(d => d.day);
test("a month is whole weeks, and every day of it is there once", () => {
  for (const [y, m, n] of [[2024, 2, 29], [2026, 2, 28], [2100, 2, 28], [2026, 12, 31], [2026, 4, 30]]) for (const first of [1, 7, 6]) {
    const w = month(y, m, {}, first), l = w.flat(); assert.ok(w.every(r => r.length === 7)); assert.equal(l.filter(d => d.in).length, n, y + "-" + m); assert.equal(new Set(flat(w)).size, l.length); assert.ok(w.every(r => r.some(d => d.in)), "no empty week");
    for (let i = 1; i < l.length; i++) assert.equal(Date.parse(l[i].day) - Date.parse(l[i - 1].day), 864e5); assert.equal(new Date(l[0].day + "T00:00Z").getUTCDay(), first % 7);
  }
});
test("a month may begin on any weekday", () => {
  const begins = new Set(); for (let m = 1; m <= 12; m++) { const w = month(2026, m, {}); begins.add(w[0].findIndex(d => d.in)); assert.equal(w[0].find(d => d.in).day, "2026-" + String(m).padStart(2, "0") + "-01"); } assert.equal(begins.size, 7);
  assert.equal(month(2026, 2, {}, 7).length, 4, "February 2026 begins on a Sunday and is exactly four weeks"); assert.equal(month(2026, 1, {})[0][0].day, "2025-12-29");
});
test("the outfit of a day is on that day", () => { const v = ["u-aaaa", "u-bbbb"], w = month(2026, 3, { "2026-03-29": v, "2026-04-01": v }); assert.deepEqual(w.flat().filter(d => d.v).map(d => d.day), ["2026-03-29", "2026-04-01"]); assert.equal(w.flat().find(d => d.day === "2026-03-29").v, v); });

/* ── what is worn, what waits, and in which colours ── */
const piece = (id, tone = "#1a1a1a") => ({ id, tone }), OWN = [piece("u-tee1", "#ffffff"), piece("u-tee2"), piece("u-jean", "#2a3a68"), piece("u-pant"), piece("u-coat", "#2c3047"), piece("u-boot")], NOW_ = "2026-12-29";
test("most worn, not worn lately, and how many days", () => {
  const log = { "2026-11-01": ["u-tee1", "u-jean", [["u-coat", true]], "u-boot"], "2026-12-20": ["u-tee1", "u-jean"], "2026-12-21": ["u-tee2", "u-jean", [], "u-boot"], "2026-12-22": ["u-tee1", "PO-01"] }, c = counts({ own: OWN, log, today: NOW_ });
  assert.deepEqual(c.most.map(x => x.slice(0, 2)), [["u-jean", 3], ["u-tee1", 3], ["u-boot", 2]], "most first, in a fixed order when equal, and once is not a favourite"); assert.equal(c.most[1][2], "2026-12-22"); assert.deepEqual(c.waiting, [["u-pant", null], ["u-coat", "2026-11-01"]]); assert.equal(c.days, 4); assert.deepEqual(c.worn, { "u-tee1": 3, "u-jean": 3, "u-coat": 1, "u-boot": 2, "u-tee2": 1 });
});
test("samples and removed pieces in the log are never counted", () => { const c = counts({ own: OWN, log: { "2026-12-20": ["PO-01", "TR-01"], "2026-12-21": ["u-gone", "TR-01"] }, today: NOW_ }); assert.deepEqual([c.most, c.days, c.worn], [[], 0, {}]); });
test("an empty log says nothing about what waits, and neither does a young one", () => { assert.deepEqual(counts({ own: OWN, log: {}, today: NOW_ }).waiting, []); assert.deepEqual(counts({ own: OWN, log: { "2026-12-20": ["u-tee1", "u-jean"] }, today: NOW_ }).waiting, []); assert.deepEqual(counts({ own: [], log: {}, today: NOW_ }), { most: [], waiting: [], colours: [], worn: {}, days: 0 }); });
test("what came in lately is not said to be waiting, and extras count when they were on", () => {
  const log = { "2026-11-01": ["u-tee1", "u-jean"], "2026-12-01": ["u-tee1", "u-jean"] }, c = counts({ own: [...OWN, piece("u-hat1")], log, today: NOW_, since: { "u-pant": "2026-12-15" }, with: { "2026-11-01": ["u-hat1"], "2026-12-01": ["u-hat1"] } });
  assert.ok(!c.waiting.some(([id]) => id === "u-pant")); assert.equal(c.worn["u-hat1"], 2); assert.ok(c.waiting.some(([id]) => id === "u-tee2"));
});
test("days that are still to come do not count as worn", () => assert.equal(counts({ own: OWN, log: { "2027-01-01": ["u-tee1", "u-jean"] }, today: NOW_ }).days, 0));
test("colours by how many pieces have them, with the ones that are there", () => { const c = counts({ own: OWN, log: {}, today: NOW_ }).colours; assert.deepEqual(c.map(x => x.slice(0, 2)), [["black", 3], ["navy", 2], ["white", 1]]); for (const [, , tone] of c) assert.match(tone, /^#[0-9a-f]{6}$/); });

/* ── looking back ── */
test("what a piece has cost each time it was worn", () => { assert.deepEqual([[40, 10], [45, 2], [10, 3], [120, 7], [1, 9], [39.5, 1]].map(([p, n]) => aWear(p, n)), ["4", "23", "3.30", "17", "0.10", "40"]); for (const [p, n] of [[undefined, 5], [40, 0], [0, 5], [null, 3]]) assert.equal(aWear(p, n), "", "nothing to say without a price or a wear"); });
test("a year: days, pieces, the most worn one, the outfit that came back most, and its colours", () => {
  const own = [["a", "#1c1b1d"], ["b", "#26304a"], ["c", "#a8262a"], ["d", "#eeeeea"], ["e", "#1c1b1d"]].map(([id, tone]) => ({ id, tone })), log = { "2025-12-31": ["c", "b"], "2026-01-02": ["a", "b", [], "d"], "2026-02-03": ["a", "b", [["c", true]], "d"], "2026-03-04": ["a", "b", [], "d"], "2026-03-05": ["c", "b"], "2026-04-01": ["SAMPLE", "OTHER"], "2026-05-01": ["SAMPLE", "b"], "2026-06-01": ["c", "b"], "2027-01-01": ["c", "b"] };
  const y = yearOf({ own, log, year: 2026, with: { "2026-01-02": ["e"] } }); assert.equal(y.days, 6, "a day with only samples does not count"); assert.equal(y.pieces, 5); assert.deepEqual(y.most, ["b", 6]); assert.deepEqual(y.repeat, [["a", "b", [], "d"], 3], "with what was worn over it most often"); assert.deepEqual(y.colours.map(c => [c[0], c[1]]), [["navy", 6], ["black", 4], ["white", 3], ["red", 3]].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)));
  assert.equal(yearOf({ own, log, year: 2024 }).days, 0); assert.equal(yearOf({ own, log: { "2026-01-01": ["a", "b"] }, year: 2026 }).repeat, null, "worn once is no favourite"); assert.deepEqual(yearOf({ own, log: { "2026-01-01": ["a", "a"], "2026-01-09": ["a", "a"] }, year: 2026 }).repeat, [["a", "a"], 2], "a dress is an outfit");
  assert.equal(yearOf({ own, log: { "2026-01-01": ["a", "gone"], "2026-01-02": ["a", "gone"] }, year: 2026 }).repeat, null, "an outfit with a piece that left cannot be shown");
});
