/* What Rev has and wears, in pictures and plain words. Nothing here judges. No page or storage in here, so it can be tested on its own (see tests/). */
import { lab } from "./cut.js?v=42";

export const COLOURS = ["black", "white", "grey", "navy", "blue", "green", "brown", "beige", "red", "pink", "purple", "yellow", "orange"];
/* What people would call a colour. tone: "#rrggbb", the middle of a piece. */
export function colourName(tone) {
  const t = [0, 0, 0]; lab(...[1, 3, 5].map(i => parseInt(tone.slice(i, i + 2), 16)), t, 0); const [L, a, b] = t, C = Math.hypot(a, b), h = (Math.atan2(b, a) * 180 / Math.PI + 360) % 360, blue = h > 225 && h < 305, leaf = h > 112 && h < 180 && C >= 6;
  /* Under 79 it is grey: in a photo indoors a white shirt is seldom lighter than that. */
  if (C < 5 || C < 9 && !blue && !leaf && L < 72) return L < 22 ? "black" : L < 79 ? "grey" : "white"; if (L > 93 && C < 9) return "white"; if (blue && C < 8 && L > 30) return L > 88 ? "white" : "grey";
  if (blue) return L < 33 && C < 42 ? L < 9 ? "black" : "navy" : "blue"; if (h >= 305 && h < 340) return L > 66 ? "pink" : "purple"; if (h >= 340 || h < 18) return L > 58 ? "pink" : L < 26 && C < 24 ? "purple" : "red";
  if (h < 42) return C > 42 ? L > 66 ? "orange" : "red" : L > 68 ? C < 16 ? "beige" : "pink" : L < 34 && C > 28 ? "red" : "brown"; if (h < 72) return L < 48 || L < 58 && C < 50 ? "brown" : C > 44 ? "orange" : "beige";
  if (h < 104) return L < 30 && h > 96 ? "green" : L < 50 ? "brown" : C > 42 ? "yellow" : "beige"; if (h < 118 && L > 82 && C < 22) return "beige"; if (h < 112 && L > 70 && C > 42) return "yellow"; return h < 205 ? "green" : "blue";
}

/* ── days ── Written YYYY-MM-DD, as the clock on the wall has it. */
const two = v => String(v).padStart(2, "0"), utc = (y, m, d) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);
export const ymd = d => d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate());
export const addDays = (d, k) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + k);
/* A month as whole weeks: [[{ day, in: whether it is part of this month, v: the outfit }, ...], ...]. m: 1 to 12. first: the day a week begins with, 1 for Monday to 7 for Sunday. */
export function month(year, m, log, first = 1) {
  const before = (new Date(Date.UTC(year, m - 1, 1)).getUTCDay() - first % 7 + 7) % 7, n = new Date(Date.UTC(year, m, 0)).getUTCDate();
  return Array.from({ length: Math.ceil((before + n) / 7) }, (_, w) => Array.from({ length: 7 }, (_, i) => { const d = w * 7 + i - before + 1, day = utc(year, m - 1, d); return { day, in: d > 0 && d <= n, v: log[day] || null }; }));
}

/* own: Rev's own pieces, { id, tone }. log: day -> outfit. with: day -> ids of the extras that were on. since: id -> the day it came in. Samples and removed pieces are never counted.
   most: [[id, times, last day]], from twice on. waiting: [[id, last day or null]], not worn for thirty days, once the log is that old. colours: [[name, how many pieces, a tone that is really there]]. worn: id -> times. days: how many days have something of Rev's own on them. */
const LATELY = 30;
export function counts({ own, log, today, with: extra = {}, since = {} }) {
  const mine = new Set(own.map(x => x.id)), worn = {}, last = {}, dates = Object.keys(log).filter(d => d <= today).sort(), ago = d => Math.round((Date.parse(today) - Date.parse(d)) / 864e5); let days = 0;
  for (const day of dates) { const [t, b, l, s] = log[day], ids = [...new Set([t, b, ...(l || []).map(x => x[0]), s, ...(extra[day] || [])])].filter(id => mine.has(id)); if (ids.length) days++; for (const id of ids) { worn[id] = (worn[id] || 0) + 1; last[id] = day; } }
  const order = (a, b) => a < b ? -1 : a > b ? 1 : 0, most = Object.keys(worn).filter(id => worn[id] > 1).sort((a, b) => worn[b] - worn[a] || order(a, b)).map(id => [id, worn[id], last[id]]);
  const waiting = dates.length && ago(dates[0]) >= LATELY ? own.filter(x => last[x.id] ? ago(last[x.id]) >= LATELY : !since[x.id] || ago(since[x.id]) >= LATELY).map(x => [x.id, last[x.id] || null]).sort((a, b) => order(a[1] || "", b[1] || "")) : [];
  const by = {}; for (const x of own) (by[colourName(x.tone)] ||= []).push(x.tone); const colours = Object.entries(by).map(([n, l]) => [n, l.length, l.sort()[l.length >> 1]]).sort((a, b) => b[1] - a[1] || order(a[0], b[0]));
  return { most, waiting, colours, worn, days };
}
