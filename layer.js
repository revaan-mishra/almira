/* A layer worn open or closed over a top, the way a shop shows it: shoulders and sleeves stay where they are, the two front edges turn back,
   and the top sits inside the neckline. Everything is worked out from one photo of the closed piece. No page or storage in here.
   neck: the edges of the neck opening, from the top down to where they meet, in hundredths of the photo: { l: [[x, y]…], r: [[x, y]…], back: how high the back of the neck sits }.
   seam: the front line from there down to the hem, only for a piece that opens. */
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, smooth = t => t * t * (3 - 2 * t);

/* Four points say where a piece opens: the two ends of the collar, where they meet, and the front line at the hem. line: [left x, y, right x, y, meeting x, y, hem x, y]. */
const CURVE = [[0, 0], [.18, .45], [.4, .75], [.68, .94], [1, 1]];
export function shapeFrom([lx, ly, rx, ry, mx, my, hx, hy], opens) {
  if (lx > rx) [lx, ly, rx, ry] = [rx, ry, lx, ly]; my = Math.max(my, ly + 2, ry + 2); hy = Math.max(hy, my + 10);      // points dragged past each other still make a neck
  const side = (x, y) => CURVE.map(([a, b]) => [x + (mx - x) * a, y + (my - y) * b]);
  return { neck: { l: side(lx, ly), r: side(rx, ry), back: Math.min(ly, ry) + 2 }, ...(opens && { seam: [[mx, my + .1], [hx, hy]] }) };
}
export const lineOf = ({ neck, seam }) => { const m = neck.l[neck.l.length - 1], h = seam ? seam[seam.length - 1] : [m[0], 98]; return [...neck.l[0], ...neck.r[0], ...m, ...h]; };
/* A first guess at those points from the outline alone. on(x, y): whether the photo has cloth there, both in whole hundredths. ax: the piece's centre line. slim: the photo's width over its height. */
export function guessLine(on, ax, slim) {
  const c = Math.round(clamp(ax, .25, .75) * 100), tops = x => { for (let y = 0; y < 60; y++) if (on(x, y)) return y; return 60; }, best = (from, to) => { let x = from, y = 99; for (let i = from; i <= to; i++) { const t = tops(i); if (t < y) { y = t; x = i; } } return [x, y]; };
  const span = y => { let l = -1, r = -1; for (let x = 0; x < 100; x++) if (on(x, y)) { if (l < 0) l = x; r = x; } return [l, r, r - l]; };
  for (let y = 8, most = 0, at = null; y < 44; y++) {      // a hood: the outline swells, narrows again at the neck, then widens into the shoulders
    const s = span(y); if (at && s[2] > at[2] * 1.45 && at[3] > 14) { const d = at[2] * .17, t = at[3] - 2; let hem = 99; while (hem > 60 && !on(c, hem)) hem--; return [at[0] + d, t, at[1] - d, t, (at[0] + at[1]) / 2, t + 12, c, hem]; }
    most = Math.max(most, s[2]); if (s[2] > 0 && s[2] <= most - 2 && (!at || s[2] <= at[2])) at = [...s, y];
  }
  const L = best(c - 24, c - 3), R = best(c + 3, c + 24), top = Math.min(L[1], R[1]), row = top + 3; let l, r;
  if (tops(c) > row) { l = L[0]; r = R[0]; while (l < c - 5 && tops(l + 1) <= L[1] + 1) l++; while (r > c + 5 && tops(r - 1) <= R[1] + 1) r--; }      // the neck itself is cut away: take the inner side of the collar
  else { l = r = c; while (l > c - 18 && on(l - 1, row)) l--; while (r < c + 18 && on(r + 1, row)) r++; l++; r--; }
  if (r - l < 10) { l = c - 9; r = c + 9; }
  const my = Math.min(45, Math.max(tops(c) + 2, top + Math.max(4, (r - l) / 2 * slim * .8))); let hem = 99; while (hem > 60 && !on(c, hem)) hem--;
  return [l, Math.max(top, .5), r, Math.max(top, .5), (l + r) / 2, my, c, hem];
}

/* Where an edge is at height y (all in hundredths): its points joined by a soft curve. */
function along(pts, y) {
  if (y <= pts[0][1]) return pts[0][0]; const n = pts.length - 1; if (y >= pts[n][1]) return pts[n][0];
  let i = 0; while (pts[i + 1][1] < y) i++; const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], t = (y - y0) / (y1 - y0 || 1);
  const a = i ? (x1 - pts[i - 1][0]) / (y1 - pts[i - 1][1] || 1) : (x1 - x0) / (y1 - y0 || 1), b = i + 2 <= n ? (pts[i + 2][0] - x0) / (pts[i + 2][1] - y0 || 1) : (x1 - x0) / (y1 - y0 || 1), h = y1 - y0;
  return (2 * t ** 3 - 3 * t * t + 1) * x0 + (t ** 3 - 2 * t * t + t) * h * a + (3 * t * t - 2 * t ** 3) * x1 + (t ** 3 - t * t) * h * b;
}
export const WIDE = .46;                                    // how far each front turns back at the hem, as a share of half the body
/* How open the piece is at height u (0 at the neck, 1 at the hem) when the whole move is at T. The zip runs down, so the hem follows the neck. */
const part = (T, u) => smooth(clamp(T * 1.45 - u * .45));
/* For every row of the photo: the two edges, how far they have moved, and how far out the fabric gives way. In pixels. */
export function edges(it, w, h, T) {
  const { neck, seam } = it, L = seam ? [...neck.l, ...seam] : neck.l, R = seam ? [...neck.r, ...seam] : neck.r, top = Math.min(neck.l[0][1], neck.r[0][1]), from = seam ? Math.max(top, neck.l[neck.l.length - 1][1] * .45) : 0, body = it.bw * w * .47, end = seam ? 100 : neck.l[neck.l.length - 1][1], rows = [];
  for (let y = 0; y < h; y++) {
    const p = (y + .5) / h * 100, l = along(L, p) / 100 * w, r = along(R, p) / 100 * w, mid = seam ? along(seam, p) / 100 * w : it.ax * w, u = clamp((p - from) / (100 - from));
    const g = seam ? WIDE * body * (1 - Math.exp(-4.2 * u)) / (1 - Math.exp(-4.2)) * part(T, u) : 0; rows.push({ on: p >= top - .01 && p <= end, l, r, g, L: Math.min(l - 4, mid - body), R: Math.max(r + 4, mid + body) });
  }
  return rows;
}
/* The fronts of the piece with the fabric gathered back from the opening. src and out: RGBA pixels, w wide. */
export function fronts(src, out, w, h, rows) {
  for (let y = 0; y < h; y++) {
    const e = rows[y], o = y * w * 4; if (!e.on) { out.set(src.subarray(o, o + w * 4), o); continue; }
    const l = e.l - e.g, r = e.r + e.g, kl = Math.min(.46, e.g / Math.max(1, e.l - e.L)), kr = Math.min(.46, e.g / Math.max(1, e.R - e.r));
    for (let x = 0; x < w; x++) {
      const i = o + x * 4, c = x + .5; let s = c, a = 1, shade = 1;
      if (c > e.L && c < l + 1) { const H = e.l - e.L, q = clamp((c - e.L) / H, 0, 1 - kl), t = kl > .001 ? (1 - Math.sqrt(Math.max(0, 1 - 4 * kl * q))) / (2 * kl) : q; s = e.L + t * H; a = clamp(l + .5 - c); shade = 1 - kl * .75 * t ** 5; }
      else if (c < e.R && c > r - 1) { const H = e.R - e.r, q = clamp((e.R - c) / H, 0, 1 - kr), t = kr > .001 ? (1 - Math.sqrt(Math.max(0, 1 - 4 * kr * q))) / (2 * kr) : q; s = e.R - t * H; a = clamp(c - r + .5); shade = 1 - kr * .75 * t ** 5; }
      else if (c >= l && c <= r) { out[i + 3] = 0; continue; }
      s = clamp(s - .5, 0, w - 1); const n = s | 0, f = s - n, p = o + n * 4, q = o + Math.min(w - 1, n + 1) * 4;
      out[i] = (src[p] * (1 - f) + src[q] * f) * shade; out[i + 1] = (src[p + 1] * (1 - f) + src[q + 1] * f) * shade; out[i + 2] = (src[p + 2] * (1 - f) + src[q + 2] * f) * shade; out[i + 3] = (src[p + 3] * (1 - f) + src[q + 3] * f) * a;
    }
  }
}
/* The opening itself as a path, from above the neck to the hem, for showing the top through it. rise: how far above the neck a collar may stand. */
export function opening(rows, h, rise) {
  const on = rows.map((e, y) => [e, y]).filter(([e]) => e.on), p = new Path2D(); if (!on.length) return p; const [f, y0] = on[0], last = on[on.length - 1]; p.moveTo(f.l - f.g, y0 - rise);
  for (const [e, y] of on) p.lineTo(e.l - e.g, y + .5); p.lineTo(last[0].l - last[0].g, last[1] + 1); p.lineTo(last[0].r + last[0].g, last[1] + 1); for (let i = on.length - 1; i >= 0; i--) p.lineTo(on[i][0].r + on[i][0].g, on[i][1] + .5); p.lineTo(f.r + f.g, y0 - rise); p.closePath(); return p;
}
