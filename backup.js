/* Backups: one file with the closet, the log and the photos. No page in here, so it can be tested on its own (see tests/). */
import { blank, cleanSaved, FACE, fill, LARGE, sameOutfit, stored } from "./data.js?v=50";
import { blankMore, cleanMore, DAYPIC } from "./more.js?v=50";
const PHOTO = /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/]+=*$/;
/* photos: { name: picture as text }, by the names they are kept under. M: everything in more.js. */
export const packBackup = (S, photos, made, M = blankMore()) => JSON.stringify({ app: "almira", v: 3, made, ...stored(S), more: M, photos });
/* Returns { state, more, photos, lost } or { error }. lost counts the pieces whose photo is missing from the file; they are left out. */
export function readBackup(text) {
  let d = null; try { d = JSON.parse(text); } catch (e) { }
  if (!d || d.app !== "almira") return { error: "That is not an Almira backup." };
  if (d.v > 3) return { error: "That backup was made by a newer version of Almira." };
  if (!d.state || d.state.v !== 2) return { error: "That is not an Almira backup." };
  const state = blank(), more = cleanMore(d.more), photos = {}, take = k => { const p = d.photos && d.photos[k]; if (typeof p !== "string" || !PHOTO.test(p)) return false; photos[k] = p; return true; }; fill(state, d.state, d.extras); const all = state.own.length + more.items.length;
  const has = x => { if (!take(x.id)) return false; if (x.front && !take(x.id + FACE)) delete x.front; take(x.id + LARGE); return true; }; state.own = state.own.filter(has); more.items = more.items.filter(has);
  for (const id of Object.keys(more.think)) if (take(id)) take(id + LARGE); else delete more.think[id];
  for (const day of Object.keys(more.shots)) if (!take(day + DAYPIC)) delete more.shots[day];
  return { state, more, photos, lost: all - state.own.length - more.items.length };
}
/* Restoring only adds. Where both have the same day, piece or detail, what is here wins. An empty closet takes the backup as it is. others: the ids of the extras and one-pieces that are here (see more.js). A top that became a dress since the backup is one of those, and does not come back as a top. */
export function merge(here, there, others = []) {
  there = { ...there, own: there.own.filter(x => !others.includes(x.id)) };
  if (!Object.keys(here.log).length && !here.own.length && !here.dirty.length && !here.hidden.length && !here.vibes && !here.saved.length && !Object.keys(here.facts).length) return { ...there };
  const have = new Set(here.own.map(x => x.id)), fresh = there.own.filter(x => !have.has(x.id)), added = new Set(fresh.map(x => x.id));
  let vibes = here.vibes || there.vibes;
  if (here.vibes && there.vibes) {
    const mine = new Set(here.vibes.map(v => v.id)), joined = v => { const t = there.vibes.find(x => x.id === v.id); return t ? { ...v, like: [...v.like, ...t.like.filter(a => !v.like.some(b => sameOutfit(a.o, b.o)))] } : v; };
    vibes = [...here.vibes.map(joined), ...there.vibes.filter(v => !mine.has(v.id))];
  }
  return { ...here, log: { ...there.log, ...here.log }, own: [...here.own, ...fresh], hidden: [...new Set([...here.hidden, ...there.hidden])], dirty: [...here.dirty, ...there.dirty.filter(id => added.has(id))], facts: { ...there.facts, ...here.facts }, vibes, sets: here.vibes ? here.sets : there.sets, saved: cleanSaved([...here.saved, ...there.saved]) };
}
