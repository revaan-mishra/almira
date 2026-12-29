/* The cord: a thin braided line with a small turned weight on the end. It hangs, swings and stretches like one. Pull it down and let go: the further it was pulled, the longer the rail runs.
   It is a row of points that fall and stay the same distance apart. */
export function makeCord(svg, btn, { still, pulled, press }) {
  const N = 11, line = [...svg.querySelectorAll(".cord")], weight = svg.querySelector(".weight"), tick = svg.querySelector(".cap"); let P = [], L = 0, top = 0, X = 0, live = false, last = 0, hand = null, rest = 0, moved = false;
  function size(x, length) { X = x; rest = length; L = length / (N - 1); P = Array.from({ length: N }, (_, i) => ({ x, y: top + i * L, px: x, py: top + i * L })); tick.setAttribute("transform", "translate(" + x + ",0)"); draw(); }
  function draw() {
    let d = "M" + P[0].x.toFixed(1) + " " + P[0].y.toFixed(1); for (let i = 1; i < N - 1; i++) { const a = P[i], b = P[i + 1]; d += "Q" + a.x.toFixed(1) + " " + a.y.toFixed(1) + " " + ((a.x + b.x) / 2).toFixed(1) + " " + ((a.y + b.y) / 2).toFixed(1); } const e = P[N - 1], b = P[N - 3]; d += "L" + e.x.toFixed(1) + " " + e.y.toFixed(1);
    for (const l of line) l.setAttribute("d", d); weight.setAttribute("transform", "translate(" + e.x.toFixed(1) + "," + e.y.toFixed(1) + ") rotate(" + (-Math.atan2(e.x - b.x, e.y - b.y) * 180 / Math.PI).toFixed(1) + ")"); btn.style.transform = "translate(" + (e.x - X).toFixed(1) + "px," + (e.y - rest).toFixed(1) + "px)";
  }
  const wake = () => { if (!live) { live = true; last = performance.now(); requestAnimationFrame(frame); } };
  function frame(ts) {
    const steps = Math.min(4, Math.max(1, Math.round((ts - last) / 8))); last = ts; let most = 0;
    for (let q = 0; q < steps; q++) {
      for (let i = 1; i < N; i++) { const a = P[i], end = i === N - 1; if (end && hand) continue; const vx = (a.x - a.px) * (end ? .992 : .985), vy = (a.y - a.py) * (end ? .985 : .97); a.px = a.x; a.py = a.y; a.x += vx; a.y += vy + .16; most = Math.max(most, Math.abs(vx), Math.abs(vy - .0)); }
      if (hand) { const e = P[N - 1]; e.px = e.x; e.py = e.y; e.x += (hand.x - e.x) * .5; e.y += (hand.y - e.y) * .5; }
      for (let k = 0; k < 14; k++) for (let i = 1; i < N; i++) { const a = P[i - 1], b = P[i], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, give = hand && l > L ? .55 : 1, f = (l - L) / l * give, wa = i === 1 ? 0 : i === N - 1 ? .82 : .5, wb = i === N - 1 ? hand ? 0 : .18 : i === 1 ? 1 : .5; a.x += dx * f * wa; a.y += dy * f * wa; b.x -= dx * f * wb; b.y -= dy * f * wb; }
    }
    draw(); live = false; if (hand || most > .19 || Math.abs(P[N - 1].x - X) > .35) wake(); else size(X, rest);
  }
  /* The same pull, made by a press on Shuffle. */
  function tug(k = 1) { if (still) return; const e = P[N - 1]; hand = { x: X - 2, y: rest + 26 * k }; wake(); setTimeout(() => { if (hand && !moved) { hand = null; e.px = e.x + 1.9 * k; e.py = e.y + 2 * k; } }, 130); }
  btn.onpointerdown = e => { if (!e.isPrimary || e.button) return; btn.setPointerCapture(e.pointerId); moved = false; hand = still ? null : { x: P[N - 1].x, y: P[N - 1].y, sx: e.clientX, sy: e.clientY, ox: P[N - 1].x, oy: P[N - 1].y, far: 0 }; btn.classList.add("held"); wake(); };
  btn.onpointermove = e => { if (!hand || hand.sx === undefined) return; const dx = e.clientX - hand.sx, dy = e.clientY - hand.sy; if (Math.hypot(dx, dy) > 5) moved = true; const down = Math.max(-40, dy), soft = down > 0 ? 76 * (1 - Math.exp(-down / 82)) : down; hand.x = hand.ox + 60 * Math.tanh(dx / 70); hand.y = hand.oy + soft; hand.far = soft; wake(); };
  const end = (e, lost) => { btn.classList.remove("held"); if (!hand || hand.sx === undefined) return; const far = hand.far, m = moved; hand = null; const a = P[N - 1]; a.py = a.y + far * .05; wake(); if (!lost && m && far > 18) pulled(Math.min(1, far / 68)); };
  btn.onpointerup = e => end(e); btn.onpointercancel = e => end(e, true); btn.onclick = e => { if (moved && e.detail) { moved = false; return; } moved = false; press(); };
  return { size, tug, nudge(v) { if (still || hand) return; const e = P[N - 1]; e.px = e.x - Math.max(-1.6, Math.min(1.6, v * .3)); wake(); } };
}
