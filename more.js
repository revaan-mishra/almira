/* Everything Almira keeps that came after the first two names in data.js: extras and one-pieces, details, what Rev never wears together, plans, and what was learned.
   It lives under a name of its own, so an older copy of the app, still open somewhere, saves around it without losing any of it. */
import { cleanIds, cleanOwn, ISO, num, outfit, sameOutfit, str, UID } from "./data.js?v=51";
import { CUT, TRAITS } from "./style.js?v=51";
/* items: extras (k: "ext") and one-pieces (k: "one"), in the form of own; what kind they are is with all other details, in facts.
   Lists by name, all { key: value }. with: a day, or an outfit as text -> ids of the extras. info: id -> { brand, price, got, note, fav }. away, out: id -> true, for put away and never suggested.
   never, suits: "a|b" -> true, two pieces never together or always together. felt: day -> 1 or -1. plan: day -> outfit. shots: day -> { w, h }, the size of a photo of that day.
   cuts: id -> { rise, length, neck, leg, sleeve, surface, pattern, said }, where said names the ones Rev set. ctx: day -> { m, own, at }, the average of what was shown that day, whether it was picked by hand, and the occasion it was put on for.
   pins: quality -> 1, -1 or 0, as Rev corrected it. since: id -> the day it came in. told: a change -> { n, day }, how often it was turned down.
   Single things. picks: how Almira picks. you: what Rev said about themself. taste: whether it learns, and from which day. note: what the coach last noticed, { id, day, notice, idea, outfit }. coach: whether it may notice things.
   think: id -> something Rev is thinking of buying, measured like a piece, with its place as k and the day it came in. It is not in the closet. trip: { days: [{ v: occasion, o: outfit }], room, got: ids that are packed, not: ids that stay at home, away: the day Rev left or null }, see pack.js.
   A backup and syncing go through these two lists, so a new name only has to be added here. */
export const MAPS = ["with", "info", "away", "out", "never", "suits", "felt", "plan", "shots", "cuts", "ctx", "pins", "since", "told", "think"], SINGLES = ["picks", "you", "taste", "note", "coach", "trip"];
/* Kept under a storage name of their own: a tab that still has an older version open writes only the names it knows, and would drop these. */
export const AHEAD = ["think", "trip"]; const PLACES = ["top", "bot", "lay", "sho", "one", "ext"];
export const ABOUT = ["info", "away", "out", "never", "suits", "cuts", "since"], WORN = ["with", "ctx", "felt"];          // what belongs to a piece, and what belongs to the outfit of a day
const HIDES = ["away", "out", "never", "suits"];
export const DAYPIC = "~d";          // the photo of a day is kept as <day>~d
const CUTS = ["rise", "length", "neck", "leg", "sleeve", "surface", "pattern"], WORD = /^[a-z0-9][a-z0-9 -]{0,23}$/;
export const blankMore = () => ({ v: 1, items: [], ...Object.fromEntries(MAPS.map(n => [n, {}])), picks: { rest: 7, less: false, vary: 1 }, you: { goals: [], show: [], soften: [], fit: "", comfort: [], like: [], avoid: [] }, taste: { on: true, from: null }, note: null, coach: true, trip: null });
const thing = x => !!x && typeof x === "object" && !Array.isArray(x), isId = s => typeof s === "string" && s.length > 0 && s.length <= 16, isDay = s => ISO.test(s), day = s => typeof s === "string" && isDay(s) ? s : null, word = w => typeof w === "string" && WORD.test(w), words = a => Array.isArray(a) ? [...new Set(a.filter(word))].slice(0, 40) : [], whole = (v, a, b, d) => Math.round(num(v, a, b, d)), yes = v => v === true || undefined;
const look = v => Array.isArray(v) && outfit(...v) || undefined, some = o => Object.keys(o).length ? o : undefined;
/* An outfit as text, always written the same way. */
const asText = k => { let v = null; try { v = JSON.parse(k); } catch (e) { } v = look(v); return v && JSON.stringify(v); };
const pair = k => { const p = k.split("|"); return p.length === 2 && p.every(isId) && p[0] !== p[1] ? p.sort().join("|") : undefined; };
/* One list: the keys that make sense, each with what is left of its value. The last ones win when there are too many, because days come last. */
const list = (o, most, key, value) => { const r = {}; if (thing(o)) for (const k of Object.keys(o)) { const n = k === "__proto__" ? undefined : key(k), v = n === undefined || n === null ? undefined : value(o[k]); if (v !== undefined) r[n] = v; } const all = Object.keys(r).sort(); return all.length > most ? Object.fromEntries(all.slice(-most).map(k => [k, r[k]])) : r; };
const ids = k => isId(k) ? k : undefined, days = k => isDay(k) ? k : undefined;
const CLEAN = {
  with: o => list(o, 20000, k => days(k) || asText(k), v => { const l = cleanIds(v).filter(isId).slice(0, 12); return l.length ? l : undefined; }),
  info: o => list(o, 10000, ids, v => thing(v) ? some({ ...(str(v.brand, 60) && { brand: str(v.brand, 60) }), ...(num(v.price, 0, 1e6, null) !== null && { price: Math.round(num(v.price, 0, 1e6) * 100) / 100 }), ...(day(v.got) && { got: v.got }), ...(str(v.note, 300) && { note: str(v.note, 300) }), ...(v.fav === true && { fav: true }) }) : undefined),
  away: o => list(o, 10000, ids, yes), out: o => list(o, 10000, ids, yes), never: o => list(o, 5000, pair, yes), suits: o => list(o, 5000, pair, yes),
  felt: o => list(o, 20000, days, v => v === 1 || v === -1 ? v : undefined), plan: o => list(o, 2000, days, look),
  shots: o => list(o, 20000, days, v => thing(v) && num(v.w, 1, 1, 0) && num(v.h, 1, 1, 0) ? { w: whole(v.w, 8, 4000), h: whole(v.h, 8, 4000) } : undefined),
  cuts: o => list(o, 10000, ids, v => { if (!thing(v)) return undefined; const r = Object.fromEntries(CUTS.filter(n => word(v[n])).map(n => [n, v[n]])), said = Array.isArray(v.said) ? CUTS.filter(n => r[n] && v.said.includes(n)) : []; if (said.length) r.said = said; return some(r); }),
  ctx: o => list(o, 2000, days, v => thing(v) ? some({ ...(Array.isArray(v.m) && v.m.length === TRAITS.length && v.m.every(n => typeof n === "number" && isFinite(n)) && { m: v.m.map(n => Math.round(num(n, 0, 1) * 100) / 100), own: v.own === true }), ...(isId(v.at) && { at: v.at }) }) : undefined),
  pins: o => list(o, 40, k => TRAITS.includes(k) ? k : undefined, v => [1, 0, -1].includes(v) ? v || 0 : undefined), since: o => list(o, 10000, ids, v => day(v) || undefined),
  told: o => list(o, 1000, k => k.length <= 80 ? k : undefined, v => thing(v) && day(v.day) ? { n: whole(v.n, 1, 99, 1), day: v.day } : undefined),
  think: o => list(o, 500, k => UID.test(k) ? k : undefined, v => { const x = thing(v) && cleanOwn([{ ...v, id: "u-0000" }], PLACES)[0]; if (!x) return undefined; const { id: _, c: __, front: ___, ...r } = x; return { ...r, day: day(v.day) }; }),
  trip: o => { const days_ = thing(o) && Array.isArray(o.days) ? o.days.filter(d => thing(d) && typeof d.v === "string" && /^[a-z0-9-]{1,16}$/.test(d.v) && look(d.o)).slice(0, 31).map(d => ({ v: d.v, o: look(d.o) })) : []; return days_.length ? { days: days_, room: whole(o.room, -1, 1, 0), got: cleanIds(o.got), not: cleanIds(o.not), away: day(o.away) } : null; },
  picks: o => thing(o) ? { rest: whole(o.rest, 0, 60, 7), less: o.less === true, vary: whole(o.vary, 0, 2, 1) } : undefined,
  you: o => thing(o) ? { goals: words(o.goals), show: words(o.show), soften: words(o.soften), fit: word(o.fit) ? o.fit : "", comfort: words(o.comfort), like: words(o.like), avoid: words(o.avoid) } : undefined,
  taste: o => thing(o) ? { on: o.on !== false, from: day(o.from) } : undefined, coach: v => v !== false,
  note: o => thing(o) && day(o.day) && str(o.notice, 300) ? { id: str(o.id, 40), day: o.day, notice: str(o.notice, 300), idea: str(o.idea, 300), outfit: look(o.outfit) || null } : null
};
export function cleanMore(x) {
  const M = blankMore(); if (!thing(x)) return M; M.items = cleanOwn(x.items, ["ext", "one"]);
  for (const n of [...MAPS, ...SINGLES]) { const v = CLEAN[n](x[n]); if (v !== undefined) M[n] = v; } return M;
}

/* Only what was used is written down. */
const slim = (M, names) => { const none = blankMore(), r = { v: 1 }; for (const n of names) if (JSON.stringify(M[n]) !== JSON.stringify(none[n])) r[n] = M[n]; return r; };
/* Like keeper in data.js: pull before a change, put after it. names: what of M is kept under this name. */
export function moreKeeper(box, name, M, names = ["items", ...MAPS, ...SINGLES].filter(n => !AHEAD.includes(n))) {
  let seen = null;
  return {
    pull() { let raw = null, d = null; try { raw = box.getItem(name); } catch (e) { } if (raw === null || raw === seen) return false; seen = raw; try { d = JSON.parse(raw); } catch (e) { } if (!thing(d)) return false; const all = cleanMore(d); for (const n of names) M[n] = all[n]; return true; },
    put() { try { const was = box.getItem(name), next = JSON.stringify(slim(M, names)); if (next !== was && (was !== null || next !== '{"v":1}')) { box.setItem(name, next); seen = next; } return true; } catch (e) { return false; } }
  };
}

/* What a backup adds to what is here. here and there: the two closets, for their pieces and the days they were worn. What is here wins, and what belongs to an outfit only comes along when that is still the outfit of that day.
   Put away, not suggested, never together, always together: only for a piece that comes in with the backup, or into a closet without any pieces. So nothing that is here goes out of sight. */
export function joinMore(mine, theirs, here, there) {
  const none = blankMore(), r = { ...mine }, have = new Set([...mine.items, ...here.own].map(x => x.id)), comes = new Set([...theirs.items, ...there.own].map(x => x.id).filter(id => !have.has(id))); r.items = [...mine.items, ...theirs.items.filter(x => !have.has(x.id))];
  const other = d => here.log[d] && !sameOutfit(here.log[d], there.log[d]); for (const n of MAPS) { const t = { ...theirs[n] }; if (WORN.includes(n)) for (const d of Object.keys(t)) if (isDay(d) && other(d)) delete t[d]; if (have.size && HIDES.includes(n)) for (const k of Object.keys(t)) if (!k.split("|").some(id => comes.has(id))) delete t[k]; r[n] = { ...t, ...mine[n] }; }
  for (const n of SINGLES) if (JSON.stringify(mine[n]) === JSON.stringify(none[n])) r[n] = theirs[n]; for (const x of [...r.items, ...here.own, ...there.own]) delete r.think[x.id]; return cleanMore(r);      // bought by now, here or there
}

/* The cut of a piece: what the photo reader found, and what Rev said, which it never overwrites. found: { rise: "high", ... }; what is not in CUT is dropped. Taken back with an empty value. */
const cutTo = (M, id, next, own) => { const { said: _, ...r } = next, list = CUTS.filter(n => r[n] && own.includes(n)); if (list.length) r.said = list; if (Object.keys(r).length) M.cuts[id] = r; else delete M.cuts[id]; }, isCut = (n, v) => !!CUT[n] && CUT[n].some(([x]) => x === v);
export function readCut(M, id, found) { const was = M.cuts[id] || {}, own = was.said || []; cutTo(M, id, { ...was, ...Object.fromEntries(Object.entries(found).filter(([n, v]) => isCut(n, v) && !own.includes(n))) }, own); }
export function sayCut(M, id, part, v) { const was = { ...M.cuts[id] }, own = (was.said || []).filter(n => n !== part); if (v && !isCut(part, v)) return; if (v) was[part] = v; else delete was[part]; cutTo(M, id, was, v ? [...own, part] : own); }

/* A piece goes, and with it what is known of it here. The days it was worn stay. Returns what puts it back. */
export function takeOut(M, id) {
  const gone = []; for (const n of ABOUT) for (const k of Object.keys(M[n])) if (k.split("|").includes(id)) { gone.push([n, k, M[n][k]]); delete M[n][k]; }
  return () => { for (const [n, k, v] of gone) M[n][k] = v; };
}

/* What Rev never wears together, what always goes together, and what is not to be suggested or is put away, as one question: may these pieces be suggested as an outfit? part: they are only some of its pieces, so the other half of a suit may still come.
   by: the pieces Rev put on or locked by hand. They are never the reason for a no by themselves. A suit whose other half cannot come at all is no suit for now. strict: a suit stays together even around those. */
export function rulesOf(M, by = [], strict = false) {
  const mine = new Set(by), no = new Set([...Object.keys(M.out), ...Object.keys(M.away)].filter(id => !mine.has(id))), apart = new Map(), half = new Map(), both = (map, k) => { const [a, b] = k.split("|"); for (const [x, y] of [[a, b], [b, a]]) map.set(x, [...(map.get(x) || []), y]); };
  for (const k of Object.keys(M.never)) if (!k.split("|").every(x => mine.has(x))) both(apart, k); for (const k of Object.keys(M.suits)) if (!M.never[k] && !k.split("|").some(x => no.has(x))) both(half, k);
  if (!no.size && !apart.size && !half.size) return () => true; return (ids, part) => { for (const id of ids) { if (no.has(id)) return false; const l = apart.get(id); if (l) for (const x of l) if (ids.includes(x)) return false; const h = !part && (strict || !mine.has(id)) && half.get(id); if (h && !h.some(x => ids.includes(x))) return false; } return true; };
}

/* A price as people write it: with a currency before or after it, with commas or dots between the thousands, or with cents. Nothing when there is no number in it. */
export function priceOf(text) {
  const m = String(text).replace(/\p{L}+\.?/gu, "|").match(/[.,]?\d[\d.,\s'\u2019]*/); if (!m) return undefined;
  const s = m[0].replace(/[\s'\u2019]/g, "").replace(/[.,]+$/, ""), at = Math.max(s.lastIndexOf("."), s.lastIndexOf(",")), cents = at >= 0 && s.length - at < 4 ? s.slice(at + 1) : "", n = +(s.slice(0, cents ? at : s.length).replace(/[.,]/g, "") + "." + (cents || 0)); return Math.min(1e6, Math.round(n * 100) / 100);
}
