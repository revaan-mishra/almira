/* Which outfits suit a vibe. An outfit is described by neutral traits, and a vibe leans towards some of them. No outfit is ever marked as wrong.
   No page or storage in here, so it can be tested on its own (see tests/). */
import { lab } from "./cut.js?v=7";

/* What each kind of piece usually is, until Rev says otherwise. fit 1 slim, 3 loose. dress 1 casual, 3 smart. weight 1 light, 3 heavy. pat 0 plain, 1 fine, 2 bold.
   open: it opens at the front, so as a layer it can be worn open. */
export const KINDS = {
  top: {
    tee: { n: "Tee", fit: 2, dress: 1, weight: 1 }, shirt: { n: "Shirt", fit: 2, dress: 3, weight: 1, open: true }, polo: { n: "Polo", fit: 2, dress: 2, weight: 1 },
    knit: { n: "Knit", fit: 2, dress: 2, weight: 2 }, cardigan: { n: "Cardigan", fit: 2, dress: 2, weight: 2, open: true }, hoodie: { n: "Hoodie", fit: 3, dress: 1, weight: 3 },
    sweat: { n: "Sweatshirt", fit: 2, dress: 1, weight: 2 }
  },
  lay: {
    jacket: { n: "Jacket", fit: 2, dress: 2, weight: 2, open: true }, blazer: { n: "Blazer", fit: 2, dress: 3, weight: 2, open: true }, coat: { n: "Coat", fit: 3, dress: 3, weight: 3, open: true },
    overshirt: { n: "Overshirt", fit: 3, dress: 2, weight: 2, open: true }, cardigan: { n: "Cardigan", fit: 2, dress: 2, weight: 2, open: true }, hoodie: { n: "Hoodie", fit: 3, dress: 1, weight: 3, open: true },
    knit: { n: "Pullover", fit: 2, dress: 2, weight: 2 }, vest: { n: "Vest", fit: 2, dress: 2, weight: 1, open: true }
  },
  bot: {
    jeans: { n: "Jeans", fit: 2, dress: 1, weight: 2 }, trousers: { n: "Trousers", fit: 2, dress: 3, weight: 2 }, chinos: { n: "Chinos", fit: 2, dress: 2, weight: 2 },
    cargos: { n: "Cargos", fit: 3, dress: 1, weight: 2 }, easy: { n: "Easy pants", fit: 3, dress: 1, weight: 1 }, joggers: { n: "Joggers", fit: 2, dress: 1, weight: 2 }, shorts: { n: "Shorts", fit: 2, dress: 1, weight: 1 }
  },
  sho: {
    trainers: { n: "Trainers", fit: 2, dress: 1, weight: 1 }, runners: { n: "Runners", fit: 3, dress: 1, weight: 1 }, boots: { n: "Boots", fit: 3, dress: 2, weight: 3 },
    loafers: { n: "Loafers", fit: 1, dress: 3, weight: 1 }, formal: { n: "Dress shoes", fit: 1, dress: 3, weight: 2 }, sandals: { n: "Sandals", fit: 2, dress: 1, weight: 1 }
  }
};
const OTHER = { n: "Something else", fit: 2, dress: 2, weight: 2 };
for (const k in KINDS) KINDS[k].other = OTHER;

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
/* An outfit { top, bot, lay, open, sho }, each piece from wear(), described from 0 to 1 on every trait. */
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

/* The starting set. want: trait -> [where it leans, how much that matters]. kinds: pieces that belong more (or, below zero, less).
   These are starting points only: outfits Rev adds to a vibe soon count for more. */
export const START = [
  { id: "offduty", n: "Off duty", want: { dress: [0, 3], contrast: [.3, .5], pattern: [0, 1], colour: [.1, 1], loose: [.7, 1], layered: [0, .5] }, kinds: { sweat: 1, knit: .5, tee: .8, hoodie: .7, easy: 1.3, joggers: 1.3, trainers: 1.4, runners: 1.4, sandals: 1, boots: -1, loafers: -1.4, jeans: -.5, cargos: -.3 } },
  { id: "street", n: "Street", want: { loose: [1, 2], dress: [.1, 1.5], layered: [1, 1.5], contrast: [.7, .8] }, kinds: { cargos: 1.2, jeans: 1, hoodie: .5, jacket: .7, overshirt: .7, tee: .5, trainers: .6, runners: .4, boots: .5, trousers: -.6, easy: -.6 } },
  { id: "oldmoney", n: "Old money", want: { dress: [.9, 2], dark: [.4, 3], colour: [.25, 1], pattern: [.1, 1], contrast: [.7, 1.5] }, kinds: { shirt: 1, knit: .8, cardigan: .6, trousers: .9, chinos: .9, blazer: .8, coat: .8, loafers: 1, hoodie: -1, cargos: -1, trainers: -.4 } },
  { id: "clean", n: "Clean", want: { pattern: [0, 2.5], spread: [0, 2], colour: [0, 1.5], layered: [0, 2], dark: [.35, 3], contrast: [.45, 1.5], dress: [.4, 3] }, kinds: { tee: .8, polo: .5, chinos: .4, trainers: .5, hoodie: -3, cargos: -3 } },
  { id: "allblack", n: "All black", want: { black: [1, 8], pattern: [0, .5] }, kinds: {} },
  { id: "datenight", n: "Date night", want: { dark: [.85, 1.5], dress: [1, 3], loose: [.3, 1.5], contrast: [.2, 1.2], pattern: [.35, 1.5], layered: [0, .4] }, kinds: { polo: .9, shirt: .4, blazer: .9, jacket: .6, boots: .6, loafers: .5, trousers: .6, hoodie: -1, knit: -.3, easy: -.6, cargos: -.8 } },
  { id: "main", n: "Main character", want: { colour: [1, 4], pattern: [1, 2], spread: [1, 1.5], contrast: [1, 1] }, kinds: {} },
  { id: "gallery", n: "Gallery day", want: { mix: [1, 4], contrast: [.7, 1], spread: [.5, 1], layered: [1, .8], colour: [.35, .5] }, kinds: { cardigan: .6, shirt: .4, overshirt: .6, boots: .4, loafers: .4, cargos: .5, hoodie: -.4 } }
];
const AIM = new Map(START.map(v => [v.id, v]));
export const startVibes = () => START.map(v => ({ id: v.id, n: v.n, like: [] }));

const KIND = .22;                                          // how much one fitting piece counts next to the traits
const PULL = 1;                                            // how hard a vibe pulls: 0 is plain luck. It pulls harder the more outfits there are, or the many that half fit would drown the few that do
const OWN = .4;                                            // what is left of a starting description after one added outfit; each further one leaves this share again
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
export const looksOf = (list, P) => list.map(o => describe({ top: P.top[o.t], bot: P.bot[o.b], lay: o.l === null || !P.lay ? null : P.lay[o.l], open: o.open, sho: o.s === null || !P.sho ? null : P.sho[o.s] }));
export const chances = (vibe, ds) => { const pull = PULL * Math.sqrt(2 * Math.log(Math.max(2, ds.length))); return suits(vibe, ds).map(v => Math.exp(pull * Math.max(v, -8))); };
const bulk = (t, l) => l && (l.fit < t.fit || l.weight + t.weight > 4) ? BULK : 1;
/* all: every vibe there is. An outfit counts for a vibe by how well it suits it and by how much more it suits it than the others, which keeps vibes apart in any closet. */
export const rater = (vibe, P, all = []) => (list, ds = vibe ? looksOf(list, P) : list) => {
  const c = chances(vibe, ds), rest = vibe ? all.filter(v => v.id !== vibe.id).map(v => chances(v, ds)) : [];
  let odds = c.map((v, i) => v * Math.pow(v / rest.reduce((sum, r) => sum + r[i], v), OWNS) * (list[i].l === null || !P.lay ? 1 : bulk(P.top[list[i].t], P.lay[list[i].l])));
  if (vibe) for (const of of [o => o.l !== null && P.lay && P.lay[o.l] ? P.lay[o.l].id : P.top[o.t].id, o => P.bot[o.b].id]) odds = even(odds, list.map(of));
  return odds;
};
/* Takes the edge off a piece that a vibe would otherwise pick nearly every time. */
function even(odds, keys) { const sum = {}; odds.forEach((v, i) => { sum[keys[i]] = (sum[keys[i]] || 0) + v; }); return odds.map((v, i) => v ? v / Math.pow(sum[keys[i]], EVEN) : 0); }
