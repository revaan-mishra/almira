/* The outfit on screen: what hangs where, how it is drawn, and how it moves from one outfit to the next. */
import { beside, draw, extent, piece, room, stand } from "./figure.js?v=11";
import { follow, give, landing, ring, row, spring } from "./drag.js?v=11";
export const ORDER = ["lay", "top", "bot", "sho"];
const mod = (a, n) => ((a % n) + n) % n;
const peg = () => ({ items: [], i: 0, hold: false });
/* One peg for each kind of piece: what could hang there, which one does, and whether it is locked. The first place on the layer peg is null, for no layer. open: the layer is worn open. */
export const W = { lay: { ...peg(), items: [null] }, top: peg(), bot: peg(), sho: peg(), open: false, front: false };
/* A pair of shoes the way it is to be seen: from the front when that is asked for and there is a picture of it. */
export const look = s => W.front && s && s.front && s.front.src ? s.front : s;
export const cur = k => W[k].items[W[k].i] || null;
/* One piece cannot be the top and the layer at once. */
export const clash = (k, x) => !!x && (k === "lay" && x === cur("top") || k === "top" && x === cur("lay"));

/* pics: piece id -> loaded photo. shape: gives a piece its neck and front line (see layer.js). wanted: loads photos, given ids. tick: a click as a piece passes. */
export function makeStage(cv, { pics, shape, wanted, tick, still }) {
  const g = cv.getContext("2d"), was = document.createElement("canvas"), fig = document.createElement("canvas"); let runs = [], live = false, memo = "", G = {}, busy = false, turnNo = 0, lifted = () => false, hand = null, held = null, left = null, after = null, soon = 0, put = () => { };
  /* The pegs in W say what is on; M says what the picture shows, which catches up. top, bot, lay, sho: where each one stands in its list in L. nt, nb: how far the other pieces of a wheel have come into view; they stay away until it turns. dress: the layer is on. open: how open it is. step: the shoes are in place. fade: what is left of the picture before. k, dx, dy: how much smaller and how far aside, up or down the outfit is, so that all of it shows. */
  const M = { top: 0, bot: 0, lay: 0, sho: 0, nt: 0, nb: 0, dress: 1, open: 0, step: 1, fade: 0, k: 1, dx: 0, dy: 0 }, L = Object.fromEntries(ORDER.map(k => [k, W[k].items])), NEAR = { top: "nt", bot: "nb" }, MOVES = ["k", "dx", "dy"];
  const ease = { io: u => u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2, out: u => 1 - (1 - u) ** 4, lin: u => u }, smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const wake = () => { if (!live) { live = true; requestAnimationFrame(frame); } }, stop = k => { const old = runs.filter(r => r.k === k); runs = runs.filter(r => r.k !== k); for (const r of old) r.done(); };
  function go(k, to, ms, e = "io", wait = 0) {
    stop(k); if (still) { M[k] = to; paint(); return Promise.resolve(); }
    return new Promise(done => { runs.push({ k, from: null, to, ms, e: ease[e], at: performance.now(), wait, done }); wake(); });
  }
  function frame(ts) {
    if (G.d > 2) res(2); const old = ORDER.map(k => Math.round(M[k])), ended = []; if (hand) M[hand.k] = hand.at();
    for (const r of [...runs]) { const t = ts - r.at - r.wait, u = Math.min(1, t / r.ms); if (u < 0) continue; if (r.from === null) r.from = M[r.k]; M[r.k] = u >= 1 ? r.to : r.path ? r.path(t) : r.from + (r.to - r.from) * r.e(u); if (r.thud && Math.abs(M[r.k] - r.to) < .04) { r.thud = false; tick(r.k, true); } if (u >= 1) { runs = runs.filter(x => x !== r); ended.push(r); } }
    ORDER.forEach((k, i) => { if (Math.round(M[k]) !== old[i]) tick(k); }); for (const r of ended) { if (r.path) rest(r.k); r.done(!r.path && (r.k === "top" || r.k === "bot") ? tick(r.k, true) : 0); }
    paint(); if (runs.length) requestAnimationFrame(frame); else { live = false; sharpen(); }
  }
  /* Three dots to a pixel is only worth it, and only quick enough, for an outfit that hangs still. */
  function res(d) { const w = Math.round(G.W * d), h = Math.round(G.H * d); G.d = d; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
  function sharpen() { clearTimeout(soon); if (G.d < G.best) soon = setTimeout(() => { if (!live && !busy && !hand && G.d < G.best) { res(G.best); paint(); } }, 120); }
  const shade = a => { g.shadowColor = "rgba(28,34,37," + a + ")"; g.shadowBlur = .06 * G.U * G.d; g.shadowOffsetY = .045 * G.U * G.d; };
  const slot = k => G.U * (k === "sho" ? .6 : G.wide ? .98 : .8);
  function wheel(g, k, skip, flat) {
    const list = L[k], pos = M[k], up = k === "top", near = M[NEAR[k]], n = list.length, N = Math.max(n, 7), R = N * slot(k) / (2 * Math.PI), all = g.globalAlpha, at = []; for (let i = 0; i < n; i++) { let d = i - pos; d -= n * Math.round(d / n); if (Math.abs(d) < 1.9 && pics[list[i].id]) at.push([Math.abs(d), d, list[i]]); } at.sort((a, b) => b[0] - a[0]);
    for (const [ad, d, it] of at) {
      if (skip && ad < .001) continue; const th = d * 2 * Math.PI / N, s = 1 - .3 * Math.min(ad, 1); let o = (ad < 1 ? 1 - .7 * ad : Math.max(0, .3 * (1.75 - ad) / .75)) * (1 - (1 - near) * Math.max(0, Math.min(1, (ad - .3) / .3))); if (n < 5) o *= Math.max(0, Math.min(1, (n / 2 - ad) / .4)) || (n === 1 ? 1 : 0); if (o < .004) continue;
      g.save(); g.globalAlpha = all * o; g.translate(G.x + R * Math.sin(th), G.y + (up ? -1 : 1) * R * (1 - Math.cos(th))); g.rotate((up ? -.5 : .4) * th); g.scale(s, s); if (ad < .5 && !flat) shade(.2); piece(g, it, pics[it.id], { U: G.U, up }); g.restore();
    }
  }
  /* The layers or shoes in sight, the nearest first: d places aside, a: how much of it shows. */
  function strip(k) { const l = L[k], n = l.length, out = []; l.forEach((it, i) => { let d = i - M[k]; d -= n * Math.round(d / n); const a = n < 2 ? 1 : 1 - smooth((Math.abs(d) - .15) / .6); if (a > .004 && has(k === "sho" ? look(it) : it)) out.push({ it, d, a }); }); return out.sort((p, q) => Math.abs(p.d) - Math.abs(q.d)); }
  /* Where a pair stands. While the bottoms move it goes from one hem to the next. */
  function stands(s) { const i = Math.floor(M.bot), f = M.bot - i, by = j => beside(s, has(at("bot", j)), pics), p = by(i); if (f < .001) return p; const q = by(i + 1), t = smooth(f); return { ...p, x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t }; }
  /* How open a layer is: the one that is on, the one just taken off, or one still to come, which goes on open if it can. */
  const openOf = it => it === cur("lay") ? M.open : left && left.it === it ? left.open : shape(it).seam ? 1 : 0;
  const whole = v => Math.abs(v - Math.round(v)) < .001, at = (k, v = M[k]) => L[k].length ? L[k][mod(Math.round(v), L[k].length)] : null, has = it => it && pics[it.id] ? it : null;
  const aim = (top, bot, lay, sho) => room(extent({ top: has(top) && shape(top), bot: has(bot), lay: has(top) && has(lay) && shape(lay), sho: has(look(sho)) }, pics), { width: G.W, x: G.mid, U: G.full, edge: G.wide ? 20 : 10, high: G.high, waist });
  const waist = U => (G.high - G.tall * U) / 2 + .99 * U;
  const calm = () => !busy && !hand && !runs.some(r => MOVES.includes(r.k)), worn = () => aim(...["top", "bot", "lay", "sho"].map(cur));
  /* The outfit with its layer. While the outfit changes size the layer is only scaled, not worked out again for every frame. */
  function dressed(c, o) { const z = runs.some(r => r.k === "k") ? M.k : 1, q = G.d / z; c.setTransform(z, 0, 0, z, 0, 0); draw(c, o, pics, { x: G.x * q, y: G.y * q, U: G.U * q, open: M.open, ...o, ...(o.lays && { lays: o.lays.map(l => ({ ...l, at: l.at * q })) }) }); }
  function paint() {
    if (!G.W) return; if (calm()) Object.assign(M, worn()); G.U = G.full * M.k; G.x = G.mid + M.dx; G.y = G.top + waist(G.U) + M.dy; g.imageSmoothingQuality = "high";
    const a = has(at("top")), b = has(at("bot")), lays = a && M.dress > .001 ? strip("lay") : [], slides = lays.length > 0 && !(whole(M.lay) && whole(M.bot)), on = lays.length > 0 && !slides;
    g.setTransform(G.d, 0, 0, G.d, 0, 0); g.clearRect(0, 0, G.W, G.H);
    if (M.step > .001) for (const { it, d, a } of strip("sho")) { const s = look(it); g.save(); g.globalAlpha = M.step * a; shade(.16); stand(g, s, null, pics, { x: G.x + d * slot("sho"), y: G.y, U: G.U, step: M.step, p: stands(s) }); g.restore(); }
    if (slides) {                                          // the top comes out from under a layer that slides away; the bottoms may turn below one that stays
      const f = Math.abs(M.lay - Math.round(M.lay)), loose = at("lay") ? Math.max(smooth(f / .22), 1 - M.dress) : 1; g.save();
      dressed(g, { top: shape(a), loose, lays: lays.map(({ it, d, a }) => ({ lay: shape(it), open: openOf(it), at: d * slot("lay"), a: a * M.dress })), bots: (g, flat) => { g.save(); g.setTransform(G.d, 0, 0, G.d, 0, 0); wheel(g, "bot", false, flat); g.restore(); } }); g.restore(); g.setTransform(G.d, 0, 0, G.d, 0, 0);
    } else {
      wheel(g, "bot", on); if (on && b && M.dress < 1) { g.save(); shade(.2); piece(g, b, pics[b.id], { x: G.x, y: G.y, U: G.U }); g.restore(); }
      wheel(g, "top", on); if (on && M.dress < 1) { g.save(); g.globalAlpha = 1 - M.dress ** 2; piece(g, a, pics[a.id], { x: G.x, y: G.y, U: G.U, up: true }); g.restore(); }
    }
    if (on) {
      const l = shape(lays[0].it), A = shape(a), key = [a.id, b && b.id, l.src, JSON.stringify(l.neck.l) + !!l.seam, M.open.toFixed(4), cv.width, cv.height, G.x.toFixed(2), G.U.toFixed(2)].join();
      if (key !== memo) { memo = key; fig.width = cv.width; fig.height = cv.height; dressed(fig.getContext("2d"), { top: A, bot: b, lay: l }); }
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = M.dress; g.drawImage(fig, 0, -(1 - M.dress) * .07 * G.U * G.d); g.globalAlpha = 1;
    }
    const turning = Math.max(M.nt, M.nb); if (turning > 0) {     // the pieces passing by melt away at the sides; an outfit at rest is whole
      const m = g.createLinearGradient(0, 0, G.W, 0); [[0, turning], [.12, 0], [.88, 0], [1, turning]].forEach(([at, o]) => m.addColorStop(at, "rgba(0,0,0," + o + ")")); g.save(); g.setTransform(G.d, 0, 0, G.d, 0, 0); g.globalCompositeOperation = "destination-out"; g.fillStyle = m; g.fillRect(0, 0, G.W, G.H); g.restore();
    }
    if (M.fade > 0) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = M.fade; g.drawImage(was, 0, 0, cv.width, cv.height); g.globalAlpha = 1; }
  }
  /* top, low: room to leave above and below, in pixels. */
  function size(top, low, wide) {
    const d = Math.min(3, devicePixelRatio || 1), W_ = cv.clientWidth, H = cv.clientHeight; if (!W_ || !H) return; const tall = W.sho.items.length ? 2.045 : 1.995, U = Math.max(40, Math.min((H - top - low) / tall, W_ * (wide ? .8 : .92)));
    if (G.W !== W_ || G.H !== H) M.fade = 0; G = { best: d, W: W_, H, full: U, mid: W_ / 2 - (W.sho.items.length ? .15 * U : 0), top, high: H - top - low, wide, tall }; res(live ? Math.min(2, d) : d); memo = ""; paint();
  }
  /* A piece that has arrived: its list is whole again, and it stands where its peg says. */
  function rest(k) { L[k] = W[k].items; M[k] = W[k].i; if (k === "lay") left = null; }
  /* Straight to what the pegs say, leaving any move half done behind. A move that still had something to tell tells it now. */
  function settle() { turnNo++; busy = false; hand = held = null; const old = runs, told = after; runs = []; after = null; ORDER.forEach(rest); Object.assign(M, { nt: 0, nb: 0, dress: lifted() ? 0 : 1, open: W.open ? 1 : 0, step: 1, fade: 0 }); memo = ""; for (const r of old) r.done(); paint(); sharpen(); if (told) told(); }
  /* For a press that cannot wait: whatever is under way ends now, exactly where it was going. */
  function finish() { if (busy || hand || held || runs.some(r => r.path)) settle(); }
  /* The pieces come off, the wheels turn, then the layer goes on and opens and the shoes step in. o: { t, b, l, s, open }, places on the pegs. The pegs say so from the start, so an early finish ends in the same outfit. told: called once, when the new outfit is there. */
  async function land(o, spun, told) {
    finish(); const stay = o.t === W.top.i && o.b === W.bot.i, same = stay && o.l === W.lay.i, feet = o.b === W.bot.i && o.s === W.sho.i, wore = cur("lay"), shod = cur("sho"), me = ++turnNo; busy = true; after = told;
    W.top.i = o.t; W.bot.i = o.b; W.lay.i = o.l; W.sho.i = o.s; W.open = !!o.open; await wanted(ORDER.map(cur)); if (me !== turnNo) return false;
    const off = []; if (wore && !same) off.push(go("open", 0, M.open ? 260 : 1), go("dress", 0, 280, "io", M.open ? 120 : 0)); if (shod && !feet) off.push(go("step", 0, 240)); await Promise.all(off); if (me !== turnNo) return false;
    const roll = (k, near, to, ms) => { const n = W[k].items.length; if (!n) return null; let d = mod(to - mod(Math.round(M[k]), n), n); if (!d) return null; go(near, 1, 200); if (spun) while (d < 6 || d < n) d += n; else if (d > n / 2) d -= n; return go(k, Math.round(M[k]) + d, spun ? ms : 620, spun ? "out" : "io"); };
    const view = worn(); await Promise.all([roll("top", "nt", o.t, 1300), roll("bot", "nb", o.b, 1700), ...MOVES.map(k => Math.abs(M[k] - view[k]) > .001 && go(k, view[k], stay ? 320 : 620))]); if (me !== turnNo) return false;
    ORDER.forEach(rest); if (!feet) M.step = 0; if (!same && cur("lay") && !lifted()) M.dress = 0; after = null; told(); go("nt", 0, 500); go("nb", 0, 500); if (!feet) go("step", 1, 420, "out");
    if (cur("lay") && !lifted()) { await go("dress", 1, 420); if (me !== turnNo) return false; await go("open", W.open ? 1 : 0, W.open !== !!M.open ? 760 : 1, "lin"); if (me !== turnNo) return false; }
    busy = false; sharpen(); return true;
  }

  /* ── following a finger ──
     With a layer on, the upper half is the layer: that is what you see. hold: a piece still landing stops under the finger. */
  const kindOf = k => k === "top" && cur("lay") && !lifted() ? "lay" : k, sliding = k => runs.some(r => r.k === k && r.path);
  function hold(k) { k = kindOf(k); if (k && sliding(k)) { stop(k); held = k; } }
  function grab(k) {
    if (busy) finish(); k = kindOf(k); MOVES.forEach(stop); const other = { top: "lay", lay: "top" }[k]; if (other && sliding(other)) { stop(other); rest(other); }
    if (held !== k) { L[k] = W[k].items.filter(x => !clash(k, x)); M[k] = L[k].indexOf(W[k].items[W[k].i]); } const caught = held === k, was = M[k]; held = null;
    const n = L[k].length, r = NEAR[k] ? ring(n, slot(k)) : row(slot(k)), from = r.px(M[k]), most = .25 * G.U; hand = { k, r, dx: 0, was, caught, at: () => r.at(from - (n < 2 ? give(hand.dx, most) : hand.dx)) };
    if (NEAR[k]) go(NEAR[k], 1, 160); wanted([-1, 1].map(d => at(k, M[k] + d)));
  }
  function pull(dx) { if (hand) { hand.dx = dx; wake(); } }
  /* Let go at this speed, in pixels a second. A new piece is chosen here, once, by put; the rest is only the picture catching up. back: to the piece that was on. */
  function drop(v, back) {
    const h = hand, k = h ? h.k : held; if (!k) return; if (h) M[k] = h.at(); hand = held = null; const n = L[k].length, i = L[k].indexOf(W[k].items[W[k].i]), s = h ? -v / h.r.S : 0;
    const near = at => Math.round((at - i) / n) * n + i, to = back || n < 2 ? near(M[k]) : landing(M[k], s, h.caught ? near(h.was) : undefined, M[k] - h.was), x = L[k][mod(to, n)], j = W[k].items.indexOf(x), now = j !== W[k].i;
    if (now) put(k, j, change => { if (k !== "lay") { change(); return; } const o = x ? openOf(x) : 0; left = { it: cur("lay"), open: M.open }; stop("open"); change(); M.open = o; });
    if (still) rest(k); else { const p = spring(M[k], to, s); stop(k); runs.push({ k, to, path: p.at, ms: p.ms, at: performance.now(), wait: 0, from: 0, thud: now, done() { } }); wake(); }
    if (NEAR[k]) go(NEAR[k], 0, 300, "io", 140); const view = worn(); for (const q of MOVES) if (Math.abs(M[q] - view[q]) > .001) go(q, view[q], 320); if (k === "lay" && x && M.open !== +W.open) go("open", +W.open, 760, "lin"); if (still) { paint(); sharpen(); }
  }
  /* One piece swapped by hand: change() moves the pegs, and the new picture comes up through the old one. */
  function swap(change) { was.width = cv.width; was.height = cv.height; was.getContext("2d").drawImage(cv, 0, 0); change(); settle(); M.fade = still ? 0 : 1; paint(); if (!still) go("fade", 0, 260); }
  function flip() { const to = lifted() ? 0 : 1; if (M.dress !== to) go("dress", to, 300); go("open", W.open ? 1 : 0, W.open ? 760 : 620, "lin"); }
  /* Which piece a press on the picture means. */
  function under(x, y, reach = .4) { const s = has(look(cur("sho"))), p = s && beside(s, has(cur("bot")), pics), dx = Math.abs(x - G.x) / G.U, dy = (y - G.y) / G.U; if (p && Math.abs((x - G.x) / G.U - p.x) < p.w / 2 && Math.abs(dy - p.y) < p.h / 2) return "sho"; if (dy < -1.02 || dy > G.tall - .97 || dx > reach) return null; return dy > 0 ? "bot" : cur("lay") && !lifted() && !(W.open && dx < .09) ? "lay" : "top"; }
  /* put(k, i, wrap): puts place i on peg k by hand, making its change through wrap. tap(k): a press that did not move. */
  function drag(o) { put = o.put; follow(cv, { kind: (x, y) => under(x, y, .62), hold, grab, pull, drop, tap: (x, y) => { const k = under(x, y); if (k) o.tap(k); } }); }
  return { spot: () => ({ x: G.x, y: G.y, U: G.U }), size, paint, settle, finish, land, swap, flip, under, drag, dress: () => go("dress", lifted() ? 0 : 1, 300), lift: f => { lifted = f; }, busy: () => busy };
}
