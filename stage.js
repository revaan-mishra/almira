/* The outfit on screen: what hangs where, how it is drawn, and how it moves from one outfit to the next. */
import { beside, draw, extent, piece, room, stand } from "./figure.js?v=9";
export const ORDER = ["lay", "top", "bot", "sho"];
const mod = (a, n) => ((a % n) + n) % n;
const peg = () => ({ items: [], i: 0, hold: false });
/* One peg for each kind of piece: what could hang there, which one does, and whether it is locked. The first place on the layer peg is null, for no layer. open: the layer is worn open. */
export const W = { lay: { ...peg(), items: [null] }, top: peg(), bot: peg(), sho: peg(), open: false, front: false };
/* A pair of shoes the way it is to be seen: from the front when that is asked for and there is a picture of it. */
export const look = s => W.front && s && s.front && s.front.src ? s.front : s;
export const cur = k => W[k].items[W[k].i] || null;

/* pics: piece id -> loaded photo. shape: gives a piece its neck and front line (see layer.js). wanted: loads photos, given ids. tick: a click as a piece passes. */
export function makeStage(cv, { pics, shape, wanted, tick, still }) {
  const g = cv.getContext("2d"), was = document.createElement("canvas"), fig = document.createElement("canvas"); let runs = [], live = false, memo = "", G = {}, busy = false, turnNo = 0, lifted = () => false;
  /* top, bot: where each wheel stands. nt, nb: how far its other pieces have come into view; they stay away until it turns. dress: the layer is on. open: how open it is. step: the shoes are in place. fade: what is left of the picture before. k, dx: how much smaller and how far aside the outfit is, so that all of it shows. */
  const M = { top: 0, bot: 0, nt: 0, nb: 0, dress: 1, open: 0, step: 1, fade: 0, k: 1, dx: 0 };
  const ease = { io: u => u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2, out: u => 1 - (1 - u) ** 4, lin: u => u };
  function go(k, to, ms, e = "io", wait = 0) {
    for (const r of runs) if (r.k === k) r.done(); runs = runs.filter(r => r.k !== k); if (still) { M[k] = to; paint(); return Promise.resolve(); }
    return new Promise(done => { runs.push({ k, from: null, to, ms, e: ease[e], at: performance.now(), wait, done }); if (!live) { live = true; requestAnimationFrame(frame); } });
  }
  function frame(ts) {
    const t = Math.round(M.top), b = Math.round(M.bot); for (const r of [...runs]) { const u = Math.min(1, (ts - r.at - r.wait) / r.ms); if (u < 0) continue; if (r.from === null) r.from = M[r.k]; M[r.k] = r.from + (r.to - r.from) * r.e(u); if (u >= 1) { M[r.k] = r.to; runs = runs.filter(x => x !== r); r.done(r.k === "top" || r.k === "bot" ? tick(r.k, true) : 0); } }
    if (Math.round(M.top) !== t) tick("top"); if (Math.round(M.bot) !== b) tick("bot"); paint(); if (runs.length) requestAnimationFrame(frame); else live = false;
  }
  const shade = a => { g.shadowColor = "rgba(28,34,37," + a + ")"; g.shadowBlur = .06 * G.U * G.d; g.shadowOffsetY = .045 * G.U * G.d; };
  function wheel(list, pos, up, skip, near) {
    const n = list.length, N = Math.max(n, 7), R = N * G.U * (G.wide ? .98 : .8) / (2 * Math.PI), at = []; for (let i = 0; i < n; i++) { let d = i - pos; d -= n * Math.round(d / n); if (Math.abs(d) < 1.9 && pics[list[i].id]) at.push([Math.abs(d), d, list[i]]); } at.sort((a, b) => b[0] - a[0]);
    for (const [ad, d, it] of at) {
      if (skip && ad < .001) continue; const th = d * 2 * Math.PI / N, s = 1 - .3 * Math.min(ad, 1); let o = (ad < 1 ? 1 - .7 * ad : Math.max(0, .3 * (1.75 - ad) / .75)) * (ad < .3 ? 1 : near); if (n < 5) o *= Math.max(0, Math.min(1, (n / 2 - ad) / .4)) || (n === 1 ? 1 : 0); if (o < .004) continue;
      g.save(); g.globalAlpha = o; g.translate(G.x + R * Math.sin(th), G.y + (up ? -1 : 1) * R * (1 - Math.cos(th))); g.rotate((up ? -.5 : .4) * th); g.scale(s, s); if (ad < .5) shade(.2); piece(g, it, pics[it.id], { U: G.U, up }); g.restore();
    }
  }
  const whole = v => Math.abs(v - Math.round(v)) < .001, at = (k, v) => W[k].items.length ? W[k].items[mod(Math.round(v), W[k].items.length)] : null, has = it => it && pics[it.id] ? it : null;
  const aim = (top, bot, lay, sho) => room(extent({ top: has(top), bot: has(bot), lay: has(top) && has(lay), sho: has(look(sho)) }, pics), { width: G.W, x: G.mid, U: G.full, edge: 20 });
  function paint() {
    if (!G.W) return; if (!busy) Object.assign(M, aim(...["top", "bot", "lay", "sho"].map(cur))); G.U = G.full * M.k; G.x = G.mid + M.dx; G.y = G.top + (G.high - G.tall * G.U) / 2 + .99 * G.U;
    const a = has(at("top", M.top)), b = has(at("bot", M.bot)), l = has(cur("lay")), s = has(look(cur("sho"))), rest = whole(M.top) && whole(M.bot), on = l && a && M.dress > .001 && rest;
    g.setTransform(G.d, 0, 0, G.d, 0, 0); g.clearRect(0, 0, G.W, G.H);
    if (s && M.step > .001 && whole(M.bot)) { g.save(); g.globalAlpha = M.step; shade(.16); stand(g, s, b, pics, { x: G.x, y: G.y, U: G.U, step: M.step }); g.restore(); }
    wheel(W.bot.items, M.bot, false, on, M.nb); if (on && b && M.dress < 1) { g.save(); shade(.2); piece(g, b, pics[b.id], { x: G.x, y: G.y, U: G.U }); g.restore(); }
    wheel(W.top.items, M.top, true, on, M.nt); if (on && M.dress < 1) { g.save(); g.globalAlpha = 1 - M.dress ** 2; piece(g, a, pics[a.id], { x: G.x, y: G.y, U: G.U, up: true }); g.restore(); }
    if (on) {
      const L = shape(l), A = shape(a), key = [a.id, b && b.id, L.src, JSON.stringify(L.neck.l) + !!L.seam, M.open.toFixed(4), cv.width, cv.height].join();
      if (key !== memo) { memo = key; fig.width = cv.width; fig.height = cv.height; draw(fig.getContext("2d"), { top: A, bot: b, lay: L }, pics, { x: G.x * G.d, y: G.y * G.d, U: G.U * G.d, open: M.open }); }
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = M.dress; g.drawImage(fig, 0, -(1 - M.dress) * .07 * G.U * G.d); g.globalAlpha = 1;
    }
    const turning = Math.max(M.nt, M.nb); if (turning > 0) {     // the pieces passing by melt away at the sides; an outfit at rest is whole
      const m = g.createLinearGradient(0, 0, G.W, 0); [[0, turning], [.12, 0], [.88, 0], [1, turning]].forEach(([at, o]) => m.addColorStop(at, "rgba(0,0,0," + o + ")")); g.save(); g.setTransform(G.d, 0, 0, G.d, 0, 0); g.globalCompositeOperation = "destination-out"; g.fillStyle = m; g.fillRect(0, 0, G.W, G.H); g.restore();
    }
    if (M.fade > 0 && was.width === cv.width) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = M.fade; g.drawImage(was, 0, 0); g.globalAlpha = 1; }
  }
  /* top, low: room to leave above and below, in pixels. */
  function size(top, low, wide) {
    const d = Math.min(2, devicePixelRatio || 1), W_ = cv.clientWidth, H = cv.clientHeight; if (!W_ || !H) return; const tall = W.sho.items.length ? 2.08 : 2.03, U = Math.max(40, Math.min((H - top - low) / tall, W_ * (wide ? .8 : .86)));
    if (cv.width !== Math.round(W_ * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W_ * d); cv.height = Math.round(H * d); } G = { d, W: W_, H, full: U, mid: W_ / 2 - (W.sho.items.length ? .15 * U : 0), top, high: H - top - low, wide, tall }; memo = ""; paint();
  }
  /* Straight to what the pegs say, leaving any move half done behind. */
  function settle() { turnNo++; busy = false; const old = runs; runs = []; Object.assign(M, { top: W.top.i, bot: W.bot.i, nt: 0, nb: 0, dress: lifted() ? 0 : 1, open: W.open ? 1 : 0, step: 1, fade: 0 }); memo = ""; for (const r of old) r.done(); paint(); }
  /* The pieces come off, the wheels turn, then the layer goes on and opens and the shoes step in. o: { t, b, l, s, open }, places on the pegs. */
  async function land(o, spun, told) {
    if (busy) return false; busy = true; const me = ++turnNo, stay = o.t === W.top.i && o.b === W.bot.i, same = stay && o.l === W.lay.i, feet = o.b === W.bot.i && o.s === W.sho.i; await wanted([W.top.items[o.t], W.bot.items[o.b], W.lay.items[o.l], W.sho.items[o.s]]); if (me !== turnNo) return false;
    const off = []; if (cur("lay") && !same) off.push(go("open", 0, M.open ? 260 : 1), go("dress", 0, 280, "io", M.open ? 120 : 0)); if (cur("sho") && !feet) off.push(go("step", 0, 240)); await Promise.all(off); if (me !== turnNo) return false;
    const roll = (k, near, to, ms) => { const n = W[k].items.length; if (!n) return null; let d = mod(to - mod(Math.round(M[k]), n), n); if (!d) return null; go(near, 1, 200); if (spun) while (d < 6 || d < n) d += n; else if (d > n / 2) d -= n; return go(k, Math.round(M[k]) + d, spun ? ms : 620, spun ? "out" : "io"); };
    const view = aim(W.top.items[o.t], W.bot.items[o.b], W.lay.items[o.l], W.sho.items[o.s]), turning = [roll("top", "nt", o.t, 1300), roll("bot", "nb", o.b, 1700), ...["k", "dx"].map(k => Math.abs(M[k] - view[k]) > .001 && go(k, view[k], stay ? 320 : 620))]; W.top.i = o.t; W.bot.i = o.b; if (!same) W.lay.i = 0; await Promise.all(turning); if (me !== turnNo) return false;
    W.lay.i = o.l; W.sho.i = o.s; W.open = !!o.open; told(); go("nt", 0, 500); go("nb", 0, 500); if (!feet) { M.step = 0; go("step", 1, 420, "out"); }
    if (cur("lay") && !lifted()) { if (!same) M.dress = 0; await go("dress", 1, 420); if (me !== turnNo) return false; await go("open", W.open ? 1 : 0, W.open !== !!M.open ? 760 : 1, "lin"); if (me !== turnNo) return false; }
    busy = false; return true;
  }
  /* One piece swapped by hand: change() moves the pegs, and the new picture comes up through the old one. */
  function swap(change) { was.width = cv.width; was.height = cv.height; was.getContext("2d").drawImage(cv, 0, 0); change(); settle(); M.fade = still ? 0 : 1; paint(); if (!still) go("fade", 0, 260); }
  function flip() { const to = lifted() ? 0 : 1; if (M.dress !== to) go("dress", to, 300); go("open", W.open ? 1 : 0, W.open ? 760 : 620, "lin"); }
  /* Which piece a press on the picture means. */
  function under(x, y) { const s = has(look(cur("sho"))), p = s && beside(s, has(at("bot", M.bot)), pics), dx = Math.abs(x - G.x) / G.U, dy = (y - G.y) / G.U; if (p && Math.abs((x - G.x) / G.U - p.x) < p.w / 2 && Math.abs(dy - p.y) < p.h / 2) return "sho"; if (dy < -1.02 || dy > G.tall - .97 || dx > .4) return null; return dy > 0 ? "bot" : cur("lay") && !lifted() && !(W.open && dx < .09) ? "lay" : "top"; }
  return { size, paint, settle, land, swap, flip, under, dress: () => go("dress", lifted() ? 0 : 1, 300), lift: f => { lifted = f; }, busy: () => busy };
}
