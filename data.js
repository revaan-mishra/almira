/* What Almira keeps: checking it, saving it without two tabs undoing each other, and backups. No page in here, so it can be tested on its own (see tests/). */
const ISO = /^\d{4}-\d\d-\d\d$/, HEX = /^#[0-9a-f]{6}$/i, UID = /^u-[a-z0-9]{4,12}$/;
const num = (v, a, b, d) => typeof v === "number" && isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
const str = (v, n) => typeof v === "string" ? v.slice(0, n) : "";
/* own: added pieces (k: top, bot, lay or sho; front: the size of a second photo, for shoes seen from the front). dirty: from when Almira kept track of washing; nothing reads it now, it is only passed on as it was. log: day -> [top, bottom], or [top, bottom, layers, shoes] when more was worn; layers is a list of [id, worn open].
   facts: piece id -> what Rev said about it. vibes: null while the starting set is untouched. vibe: the one Spin aims for, or "any". layers: false when layers are switched off. front: shoes are shown from the front. ask: a question put to a friend that is still open, see cleanAsk. saved: outfits kept for later. sets: the list of vibes already has the occasions in it (see grown in style.js). */
export const blank = () => ({ v: 2, log: {}, dirty: [], hidden: [], own: [], sound: true, facts: {}, vibes: null, vibe: "any", layers: true, front: false, ask: null, saved: [], sets: false });
const FIRST = ["top", "bot"], LATER = ["lay", "sho"], isId = s => typeof s === "string" && s.length > 0 && s.length <= 16;
export function cleanOwn(a, kinds = FIRST) {
  const out = [], seen = new Set(); if (!Array.isArray(a)) return out;
  for (const x of a.slice(0, 5000)) {
    if (!x || typeof x !== "object" || !UID.test(x.id) || seen.has(x.id) || !kinds.includes(x.k)) continue; seen.add(x.id);
    out.push({ id: x.id, k: x.k, c: str(x.c, 8) || "??", n: str(x.n, 60), w: num(x.w, 8, 4000, 600), h: num(x.h, 8, 4000, 600), bw: num(x.bw, .2, 1, .7), ww: num(x.ww, .2, 1, .7), ax: num(x.ax, 0, 1, .5), dy: num(x.dy, 0, .3, 0), tone: HEX.test(x.tone) ? x.tone : "#777777", L: num(x.L, 0, 100, 40), C: num(x.C, 0, 150, 5), earth: !!x.earth, photo: !!x.photo, ...(x.k === "sho" && x.front && typeof x.front === "object" && { front: { w: num(x.front.w, 8, 4000, 600), h: num(x.front.h, 8, 4000, 600) } }) });
  }
  return out;
}
export const cleanIds = a => Array.isArray(a) ? [...new Set(a.filter(c => typeof c === "string" && c.length <= 16))].slice(0, 10000) : [];
export const cleanLog = o => { const r = {}; if (o && typeof o === "object") for (const k of Object.keys(o).sort().slice(-20000)) { const v = o[k]; if (ISO.test(k) && Array.isArray(v) && v.length === 2 && v.every(s => typeof s === "string" && s.length <= 16)) r[k] = [v[0], v[1]]; } return r; };
/* One outfit, as short as it can be written. null when it has no top and bottom. */
export function outfit(t, b, layers, shoes) {
  if (!isId(t) || !isId(b)) return null;
  const l = (Array.isArray(layers) ? layers : []).filter(x => Array.isArray(x) && isId(x[0])).slice(0, 4).map(x => [x[0], x[1] === true]), s = isId(shoes) ? shoes : null;
  return l.length || s ? [t, b, l, s] : [t, b];
}
export const sameOutfit = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const cleanFacts = o => {
  const r = {}; if (!o || typeof o !== "object") return r;
  for (const id of Object.keys(o).slice(0, 10000)) {
    const v = o[id], f = {}; if (!isId(id) || !v || typeof v !== "object") continue;
    if (typeof v.kind === "string" && v.kind.length <= 16) f.kind = v.kind;
    for (const [k, a, b] of [["fit", 1, 3], ["dress", 1, 3], ["weight", 1, 3], ["pat", 0, 2]]) if (typeof v[k] === "number" && isFinite(v[k])) f[k] = Math.round(num(v[k], a, b));
    for (const k of ["open", "over"]) if (typeof v[k] === "boolean") f[k] = v[k];
    if (Array.isArray(v.line) && v.line.length === 8 && v.line.every(n => typeof n === "number" && isFinite(n))) f.line = v.line.map(n => Math.round(num(n, 0, 100) * 10) / 10);      // where it opens, see layer.js
    if (Object.keys(f).length) r[id] = f;
  }
  return r;
};
const cleanTraits = d => {
  const r = {}; if (d && typeof d === "object") for (const k of Object.keys(d).slice(0, 30)) { if (k === "kinds") r.kinds = cleanIds(d.kinds).slice(0, 8); else if (typeof d[k] === "number" && isFinite(d[k])) r[k] = num(d[k], 0, 1); }
  return r;
};
const VID = /^[a-z0-9-]{1,16}$/;
const cleanVibes = a => {
  if (!Array.isArray(a)) return null; const seen = new Set(), r = [];
  for (const x of a.slice(0, 60)) {
    if (!x || typeof x !== "object" || !VID.test(x.id) || seen.has(x.id)) continue; seen.add(x.id);
    r.push({ id: x.id, n: str(x.n, 24).trim() || "Vibe", like: (Array.isArray(x.like) ? x.like : []).slice(-40).map(y => { const o = y && Array.isArray(y.o) ? outfit(...y.o) : null; return o && { o, d: cleanTraits(y.d) }; }).filter(Boolean) });
  }
  return r;
};
/* A question put to a friend. k: the kind of piece, ids: what they choose from, in the order of the letters, o: the outfit it was about, why: what it is for. */
export const cleanAsk = q => {
  if (!q || typeof q !== "object" || !["lay", "top", "bot", "sho"].includes(q.k) || !Array.isArray(q.o)) return null;
  const ids = cleanIds(q.ids).slice(0, 3), o = outfit(...q.o); return ids.length > 1 && o ? { k: q.k, ids, o, why: str(q.why, 40) } : null;
};
/* The same outfit with one piece changed. open: how a layer is worn. */
export function withPiece([t, b, l = [], s = null], k, id, open) { return outfit(k === "top" ? id : t, k === "bot" ? id : b, k === "lay" ? [[id, !!open]] : l, k === "sho" ? id : s); }
/* Saved data lives under two names. The first keeps the form it has always had, so an older copy of the app, still open in a tab or kept by the browser,
   can go on saving without dropping what it has never heard of. Everything since then is under the second. */
const base = S => { const log = {}; for (const k in S.log) log[k] = S.log[k].slice(0, 2); return { v: 2, log, dirty: S.dirty, hidden: S.hidden, own: S.own.filter(x => FIRST.includes(x.k)), sound: S.sound }; };
const extras = S => { const days = {}; for (const k in S.log) if (S.log[k].length > 2) days[k] = S.log[k]; return { v: 1, own: S.own.filter(x => LATER.includes(x.k)), facts: S.facts, vibes: S.vibes, vibe: S.vibe, layers: S.layers, front: S.front, days, ...(S.ask && { ask: S.ask }), ...(S.saved.length && { saved: S.saved }), ...(S.sets && { sets: true }) }; };
const cleanSaved = a => { const r = []; for (const x of (Array.isArray(a) ? a : []).slice(0, 500)) { const o = Array.isArray(x) && outfit(...x); if (o && !r.some(y => sameOutfit(y, o))) r.push(o); } return r; };
const NOTHING = JSON.stringify(extras(blank()));
export const fill = (S, d, more) => {
  const x = more && typeof more === "object" ? more : {}, days = x.days && typeof x.days === "object" ? x.days : {}, late = cleanOwn(x.own, LATER), moved = new Set(late.map(p => p.id));
  S.log = cleanLog(d.log); S.dirty = cleanIds(d.dirty); S.hidden = cleanIds(d.hidden); S.own = [...cleanOwn(d.own).filter(p => !moved.has(p.id)), ...late]; S.sound = d.sound !== false;
  for (const k in S.log) { const v = Array.isArray(days[k]) && outfit(...days[k]); if (v && v[0] === S.log[k][0] && v[1] === S.log[k][1]) S.log[k] = v; }      // an older copy may have replaced the day's outfit since
  S.facts = cleanFacts(x.facts); S.vibes = cleanVibes(x.vibes); S.vibe = typeof x.vibe === "string" && VID.test(x.vibe) ? x.vibe : "any"; S.layers = x.layers !== false; S.front = x.front === true; S.ask = cleanAsk(x.ask); S.saved = cleanSaved(x.saved); S.sets = x.sets === true;
};

/* One closet, any number of open tabs. Call pull() before each change, so the change is made to what is stored now and not to what this tab last saw.
   pull: true when another tab had changed something. put: false when the browser would not store it; nothing is stored then, the change stays on screen and goes out with the next put. */
export function keeper(box, key, key2, S) {
  let seen = null, seen2 = null;
  return {
    pull() {
      let raw = null, raw2 = null, d = null, x = null; try { raw = box.getItem(key); raw2 = box.getItem(key2); } catch (e) { }
      if (raw === null || (raw === seen && raw2 === seen2)) return false; seen = raw; seen2 = raw2;
      try { d = JSON.parse(raw); } catch (e) { } if (!d || d.v !== 2) return false;
      try { x = JSON.parse(raw2); } catch (e) { }
      fill(S, d, x); return true;
    },
    put() {
      const raw = JSON.stringify(base(S)), more = JSON.stringify(extras(S)); let was = null, wrote = false;
      try {
        was = box.getItem(key2); const next = was === null && more === NOTHING ? null : more;
        if (next !== was) { box.setItem(key2, next); wrote = true; }
        box.setItem(key, raw); seen = raw; seen2 = next; return true;
      } catch (e) { if (wrote) try { if (was === null) box.removeItem(key2); else box.setItem(key2, was); } catch (e) { } return false; }
    }
  };
}

/* ───────────── photos: what is there, what is gone, what is only here ───────────── */
/* The photos a piece has, by the names they are kept under. LARGE is a bigger copy of the photo as it was taken. A piece does without it, so it does not count here. */
export const FACE = "~f", LARGE = "~o", photosOf = x => x.front ? [x.id, x.id + FACE] : [x.id];
/* The pieces that cannot be shown, because their own photo is gone. has: whether a photo is there. */
export const lostPhotos = (own, has) => own.filter(x => !has(x.id)).map(x => x.id);
/* Removed pieces whose photo waits for Undo: [[id, when it was removed], ...]. Before, only the ids were kept; those are from another day, so they are as old as can be. */
export function cleanBin(text) {
  let a = null; try { a = JSON.parse(text); } catch (e) { } if (!Array.isArray(a)) return [];
  return a.map(x => Array.isArray(x) ? [x[0], num(x[1], 0, 1e15, 0)] : [x, 0]).filter(([id]) => typeof id === "string" && UID.test(id)).slice(0, 5000);
}
/* The pieces no backup holds yet. was: { day, ids } from the last backup. lost: pieces without a photo, which a backup cannot keep. */
export const unsavedOf = (own, was, lost) => { const had = new Set([...(was && Array.isArray(was.ids) ? was.ids : []), ...lost]); return own.map(x => x.id).filter(id => !had.has(id)); };

/* ───────────── backups: one file with the closet, the log and the photos ───────────── */
const PHOTO = /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/]+=*$/;
export const packBackup = (S, photos, made) => JSON.stringify({ app: "almira", v: 2, made, state: base(S), extras: extras(S), photos });
/* Returns { state, photos, lost } or { error }. lost counts the pieces whose photo is missing from the file; they are left out. */
export function readBackup(text) {
  let d = null; try { d = JSON.parse(text); } catch (e) { }
  if (!d || d.app !== "almira") return { error: "That is not an Almira backup." };
  if (d.v > 2) return { error: "That backup was made by a newer version of Almira." };
  if (!d.state || d.state.v !== 2) return { error: "That is not an Almira backup." };
  const state = blank(), photos = {}; fill(state, d.state, d.extras); const all = state.own.length;
  state.own = state.own.filter(x => { const [p, q] = photosOf(x).map(k => d.photos && typeof d.photos[k] === "string" && PHOTO.test(d.photos[k]) ? d.photos[k] : null); if (!p) return false; photos[x.id] = p; if (q) photos[x.id + FACE] = q; else delete x.front; return true; });
  return { state, photos, lost: all - state.own.length };
}
/* Restoring only adds. Where both have the same day, piece or detail, what is here wins. An empty closet takes the backup as it is. */
export function merge(here, there) {
  if (!Object.keys(here.log).length && !here.own.length && !here.dirty.length && !here.hidden.length && !here.vibes && !here.saved.length && !Object.keys(here.facts).length) return { ...there };
  const have = new Set(here.own.map(x => x.id)), fresh = there.own.filter(x => !have.has(x.id)), added = new Set(fresh.map(x => x.id));
  let vibes = here.vibes || there.vibes;
  if (here.vibes && there.vibes) {
    const mine = new Set(here.vibes.map(v => v.id)), joined = v => { const t = there.vibes.find(x => x.id === v.id); return t ? { ...v, like: [...v.like, ...t.like.filter(a => !v.like.some(b => sameOutfit(a.o, b.o)))] } : v; };
    vibes = [...here.vibes.map(joined), ...there.vibes.filter(v => !mine.has(v.id))];
  }
  return { ...here, log: { ...there.log, ...here.log }, own: [...here.own, ...fresh], hidden: [...new Set([...here.hidden, ...there.hidden])], dirty: [...here.dirty, ...there.dirty.filter(id => added.has(id))], facts: { ...there.facts, ...here.facts }, vibes, sets: here.vibes ? here.sets : there.sets, saved: cleanSaved([...here.saved, ...there.saved]) };
}
