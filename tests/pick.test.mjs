// Run from the repo folder with: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { bestFirst, around, habitsOf, ideas, lookbook, pickOutfit, seeded } from "../pick.js";
import { blankMore, rulesOf } from "../more.js";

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
test("a held wheel does not turn", () => {
  assert.deepEqual(Object.keys(tally({ top: wheel(T3, 0, true), bot: wheel(B3) })).sort(), ["null,1", "null,2"]);
});
test("Almira no longer asks about washing: an old list of dirty clothes changes nothing", () => {
  assert.deepEqual(tally({ top: wheel(T3), bot: wheel(B3), dirty: ["t1", ...B3] }), tally({ top: wheel(T3), bot: wheel(B3) }));
});
test("a closet of one top and one bottom has nowhere to turn", () => {
  assert.deepEqual(pickOutfit({ top: wheel(["t0"]), bot: wheel(["b0"]), today: TODAY }), { top: null, bot: null });
});

/* ── repeats are allowed, but less likely ── */
/* Held on t0 with two bottoms to land on, so b1's share compares its pair directly with a pair never worn (b2). */
const odds = log => { const s = share(tally({ top: wheel(T3, 0, true), bot: wheel(B3), log }), 1, 1); return s / (1 - s); };
const near = (got, want, by = .02) => assert.ok(Math.abs(got - want) < by, got + " should be about " + want);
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

/* ── what Rev never wears together, and what is not to be suggested ── */
const lays = (ids, cur = 0, hold = false) => ({ ids: [null, ...ids], cur, hold, open: false, opens: [false, ...ids.map(() => true)] });
const RULES = (never = [], out = []) => { const M = blankMore(); for (const [a, b] of never) M.never[[a, b].sort().join("|")] = true; for (const id of out) M.out[id] = true; return M; };
const FLAT = [l => l.map(() => 1), l => l.map(() => 1), l => l.map(() => 1)];
const BIG = { top: wheel(T3), bot: wheel(B3), lay: lays(["l0", "l1"]), sho: wheel(["s0", "s1"]), today: TODAY };
const idsOf = (o, c = BIG) => [c.top.ids[o.t], c.bot.ids[o.b], o.l === null ? null : c.lay.ids[o.l], c.sho.ids[o.s]].filter(Boolean);
test("two pieces Rev never wears together, and one not to be suggested, stay out of every place that picks", () => {
  const may = rulesOf(RULES([["t1", "b1"], ["s1", "l0"]], ["t2"])), bad = ids => ids.includes("t2") || ids.includes("t1") && ids.includes("b1") || ids.includes("s1") && ids.includes("l0"); let n = 0;
  for (let seed = 0; seed < 300; seed++) {
    const r = pickOutfit({ ...BIG, may, rnd: seeded(seed) }), at = { t: r.top ?? 0, b: r.bot ?? 0, l: r.lay ?? 0, s: r.sho ?? 0 }; assert.ok(!bad(idsOf(at)), "Shuffle " + idsOf(at)); n++;
    if (seed < 40) for (const o of [...lookbook({ ...BIG, raters: FLAT, may, rnd: seeded(seed) }), ...ideas({ ...BIG, raters: FLAT, may, rnd: seeded(seed) }).map(x => x.o), ...around({ ...BIG, k: "bot", i: 1, raters: FLAT, may, rnd: seeded(seed) })]) { assert.ok(!bad(idsOf(o)), "" + idsOf(o)); n++; }
  }
  assert.ok(n > 500);
});
test("a rule only speaks about whole outfits it knows: without rules everything is allowed", () => {
  const may = rulesOf(blankMore()); assert.equal(may(["t0", "b0"]), true); const M = RULES([["t0", "b0"]]), m = rulesOf(M); assert.equal(m(["b0", "x", "t0"]), false); assert.equal(m(["t0", "b1"]), true); M.away.b1 = true; assert.equal(rulesOf(M)(["t0", "b1"]), false, "what is put away is not suggested");
});
test("what Rev put on by hand is never the reason for a no", () => {
  const M = RULES([["t0", "b1"], ["t0", "l0"]], ["t0"]); assert.equal(rulesOf(M, ["t0"])(["t0", "b2"]), true); assert.equal(rulesOf(M, ["t0"])(["t0", "b1"]), false); assert.equal(rulesOf(M, ["t0", "b1"])(["t0", "b1"]), true);
});
test("when the rules leave nothing, a spin says so and changes nothing", () => {
  const c = { top: wheel(T3, 0, true), bot: wheel(B3), today: TODAY }, may = rulesOf(RULES([["t0", "b1"], ["t0", "b2"]]), ["t0"]);
  assert.deepEqual(pickOutfit({ ...c, may }), { top: null, bot: null, none: true });
});
test("before giving up, a spin keeps one of the pieces that are on", () => {
  const c = { top: wheel(["t0", "t1"]), bot: wheel(["b0", "b1"]), today: TODAY }, may = rulesOf(RULES([["t1", "b1"]]));
  for (let seed = 0; seed < 40; seed++) { const r = pickOutfit({ ...c, may, rnd: seeded(seed) }), v = (r.top ?? 0) + "" + (r.bot ?? 0); assert.ok(v === "01" || v === "10", v); }
});
test("rules hold in a very large closet, however few outfits they leave", () => {
  const many = (p, n) => Array.from({ length: n }, (_, i) => p + i), top = many("t", 90), bot = many("b", 60), out = [...top.slice(3), ...bot.slice(2)], may = rulesOf(RULES([["t1", "b1"]], out)), c = { top: wheel(top), bot: wheel(bot), lay: lays(many("l", 20)), sho: wheel(many("s", 20)), today: TODAY };
  for (let seed = 0; seed < 6; seed++) { const r = pickOutfit({ ...c, may, rnd: seeded(seed) }); assert.ok(r.top <= 2 && r.bot <= 1 && !(r.top === 1 && r.bot === 1), JSON.stringify(r)); }
});

/* ── a few outfits around one piece ── */
const parts = (o, c = BIG) => [c.top.ids[o.t], c.bot.ids[o.b], o.l === null ? null : c.lay.ids[o.l], c.sho ? c.sho.ids[o.s] : null], apart = (a, b, c) => parts(a, c).filter((x, i) => x !== parts(b, c)[i]).length;
test("around one piece: three outfits with it, at least two pieces apart", () => {
  for (const [k, i, id] of [["top", 1, "t1"], ["bot", 2, "b2"], ["lay", 2, "l1"], ["sho", 1, "s1"]]) for (let seed = 0; seed < 30; seed++) {
    const l = around({ ...BIG, k, i, raters: FLAT, rnd: seeded(seed) }); assert.equal(l.length, 3); for (const o of l) assert.ok(idsOf(o).includes(id), id + " in " + idsOf(o));
    for (const a of l) for (const b of l) if (a !== b) assert.ok(apart(a, b) >= 2, idsOf(a) + " and " + idsOf(b));
  }
});
test("around a top that is also a layer: it is worn both ways, never twice in one outfit", () => {
  const c = { ...BIG, lay: lays(["l0", "t1"]) }, how = new Set(); for (let seed = 0; seed < 20; seed++) for (const o of around({ ...c, k: "top", i: 1, raters: FLAT, rnd: seeded(seed) })) { const ids = idsOf(o, c); assert.equal(ids.filter(x => x === "t1").length, 1, "" + ids); how.add(c.top.ids[o.t] === "t1" ? "top" : "layer"); }
  assert.deepEqual([...how].sort(), ["layer", "top"]);
});
test("around one piece in a small closet: as many as there are, and none without a bottom", () => {
  const one = { top: wheel(["t0"]), bot: wheel(["b0"]), today: TODAY }; assert.equal(around({ ...one, k: "top", i: 0, raters: FLAT }).length, 1);
  assert.equal(around({ ...one, bot: wheel(["b0", "b1"]), k: "top", i: 0, raters: FLAT }).length, 2); assert.deepEqual(around({ ...one, bot: wheel([]), k: "top", i: 0, raters: FLAT }), []);
  assert.deepEqual(around({ ...one, k: "top", i: 0, raters: FLAT, may: () => false }), []);
});
test("around one piece: the occasions it suits best, each named once", () => {
  const like = id => l => l.map(o => T3[o.t] === id ? 5 : 1), raters = [like("t0"), like("t1"), like("t2"), like("t1"), like("t1")];
  assert.deepEqual(around({ ...BIG, k: "top", i: 1, raters, rnd: seeded(3) }).map(o => o.v).sort(), [1, 3, 4]);
});

/* ── how it was ── */
test("an outfit that was not quite right comes up half as often, until it was good again", () => {
  const log = { "2026-12-10": ["t0", "b1"], "2026-12-01": ["t2", "b2"] }, at = felt => { const s = share(tally({ top: wheel(T3, 0, true), bot: wheel(B3), log, felt }), 1, 1); return s / (1 - s); };
  near(at(undefined), 1); near(at({ "2026-12-10": 1 }), 1); near(at({ "2026-12-10": -1 }), .5); near(at({ "2026-12-09": -1 }), 1);
  const again = { ...log, "2026-12-15": ["t0", "b1"], "2026-12-02": ["t2", "b2"] }, s = share(tally({ top: wheel(T3, 0, true), bot: wheel(B3), log: again, felt: { "2026-12-10": -1, "2026-12-15": 1 } }), 1, 1); near(s / (1 - s), 1);
});
test("ideas know it too", () => {
  const c = { top: wheel(["t0"]), bot: wheel(["b0", "b1"]), log: { "2026-12-10": ["t0", "b0"] }, today: TODAY }; let n = [0, 0]; for (let i = 0; i < 3000; i++) [undefined, { "2026-12-10": -1 }].forEach((felt, j) => { n[j] += lookbook({ ...c, felt, raters: [FLAT[0]], rnd: seeded(i) })[0].b === 0; }); near(n[0] / 3000, .5); near(n[1] / 3000, 1 / 3);
});

/* ── how Almira picks ── */
const PICKS = { rest: 7, less: false, vary: 1 }, USED = { "2026-12-10": ["t0", "b1"], "2026-12-12": ["t1", "b2"], "2026-12-20": ["t0", "b2"], "2026-12-21": ["t0", "b1"] };
test("settings nobody touched pick exactly as without them", () => {
  assert.deepEqual(habitsOf(PICKS), { rest: 7, least: .5, again: .1 }); const run = how => { const rnd = seeded(9), recent = [], out = []; let cur = [0, 0]; for (let i = 0; i < 200; i++) { const r = pickOutfit({ top: wheel(T3, cur[0]), bot: wheel(B3, cur[1]), log: USED, today: TODAY, recent, how, rnd }); cur = [r.top ?? cur[0], r.bot ?? cur[1]]; out.push(cur.join()); recent.unshift([T3[cur[0]], B3[cur[1]]]); recent.length = Math.min(6, recent.length); } return out; }; assert.deepEqual(run(habitsOf(PICKS)), run(undefined));
  const c = { top: wheel(T3), bot: wheel(B3), log: USED, today: TODAY, raters: Array(5).fill(FLAT[0]) }; assert.deepEqual(lookbook({ ...c, how: habitsOf(PICKS), rnd: seeded(3) }), lookbook({ ...c, rnd: seeded(3) }));
});
test("the same outfit may come back at once, after three days, a week or two weeks", () => {
  const at = (ago, rest) => { const day = new Date(Date.parse(TODAY) - ago * 864e5).toISOString().slice(0, 10), s = share(tally({ top: wheel(T3, 2, true), bot: wheel(B3, 0), log: { [day]: ["t2", "b1"], "2026-10-01": ["t0", "b2"] }, how: { ...habitsOf({ ...PICKS, rest }), least: 1 } }), 1, 1); return s / (1 - s); };
  near(at(1, 0), 1); near(at(1, 3), .2); near(at(2, 3), .6); near(at(3, 3), 1); near(at(3, 7), .2 + .8 * 2 / 6); near(at(7, 7), 1); near(at(7, 14), .2 + .8 * 6 / 13); near(at(14, 14), 1); near(at(0, 14), .2);
});
test("what is worn less comes up more when Rev wants that", () => {
  const log = Object.fromEntries(Array.from({ length: 12 }, (_, i) => ["2026-12-" + String(i + 1).padStart(2, "0"), ["t1", "b" + i % 3]])), odds = less => { const s = share(tally({ top: wheel(T3), bot: wheel(B3), log, how: { ...habitsOf({ ...PICKS, less }), rest: 0 } }), 0, 1); return s / (1 - s); }; near(odds(false), .5); near(odds(true), .25);
});
test("a run of Shuffles repeats a piece more when calm and less with lots of variety", () => {
  const ids = Array.from({ length: 8 }, (_, i) => "t" + i), same = vary => { const rnd = seeded(4), recent = []; let cur = 0, n = 0; for (let i = 0; i < 2000; i++) { cur = pickOutfit({ top: wheel(ids, cur), bot: wheel(["b0"]), today: TODAY, recent, how: habitsOf({ ...PICKS, vary }), rnd }).top; if (recent.slice(0, 3).some(r => r.includes(ids[cur]))) n++; recent.unshift([ids[cur]]); recent.length = Math.min(6, recent.length); } return n; }; const [calm, usual, lots] = [0, 1, 2].map(same); assert.ok(calm > usual * 1.15 && usual > lots * 1.1, [calm, usual, lots].join());
});
test("nothing is ever impossible, whatever the settings", () => {          /* the least likely outfit stands first in the list, so chance 0 lands on it, unless it cannot come up at all */
  for (const rest of [0, 3, 7, 14]) for (const less of [false, true]) for (const vary of [0, 1, 2]) { const c = { top: wheel(T3), bot: wheel(B3), log: { "2026-12-21": ["t1", "b1"] }, today: TODAY, recent: [["t1", "b1"]], how: habitsOf({ rest, less, vary }), tint: id => id === "t1" ? -1 : 0 }; assert.deepEqual(pickOutfit({ ...c, rnd: () => 0 }), { top: 1, bot: 1 }); const seen = tally(c); assert.ok(["1,2", "2,1", "2,2"].every(k => seen[k] > 0), JSON.stringify(seen)); }
});
test("a colour to avoid leaves an outfit .3 of its chance, a liked one gives it half as much again", () => {
  const at = tint => { const s = share(tally({ top: wheel(T3), bot: wheel(B3), tint }), 0, 1); return s / (1 - s); }; near(at(() => 0), 1); near(at(id => id === "t1" ? -1 : 0), .3); near(at(id => id === "t1" ? 1 : 0), 1.5); near(at(id => id === "t1" || id === "b1" ? -1 : 0), 2 * .3 / 1.3, .03);
  let n = 0; for (let i = 0; i < 3000; i++) n += lookbook({ top: wheel(["t0"]), bot: wheel(["b0", "b1"]), today: TODAY, tint: id => id === "b0" ? -1 : 0, raters: [FLAT[0]], rnd: seeded(i) })[0].b === 0; near(n / 3000, .3 / 1.3, .03);
});
test("a locked piece wins over a colour to avoid, and does not change what goes with it", () => {
  const tint = id => id === "t0" || id === "b1" ? -1 : 0, seen = tally({ top: wheel(T3, 0, true), bot: wheel(B3), tint }); assert.ok(Object.keys(seen).every(k => k.startsWith("null"))); const s = share(seen, 1, 1); near(s / (1 - s), .3);
  const w = around({ k: "top", i: 0, top: wheel(["t0", "t1"]), bot: wheel(B3), today: TODAY, raters: [FLAT[0]], tint: id => id === "t0" ? -1 : 0, rnd: seeded(1) }); assert.equal(w[0].t, 0);
});

/* ── dresses and suits ── A piece on the top wheel that is a whole outfit by itself: ones says which. */
const TD = { ids: ["t0", "t1", "d0"], cur: 0, hold: false, ones: [false, false, true] };
const spread = (o, n = 4000) => { const out = {}; for (let i = 0; i < n; i++) { const r = pickOutfit({ today: TODAY, ...o, rnd: () => (i + .5) / n }), k = JSON.stringify([r.top ?? o.top.cur, r.bot ?? null]); out[k] = (out[k] || 0) + 1; } return out; };
test("a dress comes up as one outfit, not once for each bottom", () => {
  const s = spread({ top: { ...TD, ids: ["t0", "t1", "d0"] }, bot: wheel(["b0", "b1", "b2", "b3", "b4"]) }); near(s["[2,null]"] / 4000, 1 / 5); assert.equal(Object.keys(s).length, 5);
});
test("a dress has no bottom, and a top never comes without one", () => {
  for (const cur of [0, 2]) for (const k of Object.keys(spread({ top: { ...TD, cur }, bot: wheel(["b0", "b1"], 1) }))) { const [t, b] = JSON.parse(k); assert.equal(t === 2, b === null, k); }
});
test("from a dress every bottom may come next, also the one that was on before it", () => {
  assert.deepEqual(Object.keys(spread({ top: { ...TD, cur: 2 }, bot: wheel(["b0", "b1"], 1) })).sort(), ["[0,0]", "[0,1]", "[1,0]", "[1,1]"]);
});
test("a locked bottom keeps dresses away, and a locked dress stays", () => {
  assert.ok(Object.keys(spread({ top: TD, bot: wheel(["b0", "b1"], 0, true) })).every(k => JSON.parse(k)[0] !== 2));
  const o = { top: { ...TD, cur: 2, hold: true }, bot: wheel(["b0", "b1"]), sho: wheel(["s0", "s1"]) }; for (let i = 0; i < 50; i++) { const r = pickOutfit({ today: TODAY, ...o, rnd: seeded(i) }); assert.deepEqual([r.top, r.bot, r.sho], [null, null, 1]); }
  for (const c of lookbook({ ...o, today: TODAY, raters: FLAT, rnd: seeded(1) })) assert.deepEqual([c.t, c.b], [2, null]);
});
test("a closet of dresses and shoes alone still turns", () => {
  const o = { top: { ids: ["d0", "d1"], cur: 0, hold: false, ones: [true, true] }, bot: wheel([]), sho: wheel(["s0", "s1"]) }; assert.deepEqual(pickOutfit({ today: TODAY, ...o, rnd: seeded(1) }), { top: 1, bot: null, sho: 1 });
  assert.deepEqual(pickOutfit({ today: TODAY, ...o, top: { ids: ["d0"], cur: 0, hold: false, ones: [true] }, rnd: seeded(1) }), { top: null, bot: null, sho: 1 });
  assert.equal(lookbook({ ...o, today: TODAY, raters: FLAT, rnd: seeded(1) }).length, 3); assert.ok(ideas({ ...o, today: TODAY, raters: FLAT, rnd: seeded(1) }).length > 1); assert.ok(around({ k: "sho", i: 0, ...o, today: TODAY, raters: FLAT, rnd: seeded(1) }).every(x => x.b === null && x.s === 0));
  assert.deepEqual(lookbook({ top: wheel(["t0"]), bot: wheel([]), today: TODAY, raters: FLAT }), []);
});
test("a dress worn yesterday rests like any outfit", () => {
  const o = { top: { ...TD, cur: 0 }, bot: wheel(["b0", "b1"]) }, odds = log => { const s = spread({ ...o, log }); return s["[2,null]"] / 4000; }; const usual = odds({}), tired = odds({ "2026-12-21": ["d0", "d0"] }), again = odds({ "2026-12-01": ["d0", "d0"], "2026-12-02": ["t1", "b1"] }); near(tired, .5 * .2 / (1 + .5 * .2)); assert.ok(again > usual * .9, usual + " " + again);
});
test("a very large closet with a dress weighs it like any other outfit", () => {
  const ids = (c, n) => Array.from({ length: n }, (_, i) => c + i), top = { ids: [...ids("t", 80), ...ids("d", 20)], cur: 0, hold: false, ones: [...Array(80).fill(false), ...Array(20).fill(true)] }, o = { top, bot: wheel(ids("b", 60)), sho: wheel(ids("s", 40)) }; let n = 0; const rnd = seeded(3); for (let i = 0; i < 60; i++) if (pickOutfit({ today: TODAY, ...o, rate: l => l.map(p => p.b === null ? 80 * 60 / 20 : 1), rnd }).bot === null) n++; assert.ok(n > 15 && n < 45, n + " of 60");
});
test("the only bottom being put away does not take the dresses with it", () => {
  const may = rulesOf({ ...blankMore(), away: { b0: true } }); for (let i = 0; i < 20; i++) assert.equal(pickOutfit({ top: { ...TD, cur: 0 }, bot: wheel(["b0"]), today: TODAY, may, rnd: seeded(i) }).top, 2);
});
test("a suit stays together, unless one half is locked or cannot come", () => {
  const M = { ...blankMore(), suits: { "b1|l1": true } }, o = { top: wheel(["t0", "t1", "t2"]), bot: wheel(["b0", "b1", "b2"], 0), lay: { ids: [null, "l1", "l2"], cur: 0, hold: false, open: false }, today: TODAY }, all = may => { const r = []; for (let i = 0; i < 400; i++) { const p = pickOutfit({ ...o, may, rnd: seeded(i) }); r.push(["b0", "b1", "b2"][p.bot] + [null, "l1", "l2"][p.lay]); } return r; };
  const seen = all(rulesOf(M)); assert.ok(seen.includes("b1l1") && seen.includes("b2l2") && !seen.some(x => x.includes("b1") !== x.includes("l1")), [...new Set(seen)].join()); assert.ok(all(rulesOf(M, ["b1"])).includes("b1null")); assert.ok(all(rulesOf({ ...M, away: { l1: true } })).includes("b1null"));
  const held = pickOutfit({ ...o, bot: wheel(["b0", "b1", "b2"], 1, true), may: rulesOf(M, ["b1"]), rnd: seeded(1) }); assert.ok(!held.none);
});
test("an outfit that may come back after one day has a fifth of its chance on the day itself", () => {
  const s = share(tally({ top: wheel(T3, 2, true), bot: wheel(B3, 0), log: { [TODAY]: ["t2", "b1"], "2026-10-01": ["t0", "b2"] }, how: { ...habitsOf({ ...PICKS, rest: 1 }), least: 1 } }), 1, 1); assert.ok(s > .1 && s < .25, s);
});
test("the same rater for many outfits is asked once, and picks the same ones", () => {
  let asked = 0; const rate = l => { asked++; return l.map(o => 1 + (o.t + 2 * o.b) % 5); }, c = { top: wheel(T3), bot: wheel(B3), log: USED, today: TODAY }, once = lookbook({ ...c, raters: Array(6).fill(rate), rnd: seeded(8) }); assert.equal(asked, 1);
  assert.deepEqual(once, lookbook({ ...c, raters: Array.from({ length: 6 }, () => l => rate(l)), rnd: seeded(8) }));
});

/* ── Change: what goes best with the rest comes first ── */
const BASE = { t: 0, b: 1, l: 2, open: true, s: 0 }, sees = f => { const got = []; return { got, rate: list => { got.push(...list); return list.map(f); } }; };
test("the pieces that go best with the rest come first, and the rest stays as it is", () => { const r = sees(o => [1, 9, 4][o.t]); assert.deepEqual(bestFirst({ k: "top", n: 3, now: BASE, rate: r.rate }), [1, 2, 0]); assert.ok(r.got.every(o => o.b === 1 && o.l === 2 && o.open && o.s === 0)); });
test("equals keep the order they hang in", () => assert.deepEqual(bestFirst({ k: "sho", n: 4, now: BASE, rate: list => list.map(() => 1) }), [0, 1, 2, 3]));
test("no layer stays in front, and each layer is worn open where it opens", () => { const r = sees(o => o.l === null ? 5 : o.l); assert.deepEqual(bestFirst({ k: "lay", n: 4, now: BASE, none: true, opens: [false, true, false, true], rate: r.rate }), [0, 3, 2, 1]); assert.deepEqual(r.got.filter(o => o.l !== null).map(o => [o.l, o.open]), [[1, true], [2, false], [3, true]]); });
test("a dress is judged without a bottom, and a bottom with a plain top", () => { const r = sees(() => 1); bestFirst({ k: "top", n: 2, now: BASE, ones: [false, true], rate: r.rate }); assert.deepEqual(r.got.map(o => o.b), [1, null]); const q = sees(() => 1); bestFirst({ k: "bot", n: 2, now: { ...BASE, t: 5, b: null }, plain: 3, rate: q.rate }); assert.deepEqual(q.got.map(o => [o.t, o.b]), [[3, 0], [3, 1]]); });
test("what Rev never wears with the rest comes last", () => assert.deepEqual(bestFirst({ k: "top", n: 3, now: BASE, rate: list => list.map(o => 3 - o.t), may: o => o.t !== 0 }), [1, 2, 0]));
test("odd pairs come after the others, however well they suit the occasion, and before what Rev never wears", () => assert.deepEqual(bestFirst({ k: "top", n: 4, now: BASE, rate: list => list.map(o => 4 - o.t), odd: o => o.t === 0, may: o => o.t !== 1 }), [2, 3, 0, 1]));
