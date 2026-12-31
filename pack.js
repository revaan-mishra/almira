/* Pack for a trip: few clothes that together make an outfit for every day. What suits a day comes from the same ratings as Shuffle (rater in style.js); here the outfits of all days are weighed together, against how much there is to carry. */
import { allowed, layers, outfits, possible } from "./pick.js?v=50";

/* room: -1 fewer pieces, 0 as most people pack, 1 more choice. carry: what one more piece costs, next to how well an outfit suits its day. top, bot: how often one is worn before another is better. */
const ROOM = { [-1]: { carry: 2.2, top: 3, bot: 7 }, 0: { carry: .6, top: 2, bot: 3 }, 1: { carry: .2, top: 1, bot: 2 } }, SIZE = { top: 1, bot: 1.3, lay: 1.5, sho: 2 };
const AGAIN = 1.5, PAIR = 2, SAME = 9, NEXT = 1.5, ASKED = 12, THIRD = 3;      // a wear too many, the same top and bottom again, the whole outfit again, the same top the next day, a piece Rev wants with them, a third pair of shoes
const ALL = 9000, SHORT = { top: 14, bot: 7, lay: 5, sho: 4 };                 // up to this many outfits all are weighed; a larger closet is first cut down to the pieces that suit these days best

/* Every outfit worth weighing, and how well each suits each kind of day: 0 for the best ones, less for the others. only: { place: the only pieces that count there }. */
function choices({ top, bot, lay, sho, may, rate, looks, rnd = Math.random }, days, keep, not, only = {}) {
  const c = { top, bot, lay, sho }, out = new Set(not), fine = (k, id) => !out.has(id) && (!only[k] || only[k].has(id)), places = (k, w) => w.ids.map((_, i) => i).filter(i => fine(k, w.ids[i])), at = { t: places("top", top), b: places("bot", bot), l: layers(lay && { ...lay, hold: false }).filter(x => fine("lay", x.at === null ? null : lay.ids[x.at])), s: sho ? places("sho", sho) : [null] }; if (!at.s.length) at.s = [null];
  const find = (at, most) => outfits(possible(at, c, may), allowed(c, may), rnd, most, top.ones), kinds = [...new Set(days)], weigh = (v, list, ds) => rate(v)(list, ds); let list = find(at, 12000); if (!list.length) return null;
  if (at.t.length * Math.max(1, at.b.length) * at.l.length * at.s.length > ALL) {
    const ds = looks(list), get = { top: o => o.t, bot: o => o.b, lay: o => o.l, sho: o => o.s }, rank = kinds.map(v => { const odds = weigh(v, list, ds), order = list.map((_, i) => i).sort((a, b) => odds[b] - odds[a]); return Object.fromEntries(Object.keys(get).map(k => [k, [...new Set(order.slice(0, 3000).map(i => get[k](list[i])))].filter(x => x !== null)])); });
    const few = k => { const got = new Set(c[k] ? c[k].ids.map((id, i) => keep.includes(id) ? i : -1).filter(i => i >= 0) : []); const most = Math.max(SHORT[k], got.size + 4); for (let n = 0; got.size < most && n < 60; n++) for (const r of rank) if (r[k][n] !== undefined && got.size < most) got.add(r[k][n]); return got; }, T = few("top"), B = few("bot"), L = few("lay"), S = few("sho");
    list = find({ t: at.t.filter(i => T.has(i)), b: at.b.filter(i => B.has(i)), l: at.l.filter(x => x.at === null || L.has(x.at) || lay.ids[x.at] === null), s: at.s.filter(i => i === null || S.has(i)) }, 12000); if (!list.length) return null;
  }
  const ds = looks(list), fit = Object.fromEntries(kinds.map(v => { const odds = weigh(v, list, ds), good = Float64Array.from(odds).sort()[Math.floor(odds.length * .98)] || 1; return [v, Float64Array.from(odds, r => Math.max(-9, Math.min(0, Math.log(Math.max(r, 1e-12) / good))))]; })); return { list, fit };
}
/* days: [{ v, o }], o: an outfit or null. free: which of them may change. like: for a day, a question an outfit has to say yes to. Returns false when one of them cannot be dressed. */
function settle({ list, fit }, days, free, { room, keep, w, like = [] }) {
  /* n: how often each piece is worn, by its name, so a cardigan that is a top one day and a layer the next is one piece to carry. */
  const R = ROOM[room] || ROOM[0], n = new Map(), kinds = { lay: new Map(), sho: new Map() }, ids = o => [["top", o.t], ["bot", o.b], ["lay", o.l], ["sho", o.s]].map(([k, i]) => [k, i === null || i === undefined || !w[k] ? null : w[k].ids[i]]).filter(x => x[1] !== null), add = (m, id, by) => { const v = (m.get(id) || 0) + by; if (v) m.set(id, v); else m.delete(id); }, count = (o, by) => { for (const [k, id] of ids(o)) { add(n, id, by); if (kinds[k]) add(kinds[k], id, by); } };
  const asked = new Set(keep), carry = (k, id) => n.has(id) ? 0 : R.carry * SIZE[k] - (asked.has(id) ? ASKED : 0); for (const d of days) if (d.o) count(d.o, 1);
  /* What outfit o would add on day x, next to what the other days wear. */
  const price = (o, q, x) => {
    const t = w.top.ids[o.t]; let p = -q + carry("top", t) + Math.max(0, (n.get(t) || 0) + 1 - R.top) * AGAIN; if (o.b !== null) { const b = w.bot.ids[o.b]; p += carry("bot", b) + Math.max(0, (n.get(b) || 0) + 1 - R.bot) * AGAIN; }
    const l = o.l === null ? null : w.lay.ids[o.l]; if (l !== null) p += carry("lay", l) + (kinds.lay.size > 1 && !kinds.lay.has(l) ? 1 : 0); if (o.s !== null) { const s = w.sho.ids[o.s]; p += carry("sho", s) + (kinds.sho.size > 1 && !kinds.sho.has(s) ? THIRD : 0); }
    for (let y = 0; y < days.length; y++) { const e = days[y].o; if (y === x || !e || e.t !== o.t) continue; if (Math.abs(y - x) === 1) p += NEXT; if (e.b === o.b) p += PAIR + (e.l === o.l && e.open === o.open && e.s === o.s ? SAME : 0); } return p;
  };
  const dress = (x, ban) => { const f = fit[days[x].v]; let best = Infinity, at = -1; for (let i = 0; i < list.length; i++) { if (-f[i] - 60 > best) continue; const o = list[i]; if (ban && ids(o).some(x => x[1] === ban) || like[x] && !like[x](o)) continue; const p = price(o, f[i], x); if (p < best - 1e-9) { best = p; at = i; } } return at; };
  const put = (x, i) => { if (days[x].o) count(days[x].o, -1); days[x].o = list[i]; days[x].q = fit[days[x].v][i]; count(list[i], 1); }, lift = x => { if (days[x].o) { count(days[x].o, -1); days[x].o = null; } };
  const sweep = xs => { for (let k = 0; k < 6; k++) { let moved = false; for (const x of xs) { const was = days[x].o; lift(x); const i = dress(x); if (i < 0) return false; put(x, i); if (days[x].o !== was) moved = true; } if (!moved) break; } return true; }; if (!sweep(free)) return false;
  /* All together: what each day costs next to the days before it. */
  const total = () => { const all = days.map(d => d.o); for (let x = 0; x < days.length; x++) lift(x); let sum = 0; days.forEach((d, x) => { sum += price(all[x], d.q ?? 0, x); d.o = all[x]; count(all[x], 1); }); return sum; };
  /* Then each piece is left at home once, to see whether the bag is better without it. */
  let now = total(); for (let k = 0; k < 3; k++) { let better = false; for (const id of [...n.keys()]) { const wears = d => ids(d.o).some(x => x[1] === id), xs = free.filter(x => wears(days[x])); if (!xs.length || xs.length < days.filter(wears).length || asked.has(id)) continue; const was = days.map(d => [d.o, d.q]); let ok = true; for (const x of xs) lift(x); for (const x of xs) { const j = dress(x, id); if (j < 0) { ok = false; break; } put(x, j); }
    const then = ok ? total() : Infinity; if (then < now - .01) { now = then; better = true; } else { for (let x = 0; x < days.length; x++) lift(x); days.forEach((d, x) => { [d.o, d.q] = was[x]; count(d.o, 1); }); } } if (!better || !sweep(free)) break; now = total(); }
  return true;
}
const told = (days, w) => { const id = (k, i) => i === null || i === undefined || !w[k] ? null : w[k].ids[i], out = days.map(({ v, o }) => ({ v, top: id("top", o.t), bot: id("bot", o.b), lay: id("lay", o.l), open: !!o.open, sho: id("sho", o.s) })); return { days: out, bag: [...new Set(["top", "bot", "lay", "sho"].flatMap(k => out.map(d => d[k])).filter(Boolean))] }; };

/* closet: the wheels top, bot, lay, sho and may, as for pickOutfit, with rate(occasion) -> a rater, looks(list) and rnd. days: the occasion of each day, in order. room: see ROOM. keep: pieces that must come along. not: pieces that stay at home.
   Returns { days: [{ v, top, bot, lay, open, sho }], bag: [ids] }, or null when nothing can be worn. bot is null with a dress, lay without a layer. */
export function pack({ days, room = 0, keep = [], not = [], ...closet }) {
  if (!days.length) return { days: [], bag: [] }; const has = choices(closet, days, keep, not); if (!has) return null; const plan = days.map(v => ({ v, o: null, q: 0 })); return settle(has, plan, plan.map((_, i) => i), { room, keep, w: closet }) ? told(plan, closet) : null;
}
/* Another piece instead of one in the bag. was: the days as pack gave them. Only the days that wore it change, and of those only this piece, unless nothing else goes with the rest. One new piece does for all of them if it can. null when there is nothing else to wear. */
export function swap({ was, id, room = 0, keep = [], not = [], ...closet }) {
  const KS = ["top", "bot", "lay", "sho"], free = was.map((d, i) => KS.some(k => d[k] === id) ? i : -1).filter(i => i >= 0), stay = [...new Set(was.flatMap(d => KS.map(k => d[k])).filter(x => x && x !== id))], at = (k, x) => x ? closet[k].ids.indexOf(x) : null, name = (k, i) => i === null || i === undefined || !closet[k] ? null : closet[k].ids[i];
  /* Where the piece was worn, another one may come; with a dress that is the top and the bottom. */
  const open = (d, k) => d[k] === id || k === "bot" && d.bot === null && d.top === id, like = was.map((d, i) => free.includes(i) ? o => (open(d, "top") || name("top", o.t) === d.top) && (open(d, "bot") || name("bot", o.b) === d.bot) && (open(d, "lay") || name("lay", o.l) === d.lay && (!d.lay || o.open === d.open)) && (open(d, "sho") || name("sho", o.s) === d.sho) : null), only = Object.fromEntries(KS.filter(k => !free.some(i => open(was[i], k))).map(k => [k, new Set(free.map(i => was[i][k]))]));
  for (const strict of [true, false]) {
    const has = choices(closet, free.map(i => was[i].v), [...keep, ...stay], [...not, id], strict ? only : {}); if (!has) continue;
    const plan = was.map((d, i) => ({ v: d.v, q: 0, o: free.includes(i) ? null : { t: at("top", d.top), b: at("bot", d.bot), l: d.lay ? at("lay", d.lay) : closet.lay ? closet.lay.ids.indexOf(null) : null, open: d.open, s: at("sho", d.sho) } })); if (settle(has, plan, free, { room: strict ? -1 : room, keep: keep.filter(x => x !== id), w: closet, ...(strict && { like }) })) return told(plan, closet);
  } return null;
}
