/* The round rail. The outfit you have on hangs in front; more outfits hang around the ring behind it, smaller and paler the further back they are. It turns under a finger or when the cord is pulled, and the clothes swing as it does.
   Outfits stand in a row without an end: place 0, 1, 2 to the right, -1, -2 to the left. p: which place is in front. Coming back to a place finds the same outfit there. */
import { hungUp } from "./figure.js?v=26";
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

/* cv: the canvas. front: the canvas of the outfit in front, which takes over whenever the rail stands still. box(): where that outfit hangs. at(n): the outfit at a place, as { key, o, open, sho }, or null. passed(): a click as one goes by. arrived(): the rail has stopped. */
export function makeRail(cv, front, { pics, box, at, passed, arrived, still }) {
  const g = cv.getContext("2d"), made = new Map(); let G = null, p = 0, v = 0, goal = null, live = false, last = 0, hand = null, shown = true, dim = 0, dimTo = 0, waiting = [], sway = [], ang = 0, spun = 0, n = 7, moving = null, wasP = 0;
  /* Seen from standing height: what is further back is smaller, its hook lower and its shoes higher. */
  let NEAR = .62;                                          // how deep the ring is: worked out from the room there is (see size)
  /* The outfit in front keeps the view to itself: only its two neighbours show, one to each side, never behind it. WIDE: half the width of the widest outfit. */
  const WIDE = .47, SEEN = 1.42;
  const spot = d => { const a = d * TAU / n, z = 1 - Math.cos(a), s = 1 / (1 + NEAR * z); return { a, s, x: G.mid + G.R * Math.sin(a) * Math.pow(s, .62), far: z / 2 }; };
  const level = (y, s) => G.eye + (y - G.eye) * s;
  function size() {
    const b = box(); if (!b.W || !b.H) return; const d = Math.min(2, devicePixelRatio || 1), w = Math.round(b.W * d), h = Math.round(b.H * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    n = 7; const was = G, a1 = TAU / n, room = b.W / 2 - WIDE * b.full - 14, s1 = clamp(room / (2 * WIDE * .86 * b.full), .5, .8), x1 = b.W / 2 - 6 - Math.max(WIDE * .86 * b.full * s1, 0), out = Math.min(x1, b.full * 1.32); NEAR = (1 / s1 - 1) / (1 - Math.cos(a1)); G = { ...b, d, eye: b.H * .53, R: out / (Math.sin(a1) * Math.pow(s1, .62)) };
    if (!was || was.W !== G.W || was.H !== G.H) made.clear(); paint(); wake();
  }
  /* The picture of the outfit at a place, made once. Only a few are made at a time, so the rail never stutters. */
  function pic(i, now) {
    const o = at(i); if (!o) return null; let m = made.get(i); if (m && m.key === o.key) return m; if (!now) { if (!waiting.includes(i)) waiting.push(i); return m || null; }
    if (!o.ready()) return m || null; const old = m, h = hungUp(o.o, pics, { W: G.W, H: G.H, rail: G.rail, floor: G.floor, most: G.full }, Math.min(2, devicePixelRatio || 1), o.open ? 1 : 0), air = document.createElement("canvas"); air.width = Math.ceil(h.c.width / 1.6); air.height = Math.ceil(h.c.height / 1.6);
    const a = air.getContext("2d"); a.drawImage(h.c, 0, 0, air.width, air.height); a.globalCompositeOperation = "source-in"; a.fillStyle = "#d9ccbc"; a.fillRect(0, 0, air.width, air.height);
    m = { ...h, key: o.key, air, w: h.c.width / h.d, old: old && !still ? old : null, since: performance.now() }; if (m.old) m.old.old = null; made.delete(i); made.set(i, m); for (const k of made.keys()) { if (made.size <= 22) break; if (Math.abs(k - p) > n) made.delete(k); } return m;
  }
  function arc(from, to, y, wide, colour, dy = 0, r = 1) {
    g.beginPath(); for (let i = 0; i <= 40; i++) { const a = from + (to - from) * i / 40, s = 1 / (1 + NEAR * (1 - r * Math.cos(a))), x = G.mid + G.R * r * Math.sin(a) * Math.pow(s, .62), q = level(y, s) + dy; i ? g.lineTo(x, q) : g.moveTo(x, q); } g.lineWidth = wide; g.strokeStyle = colour; g.lineCap = "butt"; g.stroke();
  }
  function railArc(from, to, dark) { const w = clamp(G.H * .0105, 3.2, 7.5) * (dark ? .66 : 1); arc(from, to, G.rail, w, dark ? "#7d6852" : "#6b5440"); arc(from, to, G.rail, w * .62, dark ? "#a08a70" : "#b39672", -w * .1); arc(from, to, G.rail, w * .2, dark ? "#c3ad91" : "#f3e2c5", -w * .2); }
  /* The low round stand the clothes hang over. It turns with them, so you see it move. */
  function stand() {
    const RIM = 1 + Math.min(.13, .085 / NEAR);              // it never reaches past the sill
    const path = (r, dy) => { g.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * TAU, s = 1 / (1 + NEAR * (1 - r * Math.cos(a))), x = G.mid + G.R * r * Math.sin(a) * Math.pow(s, .62), y = level(G.floor, s) + dy; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); }, t = clamp(G.H * .016, 4, 11), f = level(G.floor, 1 / (1 + NEAR * (1 - RIM))), top = level(G.floor, 1 / (1 + NEAR * (1 + RIM)));
    g.save(); g.filter = "none"; path(RIM + .03, t * 1.6); g.fillStyle = "#3a281c30"; g.fill(); path(RIM, t); const edge = g.createLinearGradient(G.mid - G.R, 0, G.mid + G.R, 0); ["#5a4230", "#8d6e53", "#c7a987", "#8a6b50", "#533c2c"].forEach((c, i) => edge.addColorStop(i / 4, c)); g.fillStyle = edge; g.fill();
    path(RIM, 0); const l = g.createLinearGradient(0, top, 0, f); l.addColorStop(0, "#c5b29b"); l.addColorStop(.55, "#dccdb9"); l.addColorStop(1, "#efe4d4"); g.fillStyle = l; g.fill(); g.clip();
    g.lineWidth = 1; for (let i = 0; i < 36; i++) { const a = (i / 36 - p / n) * TAU, q = r => { const s = 1 / (1 + NEAR * (1 - r * Math.cos(a))); return [G.mid + G.R * r * Math.sin(a) * Math.pow(s, .62), level(G.floor, s)]; }; g.beginPath(); g.moveTo(...q(.34)); g.lineTo(...q(RIM)); g.strokeStyle = "#6f543c" + (Math.cos(a) > 0 ? "2e" : "18"); g.stroke(); } g.restore();
    path(RIM, 0); g.lineWidth = 1; g.strokeStyle = "#fff4e288"; g.stroke();
  }
  const list = () => { const c = Math.round(p), out = []; for (let i = c - Math.floor(n / 2) - 1; i <= c + Math.floor(n / 2) + 1; i++) { const d = i - p; if (Math.abs(d) < SEEN) out.push({ i, d, ...spot(d) }); } return out.sort((a, b) => b.far - a.far); };
  const swing = d => { const back = Math.min(sway.length - 1, Math.round(Math.abs(d) * 3)); return back < 0 ? 0 : sway[back] * (1 + .12 * Math.abs(d)); };
  function one({ i, d, s, x, a, far }) {
    const m = pic(i); if (shown && i === Math.round(p)) return; if (!m) return; const now = performance.now(), fresh = still ? 1 : smooth((now - m.since) / 380), edge = smooth((SEEN - Math.abs(d)) / .36), turn = 1 - .2 * Math.abs(Math.sin(a)), air = clamp(far * .5 - .02, 0, .14);
    const put = (m, alpha) => { if (alpha < .01) return; g.save(); g.translate(x, level(G.rail, s)); g.rotate(swing(d)); g.scale(s * turn, s); g.globalAlpha = alpha * (1 - dim); g.drawImage(m.c, -m.mid, -G.rail, m.w, G.H); if (air > .02) { g.globalAlpha = alpha * air * (1 - dim); g.drawImage(m.air, -m.mid, -G.rail, m.w, G.H); } g.restore(); };
    if (m.old) { if (fresh < 1) put(m.old, edge * (1 - fresh)); else m.old = null; } put(m, edge * (m.old || m.first === undefined && !still ? fresh : 1)); if (fresh >= 1) m.first = false; else wake();
  }
  function paint() {
    if (!G) return; g.setTransform(G.d, 0, 0, G.d, 0, 0); g.clearRect(0, 0, G.W, G.H); g.imageSmoothingQuality = "high"; stand(); const all = list(), q = Math.PI / 2;
    /* three thin rods hold the ring up */
    for (const a of [-q * 1.12, q * 1.12]) { const s = 1 / (1 + NEAR * (1 - Math.cos(a))), x = G.mid + G.R * Math.sin(a) * Math.pow(s, .62); g.fillStyle = "#8f7860"; g.fillRect(x - .8, 0, 1.6, level(G.rail, s)); }
    railArc(q, 3 * q, true); let half = false; for (const o of all) { if (!half && Math.abs(o.a) < q) { half = true; railArc(-q, q); } one(o); } if (!half) railArc(-q, q);
  }
  /* ── moving ── */
  const wake = () => { if (!live && G) { live = true; last = performance.now(); requestAnimationFrame(frame); } };
  function hide() { if (shown) { const m = pic(Math.round(p), true); if (m) { m.first = false; m.old = null; }      // the picture that takes over is ready before the outfit lets go
    shown = false; front.style.opacity = 0; } }
  function show() { if (!shown) { shown = true; front.style.opacity = ""; } }
  function frame(ts) {
    const dt = clamp((ts - last) / 1000, .001, .034); last = ts; const before = p; let busy = false;
    if (hand) { p += (hand.p - p) * Math.min(1, dt * 26); busy = true; }
    else if (moving) { const u = clamp((ts - moving.at) / moving.ms, 0, 1); p = moving.from + (moving.to - moving.from) * moving.e(u); busy = true; if (u >= 1) { p = moving.to; moving = null; } }
    else if (goal !== null) { const w = 9.5, z = .86; for (let i = 0; i < 4; i++) { const h = dt / 4; v += (-w * w * (p - goal) - 2 * z * w * v) * h; p += v * h; } busy = true; if (Math.abs(p - goal) < .002 && Math.abs(v) < .02) { p = goal; v = 0; goal = null; } }
    const speed = (p - before) / dt; if (!hand && !moving && goal === null) v = 0; else if (hand || moving) v = speed;
    /* the clothes lag behind the rail, then swing and settle */
    const push = clamp(speed * .03, -.15, .15); spun += (-70 * (ang - push) - 5.4 * spun) * dt; ang += spun * dt; sway.unshift(ang); if (sway.length > 24) sway.length = 24; const calm = Math.abs(ang) < .0015 && Math.abs(spun) < .02; if (!calm) busy = true;
    if (Math.round(p) !== wasP) { wasP = Math.round(p); passed(Math.abs(speed)); } if (dim !== dimTo) { dim += clamp(dimTo - dim, -dt * 5, dt * 5); busy = true; }
    let made_ = 0; waiting.sort((a, b) => Math.abs(a - p) - Math.abs(b - p)); while (waiting.length && made_ < (moving || hand ? 1 : 2)) { const i = waiting.shift(); if (Math.abs(i - p) < n + 5) { pic(i, true); made_++; } }
    if (!busy && !hand) { ang = spun = 0; sway = []; if (!shown) { show(); arrived(); } } live = false; paint(); if (busy || waiting.length) wake();
  }
  const near = () => Math.round(p);
  return {
    size, paint: () => { wake(); }, get p() { return Math.round(goal ?? (moving ? moving.to : p)); }, get n() { return n; }, busy: () => !shown,
    /* Straight there, without a move: a new start, or for someone who asked their phone for less motion. */
    jump(i) { p = wasP = i; v = 0; goal = moving = hand = null; ang = spun = 0; sway = []; show(); wake(); },
    /* One or two places on: like a hand on the rail. */
    turn(i) { if (still) return this.jump(i); hide(); moving = hand = null; goal = i; wake(); },
    /* Several places on: it sets off quickly, runs, and comes to rest. */
    spin(i, ms) { if (still) return this.jump(i); hide(); hand = null; goal = null; const k = 1.06; moving = { from: p, to: i, at: performance.now(), ms, e: u => { const o = 1 - Math.pow(1 - u, 3.4), kick = smooth(u / .16); return o * kick + (1 - kick) * o * k * u; } }; wake(); },
    /* Ends whatever is under way, where it was going. */
    finish() { const to = this.p; if (!shown) this.jump(to); }, dim(on) { dimTo = on ? .62 : 0; wake(); },
    grab() { if (still) { hand = { p, from: p }; return; } const from = p; moving = null; goal = null; hide(); hand = { p: from, from }; wake(); },
    pull(dx) { if (hand) { const step = spot(1).x - G.mid; hand.p = hand.from - dx / step; wake(); } },
    /* Let go: a flick goes one or two further. Gives the place it will stop at. */
    drop(speed) { if (!hand) return this.p; const step = spot(1).x - G.mid, s = -speed / step, to = Math.round(clamp(hand.p + clamp(s * .22, -2, 2), Math.round(hand.from) - 3, Math.round(hand.from) + 3)); hand = null; if (still) { this.jump(to); return to; } v = clamp(s, -9, 9); goal = to; wake(); return to; },
    /* Which outfit is under a press. */
    under(x, y) { let hit = null; for (const o of list()) { const m = made.get(o.i); if (!m || o.i === Math.round(p)) continue; const w = Math.min(m.mid, .36 * m.U) * o.s; if (Math.abs(x - o.x) < Math.max(w, 20) && y > level(G.rail, o.s) - 14 && y < level(G.floor, o.s) + 12) hit = o.i; } return hit; },
    forget() { waiting = []; wake(); }, warm(from, to) { for (let i = from; i <= to; i++) pic(i); wake(); }, clear: () => { const c = made.get(Math.round(p)), half = c ? c.mid - .07 * c.U : 0; return list().filter(o => o.i !== Math.round(p) && made.has(o.i)).map(o => { const m = made.get(o.i), w = (m.mid - .07 * m.U) * o.s * (1 - .2 * Math.abs(Math.sin(o.a))); return { i: o.i, gap: Math.round(Math.abs(o.x - G.mid) - w - half), edge: Math.round(G.W / 2 - Math.abs(o.x - G.mid) - w) }; }); }, places: () => list().filter(o => made.has(o.i)).map(o => o.i).sort((a, b) => a - b)
  };
}
