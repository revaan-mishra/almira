// Run from the repo folder with: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { KINDS, describe, rater, startVibes, wear } from "../style.js";
import { entries, levers, spreadOf } from "../expert.js";
import { outfit } from "../data.js";
import { rulesOf, blankMore, cleanMore } from "../more.js";
import { called, changeKey, CHANGES, coachOf, QUICK, reads, WANT, WAIT } from "../coach.js";

/* A piece as the coach gets it: what wear() says, with its name and where it belongs. */
const piece = (id, k, kind, tone, n = "", f) => ({ ...wear({ id, k, tone, f: { kind, ...f } }), n, k, tone });
const WHITE = "#f4f3ef", BLACK = "#1b1a1c", NAVY = "#232c49", RED = "#c2362c", GREEN = "#2f7a3f", BROWN = "#6e4b33", GREY = "#8b8b8a", SAND = "#d8c6a6";
const o = (top, bot, { lay = null, open = false, sho = null, ext = [] } = {}) => ({ top, bot: bot || top, lay, open: !!lay && open, sho, ext });
const top = (kind, tone, n, f) => piece("t-" + kind, "top", kind, tone, n, f), bot = (kind, tone, n, f) => piece("b-" + kind, "bot", kind, tone, n, f), lay = (kind, tone, n, f) => piece("l-" + kind, "lay", kind, tone, n, f), sho = (kind, tone, n, f) => piece("s-" + kind, "sho", kind, tone, n, f), one = (kind, tone, n, f) => piece("o-" + kind, "one", kind, tone, n, f), ext = (kind, tone, n, f) => piece("x-" + kind, "ext", kind, tone, n, f);
const says = (fit, about) => reads(fit).filter(r => r.about === about).map(r => r.text), one_ = (fit, about, re) => assert.ok(says(fit, about).some(t => re.test(t)), about + " " + re + " in " + JSON.stringify(reads(fit))), none = (fit, about, re = /./) => assert.ok(!says(fit, about).some(t => re.test(t)), about + " " + re + " not in " + JSON.stringify(says(fit, about)));
const BANNED = /\b(should|consider|buy|great|perfect|love|hide|flatter\w*|flaw|cohesive|elevate\w*|undefined|null|NaN)\b|!|  |\.\./i;
const clean = t => { assert.ok(typeof t === "string" && t.length > 2, "a text"); assert.doesNotMatch(t, BANNED); assert.match(t, /^[A-Z]/, t); assert.match(t, /\.$/, t); assert.ok(t.length < 170, t); };

test("a piece is called by the colour in its name, unless the photo says that cannot be", () => {
  assert.equal(called(sho("trainers", "#b9b8b4", "Canvas trainers, white")), "white sneakers"); assert.equal(called(sho("trainers", "#b9b8b4")), "grey sneakers"); assert.equal(called(top("tee", NAVY, "Navy tee")), "navy T-shirt");
  assert.equal(called(sho("formal", "#7a4a26", "Derby shoes, tan leather")), "tan dress shoes"); assert.equal(called(lay("coat", "#3a3a3d", "Wool coat, charcoal")), "charcoal coat");
  assert.equal(called(sho("boots", BROWN, "Red Wing boots")), "brown boots"); assert.equal(called(top("tee", WHITE, "Blue Bottle tee")), "white T-shirt"); assert.equal(called(top("hoodie", BLACK, "Off-White hoodie")), "black hoodie");
  assert.equal(called(top("other", RED)), "red top"); assert.equal(called(bot("other", GREY)), "grey bottom"); assert.equal(called(one("other", GREEN)), "green one-piece"); assert.equal(called(ext("jewel", "#c9a24a")).split(" ").pop(), "jewellery");
  for (const [k, set] of Object.entries(KINDS)) for (const kind of Object.keys(set)) assert.match(called(piece("a", k, kind, NAVY)), /^navy \S/, k + " " + kind);
});

test("one light piece among dark ones, and one dark among light ones", () => {
  const a = o(top("tee", BLACK), bot("trousers", BLACK), { sho: sho("trainers", WHITE, "White trainers") }); one_(a, "light", /^The white sneakers are the only light thing on, so the eye goes to your feet\.$/);
  one_(o(top("shirt", WHITE), bot("trousers", BLACK), { sho: sho("boots", BLACK) }), "light", /white shirt is the only light thing on, so the eye goes up to your face/); one_(o(top("tee", BLACK), bot("chinos", WHITE), { sho: sho("boots", BLACK) }), "light", /chinos are .* to your legs/);
  none(o(top("tee", WHITE), bot("trousers", BLACK), { sho: sho("trainers", WHITE) }), "light", /only/); none(o(top("tee", GREY), bot("trousers", BLACK), { sho: sho("trainers", WHITE) }), "light", /only/); none({ ...a, ext: [ext("hat", WHITE)] }, "light", /only/);
  one_(o(top("tee", WHITE), bot("chinos", WHITE), { sho: sho("boots", BLACK) }), "dark", /black boots are the only dark thing on/); none(o(top("tee", WHITE), bot("chinos", BLACK), { sho: sho("boots", BLACK) }), "dark", /only/);
  none(o(top("shirt", WHITE), bot("trousers", BLACK), { lay: lay("coat", BLACK), sho: sho("boots", BLACK) }), "light", /only/);      // under a closed coat the white shirt is hardly there
  one_(o(top("shirt", WHITE), bot("trousers", BLACK), { lay: lay("coat", BLACK), open: true, sho: sho("boots", BLACK) }), "light", /shirt/); none(o(one("dress", WHITE), null, { sho: sho("boots", BLACK) }), "light", /only/);
});

test("all dark, all light and all one shade", () => {
  one_(o(top("tee", BLACK), bot("trousers", BLACK), { sho: sho("boots", BLACK) }), "dark", /^Everything is black, so it reads as one long line\.$/); one_(o(top("tee", BLACK), bot("trousers", NAVY)), "dark", /Everything is dark and close in shade/); none(o(top("tee", BLACK), bot("trousers", GREY)), "dark"); none(o(top("tee", BLACK), bot("trousers", BLACK), { ext: [ext("bag", RED)] }), "dark", /Everything/);
  none(o(top("tee", "#4a0d10"), bot("trousers", "#0d3a16")), "dark", /close in shade/);      // both dark, and still red and green
  one_(o(top("tee", WHITE), bot("chinos", "#e8e6e0"), { sho: sho("trainers", WHITE) }), "light", /Everything is light/); none(o(top("tee", WHITE), bot("chinos", GREY)), "light", /Everything/);
  one_(o(top("tee", GREY), bot("chinos", "#7f7f80")), "tie", /Everything is close in shade/); none(o(top("tee", GREY), bot("chinos", BLACK)), "tie", /Everything is close/);
});

test("strong colours, alone and against each other", () => {
  one_(o(top("tee", GREY), bot("trousers", BLACK), { sho: sho("trainers", RED) }), "colour", /^The red sneakers are the only strong colour, so they lead the outfit\.$/); one_(o(top("tee", RED), bot("trousers", BLACK)), "colour", /red T-shirt is the only strong colour, so it leads/); none(o(top("tee", GREY), bot("trousers", BLACK), { sho: sho("formal", BROWN) }), "colour");
  one_(o(top("tee", RED), bot("trousers", GREEN)), "colour", /both strong colours, so they compete for the eye/); none(o(top("tee", RED), bot("trousers", "#b8322a")), "colour", /compete/); none(o(top("tee", RED), bot("trousers", GREEN)), "colour", /only/);
  none(o(top("tee", RED), bot("trousers", BLACK), { lay: lay("coat", BLACK) }), "colour"); one_(o(top("tee", GREY), bot("trousers", BLACK), { ext: [ext("bag", RED)] }), "colour", /red bag is the only strong colour/); none(o(one("dress", RED)), "colour", /lead/);
});

test("pieces in the same colour are tied together", () => {
  one_(o(top("shirt", WHITE), bot("trousers", NAVY), { lay: lay("blazer", NAVY), open: true }), "tie", /^The trousers and the blazer are both navy, which ties them together\.$/); one_(o(top("knit", NAVY), bot("trousers", NAVY), { lay: lay("blazer", NAVY), open: true, sho: sho("trainers", WHITE) }), "tie", /all navy/); none(o(top("shirt", WHITE), bot("trousers", BLACK), { lay: lay("blazer", BLACK), open: true }), "tie"); none(o(top("tee", RED), bot("trousers", GREEN)), "tie");
  one_(o(top("shirt", WHITE), bot("trousers", NAVY), { sho: sho("loafers", BROWN), ext: [ext("belt", BROWN)] }), "extra", /^The shoes and the belt are both brown|The loafers and the belt are both brown/); one_(o(top("shirt", WHITE), bot("trousers", GREY), { sho: sho("formal", BLACK), ext: [ext("belt", BLACK)] }), "extra", /both black/); none(o(top("shirt", WHITE), bot("trousers", NAVY), { sho: sho("loafers", BROWN), ext: [ext("belt", BLACK)] }), "extra", /both/);
});

test("smart, casual and in between", () => {
  one_(o(top("shirt", WHITE), bot("trousers", BLACK), { sho: sho("trainers", WHITE) }), "mix", /sneakers are casual and the (white shirt is|black trousers are) smart, so it lands in between/); none(o(top("polo", WHITE), bot("chinos", BLACK)), "mix", /in between/); none(o(top("tee", WHITE), bot("jeans", BLACK)), "mix");
  one_(o(top("shirt", WHITE), bot("trousers", BLACK), { sho: sho("formal", BLACK) }), "smart", /smart/); none(o(top("shirt", WHITE), bot("trousers", BLACK), { sho: sho("trainers", BLACK) }), "smart"); none(o(top("polo", WHITE), bot("chinos", BLACK)), "smart");
  one_(o(top("tee", WHITE), bot("jeans", NAVY), { sho: sho("trainers", WHITE) }), "casual", /^Every piece is casual/); none(o(top("tee", WHITE), bot("jeans", NAVY), { sho: sho("boots", BLACK) }), "casual");
});

test("shape and pattern", () => {
  one_(o(top("tee", WHITE), bot("easy", NAVY), { sho: sho("trainers", WHITE) }), "shape", /^The navy loose pants are roomy and the rest sits closer/); none(o(top("hoodie", WHITE), bot("easy", NAVY)), "shape", /rest/); none(o(top("tee", WHITE), bot("jeans", NAVY)), "shape"); one_(o(top("hoodie", WHITE), bot("easy", NAVY)), "shape", /All the clothes are loose/);
  one_(o(top("tee", WHITE), bot("jeans", NAVY), { lay: lay("coat", BLACK, "", { fit: 2 }), open: true }), "shape", /open coat draws a line down the front/); none(o(top("tee", WHITE), bot("jeans", NAVY), { lay: lay("coat", BLACK, "", { fit: 2 }) }), "shape", /open/);
  one_(o(top("polo", RED, "", { pat: 2 }), bot("jeans", NAVY)), "pattern", /pattern on the red polo gives the eye something to look at/); none(o(top("polo", RED), bot("jeans", NAVY)), "pattern"); one_(o(top("polo", RED, "", { pat: 2 }), bot("trousers", NAVY, "", { pat: 1 })), "pattern", /both have a pattern/); none(o(top("polo", RED, "", { pat: 1 }), bot("trousers", NAVY, "", { pat: 1 })), "pattern", /compete/);
});

test("extras say something only when they can be seen", () => {
  one_(o(top("tee", WHITE), bot("trousers", GREY), { ext: [ext("belt", BLACK)] }), "extra", /black belt marks the waist/); none(o(top("tee", WHITE), bot("trousers", BLACK), { ext: [ext("belt", BLACK)] }), "extra", /marks/); none(o(top("tee", WHITE), bot("trousers", GREY), { lay: lay("coat", BLACK), ext: [ext("belt", BLACK)] }), "extra", /marks/);
  one_(o(top("tee", WHITE), bot("trousers", GREY), { ext: [ext("hat", BLACK)] }), "extra", /black hat brings the eye up/); none(o(top("tee", BLACK), bot("trousers", GREY), { ext: [ext("hat", BLACK)] }), "extra", /eye up/); one_(o(top("tee", BLACK), bot("trousers", BLACK), { sho: sho("formal", BLACK), ext: [ext("socks", WHITE)] }), "extra", /white socks break the line/); none(o(top("tee", BLACK), bot("shorts", BLACK), { sho: sho("trainers", BLACK), ext: [ext("socks", WHITE)] }), "extra", /break/);
});

/* What a statement claims, worked out again from the pieces alone. */
const LIGHT = p => p.L > 60, DARK = p => p.L <= 30;
test("whatever is on, what it says is so", () => {
  const tones = [WHITE, BLACK, NAVY, RED, GREEN, BROWN, GREY, SAND], kinds = k => Object.keys(KINDS[k]); let n = 0, rnd = 7; const any = l => l[(rnd = (rnd * 16807) % 2147483647) % l.length];
  const make = k => piece(k + "-" + n++, k, any(kinds(k)), any(tones), "", { pat: any([0, 0, 0, 1, 2]) }), used = new Set(), about = new Set();
  for (let i = 0; i < 6000; i++) {
    const dress = i % 6 === 0, t = make(dress ? "one" : "top"), layer = i % 3 ? make("lay") : null, fit = o(t, dress ? null : make("bot"), { lay: layer, open: i % 2 === 0, sho: i % 5 ? make("sho") : null, ext: i % 4 ? [] : [make("ext")] }), under = layer && !fit.open && !dress, on = [!under && t, !dress && fit.bot, layer, fit.sho].filter(Boolean), everything = [...on, ...fit.ext];
    for (const p of [t, fit.bot, layer, fit.sho, ...fit.ext]) if (p) used.add(p.kind);
    for (const r of reads(fit)) {
      clean(r.text); about.add(r.about); const x = r.text, named = everything.filter(p => r.on.includes(p.id)); assert.equal(named.length, r.on.length, "names only what can be seen: " + x); for (const p of named) assert.ok(x.toLowerCase().includes(called(p).split(" ").slice(1).join(" ").toLowerCase()) || /^(Everything|Every piece|All the clothes)/.test(x), x);
      if (/only light/.test(x)) assert.ok(LIGHT(named[0]) && everything.every(p => p === named[0] || DARK(p)), x); if (/only dark/.test(x)) assert.ok(DARK(named[0]) && everything.every(p => p === named[0] || LIGHT(p)), x); if (/Everything is black|is dark/.test(x)) assert.ok(everything.every(DARK), x); if (/Everything is light/.test(x)) assert.ok(everything.every(LIGHT), x);
      if (/Every piece is casual/.test(x)) assert.ok(on.every(p => p.dress <= 1), x); if (/casual and the/.test(x)) assert.ok(named.some(p => p.dress <= 1) && named.some(p => p.dress >= 3), x); if (r.about === "smart") assert.ok(on.every(p => p.dress >= 2) && named.every(p => p.dress >= 3), x);
      if (/roomy/.test(x)) assert.ok(named[0].fit >= 3 && on.filter(p => p.fit >= 3 && p.k !== "sho").length === 1, x); if (/ open /.test(x)) assert.ok(fit.open, x); if (r.about === "pattern") assert.ok(named.every(p => p.pat > 0), x); if (/only strong/.test(x)) assert.ok(named[0].C >= 28 && everything.every(p => p === named[0] || p.C < named[0].C + 25), x); if (/both (navy|brown|beige|red|green|blue|black|white|grey)/.test(x)) assert.ok(named.length === 2 && named.every(p => called(p).startsWith(/both (\w+)/.exec(x)[1])), x);
    }
  }
  assert.deepEqual([...about].sort(), ["casual", "colour", "dark", "extra", "light", "mix", "pattern", "shape", "smart", "tie"]); for (const k of new Set(Object.values(KINDS).flatMap(Object.keys))) assert.ok(used.has(k), k);
});
test("two pieces are enough for something to say, and what the day is about comes first", () => {
  assert.ok(reads(o(top("tee", WHITE), bot("jeans", NAVY))).length); assert.ok(reads(o(one("dress", RED))).every(r => r.text)); const fit = o(top("tee", BLACK), bot("jeans", BLACK), { sho: sho("trainers", WHITE) }), of = id => startVibes().find(v => v.id === id);
  assert.equal(reads(fit, of("formal"))[0].about, "casual"); assert.equal(reads(fit, of("party"))[0].about, "light");
});

/* ── a closet ── */
const TOPS = [top("tee", WHITE, "White tee"), top("shirt", "#dfe6ee", "Oxford shirt, pale blue"), top("knit", BLACK, "Black crewneck"), top("hoodie", NAVY, "Navy hoodie"), top("polo", RED, "Red polo", { pat: 2 }), one("dress", BLACK, "Black dress")], BOTS = [bot("jeans", "#33476b", "Indigo jeans"), bot("trousers", BLACK, "Black trousers"), bot("chinos", SAND, "Sand chinos"), bot("easy", GREY, "Grey easy pants")];
const LAYS = [null, lay("blazer", NAVY, "Navy blazer"), lay("coat", "#3a3a3d", "Charcoal coat")], SHOS = [sho("trainers", WHITE, "White trainers"), sho("loafers", BLACK, "Black loafers"), sho("boots", BROWN, "Brown boots")], EXTS = [ext("belt", BROWN, "Brown belt"), ext("tie", "#5a1f2c", "Burgundy tie"), ext("scarf", GREY, "Grey scarf"), ext("hat", BLACK, "Black cap")];
const vibes = startVibes().filter(v => ["everyday", "work", "weekend", "datenight", "party", "formal"].includes(v.id)), vibe = id => vibes.find(v => v.id === id);
const closetOf = (P, more = {}) => ({ ...P, suit: v => rater(v, { top: P.top, bot: P.bot, lay: P.lay, sho: P.sho }, vibes, false), ...more }), CLOSET = closetOf({ top: TOPS, bot: BOTS, lay: LAYS, sho: SHOS, ext: EXTS }), C = coachOf(CLOSET);
const at = (t, b, l = 0, s = 0, open = false, e = []) => ({ t, b, l, open, s, e }), ids = (x, c = CLOSET) => [c.top[x.t].id, x.b === null ? null : c.bot[x.b].id, c.lay[x.l] && c.lay[x.l].id, x.s === null ? null : c.sho[x.s].id, ...x.e];
const wearing = (x, c = CLOSET) => ({ top: c.top[x.t], bot: x.b === null ? c.top[x.t] : c.bot[x.b], lay: c.lay[x.l], open: x.open, sho: x.s === null ? null : c.sho[x.s], ext: x.e.map(id => c.ext.find(p => p.id === id)) });
const EVERY = []; for (const t of TOPS.keys()) for (const b of TOPS[t].k === "one" ? [null] : BOTS.keys()) for (const l of LAYS.keys()) for (const open of l ? [true, false] : [false]) for (const s of SHOS.keys()) EVERY.push(at(t, b, l, s, open));
const SEEN = EVERY.map(x => { const w = wearing(x); return levers(w, describe(w)); }), USUAL = spreadOf(SEEN), stepOf = (a, b, k) => { const [p, q] = [a, b].map(x => { const w = wearing(x); return levers(w, describe(w))[k]; }); return (q - p) / USUAL[k]; };

test("how well an outfit suits is its place among all that could be made", () => {
  const list = EVERY.map(x => C.suitsHow(x, vibe("formal"))); assert.ok(Math.max(...list) > .95 && Math.min(...list) < .05); assert.ok(list.every(v => v >= 0 && v <= 1)); assert.ok(C.suitsHow(at(1, 1, 1, 1), vibe("formal")) > .85); assert.ok(C.suitsHow(at(3, 3), vibe("formal")) < .2); assert.ok(C.suitsHow(at(3, 3), vibe("weekend")) > .6);
});

const START = [at(0, 0), at(3, 3), at(2, 1, 0, 0), at(1, 2, 2, 2, true), at(5, null, 0, 1), at(4, 0, 1, 1, true, ["x-belt"])];
test("a change uses what is in the closet, one or two pieces of it, and is better than now", () => {
  for (const x of START) for (const v of vibes) {
    const list = C.moves(x, { occasion: v }, 6), keys = list.map(m => changeKey(m.changed)); assert.equal(new Set(keys).size, keys.length, "no two alike");
    for (const m of list) {
      assert.ok(m.changed.length === 1 || m.changed.length === 2, JSON.stringify(m.changed)); const a = ids(x), b = ids(m.outfit), n = b.filter((id, i) => i < 4 && id !== a[i]).length + (x.open !== m.outfit.open && a[2] === b[2] ? 1 : 0) + (m.outfit.e.join() !== x.e.join() ? 1 : 0); assert.equal(m.changed.length, n, JSON.stringify([a, b, m.changed])); assert.ok(m.score > 0); assert.ok(Array.isArray(m.effect) && m.effect.length <= 3);
      if (m.changed.every(c => c.k !== "ext")) assert.ok(C.suitsHow(m.outfit, v) >= C.suitsHow(x, v), v.id + " " + JSON.stringify(m.changed)); assert.ok(m.outfit.e.every(id => EXTS.some(p => p.id === id))); assert.equal(m.outfit.b === null, TOPS[m.outfit.t].k === "one");
    }
    assert.ok(list.every((m, i) => !i || list[0].score >= m.score));
  }
  assert.ok(C.moves(at(0, 0), { occasion: vibe("formal") }).length > 1);
});
test("what is asked for moves the asked way, and nothing asked for moves the other way", () => {
  const measure = w => Object.entries(CHANGES).find(([, l]) => l.includes(w)); for (const [name, words] of Object.entries(WANT)) { assert.ok(words.every(measure), name); let n = 0;
    for (const x of START) for (const v of [vibe("everyday"), vibe("work")]) for (const m of C.moves(x, { occasion: v, want: words }, 4)) { n++; const steps = words.map(w => { const [k, [up]] = measure(w); return (up === w ? 1 : -1) * stepOf(x, m.outfit, k); }); assert.ok(Math.max(...steps) > .3, name + " " + steps); assert.ok(Math.min(...steps) > -.35, name + " " + steps); } assert.ok(n > 5, name + " finds something"); }
  assert.deepEqual(Object.keys(WANT), QUICK.map(q => q[0])); assert.deepEqual(QUICK.map(q => q[1]), ["Sharper", "More relaxed", "Bolder", "Quieter", "Warmer"]);
});
test("it keeps what is to stay, changes what is to change and leaves out what was turned down", () => {
  const x = at(0, 0), all = C.moves(x, { occasion: vibe("work") }, 6); assert.ok(all.length > 2); for (const k of ["top", "bot", "lay", "sho"]) for (const m of C.moves(x, { occasion: vibe("work"), keep: [k] }, 6)) assert.ok(m.changed.every(c => c.k !== k), k); for (const m of C.moves(x, { occasion: vibe("work"), keep: ["s-trainers"] }, 6)) assert.equal(ids(m.outfit)[3], "s-trainers");
  const only = C.moves(x, { occasion: vibe("work"), change: ["sho"] }, 6); assert.ok(only.length && only.every(m => m.changed.some(c => c.k === "sho"))); const first = changeKey(all[0].changed), rest = C.moves(x, { occasion: vibe("work"), not: [first] }, 6); assert.ok(!rest.some(m => changeKey(m.changed) === first)); assert.ok(!C.moves(x, { occasion: vibe("work"), not: ["s-loafers"] }, 9).some(m => ids(m.outfit).includes("s-loafers")));
  for (const q of [first, changeKey([{ k: "top", from: "u-abcdefghijkl", to: "u-abcdefghijkl" }, { k: "lay", from: "u-abcdefghijkl", to: "u-abcdefghijkl", open: true }])]) assert.ok(q.length <= 80, q); const M = cleanMore({ told: { [first]: { n: 2, day: "2026-12-01" } } }); assert.equal(M.told[first].n, 2); assert.equal(WAIT, 90);
});
test("it never puts together what Rev never wears together, nor a colour to stay away from", () => {
  const M = blankMore(); M.never["b-trousers|t-tee"] = M.never["s-loafers|t-tee"] = M.never["l-blazer|x-belt"] = true; M.out["l-coat"] = true; const may = rulesOf(M), K = coachOf({ ...CLOSET, may }); let n = 0;
  for (const x of [at(0, 0), at(0, 2, 0, 2), at(2, 0, 0, 0, false, ["x-belt"])]) for (const v of vibes) for (const m of K.moves(x, { occasion: v }, 6)) { n++; const l = ids(m.outfit).filter(Boolean); assert.ok(may(l), l.join()); } assert.ok(n > 10);
  const R = coachOf({ ...CLOSET, tint: id => id === "s-loafers" ? -1 : 0 }); assert.ok(!R.moves(at(0, 0), { occasion: vibe("work") }, 8).some(m => m.changed.some(c => c.to === "s-loafers"))); const D = coachOf({ ...CLOSET, off: new Set([ids(C.moves(at(0, 0), { occasion: vibe("work") }, 1)[0].outfit).slice(0, 4).join("|")]) }); assert.notDeepEqual(D.moves(at(0, 0), { occasion: vibe("work") }, 1)[0].outfit, C.moves(at(0, 0), { occasion: vibe("work") }, 1)[0].outfit);
});
test("an extra counts as a piece, and goes on where there is room for it", () => {
  const got = EXTS.map(p => p.id).filter(id => START.some(x => vibes.some(v => [undefined, ...Object.values(WANT)].some(want => C.moves(x, { occasion: v, want }, 6).some(m => m.changed.some(c => c.to === id)))))); assert.ok(got.length > 1, got.join());
  const N = coachOf({ ...CLOSET, ext: [...EXTS, ext("bag", RED, "Red bag"), piece("x-belt2", "ext", "belt", BLACK, "Black belt")] }); for (const m of N.moves(at(1, 1, 0, 1, false, ["x-belt"]), { occasion: vibe("formal") }, 9)) assert.ok(m.outfit.e.filter(id => /belt/.test(id)).length < 2);
});
test("a goal is served by every change, and a named statement piece stays the strongest", () => {
  for (const goal of ["taller", "sharper", "standout", "simplify"]) for (const x of START) for (const m of C.moves(x, { occasion: vibe("everyday"), goals: [goal] }, 4)) assert.ok(m.helps.some(h => h.id === goal && h.words.length), goal + JSON.stringify(m.helps));
  for (const m of C.moves(at(4, 1), { occasion: vibe("everyday"), goals: ["statementpiece"], keep: ["t-polo"] }, 4)) assert.equal(TOPS[m.outfit.t].id, "t-polo");
});

test("a dress, two pieces, no shoes and no layer", () => {
  const small = closetOf({ top: [TOPS[0], TOPS[5]], bot: [BOTS[0]], lay: [null], sho: [], ext: [] }), K = coachOf(small); for (const x of [at(0, 0, 0, null), at(1, null, 0, null)]) for (const v of vibes) { const a = K.answer(x, { occasion: v, name: v.n }); clean(a.see); for (const q of a.options) { clean(q.title); assert.equal(q.move.outfit.s, null); } }
  const lone = coachOf(closetOf({ top: [TOPS[0]], bot: [BOTS[0]], lay: [null], sho: [], ext: [] })), a = lone.answer(at(0, 0, 0, null), { occasion: vibe("work"), name: "Work" }); assert.equal(a.options.length, 0); clean(a.see); clean(a.text); assert.equal(a.works, false);
  const w = coachOf(closetOf({ top: [TOPS[5]], bot: [], lay: [null], sho: [], ext: [] })).answer(at(0, null, 0, null), { occasion: vibe("work"), name: "Work", want: "bolder" }); assert.equal(w.options.length, 0); clean(w.text);
});

test("an outfit among the best for the occasion is left alone, with a reason", () => {
  for (const v of vibes) { const ranked = EVERY.map(x => [C.suitsHow(x, v), x]).sort((a, b) => b[0] - a[0]);
    for (const [, x] of ranked.slice(0, Math.floor(ranked.length * .12))) { const a = C.answer(x, { occasion: v, name: v.n }); assert.equal(a.works, true); assert.equal(a.text, "This works for " + v.n + "."); clean(a.see); assert.equal(a.options.length, 0); }
    const [, low] = ranked[ranked.length >> 1], b = C.answer(low, { occasion: v, name: v.n }); assert.equal(b.works, false); assert.ok(b.options.length, v.id); const c = C.answer(ranked[0][1], { occasion: v, name: v.n, want: "sharper" }); assert.equal(c.works, false, "a wish is always answered"); }
  assert.equal(C.answer(at(1, 1, 1, 1), { occasion: { id: "clean", like: [] }, name: "Minimal", style: true }).works === true ? /^This already looks Minimal\.$/.test(C.answer(at(1, 1, 1, 1), { occasion: { id: "clean", like: [] }, name: "Minimal", style: true }).text) : true, true);
});

test("the words are plain and fit what changes", () => {
  const texts = new Set(); let gone = 0, n = 0;
  for (const x of [...START, ...EVERY.filter((_, i) => i % 9 === 0)]) for (const v of vibes) for (const want of [undefined, ...Object.keys(WANT)]) {
    const a = C.answer(x, { occasion: v, name: v.n, want, standing: ["taller"] }, 5); clean(a.see); clean(a.text); texts.add(a.see); const now = reads(wearing(x), v).map(r => r.text);
    for (const q of a.options) { n++; clean(q.see); clean(q.title); if (q.text) clean(q.text); for (const h of q.helps) clean(h); texts.add(q.title); if (want === "warmer") assert.match(q.see, /layer|open/); else assert.ok(reads(wearing(x), v, q.move.changed.map(c => c.from)).some(r => r.text === q.see), q.see); const then = reads(wearing(q.move.outfit), v).map(r => r.text); if (!then.includes(q.see)) gone++; if (q.then) assert.ok(then.some(t => q.then.toLowerCase().endsWith(t.slice(1).toLowerCase())) && !now.some(t => q.then.toLowerCase().endsWith(t.slice(1).toLowerCase())), q.then);
      if (/ better\./.test(q.text)) assert.ok(C.suitsHow(q.move.outfit, v) > C.suitsHow(x, v), q.text); if (/ less\./.test(q.text)) assert.ok(C.suitsHow(q.move.outfit, v) < C.suitsHow(x, v), q.text); if (/^Smarter|, smarter|and smarter/.test(q.text)) assert.ok(stepOf(x, q.move.outfit, "smart") > .3, q.text); if (/[Dd]arker/.test(q.text)) assert.ok(stepOf(x, q.move.outfit, "dark") > .3, q.text); if (/more contrast/i.test(q.text)) assert.ok(stepOf(x, q.move.outfit, "contrast") > .3, q.text);
      for (const c of q.move.changed) for (const id of [c.from, c.to]) if (id) { const p = [...TOPS, ...BOTS, ...LAYS, ...SHOS, ...EXTS].find(y => y && y.id === id); assert.ok(q.title.toLowerCase().includes(called(p).split(" ").slice(1).join(" ").toLowerCase()), q.title); } }
  }
  assert.ok(texts.size > 60, "it does not say the same thing all the time: " + texts.size); assert.ok(gone > n * .3, "often what it points at is what the change ends: " + gone + " of " + n);
  const t = c => C.told(c); assert.equal(t([{ k: "sho", from: "s-trainers", to: "s-loafers" }]), "Black loafers instead of the white sneakers."); assert.equal(t([{ k: "lay", from: null, to: "l-coat" }]), "Add the charcoal coat."); assert.equal(t([{ k: "lay", from: "l-coat", to: null }]), "Take off the charcoal coat."); assert.equal(t([{ k: "lay", from: "l-coat", to: "l-coat", open: true }]), "Wear the charcoal coat open."); assert.equal(t([{ k: "lay", from: "l-coat", to: "l-coat", open: false }]), "Close the charcoal coat.");
  assert.equal(t([{ k: "top", from: "t-tee", to: "o-dress" }, { k: "bot", from: "b-jeans", to: null }]), "The black dress instead of the white T-shirt and the indigo jeans."); assert.equal(t([{ k: "top", from: "o-dress", to: "t-tee" }, { k: "bot", from: null, to: "b-jeans" }]), "The white T-shirt and the indigo jeans instead of the black dress."); assert.equal(t([{ k: "sho", from: "s-trainers", to: "s-loafers" }, { k: "ext", from: null, to: "x-belt" }]), "Black loafers instead of the white sneakers, and add the brown belt.");
});
test("with nothing left to change there is still something to do with what is on", () => {
  const a = C.answer(at(1, 1, 0, 1), { occasion: vibe("work"), name: "Work", want: "sharper" }); assert.ok(a.free.length && a.free.length <= 3); for (const f of a.free) { assert.ok(entries("how").some(h => h.title === f.title)); clean(f.do); } assert.deepEqual(C.answer(at(1, 1, 1, 1), { occasion: vibe("formal"), name: "Formal" }).free, []);
  const has = (x, id) => ["sharper", "relaxed", "bolder", "quieter", "warmer", undefined].some(want => ["everyday", "work", "party"].some(o => C.answer(x, { occasion: vibe(o), name: "Work", want, standing: ["taller", "waist"] }).free.some(f => f.id === id))); assert.ok(!has(at(0, 0, 0, 0), "scrunch") && !has(at(2, 1, 0, 1), "drape") && !has(at(1, 1, 2, 1, true), "open-layer")); assert.ok(has(at(1, 1, 2, 1, false), "open-layer"));
});

/* ── patterns ── */
const day = n => new Date(Date.UTC(2026, 11, 29) - n * 864e5).toISOString().slice(0, 10), TODAY = day(0);
const MANY = [...TOPS, top("sweat", GREEN, "Green sweatshirt"), top("tank", WHITE, "White tank"), top("blouse", RED, "Red blouse")], BIG = closetOf({ top: MANY, bot: BOTS, lay: LAYS, sho: SHOS, ext: EXTS }), H = coachOf(BIG);
const mix = i => outfit(["t-knit", "t-hoodie", "t-polo", "t-sweat"][i % 4], ["b-jeans", "b-chinos", "b-easy", "b-trousers", "b-jeans"][i % 5], i % 3 ? [] : [["l-coat", i % 2 === 0]], ["s-trainers", "s-boots", "s-loafers"][i % 3]), logOf = (n, f = mix, from = 1) => Object.fromEntries(Array.from({ length: n }, (_, i) => [day(from + i), f(i)]));
const notice = (x, K = H) => K.habits({ log: {}, saved: [], today: TODAY, since: {}, ...x }), kind = (l, k) => l.find(h => h.id.startsWith(k + ":"));
test("no pattern before there are ten own pieces and fourteen days, and samples never count", () => {
  const shirt = { [day(1)]: outfit("t-shirt", "b-trousers", [], "s-loafers"), [day(3)]: outfit("t-shirt", "b-trousers", [], "s-boots"), [day(5)]: outfit("t-shirt", "b-trousers", [], "s-loafers"), [day(7)]: outfit("t-shirt", "b-trousers", [], "s-trainers") }, log = n => ({ ...logOf(n, mix, 10), ...shirt });
  assert.deepEqual(notice({ log: log(9) }), []); assert.ok(kind(notice({ log: log(16) }), "together")); const few = coachOf(closetOf({ top: MANY.slice(0, 3), bot: BOTS.slice(0, 2), lay: [null], sho: SHOS.slice(0, 2), ext: [] })); assert.deepEqual(notice({ log: log(16) }, few), []);
  const demo = l => l.map(p => p && { ...p, demo: true }), D = coachOf(closetOf({ top: demo(MANY), bot: demo(BOTS), lay: demo(LAYS), sho: demo(SHOS), ext: demo(EXTS) })); assert.deepEqual(notice({ log: log(16) }, D), []);
  const t = kind(notice({ log: log(16) }), "together:t-shirt"); assert.match(t.text, /^You wore the pale blue shirt 4 times, each time with the black trousers\.$|^You wore the blue shirt 4 times, each time with the black trousers\.$/); assert.ok(t.outfit.includes("t-shirt") && !t.outfit.includes("b-trousers"));
  assert.ok(!kind(notice({ log: { ...log(16), [day(8)]: outfit("t-shirt", "b-jeans", [], "s-loafers") } }), "together:t-shirt"));
});
test("a layer that is only ever closed, or a top that is only ever part of the same outfit", () => {
  const same = { [day(2)]: outfit("t-blouse", "b-easy", [], "s-loafers"), [day(4)]: outfit("t-blouse", "b-easy", [], "s-loafers"), [day(6)]: outfit("t-blouse", "b-easy", [], "s-loafers") }, h = kind(notice({ log: { ...logOf(16, mix, 10), ...same } }), "same"); assert.match(h.text, /red blouse 3 times, always in the same outfit/); assert.ok(h.outfit.includes("t-blouse")); assert.notDeepEqual(h.outfit, same[day(2)]);
  const shut = i => outfit("t-knit", ["b-jeans", "b-easy", "b-trousers"][i % 3], i % 3 === 1 ? [["l-blazer", false]] : [], ["s-trainers", "s-boots"][i % 2]), w = kind(notice({ log: logOf(18, shut) }), "way"); assert.match(w.text, /navy blazer .* always closed/); assert.ok(w.outfit[2][0][0] === "l-blazer" && w.outfit[2][0][1] === true); assert.ok(!kind(notice({ log: { ...logOf(18, shut), [day(30)]: outfit("t-knit", "b-jeans", [["l-blazer", true]], "s-boots") } }), "way"));
});
test("one piece that carries an occasion", () => {
  const log = logOf(20, i => i % 2 ? mix(i) : outfit(["t-knit", "t-shirt", "t-polo"][i % 3], i === 8 ? "b-easy" : "b-trousers", [], ["s-loafers", "s-boots"][i / 2 % 2])), ctx = Object.fromEntries(Object.keys(log).filter((_, i) => i % 2 === 0).map(d => [d, { at: "work" }])), h = kind(notice({ log, ctx, names: { work: "Work" } }), "carries"); assert.match(h.text, /^The black trousers were in 9 of your 10 outfits for Work\.$/); assert.ok(!h.outfit.includes("b-trousers")); assert.ok(!kind(notice({ log, names: { work: "Work" } }), "carries"));
});
test("saved outfits unlike the worn ones", () => {
  const log = logOf(16, i => outfit(["t-knit", "t-hoodie"][i % 2], ["b-trousers", "b-jeans"][i % 2], [], ["s-loafers", "s-boots"][(i >> 1) % 2])), saved = [outfit("t-tee", "b-chinos", [], "s-trainers"), outfit("t-shirt", "b-chinos", [], "s-trainers"), outfit("t-tank", "b-chinos", [], "s-trainers"), outfit("t-tee", "b-easy", [], "s-trainers")], h = kind(notice({ log, saved }), "saved"); assert.match(h.text, /^The outfits you save are lighter in shade than the ones you wear\.$/); assert.ok(saved.some(v => JSON.stringify(v) === JSON.stringify(h.outfit))); assert.ok(!kind(notice({ log, saved: Object.values(log).slice(0, 4) }), "saved")); assert.ok(!kind(notice({ log, saved: saved.slice(0, 2) }), "saved"));
});
test("left hanging for sixty days, and never worn after thirty", () => {
  const log = { ...logOf(16), [day(70)]: outfit("t-shirt", "b-trousers", [], "s-loafers") }, a = kind(notice({ log }), "waiting"); assert.match(a.text, /shirt was last worn 10 weeks ago\.$/); assert.ok(a.outfit.includes("t-shirt")); assert.ok(!kind(notice({ log: { ...log, [day(40)]: outfit("t-shirt", "b-easy", [], "s-loafers") } }), "waiting"));
  const b = kind(notice({ log, since: { "t-blouse": day(45), "t-tank": day(12) } }), "new"); assert.match(b.text, /^The red blouse came in 6 weeks ago and has not been worn yet\.$/); assert.ok(b.outfit.includes("t-blouse")); assert.ok(!notice({ log, since: { "t-tank": day(12) } }).some(h => /tank/.test(h.id))); assert.ok(!kind(notice({ log, since: {} }), "new"));
});
test("every pattern has an outfit from the closet that may be worn, plain words and what it would change", () => {
  const M = blankMore(); M.never["b-jeans|t-shirt"] = true; const K = coachOf({ ...BIG, may: rulesOf(M) }), log = { ...logOf(20, mix, 12), [day(1)]: outfit("t-shirt", "b-trousers", [], "s-loafers"), [day(3)]: outfit("t-shirt", "b-trousers", [], "s-boots"), [day(5)]: outfit("t-shirt", "b-trousers", [], "s-loafers"), [day(7)]: outfit("t-shirt", "b-trousers", [], "s-boots"), [day(90)]: outfit("t-tank", "b-easy", [], "s-boots") }, l = K.habits({ log, saved: [], today: TODAY, since: { "t-blouse": day(80) } });
  assert.ok(l.length >= 3); assert.equal(new Set(l.map(h => h.id)).size, l.length); for (const h of l) { clean(h.text); assert.ok(h.id.length <= 40, h.id); assert.ok(rulesOf(M)([h.outfit[0], h.outfit[1], ...(h.outfit[2] || []).map(x => x[0]), h.outfit[3]].filter(Boolean)), h.text); assert.ok(Array.isArray(h.effect)); }
});

test("it is quick enough to answer while a finger is still on the glass", () => {
  const more = (l, n, tones) => Array.from({ length: n }, (_, i) => ({ ...l[i % l.length], ...wear({ id: l[i % l.length].id + i, k: l[i % l.length].k, tone: tones[i % tones.length], f: { kind: l[i % l.length].kind } }), tone: tones[i % tones.length] })), tones = [WHITE, BLACK, NAVY, RED, GREEN, BROWN, GREY, SAND, "#456", "#98a"].map(c => c.length < 7 ? "#" + [...c.slice(1)].map(x => x + x).join("") : c), P = { top: more(TOPS.slice(0, 5), 20, tones), bot: more(BOTS, 10, tones), lay: [null, ...more(LAYS.slice(1), 2, tones)], sho: more(SHOS, 5, tones), ext: EXTS };      // 5,000 outfits, the layers open and closed
  const K = coachOf(closetOf(P)); K.moves(at(0, 0), { occasion: vibe("work") }); let least = Infinity; for (let i = 0; i < 5; i++) { const t = performance.now(); const l = K.moves(at(i, i), { occasion: vibes[i], want: i % 2 ? WANT.sharper : undefined }, 6); least = Math.min(least, performance.now() - t); assert.ok(l.length); } assert.ok(least < 50, "moves took " + least.toFixed(0) + " ms");
});
test("where a casual and a smart piece meet, the sentence names the piece that changes", () => {
  const fit = o(top("hoodie", NAVY, "Navy hoodie"), bot("trousers", BLACK, "Black trousers"), { sho: sho("trainers", WHITE, "White trainers") }), mix_ = lead => reads(fit, undefined, lead).find(r => r.about === "mix").text;
  assert.match(mix_(), /^The white \w+ are casual and the black trousers are smart/); assert.match(mix_([fit.top.id]), /^The navy hoodie is casual and the black trousers are smart/); assert.match(mix_([fit.bot.id]), /^The white \w+ are casual and the black trousers/);
  /* and in every answer: when a casual or a smart piece goes, the one named is the one that goes */
  let seen = 0; for (const x of EVERY.filter((_, i) => i % 7 === 0)) for (const want of ["sharper", "relaxed"]) for (const op of C.answer(x, { occasion: vibe("work"), name: "Work", want }).options) { const w = wearing(x), said_ = / is casual and | are casual and /.test(op.see), gone = op.move.changed.filter(c => c.from && c.from !== c.to).map(c => [w.lay && !w.open && w.bot !== w.top ? null : w.top, w.bot, w.lay, w.sho].find(p => p && p.id === c.from)).filter(p => p && (p.dress >= 3 || p.dress <= 1)); if (!said_ || !gone.length) continue; seen++; assert.ok(gone.some(p => op.see.toLowerCase().includes(("the " + called(p)).toLowerCase())), op.see + " / " + op.title); }
  assert.ok(seen > 40, "seen " + seen);
});
test("a sweater is not put over a hoodie or another sweater", () => {
  const thick = [top("hoodie", NAVY, "Navy hoodie"), top("knit", BLACK, "Black crewneck"), top("sweat", GREEN, "Green sweatshirt"), top("tee", WHITE, "White tee")], over = [null, lay("knit", GREY, "Grey sweater"), lay("hoodie", BLACK, "Black hoodie"), lay("coat", BLACK, "Black coat")], closet = closetOf({ top: thick, bot: BOTS, lay: over, sho: SHOS, ext: [] }), K = coachOf(closet); let tee = 0, coat = 0;
  for (const t of thick.keys()) for (const want of ["warmer", "relaxed", "quieter"]) for (const m of K.moves(at(t, 0), { occasion: vibe("weekend"), want: WANT[want] }, 8)) { const w = wearing(m.outfit, closet), pulled = w.lay && ["knit", "hoodie"].includes(w.lay.kind), heavy = ["hoodie", "knit", "sweat"].includes(w.top.kind); assert.ok(!(pulled && heavy), m.changed.map(c => c.to).join()); if (pulled) tee++; if (w.lay && heavy) coat++; }
  assert.ok(tee && coat, "over a T-shirt they are fine, and so is a coat over a hoodie");
  assert.ok(K.moves(at(0, 0, 1), { occasion: vibe("work") }, 5).some(m => m.changed.every(c => c.k === "sho" || c.k === "bot")), "already on, it stays possible to change something else");
});
test("putting a layer on or taking it off is not called looser or slimmer", () => {
  let n = 0; for (const x of EVERY.filter((_, i) => i % 11 === 0)) for (const want of ["warmer", "relaxed", "sharper"]) for (const m of C.moves(x, { occasion: vibe("everyday"), want: WANT[want] }, 6)) if (m.changed.some(c => c.k === "lay" && !(c.from && c.to))) { n++; assert.doesNotMatch(m.say, /looser|slimmer/i, m.say); } assert.ok(n > 40, "" + n);
});
