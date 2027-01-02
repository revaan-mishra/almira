/* The cord: a thin braided line with a small turned weight on the end. It hangs, swings and stretches like one. Pull it down and let go: the further it was pulled, the longer the rail runs. */

/* ───────────── how it hangs: a row of points that fall and stay the same distance apart ───────────── */
const POINTS = 11, STEP = 8;                                // STEP: one step of the sum, in thousandths of a second
/* A cord hanging still from (x, 0). A point is where it is and where it was a step ago (px, py), which is its speed. home: where it hangs still, which is a little lower than its length, because its weight stretches it. */
export function hung(x, length) {
  const gap = length / (POINTS - 1); let P = Array.from({ length: POINTS }, (_, i) => ({ x, y: i * gap, px: x, py: i * gap, gap, home: { x, y: i * gap } })); for (let i = 0; i < 40; i++) P = settle(P, .04);
  return P.map(({ x, y }) => ({ x, y, px: x, py: y, gap, home: { x, y } }));
}
/* The cord dt seconds later. hand: where the end is held, if it is. The weight at the end is heavier than the line, so it swings longer and is pulled about less. However hard it was pulled, it never leaps higher than about half its length (up_). */
export function settle(points, dt, hand) {
  const P = points.map(a => ({ ...a })), end = P.length - 1, { gap } = P[0], up_ = -Math.sqrt(.4 * gap * end), steps = Math.min(5, Math.max(1, Math.round(dt * 1000 / STEP)));
  for (let q = 0; q < steps; q++) {
    for (let i = 1; i <= end; i++) { const a = P[i], heavy = i === end; if (heavy && hand) continue; const vx = (a.x - a.px) * .97, vy = Math.max(up_, (a.y - a.py) * (heavy ? .985 : .97)); a.px = a.x; a.py = a.y; a.x += vx; a.y += vy + .16; }
    if (hand) { const e = P[end]; e.px = e.x; e.py = e.y; e.x += (hand.x - e.x) * .5; e.y += (hand.y - e.y) * .5; }
    for (let k = 0; k < 14; k++) for (let i = 1; i <= end; i++) {
      const a = P[i - 1], b = P[i], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, f = (l - gap) / l * (hand && l > gap ? .55 : 1);
      const up = i === 1 ? 0 : i === end ? .82 : .5, down = i === end ? hand ? 0 : .18 : i === 1 ? 1 : .5; a.x += dx * f * up; a.y += dy * f * up; b.x -= dx * f * down; b.y -= dy * f * down;
    }
  }
  return P;
}
/* How far it still moves, or is from hanging straight, in pixels. */
export const unrest = P => Math.max(...P.map(a => Math.max(Math.abs(a.x - a.px), Math.abs(a.x - a.home.x))));

/* ───────────── the cord on the screen ───────────── */
/* press: a press on it. pulled(k): it was pulled and let go, from 0 to 1. */
export function makeCord(svg, btn, { still, pulled, press }) {
  const lines = [...svg.querySelectorAll(".cord")], weight = svg.querySelector(".weight"), cap = svg.querySelector(".cap"), one = n => n.toFixed(1);
  let P = [], length = 0, X = 0, live = false, last = 0, hand = null, moved = false;

  function size(x, long) { X = x; length = long; P = hung(x, long); cap.setAttribute("transform", "translate(" + x + ",0)"); draw(); }
  function draw() {
    const e = P[POINTS - 1], b = P[POINTS - 3]; let d = "M" + one(P[0].x) + " " + one(P[0].y); for (let i = 1; i < POINTS - 1; i++) { const a = P[i], n = P[i + 1]; d += "Q" + one(a.x) + " " + one(a.y) + " " + one((a.x + n.x) / 2) + " " + one((a.y + n.y) / 2); } d += "L" + one(e.x) + " " + one(e.y);
    for (const l of lines) l.setAttribute("d", d); weight.setAttribute("transform", "translate(" + one(e.x) + "," + one(e.y) + ") rotate(" + one(-Math.atan2(e.x - b.x, e.y - b.y) * 180 / Math.PI) + ")"); btn.style.transform = "translate(" + one(e.x - X) + "px," + one(e.y - e.home.y) + "px)";
  }
  const wake = () => { if (!live) { live = true; last = performance.now(); requestAnimationFrame(frame); } };
  function frame(ts) { P = settle(P, (ts - last) / 1000, hand); last = ts; draw(); live = false; if (hand || unrest(P) > .3) wake(); else size(X, length); }

  /* The same pull, made by a press on Shuffle. */
  function tug() { if (still || !P.length) return; const h = hand = { x: X - 2, y: P[POINTS - 1].home.y + 26 }; wake(); setTimeout(() => { if (hand !== h) return; hand = null; const e = P[POINTS - 1]; e.px = e.x + 1.9; e.py = e.y + 2; }, 130); }
  btn.onpointerdown = e => { if (!e.isPrimary || e.button) return; btn.setPointerCapture(e.pointerId); moved = false; const { x, y } = P[POINTS - 1]; hand = still ? null : { x, y, from: { x, y, at: [e.clientX, e.clientY] }, far: 0 }; btn.classList.add("held"); wake(); };
  btn.onpointermove = e => {
    if (!hand || !hand.from) return; const { x, y, at } = hand.from, dx = e.clientX - at[0], dy = e.clientY - at[1]; if (Math.hypot(dx, dy) > 5) moved = true;
    hand.far = dy > 0 ? 76 * (1 - Math.exp(-dy / 82)) : Math.max(-40, dy); hand.x = x + 60 * Math.tanh(dx / 70); hand.y = y + hand.far; wake();      // the further it is pulled, the harder it pulls back
  };
  const end = lost => { btn.classList.remove("held"); if (!hand || !hand.from) return; const { far } = hand; hand = null; const e = P[POINTS - 1]; e.py = e.y + far * .05; wake(); if (!lost && moved && far > 18) pulled(Math.min(1, far / 68)); };
  btn.onpointerup = () => end(false); btn.onpointercancel = () => end(true); btn.onclick = e => { const pull = moved && e.detail; moved = false; if (!pull) press(); };
  return { size, tug };
}
