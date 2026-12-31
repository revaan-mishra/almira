/* What Almira learns from what Rev wears. Only numbers in here, no page and no storage.
   An outfit is seen as the eleven qualities in style.js. What was worn is held against what else was shown that day, so a closet full of black clothes does not pass for a liking for black. Qualities that go together, such as loose and heavy, are taken apart by how they go together in the closet itself.
   Everything learned stays small: it moves the odds a little, and it is only said out loud when it is sure. */
import { TRAITS } from "./style.js?v=50";
/* ENOUGH: how many different outfits it takes. KEEP: how slowly it makes up its mind. HALF: after this many days something worn counts half. STRONG: how hard a lean pulls. LIMIT: and how far the odds of one outfit may ever move, as a power of e. CLEAR: the least that is worth saying, and the least pull of something Rev confirmed. */
export const ENOUGH = 15; const KEEP = 6, HALF = 180, STRONG = 2, LIMIT = .9, CLEAR = .35, N = TRAITS.length;
const mean = l => TRAITS.map((_, i) => l.length ? l.reduce((a, x) => a + x[i], 0) / l.length : 0), clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* An outfit from describe() in style.js, as the eleven numbers used here. */
export const eleven = d => TRAITS.map(t => d[t]);
export { mean };

/* The usual of a closet: the middle and the spread of its outfits, and how the qualities go together. A quality all outfits share has no spread, and teaches nothing. */
export function usualOf(list) {
  const m = mean(list), sd = m.map((v, i) => { const s = Math.sqrt(list.reduce((a, x) => a + (x[i] - v) ** 2, 0) / (list.length || 1)); return s > 1e-6 ? s : 1; }), z = list.map(x => x.map((v, i) => (v - m[i]) / sd[i]));
  return { m, sd, cor: m.map((_, i) => m.map((_, j) => i === j ? 1 : z.length ? clamp(z.reduce((a, q) => a + q[i] * q[j], 0) / z.length, -1, 1) : 0)) };
}

/* What was worn and saved, each as { key, a, x, m }: which outfit, how much it counts, its qualities, and those of what else there was. The newest wearing of an outfit counts whole, and each earlier one half as much as the one after it. */
export function evidence({ log, saved = [], ctx = {}, felt = {}, from = null, today, see, isOwn, usual }) {
  const out = [], times = {}, ids = v => [v[0], v[1], ...(v[2] || []).map(l => l[0]), v[3]].filter(Boolean), key = v => JSON.stringify([v[0], v[1], (v[2] || []).map(l => l[0]), v[3] || null]), seen = v => Array.isArray(v) && v[0] && ids(v).every(isOwn) ? see(v) : null;
  for (const day of Object.keys(log).sort().reverse()) {
    if (from && day < from || day > today || felt[day] === -1) continue; const v = log[day], x = seen(v); if (!x) continue; const k = key(v), again = times[k] = (times[k] ?? -1) + 1, c = ctx[day];
    out.push({ key: k, a: .5 ** again * (c && c.own ? 1.5 : 1) * (felt[day] === 1 ? 1.5 : 1) * .5 ** ((Date.parse(today) - Date.parse(day)) / 864e5 / HALF), x, m: c && c.m ? c.m : usual.m });
  }
  if (!from) for (const v of saved) { const x = seen(v); if (x) out.push({ key: key(v), a: .5, x, m: usual.m }); }      // nobody knows when it was saved, so after starting over it does not count
  return out;
}

/* A matrix the other way round. It always can be: something is added to its diagonal first. */
function inverse(A) {
  const B = A.map((r, i) => [...r, ...r.map((_, j) => i === j ? 1 : 0)]);
  for (let i = 0; i < N; i++) { let p = i; for (let r = i + 1; r < N; r++) if (Math.abs(B[r][i]) > Math.abs(B[p][i])) p = r; [B[i], B[p]] = [B[p], B[i]]; const d = B[i][i]; B[i] = B[i].map(v => v / d); for (let r = 0; r < N; r++) if (r !== i) { const f = B[r][i]; if (f) B[r] = B[r].map((v, j) => v - f * B[i][j]); } }
  return B.map(r => r.slice(N));
}
const times = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((a, v, k) => a + v * B[k][j], 0)));
/* w: how far each quality pulls, up or down. se: how unsure that is. n: how many different outfits it rests on. */
export function learn(ev, usual) {
  const all = ev.reduce((a, e) => a + e.a, 0), sq = ev.reduce((a, e) => a + e.a * e.a, 0), g = TRAITS.map((_, i) => ev.reduce((a, e) => a + e.a * (e.x[i] - e.m[i]) / usual.sd[i], 0)), H = inverse(usual.cor.map((r, i) => r.map((v, j) => all * v + (i === j ? KEEP : 0)))), V = times(times(H, usual.cor), H);
  return { w: H.map(r => r.reduce((a, v, j) => a + v * g[j], 0)), se: V.map((r, i) => Math.sqrt(Math.max(0, sq * r[i]))), n: new Set(ev.map(e => e.key)).size };
}
/* What it acts on: only what goes beyond its own doubt. pins: what Rev said about a quality, 1, -1 or 0 for "not really", which always wins. */
export const leans = ({ w, se, n }, pins) => TRAITS.map((t, i) => { const l = n < ENOUGH ? 0 : Math.sign(w[i]) * Math.max(0, Math.abs(w[i]) - se[i]), p = pins[t]; return p === 0 ? 0 : p ? p * Math.max(CLEAR, l * p) : l || 0; });
/* What each outfit's odds are multiplied by, next to the others it is weighed with. power: a third for places that raise these odds to the third power, so the limit holds there too. */
export function boost(leans, xs, usual, power = 1) { const m = mean(xs); return xs.map(x => Math.exp(clamp(STRONG * leans.reduce((a, l, i) => a + (l ? l * (x[i] - m[i]) / usual.sd[i] : 0), 0), -LIMIT, LIMIT) * power)); }

const SAY = {
  dark: ["You reach for darker outfits.", "You reach for lighter outfits."], black: ["You like black from top to bottom."], contrast: ["You like light against dark.", "You like pieces close in shade."], colour: ["You like one strong colour.", "You keep colours quiet."], spread: ["You mix colours freely.", "You stay with one family of colours."],
  pattern: ["You pick patterns.", "You prefer plain."], dress: ["You dress up a little.", "You keep it casual."], mix: ["You like smart next to casual.", "You keep smart with smart and casual with casual."], loose: ["You reach for looser fits.", "You reach for slimmer fits."], heavy: ["You like heavier fabrics.", "You like lighter fabrics."], layered: ["You like adding a layer.", "You would rather skip the layer."]
};
export const sentence = (trait, up) => SAY[trait][up ? 0 : 1] || null;
/* What is sure enough to say, the strongest first. What Rev already answered is not asked again. */
export const sayings = ({ w, se, n }, pins) => n < ENOUGH ? [] : TRAITS.map((trait, i) => ({ trait, up: w[i] > 0, text: sentence(trait, w[i] > 0), much: Math.abs(w[i]), sure: Math.abs(w[i]) >= Math.max(CLEAR, 3 * se[i]) })).filter(q => q.sure && q.text && pins[q.trait] === undefined).sort((a, b) => b.much - a.much).slice(0, 3).map(({ trait, up, text }) => ({ trait, up, text }));
