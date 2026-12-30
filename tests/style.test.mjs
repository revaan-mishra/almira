// Run from the repo folder with: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { ideas, lookbook, pickOutfit, seeded } from "../pick.js";
import { DEMO, FIRST18 } from "../samples.js";
import { KINDS, RAILS, START, TRAITS, describe, factsOf, groupOf, grown, looksOf, oddOne, pairsOf, railOf, rails, rater, startVibes, wear, ownFirst } from "../style.js";

const T = DEMO.filter(x => x.k === "top"), B = DEMO.filter(x => x.k === "bot"), L = [null, ...DEMO.filter(x => x.k === "lay"), ...T.filter(x => x.f.over)];      // the layers as the app hangs them
const shoe = (id, kind, tone) => ({ id, k: "sho", tone, f: { kind } }), SH = [shoe("s-white", "trainers", "#f0f0ee"), shoe("s-boot", "boots", "#1c1a19"), shoe("s-loafer", "loafers", "#4a2a1d")];
const worn = a => a.map(x => x && wear(x)), P2 = { top: worn(T), bot: worn(B) }, P4 = { ...P2, lay: worn(L), sho: worn(SH) };
const at = (a, id) => a.findIndex(x => x && x.id === id), wheel = (a, cur = 0, hold = false) => ({ ids: a.map(x => x && x.id), cur, hold }), TODAY = "2026-12-22";
const ALL = startVibes(), vibe = (id, like = []) => ({ id, like }), mates = v => ALL.filter(x => groupOf(x) === groupOf(v)), FOR = mates({ id: "work" }), IN = mates({ id: "street" });
/* A repeatable stand-in for Math.random. */
const dice = (s = 7) => () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
const two = o => ({ top: wheel(T), bot: wheel(B), today: TODAY, ...o });
const four = o => ({ ...two(), lay: { ...wheel(L), opens: L.map(x => !!x && factsOf(x).open), open: false }, sho: wheel(SH), ...o });
function spins(opts, P, v, n = 1500) { const rnd = dice(), out = [], real = rater(v, P, v ? mates(v) : []); let kept; const rate = list => kept || (kept = real(list));      // the same closet every time, so the same list: rate it once
  for (let i = 0; i < n; i++) out.push(pickOutfit({ ...opts, rate, rnd })); return out; }
const share = (a, f) => a.filter(f).length / a.length;

/* ── each occasion and style looks like its name on the sample clothes ── */
const inVibe = (id, f) => share(spins(two(), P2, vibe(id)), f), luck = f => share(spins(two(), P2, null), f), top = (...ids) => r => ids.includes(T[r.top].id), bot = (...ids) => r => ids.includes(B[r.bot].id);
test("bold goes for the red striped polo", () => assert.ok(inVibe("main", top("PO-01")) > .6));
test("all black stays black", () => { const f = r => T[r.top].L < 15 && B[r.bot].L < 19; assert.ok(inVibe("allblack", f) > 2.5 * luck(f), inVibe("allblack", f) + " " + luck(f)); });
test("sporty and weekend are casual, classic and formal are not", () => {
  const smart = r => P2.top[r.top].dress + P2.bot[r.bot].dress >= 5; assert.ok(inVibe("offduty", smart) < .05, "off duty " + inVibe("offduty", smart)); assert.ok(inVibe("weekend", smart) < .08, "weekend " + inVibe("weekend", smart)); for (const v of ["oldmoney", "formal"]) assert.ok(inVibe(v, smart) > .5, v + " " + inVibe(v, smart));
});
test("formal wears a shirt or the smart polo, and never the hoodie", () => { assert.ok(inVibe("formal", top("SH-01", "SH-02", "PO-02")) > .7, "formal " + inVibe("formal", top("SH-01", "SH-02", "PO-02"))); assert.ok(inVibe("formal", top("HD-01")) < .02); });
test("work, date night and formal leave out what does not belong, unless it was asked for", () => {
  const kinds = (id, like = []) => { const v = vibe(id, like), real = rater(v, P4, mates(v)), list = []; for (let t = 0; t < T.length; t++) for (let b = 0; b < B.length; b++) for (let l = 0; l < L.length; l++) for (let s = 0; s < SH.length; s++) if (!L[l] || L[l] !== T[t]) list.push({ t, b, l: L[l] ? l : null, open: false, s }); const p = real(list), all = p.reduce((a, x) => a + x, 0), ds = looksOf(list, P4); return k => p.reduce((a, x, i) => a + (ds[i].kinds.includes(k) ? x : 0), 0) / all; };
  for (const [id, out] of [["work", ["hoodie", "cargos"]], ["formal", ["hoodie", "cargos", "jeans", "trainers"]], ["datenight", ["hoodie", "cargos"]]]) { const has = kinds(id); for (const k of out) assert.ok(has(k) < .012, id + " " + k + " " + has(k)); }
  const d = looksOf([{ t: at(T, "SH-02"), b: at(B, "CG-01"), l: null, open: false, s: 2 }], P4)[0]; assert.ok(kinds("work", [{ o: ["SH-02", "CG-01"], d }])("cargos") > .1, "an outfit Rev adds counts");
});
test("party brings out the loudest thing there is", () => assert.ok(inVibe("party", top("PO-01")) > .6));
test("streetwear reaches for cargos and jeans", () => assert.ok(inVibe("street", bot("CG-01", "DN-01")) > .55));
test("minimal leaves the stripes alone", () => assert.ok(inVibe("clean", top("PO-01")) < .01));

/* ── one held piece, many ways to wear it ── */
test("with the red polo held, vibes pick different clothes around it", () => {
  const held = v => { const seen = {}; for (const r of spins(two({ top: wheel(T, at(T, "PO-01"), true) }), P2, vibe(v))) { assert.equal(r.top, null); seen[B[r.bot].id] = (seen[B[r.bot].id] || 0) + 1; } return Object.entries(seen).sort((a, b) => b[1] - a[1])[0][0]; };
  assert.ok(new Set(START.map(v => held(v.id))).size >= 4);
});

/* ── nothing is forbidden ── */
test("every outfit can still come up under every vibe", () => {
  const list = T.flatMap((_, t) => B.map((_, b) => ({ t, b, l: null, open: false, s: null })));
  for (const v of START) for (const c of rater(vibe(v.id), P2)(list)) assert.ok(c > 0 && isFinite(c));
});
test("clothes that are all alike still spin", () => {
  const one = { ...T[0] }, P = { top: worn([one, one, one]), bot: worn([B[0], B[0], B[0]]) };
  for (const r of spins({ top: { ids: ["a", "b", "c"], cur: 0 }, bot: { ids: ["d", "e", "f"], cur: 0 }, today: TODAY }, P, vibe("main"), 50)) assert.ok(r.top > 0 && r.bot > 0);
});

/* ── Rev's own idea of a vibe ── */
const seen = (t, b) => ({ o: [t, b], d: describe({ top: wear(T[at(T, t)]), bot: wear(B[at(B, b)]) }) });
test("a new vibe leans towards outfits like the one it came from", () => {
  const f = r => T[r.top].L > 60, mine = share(spins(two(), P2, vibe("v-mine", [seen("SH-02", "DN-01")])), f); assert.ok(mine > .5, mine); assert.ok(luck(f) < .25);
});
test("outfits added to a starting vibe soon outweigh its description", () => {
  const like = [seen("PO-01", "DN-01"), seen("PO-01", "CG-01")], f = top("PO-01"); assert.ok(share(spins(two(), P2, vibe("oldmoney")), f) < .03);
  assert.ok(share(spins(two(), P2, vibe("oldmoney", like)), f) > .4);
});
test("a vibe with nothing to go on is plain luck", () => assert.deepEqual(rater(vibe("v-new"), P2)([{ t: 0, b: 0, l: null, s: null }, { t: 9, b: 1, l: null, s: null }]), [1, 1]));

/* ── layers and shoes ── */
test("nothing is worn over itself, and only what opens is worn open", () => {
  let open = 0, shut = 0, none = 0;
  for (const v of START) for (const r of spins(four(), P4, vibe(v.id), 120)) {
    const l = L[r.lay]; if (!l) { none++; assert.equal(r.open, false); continue; } assert.notEqual(l.id, T[r.top].id); if (r.open) { open++; assert.ok(l.f.open); } else shut++;
  }
  assert.ok(open > 50 && shut > 50 && none > 50);
});
test("street layers up more than clean does", () => {
  const f = r => !!L[r.lay]; assert.ok(share(spins(four(), P4, vibe("street"), 300), f) > share(spins(four(), P4, vibe("clean"), 300), f));
});
test("a held layer stays, open as it was, and is never the top as well", () => {
  const i = at(L, "HD-01"), lay = { ...four().lay, cur: i, hold: true, open: true };
  for (const r of spins(four({ lay }), P4, vibe("street"), 300)) { assert.equal(r.lay, null); assert.equal(r.open, true); assert.notEqual(T[r.top].id, "HD-01"); }
});
test("holding no layer keeps it that way", () => {
  for (const r of spins(four({ lay: { ...four().lay, cur: 0, hold: true } }), P4, vibe("street"), 100)) { assert.equal(r.lay, null); assert.equal(r.open, false); }
});
test("shoes follow the vibe", () => {
  const f = id => r => SH[r.sho].id === id, o = four({ sho: wheel(SH, 1) });
  assert.ok(share(spins(o, P4, vibe("oldmoney"), 300), f("s-loafer")) > .55, "loafer"); assert.ok(share(spins(o, P4, vibe("offduty"), 300), f("s-white")) > .55, "white " + share(spins(o, P4, vibe("offduty"), 300), f("s-white")));
});
test("the only pair of shoes stays put", () => { for (const r of spins(four({ sho: wheel(SH.slice(0, 1)) }), P4, vibe("clean"), 20)) assert.equal(r.sho, null); });
test("days with layers and shoes count towards wear", () => {
  const log = {}; for (let i = 1; i < 9; i++) log["2026-12-0" + i] = ["x", "y", [["HD-01", true]], "s-boot"]; const f = r => L[r.lay] && L[r.lay].id === "HD-01";
  assert.ok(share(spins(four({ log }), P4, null, 2500), f) < .7 * share(spins(four(), P4, null, 2500), f));
});
test("a very large closet still spins quickly", () => {
  const many = (a, n) => Array.from({ length: n }, (_, i) => ({ ...a[i % a.length], id: "p" + i })), t = many(T, 200), b = many(B, 80), l = [null, ...many(T.filter(x => x.f.over), 60)], s = many(SH, 30);
  const P = { top: worn(t), bot: worn(b), lay: worn(l), sho: worn(s) }; let best = Infinity;      // a busy computer only ever adds time, so the quickest of three counts
  for (let i = 0; i < 3; i++) { const t0 = performance.now(), r = pickOutfit({ top: wheel(t), bot: wheel(b), lay: { ...wheel(l), opens: [] }, sho: wheel(s), today: TODAY, rate: rater(ALL[1], P, ALL) }); best = Math.min(best, performance.now() - t0); assert.ok(r.top >= 0); }
  assert.ok(best < 500, best.toFixed(0) + " ms");
});

/* ── the lookbook ── */
const book = (o, P, set = FOR) => lookbook({ ...o, raters: set.map(v => rater(v, P, set)), looks: list => looksOf(list, P), rnd: dice() });
test("six occasions and six styles, each with its own outfit", () => { for (const set of [FOR, IN]) { const b = book(two(), P2, set); assert.equal(b.length, 6); assert.equal(new Set(b.map(o => o.t + "|" + o.b)).size, 6); } });
test("the lookbook keeps what is held", () => {
  for (const o of book(four({ top: wheel(T, at(T, "PO-01"), true) }), P4)) { assert.equal(T[o.t].id, "PO-01"); assert.ok(SH[o.s]); }
});
test("an empty closet has an empty lookbook", () => assert.deepEqual(book(two({ bot: wheel([]) }), P2), []));

/* ── what is known about a piece ── */
test("a piece takes the usual for its kind until Rev says otherwise", () => {
  assert.equal(factsOf({ k: "top", f: { kind: "hoodie" } }).weight, 3); assert.equal(factsOf({ k: "top", f: { kind: "hoodie" } }, { weight: 1 }).weight, 1);
  assert.deepEqual(factsOf({ k: "top" }), { pat: 0, open: false, over: false, fit: 2, dress: 2, weight: 2, kind: "other" });
});
test("every trait stays between nothing and all", () => {
  for (const t of P4.top) for (const b of P4.bot) for (const lay of P4.lay) for (const sho of [...P4.sho, null]) { const d = describe({ top: t, bot: b, lay, open: true, sho }); for (const k of TRAITS) assert.ok(d[k] >= 0 && d[k] <= 1, k + " " + d[k]); }
});
test("starting vibes lean only on kinds and traits that exist", () => {
  const kinds = new Set(Object.values(KINDS).flatMap(k => Object.keys(k)));
  for (const v of START) { for (const k in v.kinds) assert.ok(kinds.has(k), k); for (const t in v.want) assert.ok(TRAITS.includes(t), t); }
  assert.deepEqual(startVibes()[0], { id: "everyday", n: "Everyday", like: [] }); for (const v of START) assert.ok(["for", "in"].includes(v.g));
});

/* ── vibes must earn their place: different from each other, and not the same clothes over and over ── */
const everyOutfit = lay => T.flatMap((x, t) => B.flatMap((_, b) => (lay ? L : [null]).flatMap((z, l) => z === x ? [] : [{ t, b, l: lay ? l : null, open: false, s: null }, ...(z && factsOf(z).open ? [{ t, b, l, open: true, s: null }] : [])])));
const spread = lay => { const list = everyOutfit(lay), P = { ...P2, ...(lay && { lay: worn(L) }) }; return { list, odds: ALL.map(v => { const c = rater(v, P, mates(v))(list), s = c.reduce((a, b) => a + b); return c.map(x => x / s); }) }; };
const front = o => o.l && L[o.l] ? L[o.l].id : T[o.t].id;
for (const lay of [false, true]) {
  const kind = lay ? "with layers" : "with two wheels", { list, odds } = spread(lay);
  /* With only two dress shirts and no layers, one shirt has to do for work and for something formal. */
  test("no two in a group share a third of their outfits, " + kind, () => {
    odds.forEach((p, i) => odds.forEach((q, j) => { if (j > i && groupOf(ALL[i]) === groupOf(ALL[j])) { const both = p.reduce((a, x, k) => a + Math.min(x, q[k]), 0); const pair = ALL[i].id + ALL[j].id; assert.ok(both < (pair === "workformal" && !lay ? .45 : .34), ALL[i].n + " and " + ALL[j].n + " share " + both.toFixed(2)); } }));
  });
  test("no vibe leans on one piece for more than half its outfits, " + kind, () => {
    odds.forEach((p, i) => { if (["main", "party"].includes(ALL[i].id)) return; const by = {}; list.forEach((o, k) => { by[front(o)] = (by[front(o)] || 0) + p[k]; }); assert.ok(Math.max(...Object.values(by)) < .5, ALL[i].n + " " + JSON.stringify(by)); });     // one piece may well be the boldest thing in a closet
  });
}
/* Spin after spin the way the app does it: each starts from the one before and knows what was just shown. */
const RATED = {};
function run(v, n, rnd) {
  const lay = { ...four().lay }, top = wheel(T), bot = wheel(B), recent = [], out = [], real = rater(v, { ...P2, lay: P4.lay }, mates(v)), kept = RATED[v.id] || (RATED[v.id] = {});      // the list depends only on what hangs in the middle now
  for (let i = 0; i < n; i++) { const r = pickOutfit({ top, bot, lay, today: TODAY, rate: list => kept[top.cur + "|" + bot.cur] || (kept[top.cur + "|" + bot.cur] = real(list)), recent, rnd }); top.cur = r.top; bot.cur = r.bot; lay.cur = r.lay; lay.open = r.open; const o = [T[r.top].id, B[r.bot].id, L[r.lay] && L[r.lay].id]; recent.unshift(o.filter(Boolean)); out.push(o); }
  return out;
}
test("eight spins in one vibe bring out at least four different front pieces, or all three black tops there are", () => {
  const rnd = dice(3); for (const v of ALL) { let sum = 0; for (let k = 0; k < 25; k++) sum += new Set(run(v, 8, rnd).map(o => o[2] || o[0])).size; assert.ok(sum / 25 >= (v.id === "allblack" ? 2.8 : v.id === "party" ? 3 : 4), v.n + " " + (sum / 25).toFixed(1)); }
});
test("the same piece is rarely in front twice running", () => {
  const rnd = dice(5); for (const v of ALL) { const r = run(v, 250, rnd).map(o => o[2] || o[0]); let same = 0; r.forEach((x, i) => { if (i && x === r[i - 1]) same++; }); assert.ok(same / 250 < .15, v.n + " " + same / 250); }
});
test("what was just shown can still come back", () => {
  const recent = [["PO-01", "TR-01"]], r = spins(two({ recent, top: wheel(T, 0) }), P2, vibe("main")); assert.ok(share(r, top("PO-01")) > 0);
});

/* ── ideas for today ── */
const raters = FOR.map(v => rater(v, P2, FOR)), today = o => ideas({ ...two(), raters, rnd: dice(9), n: 3, ...o });
test("ideas are three different vibes with nothing worn twice across them", () => {
  const a = today(); assert.equal(a.length, 3); assert.equal(new Set(a.map(x => x.v)).size, 3); assert.equal(new Set(a.map(x => x.o.t)).size, 3); assert.equal(new Set(a.map(x => x.o.b)).size, 3);
});
test("with layers, no two ideas put the same piece in front, and the lookbook hardly does", () => {
  const P = { ...P2, lay: P4.lay }, rate = FOR.map(v => rater(v, P, FOR)), kept = rate.map(r => { let k; return list => k || (k = r(list)); }), closet = { ...two(), lay: { ...four().lay } }; let same = 0, fronts = 0;
  for (let d = 0; d < 60; d++) { const a = ideas({ ...closet, raters: kept, rnd: dice(d + 1), n: 3, from: d * 3 }).map(x => front(x.o)); if (new Set(a).size < 3) same++; fronts += new Set(lookbook({ ...closet, raters: kept, rnd: dice(d + 1) }).map(front)).size; }
  assert.ok(same <= 1, "days with a repeat " + same); assert.ok(fronts / 60 > 5.8, "fronts in the lookbook " + fronts / 60);
});
test("the same day opens on the same look, and days differ", () => {
  const rate = FOR.map(v => rater(v, P2, FOR)), open = n => { const o = ideas({ ...two(), raters: rate, n: 1, from: n % 6, rnd: seeded(n) })[0].o; return o.t + "|" + o.b; }, days = Array.from({ length: 14 }, (_, i) => open(20800 + i));
  assert.deepEqual(days, Array.from({ length: 14 }, (_, i) => open(20800 + i))); assert.ok(new Set(days).size >= 9, "different looks in two weeks " + new Set(days).size); for (let i = 1; i < 14; i++) assert.notEqual(days[i], days[i - 1]);
});
test("ideas change from one day to the next", () => {
  const key = a => a.map(x => x.o.t + "|" + x.o.b).join(); assert.notEqual(key(today()), key(today({ rnd: dice(10) }))); assert.equal(key(today()), key(today()));
});
test("over two weeks every vibe turns up among the ideas", () => {
  const seen = new Set(), t = new Set(); for (let d = 0; d < 14; d++) for (const x of today({ rnd: dice(100 + d), from: d })) { seen.add(x.v); t.add(x.o.t); } assert.equal(seen.size, FOR.length); assert.ok(t.size >= 9, "tops " + t.size);
});
test("ideas keep what is held and rest yesterday's outfit", () => {
  for (const x of today({ top: wheel(T, at(T, "PO-01"), true) })) assert.equal(T[x.o.t].id, "PO-01");
  let y = 0; for (let d = 0; d < 300; d++) for (const x of today({ rnd: dice(d + 1), log: { "2026-12-21": ["SH-02", "TR-01"] } })) if (T[x.o.t].id === "SH-02" && B[x.o.b].id === "TR-01") y++;
  let n = 0; for (let d = 0; d < 300; d++) for (const x of today({ rnd: dice(d + 1) })) if (T[x.o.t].id === "SH-02" && B[x.o.b].id === "TR-01") n++; assert.ok(y < n || n === 0, y + " " + n);
});
test("a tiny closet still gets ideas, and an empty one gets none", () => {
  const P = { top: P2.top.slice(0, 1), bot: P2.bot.slice(0, 1) }; assert.ok(ideas({ top: wheel(T.slice(0, 1)), bot: wheel(B.slice(0, 1)), today: TODAY, raters: FOR.map(v => rater(v, P, FOR)), n: 3, rnd: dice() }).length === 1);
  assert.deepEqual(ideas({ top: wheel([]), bot: wheel(B), today: TODAY, raters, n: 3, rnd: dice() }), []);
});

/* ── the whole closet as it comes, with its own layers and shoes ── */
const LA = [null, ...DEMO.filter(x => x.k === "lay"), ...T.filter(x => x.f.over)], SA = DEMO.filter(x => x.k === "sho"), PA = { ...P2, lay: worn(LA), sho: worn(SA) };
const whole = o => ({ ...two(), lay: { ...wheel(LA), opens: LA.map(x => !!x && factsOf(x).open), open: false }, sho: wheel(SA), ...o });
test("the samples hold a real jacket and five pairs of shoes, and the first eighteen are still there", () => { assert.equal(LA[1].id, "JK-01"); assert.equal(SA.length, 5); assert.equal(FIRST18.length, 18); assert.ok(FIRST18.every(id => DEMO.some(x => x.id === id))); });
test("sneakers go with sporty, leather with classic", () => {
  const go = (v, f) => share(spins(whole({ sho: wheel(SA, at(SA, "RD-01")) }), PA, vibe(v), 400), r => f.includes(SA[r.sho].id)); const easy = go("offduty", ["TN-01", "RD-01"]); assert.ok(easy > .8, "casual shoes " + easy);
  const white = share(spins(whole({ sho: wheel(SA, at(SA, "BR-01")) }), PA, vibe("offduty"), 400), r => r.sho !== null && SA[r.sho].id === "TN-01"); assert.ok(white > .2, "white trainers " + white); assert.ok(go("oldmoney", ["DS-01", "BR-01"]) > .5, go("oldmoney", ["DS-01", "BR-01"]));
});
test("the jacket is worn open and closed", () => { const r = spins(whole({ lay: { ...whole().lay } }), PA, null, 3000).filter(r => r.lay === 1); assert.ok(r.some(x => x.open) && r.some(x => !x.open)); });
test("each vibe's whole outfit differs from the next one's", () => { const b = book(whole(), PA); assert.equal(new Set(b.map(o => [o.t, o.b, o.l, o.s].join())).size, FOR.length); assert.ok(new Set(b.map(o => o.s)).size >= 4); });

/* ── the rails in the closet ── */
test("every kind of clothes has a rail with a name people use", () => {
  for (const k in KINDS) for (const kind in KINDS[k]) assert.ok(railOf(k, kind), k + " " + kind); assert.equal(railOf("top", "other"), "Other tops"); const all = RAILS.flatMap(r => r.slice(1)); assert.equal(new Set(all).size, all.length); for (const k of all) assert.ok(Object.values(KINDS).some(s => s[k]), k);
});
test("the samples hang on their rails, none twice and none missing", () => {
  const r = rails(DEMO, x => factsOf(x).kind); assert.equal(r.flatMap(([, a]) => a).length, DEMO.length); assert.deepEqual(r.slice(0, 3).map(x => x[0]), ["Jackets and coats", "Hoodies", "Shirts"]);
});

/* ── closets from before the occasions ── */
test("a changed list from before keeps every change, gets the new names and the occasions", () => {
  const like = [seen("PO-01", "DN-01")], was = [{ id: "street", n: "Street", like }, { id: "clean", n: "Laundry day", like: [] }, { id: "gallery", n: "Gallery day", like: [] }, { id: "v-mine", n: "Rainy", like }], now = grown(was), by = id => now.find(v => v.id === id);
  assert.deepEqual(by("street"), { id: "street", n: "Streetwear", like }); assert.equal(by("clean").n, "Laundry day"); assert.deepEqual(by("v-mine"), was[3]); assert.equal(by("gallery").n, "Gallery day");
  assert.ok(["everyday", "work", "weekend", "party", "formal"].every(by)); assert.ok(!by("main") && !by("datenight"), "what was removed stays away"); assert.equal(new Set(now.map(v => v.id)).size, now.length);
});
test("a style that left the set still works where somebody has it", () => { const list = everyOutfit(false), c = rater(vibe("gallery"), P2)(list); assert.ok(Math.max(...c) > 2 * Math.min(...c)); });

/* ── own clothes come first ── */
const mine = kind => ({ kind, demo: false }), sample = kind => ({ kind, demo: true });
test("with an own piece of a kind, samples of that kind come up much less", () => {
  assert.deepEqual(ownFirst([[mine("top"), sample("bot")], [sample("top"), sample("bot")]], [1, 2]).map(v => +v.toFixed(6)), [1, .3]);
  assert.deepEqual(ownFirst([[mine("top"), mine("bot")], [sample("top"), sample("bot")]], [1, 1]).map(v => +v.toFixed(6)), [1, .0225]);
});
test("with samples only, or own clothes only, nothing changes", () => { assert.deepEqual(ownFirst([[sample("top")], [sample("top"), sample("lay")]], [1, 2]), [1, 2]); assert.deepEqual(ownFirst([[mine("top")], [mine("top"), mine("lay")]], [1, 2]), [1, 2]); assert.deepEqual(ownFirst([], []), []); });
test("where the odds are raised to the third power afterwards, the effect stays the same", () => assert.equal(+(ownFirst([[mine("top")], [sample("top")]], [1, 1], 1 / 3)[1] ** 3).toFixed(6), .15));

/* ── dresses ── */
const DR = (id, kind, tone) => wear({ id, k: "one", tone, f: { kind } }), PD = { ...P4, top: [...P4.top, DR("d1", "dress", "#1b1a20"), DR("d2", "overalls", "#1b1a20")] }, oneAt = i => P4.top.length + i;
test("a dress is described by itself, top and bottom at once", () => {
  const [d] = looksOf([{ t: oneAt(0), b: null, l: null, s: 0, open: false }], PD), same = describe({ top: PD.top[oneAt(0)], bot: PD.top[oneAt(0)], sho: PD.sho[0] }); assert.deepEqual(d, same); assert.ok(d.dress > .3 && d.kinds.includes("dress"));
});
test("a dress is right for a date sooner than overalls, and both can always come up", () => {
  const list = P4.top.flatMap((_, t) => P4.bot.map((_, b) => ({ t, b, l: null, s: 0, open: false }))); list.push({ t: oneAt(0), b: null, l: null, s: 0, open: false }, { t: oneAt(1), b: null, l: null, s: 0, open: false });
  for (const v of ["datenight", "formal", "party", "work"]) { const c = rater(vibe(v), PD)(list), [d, o] = c.slice(-2); assert.ok(d > o && o > 0, v + " " + d + " " + o); } for (const v of ["weekend", "street", "offduty"]) { const c = rater(vibe(v), PD)(list), [d, o] = c.slice(-2); assert.ok(o > d && d > 0, v + " " + d + " " + o); }
});
test("dresses and jumpsuits have rails of their own", () => { assert.equal(railOf("one", "dress"), "Dresses"); assert.equal(railOf("one", "jumpsuit"), railOf("one", "overalls")); assert.equal(railOf("one", "other"), "Other one-pieces"); assert.equal(factsOf({ k: "one", f: { kind: "dress" } }).n, undefined); });

/* ── pairs hardly anyone wears come up seldom, but nothing is ruled out ── */
const bit = (k, kind, more = {}) => wear({ id: k + "-" + kind + (more.weight || ""), k, tone: "#5a5a5a", f: { kind, ...more } });
const RACK = { top: ["tee", "knit", "sweat", "hoodie"].map(x => bit("top", x)), bot: ["jeans", "joggers", "shorts"].map(x => bit("bot", x)), lay: [null, ...["jacket", "knit", "hoodie", "cardigan", "coat", "blazer"].map(x => bit("lay", x)), bit("lay", "cardigan", { weight: 1 })], sho: ["trainers", "formal", "heels", "loafers"].map(x => bit("sho", x)) };
const nth = (k, kind, weight) => RACK[k].findIndex(x => x && x.kind === kind && (!weight || x.weight === weight)), put = (t, b, l, s) => ({ t: nth("top", t), b: nth("bot", b), l: l === null ? null : nth("lay", ...[l].flat()), open: true, s: nth("sho", s) });
const oddsOf = (list, mine) => rater(null, RACK, [], true, mine)(list), less = (odd, plain, mine) => { const [a, b] = oddsOf([odd, plain], mine); return a / b; };
test("a thick piece seldom goes over another thick one", () => { for (const t of ["knit", "sweat", "hoodie"]) for (const l of ["knit", "hoodie", "cardigan"]) { const r = less(put(t, "jeans", l, "trainers"), put("tee", "jeans", "jacket", "trainers")); assert.ok(r > 0 && r < .1, l + " over " + t + " " + r); } });
test("a thin cardigan over a sweater, and a sweater over a T-shirt, are as likely as anything", () => { assert.equal(less(put("knit", "jeans", ["cardigan", 1], "trainers"), put("knit", "jeans", null, "trainers")), 1); assert.equal(less(put("tee", "jeans", "knit", "trainers"), put("tee", "jeans", null, "trainers")), 1); });
test("dress shoes and heels seldom go with joggers or shorts, and loafers not with joggers", () => {
  for (const [b, s] of [["joggers", "formal"], ["shorts", "formal"], ["joggers", "heels"], ["joggers", "loafers"]]) assert.ok(less(put("tee", b, null, s), put("tee", b, null, "trainers")) < .1, s + " with " + b); assert.equal(less(put("tee", "shorts", null, "loafers"), put("tee", "shorts", null, "trainers")), 1);
});
test("a coat seldom goes with shorts, and a blazer not over a hoodie or with joggers", () => {
  assert.ok(less(put("tee", "shorts", "coat", "trainers"), put("tee", "shorts", "jacket", "trainers")) < .1); assert.ok(less(put("hoodie", "jeans", "blazer", "trainers"), put("tee", "jeans", "blazer", "trainers")) < .1); assert.ok(less(put("tee", "joggers", "blazer", "trainers"), put("tee", "jeans", "blazer", "trainers")) < .1); assert.equal(less(put("tee", "shorts", "hoodie", "trainers"), put("tee", "shorts", "jacket", "trainers")), 1);
});
test("a pair Rev wore or saved comes up like any other", () => { const mine = (a, b) => [a, b].sort().join() === "lay-knit,top-knit"; assert.equal(less(put("knit", "jeans", "knit", "trainers"), put("tee", "jeans", "knit", "trainers"), mine), 1); assert.ok(less(put("sweat", "jeans", "knit", "trainers"), put("tee", "jeans", "knit", "trainers"), mine) < .1); });
test("a dress and an outfit without shoes are judged too", () => { const one = { ...RACK, top: [...RACK.top, bit("one", "dress")] }; const [a] = rater(null, one, [])([{ t: 4, b: null, l: 1, open: true, s: null }]); assert.equal(a, 1); });
test("two pieces are Rev's own pair once they were in one outfit, in whatever places", () => { const mine = pairsOf([["a", "b", [["c", true]], "d"], ["e", "b"], ["f", "f"]]); for (const [x, y] of [["a", "b"], ["c", "a"], ["d", "c"], ["b", "e"]]) assert.ok(mine(x, y) && mine(y, x), x + y); assert.ok(!mine("a", "e") && !mine("d", "e")); assert.ok(!pairsOf([])("a", "b")); });
test("an outfit can be asked whether it holds an odd pair", () => { const odd = oddOne(RACK, (a, b) => b === "top-sweat"); assert.ok(odd(put("knit", "jeans", "knit", "trainers"))); assert.ok(!odd(put("sweat", "jeans", "knit", "trainers"))); assert.ok(!odd(put("tee", "jeans", "knit", "trainers"))); });
