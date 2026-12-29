// Run from the repo folder with: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { KINDS, describe, wear } from "../style.js";
import { ADVICE, aboutBody, entries, entry, faults, followed, freeMoves, heard, holds, knowledge, leader, LEAST, levers, LEVERS, opposed, spreadOf, towards, trade, worth } from "../expert.js";
import { blankMore, cleanMore, readCut, sayCut } from "../more.js";
import { packBackup, readBackup } from "../backup.js";
import { blank } from "../data.js";

/* A closet to test with: piece(id, place, kind, colour). */
const piece = (id, k, kind, tone, f) => wear({ id, k, tone, f: { kind, ...f } });
const T = { grey: piece("t-grey", "top", "tee", "#8b8b8a"), white: piece("t-white", "top", "tee", "#f4f3ef"), black: piece("t-black", "top", "tee", "#1b1a1c", { fit: 1 }), shirt: piece("t-shirt", "top", "shirt", "#dfe6ee"), knit: piece("t-knit", "top", "knit", "#d8c6a6"), hood: piece("t-hood", "top", "hoodie", "#c2362c"), stripe: piece("t-stripe", "top", "tee", "#5a6a9a", { pat: 2 }), silk: piece("t-silk", "top", "blouse", "#ab2430"), tank: piece("t-tank", "top", "tank", "#f4f3ef") };
const B = { jeans: piece("b-jeans", "bot", "jeans", "#4a6288"), black: piece("b-black", "bot", "trousers", "#1d1c1f"), slim: piece("b-slim", "bot", "jeans", "#232c49", { fit: 1 }), sand: piece("b-sand", "bot", "chinos", "#d8c6a6"), wide: piece("b-wide", "bot", "easy", "#e6dfd0"), cargo: piece("b-cargo", "bot", "cargos", "#5a5f45"), shorts: piece("b-shorts", "bot", "shorts", "#f0ece2") };
const L = { none: null, blazer: piece("l-blazer", "lay", "blazer", "#232c49"), coat: piece("l-coat", "lay", "coat", "#1f1e22"), over: piece("l-over", "lay", "overshirt", "#6e4b33"), loud: piece("l-loud", "lay", "jacket", "#e0b53a", { pat: 2 }) };
const S = { grey: piece("s-grey", "sho", "trainers", "#9a9a98"), white: piece("s-white", "sho", "trainers", "#f6f5f1"), black: piece("s-black", "sho", "formal", "#1b1a1c"), brown: piece("s-brown", "sho", "loafers", "#6e4b33"), boots: piece("s-boots", "sho", "boots", "#2a2422"), heels: piece("s-heels", "sho", "heels", "#1b1a1c") };
const ONE = { dress: piece("o-dress", "one", "dress", "#1b1a1c"), jumpsuit: piece("o-jump", "one", "jumpsuit", "#232c49"), overalls: piece("o-over", "one", "overalls", "#4a6288") };
const X = (kind, tone) => piece("x-" + kind, "ext", kind, tone);
const CUTS = { "b-black": { rise: "high" }, "b-jeans": { rise: "mid" }, "b-slim": { rise: "low" }, "t-grey": { length: "hip", surface: "matt" }, "t-white": { length: "hip" }, "t-black": { length: "short", surface: "matt" }, "t-hood": { length: "long" }, "t-silk": { surface: "shiny", length: "short" }, "o-dress": { neck: "v" } };
const wearing = (top, bot, lay = null, sho = S.grey, ext = [], open = true) => ({ top, bot, lay, open: !!lay && open, sho, ext });
const seen = (o, cuts = CUTS) => levers(o, describe(o), cuts), whole = d => wearing(d, d);
const PLAIN = wearing(T.grey, B.jeans), all = []; for (const t of Object.values(T)) for (const b of Object.values(B)) for (const l of Object.values(L)) for (const s of Object.values(S)) for (const open of l ? [true, false] : [false]) all.push(wearing(t, b, l, s, [], open)); for (const d of Object.values(ONE)) for (const l of Object.values(L)) for (const s of Object.values(S)) all.push(wearing(d, d, l, s));
const MEASURED = all.map(o => seen(o)), USUAL = spreadOf(MEASURED), better = (goal, a, b, cuts = CUTS) => towards([].concat(goal), seen(a, cuts), seen(b, cuts), USUAL);

test("the guide has no mistakes in it, and mistakes would be found", () => {
  assert.deepEqual(faults(), []); assert.equal(entries("goal").length, 61); assert.equal(LEVERS.length, 27);
  for (const k of new Set(Object.values(KINDS).flatMap(Object.keys))) if (k !== "other") assert.ok(entry("piece", k), k); for (const o of entries("occasion")) assert.ok(entry("steer", o.id), o.id);
  const bad = (kind, x) => faults([...entries(kind), x].map(e => ({ ...e, kind }))).join(" | "); assert.match(bad("goal", { ...entry("goal", "taller") }), /twice goal:taller/); assert.match(bad("goal", { ...entry("goal", "taller"), id: "x", levers: "legz+1" }), /legz/); assert.match(bad("goal", { ...entry("goal", "taller"), id: "x", how: "fly" }), /fly/);
  assert.match(bad("problem", { ...entry("problem", "off"), id: "x", goals: "nope" }), /nope/); assert.match(bad("piece", { ...entry("piece", "tee"), id: "cape" }), /cape/); assert.match(bad("occasion", { ...entry("occasion", "work"), id: "moon" }), /moon/); assert.match(bad("part", { ...entry("part", "legs"), id: "x", show: "wings" }), /wings/);
});
test("nothing in the guide talks down to anyone or shouts", () => { for (const kind of ["goal", "body", "how", "piece", "lever", "occasion", "style"]) for (const e of entries(kind)) for (const [k, v] of Object.entries(e)) if (k !== "they say" && k !== "pulls") assert.doesNotMatch(v, /flatter|\bflaws?\b|problem area|!/i, kind + " " + e.id + " " + k); });

test("27 measures, each from 0 to 1, and what is not known is left out", () => {
  for (const l of MEASURED) for (const [k, v] of Object.entries(l)) { assert.ok(LEVERS.includes(k), k); assert.ok(v >= 0 && v <= 1, k + " " + v); }
  assert.deepEqual(LEVERS.filter(k => !MEASURED.some(l => k in l)), [], "each one is measured somewhere");
  const l = seen(PLAIN, {}); for (const k of ["legs", "matt", "shine"]) assert.ok(!(k in l), k); assert.ok(!("legline" in seen(wearing(T.grey, B.jeans, null, null)))); assert.ok(!("flatshoe" in seen(wearing(T.grey, B.jeans, null, null)))); assert.ok(!("vertical" in seen(whole(ONE.dress), {})), "a dress has no usual neckline"); assert.ok("vertical" in seen(whole(ONE.dress)));
  assert.ok(!("legline" in seen(wearing(T.grey, B.shorts))), "bare legs have no shade to compare"); assert.ok(!("structure" in seen(whole(ONE.dress)))); const odd = wear({ id: "q", k: "top", tone: "#888888", f: { kind: "other" } }); assert.ok(!("vertical" in seen(wearing(odd, B.jeans))));
  assert.equal(towards(["nothing"], seen(PLAIN), seen(whole(ONE.dress)), USUAL), 0);
});
/* A plain outfit is in balance already, so that goal starts from a loose top over loose trousers. */
test("every goal has an outfit in the test closet that serves it better than a plain one", () => {
  const plain = seen(PLAIN), wide = seen(wearing(T.hood, B.wide)), none = []; for (const g of entries("goal")) { const from = g.id === "balance" ? wide : plain, best = Math.max(...MEASURED.map(l => towards([g.id], from, l, USUAL))); if (best < LEAST) none.push(g.id); } assert.deepEqual(none.sort(), [...ADVICE].sort());
});
test("the goals pull where a stylist would", () => {
  const cases = [["taller", wearing(T.white, B.black, null, S.white), wearing(T.black, B.black, null, S.black)], ["lesstall", wearing(T.black, B.black, null, S.black), wearing(T.white, B.cargo, L.over, S.brown)], ["slimmer", wearing(T.stripe, B.wide), wearing(T.black, B.black, L.coat, S.black)], ["bigger", wearing(T.black, B.slim), wearing(T.knit, B.sand, L.over, S.boots)], ["sharper", PLAIN, wearing(T.shirt, B.black, L.blazer, S.black)], ["relaxed", wearing(T.shirt, B.black, L.blazer, S.black), wearing(T.hood, B.wide, null, S.white)],
    ["mono", wearing(T.white, B.black, null, S.brown), wearing(T.black, B.black, null, S.black)], ["morecolour", PLAIN, wearing(T.hood, B.jeans)], ["simplify", wearing(T.stripe, B.sand, L.loud, S.white), PLAIN], ["cool", wearing(T.hood, B.jeans, L.coat, S.boots), wearing(T.tank, B.shorts, null, S.white)], ["warmthin", PLAIN, wearing(T.knit, B.jeans, L.coat, S.boots)], ["walk", wearing(T.shirt, B.black, null, S.heels), wearing(T.shirt, B.black, null, S.white)], ["waist", wearing(T.hood, B.slim), wearing(T.black, B.black)],
    ["interview", PLAIN, wearing(T.shirt, B.black, L.blazer, S.black)], ["gym", wearing(T.shirt, B.black, L.blazer, S.black), wearing(T.grey, B.wide)], ["funeral", wearing(T.hood, B.sand, L.loud, S.white), wearing(T.black, B.black, L.coat, S.black)]];
  for (const [g, a, b] of cases) { assert.ok(better(g, a, b) > LEAST, g + " " + better(g, a, b).toFixed(2)); assert.ok(better(g, b, a) < 0, g + " the other way"); }
});

test("a change that does not go far enough counts for nothing", () => {
  const l = seen(PLAIN); assert.equal(worth(["taller"], l, l, USUAL), 0); let small = 0; for (const b of MEASURED) { const t = towards(["taller"], l, b, USUAL), w = worth(["taller"], l, b, USUAL); assert.equal(w, t >= .08 ? t : 0); if (t > 0 && t < .08) small++; } assert.ok(small, "some are too small"); assert.equal(LEAST, .08);
});
test("a statement piece stays, and stays the strongest", () => {
  const o = wearing(T.white, B.black, L.loud, S.white); assert.equal(leader(o).id, "l-loud"); assert.ok(holds("l-loud", o)); assert.ok(!holds("l-loud", wearing(T.white, B.black, null, S.white)), "it is gone"); assert.ok(!holds("t-grey", wearing(T.grey, B.black, L.loud, S.white)), "something else is louder"); assert.ok(holds(null, PLAIN));
  assert.equal(leader({ ...PLAIN, ext: [X("bag", "#e0201f")] }).id, "x-bag", "a loud bag can lead"); assert.equal(leader(whole(ONE.dress)).id, "o-dress");
});
test("two goals that pull apart are never followed at once: the one said first wins", () => {
  assert.ok(opposed("taller", "lesstall")); assert.ok(opposed("standout", "blendin")); assert.ok(!opposed("taller", "slimmer")); assert.deepEqual(followed(["taller", "lesstall"]), ["taller"]); assert.deepEqual(followed(["lesstall", "taller", "sharper"]), ["lesstall", "sharper"]); assert.deepEqual(followed(["relaxed", "relaxed", "nothing"]), ["relaxed"]);
  for (const a of entries("goal")) for (const b of entries("goal")) if (a !== b && opposed(a.id, b.id)) assert.deepEqual(followed([a.id, b.id]), [a.id]);
});
test("what is said is heard, and a long flight is no remark about a body", () => {
  assert.equal(heard("I want to look taller", "goal")[0].id, "taller"); assert.equal(heard("shaadi next week", "occasion")[0].id, "indian-wedding"); assert.deepEqual(heard("the smalltalk", "body"), []);
  for (const s of ["I have a long flight tomorrow", "my long day", "I need a slim fit for my trip", "a tall building", "short notice", "I want short sleeves", "my big day is here", "I love my heavy coat", "I'm short on time", "I'm going to the gym", "my bag is brown", "I want something big and bright", "my straight jeans", "I like long coats", "I'm wearing thin socks", "my skinny jeans"]) assert.deepEqual(aboutBody(s).map(x => x.id), [], s);
  assert.equal(aboutBody("I have short legs")[0].id, "short-legs"); assert.ok(aboutBody("I'm short").some(x => x.id === "short")); assert.ok(aboutBody("my belly shows in this").some(x => x.id === "round-middle")); for (const [s, id] of [["these make me look so tall", "tall"], ["I am very thin", "slim"], ["i'm a bit heavy", "broad"], ["can you hide my arms", ""], ["my big hips", "wide-hip"], ["main thodi short hoon", "short"], ["I'm pregnant", "pregnant"], ["I use a wheelchair", "seated"]]) assert.ok(id ? aboutBody(s).some(x => x.id === id) : aboutBody(s).length === 0 || aboutBody(s)[0].id === "arms", s); assert.deepEqual(aboutBody("this looks short"), [], "nobody spoke of themselves");
});

test("in words: what a change helps and what it costs", () => {
  const t = trade(["taller"], seen(wearing(T.white, B.black, null, S.white)), seen(wearing(T.black, B.black, null, S.black)), USUAL); assert.ok(t.helps.length && t.helps.length <= 3); assert.ok(t.helps.includes(entry("lever", "column").more), t.helps.join()); assert.ok(t.costs.length <= 2); assert.deepEqual(trade([], seen(PLAIN), seen(whole(ONE.dress)), USUAL), { helps: [], costs: [] });
});
test("free moves need nothing but what is on", () => {
  const m = freeMoves(["taller"], ["shirt", "jeans"]); assert.ok(m.length); assert.equal(m[0].id, "tuck"); for (const x of m) { assert.ok(x.title && x.do); const k = entry("how", x.id).kinds.split(","); assert.ok(k.includes("any") || k.includes("shirt") || k.includes("jeans"), x.id); } assert.ok(!freeMoves(["taller"], ["tee"]).some(x => x.id === "button-one")); assert.deepEqual(freeMoves([], ["shirt"]), []);
});
test("the few entries that matter, and never more than fit", () => {
  const k = knowledge({ goals: ["taller", "standout"], body: ["short"], problem: "off", style: "minimal", occasion: "work", tags: ["any", "pattern"], kinds: ["shirt", "jeans"], show: ["waist"], soften: ["chest"] }); assert.ok(k.join("\n").length <= 1500); assert.match(k[0], /^Both at once: /); assert.ok(k.some(l => l.startsWith("Look taller: ")));
  for (const n of [0, 80, 300, 900]) assert.ok(knowledge({ goals: ["taller", "slimmer"], occasion: "work" }, n).join("\n").length <= n); assert.deepEqual(knowledge({}), []); assert.ok(!knowledge({ goals: ["longtorso", "sharper"], body: ["long-neck"], occasion: "home" }).some(l => /None\.?$/.test(l)));
  const soft = knowledge({ soften: ["chest"] }).join(" "); assert.match(soft, /^Chest or bust, to soften: /); assert.doesNotMatch(soft, /Fuller/, "a part is only named, nobody is described");
});

/* Extras and one-pieces: one case each where it serves a goal and one where it works against it. */
const on = (kind, tone, o = PLAIN) => [o, { ...o, ext: [X(kind, tone)] }], navy = wearing(T.black, B.slim, null, S.brown), dress = wearing(ONE.dress, ONE.dress, null, S.black);
const EXTRAS = {
  hat: [["photo", ...on("hat", "#1b1a1c")], ["sharper", ...on("hat", "#1b1a1c", wearing(T.shirt, B.black, null, S.black))]], scarf: [["warmthin", ...on("scarf", "#8b8b8a")], ["neck", ...on("scarf", "#8b8b8a")]], tie: [["sharper", ...on("tie", "#232c49", wearing(T.shirt, B.black, null, S.black))], ["relaxed", ...on("tie", "#232c49", wearing(T.shirt, B.black, null, S.black))]],
  belt: [["waist", ...on("belt", "#1d1c1f", wearing(T.black, B.black, null, S.black))], ["mono", ...on("belt", "#e6dfd0", wearing(T.black, B.black, null, S.black))]], bag: [["simplify", ...on("bag", "#6e4b33", navy)], ["simplify", ...on("bag", "#e0201f", navy)]], watch: [["dressup", ...on("watch", "#8b8b8a")], ["dressdown", ...on("watch", "#8b8b8a")]],
  glasses: [["video", ...on("glasses", "#1b1a1c")], ["soft", ...on("glasses", "#1b1a1c", wearing(T.white, B.wide, null, S.white))]], jewel: [["party", ...on("jewel", "#e0b53a")], ["blendin", ...on("jewel", "#e0b53a")]], socks: [["taller", ...on("socks", "#1d1c1f", wearing(T.black, B.black, null, S.brown))], ["taller", ...on("socks", "#e0b53a", wearing(T.black, B.black, null, S.black))]], tights: [["warmthin", ...on("tights", "#1b1a1c", dress)], ["cool", ...on("tights", "#1b1a1c", dress)]]
};
test("each kind of extra helps one goal and works against another", () => {
  assert.deepEqual(Object.keys(EXTRAS).sort(), Object.keys(KINDS.ext).sort()); for (const [k, [up, down]] of Object.entries(EXTRAS)) { assert.ok(better(...up) > 0, k + " helps " + up[0] + " " + better(...up)); assert.ok(better(...down) < 0, k + " hurts " + down[0] + " " + better(...down)); }
  const quiet = seen({ ...navy, ext: [X("belt", "#232c49")] }).column, plain = seen(navy).column; assert.ok(Math.abs(quiet - plain) < .02, "a belt in the shade of the trousers breaks nothing"); assert.ok(seen({ ...navy, ext: [X("bag", "#6e4b33"), X("belt", "#6e4b33")] }).spread < seen(navy).spread, "belt, bag and shoes in one colour tie together");
});
test("each one-piece helps one goal and works against another", () => {
  const cases = { dress: [["taller", wearing(T.white, B.black, null, S.black), dress], ["lesstall", wearing(T.white, B.black, null, S.black), dress]], jumpsuit: [["mono", wearing(T.white, B.slim, null, S.black), wearing(ONE.jumpsuit, ONE.jumpsuit, null, S.black)], ["lesstall", wearing(T.white, B.slim, null, S.black), wearing(ONE.jumpsuit, ONE.jumpsuit, null, S.black)]], overalls: [["relaxed", wearing(T.shirt, B.black, null, S.white), wearing(ONE.overalls, ONE.overalls, null, S.white)], ["sharper", wearing(T.shirt, B.black, null, S.white), wearing(ONE.overalls, ONE.overalls, null, S.white)]] };
  assert.deepEqual(Object.keys(cases).sort(), Object.keys(KINDS.one).filter(k => k !== "other").sort()); for (const [k, [up, down]] of Object.entries(cases)) { assert.ok(better(...up) > 0, k + " helps " + up[0]); assert.ok(better(...down) < 0, k + " hurts " + down[0]); } assert.equal(seen(dress).column, 1);
});

test("the photo reader fills in the cut of a piece, and never overrules Rev", () => {
  const M = blankMore(); sayCut(M, "u-aaaa", "rise", "high"); assert.deepEqual(M.cuts["u-aaaa"], { rise: "high", said: ["rise"] }); readCut(M, "u-aaaa", { rise: "low", leg: "wide", surface: "matt", neck: "banana", colour: "red" }); assert.deepEqual(M.cuts["u-aaaa"], { rise: "high", leg: "wide", surface: "matt", said: ["rise"] });
  readCut(M, "u-aaaa", { leg: "slim" }); assert.equal(M.cuts["u-aaaa"].leg, "slim", "a new photo may say something else"); sayCut(M, "u-aaaa", "rise", ""); assert.ok(!("rise" in M.cuts["u-aaaa"]) && !("said" in M.cuts["u-aaaa"])); readCut(M, "u-bbbb", {}); assert.ok(!("u-bbbb" in M.cuts)); sayCut(M, "u-cccc", "rise", "sideways"); assert.ok(!("u-cccc" in M.cuts)); assert.deepEqual(cleanMore(M).cuts, M.cuts);
});
test("about you: empty until Rev says something, kept in a backup and nowhere else", () => {
  const M = blankMore(); assert.deepEqual([M.you.goals, M.you.show, M.you.soften], [[], [], []]); M.you.goals = ["taller"]; M.you.soften = ["stomach"]; for (const g of ["show", "soften"]) for (const p of entries("part")) assert.deepEqual(cleanMore({ you: { [g]: [p.id] } }).you[g], [p.id]); for (const g of entries("goal")) assert.deepEqual(cleanMore({ you: { goals: [g.id] } }).you.goals, [g.id]);
  const back = readBackup(packBackup(blank(), {}, "2026-12-29", M)); assert.deepEqual(back.more.you, M.you); const read = f => readFileSync(new URL("../" + f, import.meta.url), "utf8"); assert.doesNotMatch(read("share.js"), /\.you\b|more\.js|expert\.js/); for (const f of ["app.js", "more.js", "expert.js", "share.js"]) assert.doesNotMatch(read(f), /console\./, f);
});
