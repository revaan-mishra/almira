/* One outfit on a canvas: shoes, bottom, top, layer. U: pixels for one unit, the width the wheels are measured in. x: the centre line, y: the waist. */
import { edges, fronts, opening } from "./layer.js?v=11";
export const OV = .035;
const TOPW = .5, LAYW = .56, BOTW = .4, HIGH = 1.03, kept = new Map(), seen = new WeakMap();
const mid = it => it.neck.mid || (it.neck.l[0][0] + it.neck.r[0][0]) / 2;
/* Where a photo has cloth, on a grid of a hundred by a hundred. */
export function cloth(img) {
  if (!seen.has(img)) { const c = new OffscreenCanvas(100, 100), g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, 100, 100); const d = g.getImageData(0, 0, 100, 100).data; seen.set(img, (x, y) => x >= 0 && y >= 0 && x < 100 && y < 100 && d[(y * 100 + x) * 4 + 3] > 110); }
  return seen.get(img);
}
/* How much of a photo to tuck in at the waist, so no skin of the page shows between a top and a bottom: a hem can curve up at one side, and a waistband can dip in the middle. Only as much as it takes. on: where the photo has cloth. */
export function tuck(it, on) {
  const up = it.k === "top", w = up ? TOPW / it.bw : BOTW / it.ww, h = w * it.h / it.w, was = it.dy || 0; if (it.photo || !up && it.k !== "bot") return was; let far = 0;
  for (let u = -.16; u <= .161; u += .01) { const x = Math.round((u / w + it.ax) * 100); if (x < 0 || x > 99) continue; for (let i = 0; i < 40; i++) if (on(x, up ? 99 - i : i)) { far = Math.max(far, i); break; } }
  return Math.max(was, Math.min(.16, (far + 1) / 100 - (OV - .008) / h));
}
const reach = bot => OV + (bot.dy || 0) * BOTW / bot.ww * bot.h / bot.w;      // how far a bottom's photo reaches over the waist line
const runs = (test, least) => { const out = []; let from = -1; for (let i = 0; i <= 100; i++) { const on = i < 100 && test(i); if (on && from < 0) from = i; if (!on && from >= 0) { if (i - from >= least) out.push([from, i]); from = -1; } } return out; };
/* Where the shoes go, in units from the waist and the centre line: the pair whole, standing beside the hem. x, y: the middle. A pair seen from the side is wide, one seen from the front or from above is not, so each has its own room and neither ever fills more. lies: photographed from above, so in 3D it lies on the floor. */
export function beside(sho, bot, imgs) {
  const r = sho.w / sho.h, w = Math.min(r > 1.15 ? .45 : .34, .41 * r), h = w / r, lies = !sho.demo && !sho.face && r <= 1.15, img = bot && imgs[bot.id]; if (!img) return { x: 0, y: .8, w, h, lies };
  const wB = BOTW / bot.ww, hB = wB * bot.h / bot.w, on = cloth(img); let low = 99; while (low > 40 && !runs(x => on(x, low), 6).length) low--;
  const foot = bot.photo ? 1 : (low + 1) / 100; let far = bot.photo ? 100 : 50; if (!bot.photo) for (let y = Math.max(0, Math.floor(low - h / hB * 100)); y <= low; y++) for (let x = 99; x > far; x--) if (on(x, y)) { far = x; break; }
  return { x: (far / 100 - bot.ax) * wB + .015 + w / 2, y: foot * hB - reach(bot) + .03 - h / 2, w, h, lies };
}
export function stand(g, sho, bot, imgs, { x, y, U, step = 1, p = beside(sho, bot, imgs) }) {
  g.drawImage(imgs[sho.id], x + (p.x - p.w / 2 + (1 - step) * .06) * U, y + (p.y - p.h / 2) * U, p.w * U, p.h * U);
}
function pixels(it, img, W) {                              // the layer's photo at the size it is drawn, kept so a move only bends it
  const key = it.src + "|" + W; let r = kept.get(key); if (r) { kept.delete(key); kept.set(key, r); return r; } while (kept.size > 5) kept.delete(kept.keys().next().value); const h = Math.round(W * it.h / it.w), c = new OffscreenCanvas(W, h), g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, W, h);
  r = { h, c, src: g.getImageData(0, 0, W, h).data, out: new ImageData(W, h), top: new OffscreenCanvas(W, h) }; kept.set(key, r); return r;
}
/* How far an outfit reaches to each side of its centre line, and over and under the waist, in units. A high collar or a hood reaches well over a shirt. */
export function extent({ top, bot, lay, sho }, imgs) {
  const sides = [lay ? [lay, LAYW / lay.bw] : top && [top, TOPW / top.bw], bot && [bot, BOTW / bot.ww]].filter(Boolean), at = places({ top, bot, lay, sho }, imgs), all = [...Object.values(at), ...(lay && top ? Object.values(places({ top, lay }, imgs, 1)) : [])], s = at.sho;
  return { x0: Math.min(-.2, ...sides.map(([p, w]) => -p.ax * w)), x1: Math.max(.2, ...sides.map(([p, w]) => (1 - p.ax) * w), s ? s.x + s.w : 0), y0: Math.min(-.2, ...all.map(p => p.y)), y1: Math.max(.2, ...all.map(p => p.y + p.h)) };
}
/* Keeps an outfit that reaches from x0 to x1 inside a picture this wide: moved aside first, and made smaller only if it still does not fit. x: where its centre line would like to be. The same up and down, from y0 to y1 inside high, where waist(U) says where the waist would like to be. Gives the scale and the moves. */
export function room({ x0, x1, y0 = 0, y1 = 0 }, { width, x, U, edge, high = 1 / 0, waist = () => 0 }) {
  const k = Math.min(1, (width - 2 * edge) / ((x1 - x0) * U), high / Math.max(.01, (y1 - y0) * U)), u = U * k, y = waist(u), keep = (from, to, lo, hi, at) => Math.max(lo - from * u, Math.min(hi - to * u, at)) - at;
  return { k, dx: keep(x0, x1, edge, width - edge, x), dy: high < 1 / 0 ? keep(y0, y1, 0, high, y) : 0 };
}
/* One piece alone, hanging from the waist line: up for a top, down for a bottom. */
export function piece(g, it, img, { x = 0, y = 0, U, up }) { const w = (up ? TOPW / it.bw : BOTW / it.ww) * U, h = w * it.h / it.w; g.drawImage(img, x - it.ax * w, up ? y + OV * U - h * (1 - (it.dy || 0)) : y - reach(it) * U, w, h); }
/* How a top hangs inside a layer, in units from the waist and the centre line. x, y, w, h: the layer. tx, ty, tw, th: the top. back: the back of the layer's neck. hood: the top reaches out above the layer, as a hood does. */
export function hang(top, lay, open = 0) {
  const tw = TOPW / top.bw, th = tw * top.h / top.w, w = LAYW / lay.bw, h = w * lay.h / lay.w, nape = top.neck.back / 100 * th, back = lay.neck.back / 100 * h, ny = back - nape + (lay.seam ? .016 : -.012), over = Math.max(0, nape * .12 - ny);
  const y = Math.max(OV + .035 - h * (1 - (lay.dy || 0)), over - HIGH), x = -lay.ax * w;                          // a long layer hangs from the shoulders and falls past the waist
  const big = open > 0 || lay.seam ? Math.max(1, Math.min(1.5, (.085 - y - ny - nape) / (th * (1 - (top.dy || 0)) - nape))) : 1, wide = Math.min(big, 1.14), nx = (mid(lay) * w - mid(top) * tw) / 100, sx = (nx + lay.ax * w - top.ax * tw) / 2;      // the top is tucked in at the waist
  return { x, y, w, h, back, hood: nape > .18 && over > .05, tx: x + (open > 0 ? nx + (sx - nx) * open : nx) - mid(top) / 100 * tw * (wide - 1), ty: y + ny - nape * (big - 1), tw: tw * wide, th: th * big };
}
/* Where each piece of an outfit is, in units from the waist and the centre line: its left and upper edge, and its size. */
export function places({ top, bot, lay, sho }, imgs, open = 0) {
  const out = {}; if (bot) { const w = BOTW / bot.ww; out.bot = { x: -bot.ax * w, y: -reach(bot), w, h: w * bot.h / bot.w }; } if (top) { const w = TOPW / top.bw, h = w * top.h / top.w; out.top = { x: -top.ax * w, y: OV - h * (1 - (top.dy || 0)), w, h }; }
  if (lay && top) { const H = hang(top, lay, open); out.lay = { x: H.x, y: H.y, w: H.w, h: H.h }; out.top = { x: H.tx, y: H.ty, w: H.tw, h: H.th }; } if (sho) { const s = beside(sho, bot, imgs); out.sho = { x: s.x - s.w / 2, y: s.y - s.h / 2, w: s.w, h: s.h }; } return out;
}
/* A layer's fronts at this size, bent as far open as asked, and the opening to see through. Kept until the layer or the opening changes, so moving it costs little. */
function sheet(top, lay, img, U, open) {
  const H = hang(top, lay, open), w = Math.round(H.w * U), P = pixels(lay, img, w), F = P.top.getContext("2d"); if (P.lay === lay && P.open === open && P.hood === H.hood) return { H, P, w };
  const rows = edges(lay, w, P.h, open); Object.assign(P, { lay, open, hood: H.hood, path: opening(rows, P.h, H.hood ? U : .09 * U) }); fronts(P.src, P.out.data, w, P.h, rows); F.putImageData(P.out, 0, 0);
  if (H.hood) { F.save(); F.globalCompositeOperation = "destination-out"; F.beginPath(); F.clip(P.path); F.fillRect(0, 0, w, H.back * U); F.restore(); }
  /* the shade the fronts throw inwards. It starts at nothing at the back of the neck, or a line would show across the collar */
  const S = P.shade || (P.shade = document.createElement("canvas")); S.width = w; S.height = P.h; const s = S.getContext("2d"), y0 = Math.max(0, rows.findIndex(e => e.on)); s.shadowColor = "rgba(8,12,14,.75)"; s.shadowBlur = .05 * U; s.shadowOffsetY = .008 * U; s.drawImage(P.top, 0, 0); s.shadowColor = "transparent";
  if (!H.hood) { const m = s.createLinearGradient(0, y0, 0, y0 + .08 * U); m.addColorStop(0, "#000"); m.addColorStop(1, "transparent"); s.globalCompositeOperation = "destination-out"; s.fillStyle = m; s.fillRect(0, 0, w, y0 + .08 * U); }
  return { H, P, w };
}
/* Where a hood narrows before it meets the shoulders, in hundredths of the photo: [left, right, how far down]. null when it does not. */
const stems = new WeakMap();
function stem(img) {
  if (stems.has(img)) return stems.get(img); const on = cloth(img); let most = 0, at = null, out = null;
  for (let y = 2; y < 50; y++) { let l = -1, r = -1; for (let x = 0; x < 100; x++) if (on(x, y)) { if (l < 0) l = x; r = x + 1; } const w = r - l; if (l < 0) continue; if (at && w > at[3] * 1.45) { out = at; break; } most = Math.max(most, w); if (w <= most - 1 && (!at || w <= at[3])) at = [l, r, y, w]; }
  stems.set(img, out); return out;
}
/* What a hood shows above a layer: all of it down to where it is narrowest, and from there on only as wide as that, or the shoulders would stick out over the layer's. x, y, w, h: where the top is drawn. low: how far down it can be seen. */
function hoodOf(g, img, x, y, w, h, low) { const s = stem(img); if (!s) { g.rect(x - w, y - h, 3 * w, low - y + h); return; } const at = y + s[2] / 100 * h, l = x + (s[0] - .5) / 100 * w; g.rect(x - w, y - h, 3 * w, Math.min(at, low) - y + h); if (low > at) g.rect(l, at - 1, (s[1] - s[0] + 1) / 100 * w, low - at + 1); }
/* The outfit. Any piece may be missing. A layer needs its neck and the top's (see layer.js). open: 0 closed to 1 open.
   While a layer slides, lays holds each one in sight, the nearest first: { lay, open, at: how far aside, in pixels, a: how much of it shows }, and loose says how far the top has come out from under it: 0 tucked in, 1 hanging by itself. bots(g, flat) draws the bottoms while they move; flat: without a shadow. */
export function draw(g, { top, bot, lay, sho }, imgs, { x, y, U, open = 0, lays = lay ? [{ lay, open, at: 0, a: 1 }] : [], loose = 0, bots }) {
  g.imageSmoothingQuality = "high"; const cast = (k, a = .22) => { g.shadowColor = "rgba(28,34,37," + a + ")"; g.shadowBlur = .06 * U * k; g.shadowOffsetY = .045 * U * k; }, plain = () => { g.shadowColor = "transparent"; g.shadowBlur = g.shadowOffsetY = 0; };
  const waist = (flat, x, y) => bots ? bots(g, flat) : bot && piece(g, bot, imgs[bot.id], { x, y, U }); g.save(); cast(1); if (sho) stand(g, sho, bot, imgs, { x, y, U }); waist(false, x, y);
  if (!lays.length || !top) { if (top) piece(g, top, imgs[top.id], { x, y, U, up: true }); g.restore(); return; }
  plain();
  const on = lays.map(l => ({ ...l, ...sheet(top, l.lay, imgs[l.lay.id], U, l.open) })), h = on[0].H, w = TOPW / top.bw, high = w * top.h / top.w, mix = (a, b) => (a + (b - a) * loose) * U, T = [mix(h.tx, -top.ax * w), mix(h.ty, OV - high * (1 - (top.dy || 0))), mix(h.tw, w), mix(h.th, high)], under = (ox = 0, oy = 0) => g.drawImage(imgs[top.id], T[0] - ox, T[1] - oy, T[2], T[3]);
  if (loose) { g.save(); g.translate(x, y); cast(1); g.globalAlpha = loose; under(); g.restore(); }
  for (const { lay, open, at, a, H, P, w } of on) {
    const ox = H.x * U + at, oy = H.y * U, lined = lay.seam && open > 0; g.save(); g.translate(x + ox, y + oy);
    if (H.hood && loose < 1) { g.save(); g.beginPath(); hoodOf(g, imgs[top.id], T[0] - ox, T[1] - oy, T[2], T[3], (.08 + H.back) * U); g.clip(); cast(1, .24); under(ox, oy); g.restore(); }      // a hood comes out behind the shoulders and hides the back of the collar
    /* inside the piece: the back of its neck and, once it opens, its lining */
    g.beginPath(); g.clip(P.path); g.globalAlpha = a; if (!H.hood) g.drawImage(P.c, 0, 0); if (lined) { const s = lay.neck.l[lay.neck.l.length - 1][1] / 100 * P.h, d = P.h * (1 - (lay.dy || 0)) * .955 - s; g.fillStyle = lay.tone; g.fillRect(0, s, w, d); g.fillStyle = "rgba(8,10,12,.62)"; g.fillRect(0, s, w, d); }
    g.globalAlpha = 1; if (lined && loose) waist(true, -ox, -oy); under(ox, oy); if (lined && loose < 1) { g.globalAlpha = 1 - loose; waist(true, -ox, -oy); }       // the waistband shows below a top that is tucked in
    /* shade thrown by the fronts and by the collar */
    g.globalAlpha = a; g.globalCompositeOperation = "source-atop"; g.drawImage(P.shade, 0, 0); g.restore();
  }
  for (const { at, a, H, P } of on) { cast(1, .24); g.globalAlpha = a; g.drawImage(P.top, x + H.x * U + at, y + H.y * U); }
  g.restore();
}

/* For the 3D view, the same outfit in parts. front: the layer's front sheet, open or closed, with the neck cut away. inner: what shows of the top, in the layer's own frame but starting `above` higher, for a hood, and kept a little inside the layer's outline so it never peeks out at the side. */
export function parts({ top, lay, open }, imgs, W = 640) {
  const H = hang(top, lay, open ? 1 : 0), P = pixels(lay, imgs[lay.id], W), k = W / H.w, rows = edges(lay, W, P.h, open ? 1 : 0), path = opening(rows, P.h, P.h), sheet = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  fronts(P.src, P.out.data, W, P.h, rows); const front = sheet(W, P.h), f = front.getContext("2d"); f.putImageData(P.out, 0, 0); f.globalCompositeOperation = "destination-out"; f.clip(path); f.fillRect(0, 0, W, H.back * k);
  const above = Math.max(0, H.y - H.ty) + .02, up = Math.round(above * k), inner = sheet(W, P.h + up), g = inner.getContext("2d"), in_ = W * .03; g.drawImage(P.c, 0, up); g.globalCompositeOperation = "destination-in"; for (const [dx, dy] of [[in_, 0], [-in_, 0], [0, in_], [0, -in_]]) g.drawImage(P.c, dx, up + dy); g.globalCompositeOperation = "source-over"; if (H.hood) { g.beginPath(); hoodOf(g, imgs[top.id], (H.tx - H.x) * k, up + (H.ty - H.y) * k, H.tw * k, H.th * k, up + Math.round((H.back + .08) * k)); g.fill(); } else { const l = lay.neck.l[0][0] / 100 * W, r = lay.neck.r[0][0] / 100 * W, in2 = (r - l) * .12; g.fillRect(l + in2, 0, r - l - 2 * in2, up); } g.globalCompositeOperation = "source-in"; g.drawImage(imgs[top.id], (H.tx - H.x) * k, up + (H.ty - H.y) * k, H.tw * k, H.th * k);
  return { H, front, inner, above: up / k };
}
export const SIZE = { TOPW, BOTW, reach };
