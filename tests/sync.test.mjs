// Run from the repo folder with: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { blank, cleanOwn, fill, sameOutfit, stored } from "../data.js";
import { ABOUT, blankMore, cleanMore, MAPS, SINGLES, takeOut } from "../more.js";
import { seeded } from "../pick.js";
import { startVibes, TRAITS } from "../style.js";
import { flat, join, lacking, settled, suspicious, unflat, without } from "../sync.js";

const LOOK = ["u-shirt", "DN-01", [["u-coat", true]], "u-shoe"], TEXT = JSON.stringify(LOOK), DAY = "2026-12-22", copy = x => JSON.parse(JSON.stringify(x));
const own = (id, k, more = {}) => cleanOwn([{ id, k, c: "X-01", n: id, w: 300, h: 280, ...more }], ["top", "bot", "lay", "sho", "ext", "one"])[0];
/* A closet with something of everything. */
function full() {
  const S = blank(), M = cleanMore({
    items: [own("u-hat1", "ext"), own("u-gown", "one")], with: { [DAY]: ["u-hat1"], [TEXT]: ["u-hat1"] }, info: { "u-hat1": { brand: "Kangol", price: 45.5, got: "2026-03-01", note: "From the market", fav: true } }, away: { "u-gown": true }, out: { "u-coat": true },
    never: { "DN-01|u-shirt": true }, suits: { "u-coat|u-shirt": true }, picks: { rest: 14, less: true, vary: 2 }, felt: { [DAY]: 1, "2026-12-23": -1 }, plan: { "2027-01-02": LOOK }, shots: { [DAY]: { w: 960, h: 1280 } }, cuts: { "u-coat": { length: "long", neck: "crew", said: ["length"] } },
    you: { goals: ["taller"], show: ["shoulders"], soften: ["stomach"], fit: "loose", comfort: ["no tight collar"], like: ["navy"], avoid: ["yellow"] }, taste: { on: false, from: "2026-12-01" }, ctx: { [DAY]: { m: TRAITS.map((_, i) => i / 20), own: true, at: "work" } },
    pins: { loose: 1, dark: 0, black: -1 }, since: { "u-hat1": "2026-12-20", "u-gown": "2026-12-19" }, told: { "swap/shoes": { n: 2, day: "2026-12-20" } }, note: { id: "one-way", day: "2026-12-28", notice: "The navy jacket always goes with the same jeans.", idea: "Try it with the tan trousers.", outfit: LOOK }, coach: false, think: { "u-shop": { ...own("u-shop", "top"), day: DAY } }, trip: { days: [{ v: "work", o: LOOK }], room: 0, got: ["u-shirt"], not: [], away: null }
  });
  fill(S, { log: { [DAY]: ["u-shirt", "DN-01"], "2026-12-23": ["SH-01", "DN-01"], "2026-12-24": ["u-gown", "u-gown"] }, dirty: ["SH-01"], hidden: ["KN-01", "SH-04"], own: [own("u-shirt", "top"), own("u-jean", "bot")], sound: false }, {
    own: [own("u-coat", "lay"), own("u-shoe", "sho", { front: { w: 200, h: 300 } })], facts: { "u-shirt": { kind: "shirt", fit: 2, dress: 3, line: [1, 2, 3, 4, 5, 6, 7, 8] }, "u-coat": { kind: "coat", open: true }, "SH-01": { fit: 3 } }, vibe: "work", layers: false, front: true, days: { [DAY]: LOOK }, saved: [LOOK, ["SH-01", "DN-01"]], sets: true,
    vibes: [{ id: "gym", n: "The gym", like: [] }, { id: "work", n: "Office", like: [{ o: LOOK, d: { dress: .7, kinds: ["shirt"] } }, { o: ["SH-01", "DN-01"], d: {} }] }], ask: { k: "sho", ids: ["BT-01", "u-shoe"], o: LOOK, why: "Work" }
  }); return { S, M };
}
const NAMES = { "u-shirt": "a1", "u-jean": "a2", "u-coat": "a3", "u-coat~o": "a4", "u-shoe": "a5", "u-shoe~f": "a6", "u-hat1": "a7", "u-gown": "a8", [DAY + "~d"]: "a9" };
/* What another device would hold after taking this in. */
const onto = (doc, S = blank(), M = blankMore()) => { unflat(doc, S, M); return { S, M }; };
/* What syncs, without what belongs to one device, and in one order: the order is each device's own. */
const by = f => (a, b) => f(a) < f(b) ? -1 : 1, shared = ({ S, M }) => { const { sound, vibe, ask, dirty, ...s } = copy(S), m = copy(M); for (const l of [s.own, m.items, s.vibes || []]) l.sort(by(x => x.id)); for (const v of s.vibes || []) v.like.sort(by(x => JSON.stringify(x.o))); s.saved.sort(by(JSON.stringify)); s.hidden.sort(); return { ...s, M: m }; };
const doc = (change, hashes = NAMES) => { const c = full(); change && change(c.S, c.M); return flat(c.S, c.M, hashes); };

/* ───────────── there and back ───────────── */
test("flat then unflat gives the same closet", () => {
  const all = full(), cases = { everything: all, empty: { S: blank(), M: blankMore() }, "occasions never touched": (() => { const c = full(); c.S.vibes = null; c.S.sets = false; return c; })(), "no occasion left": (() => { const c = full(); c.S.vibes = []; return c; })() };
  assert.ok(all.S.own.some(x => x.front) && all.S.log[DAY][2][0][1] && all.S.facts["SH-01"] && all.M.items.length === 2); for (const n of [...MAPS, ...SINGLES]) assert.notDeepEqual(all.M[n], blankMore()[n], n + " has an example here");
  for (const [name, c] of Object.entries(cases)) {
    const was = copy(c), d = JSON.parse(JSON.stringify(flat(c.S, c.M, NAMES))); assert.deepEqual(copy(c), was, name + ": reading changes nothing");
    assert.deepEqual(shared(onto(d)), shared(c), name); const here = onto(d, copy(c.S), copy(c.M)); assert.deepEqual(here, { S: c.S, M: c.M }, name + ": taking in what is already here changes nothing"); assert.deepEqual(flat(here.S, here.M, NAMES), d);
  }
});
test("nothing is written down for an empty closet, and what is as it always was is left out", () => { assert.deepEqual(flat(blank(), blankMore(), {}), {}); const M = blankMore(); M.picks.vary = 2; assert.deepEqual(flat(blank(), M, {}), { "set/picks": { rest: 7, less: false, vary: 2 } }); });
test("every piece, extra and one-piece carries its photos, and a day carries its photo", () => {
  const d = doc(); assert.deepEqual(d["piece/u-coat"].ph, { "u-coat": "a3", "u-coat~o": "a4" }); assert.deepEqual(d["piece/u-shoe"].ph, { "u-shoe": "a5", "u-shoe~f": "a6" }); assert.deepEqual(d["piece/u-hat1"].ph, { "u-hat1": "a7" }); assert.deepEqual(d["piece/SH-01"], { facts: { fit: 3 } }); assert.equal(d["more/shots/" + DAY].ph, "a9"); assert.equal(d["piece/u-coat"].own.id, undefined);
});
test("sound, what is on now, the occasion Shuffle aims for and an open question stay on their device", () => {
  const d = doc(), other = blank(); other.sound = true; other.vibe = "party"; other.ask = { k: "top", ids: ["a", "b"], o: ["a", "c"], why: "" }; const was = copy(other); unflat(d, other, blankMore()); assert.deepEqual([other.sound, other.vibe, other.ask, other.dirty], [was.sound, was.vibe, was.ask, was.dirty]); assert.doesNotMatch(JSON.stringify(Object.keys(d)), /sound|ask|dirty|set\/vibe/);
});
test("the order here stays, and new pieces come at the end, the oldest first", () => {
  const c = full(), o = c.S.own; c.S.own = [o[1], o[0], o[3], o[2]]; c.S.saved.reverse(); const order = c.S.own.map(x => x.id), saved = copy(c.S.saved), d = flat(c.S, c.M, NAMES); for (const [id, day] of [["u-aaaa", "2026-12-28"], ["u-zzzz", "2026-12-27"]]) { d["piece/" + id] = { own: { ...own(id, "top"), id: undefined }, facts: {}, ph: { [id]: "x" } }; d["more/since/" + id] = day; } d['saved/["SH-02","DN-01"]'] = true; delete d["piece/u-jean"];
  unflat(d, c.S, c.M); const kept = order.filter(id => id !== "u-jean"); assert.deepEqual(c.S.own.map(x => x.id).filter(id => kept.includes(id)), kept); assert.deepEqual(c.S.own.map(x => x.id).filter(id => id === "u-aaaa" || id === "u-zzzz"), ["u-zzzz", "u-aaaa"]); assert.deepEqual(c.S.saved, [["SH-02", "DN-01"], ...saved]);
});
test("nonsense from the other side goes through the same checks as everything else", () => {
  const c = full(), was = shared(c), d = flat(c.S, c.M, NAMES); Object.assign(d, { "piece/<b>": { own: { k: "top" } }, "piece/u-bad1": { own: 7 }, "piece/u-bad2": null, "log/tomorrow": ["a", "b"], "saved/nonsense": true, "like/work/nonsense": {}, "like/none/[\"a\",\"b\"]": {}, "vibe/A B": { n: "x" }, "more/felt/2026-12-25": 7, "set/picks": 4, "what": 1, "/": 2, "__proto__/x": 3 }); unflat(d, c.S, c.M); const now = shared(c); assert.deepEqual({ ...now, M: { ...now.M, picks: 0 } }, { ...was, M: { ...was.M, picks: 0 } }); assert.deepEqual(now.M.picks, blankMore().picks);
});

/* ───────────── the rule, one case at a time ───────────── */
test("what only one side changed comes from that side, whichever syncs last", () => {
  const b = doc(), name = doc(S => { S.own[0].n = "Linen shirt"; }), day = doc(S => { S.log["2026-12-25"] = ["SH-01", "DN-01"]; }); for (const [m, t] of [[name, day], [day, name]]) { const j = join(b, m, t); assert.equal(j["piece/u-shirt"].own.n, "Linen shirt"); assert.deepEqual(j["log/2026-12-25"], ["SH-01", "DN-01"]); } assert.deepEqual(join(b, b, name), name); assert.deepEqual(join(b, name, b), name); assert.deepEqual(join(b, name, name), name);
});
test("a name changed on the Mac and a new cut-out on the phone both survive", () => {
  const b = doc(), mac = doc((S, M) => { S.own[0].n = "Linen shirt"; S.facts["u-shirt"].fit = 1; }), phone = doc(S => { Object.assign(S.own[0], { w: 555, h: 666, tone: "#123456" }); S.facts["u-shirt"].line = [8, 7, 6, 5, 4, 3, 2, 1]; }, { ...NAMES, "u-shirt": "new" });
  for (const [m, t] of [[mac, phone], [phone, mac]]) { const x = join(b, m, t)["piece/u-shirt"]; assert.deepEqual([x.own.n, x.own.w, x.own.h, x.own.tone, x.ph["u-shirt"], x.facts.fit, x.facts.line[0], x.facts.dress], ["Linen shirt", 555, 666, "#123456", "new", 1, 8, 3]); }
});
test("a photo and its measurements never come from two sides", () => {
  const b = doc(), one = doc(S => Object.assign(S.own[0], { w: 500, h: 600 }), { ...NAMES, "u-shirt": "one" }), two = doc(S => { Object.assign(S.own[0], { w: 700, h: 800 }); S.facts["u-shirt"].line = [9, 9, 9, 9, 9, 9, 9, 9]; }, { ...NAMES, "u-shirt": "two" });
  const x = join(b, one, two)["piece/u-shirt"]; assert.deepEqual([x.own.w, x.own.h, x.ph["u-shirt"], x.facts.line[0]], [500, 600, "one", 1]);
});
test("what kind of thing it is stays in one piece", () => {
  const b = doc(), one = doc(S => { S.own[0].k = "lay"; S.own[0].c = "JK-01"; S.facts["u-shirt"].kind = "overshirt"; }), two = doc(S => { S.facts["u-shirt"].kind = "polo"; }); for (const [m, t, want] of [[one, two, ["lay", "JK-01", "overshirt"]], [two, one, ["top", "X-01", "polo"]]]) { const x = join(b, m, t)["piece/u-shirt"]; assert.deepEqual([x.own.k, x.own.c, x.facts.kind], want); }
});
test("where both changed the same, the one that syncs last wins", () => { const b = doc(), one = doc(S => { S.own[0].n = "One"; S.log[DAY] = ["SH-01", "DN-01"]; }), two = doc(S => { S.own[0].n = "Two"; S.log[DAY] = ["SH-02", "DN-01"]; }), j = join(b, one, two); assert.equal(j["piece/u-shirt"].own.n, "One"); assert.deepEqual(j["log/" + DAY], ["SH-01", "DN-01"]); });
test("the brand from one side and the note from the other are both kept, and so are two settings", () => {
  const b = doc((S, M) => { M.picks = blankMore().picks; }), one = doc((S, M) => { M.picks = { rest: 3, less: false, vary: 1 }; M.info["u-hat1"].brand = "Borsalino"; M.you.goals = ["slimmer"]; M.cuts["u-coat"].neck = "v"; M.cuts["u-coat"].said = ["length", "neck"]; }), two = doc((S, M) => { M.picks = { rest: 7, less: true, vary: 1 }; M.info["u-hat1"].note = "Lost the box"; delete M.info["u-hat1"].fav; M.you.like = ["green"]; M.cuts["u-coat"].sleeve = "long"; });
  for (const [m, t] of [[one, two], [two, one]]) { const j = join(b, m, t); assert.deepEqual(j["set/picks"], { rest: 3, less: true, vary: 1 }); assert.deepEqual(j["more/info/u-hat1"], { brand: "Borsalino", price: 45.5, got: "2026-03-01", note: "Lost the box" }); assert.deepEqual([j["set/you"].goals, j["set/you"].like], [["slimmer"], ["green"]]); assert.deepEqual(cleanMore({ cuts: { x: j["more/cuts/u-coat"] } }).cuts.x, { length: "long", neck: "v", sleeve: "long", said: ["length", "neck"] }); }
});
test("a setting that was never touched does not beat one that was, also the first time", () => { const phone = blankMore(), mac = blankMore(); phone.picks.vary = 2; mac.picks.rest = 30; mac.coach = false; const j = join({}, flat(blank(), phone, {}), flat(blank(), mac, {})); assert.deepEqual(j["set/picks"], { rest: 30, less: false, vary: 2 }); assert.equal(j["set/coach"], false); });
test("a setting put back as it was stays put back", () => { const b = doc(), back = doc((S, M) => { M.coach = true; M.picks = blankMore().picks; S.layers = true; }), j = join(b, b, back); for (const k of ["set/coach", "set/picks", "set/layers"]) assert.ok(!(k in j), k); assert.deepEqual(join(b, back, b), back); });

/* ───────────── deleting ───────────── */
const drop = id => (S, M) => { S.own = S.own.filter(x => x.id !== id); M.items = M.items.filter(x => x.id !== id); delete S.facts[id]; takeOut(M, id); }, about = (d, id) => Object.keys(d).filter(k => k === "piece/" + id || k.startsWith("more/") && k.split("/").slice(2).join("/").split("|").includes(id)).sort();
test("a piece removed on one side goes on the other, with all that was known of it, and the days it was worn stay", () => { const b = doc(), gone = doc(drop("u-coat")), busy = doc(S => { S.own[0].n = "Other"; S.log["2026-12-26"] = ["SH-01", "DN-01"]; }); assert.ok(about(b, "u-coat").length > 3); for (const j of [join(b, gone, busy), join(b, busy, gone)]) { assert.deepEqual(about(j, "u-coat"), []); assert.deepEqual(j["log/" + DAY], LOOK); assert.ok(j["log/2026-12-26"]); } });
test("a piece removed on one side and changed on the other stays, with all that was known of it", () => {
  const b = doc(), gone = doc(drop("u-hat1")), changes = { "its name": (S, M) => { M.items[0].n = "Bucket hat"; }, "its price": (S, M) => { M.info["u-hat1"].price = 12; }, "put away": (S, M) => { M.away["u-hat1"] = true; }, "a suit": (S, M) => { M.suits["u-coat|u-hat1"] = true; } };
  for (const [what, f] of Object.entries(changes)) { const c = doc(f); for (const j of [join(b, gone, c), join(b, c, gone)]) for (const k of about(c, "u-hat1")) assert.deepEqual(j[k], c[k], what + ": " + k); }
});
test("a suit does not outlive the half that was removed", () => { const b = doc(), both = doc((S, M) => { drop("u-coat")(S, M); drop("u-shirt")(S, M); }), c = doc(S => { S.own[0].n = "Kept"; }); for (const j of [join(b, both, c), join(b, c, both)]) { assert.ok(j["piece/u-shirt"]); assert.ok(!j["piece/u-coat"]); assert.ok(!j["more/suits/u-coat|u-shirt"]); assert.ok(j["more/never/DN-01|u-shirt"]); } });
test("an occasion removed on one side and given an outfit on the other stays whole", () => {
  const b = doc(), gone = doc(S => { S.vibes = S.vibes.filter(v => v.id !== "work"); }), more = doc(S => { S.vibes[1].like.push({ o: ["SH-02", "DN-01"], d: {} }); }), work = d => Object.keys(d).filter(k => k === "vibe/work" || k.startsWith("like/work/")).length; assert.equal(work(more), 4); for (const j of [join(b, gone, more), join(b, more, gone)]) assert.equal(work(j), 4); assert.equal(work(join(b, gone, b)), 0); assert.equal(work(join(b, b, gone)), 0);
});
test("a day cleared on one side and spoken of on the other stays whole", () => { const clear = (S, M) => { delete S.log[DAY]; for (const n of ["with", "ctx", "felt", "shots"]) delete M[n][DAY]; }, b = doc(), gone = doc(clear), said = doc((S, M) => { M.felt[DAY] = -1; }); for (const j of [join(b, gone, said), join(b, said, gone)]) { assert.deepEqual(j["log/" + DAY], LOOK); assert.equal(j["more/felt/" + DAY], -1); assert.deepEqual(j["more/with/" + DAY], ["u-hat1"]); assert.ok(j["more/shots/" + DAY]); } assert.deepEqual(join(b, b, gone), gone); });

/* ───────────── outfits, days and occasions ───────────── */
test("an outfit added to the same occasion on both devices: both stay", () => { const b = doc(), add = o => doc(S => { S.vibes[1].like.push({ o, d: { dress: .5 } }); }), j = join(b, add(["SH-02", "DN-01"]), add(["SH-03", "DN-02"])), c = onto(j); assert.deepEqual(c.S.vibes.find(v => v.id === "work").like.length, 4); });
test("the starting occasions: changing one on each side, for the first time, keeps both and brings nothing back", () => {
  const make = f => { const S = blank(); S.vibes = startVibes(); S.sets = true; f(S); return flat(S, blankMore(), {}); }, fewer = make(S => { S.vibes = S.vibes.filter(v => v.id !== "party"); }), like = make(S => { S.vibes[1].like.push({ o: ["SH-02", "DN-01"], d: {} }); }), none = {};
  for (const [m, t] of [[fewer, like], [like, fewer]]) { const j = join(none, m, t); assert.ok(!j["vibe/party"]); assert.ok(j['like/work/["SH-02","DN-01"]']); assert.equal(onto(j).S.vibes.length, startVibes().length - 1); } assert.deepEqual(join(none, none, fewer), fewer); assert.deepEqual(join(none, fewer, none), fewer); assert.equal(onto(join(none, fewer, none), blank()).S.vibes.some(v => v.id === "party"), false);
});
test("extras and how it felt go with the outfit of that day", () => {
  const b = doc((S, M) => { delete S.log[DAY]; for (const n of ["with", "ctx", "felt", "shots"]) delete M[n][DAY]; }), one = doc((S, M) => { S.log[DAY] = ["SH-01", "DN-01"]; for (const n of ["with", "ctx", "felt", "shots"]) delete M[n][DAY]; }), two = doc();
  const mine = join(b, one, two), theirs = join(b, two, one); assert.deepEqual(mine["log/" + DAY], ["SH-01", "DN-01"]); for (const n of ["with", "ctx", "felt"]) { assert.ok(!mine["more/" + n + "/" + DAY], n); assert.ok(theirs["more/" + n + "/" + DAY], n); } assert.ok(mine["more/shots/" + DAY], "a photo is never dropped"); assert.deepEqual(theirs["log/" + DAY], LOOK);
  const p = "2027-01-02", plan = v => doc((S, M) => { M.plan[p] = v[0]; if (v[1]) M.with[p] = v[1]; }), j = join(plan([LOOK]), plan([["SH-01", "DN-01"]]), plan([["SH-02", "DN-01"], ["u-hat1"]])); assert.deepEqual(j["more/plan/" + p], ["SH-01", "DN-01"]); assert.ok(!j["more/with/" + p]);
});

/* ───────────── photos ───────────── */
test("a larger copy missing on one side never holds a piece back", () => {
  const d = doc(), have = Object.values(NAMES).filter(h => h !== "a4"); assert.deepEqual(lacking(d, have), []); assert.deepEqual(lacking(d, have, true), ["a4"]); assert.deepEqual(without(d, ["a4"]), d);
  const { "u-coat~o": _, ...let_ } = NAMES, forgot = doc(null, let_); for (const base of [d, {}]) for (const j of [join(base, forgot, d), join(base, d, forgot)]) assert.equal(j["piece/u-coat"].ph["u-coat~o"], "a4", "the larger copy stays written down");
  const newer = doc(null, { ...let_, "u-coat": "b3" }); assert.deepEqual(join(d, newer, d)["piece/u-coat"].ph, { "u-coat": "b3" }, "but not next to a new photo");
});
test("only photos that are missing are asked for, each once", () => { const d = doc(null, { ...NAMES, "u-jean": "a1" }); assert.deepEqual(lacking(d, []).sort(), ["a1", "a3", "a5", "a6", "a7", "a8", "a9"]); assert.deepEqual(lacking(d, new Set(["a1", "a9"])).sort(), ["a3", "a5", "a6", "a7", "a8"]); assert.deepEqual(lacking({}, []), []); });
test("a piece whose photo did not come is left out with all that is known of it, and so is the photo of a day", () => { const d = doc(), w = without(d, ["a3", "a9"]); assert.deepEqual(about(w, "u-coat"), []); assert.ok(!w["more/shots/" + DAY]); assert.deepEqual(w["log/" + DAY], LOOK); assert.equal(Object.keys(w).length, Object.keys(d).length - about(d, "u-coat").length - 1); const f = without(d, ["a6"]); assert.ok(!f["piece/u-shoe"], "shoes need both photos"); });
test("a piece that could not go over keeps the place it had, so it is tried again and never counts as removed", () => {
  const b = doc(), mine = doc(S => { S.own.find(x => x.id === "u-coat").w = 999; S.own[0].n = "New name"; }, { ...NAMES, "u-coat": "new" }), j = join(b, mine, b), sent = without(j, ["new"], b); assert.deepEqual(sent["piece/u-coat"], b["piece/u-coat"]); assert.equal(sent["piece/u-shirt"].own.n, "New name");
  assert.deepEqual(join(sent, mine, sent), j, "the next time it goes over"); const fresh = doc(S => { S.own.push(own("u-new1", "top")); }, { ...NAMES, "u-new1": "n1" }), half = without(join(b, b, fresh), ["n1"], b); assert.deepEqual(half, b); assert.deepEqual(join(half, b, fresh), fresh, "the next time it comes in");
});
test("when a photo stops half way, each side keeps what it can show, and nothing counts as removed", () => {
  const b = doc(), mine = doc(S => { S.own.find(x => x.id === "u-coat").w = 999; }, { ...NAMES, "u-coat": "up" }), theirs = doc(S => { S.own.push(own("u-new1", "top")); S.own[0].w = 888; }, { ...NAMES, "u-new1": "n1", "u-shirt": "down" }), j = join(b, mine, theirs), all = settled(j, mine, theirs, [], []); assert.deepEqual(all, { sent: j, here: j, base: j });
  const half = settled(j, mine, theirs, ["up"], ["n1", "down"]); assert.deepEqual(half.sent["piece/u-coat"], b["piece/u-coat"]); assert.ok(half.sent["piece/u-new1"]); assert.equal(half.here["piece/u-coat"].own.w, 999); assert.ok(!half.here["piece/u-new1"]); assert.equal(half.here["piece/u-shirt"].ph["u-shirt"], "a1"); assert.deepEqual(join(half.base, half.here, half.sent), j, "the next time everything is there");
});
test("a photo that got lost here is no change, and comes back from the other side", () => {
  const b = doc(), { "u-shirt": _, [DAY + "~d"]: __, ...rest } = NAMES, lost = doc(S => { S.own[0].n = "Still mine"; }, rest); for (const base of [b, {}]) { const j = join(base, lost, b); assert.equal(j["piece/u-shirt"].ph["u-shirt"], "a1"); assert.equal(j["piece/u-shirt"].own.n, "Still mine"); assert.equal(j["more/shots/" + DAY].ph, "a9"); assert.equal(join(base, b, lost)["piece/u-shirt"].ph["u-shirt"], "a1"); }
  const newer = doc(S => { S.own[0].w = 777; }, { ...NAMES, "u-shirt": "new" }); assert.equal(join(b, lost, newer)["piece/u-shirt"].ph["u-shirt"], "new");
});

/* ───────────── an empty device ───────────── */
test("an empty phone does not empty the Mac", () => {
  const mac = doc(), none = flat(blank(), blankMore(), {}); assert.deepEqual(join({}, none, mac), mac, "a new phone"); assert.deepEqual(join({}, mac, none), mac, "a new Mac"); assert.ok(suspicious(mac, none)); assert.deepEqual(join(suspicious(mac, none) ? {} : mac, none, mac), mac, "a phone that lost everything");
  const some = n => Object.fromEntries(Array.from({ length: n }, (_, i) => ["piece/u-" + (1000 + i), { own: { k: "top" }, facts: {}, ph: {} }])); for (const [had, has, want] of [[10, 5, false], [10, 4, true], [5, 2, true], [5, 3, false], [4, 0, false], [0, 0, false], [6, 9, false]]) assert.equal(suspicious(some(had), some(has)), want, had + " then " + has);
  assert.equal(suspicious({ ...some(5), "piece/SH-01": { facts: { fit: 1 } } }, some(3)), false, "samples do not count");
});
test("what this version does not know is passed on, never dropped", () => { const b = doc(), t = { ...b, "more/later/x": 1, "set/later": [2], "later/y": { z: 3 } }, j = join(b, doc(S => { S.own[0].n = "N"; }), t); assert.deepEqual([j["more/later/x"], j["set/later"], j["later/y"]], [1, [2], { z: 3 }]); assert.deepEqual([join(t, b, t)["more/later/x"], join(t, b, t)["set/later"]], [1, [2]]); assert.ok(!("set/later" in join(t, b, b))); });
test("the order in which something was written down is no change", () => { const b = doc(), t = Object.fromEntries(Object.entries(b).reverse().map(([k, v]) => [k, v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).reverse()) : v])), c = doc((S, M) => { S.own[0].w = 444; M.ctx[DAY].at = "party"; }, { ...NAMES, "u-shirt": "new" }); assert.deepEqual(join(b, t, c), c); assert.deepEqual(join(b, c, t), c); });
test("no rule uses a clock, and the page's own lists are used", () => { const code = readFileSync(new URL("../sync.js", import.meta.url), "utf8"); assert.doesNotMatch(code, /Date|performance|Math\.random/); assert.match(code, /MAPS/); assert.match(code, /SINGLES/); });

/* ───────────── by chance, many times over ───────────── */
const text = o => JSON.stringify(o, (_, x) => x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(k => [k, x[k]])) : x), eq = (a, b) => text(a) === text(b);
/* One Mac and two devices. check(base, mine, theirs, joined) looks at every sync. */
function world(check) { let M = {}; const D = [{ b: {}, n: {} }, { b: {}, n: {} }]; return { D, get mac() { return M; }, sync(d) { const n = join(d.b, d.n, M); check(d.b, d.n, M, n); M = n; d.b = { ...n }; d.n = { ...n }; } }; }
test("20,000 random runs with two devices: nothing lost, nothing back, both the same at the end", () => {
  const rnd = seeded(5), any = n => Math.floor(rnd() * n), bad = { back: 0, lost: 0, apart: 0 };
  for (let g = 0; g < 20000; g++) {
    const w = world((b, m, t, n) => { for (const k in b) if (!(k in m) && eq(t[k], b[k]) && k in n) bad.back++; for (const k in m) if (!eq(m[k], b[k]) && !eq(n[k], m[k])) bad.lost++; for (const k in t) if (eq(m[k], b[k]) && !eq(n[k], t[k])) bad.lost++; });
    for (let i = 0; i < 14; i++) { const d = w.D[any(2)], k = "more/since/k" + any(5), a = any(4); if (!a) delete d.n[k]; else if (a < 3) d.n[k] = any(1000); else w.sync(d); } for (const i of [0, 1, 0]) w.sync(w.D[i]); if (text(w.D[0].n) !== text(w.D[1].n)) bad.apart++;
  } assert.deepEqual(bad, { back: 0, lost: 0, apart: 0 });
});
test("the same with whole closets and everything one can do in them", () => {
  const rnd = seeded(11), any = n => Math.floor(rnd() * n), one = a => a[any(a.length)], bad = {}, count = k => { bad[k] = (bad[k] || 0) + 1; }; let id = 0, ph = 0;
  const DAYS = [DAY, "2026-12-23", "2026-12-24"], all = c => [...c.S.own, ...c.M.items], look = c => [one([...c.S.own.filter(x => x.k === "top").map(x => x.id), "SH-01"]), one(["DN-01", "DN-02"])], bend = (c, f) => { c.S.vibes = f(c.S.vibes || startVibes()); c.S.sets = true; };
  const DO = [
    c => { const n = "u-n" + String(++id).padStart(4, "0"), k = one(["top", "bot", "lay", "sho", "ext", "one"]); (k === "ext" || k === "one" ? c.M.items : c.S.own).push(own(n, k)); c.S.facts[n] = { fit: 1 + any(3) }; c.M.since[n] = one(DAYS); c.H[n] = "h" + ++ph; if (any(2)) c.H[n + "~o"] = "h" + ++ph; },
    c => { const x = one(all(c)); if (x) drop(x.id)(c.S, c.M); }, c => { const x = one(all(c)); if (x) x.n = "n" + any(1000); }, c => { const x = one(all(c)); if (x) c.S.facts[x.id] = { ...c.S.facts[x.id], dress: 1 + any(3) }; }, c => { const x = one(all(c)); if (x) { x.w = 100 + any(900); c.H[x.id] = "h" + ++ph; delete c.H[x.id + "~o"]; } },
    c => { const x = one(all(c)); if (x) c.M.info[x.id] = { ...c.M.info[x.id], [one(["brand", "note"])]: "b" + any(99) }; }, c => { const [a, b] = [one(all(c)), one(all(c))]; if (a && b && a !== b) c.M[one(["never", "suits"])][[a.id, b.id].sort().join("|")] = true; }, c => { const h = one(["KN-01", "KN-02"]); c.S.hidden = c.S.hidden.includes(h) ? c.S.hidden.filter(x => x !== h) : [...c.S.hidden, h]; },
    c => { const v = look(c), k = JSON.stringify(v); if (c.S.saved.some(x => sameOutfit(x, v))) { c.S.saved = c.S.saved.filter(x => !sameOutfit(x, v)); delete c.M.with[k]; } else { c.S.saved.unshift(v); const e = one(c.M.items.filter(x => x.k === "ext")); if (e) c.M.with[k] = [e.id]; } },
    c => { const d = one(DAYS); c.S.log[d] = look(c); delete c.M.felt[d]; if (any(2)) c.M.with[d] = ["e" + any(9)]; else delete c.M.with[d]; }, c => { const d = one(DAYS); delete c.S.log[d]; for (const n of ["with", "ctx", "felt", "shots"]) delete c.M[n][d]; }, c => { const d = one(DAYS); if (c.S.log[d]) c.M.felt[d] = one([1, -1]); },
    c => bend(c, l => l.filter((_, i) => i !== any(l.length))), c => bend(c, l => { const v = one(l), o = look(c); return l.map(x => x === v ? { ...x, like: [...x.like.filter(y => !sameOutfit(y.o, o)), { o, d: {} }] } : x); }), c => { c.M.picks = { ...c.M.picks, rest: any(30) }; }, c => { c.M.coach = !c.M.coach; }
  ];
  const ids = d => Object.keys(d).filter(k => k.startsWith("piece/") && d[k].own).map(k => k.slice(6)), part = (d, i) => text(Object.fromEntries(about(d, i).map(k => [k, d[k]])));
  for (let g = 0; g < 1500; g++) {
    let mac = {}, made = id; const has = new Set(), killed = new Set(), C = [0, 1].map(() => ({ S: blank(), M: blankMore(), H: {}, P: new Set(), b: {} }));
    const sync = (c, fail) => {
      const m = flat(c.S, c.M, { ...Object.assign({}, ...ids(c.b).map(i => c.b["piece/" + i].ph)), ...c.H }), b = c.b, t = mac, j = join(b, m, t);
      for (const i of ids(b)) if (!m["piece/" + i] && part(t, i) === part(b, i) && about(j, i).length) count("a removed piece came back"); for (const i of ids(m)) if (part(m, i) !== part(b, i) && !j["piece/" + i]) count("a piece got lost"); for (const i of ids(t)) if (part(t, i) !== part(b, i) && !j["piece/" + i]) count("a piece got lost");
      for (const i of ids(j)) { const x = j["piece/" + i], from = [m, t].find(d => d["piece/" + i] && d["piece/" + i].ph[i] === x.ph[i]); if (!from || from["piece/" + i].own.w !== x.own.w) count("a photo without its measurements"); } for (const k of Object.keys(j)) if (/^more\/(info|since|never|suits)\//.test(k)) for (const i of k.split("/")[2].split("|")) if (i.startsWith("u-") && !j["piece/" + i]) count("left over: " + k.split("/")[1]);
      for (const k in m) if (k.startsWith("saved/") && !(k in b) && !(k in j)) count("a saved outfit got lost"); for (const k of Object.keys(j)) if (/^more\/felt\//.test(k) && !j["log/" + k.slice(10)]) count("a feeling without an outfit"); for (const k of Object.keys(j)) if (k.startsWith("like/") && !j["vibe/" + k.split("/")[1]]) count("an outfit without its occasion");
      for (const h of lacking(j, has, true)) if (c.P.has(h) && !(fail && any(3) === 0)) has.add(h); for (const h of lacking(j, c.P)) if (has.has(h) && !(fail && any(3) === 0)) c.P.add(h);
      const { sent, here, base } = settled(j, m, t, lacking(j, has), lacking(j, c.P)); if (lacking(sent, has).length) count("the Mac has a piece without its photo"); if (lacking(here, c.P).length) count("a piece without its photo"); if (!fail && !eq(sent, here)) count("not the same after a whole sync");
      mac = JSON.parse(JSON.stringify(sent)); c.b = base; unflat(here, c.S, c.M); c.H = Object.assign({}, ...ids(here).map(i => here["piece/" + i].ph)); if (text(flat(c.S, c.M, c.H)) !== text(here)) count("not the same after taking it in");
    };
    for (let i = 0; i < 24; i++) { const c = C[any(2)], was = new Set(all(c).map(x => x.id)); if (any(5)) { one(DO)(c); for (const h of Object.values(c.H)) if (!Object.values(c.b).some(v => v && v.ph && Object.values(v.ph).includes(h)) && !has.has(h)) c.P.add(h); for (const i of was) if (!all(c).some(x => x.id === i)) killed.add(i); } else sync(c, any(2)); }
    for (const i of [0, 1, 0, 1]) sync(C[i]); if (text(C[0].b) !== text(C[1].b)) count("apart at the end"); for (let i = made + 1; i <= id; i++) { const n = "u-n" + String(i).padStart(4, "0"); if (!killed.has(n)) for (const c of C) if (!all(c).some(x => x.id === n)) count("a piece nobody removed is gone"); }
  } assert.deepEqual(bad, {}); assert.ok(ABOUT.includes("info"));
});
test("days and saved outfits that are gone all at once are more likely lost than removed", () => {
  const days = n => Object.fromEntries(Array.from({ length: n }, (_, i) => ["log/2026-11-" + String(i + 1).padStart(2, "0"), ["SH-01", "DN-01"]])), looks = n => Object.fromEntries(Array.from({ length: n }, (_, i) => ["saved/" + JSON.stringify(["t" + i, "b"]), true])), few = { "piece/u-aaaa": { own: { k: "top" }, facts: {}, ph: {} } };
  assert.ok(suspicious({ ...few, ...days(28) }, {}), "an empty device with one piece and four weeks of days"); assert.ok(suspicious(looks(8), looks(2))); assert.equal(suspicious({ ...few, ...days(28) }, { ...few, ...days(27) }), false); assert.equal(suspicious(days(3), {}), false, "too little to tell");
  const mac = { ...few, ...days(28) }; assert.deepEqual(join(suspicious(mac, {}) ? {} : mac, {}, mac), mac);
});
