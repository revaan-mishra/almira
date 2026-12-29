import test from "node:test";
import assert from "node:assert/strict";
import { pickOutfit, seeded } from "../pick.js"; import { TRAITS, groupOf, looksOf, rater, startVibes, wear } from "../style.js"; import { DEMO } from "../samples.js";
import { boost, eleven, evidence, leans, learn, sayings, usualOf } from "../taste.js";

const of = k => DEMO.filter(x => x.k === k).map(x => wear(x)), P = { top: of("top"), bot: of("bot"), lay: [null, ...of("lay")], sho: of("sho") }, ALL = [], IDS = [], at = t => TRAITS.indexOf(t), none = () => TRAITS.map(() => 0);
P.top.forEach((x, t) => P.bot.forEach((y, b) => P.lay.forEach((z, l) => P.sho.forEach((w, s) => { ALL.push({ t, b, l, open: false, s }); IDS.push([x.id, y.id, z ? [[z.id, false]] : [], w.id]); }))));
const V = looksOf(ALL, P).map(d => TRAITS.map(t => d[t])), USUAL = usualOf(V), KEY = new Map(IDS.map((o, i) => [JSON.stringify(o), i])), see = o => { const i = KEY.get(JSON.stringify(o)); return i === undefined ? null : V[i]; };
const day = back => new Date(Date.UTC(2026, 5, 30) - back * 864e5).toISOString().slice(0, 10), TODAY = day(0), base = { saved: [], ctx: {}, from: null, today: TODAY, see, isOwn: () => true, usual: USUAL };
/* Somebody who is shown five outfits a day and takes one of them, the more often the better it suits them. */
function wearer(like, n, seed, pool = ALL.map((_, i) => i), usual = USUAL) {
  const r = seeded(seed), log = {}, ctx = {}, much = i => Object.entries(like).reduce((a, [t, v]) => a + v * (V[i][at(t)] - usual.m[at(t)]) / usual.sd[at(t)], 0);
  for (let d = n; d > 0; d--) { const five = Array.from({ length: 5 }, () => pool[Math.floor(r() * pool.length)]), odds = five.map(i => Math.exp(much(i))); let q = r() * odds.reduce((a, b) => a + b), j = 0; while (j < 4 && (q -= odds[j]) > 0) j++; log[day(d)] = IDS[five[j]]; ctx[day(d)] = { m: TRAITS.map((_, k) => five.reduce((a, i) => a + V[i][k], 0) / 5), own: false }; }
  return { log, ctx };
}
const told = (who, usual = USUAL) => sayings(learn(evidence({ ...base, ...who, usual }), usual), {});

test("the usual of a closet: its middle, its spread, and what goes together", () => {
  assert.equal(USUAL.m.length, TRAITS.length); assert.ok(USUAL.sd.every(v => v > 0)); USUAL.cor.forEach((r, i) => { assert.ok(Math.abs(r[i] - 1) < 1e-9); r.forEach((v, j) => assert.ok(Math.abs(v - USUAL.cor[j][i]) < 1e-9 && Math.abs(v) <= 1 + 1e-9)); });
  const flat = usualOf([none(), none()]); assert.deepEqual(flat.sd, TRAITS.map(() => 1)); assert.ok(flat.cor.flat().every(Number.isFinite)); assert.deepEqual(usualOf([]).sd, TRAITS.map(() => 1));
});
test("what an outfit counts for: again counts half, by hand counts more, saved counts half, and it all fades", () => {
  const A = IDS[0], B = IDS[40], e = evidence({ ...base, log: { [day(0)]: A, [day(1)]: A, [day(2)]: B }, ctx: { [day(2)]: { m: none(), own: true } }, saved: [IDS[90]] }), fade = d => .5 ** (d / 180), key = o => JSON.stringify([o[0], o[1], o[2].map(l => l[0]), o[3]]);
  assert.deepEqual(e.filter(x => x.key === key(A)).map(x => x.a.toFixed(5)).sort(), [(.5 * fade(1)).toFixed(5), "1.00000"]); const b = e.find(x => x.key === key(B)); assert.ok(Math.abs(b.a - 1.5 * fade(2)) < 1e-9); assert.deepEqual(b.m, none()); assert.deepEqual(b.x, V[40]);
  const s = e.find(x => x.key === key(IDS[90])); assert.equal(s.a, .5); assert.deepEqual(s.m, USUAL.m); const old = evidence({ ...base, log: { [day(180)]: A } })[0]; assert.ok(Math.abs(old.a - .5) < 1e-9); assert.deepEqual(old.m, USUAL.m, "without a note of what was shown, the closet's usual counts");
});
test("the same outfit worn 50 times counts less than twice", () => { const e = evidence({ ...base, log: Object.fromEntries(Array.from({ length: 50 }, (_, d) => [day(d), IDS[3]])) }); assert.ok(e.reduce((a, x) => a + x.a, 0) < 2); assert.equal(learn(e, USUAL).n, 1); });
test("open or closed, it is the same outfit", () => { const o = IDS.find(o => o[2].length), p = [o[0], o[1], [[o[2][0][0], true]], o[3]], e = evidence({ ...base, see: () => V[0], log: { [day(0)]: o, [day(1)]: p } }); assert.equal(learn(e, USUAL).n, 1); });
test("outfits with a sample piece never count, nor any it cannot see", () => {
  const isOwn = id => id !== IDS[0][0]; assert.equal(evidence({ ...base, isOwn, log: { [day(1)]: IDS[0] }, saved: [IDS[0]] }).length, 0); assert.equal(evidence({ ...base, isOwn: id => id !== IDS.find(o => o[2].length)[2][0][0], log: { [day(1)]: IDS.find(o => o[2].length) } }).length, 0); assert.equal(evidence({ ...base, log: { [day(1)]: ["gone", "SH-01", [], null], [day(2)]: ["SH-01", "TR-01"] }, see: () => null }).length, 0);
});
test("starting over leaves out what was before, and all that has no date", () => { const log = { [day(9)]: IDS[1], [day(5)]: IDS[2], [day(1)]: IDS[3] }; assert.equal(evidence({ ...base, log, saved: [IDS[7]] }).length, 4); assert.equal(evidence({ ...base, log, saved: [IDS[7]], from: day(5) }).length, 2); });
test("a day that only knows its occasion teaches the same as a day that knows nothing", () => { const who = wearer({ loose: 1.5 }, 30, 4), log = who.log, days = Object.keys(log); assert.deepEqual(evidence({ ...base, log, ctx: Object.fromEntries(days.map(d => [d, { at: "work" }])) }), evidence({ ...base, log })); });
test("undoing a logged day undoes what it taught", () => { const who = wearer({ loose: 1.5 }, 30, 4), was = learn(evidence({ ...base, ...who }), USUAL); const log = { ...who.log, [TODAY]: IDS[5] }, ctx = { ...who.ctx, [TODAY]: { m: none(), own: true } }; assert.notDeepEqual(learn(evidence({ ...base, log, ctx }), USUAL), was); delete log[TODAY]; delete ctx[TODAY]; assert.deepEqual(learn(evidence({ ...base, log, ctx }), USUAL), was); });

test("a closet of only black clothes, worn at random, teaches nothing", () => {
  const dark = ALL.map((_, i) => i).filter(i => V[i][at("black")] >= .9), pool = dark.length > 8 ? dark : [...ALL.keys()].sort((a, b) => V[b][at("black")] - V[a][at("black")]).slice(0, 40), usual = usualOf(pool.map(i => V[i])); let said = 0;
  for (let k = 0; k < 200; k++) { const l = learn(evidence({ ...base, ...wearer({}, 40, k * 31 + 3, pool, usual), usual }), usual); if (sayings(l, {}).some(q => q.trait === "black" || q.trait === "dark")) said++; } assert.ok(said <= 4, said + " of 200");
});
test("of a thousand people without a taste, at most 3 in 100 are told something", () => { for (const n of [15, 30, 60]) { let said = 0; for (let k = 0; k < 1000; k++) if (told(wearer({}, n, k * 13 + 7)).length) said++; assert.ok(said <= 30, n + " outfits: " + said); } });
const PEOPLE = { loose: { loose: 1.5 }, dark: { dark: 1.5 }, "loose and dark": { loose: 1.2, dark: 1 }, smart: { dress: 1.5 }, plain: { pattern: -1.5 } };
test("somebody who loves loose clothes is told so after 60 outfits", () => { let yes = 0; for (let k = 0; k < 300; k++) if (told(wearer(PEOPLE.loose, 60, k * 17 + 1)).some(q => q.text === "You reach for looser fits.")) yes++; assert.ok(yes >= 270, yes + " of 300"); });
test("an untrue sentence comes up at most one time in ten", () => { for (const [who, like] of Object.entries(PEOPLE)) for (const n of [15, 30, 60]) { let wrong = 0; for (let k = 0; k < 300; k++) if (told(wearer(like, n, k * 19 + 5)).some(q => Math.sign(like[q.trait] || 0) !== (q.up ? 1 : -1))) wrong++; assert.ok(wrong <= 30, who + ", " + n + " outfits: " + wrong + " of 300"); } });

test("before fifteen different outfits nothing leans, and after that only what is sure", () => {
  const w = none().map((_, i) => i === at("loose") ? .8 : i === at("dark") ? -.5 : .1), se = none().map(() => .2); assert.deepEqual(leans({ w, se, n: 14 }, {}), none()); const l = leans({ w, se, n: 15 }, {}); assert.ok(Math.abs(l[at("loose")] - .6) < 1e-9 && Math.abs(l[at("dark")] + .3) < 1e-9 && l[at("heavy")] === 0);
  const p = leans({ w, se, n: 15 }, { loose: 0, heavy: 1, dark: 1, dress: -1 }); assert.equal(p[at("loose")], 0); assert.equal(p[at("heavy")], .35); assert.equal(p[at("dark")], .35); assert.equal(p[at("dress")], -.35); assert.equal(leans({ w, se, n: 15 }, { loose: 1 })[at("loose")].toFixed(2), "0.60"); assert.equal(leans({ w, se, n: 0 }, { heavy: 1 })[at("heavy")], .35, "what Rev said counts from the first day");
});
test("boost never leaves .4 to 2.5, and never gives NaN", () => {
  const r = seeded(2); for (let k = 0; k < 200; k++) { const l = none().map(() => (r() - .5) * 6), b = boost(l, V.slice(k, k + 60), USUAL); assert.equal(b.length, 60); assert.ok(b.every(v => v >= .4 && v <= 2.5)); }
  { const l = none().map(() => 9), b = boost(l, V, USUAL, 1 / 3).map(v => v ** 3); assert.ok(Math.max(...b) <= 2.5 && Math.min(...b) >= .4, "raised to the third power, as Ideas does, it still stays within bounds"); }
  const l = none().map(() => 1); assert.deepEqual(boost(l, [], USUAL), []); assert.deepEqual(boost(l, [V[0]], usualOf([V[0]])), [1]); assert.deepEqual(boost(l, [V[0], V[0]], usualOf([V[0], V[0]])), [1, 1]); assert.deepEqual(boost(none(), V.slice(0, 3), USUAL), [1, 1, 1]);
  const loose = none(); loose[at("loose")] = .5; const by = V.map((_, i) => i).sort((a, b) => V[a][at("loose")] - V[b][at("loose")]), b = boost(loose, V, USUAL); assert.ok(b[by[by.length - 1]] > b[by[0]]);
  const e = learn([], USUAL); assert.equal(e.n, 0); assert.ok([...e.w, ...e.se].every(Number.isFinite)); const u = usualOf([]); assert.ok(learn([{ key: "a", a: 1, x: V[0], m: V[0] }], u).w.every(Number.isFinite));
});
test("what is said: the strongest three, never what was already answered, and in plain words", () => {
  const w = none(), se = none().map(() => .1); Object.entries({ loose: 1, dark: -.9, black: -.95, dress: .5, heavy: .4, layered: .34 }).forEach(([t, v]) => { w[at(t)] = v; }); assert.deepEqual(sayings({ w, se, n: 15 }, {}), [{ trait: "loose", up: true, text: "You reach for looser fits." }, { trait: "dark", up: false, text: "You reach for lighter outfits." }, { trait: "dress", up: true, text: "You dress up a little." }]);
  assert.deepEqual(sayings({ w, se, n: 15 }, { loose: 0, dark: -1 }).map(q => q.trait), ["dress", "heavy"]); assert.deepEqual(sayings({ w, se, n: 14 }, {}), []); assert.deepEqual(sayings({ w, se: none().map(() => .3), n: 20 }, {}).map(q => q.trait), ["loose", "dark"].slice(0, 2)); 
  for (let i = 0; i < TRAITS.length; i++) for (const s of [1, -1]) for (const q of sayings({ w: none().map((_, j) => i === j ? s : 0), se, n: 20 }, {})) assert.ok(/^You [a-z' ]+\.$/.test(q.text) && !/!/.test(q.text));
});
test("the closet stays in use: over 20 days, five Shuffles a day, it shows at least 95% of the pieces it shows without", () => {
  const vibes = startVibes().filter(v => groupOf(v) === "for"), ids = Object.fromEntries(Object.entries(P).map(([k, l]) => [k, l.map(x => x && x.id)])); let liked = [0, 0];
  const used = [false, true].map((on, w) => { let all = 0; for (let run = 0; run < 14; run++) {
    const who = wearer({ loose: 1.5, dark: 1 }, 40, run * 7 + 2), lean = leans(learn(evidence({ ...base, ...who }), USUAL), {}), rnd = seeded(run * 97 + 5), seen = new Set(), cur = { top: 0, bot: 0, lay: 0, sho: 0 }, recent = []; let k = 0;
    for (let d = 0; d < 20; d++) for (let s = 0; s < 5; s++) {
      const base = rater(vibes[Math.floor(rnd() * 3)], P, vibes), plain = ++k % 5 === 0 || !on, rate = l => { const ds = looksOf(l, P), c = base(l, ds); if (plain) return c; const b = boost(lean, ds.map(eleven), USUAL); return c.map((v, i) => v * b[i]); }, wheel = q => ({ ids: ids[q], cur: cur[q], hold: false });
      const r = pickOutfit({ top: wheel("top"), bot: wheel("bot"), lay: { ...wheel("lay"), open: false, opens: P.lay.map(() => false) }, sho: wheel("sho"), log: who.log, today: TODAY, rate, recent, rnd }); for (const q in cur) cur[q] = r[q] ?? cur[q]; for (const q in cur) if (ids[q][cur[q]]) seen.add(ids[q][cur[q]]); recent.unshift(Object.entries(cur).map(([q, i]) => ids[q][i]).filter(Boolean)); recent.length = Math.min(6, recent.length); liked[w] += V[KEY.get(JSON.stringify([ids.top[cur.top], ids.bot[cur.bot], ids.lay[cur.lay] ? [[ids.lay[cur.lay], false]] : [], ids.sho[cur.sho]]))][at("loose")];
    } all += seen.size; } return all; });
  assert.ok(used[1] >= .95 * used[0], used.join(" against ")); assert.ok(liked[1] > liked[0] * 1.02, "and it does lean: " + liked.map(v => v.toFixed(1)).join(" to "));
});
test("a good day counts half as much again, and one that was not quite right does not count", () => {
  const e = evidence({ ...base, log: { [day(0)]: IDS[0], [day(1)]: IDS[40], [day(2)]: IDS[90] }, felt: { [day(0)]: 1, [day(1)]: -1 } }); assert.equal(e.length, 2); assert.equal(e[0].a, 1.5); assert.ok(e[1].a < 1);
});
