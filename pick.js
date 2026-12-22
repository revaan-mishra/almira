/* Which outfit a spin lands on. No page or storage in here, so it can be tested on its own (see tests/). */

/* Where one wheel may stop. `at` is null when the wheel does not turn. */
function stops({ ids, cur, hold }, dirty, name) {
  if (hold) return { at: null };
  const others = ids.map((_, i) => i).filter(i => i !== cur), clean = others.filter(i => !dirty.has(ids[i]));
  if (clean.length) return { at: clean };
  if (ids.length < 2) return { at: null, note: "Only one " + name + " in the closet" };
  if (!dirty.has(ids[cur])) return { at: null, note: "Only one clean " + name };
  return { at: others, note: "Every " + name + " is in the wash" };
}

/* Repeats are always possible: only the wash rules a piece out. These set how much less likely a repeat is. */
const REPEAT = .2, REST = 7;                                // an outfit worn today or yesterday has a fifth of its chance, climbing back to all of it by a week later
const LEAST = .5, MEMORY = 30;                              // a favourite keeps at least half the chance of the least-worn piece, and only the last thirty days are counted
const daysAgo = (day, today) => Math.max(0, Math.round((Date.parse(today) - Date.parse(day)) / 864e5));

/* top, bot: { ids, cur, hold }. dirty: ids in the wash. log: day -> [top, bottom]. Days are written YYYY-MM-DD.
   Returns the index each wheel stops on, or null for a wheel that stays put, and anything worth telling the person. */
export function pickOutfit({ top, bot, dirty = [], log = {}, today, rnd = Math.random }) {
  const wash = new Set(dirty), T = stops(top, wash, "top"), B = stops(bot, wash, "bottom");
  const notes = [T.note, B.note].filter(Boolean); if (!T.at && !B.at) return { top: null, bot: null, notes };
  const wears = {}, last = {};                              // last: days since each pair was worn
  for (const day in log) {
    const [t, b] = log[day], ago = daysAgo(day, today), pair = t + "|" + b; last[pair] = Math.min(ago, last[pair] ?? Infinity);
    if (ago < MEMORY) { wears[t] = (wears[t] || 0) + 1; wears[b] = (wears[b] || 0) + 1; }
  }
  const lean = (ids, at) => { const n = i => wears[ids[i]] || 0, low = Math.min(...at.map(n)); return i => Math.max(LEAST, 1 / (1 + n(i) - low)); };
  const rested = (t, b) => { const ago = last[top.ids[t] + "|" + bot.ids[b]] ?? REST; return Math.min(1, REPEAT + (1 - REPEAT) * Math.max(0, ago - 1) / (REST - 1)); };
  const ts = T.at || [top.cur], bs = B.at || [bot.cur], lt = lean(top.ids, ts), lb = lean(bot.ids, bs);
  const pairs = ts.flatMap(t => bs.map(b => ({ t, b, odds: lt(t) * lb(b) * rested(t, b) })));
  let r = rnd() * pairs.reduce((a, p) => a + p.odds, 0), i = 0; while (i < pairs.length - 1 && (r -= pairs[i].odds) >= 0) i++;
  return { top: T.at && pairs[i].t, bot: B.at && pairs[i].b, notes };
}
