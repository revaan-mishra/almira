/* Which outfits suit a vibe. An outfit is described by neutral traits, and a vibe leans towards some of them. No outfit is ever marked as wrong.
   No page or storage in here, so it can be tested on its own (see tests/). */
import { lab } from "./cut.js?v=50";

/* What each kind of piece usually is, until Rev says otherwise. fit 1 slim, 3 loose. dress 1 casual, 3 smart. weight 1 light, 3 heavy. pat 0 plain, 1 fine, 2 bold.
   open: it opens at the front, so as a layer it can be worn open. */
export const KINDS = {
  top: {
    tee: { n: "T-shirt", fit: 2, dress: 1, weight: 1 }, shirt: { n: "Shirt", fit: 2, dress: 3, weight: 1, open: true }, polo: { n: "Polo", fit: 2, dress: 2, weight: 1 },
    knit: { n: "Sweater", fit: 2, dress: 2, weight: 2 }, cardigan: { n: "Cardigan", fit: 2, dress: 2, weight: 2, open: true }, hoodie: { n: "Hoodie", fit: 3, dress: 1, weight: 3 },
    sweat: { n: "Sweatshirt", fit: 2, dress: 1, weight: 2 }, blouse: { n: "Blouse", fit: 2, dress: 3, weight: 1 }, tank: { n: "Tank top", fit: 1, dress: 1, weight: 1 }
  },
  lay: {
    jacket: { n: "Jacket", fit: 2, dress: 2, weight: 2, open: true }, blazer: { n: "Blazer", fit: 2, dress: 3, weight: 2, open: true }, coat: { n: "Coat", fit: 3, dress: 3, weight: 3, open: true },
    overshirt: { n: "Overshirt", fit: 3, dress: 2, weight: 2, open: true }, cardigan: { n: "Cardigan", fit: 2, dress: 2, weight: 2, open: true }, hoodie: { n: "Hoodie", fit: 3, dress: 1, weight: 3, open: true },
    knit: { n: "Sweater", fit: 2, dress: 2, weight: 2 }, vest: { n: "Vest", fit: 2, dress: 2, weight: 1, open: true }
  },
  bot: {
    jeans: { n: "Jeans", fit: 2, dress: 1, weight: 2 }, trousers: { n: "Trousers", fit: 2, dress: 3, weight: 2 }, chinos: { n: "Chinos", fit: 2, dress: 2, weight: 2 },
    cargos: { n: "Cargo pants", fit: 3, dress: 1, weight: 2 }, easy: { n: "Loose pants", fit: 3, dress: 1, weight: 1 }, joggers: { n: "Joggers", fit: 2, dress: 1, weight: 2 },
    leggings: { n: "Leggings", fit: 1, dress: 1, weight: 1 }, skirt: { n: "Skirt", fit: 2, dress: 2, weight: 1 }, shorts: { n: "Shorts", fit: 2, dress: 1, weight: 1 }
  },
  sho: {
    trainers: { n: "Sneakers", fit: 2, dress: 1, weight: 1 }, runners: { n: "Running shoes", fit: 3, dress: 1, weight: 1 }, boots: { n: "Boots", fit: 3, dress: 2, weight: 3 },
    loafers: { n: "Loafers", fit: 1, dress: 3, weight: 1 }, formal: { n: "Dress shoes", fit: 1, dress: 3, weight: 2 }, heels: { n: "Heels", fit: 1, dress: 3, weight: 1 }, flats: { n: "Flats", fit: 1, dress: 2, weight: 1 }, sandals: { n: "Sandals", fit: 2, dress: 1, weight: 1 }
  },
  one: { dress: { n: "Dress", fit: 2, dress: 2, weight: 1 }, jumpsuit: { n: "Jumpsuit", fit: 2, dress: 2, weight: 2 }, overalls: { n: "Overalls", fit: 3, dress: 1, weight: 2 } },
  ext: Object.fromEntries(Object.entries({ hat: "Hat", scarf: "Scarf", tie: "Tie", belt: "Belt", bag: "Bag", watch: "Watch", glasses: "Glasses", jewel: "Jewellery", socks: "Socks", tights: "Tights" }).map(([k, n]) => [k, { n, fit: 2, dress: 2, weight: 1 }]))
};
/* What there is to say about the cut of a piece, beyond the details above: [value, what it is called]. And which of it Rev is asked for on what; the photo reader may fill in all of it. */
export const CUT = {
  rise: [["low", "Low"], ["mid", "Mid"], ["high", "High"]], length: [["short", "Short"], ["hip", "To the hip"], ["long", "Long"]], neck: [["round", "Round"], ["v", "V"], ["scoop", "Deep"], ["collar", "Collar"], ["high", "High"]],
  leg: [["slim", "Slim"], ["straight", "Straight"], ["wide", "Wide"], ["flared", "Flared"], ["tapered", "Tapered"]], sleeve: [["none", "None"], ["short", "Short"], ["long", "Long"]], surface: [["matt", "Matt"], ["shiny", "Shiny"], ["textured", "Textured"]],
  pattern: [["plain", "Plain"], ["stripes", "Stripes"], ["checks", "Checks"], ["dots", "Dots"], ["flowers", "Flowers"], ["print", "Print"]]
};
export const CUT_FOR = { top: ["length", "neck", "surface"], bot: ["rise", "surface"], lay: ["surface"], one: ["neck", "surface"], sho: ["surface"], ext: [] };
/* The rails in the closet, in the order they hang: what people call these clothes, and the kinds on each. */
export const RAILS = [["Jackets and coats", "jacket", "coat", "overshirt", "vest"], ["Blazers", "blazer"], ["Hoodies", "hoodie", "sweat"], ["Shirts", "shirt", "blouse"], ["Polos", "polo"], ["T-shirts", "tee", "tank"], ["Sweaters", "knit", "cardigan"], ["Dresses", "dress"], ["Jumpsuits and overalls", "jumpsuit", "overalls"], ["Jeans", "jeans"], ["Pants", "trousers", "chinos", "cargos", "easy", "joggers", "leggings"], ["Skirts", "skirt"], ["Shorts", "shorts"], ["Sneakers", "trainers", "runners"], ["Boots", "boots"], ["Smart shoes", "loafers", "formal", "heels", "flats"], ["Sandals", "sandals"], ["Hats", "hat"], ["Scarves and ties", "scarf", "tie"], ["Belts", "belt"], ["Bags", "bag"], ["Glasses", "glasses"], ["Watches and jewellery", "watch", "jewel"], ["Socks and tights", "socks", "tights"]];
const REST = { lay: "Other layers", top: "Other tops", bot: "Other bottoms", one: "Other one-pieces", sho: "Other shoes", ext: "Other extras" };
export const railOf = (k, kind) => { const r = RAILS.find(r => r.includes(kind, 1)); return r ? r[0] : REST[k]; };
const place = n => { const i = RAILS.findIndex(r => r[0] === n); return i < 0 ? RAILS.length : i; };
/* Pieces on their rails: [[name, [piece, ...]], ...]. kind: tells what a piece is. */
export function rails(items, kind) {
  const by = new Map(); for (const x of items) { const n = railOf(x.k, kind(x)); by.set(n, [...(by.get(n) || []), x]); } return [...by].sort((a, b) => place(a[0]) - place(b[0]));
}
const OTHER = { n: "Something else", fit: 2, dress: 2, weight: 2 };
for (const k in KINDS) if (k !== "ext") KINDS[k].other = OTHER;

/* What is known about a piece: the usual for its kind, then what came with it (f), then what Rev said. */
export function factsOf(it, said = {}) {
  const f = { ...it.f, ...said }, set = KINDS[it.k] || {}, any = Object.values(KINDS).find(s => s[f.kind]), kind = set[f.kind] || (any && any[f.kind]) || OTHER, { n, ...usual } = kind;
  return { pat: 0, open: false, over: false, ...usual, ...f, kind: kind === OTHER ? "other" : f.kind };
}
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
/* A piece as the scoring sees it. */
export function wear(it, said) { const f = factsOf(it, said), t = [0, 0, 0]; lab(...rgb(it.tone), t, 0); return { ...f, id: it.id, L: t[0], a: t[1], b: t[2], C: Math.hypot(t[1], t[2]) }; }

/* How much of each piece shows: top, bottom, layer, shoes. A closed layer hides the top but for its collar, where a colour or a pattern still speaks up: that is SPEAKS. */
const SHOWS = { none: [.5, .4, 0, .1], open: [.2, .38, .32, .1], shut: [.07, .4, .43, .1] }, SPEAKS = { none: [1, 1, 0, .6], open: [1, 1, 1, .6], shut: [.55, 1, 1, .6] };
const lim = v => v < 0 ? 0 : v > 1 ? 1 : v;
export const TRAITS = ["dark", "black", "contrast", "colour", "spread", "pattern", "dress", "mix", "loose", "heavy", "layered"];
/* An outfit { top, bot, lay, open, sho }, each piece from wear(), described from 0 to 1 on every trait. A dress is both the top and the bottom. */
export function describe({ top, bot, lay, open, sho }) {
  const P = [top, bot, lay, sho], how = lay ? open ? "open" : "shut" : "none", share = SHOWS[how], speaks = SPEAKS[how];
  let sum = 0, L = 0, dress = 0, loose = 0, heavy = 0, lo = 100, hi = 0, colour = 0, spread = 0, off = 0, pat = 0, pats = 0, d0 = 3, d1 = 1; const kinds = [];
  for (let i = 0; i < 4; i++) {
    const p = P[i], s = share[i]; if (!p) continue;
    sum += s; L += s * p.L; dress += s * p.dress; loose += s * p.fit; heavy += s * p.weight; kinds.push(p.kind);
    const seen = speaks[i];
    if (p.L < lo) lo = p.L; if (p.L > hi) hi = p.L; if (p.dress < d0) d0 = p.dress; if (p.dress > d1) d1 = p.dress;
    off = Math.max(off, seen * (Math.max(0, p.L - 14) / 16 + p.C / 14)); colour = Math.max(colour, seen * p.C); pat = Math.max(pat, seen * p.pat); pats += seen * p.pat;
    for (let j = 0; j < i; j++) { const q = P[j]; if (q) spread = Math.max(spread, Math.min(seen, speaks[j]) * Math.hypot(p.a - q.a, p.b - q.b)); }
  }
  return { dark: lim(1.15 - L / sum / 60), black: lim(1 - off), contrast: lim((hi - lo) / 55), colour: lim(colour / 55), spread: lim(spread / 45), pattern: lim((pat + .5 * (pats - pat)) / 2.4), dress: (dress / sum - 1) / 2, mix: lim((d1 - d0) / 2), loose: (loose / sum - 1) / 2, heavy: (heavy / sum - 1) / 2, layered: lay ? 1 : 0, kinds };
}

/* What an outfit is for, and how it looks. g: "for" an occasion, or "in" a style. want: trait -> [where it leans, how much that matters]. kinds: pieces that belong more (or, below zero, less).
   These are starting points only: outfits Rev adds to one soon count for more. */
export const START = [
  { id: "everyday", g: "for", n: "Everyday", want: { dress: [.35, 3], pattern: [0, 1.5], colour: [.1, 2], contrast: [.75, .8], loose: [.5, .8], layered: [0, .6], dark: [.5, .8] }, kinds: { dress: .2, jumpsuit: .1, overalls: .4, tee: 1, polo: .6, knit: .6, jeans: 1.1, chinos: .8, cargos: .3, trainers: 1, boots: .3, hoodie: .2, blazer: -1, formal: -.6, trousers: -.5, easy: -.2 } },
  { id: "work", g: "for", n: "Work", want: { dress: [.7, 5], dark: [.35, 3.5], contrast: [.65, 2], colour: [.3, .8], pattern: [.2, .6], loose: [.45, .5], layered: [.7, .6] }, kinds: { dress: .4, jumpsuit: .4, overalls: -1.2, shirt: .5, blouse: 1, knit: 1.1, cardigan: .9, polo: .3, trousers: .2, chinos: 1.3, easy: .5, skirt: .5, blazer: .5, coat: .4, loafers: 1.1, formal: -.2, flats: .9, heels: .2, boots: .2, hoodie: -2.5, cargos: -1.2, shorts: -1.4, sandals: -1, leggings: -1, tank: -1, trainers: -.4 } },
  { id: "weekend", g: "for", n: "Weekend", want: { dress: [0, 3], contrast: [.7, .5], pattern: [.1, .6], colour: [.1, 1.4], loose: [.75, 1.4], layered: [.3, .3] }, kinds: { dress: .1, jumpsuit: .2, overalls: .9, sweat: 1, knit: .4, tee: .8, hoodie: 1, easy: 1.3, joggers: 1.2, shorts: .8, leggings: .8, trainers: 1.4, runners: 1, sandals: 1, boots: -.8, loafers: -1.4, formal: -1.2, heels: -1.4, jeans: -.2, trousers: -.8 } },
  { id: "datenight", g: "for", n: "Date night", want: { dark: [.95, 3.2], dress: [.94, 3.5], contrast: [.05, 1.6], loose: [.3, 1.5], pattern: [.35, 1.5], layered: [0, .4] }, kinds: { dress: .9, jumpsuit: .5, overalls: -1, polo: .9, shirt: .3, blouse: .8, blazer: .5, jacket: .6, skirt: .8, heels: 1, boots: .8, loafers: .5, trousers: .5, hoodie: -1, knit: -.3, easy: -.6, cargos: -.8 } },
  { id: "party", g: "for", n: "Party", want: { colour: [1, 3], pattern: [1, 2], spread: [.8, 1], contrast: [.8, 1], dress: [.55, .8] }, kinds: { dress: .7, jumpsuit: .6, overalls: -.4, skirt: .6, heels: .7, blouse: .5, jacket: .3, hoodie: -.5 } },
  { id: "formal", g: "for", n: "Formal", want: { dress: [1, 5], contrast: [.8, 1.6], dark: [.7, .8], pattern: [.1, .6], colour: [.1, 1.2], loose: [.3, .4], layered: [.3, .2] }, kinds: { dress: 1.2, jumpsuit: .4, overalls: -1.6, shirt: 1.7, blouse: 1.2, blazer: 1.6, coat: .8, trousers: 1.7, skirt: .5, formal: 1.6, heels: 1.2, loafers: .6, polo: -.8, knit: -1.7, cardigan: -1, trainers: -1.6, runners: -1.6, boots: -.4, sandals: -1.6, tee: -1.4, hoodie: -4, jacket: -1, jeans: -1.4, cargos: -1.6, easy: -1.2, shorts: -1.6 } },
  { id: "street", g: "in", n: "Streetwear", want: { loose: [1, 2], dress: [.1, 1.5], layered: [1, 1.5], contrast: [.7, .8] }, kinds: { jumpsuit: .4, overalls: 1.1, dress: -.6, cargos: 1.2, jeans: 1, hoodie: .5, jacket: .7, overshirt: .7, tee: .5, trainers: .6, runners: .4, boots: .5, trousers: -.6, easy: -.6 } },
  { id: "clean", g: "in", n: "Minimal", want: { pattern: [0, 2.5], spread: [0, 2], colour: [0, 1.5], layered: [0, 2], dark: [.35, 3], contrast: [.45, 1.5], dress: [.4, 3] }, kinds: { dress: .4, jumpsuit: .4, tee: .8, polo: .5, chinos: .4, trainers: .5, hoodie: -3, cargos: -3 } },
  { id: "oldmoney", g: "in", n: "Classic", want: { dress: [.9, 2], dark: [.4, 3], colour: [.25, 1], pattern: [.1, 1], contrast: [.7, 1.5] }, kinds: { dress: .6, overalls: -1, shirt: 1, blouse: .8, knit: .8, cardigan: .6, trousers: .9, chinos: .9, blazer: .8, coat: .8, loafers: 1, flats: .6, hoodie: -1, cargos: -1, trainers: -.4 } },
  { id: "offduty", g: "in", n: "Sporty", want: { dress: [0, 3], contrast: [.3, .5], pattern: [0, 1], colour: [.1, 1], loose: [.7, 1], layered: [0, .5] }, kinds: { dress: -.9, overalls: .1, sweat: 1, knit: .5, tee: .8, tank: .8, hoodie: .9, easy: 1.3, joggers: 1.4, leggings: 1.4, shorts: 1, trainers: 1.4, runners: 1.6, sandals: .4, boots: -1, loafers: -1.4, jeans: -.5, cargos: -.3 } },
  { id: "allblack", g: "in", n: "All black", want: { black: [1, 8], pattern: [0, .5] }, kinds: {} },
  { id: "main", g: "in", n: "Bold", want: { colour: [1, 4], pattern: [1, 2], spread: [1, 1.5], contrast: [1, 1] }, kinds: {} }
];
/* No longer in the set, but still in some closets. */
const GONE = [{ id: "gallery", g: "in", want: { mix: [1, 4], contrast: [.7, 1], spread: [.5, 1], layered: [1, .8], colour: [.35, .5] }, kinds: { cardigan: .6, shirt: .4, overshirt: .6, boots: .4, loafers: .4, cargos: .5, hoodie: -.4 } }];
/* What nobody would wear for it. It comes up only when the closet has nothing else, or once Rev adds an outfit with it. */
const GYM = ["joggers", "leggings", "runners"], NOT = { work: [...GYM, "hoodie", "sweat", "cargos", "shorts", "sandals", "tank"], formal: [...GYM, "hoodie", "sweat", "cargos", "overalls", "shorts", "sandals", "tank", "tee", "jeans", "trainers"], datenight: [...GYM, "hoodie", "sweat", "cargos"], party: GYM, oldmoney: [...GYM, "hoodie", "sweat", "cargos"] }, ODD = .02;
const AIM = new Map([...START, ...GONE].map(v => [v.id, v]));
export const startVibes = () => START.map(v => ({ id: v.id, n: v.n, like: [] }));
/* What Rev made is for an occasion, like most of the set. */
export const groupOf = v => (AIM.get(v.id) || { g: "for" }).g;
const WAS = { offduty: "Off duty", street: "Street", oldmoney: "Old money", clean: "Clean", allblack: "All black", datenight: "Date night", main: "Main character", gallery: "Gallery day" };
/* A list from before there were occasions: what was changed stays as it is, the old names nobody touched become the new ones, and what is new joins in. */
export const grown = list => {
  const have = new Set(list.map(v => v.id)), old = list.map(v => WAS[v.id] === v.n && START.some(s => s.id === v.id) ? { ...v, n: START.find(s => s.id === v.id).n } : v);
  return [...startVibes().filter(v => !have.has(v.id) && !WAS[v.id]), ...old];
};

/* How warm an outfit is, from how heavy it is and whether there is a layer. The stylist and the coach use it; nothing on screen asks for the weather. */
export const warmth = d => .55 * d.heavy + .45 * d.layered;

const KIND = .22;                                          // how much one fitting piece counts next to the traits
const PULL = 1;                                            // how hard a vibe pulls: 0 is plain luck. It pulls harder the more outfits there are, or the many that half fit would drown the few that do
const OWN = .4;                                            // what is left of a starting description after one added outfit; each further one leaves this share again
const SELDOM = .04;                                        // what is left of the chance of a pair hardly anyone wears
const BULK = .5;                                           // a slim layer over a bulkier top is hard to put on, and two thick pieces are hard to move in: these come up half as often

const OWNS = 1.5;                                          // how much an outfit has to belong to this vibe more than to the others
const EVEN = .55;                                           // 0 lets one piece take over a vibe, 1 gives every piece the same share

function toAim(aim, d) { let s = 0; for (const k in aim.want) { const [at, much] = aim.want[k]; s -= much * (d[k] - at) ** 2; } for (const k of d.kinds) s += KIND * (aim.kinds[k] || 0) * 2; return s; }
function apart(d, e) {
  let s = 0; for (const k of TRAITS) if (typeof e[k] === "number") s += (d[k] - e[k]) ** 2;
  if (e.kinds && e.kinds.length) s += KIND * e.kinds.filter(k => !d.kinds.includes(k)).length; return s;
}
/* Measured in steps of the closet's own spread, best at 0, so a vibe finds its closest version in any closet. */
function level(s) {
  let sum = 0, sq = 0, best = -Infinity; for (const v of s) { sum += v; sq += v * v; if (v > best) best = v; }
  const sd = Math.sqrt(Math.max(0, sq / s.length - (sum / s.length) ** 2)); return s.map(v => sd > 1e-6 ? (v - best) / sd : 0);
}
/* How well each described outfit suits the vibe: 0 for the best, further below zero the less it does. vibe: { id, like: [{ d }] }. */
export function suits(vibe, ds) {
  if (!vibe || !ds.length) return ds.map(() => 0);
  const aim = AIM.get(vibe.id), like = (vibe.like || []).map(x => x.d).filter(Boolean); if (!aim && !like.length) return ds.map(() => 0);
  const A = aim && level(ds.map(d => toAim(aim, d))), B = like.length ? level(ds.map(d => -Math.min(...like.map(e => apart(d, e))))) : null;
  if (!B) return A; if (!A) return B; const w = Math.pow(OWN, like.length); return level(A.map((v, i) => w * v + (1 - w) * B[i]));
}
/* The chance of each outfit, as far as the vibe goes. Never nothing: a vibe makes an outfit rare, it never rules one out.
   P: what hangs on each wheel, as { top, bot, lay, sho } lists from wear(), with null for no layer. The outfits to rate give places on those lists (see pick.js). */
export const looksOf = (list, P) => list.map(o => describe({ top: P.top[o.t], bot: o.b === null ? P.top[o.t] : P.bot[o.b], lay: o.l === null || !P.lay ? null : P.lay[o.l], open: o.open, sho: o.s === null || !P.sho ? null : P.sho[o.s] }));
export const chances = (vibe, ds) => { const pull = PULL * Math.sqrt(2 * Math.log(Math.max(2, ds.length))); return suits(vibe, ds).map(v => Math.exp(pull * Math.max(v, -8))); };
const bulk = (t, l) => l && (l.fit < t.fit || l.weight + t.weight > 4) ? BULK : 1;
/* Pairs hardly anyone wears. Nothing is ruled out: they come up seldom, and one that Rev wore or saved comes up like any other. Each: what is worn on the one place and on the other, and when it counts. */
const THICK = ["knit", "sweat", "hoodie", "cardigan"], SOFT = ["joggers", "leggings"], has = (l, x) => l.includes(x.kind);
const ODDPAIRS = [["l", "t", (l, t) => has(THICK, l) && has(THICK, t) && l.weight > 1 && t.weight > 1], ["s", "b", (s, b) => has(["formal", "heels"], s) && has([...SOFT, "shorts"], b) || s.kind === "loafers" && has(SOFT, b)],
  ["l", "b", (l, b) => l.kind === "coat" && b.kind === "shorts" || l.kind === "blazer" && has(SOFT, b)], ["l", "t", (l, t) => l.kind === "blazer" && t.kind === "hoodie"]];
/* The same for two pieces by themselves. x, y: the place each is worn on, as above. */
export const oddPair = (x, a, y, b) => ODDPAIRS.some(([p, q, odd]) => p === x && q === y && odd(a, b) || p === y && q === x && odd(b, a));
const WHEEL = { t: "top", b: "bot", l: "lay", s: "sho" };
/* What each such pair leaves of the chance, worked out once for all pieces on two wheels, so a Shuffle over twenty thousand outfits stays quick. An outfit -> 1, or less. */
function seldom(P, mine) {
  const T = {}; for (const [x, y, odd] of ODDPAIRS) { const A = P[WHEEL[x]] || [], B = P[WHEEL[y]] || [], n = B.length, t = T[x + y] ||= { x, y, n, v: new Float64Array(A.length * n).fill(1), any: false }; A.forEach((a, i) => B.forEach((b, j) => { if (a && b && odd(a, b) && !mine(a.id, b.id)) { t.v[i * n + j] *= SELDOM; t.any = true; } })); }
  const L = Object.values(T).filter(t => t.any); return o => { let r = 1; for (const { x, y, n, v } of L) { const a = o[x], b = o[y]; if (a !== null && b !== null && a !== undefined && b !== undefined) r *= v[a * n + b]; } return r; };
}
/* Whether an outfit holds such a pair. P and mine: as for the rater. */
export const oddOne = (P, mine = () => false) => { const rare = seldom(P, mine); return o => rare(o) < 1; };
/* outfits: [top, bottom, [[layer, open], ...], shoes], as they are saved. Whether two pieces were ever in one of them. */
export function pairsOf(outfits) { const all = new Set(), key = (a, b) => a < b ? a + "|" + b : b + "|" + a; for (const [t, b, l = [], s] of outfits) { const ids = [t, b, ...l.map(x => x[0]), s].filter(Boolean); ids.forEach((x, i) => { for (let j = 0; j < i; j++) all.add(key(x, ids[j])); }); } return (a, b) => all.has(key(a, b)); }
/* shared: whether a piece that suits very well gives way to others, which keeps Shuffle lively. The coach asks without it.
   mine: two ids -> whether Rev wore or saved them together, so an odd pair is no longer odd.
   all: every vibe of the same group. An outfit counts for a vibe by how well it suits it and by how much more it suits it than the others, which keeps vibes apart in any closet. */
export const rater = (vibe, P, all = [], shared = true, mine = () => false, rare = seldom(P, mine)) => (list, ds = vibe ? looksOf(list, P) : list) => {
  const c = chances(vibe, ds), rest = vibe ? all.filter(v => v.id !== vibe.id).map(v => chances(v, ds)) : [];
  let odds = c.map((v, i) => v * Math.pow(v / rest.reduce((sum, r) => sum + r[i], v), OWNS) * (list[i].l === null || !P.lay ? 1 : bulk(P.top[list[i].t], P.lay[list[i].l])) * rare(list[i]));
  if (vibe && shared) for (const of of [o => o.l !== null && P.lay && P.lay[o.l] ? P.lay[o.l].id : P.top[o.t].id, o => (o.b === null ? P.top[o.t] : P.bot[o.b]).id]) odds = even(odds, list.map(of));
  const not = ((vibe && NOT[vibe.id]) || []).filter(k => !(vibe.like || []).some(x => x.d && (x.d.kinds || []).includes(k))); if (not.length) odds = odds.map((v, i) => v * ODD ** ds[i].kinds.filter(k => not.includes(k)).length);
  return odds;
};
/* Takes the edge off a piece that a vibe would otherwise pick nearly every time. */
function even(odds, keys) { const sum = {}; odds.forEach((v, i) => { sum[keys[i]] = (sum[keys[i]] || 0) + v; }); return odds.map((v, i) => v ? v / Math.pow(sum[keys[i]], EVEN) : 0); }

/* Own clothes first: with an own piece of a kind among them, an outfit with a sample of that kind keeps this share of its chance.
   outfits: lists of { kind, demo }. power: 1/3 where the odds are raised to the third power afterwards. */
const SAMPLE = .15;
export function ownFirst(outfits, odds, power = 1) {
  const own = new Set(), much = SAMPLE ** power; for (const o of outfits) for (const x of o) if (!x.demo) own.add(x.kind);
  return own.size ? odds.map((v, i) => { for (const x of outfits[i]) if (x.demo && own.has(x.kind)) v *= much; return v; }) : odds;
}
