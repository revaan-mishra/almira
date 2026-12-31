/* Two devices, one closet: how what is here and what is on the Mac become one, without losing anything and without bringing back what was removed. No page and no clock in here, so it can be tested on its own (see tests/).
   A closet is written as one flat list, { key: value }:
     piece/<id>             { own, facts, ph }: a piece, what Rev said about it, and its photos, each by its fingerprint. Without own it is what Rev said about a sample.
     log/<day>  hidden/<id>  saved/<outfit>  vibe/<id>  like/<occasion>/<outfit>
     more/<name>/<key>      every list in more.js. more/shots/<day> and more/think/<id> also have the fingerprint of their photo, as ph
     set/<name>             every single thing in more.js, and three of the older ones. Only when it is not as it always was
   Three such lists tell what happened: what both had last time (base), what is here (mine) and what is there (theirs). What only one side changed comes from that side. */
import { blank, fill, LARGE, photosOf, stored } from "./data.js?v=50";
import { ABOUT, blankMore, cleanMore, DAYPIC, MAPS, SINGLES, WORN } from "./more.js?v=50";
import { startVibes } from "./style.js?v=50";

const NONE = blankMore(), LATER = ["lay", "sho"], IN_MORE = ["ext", "one"], thing = x => !!x && typeof x === "object" && !Array.isArray(x);
/* The same, whatever order it was written in. */
const text = v => JSON.stringify(v, (_, x) => thing(x) ? Object.fromEntries(Object.keys(x).sort().map(k => [k, x[k]])) : x), eq = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b) || text(a) === text(b);
/* "more/with/2026-12-22" -> ["more", "with", "2026-12-22"]. The last part may have anything in it. */
const cut = k => { const [a, b = "", ...c] = k.split("/"); return a === "more" || a === "like" ? [a, b, c.join("/")] : [a, [b, ...c].join("/")]; };
const defined = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

/* hashes: { name of a photo: its fingerprint }. One of a photo that is not here any more may be in it too. */
export function flat(S, M, hashes = {}) {
  const s = blank(), m = cleanMore(M), x = stored(S), d = {}; fill(s, x.state, x.extras);
  for (const { id, ...own } of [...s.own, ...m.items]) d["piece/" + id] = { own, facts: s.facts[id] || {}, ph: Object.fromEntries(photosOf({ id, ...own }, true).filter(n => hashes[n]).map(n => [n, hashes[n]])) };
  for (const id of Object.keys(s.facts)) d["piece/" + id] = d["piece/" + id] || { facts: s.facts[id] };
  for (const k of Object.keys(s.log)) d["log/" + k] = s.log[k]; for (const id of s.hidden) d["hidden/" + id] = true; for (const o of s.saved) d["saved/" + JSON.stringify(o)] = true;
  for (const v of s.vibes || []) { d["vibe/" + v.id] = { n: v.n }; for (const y of v.like) d["like/" + v.id + "/" + JSON.stringify(y.o)] = y.d; }
  for (const n of MAPS) for (const k of Object.keys(m[n])) d["more/" + n + "/" + k] = n === "shots" ? defined({ ...m[n][k], ph: hashes[k + DAYPIC] }) : n === "think" ? defined({ ...m[n][k], ph: hashes[k] }) : m[n][k];
  for (const n of SINGLES) if (!eq(m[n], NONE[n])) d["set/" + n] = m[n]; if (!s.layers) d["set/layers"] = false; if (s.front) d["set/front"] = true; if (s.vibes && s.sets) d["set/sets"] = true; return d;
}

/* Puts such a list into S and M, through the same checks as anything that is read. The order that is here stays, and new pieces come last. What belongs to this device alone is left as it is. */
export function unflat(doc, S, M) {
  const own = [], facts = {}, log = {}, days = {}, hidden = [], saved = [], vibes = new Map(), likes = [], m = Object.fromEntries(MAPS.map(n => [n, {}])), set = {}, of = o => { try { return JSON.parse(o); } catch (e) { return null; } };
  for (const key of Object.keys(doc)) {
    const [a, b, c] = cut(key), v = doc[key];
    if (a === "piece" && thing(v)) { if (thing(v.own)) own.push({ ...v.own, id: b }); facts[b] = v.facts; } else if (a === "log" && Array.isArray(v)) { log[b] = v.slice(0, 2); days[b] = v; } else if (a === "hidden") hidden.push(b); else if (a === "saved") saved.push(of(b));
    else if (a === "vibe" && thing(v)) vibes.set(b, { id: b, n: v.n, like: [] }); else if (a === "like") likes.push([b, { o: of(c), d: v }]); else if (a === "more" && MAPS.includes(b)) m[b][c] = v; else if (a === "set") set[b] = v;
  }
  for (const [id, y] of likes) if (vibes.has(id)) vibes.get(id).like.push(y);
  const place = (now, name) => { const at = new Map(now.map((x, i) => [name(x), i])); return x => at.has(name(x)) ? at.get(name(x)) : -1; }, last = (l, at, new_) => [...l.filter(x => at(x) >= 0).sort((x, y) => at(x) - at(y)), ...l.filter(x => at(x) < 0).sort(new_)], byName = f => (x, y) => f(x) < f(y) ? -1 : 1;
  const since = x => (m.since[x.id] || "") + x.id, all = last(own, place([...S.own, ...M.items], x => x.id), byName(since)), was = new Map((S.vibes || startVibes()).map(v => [v.id, v.like])), look = y => JSON.stringify(y.o);
  for (const v of vibes.values()) v.like = last(v.like, place(was.get(v.id) || [], look), byName(look)); const at = place(S.saved, JSON.stringify), fresh = saved.filter(o => at(o) < 0).sort(byName(JSON.stringify)), kept = saved.filter(o => at(o) >= 0).sort((x, y) => at(x) - at(y));
  fill(S, { log, dirty: S.dirty, hidden: last(hidden, place(S.hidden, x => x), byName(x => x)), own: all.filter(x => !LATER.includes(x.k)), sound: S.sound }, { own: all.filter(x => LATER.includes(x.k)), facts, days, vibes: vibes.size || set.sets ? last([...vibes.values()], place(S.vibes || startVibes(), v => v.id), byName(v => v.id)) : null, sets: set.sets, vibe: S.vibe, layers: set.layers, front: set.front, ask: S.ask, saved: [...fresh, ...kept] });
  Object.assign(M, cleanMore({ ...NONE, items: all.filter(x => IN_MORE.includes(x.k)), ...m, ...Object.fromEntries(SINGLES.filter(n => n in set).map(n => [n, set[n]])) }));
}

/* ───────────── joining ───────────── */
/* What a key belongs to: what is known of a piece to that piece, an outfit in an occasion to that occasion, extras to the outfit they are worn with, and what was said of a day to what was worn. */
const ownersOf = key => {
  const [a, b, c] = cut(key); if (a === "like") return ["vibe/" + b]; if (a !== "more") return [];
  if (ABOUT.includes(b)) return c.split("|").map(id => "piece/" + id); if (b === "with") return ["log/" + c, "more/plan/" + c, "saved/" + c]; return WORN.includes(b) || b === "shots" ? ["log/" + c] : [];
}, OWNER = /^(piece|vibe|log|saved|more\/plan)\//;
const family = lists => { const r = new Map(); for (const d of lists) for (const k of Object.keys(d)) for (const o of OWNER.test(k) ? [k, ...ownersOf(k)] : ownersOf(k)) { if (!r.has(o)) r.set(o, new Set()); r.get(o).add(k); } return r; };
/* What one side removed while the other changed something about it is not removed: it is put back to how both had it, with all that belongs to it. A pair needs both its pieces. */
function revived(base, gone, other) {
  const back = Object.keys(base).filter(k => OWNER.test(k) && !(k in gone) && k in other && (!k.startsWith("piece/") || base[k].own)); if (!back.length) return gone;
  const of = family([base, other]), stay = new Set(back.filter(k => [...of.get(k)].some(x => !eq(base[x], other[x])))); if (!stay.size) return gone;
  const r = { ...gone }; for (const k of stay) for (const x of of.get(k)) if (x in base && !(x in r) && (!x.includes("|") || ownersOf(x).every(o => !(o in base) || o in gone || stay.has(o)))) r[x] = base[x]; return r;
}

/* The parts of a value that can change apart from each other. A photo and everything measured in it are one part, and so are all the words for what kind of piece it is. */
const whole = v => v, PARTS = {
  piece: [({ own, facts = {}, ph }) => { const { kind, line, ...said } = facts, { n, k, c, ...size } = own || {}; return defined({ name: n, kind: defined({ k, c, kind }), cut: defined({ size: own && size, line, ph }), ...Object.fromEntries(Object.entries(said).map(([x, v]) => ["is " + x, v])) }); },
    ({ name, kind, cut: { size, line, ph }, ...said }) => { const { kind: what, ...is } = kind; return defined({ own: size && { ...size, ...is, n: name }, facts: defined({ ...Object.fromEntries(Object.entries(said).map(([x, v]) => [x.slice(3), v])), kind: what, line }), ph }); }],
  "more/cuts": [({ said = [], ...v }) => Object.fromEntries(Object.entries(v).map(([n, x]) => [n, [x, said.includes(n)]])), v => { const said = Object.keys(v).filter(n => v[n][1]); return { ...Object.fromEntries(Object.entries(v).map(([n, x]) => [n, x[0]])), ...(said.length && { said }) }; }],
  "more/info": [whole, whole], "set/picks": [whole, whole], "set/you": [whole, whole], "set/taste": [whole, whole]
};
const partsOf = key => { const [a, b] = cut(key); return PARTS[a] || PARTS[a + "/" + b]; }, started = key => { const [a, b] = cut(key); return a === "set" && PARTS[key] ? NONE[b] : undefined; };
/* One value out of three. Where both sides changed it, its parts are looked at one by one; what has no parts comes from this side. */
function pick(b, m, t, parts) {
  if (eq(m, b)) return t; if (eq(t, b)) return m; if (m === undefined) return t; if (t === undefined || !parts || !thing(m) || !thing(t)) return m;
  const [open, close] = parts, [x, y, z] = [thing(b) ? open(b) : {}, open(m), open(t)], r = {}; for (const n of new Set([...Object.keys(y), ...Object.keys(z)])) { const v = pick(x[n], y[n], z[n]); if (v !== undefined) r[n] = v; } return close(r);
}

/* A photo that got lost on one side is no change: that side takes the photo, with its measurements, from another one. A larger copy stays written down as long as the photo it belongs to is the same. */
const smaller = ph => Object.keys(ph || {}).filter(n => !n.endsWith(LARGE)), photosHere = (id, x) => photosOf({ id, ...x.own }).every(n => x.ph && x.ph[n]);
function mended(key, v, others) {
  if (!v || !others.some(Boolean)) return v; const [a, b, c] = cut(key), rest = others.filter(thing);
  if (a === "more" && (b === "shots" || b === "think")) return v.ph ? v : rest.find(o => o.ph) || v; if (a !== "piece" || !v.own) return v;
  for (const o of rest) { if (!o.own) continue; if (!photosHere(b, v) && photosHere(b, o)) { const [open, close] = PARTS.piece; v = close({ ...open(v), cut: open(o).cut }); } const big = b + LARGE; if (o.ph && v.ph && o.ph[big] && !v.ph[big] && smaller(v.ph).length && smaller(v.ph).every(n => v.ph[n] === o.ph[n])) v = { ...v, ph: { ...v.ph, [big]: o.ph[big] } }; }
  return v;
}

/* While the occasions were never touched there is nothing about them in the list. The first change on both sides is then a change to the set everyone starts with. */
const isVibe = k => k.startsWith("vibe/") || k.startsWith("like/") || k === "set/sets", vibesIn = d => Object.fromEntries(Object.entries(d).filter(([k]) => isVibe(k))), START = Object.fromEntries([...startVibes().map(v => ["vibe/" + v.id, { n: v.n }]), ["set/sets", true]]);
const withVibes = (d, v) => ({ ...Object.fromEntries(Object.entries(d).filter(([k]) => !isVibe(k))), ...v });
function aligned(base, mine, theirs) {
  const [b, m, t] = [base, mine, theirs].map(vibesIn), none = o => !Object.keys(o).length; if (eq(m, b) || eq(t, b)) return [base, mine, theirs];
  if (none(m)) return [base, withVibes(mine, b), theirs]; if (none(t)) return [base, mine, withVibes(theirs, b)]; return [none(b) ? withVibes(base, START) : base, mine, theirs];
}
/* What this version has a place for. Anything else is from a newer one, which alone can say what happens to it. */
const known = k => { const [a, b] = cut(k); return a === "more" ? MAPS.includes(b) : a === "set" ? SINGLES.includes(b) || ["layers", "front", "sets"].includes(b) : ["piece", "log", "hidden", "saved", "vibe", "like"].includes(a); };

export function join(base, mine, theirs) {
  const [b, m0, t0] = aligned(base, mine, theirs), m = revived(b, m0, t0), t = revived(b, t0, m0), r = {};
  for (const k of new Set([...Object.keys(t), ...Object.keys(m)])) {
    if (!known(k)) { if (k in t) r[k] = t[k]; continue; }
    const none = started(k), [x, y, z] = [b[k], mended(k, m[k], [b[k], t[k]]), mended(k, t[k], [b[k], m[k]])].map(v => v === undefined ? none : v), v = pick(mended(k, x, [z]), y, z, partsOf(k));
    if (v !== undefined && (none === undefined || !eq(v, none))) r[k] = v;
  }
  /* Extras, and how it felt, were for one outfit. Where the two sides wore something else that day, they come along with the outfit that stays. */
  const worn = (d, day) => d["log/" + day] || d["more/plan/" + day], days = new Set(Object.keys(r).filter(k => /^(log|more\/plan)\//.test(k)).map(k => k.slice(k.lastIndexOf("/") + 1)));
  for (const day of days) { const now = worn(r, day), a = worn(m, day), c = worn(t, day); if (eq(a, c)) continue; const from = eq(now, a) ? m : t; for (const n of WORN) { const k = "more/" + n + "/" + day; if (k in from) r[k] = from[k]; else delete r[k]; } }
  return r;
}

/* ───────────── photos, and a device that lost everything ───────────── */
const needs = (k, v) => k.startsWith("piece/") ? smaller(v.ph).map(n => v.ph[n]) : /^more\/(shots|think)\//.test(k) && v.ph ? [v.ph] : [];
/* The photos that are still to come. have: the fingerprints of those that are there. A piece does without its larger copy, so that one is only named when asked for. */
export function lacking(doc, have, large = false) {
  const there = new Set(have), r = new Set(); for (const k of Object.keys(doc)) for (const h of large && k.startsWith("piece/") ? Object.values(doc[k].ph || {}) : needs(k, doc[k])) if (!there.has(h)) r.add(h); return [...r];
}
/* The same list without the pieces and days whose photos did not make it, nor anything that is known of them. instead: another list, to take their place from. So they count as unchanged there, and are tried again the next time. */
export function without(doc, missing, instead = {}) {
  const gone = new Set(missing), out = new Set(Object.keys(doc).filter(k => needs(k, doc[k]).some(h => gone.has(h)))); if (!out.size) return doc;
  const theirs = k => out.has(k) || cut(k)[0] === "more" && ABOUT.includes(cut(k)[1]) && ownersOf(k).some(o => out.has(o)); return { ...Object.fromEntries(Object.entries(doc).filter(([k]) => !theirs(k))), ...Object.fromEntries(Object.entries(instead).filter(([k]) => theirs(k))) };
}
/* What to send, what to keep here, and what counts as had by both, when some photos did not make it. noThere, noHere: the fingerprints of those that are still missing on each side. Whichever side could not take a piece keeps the one it had. */
export function settled(joined, mine, theirs, noThere, noHere) { const sent = without(joined, noThere, theirs); return { sent, here: without(joined, noHere, mine), base: without(sent, noHere, mine) }; }
/* Whether so much is gone here that it is more likely lost than removed: of the pieces, or of the days and saved outfits. It is then joined as if for the first time, so nothing is taken away elsewhere. */
export const suspicious = (base, mine) => [k => k.startsWith("piece/") && base[k].own, k => /^(log|saved)\//.test(k)].some(of => { const had = Object.keys(base).filter(of); return had.length >= 5 && had.filter(k => !mine[k]).length > had.length / 2; });
