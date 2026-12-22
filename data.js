/* What Almira keeps: checking it, saving it without two tabs undoing each other, and backups. No page in here, so it can be tested on its own (see tests/). */
const ISO = /^\d{4}-\d\d-\d\d$/, HEX = /^#[0-9a-f]{6}$/i, UID = /^u-[a-z0-9]{4,12}$/;
const num = (v, a, b, d) => typeof v === "number" && isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
const str = (v, n) => typeof v === "string" ? v.slice(0, n) : "";
export const blank = () => ({ v: 2, log: {}, dirty: [], hidden: [], own: [], sound: true });
export function cleanOwn(a) {
  const out = [], seen = new Set(); if (!Array.isArray(a)) return out;
  for (const x of a.slice(0, 5000)) {
    if (!x || typeof x !== "object" || !UID.test(x.id) || seen.has(x.id) || (x.k !== "top" && x.k !== "bot")) continue; seen.add(x.id);
    out.push({ id: x.id, k: x.k, c: str(x.c, 8) || "??", n: str(x.n, 60), w: num(x.w, 8, 4000, 600), h: num(x.h, 8, 4000, 600), bw: num(x.bw, .2, 1, .7), ww: num(x.ww, .2, 1, .7), ax: num(x.ax, 0, 1, .5), dy: num(x.dy, 0, .3, 0), tone: HEX.test(x.tone) ? x.tone : "#777777", L: num(x.L, 0, 100, 40), C: num(x.C, 0, 150, 5), earth: !!x.earth, photo: !!x.photo });
  }
  return out;
}
export const cleanIds = a => Array.isArray(a) ? [...new Set(a.filter(c => typeof c === "string" && c.length <= 16))].slice(0, 10000) : [];
export const cleanLog = o => { const r = {}; if (o && typeof o === "object") for (const k of Object.keys(o).sort().slice(-20000)) { const v = o[k]; if (ISO.test(k) && Array.isArray(v) && v.length === 2 && v.every(s => typeof s === "string" && s.length <= 16)) r[k] = [v[0], v[1]]; } return r; };
export const fill = (S, d) => { S.log = cleanLog(d.log); S.dirty = cleanIds(d.dirty); S.hidden = cleanIds(d.hidden); S.own = cleanOwn(d.own); S.sound = d.sound !== false; };

/* One closet, any number of open tabs. Call pull() before each change, so the change is made to what is stored now and not to what this tab last saw.
   pull: true when another tab had changed something. put: false when the browser would not store it; the change then stays on screen and goes out with the next put. */
export function keeper(box, key, S) {
  let seen = null;
  return {
    pull() {
      let raw = null, d = null; try { raw = box.getItem(key); } catch (e) { }
      if (raw === null || raw === seen) return false; seen = raw;
      try { d = JSON.parse(raw); } catch (e) { } if (!d || d.v !== 2) return false;
      fill(S, d); return true;
    },
    put() { const raw = JSON.stringify(S); try { box.setItem(key, raw); seen = raw; return true; } catch (e) { return false; } }
  };
}

/* ───────────── backups: one file with the closet, the log and the photos ───────────── */
const PHOTO = /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/]+=*$/;
export const packBackup = (S, photos, made) => JSON.stringify({ app: "almira", v: 1, made, state: S, photos });
/* Returns { state, photos, lost } or { error }. lost counts the pieces whose photo is missing from the file; they are left out. */
export function readBackup(text) {
  let d = null; try { d = JSON.parse(text); } catch (e) { }
  if (!d || d.app !== "almira") return { error: "That is not an Almira backup." };
  if (d.v > 1) return { error: "That backup was made by a newer version of Almira." };
  if (!d.state || d.state.v !== 2) return { error: "That is not an Almira backup." };
  const state = blank(), photos = {}; fill(state, d.state); const all = state.own.length;
  state.own = state.own.filter(x => { const p = d.photos && d.photos[x.id]; if (typeof p !== "string" || !PHOTO.test(p)) return false; photos[x.id] = p; return true; });
  return { state, photos, lost: all - state.own.length };
}
/* Restoring only adds. Where both have the same day or piece, what is here wins. An empty closet takes the backup as it is. */
export function merge(here, there) {
  if (!Object.keys(here.log).length && !here.own.length && !here.dirty.length && !here.hidden.length) return { ...there };
  const have = new Set(here.own.map(x => x.id)), fresh = there.own.filter(x => !have.has(x.id)), added = new Set(fresh.map(x => x.id));
  return { ...here, log: { ...there.log, ...here.log }, own: [...here.own, ...fresh], hidden: [...new Set([...here.hidden, ...there.hidden])], dirty: [...here.dirty, ...there.dirty.filter(id => added.has(id))] };
}
