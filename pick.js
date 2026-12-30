/* Which outfit a spin lands on. No page or storage in here, so it can be tested on its own (see tests/). */

/* Where one wheel may stop: any other piece than the one there now. null when the wheel does not turn. */
function stops({ ids, cur, hold }) { const others = ids.map((_, i) => i).filter(i => i !== cur); return hold || !others.length ? null : others; }

/* Repeats are always possible. These set how much less likely one is. */
const REPEAT = .2, MEMORY = 30, SPINS = 6;                  // an outfit worn today or yesterday has a fifth of its chance, climbing back to all of it some days later. Wears are counted over the last thirty days, and what was shown over the last six spins
/* How that goes is up to Rev. rest: after how many days an outfit has all of its chance again. least: what a favourite keeps of the chance of the least-worn piece. again: the share a piece from the last spin has. */
export const habitsOf = ({ rest = 7, less = false, vary = 1 } = {}) => ({ rest, least: less ? .25 : .5, again: [.3, .1, .02][vary] ?? .1 });
const USUALLY = habitsOf();
const LIKED = 1.5, AVOIDED = .3;                            // what a colour Rev likes or avoids does to the chance of an outfit
/* tint: id -> 1 for a colour Rev likes, -1 for one to avoid, 0 for any other. What is locked, or is what this is all about (not), stays whatever its colour, so it says nothing. */
function tints(tint, { top, bot, lay, sho }, not) {
  if (!tint) return () => 1; const of = w => w ? w.ids.map(id => id === null || w.hold || id === not ? 0 : tint(id)) : [], t = of(top), b = of(bot), l = of(lay), s = of(sho);
  return o => { const all = [t[o.t], b[o.b], o.l === null ? 0 : l[o.l], o.s === null ? 0 : s[o.s]]; return (all.includes(-1) ? AVOIDED : 1) * (all.includes(1) ? LIKED : 1); };
}
const NOTQUITE = .5;                                        // what is left of the chance of an outfit that was not quite right
const daysAgo = (day, today) => Math.max(0, Math.round((Date.parse(today) - Date.parse(day)) / 864e5));

const MANY = 20000, CARDS = 12000;                                         // past this many outfits a random twenty thousand are weighed, so a spin never keeps you waiting

/* Every outfit these wheels could land on, each piece as its place on its wheel. t, b, l, s: the places allowed. fits: whether a top and a layer can go together.
   ones: which places on the top wheel are a whole outfit by themselves, such as a dress. Those have no bottom (b: null), so each is one outfit and not one for every bottom. */
export function outfits({ t, b, l, s }, fits, rnd, most = MANY, ones) {
  const whole = ones ? t.filter(i => ones[i]) : [], two = whole.length ? t.filter(i => !ones[i]) : t, pairs = two.length * b.length + whole.length, none = [null];
  const out = [], add = (t, b, l, s) => { if (fits(t, b, l.at, s)) out.push({ t, b, l: l.at, open: l.open, s }); }, all = pairs * l.length * s.length, any = a => a[Math.min(a.length - 1, Math.floor(rnd() * a.length))];
  if (all <= most) { for (const x of t) for (const y of ones && ones[x] ? none : b) for (const z of l) for (const w of s) add(x, y, z, w); }
  else for (let i = 0; i < most; i++) { if (whole.length && rnd() * pairs < whole.length) add(any(whole), null, any(l), any(s)); else add(any(two), any(b), any(l), any(s)); }
  return out;
}
const alone = (top, i) => !!(top.ones && top.ones[i]), dressable = (top, bot) => top.ids.length > 0 && (bot.ids.length > 0 || !!top.ones && top.ones.some(Boolean));
/* A locked bottom keeps dresses away, unless one is locked itself. */
const under = (top, bot, ts) => bot.hold && !top.hold && top.ones ? ts.filter(i => !top.ones[i]) : ts;

/* The layers a spin may land on: a piece that opens at the front counts once open and once closed. */
export const layers = lay => !lay ? [{ at: null, open: false }] : lay.hold ? [{ at: lay.cur, open: !!lay.open }]
  : lay.ids.flatMap((id, i) => id === null ? [{ at: i, open: false }] : lay.opens && lay.opens[i] ? [{ at: i, open: true }, { at: i, open: false }] : [{ at: i, open: false }]);
/* Whether these four go together: a piece is never its own layer, and may, when given, has nothing against them. may: ids -> false for an outfit that breaks a rule of Rev's (see rulesOf in more.js); with true as well, the ids are only a part of one. */
export const allowed = ({ top, bot, lay, sho }, may) => (t, b, l, s) => { const x = l === null ? null : lay.ids[l]; return (x === null || x !== top.ids[t]) && (!may || may([top.ids[t], bot.ids[b], x, s === null ? null : sho.ids[s]].filter(Boolean))); };
/* The places that can be part of any outfit at all: what a rule keeps out by itself, or next to something that has only one place, is left out before anything is drawn, so a very large closet does not have to be lucky. */
export function possible(at, c, may) {
  if (!may) return at; const ids = { t: i => c.top.ids[i], b: i => c.bot.ids[i], l: x => x.at === null ? null : c.lay.ids[x.at], s: i => i === null ? null : c.sho.ids[i] }, sure = Object.keys(at).filter(q => at[q].length === 1 && !(q === "b" && at.t.some(i => alone(c.top, i)))).map(q => ids[q](at[q][0])).filter(Boolean);
  return Object.fromEntries(Object.entries(at).map(([q, l]) => [q, l.filter(x => { const id = ids[q](x); return !id || may([...new Set([...sure, id])], true); })]));
}

/* What the wear log says about the pieces on two wheels: how much less likely a much-worn piece is, and an outfit worn in the last week. */
function habits(log, today, top, bot, felt = {}, { rest, least } = USUALLY) {
  const wears = {}, last = {}, off = {};                              // last: days since each pair was worn
  for (const day in log) {
    const [t, b, l, s] = log[day], ago = daysAgo(day, today), pair = t + "|" + b; if (ago <= (last[pair] ?? Infinity)) { last[pair] = ago; if (felt[day]) off[pair] = [day, felt[day]]; }
    if (ago < MEMORY) for (const id of new Set([t, b, ...(l || []).map(x => x[0]), s])) if (id) wears[id] = (wears[id] || 0) + 1;
  }
  return {
    lean: (ids, at) => { const n = i => wears[ids[i]] || 0, real = at.filter(i => i !== null && ids[i] !== null), low = Math.min(...real.map(n)); return i => i === null || ids[i] === null ? 1 : Math.max(least, 1 / (1 + n(i) - low)); },
    rested: (t, b) => { const pair = top.ids[t] + "|" + (b === null ? top.ids[t] : bot.ids[b]), ago = last[pair] ?? rest; return (ago >= rest ? 1 : Math.min(1, REPEAT + (1 - REPEAT) * Math.max(0, ago - 1) / Math.max(1, rest - 1))) * ((off[pair] || [])[1] === -1 ? NOTQUITE : 1); }
  };
}
/* recent: the ids shown by each of the last spins, newest first. */
function newness(recent, again) { const ago = new Map(); recent.slice(0, SPINS).forEach((ids, k) => { for (const id of ids) if (!ago.has(id)) ago.set(id, k); }); return id => ago.has(id) ? again + (1 - again) * ago.get(id) / SPINS : 1; }
/* A place in the list, each as likely as its odds say. */
function draw(odds, rnd) { const sum = odds.reduce((a, b) => a + b, 0); let r = rnd() * sum, i = 0; while (i < odds.length - 1 && (r -= odds[i]) >= 0) i++; return i; }

/* top, bot: { ids, cur, hold }. top.ones: for each place, whether it is a dress or the like, which is a whole outfit by itself; while one is on, what the bottom wheel says does not count. lay, sho: the same, left out when there is no such wheel. An id of null on the layer wheel stands for no layer;
   lay.opens says for each place whether it opens at the front, lay.open whether the one there now is worn open.
   log: day -> [top, bottom, ...]. felt: day -> 1 when it was good, -1 when it was not quite right. Days are written YYYY-MM-DD. rate: gives each of a list of outfits its chance for the vibe.
   recent: the ids shown by each of the last spins, newest first.
   may: false for an outfit that breaks a rule of Rev's. how: see habitsOf. tint: see tints.
   Returns the index each wheel stops on, or null for a wheel that stays put; bot is null too when a dress is what it lands on. none: true when the rules leave nothing else, and then every wheel stays. */
export function pickOutfit({ top, bot, lay, sho, log = {}, felt, today, rate, may, how = USUALLY, tint, recent = [], rnd = Math.random }) {
  const from = alone(top, top.cur), T = stops(top), B = stops(from ? { ...bot, cur: -1 } : bot), stay = { top: null, bot: null, ...(lay && { lay: null, open: lay.open }), ...(sho && { sho: null }) };
  if (!T && (!B || from && top.hold) && (!lay || lay.hold) && (!sho || sho.hold || sho.ids.length < 2)) return stay;
  const { lean, rested } = habits(log, today, top, bot, felt, how), fresh = newness(recent, how.again), hue = tints(tint, { top, bot, lay, sho });
  const ts = under(top, bot, T || [top.cur]), bs = B || (top.ones && !bot.ids.length ? [] : [bot.cur]);
  const ls = layers(lay); let ss = [null];
  if (sho) { const others = sho.ids.map((_, i) => i).filter(i => i !== sho.cur); ss = sho.hold || !others.length ? [sho.cur] : others; }
  const c = { top, bot, lay, sho }, fits = allowed(c, may), find = at => outfits(possible(at, c, may), fits, rnd, MANY, top.ones); let list = find({ t: ts, b: bs, l: ls, s: ss });
  if (!list.length && lay && lay.hold) list = find({ t: ts, b: bs, l: [{ at: lay.ids.indexOf(null), open: false }], s: ss });          // a held layer that is also the only top left
  if (!list.length && (may || top.ones)) { const every = w => w.hold ? [w.cur] : w.ids.map((_, i) => i), now = [top.cur, from ? null : bot.cur, lay ? lay.cur : null, sho ? sho.cur : null].join(); list = find({ t: under(top, bot, every(top)), b: every(bot), l: ls, s: sho ? every(sho) : [null] }).filter(o => [o.t, o.b, lay ? o.l : null, o.s].join() !== now); }          // one of the pieces that are on may stay
  if (!list.length) return { ...stay, none: true };
  const lt = lean(top.ids, ts), lb = lean(bot.ids, bs), ll = lay ? lean(lay.ids, ls.map(x => x.at)) : () => 1, lss = sho ? lean(sho.ids, ss) : () => 1, vibe = rate ? rate(list) : null;
  const odds = list.map((p, i) => { const o = lt(p.t) * lb(p.b) * ll(p.l) * lss(p.s) * rested(p.t, p.b) * fresh(top.ids[p.t]) * Math.sqrt(fresh(bot.ids[p.b])) * (lay ? fresh(lay.ids[p.l]) : 1) * (sho ? Math.sqrt(fresh(sho.ids[p.s])) : 1) * (vibe ? vibe[i] : 1) * hue(p); return o; });
  const p = list[draw(odds, rnd)], out = { top: T && p.t !== top.cur ? p.t : null, bot: p.b !== null && (from || p.b !== bot.cur) ? p.b : null };
  if (lay) { out.lay = lay.hold ? null : p.l; out.open = p.open; } if (sho) out.sho = sho.hold || p.s === sho.cur ? null : p.s;
  return out;
}

/* One outfit for each vibe, for the lookbook: what is held stays, yesterday's outfit rests, and pieces already shown give way to others.
   raters: one per vibe. most: how many outfits to weigh. Returns { t, b, l, open, s } for each, or an empty list when there is no top or no bottom. The same rnd gives the same looks. */
const SHARP = 3, SHOWN = .00001, SHOWN2 = .04;               // a look for show is chosen more strictly than a spin; what is left of a piece's chance, in front or elsewhere, once another card has it. A piece worn as a top here and a layer there is still the same piece
export function lookbook({ top, bot, lay, sho, log = {}, felt, today, raters, looks, may, how, tint, most = CARDS, rnd = Math.random }) {
  if (!dressable(top, bot)) return [];
  const on = w => w.hold ? [w.cur] : w.ids.map((_, i) => i), c = { top, bot, lay, sho }, list = outfits(possible({ t: under(top, bot, on(top)), b: on(bot), l: layers(lay), s: sho ? on(sho) : [null] }, c, may), allowed(c, may), rnd, most, top.ones);
  return list.length ? inTurn(list, raters, { c, log, felt, today, looks, how, tint, rnd }) : [];
}
/* One outfit from the list for each rater in turn. far: in how many pieces each should differ from the ones before it, where the list allows it; one that could only be the same again is null. not: a piece that may be in all of them. */
function inTurn(list, raters, { c: { top, bot, lay, sho }, log, felt, today, looks, how, tint, far = 0, not, rnd }) {
  const ds = looks ? looks(list) : undefined, shown = {}, done = new Set(), dist = far ? list.map(() => 4) : null, hue = tints(tint, { top, bot, lay, sho }, not);
  const { rested } = habits(log, today, top, bot, felt, how), front = o => o.l !== null && lay.ids[o.l] || top.ids[o.t], less = (id, much) => id === not ? 1 : Math.pow(much, shown[id] || 0), key = o => [o.t, o.b, o.l, o.open, o.s].join();
  const odds_ = new Map(), chance = rate => { if (!odds_.has(rate)) odds_.set(rate, rate(list, ds)); return odds_.get(rate); };      // the rail asks for twelve outfits for one occasion
  return raters.map(rate => {
    const need = far ? Math.min(far, dist.reduce((a, b) => Math.max(a, b), 0)) : 0; if (far && !need) return null;
    const c = chance(rate), odds = list.map((o, i) => (need && dist[i] < need ? 0 : 1) * Math.pow(c[i], SHARP) * hue(o) * rested(o.t, o.b) * less(front(o), SHOWN) * (front(o) === top.ids[o.t] ? 1 : less(top.ids[o.t], SHOWN2)) * less(bot.ids[o.b], SHOWN2) * (sho ? less(sho.ids[o.s], SHOWN2) : 1) * (done.has(key(o)) ? 1e-9 : 1));
    const best = Math.max(...odds) || 1, o = list[draw(odds.map(v => v / best), rnd)]; done.add(key(o)); for (const id of new Set([front(o), top.ids[o.t], bot.ids[o.b], sho && sho.ids[o.s]])) if (id) shown[id] = (shown[id] || 0) + 1;
    if (far) list.forEach((p, i) => { dist[i] = Math.min(dist[i], (p.t !== o.t) + (p.b !== o.b) + (p.l !== o.l) + (p.s !== o.s)); }); return o;
  });
}
/* The places on one wheel, those that go best with the rest of the outfit first. k: the wheel. n: how many hang there. now: the outfit that is on, { t, b, l, open, s }. rate: as above. none: the first place is no layer, and stays in front.
   opens, ones: as above. plain: a top that is no dress, for when a bottom is chosen while one is on. may: an outfit -> false when Rev never wears it so; those come last. odd: an outfit -> true for a pair hardly anyone wears; those come before that. */
export function bestFirst({ k, n, now, rate, none = false, opens = [], ones = [], plain, may = () => true, odd = () => false }) {
  const at = Array.from({ length: n }, (_, i) => i).filter(i => !(none && i === 0)), list = at.map(i => k === "top" ? { ...now, t: i, b: ones[i] ? null : now.b } : k === "bot" ? { ...now, t: now.b === null ? plain ?? now.t : now.t, b: i } : k === "lay" ? { ...now, l: i, open: !!opens[i] } : { ...now, s: i });
  const odds = list.length ? rate(list) : [], last = list.map(o => may(o) ? odd(o) ? 1 : 0 : 2); return [...(none ? [0] : []), ...at.map((i, x) => [i, odds[x], last[x]]).sort((a, b) => a[2] - b[2] || b[1] - a[1] || a[0] - b[0]).map(x => x[0])];
}
/* Chance that repeats itself: the same number gives the same run, so a day can keep its look. */
export const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/* A few looks to open the day with, each in another vibe and with other clothes. from: which vibe to begin at, so the days take turns. Returns [{ v: place in raters, o: outfit }], fewer when the closet is too small for more. */
export function ideas({ raters, n = 3, from = 0, ...closet }) {
  const step = raters.length % 3 ? 3 : 5, order = raters.map((_, i) => (i * step + from) % raters.length), turn = [...new Set([...order, ...raters.keys()])].slice(0, n), seen = new Set();
  return lookbook({ ...closet, raters: turn.map(i => raters[i]) }).map((o, k) => ({ v: turn[k], o })).filter(({ o }) => { const k = [o.t, o.b, o.l, o.open, o.s].join(); return !seen.has(k) && seen.add(k); });
}
/* A few outfits with one piece in them: k and i say which wheel it hangs on and where. Each is for another of the n occasions this piece suits best, and differs from the others in two pieces where the closet allows it.
   A top that is also a layer may come up both ways. Returns [{ t, b, l, open, s, v: place in raters }], fewer in a small closet. */
export function around({ k, i, n = 3, top, bot, lay, sho, log = {}, felt, today, raters, looks, may, how, tint, rnd = Math.random }) {
  if (!dressable(top, bot)) return [];
  const c = { top, bot, lay, sho }, id = c[k].ids[i], every = w => w.ids.map((_, x) => x), at = { t: every(top), b: every(bot), l: layers(lay && { ...lay, hold: false }), s: sho ? every(sho) : [null] }, find = (at, most) => outfits(possible(at, c, may), allowed(c, may), rnd, most, top.ones), as = {
    top: () => ({ ...at, t: at.t.filter(x => top.ids[x] === id) }), lay: () => ({ ...at, l: at.l.filter(x => x.at !== null && lay.ids[x.at] === id) }), bot: () => ({ ...at, t: at.t.filter(x => !alone(top, x)), b: [i] }), sho: () => ({ ...at, s: [i] }) };
  const ways = (k === "bot" || k === "sho" ? [k] : ["top", "lay"].filter(q => c[q] && c[q].ids.includes(id))).map(q => as[q]()), withIt = most => ways.flatMap(w => find(w, most / ways.length)), list = withIt(CARDS); if (!list.length) return [];
  /* How much more often this piece is right for an occasion than any other piece would be. */
  const few = list.length > 1500 ? withIt(1500) : list, both = [...few, ...find(at, 1500)], ds = looks ? looks(both) : undefined, mean = l => l.reduce((a, b) => a + b, 0) / l.length;
  const best = raters.map((rate, v) => { const r = rate(both, ds); return { v, more: mean(r.slice(0, few.length)) / (mean(r) || 1) }; }).sort((a, b) => b.more - a.more).slice(0, n).map(x => x.v);
  const seen = v => (l, ds) => raters[v](l, ds).map((r, x) => l[x].l !== null && !l[x].open && lay.ids[l[x].l] !== id && k !== "bot" && k !== "sho" ? r * .4 : r);      // under a closed layer there is little left to see of a top, so that is seldom shown
  return inTurn(list, best.map(seen), { c, log, felt, today, looks, how, tint, far: 2, not: id, rnd }).map((o, x) => o && { ...o, v: best[x] }).filter(Boolean);
}
