/* The outfit on screen: what hangs where, how it is drawn, and how it moves from one outfit to the next. */
import { BROW, draw, feet, hanger as hook, hangsIn, isOne, legsIn, NECK, pair, piece, shoesOn, standing } from "./figure.js?v=53";
import { crown, extrasAt, layDown } from "./extras.js?v=53";
import { frontLine, ringOf } from "./rail.js?v=53";
import { follow, give, landing, row, spring } from "./drag.js?v=53";
export const ORDER = ["lay", "top", "bot", "sho"];
const mod = (a, n) => ((a % n) + n) % n;
const peg = () => ({ items: [], i: 0, hold: false });
/* One peg for each kind of piece: what could hang there, which one does, and whether it is locked. The first place on the layer peg is null, for no layer. open: the layer is worn open. */
export const W = { lay: { ...peg(), items: [null] }, top: peg(), bot: peg(), sho: peg(), open: false };
/* Shoes face you, whenever there is a picture of them from the front. */
export const look = s => s && s.front && s.front.src ? s.front : s;
/* While a dress is on there is no bottom; the peg remembers which one was there. */
export const onlyOne = () => isOne(W.top.items[W.top.i]);
export const cur = k => k === "bot" && onlyOne() ? null : W[k].items[W[k].i] || null;
/* One piece cannot be the top and the layer at once, and without a single bottom only dresses can go on. */
export const clash = (k, x) => !!x && (k === "lay" && x === cur("top") || k === "top" && (x === cur("lay") || !W.bot.items.length && !isOne(x) && W.top.items.some(isOne)));

/* pics: piece id -> loaded photo. shape: gives a piece its neck and front line (see layer.js). wanted: loads photos, given ids. tick: a click as a piece passes. */
export function makeStage(cv, { pics, shape, wanted, tick, still, extras = () => [] }) {

  const g = cv.getContext("2d"), was = document.createElement("canvas"), fig = document.createElement("canvas"); let runs = [], live = false, memo = "", G = {}, lifted = () => false, hand = null, held = null, left = null, soon = 0, put = () => { };
  /* The pegs in W say what is on; M says what the picture shows, which catches up. top, bot, lay, sho: where each one stands in its list in L. nt, nb: how far the other pieces of a wheel have come into view; they stay away until it turns. dress: the layer is on. open: how open it is. fade: what is left of the picture before. k, dx, dy: how much smaller and how far aside, up or down the outfit is, so that all of it shows. */
  const M = { top: 0, bot: 0, lay: 0, sho: 0, nt: 0, nb: 0, dress: 1, open: 0, ext: 1, fade: 0, k: 1, dx: 0, dy: 0 }, L = Object.fromEntries(ORDER.map(k => [k, W[k].items])), NEAR = { top: "nt", bot: "nb" }, MOVES = ["k", "dx", "dy"];
  const ease = { io: u => u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2, out: u => 1 - (1 - u) ** 4, lin: u => u }, smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const wake = () => { if (!live) { live = true; requestAnimationFrame(frame); } }, stop = k => { const old = runs.filter(r => r.k === k); runs = runs.filter(r => r.k !== k); for (const r of old) r.done(); };
  function go(k, to, ms, e = "io", wait = 0) {
    stop(k); if (still) { M[k] = to; paint(); return Promise.resolve(); }
    return new Promise(done => { runs.push({ k, from: null, to, ms, e: ease[e], at: performance.now(), wait, done }); wake(); });
  }
  function frame(ts) {
    if (G.d > 1.75) res(1.75); const old = ORDER.map(k => Math.round(M[k])), ended = []; if (hand) M[hand.k] = hand.at();
    for (const r of [...runs]) { const t = ts - r.at - r.wait, u = Math.min(1, t / r.ms); if (u < 0) continue; if (r.from === null) r.from = M[r.k]; M[r.k] = u >= 1 ? r.to : r.path ? r.path(t) : r.from + (r.to - r.from) * r.e(u); if (r.thud && Math.abs(M[r.k] - r.to) < .04) { r.thud = false; tick(r.k, true); } if (u >= 1) { runs = runs.filter(x => x !== r); ended.push(r); } }
    ORDER.forEach((k, i) => { if (Math.round(M[k]) !== old[i]) tick(k); }); for (const r of ended) { if (r.path) rest(r.k); r.done(); }
    paint(); if (runs.length) requestAnimationFrame(frame); else { live = false; sharpen(); }
  }
  /* Three dots to a pixel is only worth it, and only quick enough, for an outfit that hangs still; not while the rail runs over it either. */
  function res(d) { const w = Math.round(G.W * d), h = Math.round(G.H * d); G.d = d; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
  function sharpen() { clearTimeout(soon); if (G.d < G.best) soon = setTimeout(() => { if (!live && !hand && G.d < G.best && cv.style.opacity !== "0") { res(G.best); paint(); } }, 120); }
  const shade = a => { g.shadowColor = "rgba(28,34,37," + a + ")"; g.shadowBlur = .06 * G.U * G.d; g.shadowOffsetY = .045 * G.U * G.d; };

  const slot = k => k==='sho' ? .7*G.U : Math.min(G.W*.88,1.16*G.U);
  function hanger(x,y,size,opacity=1){g.save();g.globalAlpha*=opacity;hook(g,x,G.rail,y,size);g.restore();}
  function rail(g,k,skip,flat) {
    const list=L[k], up=k==='top', n=list.length, pos=M[k];
    if(!n)return;
    const near=M[NEAR[k]];
    for(let i=Math.floor(pos)-1;i<=Math.ceil(pos)+1;i++){
      const d=i-pos,ad=Math.abs(d);
      if((skip&&ad<.001)||ad>1.1||(n===1&&ad>.5))continue;
      const it=list[mod(i,n)],im=pics[it.id];if(!im)continue;
      const x=G.x+slot(k)*d, u=G.U;
      const alpha=(1-smooth((ad-.18)/.9))*(1-(1-near)*smooth((ad-.35)/.56));
      if(alpha<.003)continue;
      g.save();g.globalAlpha*=alpha;
      if(up){
        const neck=G.y+NECK(shape(it))*u;
        hanger(x,neck,u);
      }
      g.translate(x,G.y);
      if(up&&near&&!still){
        const pivot=G.rail-G.y;
        g.translate(0,pivot);g.rotate(-Math.sin(d*Math.PI)*.11*near);g.translate(0,-pivot);
      }
      if(!flat)shade(.23);piece(g,it,im,{U:u,up});g.restore();
    }
  }
  /* The layers or shoes in sight, the nearest first: d places aside, a: how much of it shows. */
  function strip(k) { const l = L[k], n = l.length, out = []; l.forEach((it, i) => { let d = i - M[k]; d -= n * Math.round(d / n); const a = n < 2 ? 1 : 1 - smooth((Math.abs(d) - .15) / .6); if (a > .004 && has(k === "sho" ? look(it) : it)) out.push({ it, d, a }); }); return out.sort((p, q) => Math.abs(p.d) - Math.abs(q.d)); }

  /* The room the shoes take: their middle, how wide the pair stands and how high it is, in units from the waist. */
  const stands = s => { const f = feet(s, legsIn({ top: cur("top"), bot: cur("bot") }), pics), h = f[0].h, x0 = Math.min(...f.map(q => q.x - q.w / 2)), x1 = Math.max(...f.map(q => q.x + q.w / 2)); return { x: (x0 + x1) / 2, w: x1 - x0, h, y: (G.floor - G.y) / G.U - h / 2 }; };
  /* The extras that are on. Working out where they lie takes a moment, so it is only done again when something moved. */
  const own_ = () => { const t = has(cur("top")), l = has(cur("lay")), s = has(look(cur("sho"))); return { top: t && shape(t), bot: has(cur("bot")), lay: t && l && shape(l), sho: s }; }; let laid = { key: "", all: [] };
  const extrasNow = () => { const list = extras().filter(has); if (!list.length || !has(cur("top"))) return []; const how = { floor: Math.round((G.floor - G.y) / G.U * 1e4) / 1e4, side: Math.round(Math.min(G.line.far, G.mid - (G.inset || 0) - 4) / G.U * 1e3) / 1e3 }, o = own_(), key = JSON.stringify([list.map(x => [x.id, x.kind]), Object.values(o).map(x => x && x.src), how]); if (laid.key !== key) laid = { key, all: extrasAt(list, o, pics, { ...how, rise: m => G.line.rise(m * G.U) / G.U }) }; return laid.all; };
  /* How open a layer is: the one that is on, the one just taken off, or one still to come, which goes on open if it can. */
  const openOf = it => it === cur("lay") ? M.open : left && left.it === it ? left.open : shape(it).seam ? 1 : 0;
  const whole = v => Math.abs(v - Math.round(v)) < .001, at = (k, v = M[k]) => L[k].length ? L[k][mod(Math.round(v), L[k].length)] : null, has = it => it && pics[it.id] ? it : null;
  /* How much of the bottom shows: it goes as a dress comes to the front, and comes back as the dress leaves. */
  const lower = () => { const l = L.top, n = l.length; if (!n) return 1; const i = Math.floor(M.top), f = M.top - i, a = isOne(l[mod(i, n)]), b = isOne(l[mod(i + 1, n)]); return a && (b || f < .001) ? 0 : !a && !b || !a && f < .001 ? 1 : smooth(((a ? f : 1 - f) - .3) / .5); };
  /* Where an outfit hangs, told as moves away from the plain place (G.mid, G.floor). */
  const aim = (top, bot, lay, sho) => { const p = standing({ top: has(top) && shape(top), bot: has(bot), lay: has(top) && has(lay) && shape(lay), sho: has(look(sho)) }, pics, { W: G.W, H: G.H, rail: G.rail, floor: G.floor, most: G.full, over: crown(extras().filter(has)) }); return { k: p.U / G.full, dx: 0, dy: p.y - G.floor }; };
  const calm = () => !hand && !runs.some(r => MOVES.includes(r.k)), worn = () => aim(...["top", "bot", "lay", "sho"].map(cur));
  /* The outfit with its layer. While the outfit changes size the layer is only scaled, not worked out again for every frame. */
  function dressed(c, o) { const z = runs.some(r => r.k === "k") ? M.k : 1, q = G.d / z; c.setTransform(z, 0, 0, z, 0, 0); draw(c, o, pics, { x: G.x * q, y: G.y * q, U: G.U * q, open: M.open, ...o, ...(o.lays && { lays: o.lays.map(l => ({ ...l, at: l.at * q })) }) }); }
  function paint() {
    if (!G.W) return; if (calm()) Object.assign(M, worn()); G.U = G.full * M.k; G.x = G.mid + M.dx; G.y = G.floor + M.dy; g.imageSmoothingQuality = "high";
    const low = lower(), a = has(at("top")), b = low > .001 ? has(at("bot")) : null, legs = legsIn({ top: a, bot: low > .5 ? b : null }), bottoms = (g, skip, flat) => { if (low < .002) return; g.save(); g.globalAlpha *= low; rail(g, "bot", skip, flat); g.restore(); }, lays = a && M.dress > .001 ? strip("lay") : [], slides = lays.length > 0 && !(whole(M.lay) && whole(M.bot)), on = lays.length > 0 && !slides;
    g.setTransform(G.d, 0, 0, G.d, 0, 0); g.clearRect(0, 0, G.W, G.H);
    for (const { it, d, a } of strip("sho")) { g.save(); g.globalAlpha = a; shoesOn(g, look(it), legs, pics, { x: G.x + d * slot("sho"), floor: G.floor, U: G.U }); g.restore(); }
    if(on && a) hanger(G.x,G.y+NECK(shape(lays[0].it),true)*G.U,G.U,M.dress);
    if (slides) {                                          // the top comes out from under a layer that slides away; the bottoms may turn below one that stays
      const f = Math.abs(M.lay - Math.round(M.lay)), loose = at("lay") ? Math.max(smooth(f / .22), 1 - M.dress) : 1; g.save();
      dressed(g, { top: shape(a), loose, lays: lays.map(({ it, d, a }) => ({ lay: shape(it), open: openOf(it), at: d * slot("lay"), a: a * M.dress })), bots: (g, flat) => { g.save(); g.setTransform(G.d, 0, 0, G.d, 0, 0); bottoms(g, false, flat); g.restore(); } }); g.restore(); g.setTransform(G.d, 0, 0, G.d, 0, 0);
    } else {
      bottoms(g, on); if (on && b && M.dress < 1) { g.save(); shade(.2); piece(g, b, pics[b.id], { x: G.x, y: G.y, U: G.U }); g.restore(); }
      rail(g, "top", on); if (on && M.dress < 1) { g.save(); g.globalAlpha = 1 - M.dress ** (isOne(a) ? 8 : 2); piece(g, a, pics[a.id], { x: G.x, y: G.y, U: G.U, up: true }); g.restore(); }
    }
    if (on) {
      const l = shape(lays[0].it), A = shape(a), key = [a.id, b && b.id, l.src, JSON.stringify(l.neck.l) + !!l.seam, M.open.toFixed(4), cv.width, cv.height, G.x.toFixed(2), G.U.toFixed(2)].join();
      if (key !== memo) { memo = key; fig.width = cv.width; fig.height = cv.height; dressed(fig.getContext("2d"), { top: A, bot: b, lay: l }); }
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = M.dress; g.drawImage(fig, 0, -(1 - M.dress) * .07 * G.U * G.d); g.globalAlpha = 1;
    }
    if (a) { const l = extrasNow(); if (l.length) { g.setTransform(G.d, 0, 0, G.d, 0, 0); g.save(); shade(.24); const as = { x: G.x, y: G.y, U: G.U }; layDown(g, l.filter(q => !q.x), pics, as); g.globalAlpha = M.ext; layDown(g, l.filter(q => q.x), pics, { ...as, drop: (1 - M.ext) * .08 }); g.restore(); } }
    if (M.fade > 0) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = M.fade; g.drawImage(was, 0, 0, cv.width, cv.height); g.globalAlpha = 1; }
  }
  /* inset: how much of each side the open doors take, in pixels. */
  function size(inset) {
    const d = Math.min(3, (devicePixelRatio || 1) * 1.25), W_ = cv.clientWidth, H = cv.clientHeight; if (!W_ || !H) return; const tall = 1.86, { rail, floor, full: U } = hangsIn(W_, H);
    if (G.W !== W_ || G.H !== H) M.fade = 0; G = { best: d, W: W_, H, full: U, mid: W_ / 2, rail, floor, line: frontLine(ringOf({ W: W_, H, full: U, rail, floor })), inset, tall }; res(live ? Math.min(2, d) : d); memo = ""; paint();
  }
  /* A piece that has arrived: its list is whole again, and it stands where its peg says. */
  function rest(k) { L[k] = W[k].items; M[k] = W[k].i; if (k === "lay") left = null; }
  /* Straight to what the pegs say, leaving any move half done behind. */
  function settle() { hand = held = null; const old = runs; runs = []; ORDER.forEach(rest); Object.assign(M, { nt: 0, nb: 0, dress: lifted() ? 0 : 1, open: W.open ? 1 : 0, ext: 1, fade: 0 }); memo = ""; for (const r of old) r.done(); paint(); sharpen(); }
  /* For a press that cannot wait: whatever is under way ends now, exactly where it was going. */
  function finish() { if (hand || held || runs.some(r => r.path)) settle(); }
  /* ── following a finger ──
     With a layer on, the upper half is the layer: that is what you see. hold: a piece still landing stops under the finger. */
  const kindOf = k => k === "top" && cur("lay") && !lifted() ? "lay" : k, sliding = k => runs.some(r => r.k === k && r.path);
  function hold(k) { k = kindOf(k); if (k && sliding(k)) { stop(k); held = k; } }
  function grab(k) {
    k = kindOf(k); MOVES.forEach(stop); const other = { top: "lay", lay: "top" }[k]; if (other && sliding(other)) { stop(other); rest(other); }
    if (held !== k) { L[k] = W[k].items.filter(x => !clash(k, x)); M[k] = L[k].indexOf(W[k].items[W[k].i]); } const caught = held === k, was = M[k]; held = null;
    const n = L[k].length, r = row(slot(k)), from = r.px(M[k]), most = .25 * G.U; hand = { k, r, dx: 0, was, caught, at: () => r.at(from - (n < 2 ? give(hand.dx, most) : hand.dx)) };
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
  function under(x, y, reach = .4) { const s = has(look(cur("sho"))), p = s && stands(s), dx = Math.abs(x - G.x) / G.U, dy = (y - G.y) / G.U; if (p && Math.abs((x - G.x) / G.U - p.x) < p.w / 2 && Math.abs(dy - p.y) < p.h / 2) return "sho"; if (s && dx < .3 && y > G.floor - pair(s).h * .7 * G.U && y < G.floor + 14) return "sho"; const up = [has(cur("top")) && BROW(shape(cur("top"))), !lifted() && has(cur("lay")) && BROW(shape(cur("lay")), true, has(cur("top")) && shape(cur("top")))].filter(v => typeof v === "number"); if (dy < Math.min(0, ...up) - .02 || dy > G.tall - .97 || dx > reach) return null; return dy > 0 ? onlyOne() ? "top" : "bot" : cur("lay") && !lifted() && !(W.open && dx < .09) ? "lay" : "top"; }
  /* put(k, i, wrap): puts place i on peg k by hand, making its change through wrap. tap(k): a press that did not move. */
  /* A finger on a piece moves that piece; anywhere else it moves the rail. */
  function drag(o) {
    put = o.put; const R = o.rail; let on = null; follow(cv, { scale: o.scale, kind: (x, y) => { on = !(o.whole && o.whole()) && under(x, y, .36) || "rail"; if (on === "top" && onlyOne() && y > G.y && cur("lay") && !lifted()) on = "rail"; return on; }, hold: k => { if (k !== "rail") hold(k); }, grab: k => { if (k === "rail") R.grab(); else { o.sliding(true); grab(k); } }, pull: dx => on === "rail" ? R.pull(dx) : pull(dx),
      drop: (v, back) => { if (on === "rail") R.drop(back ? 0 : v); else { o.sliding(false); drop(v, back); } }, tap: (x, y) => { const e = M.ext > .5 && extrasNow().some(q => Math.abs(x - G.x - q.x * G.U) < q.w * G.U / 2 && Math.abs(y - G.y - q.y * G.U) < q.h * G.U / 2); const k = e ? "ext" : under(x, y); if (k) o.tap(k); else R.tap(x, y); } });
  }
  /* A hat comes round with the outfit. The rest is laid down last, once it hangs still. */
  const finishing = () => { if (still || !extrasNow().some(q => q.x)) return; M.ext = 0; go("ext", 1, 340, "out"); };
  return { finishing, sharpen, extras: () => extrasNow(), /* How far the extras by the feet reach from the middle, in pixels. */
    beside: () => G.W ? Math.max(0, ...extrasNow().filter(q => q.x).map(q => Math.abs(q.x) + q.w / 2)) * G.U : 0, box: () => ({ W: G.W, H: G.H, rail: G.rail, floor: G.floor, full: G.full, mid: G.mid }), spot: () => ({ x: G.x, y: G.y, U: G.U }), size, paint, settle, finish, swap, flip, under, drag, dress: () => go("dress", lifted() ? 0 : 1, 300), lift: f => { lifted = f; } };
}
