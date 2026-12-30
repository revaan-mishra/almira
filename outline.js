/* Where a piece ends and the background begins. Both sides are learned from the photo itself, as clouds of light, colour and weave,
   and the outline is the cheapest line between them: along edges in the photo, and round what looks like the piece.
   Nothing is downloaded and nothing was trained; a white shoe on white tiles can still fool it. */

/* The cheapest line between two kinds of pixels: a minimum cut on the photo's own grid (Boykov and Kolmogorov, 2004).
   to[i] > 0: how much pixel i wants to be the piece, < 0: the background. side(d, i): what it costs to part pixel i from its neighbour in direction d (0 right, 1 down, 2 down right, 3 down left). Returns 1 for the piece. */
export function minCut(w, h, to, side) {
  const W = w + 2, N = W * (h + 2), off = [1, W, W + 1, W - 1, -1, -W, -W - 1, -W + 1], cap = Array.from({ length: 8 }, () => new Float32Array(N)), tr = new Float32Array(N), NONE = 255, ROOT = 254, ORPH = 253, par = new Uint8Array(N).fill(NONE), tree = new Uint8Array(N), ts = new Int32Array(N), dist = new Int32Array(N), inQ = new Uint8Array(N); let time = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, p = (y + 1) * W + x + 1; tr[p] = to[i]; if (x < w - 1) cap[0][p] = cap[4][p + 1] = side[0][i]; if (y < h - 1) cap[1][p] = cap[5][p + W] = side[1][i]; if (x < w - 1 && y < h - 1) cap[2][p] = cap[6][p + W + 1] = side[2][i]; if (x > 0 && y < h - 1) cap[3][p] = cap[7][p + W - 1] = side[3][i]; }
  const Q = new Int32Array(N + 1); let qh = 0, qt = 0; const push = p => { if (inQ[p]) return; inQ[p] = 1; Q[qt] = p; qt = qt === N ? 0 : qt + 1; }; let orphans = [];
  for (let p = 0; p < N; p++) if (tr[p]) { par[p] = ROOT; tree[p] = tr[p] > 0 ? 1 : 2; dist[p] = 1; push(p); }
  const orphan = p => { par[p] = ORPH; orphans.push(p); };
  /* Pushes as much as fits along the path that goes over the edge from p in direction d. */
  function augment(p, d) {
    const q = p + off[d]; let f = cap[d][p]; for (let i = p; ;) { const a = par[i]; if (a === ROOT) { if (tr[i] < f) f = tr[i]; break; } const j = i + off[a], c = cap[(a + 4) & 7][j]; if (c < f) f = c; i = j; } for (let i = q; ;) { const a = par[i]; if (a === ROOT) { if (-tr[i] < f) f = -tr[i]; break; } const c = cap[a][i]; if (c < f) f = c; i += off[a]; }
    cap[(d + 4) & 7][q] += f; cap[d][p] -= f; for (let i = p; ;) { const a = par[i]; if (a === ROOT) { tr[i] -= f; if (tr[i] <= 1e-6) { tr[i] = 0; orphan(i); } break; } const j = i + off[a]; cap[a][i] += f; if ((cap[(a + 4) & 7][j] -= f) <= 1e-6) { cap[(a + 4) & 7][j] = 0; orphan(i); } i = j; } for (let i = q; ;) { const a = par[i]; if (a === ROOT) { tr[i] += f; if (tr[i] >= -1e-6) { tr[i] = 0; orphan(i); } break; } const j = i + off[a]; cap[(a + 4) & 7][j] += f; if ((cap[a][i] -= f) <= 1e-6) { cap[a][i] = 0; orphan(i); } i = j; }
  }
  /* A pixel cut off from its tree looks for another parent in it, and is free when there is none. */
  function adopt() {
    for (let o; orphans.length; ) { const list = orphans; orphans = []; for (o of list) {
      const t = tree[o]; let best = -1, bd = 1e9; for (let d = 0; d < 8; d++) { const j = o + off[d]; if (tree[j] !== t || par[j] === NONE || !((t === 1 ? cap[(d + 4) & 7][j] : cap[d][o]) > 0)) continue; let k = 0, i = j; for (;;) { if (ts[i] === time) { k += dist[i]; break; } const a = par[i]; k++; if (a === ROOT) { ts[i] = time; dist[i] = 1; break; } if (a === ORPH || a === NONE) { k = 1e9; break; } i += off[a]; } if (k >= 1e9) continue; if (k < bd) { bd = k; best = d; } for (i = j; ts[i] !== time; i += off[par[i]]) { ts[i] = time; dist[i] = k--; } }
      if (best >= 0) { par[o] = best; ts[o] = time; dist[o] = bd + 1; continue; }
      for (let d = 0; d < 8; d++) { const j = o + off[d]; if (tree[j] !== t || par[j] === NONE) continue; if ((t === 1 ? cap[(d + 4) & 7][j] : cap[d][o]) > 0) push(j); const a = par[j]; if (a < 8 && j + off[a] === o) orphan(j); } tree[o] = 0; par[o] = NONE;
    } }
  }
  let cur = -1; for (;;) {
    let p = cur; if (p >= 0 && par[p] === NONE) p = -1; if (p < 0) { for (;;) { if (qh === qt) { p = -1; break; } p = Q[qh]; qh = qh === N ? 0 : qh + 1; inQ[p] = 0; if (par[p] !== NONE) break; } if (p < 0) break; }
    let hit = -1, from = 0; const t = tree[p]; for (let d = 0; d < 8; d++) { const j = p + off[d], c = t === 1 ? cap[d][p] : cap[(d + 4) & 7][j]; if (!(c > 0)) continue; if (par[j] === NONE) { tree[j] = t; par[j] = (d + 4) & 7; ts[j] = ts[p]; dist[j] = dist[p] + 1; push(j); } else if (tree[j] !== t) { if (t === 1) { hit = d; from = p; } else { hit = (d + 4) & 7; from = j; } break; } else if (ts[j] <= ts[p] && dist[j] > dist[p]) { par[j] = (d + 4) & 7; ts[j] = ts[p]; dist[j] = dist[p] + 1; } }
    time++; if (hit < 0) { cur = -1; continue; } augment(from, hit); adopt(); cur = p;
  }
  const out = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[y * w + x] = tree[(y + 1) * W + x + 1] === 1 ? 1 : 0; return out;
}

/* Every number here was measured on made-up photos (research/2026-12-31-best-app/cutout-test); most can be halved or doubled with little change.
   SURE: how much one pixel's own looks can count. EDGE: what a line through a smooth part costs. MIDDLE, RIM: a piece is rather in the middle than on the rim. SLOPE: how much uneven light is taken off. THIN: how thin a thread is. LIKE: how alike two colours are. SMALL: how much a tiny outline loses. */
const SURE = 7, EDGE = 14, MIDDLE = 1.6, RIM = 3.5, SLOPE = 30, THIN = 2, LIKE = 14, SMALL = 24, SOFT = [5, 2, 2, 3], STEPS = [[1, 0], [0, 1], [1, 1], [-1, 1]];

/* Up to k clouds that a group of pixels falls into. F: four numbers a pixel: light, two colours, weave. Each cloud is 15 numbers in a row: its middle (4), its shape (10), its weight. */
export function clouds(F, idx, k = 5) {
  const step = Math.max(1, Math.floor(idx.length / 2500)), m = Math.ceil(idx.length / step); if (!m) return new Float64Array(0); const P = new Float64Array(m * 4), C = new Float64Array(k * 4), q = new Float64Array(m).fill(1e18), who = new Uint8Array(m); let n = 1;
  for (let j = 0; j < m; j++) for (let d = 0; d < 4; d++) { P[j * 4 + d] = F[idx[j * step] * 4 + d]; C[d] += P[j * 4 + d] / m; }
  for (;; n++) { let b = 0, at = 0; const c = (n - 1) * 4; for (let j = 0, o = 0; j < m; j++, o += 4) { const x = P[o] - C[c], y = P[o + 1] - C[c + 1], z = P[o + 2] - C[c + 2], u = P[o + 3] - C[c + 3], e = x * x + y * y + z * z + u * u; if (e < q[j]) q[j] = e; if (q[j] > b) { b = q[j]; at = o; } } if (n === k || b < 4) break; for (let d = 0; d < 4; d++) C[n * 4 + d] = P[at + d]; }
  for (let it = 0; it < 6; it++) { const T = new Float64Array(n * 5); for (let j = 0, o = 0; j < m; j++, o += 4) { let b = 1e18, w = 0; for (let c = 0; c < n; c++) { const x = P[o] - C[c * 4], y = P[o + 1] - C[c * 4 + 1], z = P[o + 2] - C[c * 4 + 2], u = P[o + 3] - C[c * 4 + 3], e = x * x + y * y + z * z + u * u; if (e < b) { b = e; w = c; } } who[j] = w; for (let d = 0; d < 4; d++) T[w * 5 + d] += P[o + d]; T[w * 5 + 4]++; } for (let c = 0; c < n; c++) if (T[c * 5 + 4]) for (let d = 0; d < 4; d++) C[c * 4 + d] = T[c * 5 + d] / T[c * 5 + 4]; }
  const out = []; for (let c = 0; c < n; c++) {
    let N = 0; const V = new Float64Array(16), L = new Float64Array(16); for (let j = 0; j < m; j++) if (who[j] === c) { N++; for (let a = 0; a < 4; a++) for (let b = 0; b <= a; b++) V[a * 4 + b] += (P[j * 4 + a] - C[c * 4 + a]) * (P[j * 4 + b] - C[c * 4 + b]); } if (N < Math.max(4, m * .008)) continue; let det = 0;
    for (let a = 0; a < 4; a++) for (let b = 0; b <= a; b++) { let v = V[a * 4 + b] / N + (a === b ? SOFT[a] : 0); for (let e = 0; e < b; e++) v -= L[a * 4 + e] * L[b * 4 + e]; if (a === b) { const l = Math.sqrt(Math.max(v, 1e-6)); det += Math.log(l); L[a * 5] = 1 / l; } else L[a * 4 + b] = v * L[b * 5]; }
    out.push(C[c * 4], C[c * 4 + 1], C[c * 4 + 2], C[c * 4 + 3], L[0], L[4], L[5], L[8], L[9], L[10], L[12], L[13], L[14], L[15], Math.log(N / m) - det);
  }
  return Float64Array.from(out);
}
/* How well a pixel fits the best of the clouds, as a logarithm. */
function fits(M, F, i) { let best = -1e9; const p = F[i * 4], q = F[i * 4 + 1], r = F[i * 4 + 2], s = F[i * 4 + 3]; for (let o = 0; o < M.length; o += 15) { const a = (p - M[o]) * M[o + 4], b = (q - M[o + 1] - M[o + 5] * a) * M[o + 6], d = (r - M[o + 2] - M[o + 7] * a - M[o + 8] * b) * M[o + 9], e = (s - M[o + 3] - M[o + 10] * a - M[o + 11] * b - M[o + 12] * d) * M[o + 13], v = M[o + 14] - .5 * (a * a + b * b + d * d + e * e); if (v > best) best = v; } return best; }

/* Makes every group of pixels in M that hangs together smaller by one. */
function thinner(M, w, h) { const O = new Uint8Array(w * h); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; O[i] = M[i] & M[i - 1] & M[i + 1] & M[i - w] & M[i + w] & M[i - w - 1] & M[i - w + 1] & M[i + w - 1] & M[i + w + 1]; } return O; }
/* Only the piece: what hangs on to it by a thread goes when it lies on the rim of the photo or has other colours. pair: a second one of about its size stays. */
export function piece(M, F, w, h, rim, pair) {
  const N = w * h; let E = M; for (let k = 0; k < THIN; k++) E = thinner(E, w, h); const id = new Int32Array(N), q = new Int32Array(N), C = [null]; let qt = 0; const round = (p, f) => { const x = p % w; if (x > 0) f(p - 1); if (x < w - 1) f(p + 1); if (p >= w) f(p - w); if (p < N - w) f(p + w); };
  for (let i = 0; i < N; i++) if (E[i] && !id[i]) { const c = C.length; let sp = qt, n = 0, edge = 0, L = 0, a = 0, b = 0; q[qt++] = i; id[i] = c; while (sp < qt) { const p = q[sp++]; n++; L += F[p * 4]; a += F[p * 4 + 1]; b += F[p * 4 + 2]; if (rim[p]) edge++; round(p, o => { if (E[o] && !id[o]) { id[o] = c; q[qt++] = o; } }); } C.push({ n, edge: edge / n, L: L / n, a: a / n, b: b / n }); }
  if (C.length < 2) return M; let top = 1; for (let c = 2; c < C.length; c++) if (C[c].n > C[top].n) top = c; for (let qh = 0; qh < qt; qh++) { const p = q[qh]; round(p, o => { if (M[o] && !id[o]) { id[o] = id[p]; q[qt++] = o; } }); }
  const joined = new Uint8Array(N), z = [id.indexOf(top)]; joined[z[0]] = 1; for (let k = 0; k < z.length; k++) round(z[k], o => { if (M[o] && !joined[o]) { joined[o] = 1; z.push(o); } }); for (let i = 0; i < N; i++) if (id[i] && !joined[i]) C[id[i]].loose = true;      // a loose bit that touches nothing is no part of it
  const T = C[top], good = C.map((c, k) => k === top || !!c && (pair && c.n > T.n * .45 || !c.loose && c.edge < .02 && Math.hypot((c.L - T.L) * .5, c.a - T.a, c.b - T.b) < LIKE)), out = new Uint8Array(N); for (let i = 0; i < N; i++) if (id[i] && good[id[i]]) out[i] = 1; return out;
}
/* Uneven light: a gentle slope through what the rim shows is taken off the whole photo. */
function level(F, rimAt, w, h) {
  const place = i => { const x = (i % w) / w - .5, y = (i / w | 0) / h - .5; return [1, x, y, x * x, x * y, y * y]; }; let keep = rimAt, z = null;
  for (let t = 0; t < 3; t++) { const A = new Float64Array(42), step = Math.max(1, Math.floor(keep.length / 3000)); for (let k = 0; k < keep.length; k += step) { const b = place(keep[k]); for (let r = 0; r < 6; r++) { for (let c = 0; c < 6; c++) A[r * 7 + c] += b[r] * b[c]; A[r * 7 + 6] += b[r] * F[keep[k] * 4]; } } for (let r = 0; r < 6; r++) A[r * 8] += keep.length / step * (r ? 2e-4 : 0) + 1e-6; for (let c = 0; c < 6; c++) for (let r = c + 1; r < 6; r++) { const f = A[r * 7 + c] / A[c * 8]; for (let k = c; k < 7; k++) A[r * 7 + k] -= f * A[c * 7 + k]; } z = new Float64Array(6); for (let r = 5; r >= 0; r--) { let v = A[r * 7 + 6]; for (let c = r + 1; c < 6; c++) v -= A[r * 7 + c] * z[c]; z[r] = v / A[r * 8]; }
    const err = keep.map(i => { const b = place(i); let v = 0; for (let r = 0; r < 6; r++) v += b[r] * z[r]; return Math.abs(F[i * 4] - v); }), mid = Float64Array.from(err).sort()[err.length >> 1]; keep = keep.filter((_, k) => err[k] <= Math.max(3, mid * 2.5)); }
  for (let i = 0; i < w * h; i++) { const b = place(i); let v = 0; for (let r = 1; r < 6; r++) v += b[r] * z[r]; F[i * 4] -= Math.max(-SLOPE, Math.min(SLOPE, v)); }
}

/* A photo ready to be cut: F as above, already level. first: a guess -> the best outline that grows from it, or null. */
function ready(F, w, h, pair) {
  const N = w * h, m = Math.max(2, Math.round(.035 * Math.min(w, h))), rim = new Uint8Array(N), rimAt = [], pull = new Float32Array(N); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (x < m || y < m || x >= w - m || y >= h - m) { rim[i] = 1; rimAt.push(i); } pull[i] = MIDDLE * (.7 - Math.max(Math.abs(x / (w - 1) - .5), Math.abs(y / (h - 1) - .5)) * 2) - (rim[i] ? RIM : 0); }
  return { F, w, h, N, rim, rimAt, pull, pair, cut() {
    let sum = 0, n = 0; const steep = STEPS.map(([dx, dy]) => { const o = new Float32Array(N); for (let y = 0; y < h - dy; y++) for (let x = Math.max(0, -dx); x < w - Math.max(0, dx); x++) { const i = y * w + x, j = i + dy * w + dx, e = (F[i * 4] - F[j * 4]) ** 2 + (F[i * 4 + 1] - F[j * 4 + 1]) ** 2 + (F[i * 4 + 2] - F[j * 4 + 2]) ** 2; o[i] = e; sum += e; n++; } return o; }), beta = 1 / Math.max(.5, 2 * sum / n); this.edge = steep.map(o => o.map(e => 1 - Math.exp(-beta * e))); this.side = this.edge.map((o, k) => o.map(e => EDGE * (1 - .92 * e) / (k > 1 ? 1.414 : 1))); return this;
  } };
}
/* known: what was learned before, for the first round. */
function settle(R, guess, times, known = null) {
  const { F, w, h, N, rim, pull, side, edge, pair } = R; let cur = guess, looks = null, learned = known;
  for (let it = 0; it < times; it++) { let k = 0; for (let i = 0; i < N; i++) k += cur[i]; if (k < N * .012 || N - k < N * .03) return null; const a = new Int32Array(k), b = new Int32Array(N - k); for (let i = 0, x = 0, y = 0; i < N; i++) if (cur[i]) a[x++] = i; else b[y++] = i; const [A, B] = learned = it === 0 && known || [clouds(F, a), clouds(F, b)]; if (!A.length || !B.length) return null; looks = new Float32Array(N); const to = new Float32Array(N); for (let i = 0; i < N; i++) { looks[i] = Math.max(-SURE, Math.min(SURE, fits(A, F, i) - fits(B, F, i))); to[i] = looks[i] + pull[i]; }
    const next = minCut(w, h, to, side); let same = 0; for (let i = 0; i < N; i++) if (next[i] === cur[i]) same++; cur = next; if (same > N * .998) break; }
  const M = piece(cur, F, w, h, rim, pair); let n = 0, on = 0, line = 0, out = 0, a = 0, b = 0; for (let i = 0; i < N; i++) if (M[i]) { n++; a += looks[i]; } else b -= looks[i]; if (n < N * .012 || n > N * .9) return null;
  STEPS.forEach(([dx, dy], k) => { for (let y = 0; y < h - dy; y++) for (let x = Math.max(0, -dx); x < w - Math.max(0, dx); x++) { const i = y * w + x; if (M[i] !== M[i + dy * w + dx]) { line++; on += edge[k][i]; } } }); for (let x = 0; x < w; x++) out += M[x] + M[N - 1 - x]; for (let y = 0; y < h; y++) out += M[y * w] + M[y * w + w - 1];
  /* How good it is: the two sides look different, the line runs along edges, the piece does not leave the photo, and it is not some small part, such as a sole. */
  return { M, looks, known: learned, frac: n / N, sure: Math.min((a / n + b / (N - n)) / SURE / .95, on / Math.max(1, line) / .7), score: on / Math.max(1, line) - 1.5 * out / (2 * (w + h)) + 2 * a / n / SURE + .3 * b / (N - n) / SURE - SMALL * Math.max(0, .12 - n / N) };
}
/* Below this the two sides hardly differ, as in a photo that shows nothing but cloth: what was found is a guess. From 1 on it is sure. */
export const GUESS = .58;
/* F: light, two colours and weave for each of w by h pixels. more: guesses of others. Returns null, or { M, frac, sure, again(bias) }: again gives the outline once more, larger or smaller, without learning anew. */
export function outline(F, w, h, { pair = false, bias = 0, more = [] } = {}) {
  const R = ready(F, w, h, pair); level(F, R.rimAt, w, h); R.cut();
  /* The guesses are tried on a quarter of the pixels, and only the best one in full. */
  const W = w >> 1, H = h >> 1, G = new Float32Array(W * H * 4), half = M => { const o = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * 2 * w + x * 2; o[y * W + x] = M[i] + M[i + 1] + M[i + w] + M[i + w + 1] > 1 ? 1 : 0; } return o; }; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let d = 0; d < 4; d++) { const i = (y * 2 * w + x * 2) * 4 + d; G[(y * W + x) * 4 + d] = (F[i] + F[i + 4] + F[i + w * 4] + F[i + w * 4 + 4]) / 4; }
  const S = ready(G, W, H, pair).cut(), guess = more.map(half), C = clouds(G, S.rimAt); if (C.length) { const f = Float32Array.from({ length: W * H }, (_, i) => fits(C, G, i)), low = Float32Array.from(S.rimAt, i => f[i]).sort()[Math.floor(S.rimAt.length * .06)];
    for (const t of [4, 14]) { const g = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) if (f[i] < low - t && !S.rim[i]) g[i] = 1; guess.push(g); }
    const wet = new Uint8Array(W * H), q = []; for (const i of S.rimAt) if (f[i] >= low) { wet[i] = 1; q.push(i); } for (let k = 0; k < q.length; k++) { const p = q[k], x = p % W; for (const [o, ok] of [[p - 1, x > 0], [p + 1, x < W - 1], [p - W, p >= W], [p + W, p < W * (H - 1)]]) if (ok && !wet[o] && f[o] >= low) { wet[o] = 1; q.push(o); } } guess.push(wet.map(v => 1 - v)); }      // what a flood from the rim does not reach, so a dark line on a rug does not count as cloth
  { const g = new Uint8Array(W * H); for (let y = Math.round(H * .1); y < H * .9; y++) for (let x = Math.round(W * .14); x < W * .86; x++) g[y * W + x] = 1; guess.push(g); }
  let best = null; for (const g of guess) { const t = settle(S, g, 4); if (t && (!best || t.score > best.score + .01)) best = t; } if (!best) return null;
  const big = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) big[y * w + x] = best.M[Math.min(H - 1, y >> 1) * W + Math.min(W - 1, x >> 1)]; const fine = settle(R, big, 2, best.known); if (!fine) return null;
  const again = by => { const to = new Float32Array(w * h); for (let i = 0; i < w * h; i++) to[i] = fine.looks[i] + R.pull[i] - by; const M = piece(minCut(w, h, to, R.side), F, w, h, R.rim, pair); let n = 0; for (const v of M) n += v; return { M, frac: n / (w * h) }; };
  return { ...(bias ? again(bias) : { M: fine.M, frac: fine.frac }), score: fine.score, sure: fine.sure, again };
}
