/* What is going on in an outfit and in what Rev wears, and which change from the closet would help. All of it is worked out from the clothes: nothing here guesses, and no AI is needed.
   No page or storage in here, so it can be tested on its own (see tests/). */
import { lab } from "./cut.js?v=47";
import { outfit } from "./data.js?v=47";
import { entry, freeMoves, leader, LEAST, levers, spreadOf, towards, trade } from "./expert.js?v=47";
import { seeded } from "./pick.js?v=47";
import { describe, groupOf, KINDS, looksOf, START, startVibes } from "./style.js?v=47";
import { colourName } from "./yours.js?v=47";

const cap = t => t[0].toUpperCase() + t.slice(1), low = t => t[0].toLowerCase() + t.slice(1), list = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " and " + l[l.length - 1], mean = l => l.reduce((a, b) => a + b, 0) / l.length;

/* ── what a piece is called ──
   Its colour and its kind. The colour comes from the name Rev gave it, as long as the photo could be that colour: Red Wing boots are brown. */
const SHADES = { black: "#1b1a1c", white: "#f7f6f2", grey: "#8b8b8a", gray: "#8b8b8a", charcoal: "#3f4043", navy: "#232c49", blue: "#4a78b8", indigo: "#2f3f63", green: "#4a6b45", olive: "#5a5b3c", khaki: "#8f8560", forest: "#26402c", brown: "#6e4b33", tan: "#a87c50", camel: "#b98c5a", beige: "#d8c6a6", sand: "#d3bf98", cream: "#efe6d2", red: "#b3302c", burgundy: "#5a1f2c", pink: "#dba0ac", purple: "#6a4a7c", yellow: "#e0b53a", orange: "#d2702e" }, OF = 36;
const labOf = hex => { const t = [0, 0, 0]; lab(...[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), t, 0); return t; }, AS_LAB = Object.fromEntries(Object.entries(SHADES).map(([n, hex]) => [n, labOf(hex)]));
function colourOf(p) {
  const words = (p.n || "").toLowerCase().match(/[a-z]+/g) || [];
  for (const [i, w] of words.entries()) if (Object.hasOwn(AS_LAB, w)) {
    const pale = ["pale", "light"].includes(words[i - 1]), dark = ["dark", "deep"].includes(words[i - 1]); let [L, a, b] = AS_LAB[w]; if (pale) { L += (97 - L) * .6; a *= .5; b *= .5; } if (dark) L *= .6;
    if (Math.hypot(.6 * (L - p.L), a - p.a, b - p.b) < OF) return (pale || dark ? words[i - 1] + " " : "") + (w === "gray" ? "grey" : w);
  }
  return colourName(p.tone);
}
const REST = { top: "top", bot: "bottom", lay: "layer", one: "one-piece", sho: "shoes", ext: "extra" };
const kindOf = p => { const n = p.kind !== "other" && (KINDS[p.k] && KINDS[p.k][p.kind] || Object.values(KINDS).map(s => s[p.kind]).find(Boolean) || {}).n; return !n ? REST[p.k] : n === "T-shirt" ? n : n.toLowerCase(); };
export const called = p => colourOf(p) + " " + kindOf(p);
const more = p => /s$/.test(kindOf(p)) && !/dress$/.test(kindOf(p)), are = p => more(p) ? "are" : "is", they = p => more(p) ? "they" : "it", last = c => c.split(" ").pop();

/* ── what is going on ── */
const LIGHT = 60, DARK = 30, STRONG = 28, VIVID = ["red", "pink", "purple", "yellow", "orange", "green", "blue"], NEAR = 20, BARE = ["dress", "skirt", "shorts"], NEUTRAL = ["black", "white", "grey", "charcoal"];
const apart = (p, q) => Math.hypot(p.L - q.L, p.a - q.a, p.b - q.b), strong = p => p.C >= STRONG && VIVID.includes(colourName(p.tone)), widest = l => Math.max(0, ...l.flatMap((p, i) => l.slice(i + 1).map(q => apart(p, q))));
/* Which quality of an outfit a statement is about, and how telling it is before the occasion has a say. */
const ABOUT = { light: ["contrast", 1], dark: ["dark", .9], colour: ["colour", 1], tie: ["spread", .5], mix: ["dress", .8], smart: ["dress", .6], casual: ["dress", .6], shape: ["loose", .5], pattern: ["pattern", .6], extra: [null, .45] };
/* Where an occasion leans: quality -> [where, how much it matters]. One of Rev's own leans to what the outfits Rev put in it are like. */
function aimOf(v) {
  if (!v) return {}; const like = (v.like || []).map(x => x.d).filter(Boolean), start = (START.find(s => s.id === v.id) || {}).want || {}; if (!like.length) return start;
  return { ...start, ...Object.fromEntries(["dress", "dark", "contrast", "colour", "pattern", "loose"].filter(k => like.some(d => typeof d[k] === "number")).map(k => [k, [mean(like.map(d => d[k]).filter(n => typeof n === "number")), (start[k] || [0, 2])[1]]])) };
}
/* True statements about an outfit { top, bot, lay, open, sho, ext }, the most telling first: [{ text, about, on }]. A one-piece is both top and bot. on: the ids of the pieces it names.
   Under a closed layer hardly anything of the top is seen, so nothing is said about it. */
export function reads(fit, occasion, lead = []) {
  const { top, bot, lay, open, sho } = fit, ext = fit.ext || [], one = !bot || bot === top, shut = !!lay && !open, clothes = [!(shut && !one) && top, !one && bot, lay].filter(Boolean), on = [...clothes, sho].filter(Boolean), all = [...on, ...ext], out = [], d = describe(fit), aim = aimOf(occasion);
  const say = (about, text, ps, much = 0) => { const [trait, base] = ABOUT[about], [at, weight] = aim[trait] || [0, 0]; out.push({ text: cap(text), about, on: ps.map(p => p.id), much: base + much + (aim[trait] ? .35 * Math.min(3, Math.abs(d[trait] - at) * weight) : 0) }); }, whole = p => one && p === top;
  /* light and dark */
  const light = all.filter(p => p.L > LIGHT), dark = all.filter(p => p.L <= DARK), n = all.length, bright = all.filter(strong), at = p => p === sho ? "to your feet" : p === bot ? "to your legs" : "up to your face";
  if (n > 1 && light.length === 1 && dark.length === n - 1 && !whole(light[0]) && on.includes(light[0])) say("light", "the " + called(light[0]) + " " + are(light[0]) + " the only light thing on, so the eye goes " + at(light[0]) + ".", light);
  if (n > 2 && dark.length === 1 && light.length === n - 1 && !whole(dark[0])) say("dark", "the " + called(dark[0]) + " " + are(dark[0]) + " the only dark thing on, so " + they(dark[0]) + (more(dark[0]) ? " stand" : " stands") + " out first.", dark);
  const even = n > 1 && widest(all) <= NEAR + 5;
  if (n > 1 && dark.length === n && all.every(p => colourOf(p) === "black")) say("dark", "everything is black, so it reads as one long line.", all); else if (dark.length === n && even) say("dark", "everything is dark and close in shade, so it reads as one long line.", all);
  if (n > 1 && light.length === n && !bright.length) say("light", "everything is light, so no piece stands out from the rest.", all); else if (n > 1 && dark.length < n && widest(all) <= NEAR) say("tie", "everything is close in shade, so it reads as one long line.", all, .3);
  /* colour */
  if (bright.length === 1 && !whole(bright[0]) && all.every(p => p === bright[0] || p.C < bright[0].C + 20)) say("colour", "the " + called(bright[0]) + " " + are(bright[0]) + " the only strong colour, so " + they(bright[0]) + (more(bright[0]) ? " lead" : " leads") + " the outfit.", bright);
  const against = bright.flatMap((p, i) => bright.slice(i + 1).map(q => [p, q])).find(([p, q]) => Math.hypot(p.a - q.a, p.b - q.b) > 40); if (against) say("colour", "the " + called(against[0]) + " and the " + called(against[1]) + " are both strong colours, so they compete for the eye.", against);
  const groups = new Map(); for (const p of all) { const c = last(colourOf(p)); groups.set(c, [...(groups.get(c) || []), p]); }
  const same = [...groups].map(([c, ps]) => [c, ps.filter((p, i) => ps.findIndex(q => kindOf(q) === kindOf(p)) === i)]).filter(([c, ps]) => ps.length > 1 && (!NEUTRAL.includes(c) || ps.includes(sho) && ps.some(p => ["belt", "bag"].includes(p.kind)))).sort((a, b) => b[1].length - a[1].length)[0];
  if (same) { const ps = NEUTRAL.includes(same[0]) ? same[1].filter(p => p === sho || ["belt", "bag"].includes(p.kind)) : same[1]; say(ps.some(p => ext.includes(p)) ? "extra" : "tie", list(ps.map(p => "the " + kindOf(p))) + " are " + (ps.length > 2 ? "all " : "both ") + same[0] + ", which ties them together.", ps, .1); }
  /* smart and casual */
  const smart = on.filter(p => p.dress >= 3), easy = on.filter(p => p.dress <= 1);
  if (on.length === 1) say(easy.length ? "casual" : smart.length ? "smart" : "mix", "the " + called(on[0]) + " " + are(on[0]) + (easy.length ? " casual, so nothing dresses " + (more(on[0]) ? "them" : "it") + " up." : smart.length ? " smart by itself." : " between smart and casual."), on);
  else if (smart.length && easy.length) { const led = l => l.find(p => lead.includes(p.id)), e = led(easy) || (easy.includes(sho) ? sho : easy[0]), s = led(smart) || smart.find(p => p === bot || p === lay) || smart[0]; say("mix", "the " + called(e) + " " + are(e) + " casual and the " + called(s) + " " + are(s) + " smart, so it lands in between.", [e, s]); }
  else if (easy.length === on.length) say("casual", "every piece is casual, so nothing dresses it up.", on); else if (!easy.length && smart.length > 1) say("smart", list(smart.map(p => "the " + called(p))) + " are " + (smart.length > 2 ? "all" : "both") + " smart, and nothing pulls the other way.", smart);
  else if (smart.length) say("mix", "the " + called(smart[0]) + " " + are(smart[0]) + " the smartest thing on, and the rest is a step more relaxed.", smart, -.3); else if (easy.length === 1) say("mix", "the " + called(easy[0]) + " " + are(easy[0]) + " the most casual thing on.", easy, -.3); else say("mix", easy.length ? "it is casual, and no piece on is really smart." : "every piece sits between smart and casual.", easy.length ? [] : on, -.3);
  /* shape */
  const wide = clothes.filter(p => p.fit >= 3); if (clothes.length > 1) { if (wide.length === 1) say("shape", "the " + called(wide[0]) + " " + are(wide[0]) + " roomy and the rest sits closer to the body, which gives it shape.", wide); else if (wide.length === clothes.length) say("shape", "all the clothes are loose, so the outline is wide.", clothes); else if (clothes.every(p => p.fit <= 1)) say("shape", "all the clothes sit close to the body, so the outline is slim.", clothes); }
  if (lay && open) say("shape", "the open " + kindOf(lay) + " draws a line down the front.", [lay], -.1);
  /* pattern */
  const pat = all.filter(p => p.pat > 0); if (pat.length === 1) say("pattern", "the pattern on the " + called(pat[0]) + " gives the eye something to look at.", pat); else if (pat.length) { const two = [...pat].sort((p, q) => q.pat - p.pat).slice(0, 2); say("pattern", "the " + called(two[0]) + " and the " + called(two[1]) + " both have a pattern" + (two[0].pat + two[1].pat > 2 ? ", so they compete for the eye." : "."), two); }
  /* extras, when they can be seen */
  const by = kind => ext.find(p => p.kind === kind), under = one ? top : bot, high = clothes[clothes.length - 1] === lay && lay ? lay : top, belt = by("belt"), socks = by("socks"), up = ["hat", "scarf", "tie", "glasses", "jewel"].map(by).find(p => p && apart(p, high) > 25);
  if (belt && !shut && apart(belt, under) > 25) say("extra", "the " + called(belt) + " marks the waist.", [belt]); if (up) say("extra", "the " + called(up) + " " + (more(up) ? "bring" : "brings") + " the eye up to your face.", [up]);
  if (socks && sho && !BARE.includes(under.kind) && apart(socks, under) > 30 && apart(socks, sho) > 30) say("extra", "the " + called(socks) + " break the line between the " + kindOf(under) + " and the " + kindOf(sho) + ".", [socks, under, sho]);
  return out.sort((a, b) => b.much - a.much).map(({ text, about, on }) => ({ text, about, on }));
}

/* ── what would change ── */
/* What a change does, by measure: [more of it, less of it]. */
export const CHANGES = { smart: ["smarter", "more casual"], dark: ["darker", "lighter in shade"], loose: ["looser", "slimmer in cut"], warm: ["warmer", "cooler to wear"], contrast: ["more contrast", "less contrast"], colour: ["more colour", "quieter colour"], pattern: ["more pattern", "plainer"], spread: ["more mixed colours", "colours closer together"], layered: ["a layer more", "a layer less"] };
/* The quick choices, as changes. The goal beside each finds something to do with what is already on. */
export const WANT = { sharper: ["smarter"], relaxed: ["more casual", "looser"], bolder: ["more colour", "more contrast", "more pattern"], quieter: ["quieter colour", "less contrast", "plainer"], warmer: ["warmer"] };
export const QUICK = [["sharper", "Sharper", "sharper"], ["relaxed", "More relaxed", "relaxed"], ["bolder", "Bolder", "standout"], ["quieter", "Quieter", "blendin"], ["warmer", "Warmer", "warmthin"]];
const FACE = { sharper: ["mix", "casual", "smart"], relaxed: ["smart", "mix", "casual", "shape"], bolder: ["dark", "light", "tie", "colour", "pattern"], quieter: ["colour", "pattern", "light", "extra"] };
const ASKED = Object.fromEntries(Object.entries(CHANGES).flatMap(([k, [up, down]]) => [[up, [k, 1]], [down, [k, -1]]])), NOUNS = ["contrast", "colour", "spread"], SEEN = .35;
/* What an occasion that is not in the guide by its own name comes closest to there. And what to do with the same clothes for it. */
const LIKE = { weekend: "brunch", formal: "ceremony" }, SAME = { work: "sharper", formal: "sharper", weekend: "relaxed", datenight: "grownup", party: "standout", everyday: "effortless" };
/* What some of the things to do with the clothes that are on need, and which ones need a piece that is not on. */
const never = () => false, NEEDS = { "open-layer": f => !!f.lay && f.lay.open && !f.open, drape: f => !!f.lay, "tie-waist": f => !!f.lay, scrunch: f => !!f.sho && f.sho.kind === "boots", "socks-match": f => !!f.sho, "single-break": f => !!f.sho, "no-sock": f => !!f.sho && f.sho.kind !== "boots", belt: never, "layer-collar": never, "tee-show": never, "swap-order": never };
const step = (k, a, b, usual) => a[k] === undefined || b[k] === undefined ? 0 : (b[k] - a[k]) / (usual[k] || 1);
/* The changes that can be seen, the asked ones first, then those the occasion cares about and the largest, three at most: [[measure, word], ...]. A layer that goes on or off is in the change itself, and makes nothing looser or slimmer: bare. */
const TRAIT = { smart: "dress", dark: "dark", loose: "loose", contrast: "contrast", colour: "colour", pattern: "pattern", spread: "spread" };
function effectOf(a, b, usual, asked = [], aim = {}, bare = false) {
  const mine = asked.map(w => ASKED[w][0]), size = x => Math.abs(x.v) * (1 + .3 * (aim[TRAIT[x.k]] || [0, 0])[1]); return Object.entries(CHANGES).filter(([k]) => k !== "layered" && !(bare && k === "loose")).map(([k, w]) => ({ k, w, v: step(k, a, b, usual) })).filter((x, _, l) => Math.abs(x.v) > SEEN && (x.k !== "spread" || Math.abs(step("colour", a, b, usual)) <= SEEN)).sort((x, y) => mine.includes(y.k) - mine.includes(x.k) || size(y) - size(x)).slice(0, 3).map(x => [x.k, x.v > 0 ? x.w[0] : x.w[1]]);
}
const noun = ([k, w]) => NOUNS.includes(k) || w === "more pattern";
const wording = e => { const is = e.filter(x => !noun(x)).map(x => x[1]), has = e.filter(noun).map(x => x[1]); return is.length ? cap(list(is)) + (has.length ? ", with " + list(has) : "") + "." : has.length ? cap(list(has)) + "." : ""; };

/* A change as a short text, the same whatever else is on. It is what is kept of one that was turned down: twice, and it stays away for WAIT days. */
export const changeKey = changed => changed.map(c => (c.from || "") + ">" + (c.to || "") + (c.open === undefined || c.from !== c.to ? "" : c.open ? "+" : "-")).sort().join(",");
export const WAIT = 90;

const MOST = 2500, PAIRS = 3000, FEW = 14, WORKS = .85, BETTER = .25, SECOND = 2.5, HELP = .4;      // SECOND: how much more a second piece has to bring. HELP: how much better the two have to be than either alone
/* The closet as the coach needs it. top, bot, lay, sho, ext: lists of pieces from wear(), each with its name (n) and place (k); lay has null for no layer, and a one-piece is among the tops.
   suit: an occasion -> a function that gives each outfit of a list its odds for it (see rater in style.js, without the part that shares pieces out). like: the same for what else counts, such as own clothes first and what Almira learned.
   may: ids -> whether these may be suggested together. tint: id -> -1 for a colour Rev stays away from. off: outfits that were not quite right, as "top|bottom|layer|shoes". cuts: as in more.js. occasions: what outfits are tried for when nothing is asked.
   An outfit is { t, b, l, open, s, e }: places in the lists, b null for a one-piece, s null without shoes, and the ids of the extras. */
export function coachOf({ top, bot, lay, sho, ext = [], suit, like, may = () => true, tint = () => 0, off = new Set(), cuts = {}, occasions = startVibes().filter(v => groupOf(v) === "for") }) {
  const P = { top, bot, lay, sho }, one = top.map(p => p.k === "one"), byId = new Map([...top, ...bot, ...lay, ...sho, ...ext].filter(Boolean).map(p => [p.id, p])), id = p => p ? p.id : null, places = { t: top, b: bot, l: lay, s: sho };
  const fitOf = x => { const t = top[x.t]; return { top: t, bot: x.b === null ? t : bot[x.b], lay: lay[x.l] || null, open: x.open, sho: x.s === null ? null : sho[x.s] || null, ext: (x.e || []).map(i => byId.get(i)).filter(Boolean) }; };
  const idsOf = x => [top[x.t].id, x.b === null ? null : bot[x.b].id, id(lay[x.l]), x.s === null ? null : id(sho[x.s]), ...(x.e || [])], measured = (x, d = describe(fitOf(x))) => levers(fitOf(x), d, cuts), saved = x => { const [t, b, l, s] = idsOf(x); return outfit(t, b || t, l ? [[l, x.open]] : [], s || undefined); };
  /* Something pulled over the head goes over a T-shirt or a shirt, not over another thick one. */
  const heaped = x => !!lay[x.l] && ["knit", "hoodie"].includes(lay[x.l].kind) && ["knit", "hoodie", "sweat"].includes(top[x.t].kind);
  const fine = x => { const l = idsOf(x), [t, b, y, s] = l; return y !== t && !off.has([t, b || t, y || "", s || ""].join("|")) && may(l.filter(Boolean)); }, layers = lay.flatMap((p, l) => p && p.open ? [{ l, open: true }, { l, open: false }] : [{ l, open: false }]), shoes = sho.length ? sho.map((_, s) => s) : [null];

  /* Every outfit of the closet, or an even draw of them when there are very many, to measure one against. */
  let every_ = null; const every = () => {
    if (every_) return every_; const plain = top.map((_, t) => t).filter(t => !one[t]), ones = top.map((_, t) => t).filter(t => one[t]), n = plain.length * bot.length + ones.length, all = n * layers.length * shoes.length, rnd = seeded(5), list = [];
    const nth = i => { const s = shoes[i % shoes.length], y = layers[Math.floor(i / shoes.length) % layers.length], q = Math.floor(i / shoes.length / layers.length), dress = q >= plain.length * bot.length; return { t: dress ? ones[q - plain.length * bot.length] : plain[Math.floor(q / bot.length)], b: dress ? null : q % bot.length, ...y, s, e: [] }; };
    for (let i = 0; i < Math.min(all, MOST); i++) { const x = nth(all > MOST ? Math.floor(rnd() * all) : i); if (id(lay[x.l]) !== top[x.t].id) list.push(x); } const ds = looksOf(list, P); return every_ = { list, ds, usual: spreadOf(list.slice(0, 1500).map((x, i) => measured(x, ds[i]))) };
  };
  const oddsOf = (v, list, ds) => suit(v)(list, ds), share = (all, mine) => { let less = 0, same = -1; for (const o of all) if (o < mine * (1 - 1e-9)) less++; else if (o <= mine * (1 + 1e-9)) same++; return all.length > 1 ? Math.min(1, (less + Math.max(0, same) / 2) / (all.length - 1)) : 0; };
  /* Where an outfit stands among all that could be made for this, from 0 to 1. */
  const suitsHow = (x, v) => { const { list, ds } = every(), o = oddsOf(v, [x, ...list], [...looksOf([x], P), ...ds]); return share(o.slice(1), o[0]); };

  /* Every way to change one piece, and one-piece against top and bottom. Each: what is set, and which pieces go and come. */
  function singles(x) {
    const [t, b, y, s] = idsOf(x), out = [], add = (set, ...changed) => out.push({ set, changed });
    top.forEach((p, i) => { if (i !== x.t && one[i] === one[x.t]) add({ t: i }, { k: "top", from: t, to: p.id }); }); if (!one[x.t]) bot.forEach((p, i) => { if (i !== x.b) add({ b: i }, { k: "bot", from: b, to: p.id }); });
    for (const q of layers) if (q.l !== x.l || q.open !== x.open) add(q, { k: "lay", from: y, to: id(lay[q.l]), ...(lay[q.l] && { open: q.open }) }); sho.forEach((p, i) => { if (i !== x.s) add({ s: i }, { k: "sho", from: s, to: p.id }); });
    const on = x.e || [], place = p => p.kind === "tights" ? "socks" : p.kind; for (const p of ext) if (!on.includes(p.id)) { const out_ = on.find(i => byId.has(i) && place(byId.get(i)) === place(p)); add({ e: [...on.filter(i => i !== out_), p.id] }, { k: "ext", from: out_ || null, to: p.id }); } else add({ e: on.filter(i => i !== p.id) }, { k: "ext", from: p.id, to: null });
    return out;
  }
  function doubles(x) {
    const [t, b] = idsOf(x), out = []; top.forEach((p, i) => { if (i === x.t) return; if (one[i]) { if (!one[x.t]) out.push({ set: { t: i, b: null }, changed: [{ k: "top", from: t, to: p.id }, { k: "bot", from: b, to: null }] }); } else bot.forEach((q, j) => { if (j !== x.b) out.push({ set: { t: i, b: j }, changed: [{ k: "top", from: t, to: p.id }, { k: "bot", from: b, to: q.id }] }); }); });
    if (out.length > PAIRS / 2) { const rnd = seeded(3); for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } out.length = PAIRS / 2; } return out;
  }
  /* The changes of one or two pieces that help most, the best first and no two alike: [{ outfit, changed: [{ k, from, to }], effect, helps, score, was, now }].
     goals: what the outfit is asked to do, by id from the guide; every change has to serve them. standing: goals that always count a little. want: asked changes, words from CHANGES. keep: places or ids that stay. change: places to change. not: changes or pieces that were turned down.
     was, now: where the outfit stands for the occasion, before and after. With nothing asked, a change has to suit the occasion better. */
  function moves(x, { goals = [], standing = [], occasion, want = [], keep = [], change = [], not = [], may: also = () => true } = {}, n = 3) {
    x = { e: [], ...x }; const { list, ds, usual } = every(), l0 = measured(x), steer = occasion && (entry("steer", occasion.id) ? occasion.id : LIKE[occasion.id]), asked = want.map(w => ASKED[w]).filter(Boolean), star = goals.includes("statementpiece") ? keep.length === 1 && byId.has(keep[0]) ? keep[0] : leader(fitOf(x)).id : null, wish = goals.length || asked.length || change.length;
    const ok = c => !c.changed.some(q => keep.includes(q.k) || q.from && keep.includes(q.from) || q.to && (not.includes(q.to) || q.from !== q.to && tint(q.to) < 0)) && !not.includes(changeKey(c.changed)), build = c => ({ ...c, x: { ...x, ...c.set } }), fits = c => fine(c.x) && !(c.changed.some(q => q.k === "top" || q.k === "lay" && q.to) && heaped(c.x)) && also(idsOf(c.x).filter(Boolean));
    const rate = cs => {
      const xs = [x, ...cs.map(c => c.x)], all = [...xs, ...list], d = [...looksOf(xs, P), ...ds], o = oddsOf(occasion, all, d), f = like && like(all, d), base = o.slice(xs.length), was = share(base, o[0]);
      return cs.map((c, j) => {
        const i = j + 1, l = levers(fitOf(c.x), d[i], cuts), closer = Math.log((o[i] + 1e-12) / (o[0] + 1e-12)), ratio = closer + (f ? Math.log((f[i] + 1e-12) / (f[0] + 1e-12)) : 0), always = standing.length ? towards(standing, l0, l, usual) : 0, fitting = steer ? towards([steer], l0, l, usual) : 0; let s = .6 * ratio;
        if (wish) { s = .5 * Math.max(-5, s); if (change.length) s += 1.5; if (goals.length) { const t = towards(goals, l0, l, usual); if (t < LEAST) return null; if (star) { const w = leader(fitOf(c.x)); if (w.id !== star) return null; s += 3 * w.ahead; } s += 14 * t; }
          if (asked.length) { const by = asked.map(([k, way]) => way * step(k, l0, l, usual)); if (Math.max(...by) < SEEN || Math.min(...by) < -.3) return null; s += 2.5 * by.reduce((a, v) => a + Math.max(-1.5, Math.min(1.5, v)), 0); } }
        else { const only = c.changed.every(q => q.k === "ext"); if (only ? fitting < LEAST && always < LEAST : closer < .1) return null; s += 4 * fitting; }
        return { ...c, l, was, score: s + 5 * always - SECOND * (c.changed.length - 1), odds: o[i], base };
      }).filter(c => c && c.score > BETTER);
    };
    const good = cs => cs.filter(ok).map(build).filter(fits), alone = good(singles(x).filter(c => !change.length || c.changed.some(q => change.includes(q.k)) || c.changed.length < 2)), kinds = ["top", "bot", "lay", "sho", "ext"], of = k => alone.filter(c => c.changed[0].k === k); let lists = Object.fromEntries(kinds.map(k => [k, of(k)]));
    const both = l => kinds.flatMap((a, i) => kinds.slice(i + 1).filter(b => !(a === "top" && b === "bot")).flatMap(b => l[a].flatMap(p => l[b].map(q => ({ set: { ...p.set, ...q.set }, changed: [...p.changed, ...q.changed] }))))), size = l => kinds.reduce((s, a, i) => s + kinds.slice(i + 1).reduce((r, b) => r + l[a].length * l[b].length, 0), 0);
    if (size(lists) > PAIRS) { const v = new Map(rate(alone.map(c => c)).map(c => [changeKey(c.changed), c.score])); lists = Object.fromEntries(kinds.map(k => [k, lists[k].sort((p, q) => (v.get(changeKey(q.changed)) ?? -9) - (v.get(changeKey(p.changed)) ?? -9)).slice(0, FEW)])); }
    const all = rate([...alone, ...good([...doubles(x), ...both(lists)])].filter(c => !change.length || c.changed.some(q => change.includes(q.k)))), by = new Map(all.filter(c => c.changed.length === 1).map(c => [changeKey(c.changed), c.score])), rated = all.filter(c => c.changed.length === 1 || c.changed.every(q => c.score > (by.get(changeKey([q])) || 0) + HELP)).sort((p, q) => q.score - p.score), got = [], kindsOf = c => c.changed.map(q => q.k).sort().join(), news = c => c.changed.map(q => q.to || "-" + q.from);
    for (const apart_ of [true, false]) for (const c of rated) { if (got.length >= n) break; if (got.includes(c) || got.some(g => apart_ && kindsOf(g) === kindsOf(c) || news(c).some(q => news(g).includes(q)))) continue; const helps = [...new Set([...goals, ...standing])].filter(g => towards([g], l0, c.l, usual) >= LEAST).map(g => ({ id: g, name: entry("goal", g) ? entry("goal", g).name : g, words: trade([g], l0, c.l, usual).helps })).filter(h => h.words.length); if (goals.some(g => !helps.some(h => h.id === g))) continue; got.push({ ...c, helps }); }
    return got.map(c => [c, effectOf(l0, c.l, usual, want, aimOf(occasion), c.changed.some(q => q.k === "lay" && !(q.from && q.to)))]).map(([c, e]) => ({ outfit: c.x, changed: c.changed, effect: e.map(w => w[1]), say: wording(e), helps: c.helps, score: c.score, was: c.was, now: share(c.base, c.odds) })).sort((p, q) => q.score - p.score);
  }

  /* ── in words ── */
  /* What a piece is called next to another one: by its own name when they would sound the same. */
  const name = (p, next) => { const c = called(p); if (!next || c !== called(next)) return c; const [a, b] = [p, next].map(q => (q.n || "").split(",")[0].trim()); return a && b && a !== b ? low(a) + (a.toLowerCase().includes(kindOf(p).toLowerCase()) ? "" : ", a " + c) : "other " + c; };
  /* A change as a sentence. */
  function told(changed) {
    const of = i => byId.get(i), the = (p, next) => "the " + name(p, next), body = changed.filter(c => c.k === "top" || c.k === "bot"), rest = changed.filter(c => !body.includes(c)), out = [];
    const swap = cs => { const to = cs.filter(c => c.to), from = cs.filter(c => c.from), pair = to.length === 1 && from.length === 1, a = to.map(c => the(of(c.to), pair && of(from[0].from))), b = from.map(c => the(of(c.from), pair && of(to[0].to))); return (to.length === 1 && more(of(to[0].to)) && !/^the other/.test(a[0]) ? a[0].slice(4) : list(a)) + " instead of " + list(b); };
    if (body.length) out.push(swap(body)); for (const c of rest) out.push(c.from && c.from === c.to ? c.open ? "wear " + the(of(c.to)) + " open" : "close " + the(of(c.to)) : !c.from ? "add " + the(of(c.to)) : !c.to ? "take off " + the(of(c.from)) : swap([c])); return cap(out.map((s, i) => i && / instead of /.test(s) && !/^the /.test(s) ? "the " + s : s).join(", and ")) + ".";
  }
  /* The same in a few words, for where a picture says the rest. */
  function brief(changed) {
    const of = i => byId.get(i), out = changed.filter(c => c.to), next = c => c.from && c.from !== c.to && of(c.from), gone = changed.filter(c => !c.to && c.k !== "bot"), come = out.map(c => name(of(c.to), next(c)) + (c.from !== c.to ? "" : c.open ? ", open" : ", closed"));
    return cap([come.length ? list(come) : "", gone.length ? "without the " + list(gone.map(c => called(of(c.from)))) : ""].filter(Boolean).join(", "));
  }
  /* How warm it is, which only matters when that is asked. */
  function cover({ lay: y, open, top: t }) { const thick = p => p.weight >= 3; return !y ? thick(t) ? "The " + called(t) + (more(t) ? " are" : " is") + " warm by itself, with no layer over it." : "There is no layer on" + (t.weight <= 1 ? ", and the " + called(t) + " " + are(t) + " light to wear." : ".") : open ? "The " + called(y) + " " + are(y) + " open, so it lets the air in." : thick(y) ? "The " + called(y) + " " + are(y) + " already a warm layer." : "The " + called(y) + " " + are(y) + " a lighter layer."; }
  /* Why an outfit is right for an occasion: the qualities that are where they are wanted. */
  function because(x, v, label) {
    const d = describe(fitOf(x)), aim = aimOf(v), near = k => aim[k] && aim[k][1] >= .6 && Math.abs(d[k] - aim[k][0]) <= .3, word = { dress: n => n >= .65 ? "smart" : n <= .3 ? "casual" : "between smart and casual", dark: n => n >= .65 ? "dark" : n <= .35 ? "light" : "", colour: n => n >= .6 ? "strong in colour" : n <= .35 ? "quiet in colour" : "", pattern: n => n <= .15 ? "plain" : n >= .5 ? "patterned" : "", loose: n => n >= .6 ? "loose" : n <= .35 ? "close to the body" : "", contrast: n => n >= .65 ? "clear in its contrast" : n <= .3 ? "close in shade" : "" };
    const l = Object.keys(word).filter(near).sort((a, b) => aim[b][1] - aim[a][1]).map(k => word[k](d[k])).filter(Boolean).slice(0, 3); const wide = l.find(t => / and /.test(t)), rest = l.filter(t => t !== wide); return l.length ? "It is " + (wide && rest.length ? list(rest) + ", and " + wide : list(l)) + ", which is what " + label + " asks for." : null;
  }
  /* A whole answer. name: what the occasion is called. style: it is a look and not an occasion. want: one of the quick choices.
     works: nothing needs to change. text: the answer in one line. see: what is going on. options: changes, each with { move, see, title, short, text, helps, then }. free: up to three things to do with the clothes that are on, { title, do }. */
  function answer(x, { occasion, name: label, style, want, goals = [], standing = [], ...how } = {}, n = 6) {
    x = { e: [], ...x }; const now = reads(fitOf(x), occasion), quick = QUICK.find(q => q[0] === want), opinion = !want && !goals.length && !(how.change || []).length, stands = suitsHow(x, occasion), kinds = [...fitOf(x).ext, ...["top", "bot", "lay", "sho"].map(k => fitOf(x)[k])].filter(Boolean).map(p => p.kind);
    const free = freeMoves([...goals, ...(quick ? [quick[2]] : []), ...standing, ...(opinion ? [SAME[(occasion || {}).id] || "effortless"] : [])].filter((g, i, l) => l.indexOf(g) === i), kinds).filter(m => !NEEDS[m.id] || NEEDS[m.id](fitOf(x))).slice(0, 3);
    if (opinion && stands >= WORKS) return { works: true, text: style ? "This already looks " + label + "." : "This works for " + label + ".", see: because(x, occasion, label) || now[0].text, options: [], free: [] };
    const options = moves(x, { ...how, goals, standing, occasion, want: want ? WANT[want] : [] }, n).map(move => {
      const plain = now.map(r => r.text), here = reads(fitOf(x), occasion, move.changed.map(c => c.from)), then = reads(fitOf(move.outfit), occasion), about = r => (FACE[want] || []).includes(r.about), over = here.filter(r => !then.some(q => q.text === r.text)), gone = over.find(about) || !want && over[0] || here.find(about) || over[0], fresh = then.find(r => !plain.includes(r.text) && !here.some(q => q.text === r.text)), by = move.now - move.was;
      return { move, see: want === "warmer" ? cover(fitOf(x)) : (gone || now[0]).text, title: told(move.changed), short: brief(move.changed), text: [move.say, by >= .08 ? "Suits " + label + " better." : by <= -.15 ? "Suits " + label + " less." : ""].filter(Boolean).join(" "), helps: move.helps.map(h => h.name + ": " + h.words.slice(0, 2).join(", and ") + "."), then: fresh ? "Then " + low(fresh.text) : null };
    });
    const text = options.length ? want ? quick[1] + "." : goals.length ? (entry("goal", goals[0]) || { name: "Another way" }).name + "." : stands >= .6 ? "This is close to " + label + "." : stands >= .3 ? "This is halfway to " + label + "." : "This is not quite " + label + " yet." : want ? "Nothing in your closet makes this " + low(quick[1]) + "." : goals.length ? "Nothing in your closet helps with that." : "Nothing in your closet suits " + label + " better with this.";
    return { works: false, text, see: want === "warmer" ? cover(fitOf(x)) : (now.find(r => (FACE[want] || []).includes(r.about)) || now[0]).text, options, free };
  }

  /* ── patterns in what was worn ──
     True patterns in what Rev wears, each with an outfit to try: [{ id, text, outfit, effect }], those that say why something keeps happening before those that only count. Only Rev's own clothes count, and nothing is said before there is enough to go by.
     log: day -> outfit. saved: outfits. ctx: day -> { at }, the occasion it was put on for. names: occasion -> what it is called. since: id -> the day it came in. */
  function habits({ log = {}, saved: kept = [], today, ctx = {}, names = {}, since = {} }) {
    const own = [...byId.values()].filter(p => !p.demo), mine = new Set(own.map(p => p.id)), ago = d => Math.round((Date.parse(today) - Date.parse(d)) / 864e5), parts = v => [...new Set([v[0], v[1], ...(v[2] || []).map(l => l[0]), v[3]])].filter(Boolean), days = Object.keys(log).filter(d => d <= today && parts(log[d]).some(i => mine.has(i))).sort().reverse(); if (own.length < 10 || days.length < 14) return [];
    const fit = v => { const l = v[2] && v[2][0], x = { t: top.findIndex(p => p.id === v[0]), b: v[0] === v[1] ? null : bot.findIndex(p => p.id === v[1]), l: l ? lay.findIndex(p => p && p.id === l[0]) : Math.max(0, lay.indexOf(null)), open: !!(l && l[1]), s: v[3] ? sho.findIndex(p => p.id === v[3]) : null, e: [] }; return [x.t, x.b, x.l, x.s].some(i => i === -1) ? null : x; };
    const wears = new Map(own.map(p => [p.id, days.filter(d => parts(log[d]).includes(p.id))])), choice = p => own.filter(q => q.k === p.k).length, sayName = p => "the " + (own.some(q => q !== p && called(q) === called(p)) && p.n ? low(p.n.split(",")[0]) : called(p)), times = n => n === 2 ? "twice" : n + " times", { usual } = every(), found = [], used = new Set();
    /* The best outfit with one piece in it and without another, for whatever it suits best. */
    const best = (w, without, v) => { const { list, ds } = every(), all = list.filter(x => { const l = idsOf(x); return (!w || l.includes(w)) && !(without || []).some(i => l.includes(i)) && l.filter(Boolean).every(i => mine.has(i)) && fine(x); }).slice(0, 600); if (!all.length) return null; let top_ = null; const d = [...looksOf(all, P), ...ds]; for (const o of v ? [v] : occasions) { const odds = oddsOf(o, [...all, ...list], d), rest = odds.slice(all.length); let at = 0; for (let i = 1; i < all.length; i++) if (odds[i] > odds[at]) at = i; const s = share(rest, odds[at]); if (!top_ || s > top_.s) top_ = { s, x: all[at] }; } return top_.x; };
    const add = (key, text, x, before) => { if (x) found.push({ id: key.slice(0, 40), text: cap(text), outfit: Array.isArray(x) ? x : saved(x), effect: before && !Array.isArray(x) ? effectOf(measured(before), measured(x), usual).map(e => e[1]) : [] }); };
    for (const p of [...own].sort((a, b) => wears.get(b.id).length - wears.get(a.id).length)) {
      const w = wears.get(p.id); if (w.length < 3 || used.has(p.id)) continue; const as = log[w[0]], key = v => JSON.stringify([v[0], v[1], v[2] || [], v[3] || null]), before = fit(as);
      if (["top", "one"].includes(p.k) && w.every(d => key(log[d]) === key(as)) && w.length < days.length * .8) { used.add(p.id); for (const i of parts(as)) used.add(p.id + i); add("same:" + p.id, "you wore " + sayName(p) + " " + times(w.length) + ", always in the same outfit.", best(p.id, parts(as).filter(i => i !== p.id && byId.has(i) && choice(byId.get(i)) > 1).slice(0, 2)) || best(p.id, []), before); continue; }
      if (w.length < 4) continue; const y = parts(as).map(i => byId.get(i)).filter(q => q && q !== p && mine.has(q.id) && choice(q) > 2 && !used.has(q.id + p.id) && wears.get(q.id).length < days.length * .8 && w.every(d => parts(log[d]).includes(q.id)))[0]; if (y) { used.add(p.id + y.id); add("together:" + p.id + ":" + y.id, "you wore " + sayName(p) + " " + times(w.length) + ", each time with " + sayName(y) + ".", best(p.id, [y.id]), before); }
    }
    for (const p of own) { if (!p.open) continue; const w = days.filter(d => (log[d][2] || []).some(l => l[0] === p.id)), how = d => log[d][2].find(l => l[0] === p.id)[1]; if (w.length < 4 || !w.every(d => !!how(d) === !!how(w[0]))) continue; const x = fit(log[w[0]]); if (x && fine({ ...x, open: !x.open })) add("way:" + p.id, "you wore " + sayName(p) + " " + times(w.length) + ", always " + (how(w[0]) ? "open" : "closed") + ".", { ...x, open: !x.open }, x); }
    for (const at of Object.keys(names)) { const w = days.filter(d => (ctx[d] || {}).at === at); if (w.length < 5) continue; const p = own.map(q => [q, w.filter(d => parts(log[d]).includes(q.id)).length]).filter(([q, n]) => n >= w.length * .8 && choice(q) > 2).sort((a, b) => b[1] - a[1])[0]; if (p) add("carries:" + at + ":" + p[0].id, sayName(p[0]) + " " + (more(p[0]) ? "were" : "was") + " in " + p[1] + " of your " + w.length + " outfits for " + names[at] + ".", best(null, [p[0].id], occasions.find(v => v.id === at)), fit(log[w[0]])); }
    const own_ = v => v && parts(v).every(i => mine.has(i)) && fit(v), liked = kept.map(v => [v, own_(v)]).filter(([, x]) => x), worn = days.slice(0, 20).map(d => own_(log[d])).filter(Boolean);
    if (liked.length > 3 && worn.length > 9) { const a = worn.map(x => measured(x)), b = liked.map(([, x]) => measured(x)), avg = (l, k) => mean(l.map(m => m[k])), [k, v] = Object.keys(CHANGES).filter(q => q !== "layered").map(q => [q, (avg(b, q) - avg(a, q)) / (usual[q] || 1)]).sort((p, q) => Math.abs(q[1]) - Math.abs(p[1]))[0], word = CHANGES[k][v > 0 ? 0 : 1], wornOn = o => days.find(d => JSON.stringify(log[d]) === JSON.stringify(o)) || "";
      if (Math.abs(v) >= .8) add("saved:" + k, "the outfits you save " + (noun([k, word]) ? "have " : "are ") + word + " than the ones you wear.", [...liked].sort((p, q) => wornOn(p[0]) < wornOn(q[0]) ? -1 : 1)[0][0]); }
    for (const p of own) { const w = wears.get(p.id), n = ago(w[0] || today), weeks = k => k > 120 ? Math.round(k / 30) + " months" : Math.round(k / 7) + " weeks"; if (w.length && n >= 60) add("waiting:" + p.id, sayName(p) + " " + (more(p) ? "were" : "was") + " last worn " + weeks(n) + " ago.", p.k === "ext" ? null : best(p.id, [])); else if (!w.length && since[p.id] && ago(since[p.id]) >= 30) add("new:" + p.id, sayName(p) + " came in " + weeks(ago(since[p.id])) + " ago and " + (more(p) ? "have" : "has") + " not been worn yet.", p.k === "ext" ? null : best(p.id, [])); }
    return found;
  }
  return { suitsHow, moves, told, brief, answer, habits };
}
