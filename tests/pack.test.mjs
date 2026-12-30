// Pack for a trip (pack.js): few clothes that make an outfit for every day.
import test from "node:test";
import assert from "node:assert/strict";
import { pack, swap } from "../pack.js";
import { seeded } from "../pick.js";
import { groupOf, oddOne, rater, startVibes, looksOf, wear } from "../style.js";
import { DEMO } from "../samples.js";

const V = startVibes(), OCC = V.filter(v => groupOf(v) === "for"), v = n => OCC.find(x => x.n === n).id, W = { top: [], bot: [], lay: [null], sho: [] };
for (const x of DEMO) { if (x.retired) continue; const w = wear(x); W[x.k].push(w); if (x.k === "top" && x.f.over) W.lay.push(w); }
const wheels = P => ({ top: { ids: P.top.map(x => x.id), ones: P.top.map(x => ["dress", "jumpsuit"].includes(x.kind)) }, bot: { ids: P.bot.map(x => x.id) }, lay: { ids: P.lay.map(x => x && x.id), opens: P.lay.map(x => !!(x && x.open)) }, sho: { ids: P.sho.map(x => x.id) } });
const closet = (P = W) => ({ ...wheels(P), rate: id => rater(OCC.find(x => x.id === id), P, OCC, false), looks: l => looksOf(l, P), rnd: seeded(7) }), TRIP = [v("Everyday"), v("Everyday"), v("Everyday"), v("Work"), v("Date night")];
const worn = d => [d.top, d.bot, d.lay, d.sho].filter(Boolean), key = d => [...worn(d), d.open].join(), has = (r, id) => r.days.filter(d => worn(d).includes(id)).length;

test("five days: an outfit for each, none twice, and a bag that holds just what they need", () => {
  const r = pack({ ...closet(), days: TRIP }); assert.deepEqual(r.days.map(d => d.v), TRIP); assert.equal(new Set(r.days.map(key)).size, 5); assert.deepEqual([...r.bag].sort(), [...new Set(r.days.flatMap(worn))].sort()); assert.ok(r.bag.length <= 10, r.bag.length + " pieces");
  for (const d of r.days) { assert.ok(d.top && d.bot && d.sho); assert.ok(d.top !== d.lay); } assert.ok(new Set(r.days.map(d => d.sho)).size <= 2, "two pairs of shoes are enough"); r.days.forEach((d, i) => assert.ok(!i || d.top !== r.days[i - 1].top, "not the same top two days running"));
});
test("every outfit suits its day: better than most of what the closet could make, and nothing odd", () => {
  const list = []; W.top.forEach((_, t) => W.bot.forEach((_, b) => W.lay.forEach((l, i) => W.sho.forEach((_, s) => { if (!l || l.id !== W.top[t].id) list.push({ t, b, l: i, open: !!(l && l.open), s }); })))); const r = pack({ ...closet(), days: TRIP }), odd = oddOne(W);
  for (const d of r.days) { const o = { t: W.top.findIndex(x => x.id === d.top), b: W.bot.findIndex(x => x.id === d.bot), l: W.lay.findIndex(x => (x && x.id) === (d.lay || null)), open: d.open, s: W.sho.findIndex(x => x.id === d.sho) }, all = rater(OCC.find(x => x.id === d.v), W, OCC, false)([o, ...list]); assert.ok(all.filter(q => q < all[0]).length > .8 * list.length, d.v + " " + all.filter(q => q < all[0]).length); assert.ok(!odd(o)); }
});
test("fewer pieces, or more choice", () => { const n = room => pack({ ...closet(), days: TRIP, room }).bag.length; assert.ok(n(-1) < n(0) && n(0) < n(1), [n(-1), n(0), n(1)].join()); assert.ok(n(-1) <= 7, "seven are enough for five days"); });
test("a cardigan is one piece, whether it is the top or worn over one", () => {
  const P = { top: W.top.filter(x => ["cardigan", "shirt", "polo"].includes(x.kind)), bot: W.bot.slice(0, 2), lay: [null, W.lay.find(x => x && x.kind === "cardigan")], sho: W.sho.slice(0, 1) }, id = P.lay[1].id, r = pack({ ...closet(P), days: Array(4).fill(v("Everyday")), keep: [id] }); assert.equal(r.bag.filter(x => x === id).length, 1); assert.equal(new Set(r.days.map(key)).size, 4);
});
test("a rule is never broken, a piece can be asked for or left at home", () => {
  const pair = [DEMO.find(x => x.n.startsWith("Tipped polo")).id, DEMO.find(x => x.n.startsWith("Pleated wide")).id], may = ids => !(ids.includes(pair[0]) && ids.includes(pair[1])); for (const days of [TRIP, Array(8).fill(v("Work"))]) for (const d of pack({ ...closet(), days, may }).days) assert.ok(may(worn(d)));
  const polo = DEMO.find(x => x.n.startsWith("Striped polo")).id, boots = DEMO.find(x => x.n.startsWith("Lace-up")).id, r = pack({ ...closet(), days: TRIP, keep: [polo, boots], not: [pair[0]] }); assert.ok(has(r, polo) && has(r, boots)); assert.ok(!r.bag.includes(pair[0]));
});
test("another piece instead: only the days that wore it change", () => {
  const c = closet(), r = pack({ ...c, days: TRIP }); for (const id of r.bag) { const q = swap({ ...c, was: r.days, id }); assert.ok(!q.bag.includes(id)); assert.equal(new Set(q.days.map(key)).size, 5); r.days.forEach((d, i) => { if (!worn(d).includes(id)) assert.equal(key(q.days[i]), key(d)); }); }
  const only = { ...W, bot: W.bot.slice(0, 1) }, one = pack({ ...closet(only), days: TRIP }); assert.equal(swap({ ...closet(only), was: one.days, id: W.bot[0].id }), null, "there is nothing else to wear");
});
test("a swap changes that piece and leaves the rest of the outfit alone", () => {
  for (const [P, days] of [[W, TRIP], [W, Array(6).fill(v("Weekend"))]]) { const c = closet(P), r = pack({ ...c, days }); for (const id of r.bag) { const q = swap({ ...c, was: r.days, id }); r.days.forEach((d, i) => { for (const k of ["top", "bot", "lay", "sho"]) if (d[k] !== id) assert.equal(q.days[i][k], d[k], id + " changed the " + k + " of day " + (i + 1)); }); assert.equal(q.bag.filter(x => !r.bag.includes(x)).length <= 1, true, "at most one new piece comes along"); } }
  const many = (l, n) => Array.from({ length: n }, (_, i) => ({ ...l[i % l.length], id: l[i % l.length].id + "x" + i })), P = { top: many(W.top, 120), bot: many(W.bot, 60), lay: [null, ...many(W.lay.slice(1), 40)], sho: many(W.sho, 20) }, c = closet(P), r = pack({ ...c, days: Array(12).fill(v("Everyday")), room: 1 }); for (const id of r.bag.slice(0, 6)) { const q = swap({ ...c, was: r.days, id }); assert.ok(q && !q.bag.includes(id)); r.days.forEach((d, i) => { for (const k of ["top", "bot", "lay", "sho"]) if (d[k] !== id) assert.equal(q.days[i][k], d[k]); }); }
  const pair = [W.bot[0].id, W.bot[1].id], none = { ...W, sho: W.sho.slice(0, 2) }, e = closet(none), may = ids => !(ids.includes(none.sho[1].id) && ids.includes(pair[0])), f = pack({ ...e, may, days: [v("Work")], keep: [pair[0], none.sho[0].id] }), g = swap({ ...e, may, was: f.days, id: none.sho[0].id }); assert.ok(g && g.days[0].sho === none.sho[1].id && g.days[0].bot !== pair[0], "only when nothing else goes with the rest does the rest give way");
});
test("a dress needs no bottom, and a tiny closet still packs", () => {
  const dress = { ...wear({ id: "d1", k: "one", tone: "#1d1d1f", f: { kind: "dress", dress: 3 } }) }, P = { ...W, top: [...W.top, dress] }, r = pack({ ...closet(P), days: [v("Party"), v("Party")], keep: ["d1"] }), d = r.days.find(x => x.top === "d1"); assert.ok(d && d.bot === null);
  const small = { top: W.top.slice(3, 4), bot: W.bot.slice(0, 1), lay: [null], sho: W.sho.slice(0, 1) }, s = pack({ ...closet(small), days: TRIP }); assert.equal(s.days.length, 5); assert.equal(s.bag.length, 3); assert.equal(pack({ ...closet({ top: [], bot: [], lay: [null], sho: [] }), days: TRIP }), null); assert.deepEqual(pack({ ...closet(), days: [] }), { days: [], bag: [] });
  assert.equal(pack({ ...closet({ ...small, sho: [] }), days: TRIP }).days[0].sho, null, "no shoes in the closet, none in the bag");
});
test("two weeks from a very large closet take no longer than a breath", () => {
  const many = (l, n) => Array.from({ length: n }, (_, i) => ({ ...l[i % l.length], id: l[i % l.length].id + "x" + i })), P = { top: many(W.top, 200), bot: many(W.bot, 80), lay: [null, ...many(W.lay.slice(1), 60)], sho: many(W.sho, 30) }, days = [...Array(8).fill(v("Everyday")), ...Array(4).fill(v("Work")), v("Party"), v("Date night")]; let best = Infinity, r;
  for (let i = 0; i < 2; i++) { const t0 = performance.now(); r = pack({ ...closet(P), days }); best = Math.min(best, performance.now() - t0); } assert.ok(best < 1500, best.toFixed(0) + " ms"); assert.equal(new Set(r.days.map(key)).size, 14); assert.ok(r.bag.length < 22, r.bag.length + " pieces");
});
