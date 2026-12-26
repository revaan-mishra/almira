/* Which outfit a spin lands on. No page or storage in here, so it can be tested on its own (see tests/). */

/* Where one wheel may stop: any other piece than the one there now. null when the wheel does not turn. */
function stops({ ids, cur, hold }) { const others = ids.map((_, i) => i).filter(i => i !== cur); return hold || !others.length ? null : others; }

/* Repeats are always possible. These set how much less likely one is. */
const REPEAT = .2, REST = 7;                                // an outfit worn today or yesterday has a fifth of its chance, climbing back to all of it by a week later
const LEAST = .5, MEMORY = 30;                              // a favourite keeps at least half the chance of the least-worn piece, and only the last thirty days are counted
const AGAIN = .1, SPINS = 6;                                // a piece from the last spin has this share of its chance, climbing back to all of it six spins later, so a run of spins shows more of the closet
const daysAgo = (day, today) => Math.max(0, Math.round((Date.parse(today) - Date.parse(day)) / 864e5));

const MANY = 50000, CARDS = 12000;                                         // past this many outfits a random fifty thousand are weighed, so a spin never keeps you waiting

/* Every outfit these wheels could land on, each piece as its place on its wheel. t, b, l, s: the places allowed. fits: whether a top and a layer can go together. */
function outfits({ t, b, l, s }, fits, rnd, most = MANY) {
  const out = [], add = (t, b, l, s) => { if (l.at === null || fits(t, l.at)) out.push({ t, b, l: l.at, open: l.open, s }); }, all = t.length * b.length * l.length * s.length, any = a => a[Math.min(a.length - 1, Math.floor(rnd() * a.length))];
  if (all <= most) { for (const x of t) for (const y of b) for (const z of l) for (const w of s) add(x, y, z, w); }
  else for (let i = 0; i < most; i++) add(any(t), any(b), any(l), any(s));
  return out;
}

/* The layers a spin may land on: a piece that opens at the front counts once open and once closed. */
const layers = lay => !lay ? [{ at: null, open: false }] : lay.hold ? [{ at: lay.cur, open: !!lay.open }]
  : lay.ids.flatMap((id, i) => id === null ? [{ at: i, open: false }] : lay.opens && lay.opens[i] ? [{ at: i, open: true }, { at: i, open: false }] : [{ at: i, open: false }]);
const notItself = (top, lay) => (t, l) => lay.ids[l] === null || lay.ids[l] !== top.ids[t];

/* What the wear log says about the pieces on two wheels: how much less likely a much-worn piece is, and an outfit worn in the last week. */
function habits(log, today, top, bot) {
  const wears = {}, last = {};                              // last: days since each pair was worn
  for (const day in log) {
    const [t, b, l, s] = log[day], ago = daysAgo(day, today), pair = t + "|" + b; last[pair] = Math.min(ago, last[pair] ?? Infinity);
    if (ago < MEMORY) for (const id of new Set([t, b, ...(l || []).map(x => x[0]), s])) if (id) wears[id] = (wears[id] || 0) + 1;
  }
  return {
    lean: (ids, at) => { const n = i => wears[ids[i]] || 0, real = at.filter(i => i !== null && ids[i] !== null), low = Math.min(...real.map(n)); return i => i === null || ids[i] === null ? 1 : Math.max(LEAST, 1 / (1 + n(i) - low)); },
    rested: (t, b) => { const ago = last[top.ids[t] + "|" + bot.ids[b]] ?? REST; return Math.min(1, REPEAT + (1 - REPEAT) * Math.max(0, ago - 1) / (REST - 1)); }
  };
}
/* recent: the ids shown by each of the last spins, newest first. */
function newness(recent) { const ago = new Map(); recent.slice(0, SPINS).forEach((ids, k) => { for (const id of ids) if (!ago.has(id)) ago.set(id, k); }); return id => ago.has(id) ? AGAIN + (1 - AGAIN) * ago.get(id) / SPINS : 1; }
/* A place in the list, each as likely as its odds say. */
function draw(odds, rnd) { const sum = odds.reduce((a, b) => a + b, 0); let r = rnd() * sum, i = 0; while (i < odds.length - 1 && (r -= odds[i]) >= 0) i++; return i; }

/* top, bot: { ids, cur, hold }. lay, sho: the same, left out when there is no such wheel. An id of null on the layer wheel stands for no layer;
   lay.opens says for each place whether it opens at the front, lay.open whether the one there now is worn open.
   log: day -> [top, bottom, ...]. Days are written YYYY-MM-DD. rate: gives each of a list of outfits its chance for the vibe.
   recent: the ids shown by each of the last spins, newest first.
   Returns the index each wheel stops on, or null for a wheel that stays put. */
export function pickOutfit({ top, bot, lay, sho, log = {}, today, rate, recent = [], rnd = Math.random }) {
  const T = stops(top), B = stops(bot), stay = { top: null, bot: null, ...(lay && { lay: null, open: lay.open }), ...(sho && { sho: null }) };
  if (!T && !B && (!lay || lay.hold) && (!sho || sho.hold || sho.ids.length < 2)) return stay;
  const { lean, rested } = habits(log, today, top, bot), fresh = newness(recent);
  const ts = T || [top.cur], bs = B || [bot.cur];
  const ls = layers(lay); let ss = [null];
  if (sho) { const others = sho.ids.map((_, i) => i).filter(i => i !== sho.cur); ss = sho.hold || !others.length ? [sho.cur] : others; }
  const apart = notItself(top, lay); let list = outfits({ t: ts, b: bs, l: ls, s: ss }, apart, rnd);
  if (!list.length) list = outfits({ t: ts, b: bs, l: [{ at: lay.ids.indexOf(null), open: false }], s: ss }, apart, rnd);          // a held layer that is also the only top left
  const lt = lean(top.ids, ts), lb = lean(bot.ids, bs), ll = lay ? lean(lay.ids, ls.map(x => x.at)) : () => 1, lss = sho ? lean(sho.ids, ss) : () => 1, vibe = rate ? rate(list) : null;
  const odds = list.map((p, i) => { const o = lt(p.t) * lb(p.b) * ll(p.l) * lss(p.s) * rested(p.t, p.b) * fresh(top.ids[p.t]) * Math.sqrt(fresh(bot.ids[p.b])) * (lay ? fresh(lay.ids[p.l]) : 1) * (sho ? Math.sqrt(fresh(sho.ids[p.s])) : 1) * (vibe ? vibe[i] : 1); return o; });
  const p = list[draw(odds, rnd)], out = { top: T && p.t, bot: B && p.b };
  if (lay) { out.lay = lay.hold ? null : p.l; out.open = p.open; } if (sho) out.sho = sho.hold || p.s === sho.cur ? null : p.s;
  return out;
}

/* One outfit for each vibe, for the lookbook: what is held stays, yesterday's outfit rests, and pieces already shown give way to others.
   raters: one per vibe. Returns { t, b, l, open, s } for each, or an empty list when there is no top or no bottom. The same rnd gives the same looks. */
const SHARP = 3, SHOWN = .00001, SHOWN2 = .04;               // a look for show is chosen more strictly than a spin; what is left of a piece's chance, in front or elsewhere, once another card has it. A piece worn as a top here and a layer there is still the same piece
export function lookbook({ top, bot, lay, sho, log = {}, today, raters, looks, rnd = Math.random }) {
  if (!top.ids.length || !bot.ids.length) return [];
  const on = w => w.hold ? [w.cur] : w.ids.map((_, i) => i);
  const list = outfits({ t: on(top), b: on(bot), l: layers(lay), s: sho ? on(sho) : [null] }, notItself(top, lay), rnd, CARDS), ds = looks ? looks(list) : undefined, shown = {}, done = new Set();
  if (!list.length) return [];
  const { rested } = habits(log, today, top, bot), front = o => o.l !== null && lay.ids[o.l] || top.ids[o.t], less = (id, much) => Math.pow(much, shown[id] || 0), key = o => [o.t, o.b, o.l, o.open, o.s].join();
  return raters.map(rate => {
    const c = rate(list, ds), odds = list.map((o, i) => Math.pow(c[i], SHARP) * rested(o.t, o.b) * less(front(o), SHOWN) * (front(o) === top.ids[o.t] ? 1 : less(top.ids[o.t], SHOWN2)) * less(bot.ids[o.b], SHOWN2) * (sho ? less(sho.ids[o.s], SHOWN2) : 1) * (done.has(key(o)) ? 1e-9 : 1));
    const best = Math.max(...odds) || 1, o = list[draw(odds.map(v => v / best), rnd)]; done.add(key(o)); for (const id of new Set([front(o), top.ids[o.t], bot.ids[o.b], sho && sho.ids[o.s]])) if (id) shown[id] = (shown[id] || 0) + 1; return o;
  });
}
/* Chance that repeats itself: the same number gives the same run, so a day can keep its look. */
export const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/* A few looks to open the day with, each in another vibe and with other clothes. from: which vibe to begin at, so the days take turns. Returns [{ v: place in raters, o: outfit }], fewer when the closet is too small for more. */
export function ideas({ raters, n = 3, from = 0, ...closet }) {
  const step = raters.length % 3 ? 3 : 5, order = raters.map((_, i) => (i * step + from) % raters.length), turn = [...new Set([...order, ...raters.keys()])].slice(0, n), seen = new Set();
  return lookbook({ ...closet, raters: turn.map(i => raters[i]) }).map((o, k) => ({ v: turn[k], o })).filter(({ o }) => { const k = [o.t, o.b, o.l, o.open, o.s].join(); return !seen.has(k) && seen.add(k); });
}
