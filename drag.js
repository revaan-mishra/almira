/* Clothes that follow a finger: the sums behind it, and the finger itself. */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* A wheel of n pieces, slot pixels apart; it is never smaller than a wheel of seven. px: how far it has turned at a place, in pixels on screen; at: the other way round. The piece nearest the middle moves exactly as far as the finger. */
export function ring(n, slot) {
  const N = Math.max(n, 7), R = N * slot / (2 * Math.PI), a = 2 * Math.PI / N, S = 2 * R * Math.sin(a / 2);
  return { S, px: at => { const i = Math.round(at); return i * S + R * Math.sin((at - i) * a); }, at: px => { const i = Math.round(px / S); return i + Math.asin(clamp((px - i * S) / R, -1, 1)) / a; } };
}
/* A flat row, for layers and shoes. */
export const row = S => ({ S, px: at => at * S, at: px => px / S });
/* With nothing to change to, a piece gives a little and then holds. room: the most it can ever give. */
export const give = (px, room) => px && Math.sign(px) * room * (1 - 1 / (Math.abs(px) * .55 / room + 1));
/* The first few pixels only tell a drag from a press. They are caught up over the next few, so nothing jumps and the piece ends up exactly under the finger. */
export const SLACK = 8;
export const taken = dx => { const a = Math.abs(dx); return a >= 4 * SLACK ? dx : Math.sign(dx) * Math.max(0, a - SLACK) * 4 / 3; };
/* Which place it lands on, let go at this place with this speed (places a second). A flick goes one further, never more. Flicked on while still landing (goal: where it was going, gone: how far the finger took it), it counts from the goal, so flicks in a row each move one. */
export function landing(at, v, goal, gone = 0) {
  const to = Math.round(at + clamp(v * .2, -.45, .45)), way = Math.sign(v); return goal !== undefined && Math.abs(v) > 2 && Math.sign(gone) === way && (to - goal) * way < 1 ? goal + way : to;
}
/* The way there: starts at the finger's speed and settles, with hardly any bounce. at: where it is after so many ms. */
export function spring(from, to, v) {
  const w = 18, z = .78, k = z * w, d = w * Math.sqrt(1 - z * z), A = from - to, B = (clamp(v, -12, 12) + k * A) / d;
  return { ms: Math.max(1, Math.log((Math.abs(A) + Math.abs(B)) / .002) / k * 1000), at: t => to + Math.exp(-k * t / 1000) * (A * Math.cos(d * t / 1000) + B * Math.sin(d * t / 1000)) };
}
/* The finger's speed as it lets go, in pixels a second. seen: [when, x] for each move. A finger that stopped first has none. */
export function speed(seen, now) {
  const n = seen.length - 1; if (n < 1 || now - seen[n][0] > 60) return 0; let i = n - 1; while (i > 0 && now - seen[i - 1][0] < 90) i--;
  return (seen[n][1] - seen[i][1]) / Math.max(1, seen[n][0] - seen[i][0]) * 1000;
}

/* Tells a press from a drag. kind: what is at a point. hold: a finger came down on it. grab, pull (pixels), drop (speed, and whether to go back). A move that starts up or down is left to the page, and one in from the left edge to the phone: there it means Back. */
export function follow(cv, { kind, hold, grab, pull, drop, tap }) {
  let p = null;
  cv.addEventListener("pointerdown", e => { if (e.button || !e.isPrimary) return; if (p) drop(0, true); p = { id: e.pointerId, x: e.clientX, y: e.clientY, k: kind(e.offsetX, e.offsetY), on: false, off: false, back: e.pointerType === "touch" && e.clientX < 22, seen: [[e.timeStamp, e.clientX]], at: [e.offsetX, e.offsetY] }; try { cv.setPointerCapture(p.id); } catch (x) { } hold(p.k); });
  cv.addEventListener("pointermove", e => {
    if (!p || p.off || e.pointerId !== p.id) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.seen.push([e.timeStamp, e.clientX]);
    if (!p.on) { if (Math.hypot(dx, dy) <= SLACK) return; if (!p.k || p.back && dx > 0 || Math.abs(dx) <= Math.abs(dy)) { p.off = true; drop(0, true); return; } p.on = true; grab(p.k); cv.style.cursor = "grabbing"; }
    pull(taken(dx));
  });
  const end = (e, lost) => { if (!p || e.pointerId !== p.id) return; const q = p; p = null; if (q.on) cv.style.cursor = ""; drop(q.on && !lost ? speed(q.seen, e.timeStamp) : 0, lost || !q.on); if (!q.on && !q.off && !lost) tap(...q.at); };
  cv.addEventListener("pointerup", e => end(e, false)); for (const t of ["pointercancel", "lostpointercapture"]) cv.addEventListener(t, e => end(e, true));      // after a normal end there is nothing left to end
}
