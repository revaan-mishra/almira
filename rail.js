/* The round rail. The outfit you have on hangs in front, and one more to each side of it, smaller because they are further round. It turns under a finger or when the cord is pulled, and the clothes swing as it does.
   Outfits stand in a row without an end: place 0, 1, 2 to the right, -1, -2 to the left. p: which place is in front. Coming back to a place finds the same outfit there. */
import { crown, extrasAt } from "./extras.js?v=53";
import { hungUp } from "./figure.js?v=53";
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

/* ───────────── where things are: only numbers, so it can be tested without a page ───────────── */
/* PLACES: how many outfits go round the ring. SEEN: how many places aside an outfit has gone out of sight. AHEAD: how many places on a pull can take the rail; their pictures are made while it stands still, so it runs without a hitch. */
export const PLACES = 7; const SEEN = 1.42, AHEAD = 10;
/* WIDE: half the width of ordinary clothes, in units. GAP: the least room between the outfit in front and one beside it. EDGE: and between that one and the wardrobe's side, in pixels. LEAST: how far a wide outfit at the side may turn away to fit. One that still does not fit stays out of sight. */
const WIDE = .47, GAP = 10, EDGE = 4, LEAST = .55;
/* An outfit further round is seen a little from the side. */
const turned = a => 1 - .2 * Math.abs(Math.sin(a));

/* The ring in a wardrobe of W by H, as somebody standing in front of it sees it: what is further back is smaller, its hook lower and its shoes higher. How deep it is (NEAR) follows from the room there is beside the outfit in front. full: pixels for one unit. rail, floor: how far down they are in front. */
export function ringOf({ W, H, full, rail, floor }) {
  const first = TAU / PLACES, room = W / 2 - WIDE * full - 14, s = clamp(room / (2 * WIDE * .86 * full), .46, .8);
  const out = Math.max((.44 * full + GAP + W / 2 - EDGE) / 2, Math.min(W / 2 - 6 - WIDE * .86 * full * s, full * 1.32));      // where the first one aside hangs: never closer in than the middle of the free room
  return { W, H, full, rail, floor, mid: W / 2, eye: rail + (floor - rail) * .553, NEAR: (1 / s - 1) / (1 - Math.cos(first)), R: out / (Math.sin(first) * Math.pow(s, .62)) };
}
/* A point of the ring: a, the angle from the front, and r, how far from the middle (1 is on the ring). s: how large things are there. */
const pointOf = (ring, a, r = 1) => { const s = 1 / (1 + ring.NEAR * (1 - r * Math.cos(a))); return { s, x: ring.mid + ring.R * r * Math.sin(a) * Math.pow(s, .62) }; };
/* The place d places round from the front. far: 0 in front to 1 at the back. */
export const spotOf = (ring, d) => { const a = d * TAU / PLACES; return { a, far: (1 - Math.cos(a)) / 2, ...pointOf(ring, a) }; };
/* How high something is, further back: y is how high it is in front. */
const level = (ring, y, s) => ring.eye + (y - ring.eye) * s;

/* The line on the stand where the outfit in front has its feet, followed round to the side. far: how far aside it goes, in pixels. rise(x): how much higher it is, x pixels aside. */
export function frontLine(ring) {
  const list = [[0, 0]]; for (let i = 1; i <= 24; i++) { const { s, x } = pointOf(ring, i / 24 * 1.15), at = x - ring.mid; if (at <= list[list.length - 1][0] + .5) break; list.push([at, ring.floor - level(ring, ring.floor, s)]); }
  const far = list[list.length - 1][0]; return { far, rise(x) { const n = list.findIndex(([at]) => at >= x), i = n < 0 ? list.length - 1 : Math.max(1, n), [a, b] = [list[i - 1], list[i]]; return a[1] + (b[1] - a[1]) * Math.min(1, (x - a[0]) / (b[0] - a[0])); } };
}

/* Where the next outfit hangs, so that it never touches the one in front. front, side: half their widths in pixels, at full size. k: how far it turns away to fit. x: its middle, counted from the middle of the wardrobe. w: half its width there. */
export function aside(ring, front, side) {
  const { a, s, x } = spotOf(ring, 1), on = x - ring.mid, wide = side * s * turned(a), near = front + GAP, far = ring.W / 2 - EDGE, off = Math.max(8, ring.W * .02);      // off: how far it may hang from the ring's own line without looking loose
  const w = Math.min(wide, (far - near) / 2, on + off - near, far - on + off), k = w / wide; return { k, w, x: clamp(on, near + w, Math.max(near + w, far - w)), shown: k >= LEAST };
}
/* The room to each side of the outfit in front, in pixels, for each neighbour that shows. widths: half the widths of the one to the left, the one in front, the one to the right. */
export const gaps = (ring, [left, front, right]) => [left, right].map(w => aside(ring, front, w)).filter(q => q.shown).map(q => q.x - q.w - front);
/* The place to stop at: the nearest to `to`, no more than three from where it began, and never past an empty place. */
export function stopFor(to, from, has) { const goal = clamp(Math.round(to), from - 3, from + 3), step = Math.sign(goal - from); let i = from; while (i !== goal && has(i + step)) i += step; return i; }

/* ───────────── the rail on the screen ───────────── */
/* cv: the canvas. front: the canvas of the outfit in front, which takes over whenever the rail stands still. box(): where that outfit hangs. beside(): how far what lies next to it reaches, in pixels from the middle.
   at(n): the outfit at a place, as { key, o, open, ready, hat }, or null. hat: the hat that is on. The outfit in front wears it, and all others leave room for it, so none changes size when it comes to the front. passed(speed): one goes by. settling(): it is all but there, and only the clothes still swing a little. arrived(): the rail has stopped. */
/* Where a hand that lets go sends the rail. p: where it is, from: where it was taken hold of, speed: in places a second. A swipe goes to the next one, a hard flick one further, and a slow pull stays with what is nearest. */
export function landing(p, from, speed) {
  if (Math.abs(speed) < 1.2) return Math.round(p); const d = Math.sign(speed), by = (p - from) * d; if (by <= 0) return from + d * Math.ceil(by - .15) || from;
  return from + d * (Math.max(1, Math.ceil(by - .15)) + (Math.abs(speed) > 11 ? 1 : 0));
}
export function makeRail(cv, front, { pics, box, beside = () => 0, at, passed, settling = () => { }, arrived, still }) {
  const g = cv.getContext("2d");
  let ring = null, dots = 1, live = false, last = 0, shown = true;                   // shown: the rail stands still and the outfit in front is on its own canvas
  let p = 0, v = 0, wasP = 0, goal = null, run = null, hand = null, rested = 0;        // what moves it: a goal it springs to, a run with a plan, or a hand
  let calm = true, sway = [], lean = 0, leaning = 0, dim = 0, dimTo = 0, alone = 0;                // alone: 1 from close by, where only the outfit in front is seen, to 0 from further off
  const made = new Map(); let waiting = [], idle = 0, pause = 40;                                          // the pictures of the outfits, by place

  function size() {
    const b = box(); if (!b.W || !b.H) return; const was = ring; dots = Math.min(2, devicePixelRatio || 1); const w = Math.round(b.W * dots), h = Math.round(b.H * dots); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    ring = ringOf(b); if (!was || was.W !== ring.W || was.H !== ring.H) made.clear(); paint(); wake();
  }

  /* ── the pictures ── */
  /* The picture of the outfit at a place, made once. now: make it at once; otherwise it waits its turn, so the rail never stutters. */
  function pic(i, now) {
    const o = at(i); if (!o) return null; const old = made.get(i); if (old && old.key === o.key) return old;
    if (!now) { if (!waiting.includes(i)) waiting.push(i); return old || null; } if (!o.ready()) return old || null;
    const h = hungUp(o.o, pics, { W: ring.W, H: ring.H, rail: ring.rail, floor: ring.floor, most: ring.full, over: o.hat ? crown([o.hat]) : 0 }, dots, o.open ? 1 : 0), m = { ...h, key: o.key, haze: haze(h.c), wide: h.c.width / h.d, half: h.mid - .07 * h.U, old: old && !still ? old : null, since: performance.now() };
    if (m.old) m.old.old = null; made.delete(i); made.set(i, m); for (const k of made.keys()) { if (made.size <= 24) break; if (Math.abs(k - p) > AHEAD) made.delete(k); } return m;
  }
  /* The same shape in the colour of the wall: a little of it over an outfit further back sets it back. */
  function haze(c) { const a = document.createElement("canvas"); a.width = Math.ceil(c.width / 1.6); a.height = Math.ceil(c.height / 1.6); const q = a.getContext("2d"); q.drawImage(c, 0, 0, a.width, a.height); q.globalCompositeOperation = "source-in"; q.fillStyle = "#d9ccbc"; q.fillRect(0, 0, a.width, a.height); return a; }
  /* The hat, as it sits on that outfit, with its shadow. */
  function hatOf(i, m) {
    const o = at(i), e = o && o.hat; if (!e) return null; if (m.hat && m.hat.id === e.id) return m.hat; const [q] = extrasAt([e], o.o, pics); if (!q) return null; const by = .12 * m.U, w = q.w * m.U, h = q.h * m.U, c = document.createElement("canvas"); c.width = Math.ceil((w + 2 * by) * dots); c.height = Math.ceil((h + 2 * by) * dots);
    const g = c.getContext("2d"); g.scale(dots, dots); g.shadowColor = "rgba(28,34,37,.24)"; g.shadowBlur = .06 * m.U * dots; g.shadowOffsetY = .045 * m.U * dots; g.imageSmoothingQuality = "high"; g.drawImage(pics[e.id], by, by, w, h); return m.hat = { id: e.id, c, x: q.x * m.U - w / 2 - by, y: m.y + q.y * m.U - h / 2 - by, w: w + 2 * by, h: h + 2 * by };
  }
  const halfOf = i => { const m = made.get(i); return m ? m.half : WIDE * ring.full; };

  /* ── drawing ── */
  function arc(from, to, wide, colour, dy = 0) { g.beginPath(); for (let i = 0; i <= 40; i++) { const { s, x } = pointOf(ring, from + (to - from) * i / 40), y = level(ring, ring.rail, s) + dy; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.lineWidth = wide; g.strokeStyle = colour; g.stroke(); }
  /* The brass ring: three lines on top of each other, so it looks round. */
  function brass(from, to, back) { const w = clamp(ring.H * .0105, 3.2, 7.5) * (back ? .66 : 1), c = back ? ["#7d6852", "#a08a70", "#c3ad91"] : ["#6b5440", "#b39672", "#f3e2c5"]; g.lineCap = "butt"; arc(from, to, w, c[0]); arc(from, to, w * .62, c[1], -w * .1); arc(from, to, w * .2, c[2], -w * .2); }
  /* The low round stand the clothes hang over. It turns with them, so you see it move. */
  function stand() {
    const { NEAR, R, mid, floor, H } = ring, rim = 1 + Math.min(.13, .085 / NEAR), thick = clamp(H * .016, 4, 11);      // it never reaches past the sill
    const round = (r, dy) => { g.beginPath(); for (let i = 0; i <= 72; i++) { const { s, x } = pointOf(ring, i / 72 * TAU, r), y = level(ring, floor, s) + dy; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); }, shades = (l, list) => { for (const [at, c] of list) l.addColorStop(at, c); return l; };
    g.save(); round(rim + .03, thick * 1.6); g.fillStyle = "#3a281c30"; g.fill();
    round(rim, thick); g.fillStyle = shades(g.createLinearGradient(mid - R, 0, mid + R, 0), [[0, "#5a4230"], [.25, "#8d6e53"], [.5, "#c7a987"], [.75, "#8a6b50"], [1, "#533c2c"]]); g.fill();
    const y = a => level(ring, floor, pointOf(ring, a, rim).s); round(rim, 0); g.fillStyle = shades(g.createLinearGradient(0, y(Math.PI), 0, y(0)), [[0, "#c5b29b"], [.55, "#dccdb9"], [1, "#efe4d4"]]); g.fill(); g.clip();
    g.lineWidth = 1; for (let i = 0; i < 36; i++) { const a = (i / 36 - p / PLACES) * TAU, [q, z] = [pointOf(ring, a, .34), pointOf(ring, a, rim)]; g.beginPath(); g.moveTo(q.x, level(ring, floor, q.s)); g.lineTo(z.x, level(ring, floor, z.s)); g.strokeStyle = "#6f543c" + (Math.cos(a) > 0 ? "2e" : "18"); g.stroke(); } g.restore();
    round(rim, 0); g.lineWidth = 1; g.strokeStyle = "#fff4e288"; g.stroke();
  }
  /* Every outfit in sight, the furthest back first. What hangs aside keeps clear of the one next to it towards the front; the nearer it comes to the front itself, the less that matters. */
  function inSight() {
    const out = [], c = Math.round(p); for (let i = c - 2; i <= c + 2; i++) { const d = i - p; if (Math.abs(d) >= SEEN || !at(i)) continue; const spot = spotOf(ring, d), q = aside(ring, Math.max(halfOf(i - Math.sign(d)), i - Math.sign(d) === c ? beside() : 0), halfOf(i)), near = smooth(Math.abs(d)), move = q.x - (spotOf(ring, 1).x - ring.mid);
      out.push({ i, d, ...spot, x: spot.x + Math.sign(d) * move * near, turn: turned(spot.a) * (1 + (q.k - 1) * near), alpha: q.shown ? 1 : 1 - smooth((Math.abs(d) - .3) / .5) }); }
    return out.sort((a, b) => b.far - a.far);
  }
  const swing = d => sway.length ? sway[Math.min(sway.length - 1, Math.round(Math.abs(d) * 3))] * (1 + .12 * Math.abs(d)) : 0;
  function outfit({ i, d, s, x, turn, alpha, far }) {
    const m = pic(i); if (!m || shown && i === Math.round(p)) return; const age = still ? 1 : smooth((performance.now() - m.since) / 380), veil = clamp(far * .5 - .02, 0, .14), seen = alpha * smooth((SEEN - Math.abs(d)) / .36) * (1 - dim) * (1 - alone * smooth((Math.abs(d) - .3) / .6));
    const put = (m, much) => { if (much < .01) return; g.save(); g.translate(x, level(ring, ring.rail, s)); g.rotate(swing(d)); g.scale(s * turn, s); g.globalAlpha = much; g.drawImage(m.c, -m.mid, -ring.rail, m.wide, ring.H); if (veil > .02) { g.globalAlpha = much * veil; g.drawImage(m.haze, -m.mid, -ring.rail, m.wide, ring.H); } g.restore(); };
    /* Over an older picture of itself the new one comes up first, and only then the old one goes, so nothing behind ever shows through. */
    const over = m.old && age < 1; if (over) put(m.old, seen * (1 - smooth(age * 2 - 1))); else m.old = null; put(m, seen * (m.calm ? 1 : over ? smooth(age * 2) : age)); const worn = i === place() || i === rested ? 1 - smooth((Math.abs(d) - .12) / .36) : 0, hat = worn > .01 && hatOf(i, m);
    if (hat) { g.save(); g.translate(x, level(ring, ring.rail, s)); g.rotate(swing(d)); g.scale(s * turn, s); g.globalAlpha = seen * worn; g.drawImage(hat.c, hat.x, hat.y - ring.rail, hat.w, hat.h); g.restore(); } if (age >= 1) m.calm = true; else wake();
  }
  function paint() {
    if (!ring) return; g.setTransform(dots, 0, 0, dots, 0, 0); g.clearRect(0, 0, ring.W, ring.H); g.imageSmoothingQuality = "high"; stand(); const q = Math.PI / 2, all = inSight();
    for (const a of [-q * 1.12, q * 1.12]) { const { s, x } = pointOf(ring, a); g.fillStyle = "#8f7860"; g.fillRect(x - .8, 0, 1.6, level(ring, ring.rail, s)); }      // thin rods hold the ring up
    brass(q, 3 * q, true); for (const o of all) if (Math.abs(o.a) >= q) outfit(o); brass(-q, q); for (const o of all) if (Math.abs(o.a) < q) outfit(o);
  }

  /* ── moving ── */
  const wake = () => { if (!live && ring) { live = true; last = performance.now(); requestAnimationFrame(frame); } };
  /* The rail takes the outfit in front over from its own canvas, and gives it back when it stops. The picture is ready before the other lets go. */
  function hide() { calm = false; if (!shown) return; const m = pic(Math.round(p), true); if (m) { m.calm = true; m.old = null; } shown = false; front.style.opacity = 0; }
  function show() { rested = Math.round(p); if (!shown) { shown = true; front.style.opacity = ""; } }
  function move(ts, dt) {                                  // true while something moves it
    if (hand) p += (hand.p - p) * Math.min(1, dt * 26);
    else if (run) { run.at ??= ts; const u = clamp((ts - run.at) / run.ms, 0, 1); p = u < 1 ? run.from + (run.to - run.from) * run.ease(u) : run.to; if (u >= 1) run = null; }
    else if (goal !== null) { const w = 9.5, z = .86, h = dt / 4; for (let i = 0; i < 4; i++) { v += (-w * w * (p - goal) - 2 * z * w * v) * h; p += v * h; } if (Math.abs(p - goal) < .002 && Math.abs(v) < .02) { p = goal; v = 0; goal = null; } }
    else { v = 0; return false; } return true;
  }
  /* The clothes lag behind the rail, then swing and settle. */
  function hangs(speed, dt) { const push = clamp(speed * .03, -.15, .15); leaning += (-70 * (lean - push) - 5.4 * leaning) * dt; lean += leaning * dt; sway.unshift(lean); if (sway.length > 24) sway.length = 24; return Math.abs(lean) >= .0015 || Math.abs(leaning) >= .02; }
  /* One new picture at a time, the nearest first. On the way only what will be seen before it stops; the others wait until it hangs still. */
  function make(busy) {
    const to = place(), lo = Math.min(p, to) - 2, hi = Math.max(p, to) + 2; waiting = waiting.filter(i => Math.abs(i - to) <= AHEAD + 2).sort((a, b) => Math.abs(a - p) - Math.abs(b - p));
    for (const i of busy ? waiting.filter(i => i >= lo && i <= hi) : [...waiting]) { waiting.splice(waiting.indexOf(i), 1); const was = made.get(i), now = pic(i, true); if (now && now !== was) return; }
  }
  function frame(ts) {
    const dt = clamp((ts - last) / 1000, .001, .034), was = p; last = ts; let busy = move(ts, dt); const speed = (p - was) / dt; if (hand || run) v = speed; if (hangs(speed, dt)) busy = true;
    if (Math.round(p) !== wasP) { wasP = Math.round(p); passed(Math.abs(speed)); } if (dim !== dimTo) { dim += clamp(dimTo - dim, -dt * 5, dt * 5); busy = true; }
    make(busy); if (!calm && !hand && Math.abs(place() - p) < .03 && Math.abs(speed) < .25 && Math.abs(lean) < .03 && Math.abs(leaning) < .3) { calm = true; settling(); }
    if (!busy) { lean = leaning = 0; sway = []; if (!shown) { show(); arrived(); pause = 450; } } live = false; paint();
    if (busy || waiting.some(i => Math.abs(i - p) < 2)) wake(); else if (waiting.length) { clearTimeout(idle); idle = setTimeout(wake, pause); pause = 40; }      // the pictures for the next run, with room in between for a press
  }
  const place = () => Math.round(goal ?? (run ? run.to : p)), step = () => spotOf(ring, 1).x - ring.mid, has = i => !!at(i);
  /* Straight there, without a move: a new start, or for someone who asked their phone for less motion. */
  function jump(i) { p = wasP = i; v = lean = leaning = 0; goal = run = hand = null; sway = []; show(); wake(); arrived(); }
  return {
    size, paint: wake, n: PLACES, busy: () => !shown, jump,
    /* p: the place it is at, or on its way to. at: exactly where it is now. */
    get p() { return place(); }, get at() { return p; },
    /* One or two places on: like a hand on the rail. */
    turn(i) { if (still) { jump(i); return; } if (shown && i === p) return; hide(); run = hand = null; goal = i; wake(); },
    /* Several places on: it sets off quickly, runs, and comes to rest. */
    spin(i, ms) { if (still) { jump(i); return; } hide(); pic(i, true); hand = goal = null; run = { from: p, to: i, ms, ease: u => { const o = 1 - Math.pow(1 - u, 3.4), kick = smooth(u / .16); return o * kick + (1 - kick) * o * 1.06 * u; } }; wake(); },
    /* Ends whatever is under way, where it was going. */
    finish() { if (!shown) jump(place()); }, dim(on) { dimTo = on ? .62 : 0; wake(); },
    /* How much of the others is hidden, because you stand close to the one in front. */
    only(a) { if (Math.abs(a - alone) > .004 || a !== alone && (a === 0 || a === 1)) { alone = a; wake(); } },
    /* A hand on the rail. It gives a little past the last outfit, and with only one it does not turn at all. */
    grab() { const from = Math.round(p), lo = stopFor(from - 3, from, has), hi = stopFor(from + 3, from, has); if (lo === hi) { hand = null; return; } const start = p; run = goal = null; if (!still) hide(); hand = { p: start, start, from, lo, hi }; if (!still) wake(); },
    pull(dx) { if (!hand) return; const to = hand.start - dx / step(), over = to - clamp(to, hand.lo, hand.hi); hand.p = clamp(to, hand.lo, hand.hi) + Math.sign(over) * .3 * (1 - 1 / (1 + Math.abs(over) * 1.4)); if (!still) wake(); },
    /* Let go. Gives the place it will stop at. */
    drop(speed) { if (!hand) return place(); const s = -speed / step(), to = stopFor(landing(hand.p, hand.from, s), hand.from, has); hand = null; if (still) { jump(to); return to; } v = clamp(s, -9, 9); goal = to; wake(); return to; },
    /* Which outfit is under a press. */
    under(x, y) { let hit = null; if (ring && alone < .5) for (const o of inSight()) { const m = made.get(o.i); if (!m || o.alpha < .5 || o.i === Math.round(p)) continue; const w = Math.max(20, Math.min(m.mid, .36 * m.U) * o.s); if (Math.abs(x - o.x) < w && y > level(ring, ring.rail, o.s) - 14 && y < level(ring, ring.floor, o.s) + 12) hit = o.i; } return hit; },
    /* What hangs beside the outfit in front, once the rail stands still: for each, its middle, the room next to the one in front, and to the wardrobe's side. */
    seen() { const c = Math.round(p), mine = Math.max(halfOf(c), beside()); return inSight().filter(o => o.i !== c && made.has(o.i)).map(o => { const w = made.get(o.i).half * o.s * o.turn, far = Math.abs(o.x - ring.mid); return { i: o.i, x: o.x, y: level(ring, (ring.rail + ring.floor) / 2, o.s), gap: far - w - mine, edge: ring.W / 2 - far - w, shown: o.alpha > .5 }; }).sort((a, b) => a.i - b.i); },
    forget() { waiting = []; wake(); }, warm(from, to = from + AHEAD + 5) { for (let i = from; i <= to; i++) if (!waiting.includes(i)) waiting.push(i); wake(); }
  };
}
