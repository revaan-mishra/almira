/* Cut a garment out of a photo, in the browser, with no model to download. Where it ends is found in outline.js; here the photo is read and the edge is made fine.
   Best on a plain floor, bed or wall. */
let outline = null, GUESS = 0, coming = null;
/* The part that finds the outline comes later than the app itself, which starts sooner that way. Whoever has a photo from loadImage also has this part, or was offline. */
export const cutReady = () => coming = coming || import("./outline.js?v=50").then(m => { ({ outline, GUESS } = m); return true; }, () => { coming = null; return false; });

const LUT = new Float32Array(256);
for (let i = 0; i < 256; i++) { const c = i / 255; LUT[i] = c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }
const fl = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
export function lab(r, g, b, o, i) {
  const R = LUT[r], G = LUT[g], B = LUT[b];
  const fx = fl((.4124 * R + .3576 * G + .1805 * B) / .95047), fy = fl(.2126 * R + .7152 * G + .0722 * B), fz = fl((.0193 * R + .1192 * G + .9505 * B) / 1.08883);
  o[i] = 116 * fy - 16; o[i + 1] = 500 * (fx - fy); o[i + 2] = 200 * (fy - fz);
}
export function labHex(L, a, b) {
  const fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - b / 200, g = t => t > .206893 ? t * t * t : (t - 16 / 116) / 7.787;
  const X = g(fx) * .95047, Y = g(fy), Z = g(fz) * 1.08883;
  const lin = [3.2406 * X - 1.5372 * Y - .4986 * Z, -.9689 * X + 1.8758 * Y + .0415 * Z, .0557 * X - .204 * Y + 1.057 * Z];
  return "#" + lin.map(v => { v = Math.max(0, Math.min(1, v)); v = v <= .0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - .055; return Math.round(v * 255).toString(16).padStart(2, "0"); }).join("");
}
const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const ctx2 = c => c.getContext("2d", { willReadFrequently: true });
const median = a => { a.sort(); return a.length ? a[a.length >> 1] : 0; };

/* A photo file as a canvas no larger than `max` on its long side, turned the way the camera held it. */
export async function loadImage(file, max = 720) {
  let src; const late = cutReady();
  try { src = await createImageBitmap(file, { imageOrientation: "from-image" }); }
  catch (e) {
    src = await new Promise((res, rej) => { const im = new Image(), u = URL.createObjectURL(file); im.onload = () => { URL.revokeObjectURL(u); res(im); }; im.onerror = () => { URL.revokeObjectURL(u); rej(new Error("decode")); }; im.src = u; });
  }
  const W = src.width || src.naturalWidth, H = src.height || src.naturalHeight;
  if (!W || !H) throw new Error("decode");
  const s = Math.min(1, max / Math.max(W, H)), c = mk(Math.max(8, Math.round(W * s)), Math.max(8, Math.round(H * s))), x = ctx2(c);
  x.imageSmoothingQuality = "high"; x.drawImage(src, 0, 0, c.width, c.height);
  if (src.close) src.close(); await late;
  return c;
}

/* What each of w by h spots of a photo looks like: its light, its two colours, and how lively it is up close, which tells wool from a floor of the same colour. px: the photo itself, W by H. */
function looks(src, px, W, H, w, h) {
  const c = mk(w, h), x_ = ctx2(c); x_.imageSmoothingQuality = "high"; x_.drawImage(src, 0, 0, w, h); const d = x_.getImageData(0, 0, w, h).data, raw = new Float32Array(w * h * 3), F = new Float32Array(w * h * 4), g = new Float32Array(W * H); for (let i = 0; i < w * h; i++) lab(d[i * 4], d[i * 4 + 1], d[i * 4 + 2], raw, i * 3); for (let i = 0; i < W * H; i++) g[i] = .3 * px[i * 4] + .59 * px[i * 4 + 1] + .11 * px[i * 4 + 2];
  const C = new Float32Array(w * h * 3); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let k = 0, s = 0, q = 0; const X0 = Math.floor(x * W / w), X1 = Math.max(X0 + 1, Math.floor((x + 1) * W / w)), Y0 = Math.floor(y * H / h), Y1 = Math.max(Y0 + 1, Math.floor((y + 1) * H / h)); for (let Y = Y0; Y < Y1; Y++) for (let i = Y * W + X0; i < Y * W + X1; i++) { const v = g[i]; k++; s += v; q += v * v; } const o = (y * w + x) * 3; C[o] = k; C[o + 1] = s; C[o + 2] = q; }
  /* Each spot is read from the calmest of the four small squares it is a corner of, so an edge beside it does not count as weave and colours do not run into each other. */
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let least = 1e18, X = x, Y = y; for (const Y1 of [y - 1, y]) for (const X1 of [x - 1, x]) { if (X1 < 0 || Y1 < 0 || X1 + 1 >= w || Y1 + 1 >= h) continue; let k = 0, s = 0, q = 0; for (const o of [Y1 * w + X1, Y1 * w + X1 + 1, (Y1 + 1) * w + X1, (Y1 + 1) * w + X1 + 1]) { k += C[o * 3]; s += C[o * 3 + 1]; q += C[o * 3 + 2]; } const v = q / k - (s / k) ** 2; if (v < least) { least = v; X = X1; Y = Y1; } }
    const i = (y * w + x) * 4, l = [Y * w + X, Y * w + Math.min(w - 1, X + 1), Math.min(h - 1, Y + 1) * w + X, Math.min(h - 1, Y + 1) * w + Math.min(w - 1, X + 1)]; for (let d = 0; d < 3; d++) F[i + d] = (raw[l[0] * 3 + d] + raw[l[1] * 3 + d] + raw[l[2] * 3 + d] + raw[l[3] * 3 + d]) / 4; F[i + 3] = 6 * Math.log(1 + Math.sqrt(Math.max(0, least)));
  } return { F, raw };
}
const LAST = new WeakMap();                                // photo -> what was learned from it

/* src: canvas from loadImage. tol 0..100, 50 = automatic. keep: leave the photo whole. pair: two shoes, not one piece.
   Returns {canvas, mode: "cut" | "alpha" | "photo", note, x, y}; x, y: where the corner of the canvas was in the photo. */
export function cutout(src, { tol = 50, keep = false, pair = false } = {}) {
  const W = src.width, H = src.height, full = ctx2(src).getImageData(0, 0, W, H), px = full.data;
  const whole = note => { const c = mk(W, H); ctx2(c).putImageData(full, 0, 0); return { canvas: c, mode: "photo", note: note || "", x: 0, y: 0 }; };
  const crop = (A, mode) => {
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (A[y * W + x] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < x0 + 8 || y1 < y0 + 8) return whole("Nothing was left after the cut, so the whole photo is kept.");
    x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(W - 1, x1 + 2); y1 = Math.min(H - 1, y1 + 2);
    const cw = x1 - x0 + 1, ch = y1 - y0 + 1, c = mk(cw, ch), out = ctx2(c).createImageData(cw, ch), o = out.data;
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const s = ((y + y0) * W + x + x0) * 4, d = (y * cw + x) * 4; o[d] = px[s]; o[d + 1] = px[s + 1]; o[d + 2] = px[s + 2]; o[d + 3] = A[(y + y0) * W + x + x0]; }
    ctx2(c).putImageData(out, 0, 0); return { canvas: c, mode, note: "", x: x0, y: y0 };
  };
  if (keep) return whole("");
  let tr = 0, tn = 0; for (let i = 3; i < px.length; i += 28) { tn++; if (px[i] < 200) tr++; }
  if (tr / tn > .03) { const A = new Uint8ClampedArray(W * H); for (let i = 0; i < W * H; i++) A[i] = px[i * 4 + 3]; return crop(A, "alpha"); }

  if (!outline) return whole("Almira could not load the part that cuts clothes out. Try again when you are online.");
  // work small: the shape is found at about 300 px and snapped to the full photo afterwards
  const s = Math.min(1, 300 / Math.max(W, H)), w = Math.max(8, Math.round(W * s)), h = Math.max(8, Math.round(H * s)), bias = Math.log(2) * 3 * (tol - 50) / 34; let was = LAST.get(src);
  if (!was || was.pair !== pair) { const { F, raw } = looks(src, px, W, H, w, h); LAST.set(src, was = { pair, raw, r: outline(F, w, h, { pair }) }); }      // the slider asks again and again about the same photo
  const { raw } = was, r = was.r && (bias ? was.r.again(bias) : was.r); if (!r || r.frac < .012) return whole("Nothing stood out from the background, so the whole photo is kept.");
  if (was.r.sure < GUESS) return whole("The piece fills this photo, or looks too much like what is behind it, so the whole photo is kept. Take it from further away, on a plain floor or bed sheet.");
  if (r.frac > .9) return whole("The piece and the background are too close in colour to separate, so the whole photo is kept. A plain floor or bed sheet works best.");
  const M = r.M; let out = 0; for (let x = 0; x < w; x++) out += M[x] + M[(h - 1) * w + x]; for (let y = 0; y < h; y++) out += M[y * w] + M[y * w + w - 1];      // how much of the photo's border is cloth: more than a little, and the piece goes on outside it

  // back to full size: scale the mask up, then let each pixel on the edge say which side it is on, by the colours just inside and just outside of there
  const mc = mk(w, h), mx = ctx2(mc), mi = mx.createImageData(w, h); for (let i = 0; i < w * h; i++) { mi.data[i * 4] = mi.data[i * 4 + 1] = mi.data[i * 4 + 2] = 255; mi.data[i * 4 + 3] = M[i] ? 255 : 0; } mx.putImageData(mi, 0, 0);
  const uc = mk(W, H), ux = ctx2(uc); ux.imageSmoothingQuality = "high"; ux.drawImage(mc, 0, 0, W, H); const ua = ux.getImageData(0, 0, W, H).data, A = new Uint8ClampedArray(W * H), t3 = new Float32Array(3), sides = new Map(), R = 5;
  const side = at => { let v = sides.get(at); if (v) return v; const x = at % w, y = at / w | 0; v = new Float32Array(8); for (let Y = Math.max(0, y - R); Y <= Math.min(h - 1, y + R); Y++) for (let X = Math.max(0, x - R); X <= Math.min(w - 1, x + R); X++) { const i = Y * w + X, o = M[i] ? 0 : 4; if (X > 0 && M[i - 1] !== M[i] || X < w - 1 && M[i + 1] !== M[i] || Y > 0 && M[i - w] !== M[i] || Y < h - 1 && M[i + w] !== M[i]) continue; v[o] += raw[i * 3]; v[o + 1] += raw[i * 3 + 1]; v[o + 2] += raw[i * 3 + 2]; v[o + 3]++; } for (const o of [0, 4]) if (v[o + 3]) for (let k = 0; k < 3; k++) v[o + k] /= v[o + 3]; sides.set(at, v); return v; };
  for (let i = 0; i < W * H; i++) {
    const a = ua[i * 4 + 3]; if (a < 12) continue; if (a > 243) { A[i] = 255; continue; }
    const v = side(Math.min(h - 1, Math.floor((i / W | 0) * h / H)) * w + Math.min(w - 1, Math.floor(i % W * w / W))), dl = v[0] - v[4], da = v[1] - v[5], db = v[2] - v[6], far = dl * dl + da * da + db * db; let own = a / 255;
    if (v[3] && v[7] && far > 9) { lab(px[i * 4], px[i * 4 + 1], px[i * 4 + 2], t3, 0); const t = ((t3[0] - v[4]) * dl + (t3[1] - v[5]) * da + (t3[2] - v[6]) * db) / far, sure = Math.min(1, Math.sqrt(far) / 16); own = sure * Math.max(0, Math.min(1, .5 + (t - .5) * 1.5)) + (1 - sure) * own; }
    A[i] = Math.round(255 * Math.max(own * Math.min(1, (a - 12) / 96), (a - 150) / 105));
  }
  return { ...crop(A, "cut"), edge: out > .08 * Math.min(w, h), unsure: was.r.sure < 1 };
}

/* What the wheels and the colour map need to know about a cut-out: its tone, where its body or waistband sits, how wide that is. */
export function measure(canvas, kind, mode) {
  const s = Math.min(1, 220 / canvas.width), w = Math.max(4, Math.round(canvas.width * s)), h = Math.max(4, Math.round(canvas.height * s));
  const c = mk(w, h), x = ctx2(c); x.imageSmoothingQuality = "high"; x.drawImage(canvas, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, on = i => d[i * 4 + 3] > 128, t = new Float32Array(3), ch = [[], [], []];
  const whole = mode === "photo";
  const x0 = whole ? Math.round(w * .3) : 0, x1 = whole ? Math.round(w * .7) : w, y0 = whole ? Math.round(h * .3) : 0, y1 = whole ? Math.round(h * .7) : h;
  for (let y = y0; y < y1; y += 2) for (let X = x0; X < x1; X += 2) { const i = y * w + X; if (!on(i)) continue; lab(d[i * 4], d[i * 4 + 1], d[i * 4 + 2], t, 0); ch[0].push(t[0]); ch[1].push(t[1]); ch[2].push(t[2]); }
  const L = median(Float32Array.from(ch[0])), a = median(Float32Array.from(ch[1])), b = median(Float32Array.from(ch[2])), C = Math.hypot(a, b), hue = Math.atan2(b, a) * 180 / Math.PI;
  const out = { w: canvas.width, h: canvas.height, tone: labHex(L, a, b), L: Math.round(L), C: Math.round(C), earth: C >= 8 && C <= 42 && L < 56 && hue > 30 && hue < 100, photo: whole, bw: .78, ww: .8, ax: .5, dy: 0 };
  if (whole || kind === "sho" || kind === "ext") return out;
  const up = kind !== "bot", one = kind === "one";
  const run = y => { let bs = 0, bl = 0, cs = -1; for (let X = 0; X <= w; X++) { const f = X < w && on(y * w + X); if (f && cs < 0) cs = X; if (!f && cs >= 0) { if (X - cs > bl) { bl = X - cs; bs = cs; } cs = -1; } } return [bs, bl]; };
  const band = one ? [.18, .55] : up ? [.8, .93] : [.02, .09], ws = [], cs = [];      // a dress is measured between its shoulders and its hips
  for (let y = Math.floor(h * band[0]); y <= Math.min(h - 1, Math.ceil(h * band[1])); y++) { const [s0, l] = run(y); if (l > 2) { ws.push(l / w); cs.push((s0 + l / 2) / w); } }
  if (ws.length) {
    const width = median(Float32Array.from(ws)), ax = Math.max(.2, Math.min(.8, median(Float32Array.from(cs))));
    out.ax = ax;
    if (one) { const s = ws.slice().sort((a, b) => a - b); out.bw = Math.max(.2, Math.min(.92, s[s.length >> 2])); }      // where it is slim, so sleeves and a wide skirt say nothing about its size
    else if (up) { out.bw = Math.max(.38, Math.min(.92, width)); const X = Math.round(ax * (w - 1)); let yh = h - 1; while (yh > 0 && !on(yh * w + X)) yh--; out.dy = Math.max(0, Math.min(.15, 1 - (yh + 1) / h)); }
    else out.ww = Math.max(.3, Math.min(.95, width));
  }
  return out;
}

/* A small fingerprint of a photo, 64 bits as 16 letters and digits: whether each spot is darker than the one to its right, on a grid of nine by eight over the piece itself.
   A smaller, darker or paler copy of the same photo gets nearly the same one; what is outside the piece counts as brighter than any cloth, so the outline counts too. */
export function printOf(canvas) {
  const W = canvas.width, H = canvas.height, d = ctx2(canvas).getImageData(0, 0, W, H).data; let x0 = W, x1 = -1, y0 = H, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 128) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < x0) return "0".repeat(16); const w = x1 - x0 + 1, h = y1 - y0 + 1, sum = new Float64Array(72), n = new Float64Array(72);
  for (let y = y0; y <= y1; y++) { const r = Math.floor((y - y0) * 8 / h) * 9; for (let x = x0; x <= x1; x++) { const i = (y * W + x) * 4, c = r + Math.floor((x - x0) * 9 / w), a = d[i + 3] / 255; n[c]++; sum[c] += a * Math.sqrt(.2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]) + (1 - a) * 18; } }
  let out = ""; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c += 4) { let v = 0; for (let b = 0; b < 4; b++) { const i = r * 9 + c + b; v = v * 2 + (sum[i] / (n[i] || 1) < sum[i + 1] / (n[i + 1] || 1) ? 1 : 0); } out += v.toString(16); }
  return out;
}
/* Only the part of a picture that is not see-through, with a little room around it, and where that was. null when next to nothing is left. */
export function trimmed(canvas) {
  const W = canvas.width, H = canvas.height, d = ctx2(canvas).getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1, n = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 24) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (n < 400 || x1 < x0 + 8 || y1 < y0 + 8) return null; x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(W - 1, x1 + 2); y1 = Math.min(H - 1, y1 + 2); const c = mk(x1 - x0 + 1, y1 - y0 + 1); c.getContext("2d").drawImage(canvas, -x0, -y0); return { canvas: c, x: x0, y: y0 };
}
/* In how many of the 64 bits two fingerprints differ. */
export const alikePrint = (a, b) => { let n = 0; for (let i = 0; i < 16; i++) { let v = parseInt(a[i], 16) ^ parseInt(b[i], 16); for (; v; v >>= 1) n += v & 1; } return n; };

/* The photo as it was taken, only smaller: for a closer look, or a better cut later. */
export const loadLarge = async file => toBlob(await loadImage(file, 1600), "image/jpeg", .85);
export const toBlob = (canvas, type = "image/webp", q = .86) => new Promise((res, rej) => canvas.toBlob(b => b ? res(b) : rej(new Error("encode")), type, q));
export const readURL = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
