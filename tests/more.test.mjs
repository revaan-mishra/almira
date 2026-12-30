// Run from the repo folder with: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { blank, cleanOwn, keeper } from "../data.js";
import { packBackup, readBackup } from "../backup.js";
import { AHEAD, blankMore, cleanMore, DAYPIC, joinMore, MAPS, moreKeeper, priceOf, SINGLES, takeOut, rulesOf } from "../more.js";
import { seeded } from "../pick.js";
import { TRAITS } from "../style.js";

const PIC = "data:image/webp;base64,UklGRg==", NAME = "almira-more", LATER = "almira-ahead", item = (id, k = "ext") => cleanOwn([{ id, k, c: "EX-01", n: id, w: 300, h: 280 }], ["ext", "one"])[0];
function browser() { const m = new Map(); let wrote = 0; return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { wrote++; m.set(k, v); }, removeItem: k => { m.delete(k); }, get wrote() { return wrote; } }; }
/* A tab, the way app.js does it. */
function tab(box) { const S = blank(), M = blankMore(), a = keeper(box, "closet", "extras", S), b = moreKeeper(box, NAME, M), c = moreKeeper(box, LATER, M, AHEAD), pull = () => { const x = a.pull(), y = b.pull(), z = c.pull(); return x || y || z; }; pull(); return { S, M, pull, edit(f) { pull(); f(S, M); return c.put() && b.put() && a.put(); } }; }
const { id: _, c: __, ...THOUGHT } = { ...cleanOwn([{ id: "u-shop", k: "sho", n: "Red boots", w: 300, h: 280, tone: "#a81d1e" }], ["sho"])[0], day: "2026-12-30" };
const LOOK = ["SH-01", "DN-01", [["u-coat", true]], "BT-01"], ALL = () => ({
  ...blankMore(), items: [item("u-hat1"), item("u-gown", "one")], with: { "2026-12-22": ["u-hat1"], [JSON.stringify(LOOK)]: ["u-hat1"] },
  info: { "u-hat1": { brand: "Kangol", price: 45.5, got: "2026-03-01", note: "From the market", fav: true } }, away: { "u-aaaa": true }, out: { "u-bbbb": true }, never: { "SH-01|TR-01": true }, suits: { "u-aaaa|u-bbbb": true },
  picks: { rest: 14, less: true, vary: 2 }, felt: { "2026-12-22": 1, "2026-12-23": -1 }, plan: { "2027-01-02": LOOK }, shots: { "2026-12-22": { w: 960, h: 1280 } }, cuts: { "u-aaaa": { rise: "high", neck: "crew", said: ["rise"] } },
  you: { goals: ["taller"], show: ["shoulders"], soften: ["stomach"], fit: "loose", comfort: ["no tight collar"], like: ["navy"], avoid: ["yellow"] }, taste: { on: false, from: "2026-12-01" },
  ctx: { "2026-12-22": { m: TRAITS.map((_, i) => i / 20), own: true } }, pins: { loose: 1, dark: 0, black: -1 }, since: { "u-hat1": "2026-12-20" }, told: { "swap-shoes": { n: 2, day: "2026-12-20" } },
  note: { id: "one-way", day: "2026-12-28", notice: "The navy jacket always goes with the same jeans.", idea: "Try it with the tan trousers.", outfit: LOOK }, coach: false,
  think: { "u-shop": THOUGHT }, trip: { days: [{ v: "work", o: LOOK }, { v: "everyday", o: ["SH-01", "DN-01"] }], room: 1, got: ["SH-01"], not: ["u-bbbb"], away: "2026-12-30" }
});

test("everything new is kept as it was given", () => { assert.deepEqual(cleanMore(ALL()), ALL()); assert.deepEqual(cleanMore(blankMore()), blankMore()); });
test("every name has a kind, and syncing and backups can trust the lists", () => {
  assert.deepEqual(["v", "items", ...MAPS, ...SINGLES].sort(), Object.keys(blankMore()).sort()); for (const n of MAPS) assert.ok(Object.keys(ALL()[n]).length, n + " has an example here"); for (const n of SINGLES) assert.notDeepEqual(ALL()[n], blankMore()[n], n);
});
test("nonsense is dropped, part by part", () => {
  const M = cleanMore({ ...ALL(), with: { "2026-12-22": ["u-hat1", 7, "u-hat1"], tomorrow: ["u-hat1"], '["a"]': ["u-hat1"], '["a","b",[],null]': ["u-x"], "2026-12-23": [] }, info: { "u-a": { price: 1e9, brand: 7, note: "n".repeat(999), got: "soon", fav: "yes" }, "u-b": {}, "u-c": null }, away: { a: 1, b: true }, never: { "b|a": true, "a|a": true, a: true, "a|b|c": true }, picks: { rest: -3, less: 1, vary: 9 }, felt: { "2026-12-22": 5, "2026-12-23": "1", "2026-12-24": 0 }, plan: { "2027-01-02": ["a"], "2027-01-03": ["a", "b"] }, shots: { "2026-12-22": { w: "x", h: 5 }, "2026-12-23": 9 }, cuts: { a: { rise: "HIGH <b>", leg: "wide", colour: "red" }, b: { rise: 5 } }, you: { goals: "taller", show: ["arms", 5, "arms"], fit: 3 }, taste: { on: 0, from: "never" }, ctx: { "2026-12-22": { m: [1, 2] }, "2026-12-23": { m: TRAITS.map(() => .123456) } }, pins: { loose: 1, tall: 1, dark: 2 }, since: { a: "2026-12-20", b: 5 }, told: { x: { n: 1e9, day: "2026-12-20" }, y: { n: 1 } }, note: { notice: "no day" }, coach: "yes", surprise: 1 });
  assert.deepEqual(M.with, { "2026-12-22": ["u-hat1"], '["a","b"]': ["u-x"] }); assert.deepEqual(M.info, { "u-a": { price: 1e6, note: "n".repeat(300) } }); assert.deepEqual(M.away, { b: true }); assert.deepEqual(M.never, { "a|b": true }); assert.deepEqual(M.picks, { rest: 0, less: false, vary: 2 });
  assert.deepEqual(M.felt, {}); assert.deepEqual(M.plan, { "2027-01-03": ["a", "b"] }); assert.deepEqual(M.shots, {}); assert.deepEqual(M.cuts, { a: { leg: "wide" } }); assert.deepEqual(M.you, { ...blankMore().you, show: ["arms"] }); assert.deepEqual(M.taste, blankMore().taste);
  assert.deepEqual(M.ctx, { "2026-12-23": { m: TRAITS.map(() => .12), own: false } }); assert.deepEqual(M.pins, { loose: 1 }); assert.deepEqual(M.since, { a: "2026-12-20" }); assert.deepEqual(M.told, { x: { n: 99, day: "2026-12-20" } }); assert.equal(M.note, null); assert.equal(M.coach, true); assert.equal(M.surprise, undefined);
});
test("the occasion of a day is kept, with or without what else was shown", () => {
  const m = TRAITS.map(() => .5); assert.deepEqual(cleanMore({ ctx: { "2026-12-20": { at: "work" }, "2026-12-21": { m, own: true, at: "party" }, "2026-12-22": { at: 7 }, "2026-12-23": { at: "x".repeat(40) }, "2026-12-24": { m: [1], at: "work" } } }).ctx, { "2026-12-20": { at: "work" }, "2026-12-21": { m, own: true, at: "party" }, "2026-12-24": { at: "work" } });
});
test("there is an end to it", () => {
  const items = Array.from({ length: 6000 }, (_, i) => ({ id: "u-" + String(i).padStart(4, "0"), k: "ext" })), days = Object.fromEntries(Array.from({ length: 2500 }, (_, i) => [new Date(Date.UTC(2020, 0, 1 + i)).toISOString().slice(0, 10), { m: TRAITS.map(() => .5) }])), M = cleanMore({ items, ctx: days });
  assert.equal(M.items.length, 5000); assert.equal(Object.keys(M.ctx).length, 2000); assert.ok(M.ctx["2026-11-04"], "the latest days are the ones that stay");
});
test("no broken input breaks it, and checking twice changes nothing", () => {
  const rnd = seeded(7), any = n => Math.floor(rnd() * n), junk = d => [null, undefined, NaN, Infinity, -1, 0, 1, 2.5, 1e12, "", "x", "u-aaaa", "2026-12-22", "a|b", "b|a", '["a","b"]', "taller", "__proto__", true, false, [], {}, () => 1][any(23)] ?? (d > 3 ? null : any(2) ? Array.from({ length: any(5) }, () => junk(d + 1)) : Object.fromEntries(Array.from({ length: any(5) }, () => [String(["u-aaaa", "2026-12-22", "a|b", '["a","b"]', "loose", "n", "day", "m", "k", "id", "goals", "on"][any(12)]), junk(d + 1)])));
  for (let i = 0; i < 1000; i++) { const good = ALL(), x = any(20) ? { ...good } : junk(0); if (x && typeof x === "object") for (const n of ["items", ...MAPS, ...SINGLES]) if (any(3)) x[n] = any(2) ? junk(0) : { ...good[n], [["u-aaaa", "2026-12-22", "a|b", "loose", "day", "goals"][any(6)]]: junk(1) }; const once = cleanMore(x); assert.deepEqual(cleanMore(once), once); assert.deepEqual(cleanMore(JSON.parse(JSON.stringify(once))), once); }
});

/* ── kept in the browser ── */
test("a closet without it opens as before, and nothing is written until something new is used", () => {
  const box = browser(); tab(box).edit(S => { S.log["2026-12-22"] = ["a", "b"]; }); assert.equal(box.getItem(NAME), null); const t = tab(box); assert.deepEqual(t.M, blankMore()); assert.deepEqual(t.S.log, { "2026-12-22": ["a", "b"] }); const n = box.wrote; t.edit(() => { }); assert.equal(box.getItem(NAME), null); assert.ok(box.wrote - n <= 2);
  t.edit((_, M) => { M.away.a = true; }); assert.deepEqual(JSON.parse(box.getItem(NAME)), { v: 1, away: { a: true } }); assert.deepEqual(tab(box).M, { ...blankMore(), away: { a: true } });
});
test("everything new is there after a reload", () => { const box = browser(); tab(box).edit((_, M) => { Object.assign(M, ALL()); }); assert.deepEqual(tab(box).M, ALL()); });
test("an older copy of the app opens and saves the same closet, and loses nothing new", () => {
  const box = browser(); tab(box).edit((S, M) => { Object.assign(M, ALL()); S.log["2026-12-22"] = LOOK; }); const old = blank(), k = keeper(box, "closet", "extras", old); k.pull(); assert.deepEqual(old.log["2026-12-22"], LOOK); old.log["2026-12-23"] = ["a", "b"]; k.put();
  const now = tab(box); assert.deepEqual(now.M, ALL()); assert.deepEqual(Object.keys(now.S.log), ["2026-12-22", "2026-12-23"]);
});
test("a broken or half-written one gives a blank one, never an error", () => {
  for (const bad of ["", "{", '{"v":1,"items":[{"id":"u-ha', "null", "7", '"x"', "[]", "[1,2]"]) { const box = browser(); box.setItem(NAME, bad); const t = tab(box); assert.deepEqual(t.M, blankMore(), bad); assert.ok(t.edit((_, M) => { M.out.a = true; })); assert.deepEqual(tab(box).M.out, { a: true }); }
});
test("two tabs changing different things keep both", () => {
  const box = browser(), a = tab(box), b = tab(box); a.edit((_, M) => { M.away["u-aaaa"] = true; }); b.edit((_, M) => { M.out["u-bbbb"] = true; }); a.edit((_, M) => { M.items.push(item("u-hat1")); }); b.edit((_, M) => { M.picks.rest = 3; });
  const t = tab(box).M; assert.deepEqual([t.away, t.out, t.items.length, t.picks.rest], [{ "u-aaaa": true }, { "u-bbbb": true }, 1, 3]);
});
test("a tab notices what another one changed, once", () => { const box = browser(), a = tab(box), b = tab(box); a.edit((_, M) => { M.coach = false; }); assert.equal(b.pull(), true); assert.equal(b.M.coach, false); assert.equal(b.pull(), false); });
test("a browser that will not store says so, and the change goes out with the next one", () => {
  const box = browser(), set = box.setItem, t = tab(box); box.setItem = () => { throw new Error("full"); }; assert.equal(t.edit((_, M) => { M.away.a = true; }), false); box.setItem = set; assert.equal(t.edit((_, M) => { M.out.b = true; }), true); assert.deepEqual([tab(box).M.away, tab(box).M.out], [{ a: true }, { b: true }]);
});

test("a removed piece takes along what is known of it, and Undo brings that back", () => {
  const M = ALL(); M.never["u-aaaa|u-hat1"] = true; const back = takeOut(M, "u-aaaa"); assert.deepEqual([M.away, M.never, M.suits, M.cuts, M.out], [{}, { "SH-01|TR-01": true }, {}, {}, { "u-bbbb": true }]); assert.deepEqual(M.with, ALL().with); back(); assert.deepEqual({ ...M, never: ALL().never }, ALL()); assert.equal(M.never["u-aaaa|u-hat1"], true);
});

test("what is thought about and a trip make sense, or are left out", () => {
  const M = cleanMore({ think: { "u-shop": { ...THOUGHT, w: "wide", surprise: 1 }, "u-odd1": { k: "hat" }, nope: THOUGHT, "u-odd2": 7 }, trip: { days: [{ v: "work", o: LOOK }, { v: "<b>", o: LOOK }, { v: "work", o: ["a"] }, 5], room: 9, got: ["a", 7, "a"], not: "x", away: "soon" } });
  assert.deepEqual(M.think, { "u-shop": { ...THOUGHT, w: 600 } }); assert.deepEqual(M.trip, { days: [{ v: "work", o: LOOK }], room: 1, got: ["a"], not: [], away: null }); for (const bad of [{ days: [] }, 7, "x", [], { days: "no" }]) assert.equal(cleanMore({ trip: bad }).trip, null);
  assert.equal(cleanMore({ trip: { days: Array(90).fill({ v: "work", o: LOOK }) } }).trip.days.length, 31);
});
/* The version that was online on 31 December 2026 knows almira-more, but writes only the names it knows. */
test("a tab that still has the version before this one open saves its closet without losing them", () => {
  const box = browser(); tab(box).edit((_, M) => { Object.assign(M, ALL()); }); const old = JSON.parse(box.getItem(NAME)); for (const n of AHEAD) assert.ok(!(n in old), n + " is kept somewhere else"); delete old.away; box.setItem(NAME, JSON.stringify(old));
  const now = tab(box).M; assert.deepEqual([now.think, now.trip, now.away], [ALL().think, ALL().trip, {}]);
});
/* ── in a backup ── */
const closet = () => ({ ...blank(), log: { "2026-12-22": LOOK } }), PHOTOS = { "u-hat1": PIC, "u-gown": PIC, "u-shop": PIC, ["2026-12-22" + DAYPIC]: PIC };
test("a backup carries everything new, with its photos", () => {
  const text = packBackup(closet(), PHOTOS, "2026-12-29", ALL()), r = readBackup(text); assert.equal(JSON.parse(text).v, 3); assert.equal(r.error, undefined); assert.deepEqual(r.more, ALL()); assert.deepEqual(r.photos, PHOTOS); assert.equal(r.lost, 0);
  assert.deepEqual(joinMore(blankMore(), r.more, blank(), r.state), ALL());
});
test("a new piece without its photo is left out and counted, a day only loses its picture", () => {
  const r = readBackup(packBackup(closet(), { "u-hat1": PIC }, "", ALL())); assert.deepEqual(r.more.items.map(x => x.id), ["u-hat1"]); assert.equal(r.lost, 1); assert.deepEqual(r.more.shots, {});
});
test("something thought about needs its photo too, and once it was bought it is only in the closet", () => {
  assert.deepEqual(readBackup(packBackup(closet(), {}, "", ALL())).more.think, {}); assert.equal(readBackup(packBackup(closet(), { ...PHOTOS, "u-shop~o": PIC }, "", ALL())).photos["u-shop~o"], PIC);
  assert.deepEqual(joinMore({ ...blankMore(), think: { "u-shop": THOUGHT } }, blankMore(), blank(), { ...blank(), own: [{ ...top("u-shop") }] }).think, {}); assert.deepEqual(joinMore(blankMore(), ALL(), { ...blank(), own: [top("u-shop")] }, blank()).think, {});
  const mine = { ...ALL().trip, room: -1 }; assert.deepEqual(joinMore({ ...blankMore(), trip: mine }, ALL(), blank(), blank()).trip, mine, "the trip that is here stays");
});
test("full-size photos go along when they are in it", () => { const r = readBackup(packBackup(closet(), { ...PHOTOS, "u-hat1~o": PIC, "u-gown~o": "data:text/html;base64,AAAA" }, "", ALL())); assert.equal(r.photos["u-hat1~o"], PIC); assert.equal(r.photos["u-gown~o"], undefined); });
test("restoring adds what is new, and what is here wins", () => {
  const here = { ...blankMore(), items: [{ ...item("u-hat1"), n: "My hat" }], out: { "u-cccc": true }, pins: { loose: -1 }, picks: { rest: 3, less: false, vary: 1 } }, got = joinMore(here, ALL(), blank(), { ...closet(), own: [top("u-bbbb")] });
  assert.deepEqual(got.items.map(x => x.n), ["My hat", "u-gown"]); assert.deepEqual(got.out, { "u-cccc": true, "u-bbbb": true }); assert.deepEqual(got.pins, { loose: -1, dark: 0, black: -1 }); assert.equal(got.picks.rest, 3); assert.deepEqual(got.you, ALL().you); assert.equal(got.coach, false); assert.deepEqual(got.taste, ALL().taste);
});
test("what belongs to an outfit does not move to another one worn that day", () => {
  const here = { ...blank(), log: { "2026-12-22": ["KN-01", "TR-01"] } }, got = joinMore(blankMore(), ALL(), here, closet()); for (const n of ["with", "ctx", "felt"]) assert.equal(got[n]["2026-12-22"], undefined, n); assert.ok(got.felt["2026-12-23"]); assert.ok(got.with[JSON.stringify(LOOK)]); assert.ok(got.shots["2026-12-22"]);
  assert.deepEqual(joinMore(blankMore(), ALL(), closet(), closet()).with, ALL().with);
});
test("half a suit is no reason for a no while only some of the outfit is asked about", () => {
  const M = { ...blankMore(), suits: { "a|b": true, "b|c": true } }, may = rulesOf(M); assert.deepEqual([may(["a"], true), may(["a"]), may(["a", "b"]), may(["b", "c"]), may(["d"])], [true, false, true, true, true]);
  assert.equal(rulesOf({ ...M, never: { "a|b": true } })(["a"]), true); assert.equal(rulesOf({ ...M, out: { b: true } })(["a"]), true);
  assert.equal(rulesOf(M, ["a"])(["a", "c"]), false); assert.equal(rulesOf({ ...M, suits: { "a|b": true } }, ["a"])(["a", "c"]), true); assert.equal(rulesOf({ ...M, suits: { "a|b": true } }, ["a"], true)(["a", "c"]), false);
});
const top = id => cleanOwn([{ id, k: "top", c: "TP-01", n: id, w: 300, h: 280 }])[0];
test("a dress that is a top here by now does not come back a second time", () => { const here = { ...blank(), own: [top("u-gown")] }; assert.deepEqual(joinMore(blankMore(), ALL(), here, closet()).items.map(x => x.id), ["u-hat1"]); });
test("restoring never puts away, sets apart or stops suggesting what is here", () => {
  const there = { ...closet(), own: ["u-aaaa", "u-bbbb", "u-cccc"].map(top) }, theirs = { ...ALL(), away: { "u-aaaa": true, "u-cccc": true, "u-hat1": true }, out: { "u-bbbb": true, "SH-01": true }, never: { "SH-01|TR-01": true, "u-aaaa|u-cccc": true }, suits: { "u-aaaa|u-bbbb": true } };
  const here = { ...blank(), own: ["u-aaaa", "u-bbbb"].map(top) }, got = joinMore({ ...blankMore(), items: [item("u-hat1")] }, theirs, here, there);
  assert.deepEqual([got.away, got.out, got.never, got.suits], [{ "u-cccc": true }, {}, { "u-aaaa|u-cccc": true }, {}]);
  const kept = joinMore({ ...blankMore(), away: { "u-bbbb": true } }, theirs, here, there); assert.deepEqual(kept.away, { "u-bbbb": true, "u-cccc": true, "u-hat1": true }, "what was put away here stays away");
  const fresh = joinMore(blankMore(), theirs, blank(), there); for (const n of ["away", "out", "never", "suits"]) assert.deepEqual(fresh[n], theirs[n], "all of it comes along to an empty closet: " + n);
});
test("a price is read the way people write it", () => {
  for (const [t, n] of [["1499", 1499], ["Rs. 1499", 1499], ["Rs.1,499", 1499], ["\u20b91,499.50", 1499.5], ["1499/-", 1499], ["1,00,000", 1e5], ["1.200,50", 1200.5], ["1,200.50", 1200.5], ["1.200", 1200], ["12,5", 12.5], ["12.50", 12.5], ["$ 45", 45], ["45 EUR", 45], ["1 200", 1200], ["0", 0], ["", undefined], ["a gift", undefined], ["99999999", 1e6], [".50", .5]]) assert.equal(priceOf(t), n, t);
});
