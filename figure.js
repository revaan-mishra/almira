/* One outfit on a canvas: shoes, bottom, top, layer. U: pixels for one unit, the width the wheels are measured in. x: the centre line, y: the waist. */
import { edges, fronts, opening } from "./layer.js?v=51";
export const OV = .035;
const TOPW = .5, LAYW = .56, BOTW = .4, HIGH = 1.03, ONEW = .46, NAPE = -.71, FALL = 1.6, kept = new Map(), seen = new WeakMap();
/* A dress, a jumpsuit or overalls: top and bottom in one piece, so an outfit with one has no bottom. It hangs by its neck where a shirt's would be (NAPE), as wide as a body is at the waist (ONEW), and at most down to the ankles (FALL). */
export const isOne = it => !!it && it.k === "one";
const back_ = it => (it.neck && it.neck.back || 5) / 100, wideUp = it => isOne(it) ? Math.min(ONEW / it.bw, FALL / (1 - back_(it)) * it.w / it.h) : TOPW / it.bw, wideLow = it => isOne(it) ? wideUp(it) : BOTW / it.ww;
const brow = it => { const h = wideUp(it) * it.h / it.w; return isOne(it) ? NAPE - back_(it) * h : OV - h * (1 - (it.dy || 0)); };      // where the photo of a top begins
export const legsIn = ({ top, bot }) => bot || (isOne(top) ? top : null);      // what the shoes stand under
/* The size a piece is drawn at next to the others, in units. */
export const broad = it => it.k === "bot" ? wideLow(it) : it.k === "lay" ? LAYW / it.bw : wideUp(it);
const mid = it => it.neck.mid || (it.neck.l[0][0] + it.neck.r[0][0]) / 2;
/* A canvas nobody sees. Safari before 16.4 has none that is not part of a page. */
const sheetOf = (w, h) => typeof OffscreenCanvas === "function" ? new OffscreenCanvas(w, h) : Object.assign(document.createElement("canvas"), { width: w, height: h });
/* Where a photo has cloth, on a grid of a hundred by a hundred. */
export function cloth(img) {
  if (!seen.has(img)) { const c = sheetOf(100, 100), g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, 100, 100); const d = g.getImageData(0, 0, 100, 100).data; seen.set(img, (x, y) => x >= 0 && y >= 0 && x < 100 && y < 100 && d[(y * 100 + x) * 4 + 3] > 110); }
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
/* Where the shoes go, in units from the waist and the centre line: straight under the trouser legs, with the hem hanging over them. The same everywhere an outfit is shown. x, y: the middle of the pair. */
export function beside(sho, bot, imgs) {
  const f = feet(sho, bot, imgs), p = pair(sho), hem = !bot ? .9 : isOne(bot) ? brow(bot) + wideUp(bot) * bot.h / bot.w : BOTW / bot.ww * bot.h / bot.w - reach(bot), x0 = Math.min(...f.map(q => q.x - q.w / 2)), x1 = Math.max(...f.map(q => q.x + q.w / 2)), low = Math.max(hem + p.h * (1 - MEETS(p)), LEG + p.h * .5);
  return { x: (x0 + x1) / 2, y: low - p.h / 2, w: x1 - x0, h: p.h, lies: false };
}
export function stand(g, sho, bot, imgs, { x, y, U, p = beside(sho, bot, imgs) }) { shoesOn(g, sho, bot, imgs, { x, floor: y + (p.y + p.h / 2) * U, U }); }
function pixels(it, img, W) {                              // the layer's photo at the size it is drawn, kept so a move only bends it
  const key = it.src + "|" + W; let r = kept.get(key); if (r) { kept.delete(key); kept.set(key, r); return r; } while (kept.size > 5) kept.delete(kept.keys().next().value); const h = Math.round(W * it.h / it.w), c = sheetOf(W, h), g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, W, h);
  r = { h, c, src: g.getImageData(0, 0, W, h).data, out: new ImageData(W, h), top: sheetOf(W, h) }; kept.set(key, r); return r;
}
/* How far an outfit reaches to each side of its centre line, and over and under the waist, in units. A high collar or a hood reaches well over a shirt. */
export function extent({ top, bot, lay, sho }, imgs) {
  const sides = [lay && [lay, LAYW / lay.bw], top && (!lay || isOne(top)) && [top, lay ? hang(top, lay).tw : wideUp(top)], bot && [bot, BOTW / bot.ww]].filter(Boolean), at = places({ top, bot, lay, sho }, imgs), all = [...Object.values(at), ...(lay && top ? Object.values(places({ top, lay }, imgs, 1)) : [])], s = at.sho;
  return { x0: Math.min(-.2, ...sides.map(([p, w]) => -p.ax * w)), x1: Math.max(.2, ...sides.map(([p, w]) => (1 - p.ax) * w), s ? s.x + s.w : 0), y0: Math.min(-.2, ...all.map(p => p.y)), y1: Math.max(.2, ...all.map(p => p.y + p.h)) };
}
/* Keeps an outfit that reaches from x0 to x1 inside a picture this wide: moved aside first, and made smaller only if it still does not fit. x: where its centre line would like to be. The same up and down, from y0 to y1 inside high, where waist(U) says where the waist would like to be. Gives the scale and the moves. */
export function room({ x0, x1, y0 = 0, y1 = 0 }, { width, x, U, edge, high = 1 / 0, waist = () => 0 }) {
  const k = Math.min(1, (width - 2 * edge) / ((x1 - x0) * U), high / Math.max(.01, (y1 - y0) * U)), u = U * k, y = waist(u), keep = (from, to, lo, hi, at) => Math.max(lo - from * u, Math.min(hi - to * u, at)) - at;
  return { k, dx: keep(x0, x1, edge, width - edge, x), dy: high < 1 / 0 ? keep(y0, y1, 0, high, y) : 0 };
}
/* One piece alone, hanging from the waist line: up for a top, down for a bottom. */
export function piece(g, it, img, { x = 0, y = 0, U, up }) { const w = (up ? wideUp(it) : BOTW / it.ww) * U, h = w * it.h / it.w; g.drawImage(img, x - it.ax * w, up ? y + brow(it) * U : y - reach(it) * U, w, h); }
/* How a top hangs inside a layer, in units from the waist and the centre line. x, y, w, h: the layer. tx, ty, tw, th: the top. back: the back of the layer's neck. hood: the top reaches out above the layer, as a hood does. */
export function hang(top, lay, open = 0) {
  const one = isOne(top), tw = wideUp(top), th = tw * top.h / top.w, w = LAYW / lay.bw, h = w * lay.h / lay.w, nape = top.neck.back / 100 * th, back = lay.neck.back / 100 * h, ny = back - nape + (lay.seam ? .016 : -.012), over = Math.max(0, nape * .12 - ny);
  const y = Math.max(OV + .035 - h * (1 - (lay.dy || 0)), over - HIGH), x = -lay.ax * w;                          // a long layer hangs from the shoulders and falls past the waist
  const big = one ? (NAPE + FALL - y - back) / FALL : open > 0 || lay.seam ? Math.max(1, Math.min(1.5, (.085 - y - ny - nape) / (th * (1 - (top.dy || 0)) - nape))) : 1, wide = one ? big : Math.min(big, 1.14), nx = (mid(lay) * w - mid(top) * tw) / 100, sx = (nx + lay.ax * w - top.ax * tw) / 2;      // the top is tucked in at the waist. A dress grows a little, so its neck meets the layer's and its hem stays as far from the ankles as it was
  return { x, y, w, h, back, hood: !one && nape > .18 && over > .05, tx: x + (one ? sx : open > 0 ? nx + (sx - nx) * open : nx) - mid(top) / 100 * tw * (wide - 1), ty: one ? y + back - nape * big : y + ny - nape * (big - 1), tw: tw * wide, th: th * big };
}
/* Where each piece of an outfit is, in units from the waist and the centre line: its left and upper edge, and its size. */
export function places({ top, bot, lay, sho }, imgs, open = 0) {
  const out = {}; if (bot) { const w = BOTW / bot.ww; out.bot = { x: -bot.ax * w, y: -reach(bot), w, h: w * bot.h / bot.w }; } if (top) { const w = wideUp(top); out.top = { x: -top.ax * w, y: brow(top), w, h: w * top.h / top.w }; }
  if (lay && top) { const H = hang(top, lay, open); out.lay = { x: H.x, y: H.y, w: H.w, h: H.h }; out.top = { x: H.tx, y: H.ty, w: H.tw, h: H.th }; } if (sho) { const s = beside(sho, legsIn({ top, bot }), imgs); out.sho = { x: s.x - s.w / 2, y: s.y - s.h / 2, w: s.w, h: s.h }; } return out;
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
  const waist = (flat, x, y) => bots ? bots(g, flat) : bot && piece(g, bot, imgs[bot.id], { x, y, U }); g.save(); cast(1); if (sho) stand(g, sho, legsIn({ top, bot }), imgs, { x, y, U }); waist(false, x, y);
  if (!lays.length || !top) { if (top) piece(g, top, imgs[top.id], { x, y, U, up: true }); g.restore(); return; }
  plain();
  const on = lays.map(l => ({ ...l, ...sheet(top, l.lay, imgs[l.lay.id], U, l.open) })), h = on[0].H, w = wideUp(top), high = w * top.h / top.w, mix = (a, b) => (a + (b - a) * loose) * U, T = [mix(h.tx, -top.ax * w), mix(h.ty, brow(top)), mix(h.tw, w), mix(h.th, high)], under = (ox = 0, oy = 0) => g.drawImage(imgs[top.id], T[0] - ox, T[1] - oy, T[2], T[3]);
  if (isOne(top) && loose < 1) {      // the skirt or the legs of a one-piece show below the layer; its sleeves stay inside
    const from = Math.min(-OV, h.y + h.h * (1 - (on[0].lay.dy || 0)) - .12), to = from + .42; g.save(); g.translate(x, y); g.beginPath(); [[-.25, from], [.25, from], [.62, to], [1.5, to], [1.5, 2], [-1.5, 2], [-1.5, to], [-.62, to]].forEach(([a, b], i) => g[i ? "lineTo" : "moveTo"](a * U, b * U)); g.closePath(); g.clip(); cast(1); under(); g.restore();
  }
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

/* ── an outfit hanging in a wardrobe ──
   The same for the large outfit and the small ones: everything on one centre line, shoes at their true size on the floor, the hem just over them, and the hanger's stem taking up what is left below the rail. */
/* A pair of shoes: how wide and high it is, in units. A pair seen from the side is wide, one seen from the front is not. */
export function pair(s) { const r = s.w / s.h, w = r > 1.5 ? .37 : r > 1.05 ? .3 : .26 * Math.sqrt(r / .93), h = w / r; return { w, h, front: r <= 1.05 }; }
/* Where the two shoes stand, each under its own trouser leg, facing straight ahead. A pair seen from the side stays together, in the middle. u0, u1: which part of the picture is this shoe. x: its middle, from the centre line. */
const split = new WeakMap(), legs = new WeakMap();
export function feet(s, bot, imgs) {
  const p = pair(s), img = imgs[s.id]; if (!p.front || !img) return [{ u0: 0, u1: 1, x: 0, w: p.w, h: p.h }];
  if (!split.has(img)) { const on = cloth(img); let best = 50, least = 101; for (let x = 38; x <= 62; x++) { let n = 0; for (let y = 0; y < 100; y++) n += on(x, y); if (n < least || n === least && Math.abs(x - 50) < Math.abs(best - 50)) { least = n; best = x; } } split.set(img, least > 45 ? 0 : (best + .5) / 100); }
  const m = split.get(img); if (!m) return [{ u0: 0, u1: 1, x: 0, w: p.w, h: p.h }];
  let at = [-.085, .085]; const cut = bot && imgs[bot.id]; if (cut) {
    if (!legs.has(cut)) { const on = cloth(cut); let low = 99; while (low > 40 && !runs(x => on(x, low), 6).length) low--; let two = null; for (let y = low - 2; y > low - 14 && !two; y--) { const r = runs(x => on(x, y), 9); if (r.length === 2) two = r.map(([a, b]) => (a + b) / 200); } legs.set(cut, two); }
    const two = legs.get(cut), w = wideLow(bot); if (two) at = two.map((c, i) => (i ? 1 : -1) * Math.max(.074, Math.min(.135, Math.abs((c - bot.ax) * w))));
  }
  return [{ u0: 0, u1: m, x: at[0], w: p.w * m, h: p.h }, { u0: m, u1: 1, x: at[1], w: p.w * (1 - m), h: p.h }];
}
/* The shoes on the floor, a soft shadow under each. */
export function shoesOn(g, s, bot, imgs, { x, floor, U }) {
  const img = imgs[s.id], W = img.naturalWidth || img.width, H = img.naturalHeight || img.height, all = feet(s, bot, imgs);
  for (const f of all) ground(g, x + f.x * U, floor - .006 * U, f.w * U * 1.12);
  for (const f of all) g.drawImage(img, f.u0 * W, 0, (f.u1 - f.u0) * W, H, x + (f.x - f.w / 2) * U, floor - f.h * U, f.w * U, f.h * U);
}
/* Where the top of the hanger is: inside the piece, at the back of its neck, so only the hook shows. In units from the waist. */
const upper = (it, lay) => { const h = (lay ? LAYW / it.bw : wideUp(it)) * it.h / it.w; return [!lay ? brow(it) : Math.max(-HIGH, OV + .035 - (1 - (it.dy || 0)) * h), h]; };
/* lay: it is worn as a layer. */
export const NECK = (it, lay) => { const [y, h] = upper(it, lay); return y + back_(it) * h; };
/* Where the photo of a hanging piece begins: the top of its hood or collar. */
export const BROW = (it, lay) => upper(it, lay)[0];
const MEETS = p => p.front ? .44 : .26, LEG = .88;           // how much of a shoe's height the hem hangs over; how far below the waist an ankle is, so shorts do not stand in their shoes
/* Where an outfit hangs in a wardrobe of W by H: how far down the rail and the floor are, and full, the pixels for one unit. As large as the height allows, but in a tall and narrow one, such as a phone's, no wider than leaves room beside it; there the rail hangs lower. */
export function hangsIn(W, H) { const floor = H * .905, most = W * .6, tall = (floor - H * .066) * .925 / 1.9, full = Math.max(35, Math.min(most, tall)); return { floor, full, rail: most < tall ? floor - full * 1.9 / .925 : H * .066 }; }
/* W, H: the space. rail, floor: how far down they are. most: the largest scale, so outfits next to each other are the same size. over: how far a hat reaches above the clothes. */
export function standing({ top, bot, lay, sho }, imgs, { W, H, rail, floor, most = 1 / 0, side = .025, over = 0 }) {
  const e = extent({ top, bot, lay, sho: null }, imgs), p = sho && pair(sho), under = p ? Math.max(p.h * (1 - MEETS(p)), LEG + p.h * .5 - e.y1) : .04, tall = e.y1 - e.y0 + over + under;
  const half = Math.max(-e.x0, e.x1), U = Math.min(most, W * (1 - 2 * side) / (2 * half), (floor - rail) * .925 / tall);
  return { U, x: W / 2, y: floor - (under + e.y1) * U, half, e, shoes: !!p };
}
export function hanger(g, x, rail, y, size) {
  if (!Number.isFinite(y)) return; g.save(); g.translate(x, rail);
  const scale = size / 210, dy = y - rail - 2 * scale, gold = g.createLinearGradient(-11 * scale, 0, 12 * scale, 0);
  ["#715541", "#dbc6aa", "#8e6c52", "#f0ddbe", "#715441"].forEach((c, i) => gold.addColorStop(i / 4, c));
  g.lineCap = "round"; g.lineWidth = Math.max(1, 3 * scale); g.strokeStyle = gold;
  g.beginPath(); g.moveTo(-9 * scale, 0); g.bezierCurveTo(-10 * scale, -15 * scale, 12 * scale, -14 * scale, 9 * scale, 1); g.bezierCurveTo(8 * scale, 8 * scale, 0, 6 * scale, 0, 12 * scale); g.lineTo(0, Math.max(12 * scale, dy + 4 * scale)); g.stroke();
  g.translate(0, dy); g.scale(scale * .72, scale * .8); const wood = g.createLinearGradient(0, 0, 0, 31);
  wood.addColorStop(0, "#6d4d37"); wood.addColorStop(.15, "#b9916d"); wood.addColorStop(.41, "#956c4e"); wood.addColorStop(1, "#513a2b"); g.fillStyle = wood;
  g.beginPath(); g.moveTo(-65, 30); g.bezierCurveTo(-62, 20, -24, 16, -9, 2); g.quadraticCurveTo(0, -3, 9, 2); g.bezierCurveTo(24, 16, 62, 20, 65, 30); g.lineTo(64, 34); g.quadraticCurveTo(21, 18, 0, 14); g.quadraticCurveTo(-21, 18, -64, 34); g.closePath(); g.fill(); g.restore();
}
/* A shoe touches the floor: a soft dark line under it. */
export function ground(g, x, y, w) { g.save(); g.translate(x, y); g.scale(1, .13); const r = g.createRadialGradient(0, 0, 0, 0, 0, w * .56); r.addColorStop(0, "rgba(38,24,16,.5)"); r.addColorStop(.6, "rgba(38,24,16,.22)"); r.addColorStop(1, "rgba(38,24,16,0)"); g.fillStyle = r; g.fillRect(-w, -w, 2 * w, 2 * w); g.restore(); }
/* A whole outfit, hung up, on a canvas of its own that is just wide enough. box: the space it would hang in (see standing). d: dots to a pixel. mid: where its centre line is on that canvas. */
export function hungUp(o, imgs, box, d, open) {
  const s = standing(o, imgs, box), { U, y } = s, mid = Math.ceil(s.half * U + .07 * U), c = document.createElement("canvas"); c.width = Math.ceil(2 * mid * d); c.height = Math.ceil(box.H * d); const g = c.getContext("2d"); g.save(); g.scale(d, d); g.imageSmoothingQuality = "high";
  if (o.top) hanger(g, mid, box.rail, Math.min(y + NECK(o.top) * U, o.lay ? y + NECK(o.lay, true) * U : 1 / 0), U); if (s.shoes) shoesOn(g, o.sho, legsIn(o), imgs, { x: mid, floor: box.floor, U });
  g.restore(); draw(g, { ...o, sho: null }, imgs, { x: mid * d, y: y * d, U: U * d, open }); return { c, mid, U, y, d };
}
