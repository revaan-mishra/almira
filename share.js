/* Pictures of an outfit to send to someone. Everything is drawn here in the browser; nothing leaves the device until a person sends it.
   askPicture: the outfit without one piece, and two or three it could take, lettered so a friend can answer with a letter.
   laidPicture: every piece whole, at its true size next to the others. */
import { broad, draw, isOne } from "./figure.js?v=52";
import { extrasAt, fitted, layDown } from "./extras.js?v=52";

const PAPER = "#f8f5f0", INK = "#28201e", GREY = "#665b55", W = 1080, H = 1350, EDGE = 48;
export const LETTERS = ["A", "B", "C"], WHICH = { lay: "Which layer?", top: "Which top?", bot: "Which bottoms?", one: "Which one?", sho: "Which shoes?" };

/* The same treatment the page gives its photos (--photo in index.html), done by hand because Safari cannot do it on a canvas. d: red, green, blue, alpha, over and over. */
export function toned(d) {
  const s = .72, c = 1.04, l = 1.03, r = .213 * (1 - s), g = .715 * (1 - s), b = .072 * (1 - s), end = v => ((v < 0 ? 0 : v > 255 ? 255 : v) * c + 127.5 * (1 - c)) * l;
  for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const grey = r * d[i] + g * d[i + 1] + b * d[i + 2]; for (let j = 0; j < 3; j++) d[i + j] = end(grey + s * d[i + j]); }
  return d;
}
/* What goes with the picture. Some apps drop the words and keep the picture, so the picture says it too. */
export const askWords = (k, n, why, one) => whichOf(k, one) + (why ? " " + why.replace(/[.\s]+$/, "") + "." : "") + " " + (n > 2 ? "A, B or C?" : "A or B?");
/* Two more pieces worth asking about: ones that go well, but do not look like each other. list: { id, score, L, a, b }. */
export function rivals(list, worn, n = 2) {
  const out = [], near = (x, y) => Math.min(1, .15 + Math.hypot(x.L - y.L, x.a - y.a, x.b - y.b) / 30), rest = list.filter(x => x !== worn), top = Math.max(1e-9, ...rest.map(x => x.score));
  while (out.length < n && rest.length) { const seen = worn ? [worn, ...out] : out, worth = x => (.05 + x.score / top) * Math.min(1, ...seen.map(y => near(x, y))); rest.sort((x, y) => worth(y) - worth(x)); out.push(rest.shift()); }
  return out;
}

const sheet = (w, h) => { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); return [c, c.getContext("2d", { willReadFrequently: true })]; };
function tint(c, g) { const p = g.getImageData(0, 0, c.width, c.height); toned(p.data); g.putImageData(p, 0, 0); return c; }
/* The part of a canvas that has cloth on it, leaving out soft shadows. */
function bounds(c) {
  const s = .25, w = Math.ceil(c.width * s), h = Math.ceil(c.height * s), [, g] = sheet(w, h); g.drawImage(c, 0, 0, c.width * s, c.height * s); const p = g.getImageData(0, 0, w, h).data; let x0 = w, x1 = 0, y0 = h, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (p[(y * w + x) * 4 + 3] > 150) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return x1 < x0 ? null : { x: x0 / s, y: y0 / s, w: (x1 - x0 + 1) / s, h: (y1 - y0 + 1) / s };
}
/* The outfit as it hangs in the app. With no top, the layer hangs closed in its place. */
function worn({ top, bot, lay, sho, open, ex = [] }, pics, U) { const [c, g] = sheet(3.4 * U, 3 * U), o = { top: top || lay, bot, lay: top ? lay : null, sho }, at = { x: 1.6 * U, y: 1.45 * U, U }; draw(g, o, pics, { ...at, open: open ? 1 : 0 }); g.shadowColor = "rgba(28,34,37,.22)"; g.shadowBlur = .06 * U; g.shadowOffsetY = .045 * U; layDown(g, extrasAt(ex, o, pics, { side: .8 }), pics, at); return c; }
const shade = g => { g.imageSmoothingQuality = "high"; g.shadowColor = "rgba(28,34,37,.2)"; g.shadowBlur = 24; g.shadowOffsetY = 15; };
function words(g, t, x, y, size, { wide, weight = 650, ink = INK, right, room = W - 2 * EDGE } = {}) {
  const set = n => { g.font = weight + (wide ? " expanded " : " ") + n + 'px Mona, "Helvetica Neue", Arial, sans-serif'; if ("letterSpacing" in g) g.letterSpacing = -.03 * n + "px"; }; set(size); const w = g.measureText(t).width; if (w > room) set(Math.floor(size * room / w)); g.fillStyle = ink; g.textAlign = right ? "right" : "left"; g.fillText(t, x, y);
}
/* Small, and only here: a name, and where to find it. */
function mark(g, at, mine) { words(g, mine ? "My own clothes, put together with Almira" : "Almira", EDGE, H - 44, mine ? 28 : 32, { weight: mine ? 600 : 700, room: mine ? 600 : 200 }); if (at) words(g, at, W - EDGE, H - 44, mine ? 22 : 26, { weight: 450, ink: GREY, right: true, room: mine ? 370 : 700 }); }
const onPaper = (clothes, write) => { const [c, g] = sheet(W, H); g.fillStyle = PAPER; g.fillRect(0, 0, W, H); g.drawImage(clothes, 0, 0); write(g); return c; };
const inside = (w, h, bw, bh) => Math.min(bw / w, bh / h);

/* What a question is about: a dress is asked about in the place of the top. */
export const whichOf = (k, one) => WHICH[k === "top" && one ? "one" : k];
export function askPicture(o, k, list, pics, { why = "", at = "" } = {}) {
  const y0 = why ? 236 : 186, y1 = H - 110, [c, g] = sheet(W, H), rest = worn({ ...o, [k]: null }, pics, 620), b = bounds(rest), each = (y1 - y0) / list.length; g.imageSmoothingQuality = "high";
  if (b) { const s = inside(b.w, b.h, 484, y1 - y0 - 20); g.drawImage(rest, EDGE + (484 - b.w * s) / 2 - b.x * s, y0 + (y1 - y0 - b.h * s) / 2 - b.y * s, rest.width * s, rest.height * s); }
  shade(g); list.forEach((x, i) => { const im = pics[x.id], s = inside(im.width, im.height, 360, each - 44); g.drawImage(im, 672 + (360 - im.width * s) / 2, y0 + each * i + (each - im.height * s) / 2, im.width * s, im.height * s); });
  return onPaper(tint(c, g), p => { words(p, whichOf(k, isOne(list[0])), EDGE - 4, 134, 92, { wide: true }); if (why) words(p, why, EDGE, 200, 44, { weight: 500, ink: GREY }); list.forEach((x, i) => words(p, LETTERS[i], 584, y0 + each * (i + .5) + 28, 78, { wide: true })); mark(p, at); });
}

/* How big a piece is next to the others, in the units figure.js draws in. */
export const sized = x => { if (x.k === "ext") { const { w, h } = fitted(x); return { x, w, h }; } const r = x.w / x.h, w = x.k === "sho" ? Math.min(r > 1.15 ? .45 : .34, .41 * r) : broad(x); return { x, w, h: w / r }; };
export function laidPicture({ top, bot, lay, sho, ex = [] }, pics, { at = "", mine = false } = {}) {
  const cols = (isOne(top) ? [[top], [lay && { ...lay, k: "lay" }, sho]] : lay ? [[lay && { ...lay, k: "lay" }, top], [bot, sho]] : [[top, sho], [bot]]).map(l => l.filter(Boolean).map(sized)).filter(l => l.length), [c, g] = sheet(W, H), y0 = 36, room = H - 100 - y0, wide = l => Math.max(...l.map(p => p.w)), tall = l => l.reduce((n, p) => n + p.h, 0), all = cols.reduce((n, l) => n + wide(l), 0), row = ex.map(sized), high = Math.max(0, ...row.map(p => p.h)), long = row.reduce((n, p) => n + p.w, 0), last = row.length ? 34 : 0;      // extras lie in a row below
  const U = Math.min((W - 2 * EDGE - 30 * (cols.length - 1)) / all, ...cols.map(l => (room - last - 30 * l.length) / (tall(l) + high)), ...(row.length ? [(W - 2 * EDGE - 34 * (row.length - 1)) / long] : [])), low = room - last - high * U, gap = (W - all * U) / (cols.length + 1); let x = gap; shade(g);
  for (const l of cols) { const spare = (low - tall(l) * U) / l.length; let y = y0 + spare / 2; for (const p of l) { g.drawImage(pics[p.x.id], x + (wide(l) - p.w) * U / 2, y, p.w * U, p.h * U); y += p.h * U + spare; } x += wide(l) * U + gap; }
  const apart = Math.min(80, (W - 2 * EDGE - long * U) / Math.max(1, row.length - 1)); x = (W - long * U - apart * (row.length - 1)) / 2; for (const p of row) { g.drawImage(pics[p.x.id], x, y0 + low + last + (high - p.h) * U / 2, p.w * U, p.h * U); x += p.w * U + apart; }
  return onPaper(tint(c, g), p => mark(p, at, mine));
}

/* A year of one's own clothes in one picture: the outfit that came back most, the piece worn most, and the colours, as wide as they were worn. y: see yearOf in yours.js. outfit: its pieces, piece: the one worn most. */
export function yearPicture(y, outfit, piece, pics, { at = "" } = {}) {
  const [c, g] = sheet(W, H), y0 = 276, y1 = 1010, times = n => n === 2 ? "twice" : n + " times"; g.imageSmoothingQuality = "high"; const half = outfit && piece;
  if (outfit) { const all = worn(outfit, pics, 620), b = bounds(all); if (b) { const w = half ? 540 : W - 2 * EDGE, s = inside(b.w, b.h, w, y1 - y0); g.drawImage(all, EDGE + (w - b.w * s) / 2 - b.x * s, y0 + (y1 - y0 - b.h * s) / 2 - b.y * s, all.width * s, all.height * s); } }
  shade(g); if (piece) { const im = pics[piece.id], w = half ? 380 : 640, x = half ? 652 : (W - w) / 2, s = inside(im.width, im.height, w, 480); g.drawImage(im, x + (w - im.width * s) / 2, y0 + (y1 - y0 - im.height * s) / 2, im.width * s, im.height * s); }
  return onPaper(tint(c, g), p => {
    p.fillStyle = "#562d39"; p.textAlign = "left"; p.font = "normal 128px Baskerville, 'Times New Roman', serif"; if ("letterSpacing" in p) p.letterSpacing = "-6px"; p.fillText("My " + y.year, EDGE - 6, 146); words(p, y.days + (y.days === 1 ? " day, " : " days, ") + y.pieces + (y.pieces === 1 ? " piece" : " pieces"), EDGE, 226, 40, { weight: 500, ink: GREY });
    if (outfit) words(p, "Back most often: " + times(y.repeat[1]), EDGE, 1068, 32, { weight: 600, room: half ? 540 : 900 }); if (piece) words(p, "Worn most: " + times(y.most[1]), half ? 652 : EDGE, 1068, 32, { weight: 600, room: 380 });
    const sum = y.colours.reduce((n, q) => n + q[1], 0), wide = W - 2 * EDGE; let x = EDGE; p.save(); p.beginPath(); if (p.roundRect) p.roundRect(EDGE, 1118, wide, 76, 12); else p.rect(EDGE, 1118, wide, 76); p.clip(); for (const [, n, tone] of y.colours) { const w = wide * n / sum; p.fillStyle = tone; p.fillRect(x, 1118, w + 1, 76); x += w; } p.restore(); const [a, b] = y.colours; if (a) words(p, "Mostly " + a[0] + (b ? " and " + b[0] : ""), EDGE, 1244, 32, { weight: 500, ink: GREY }); mark(p, at);
  });
}
