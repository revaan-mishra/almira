/* Fix by hand: a finger rubs out what is left of the background, brings back what the cut-out took away, or crops the photo first.
   Only what is in the photo is ever used; nothing is drawn. */
import { trimmed } from "./cut.js?v=52";

/* Where a photo of w by h lies in a space: its size and its corner. */
export function fitted(w, h, W, H) { const s = Math.min(W / w, H / h); return { s, x: (W - w * s) / 2, y: (H - h * s) / 2 }; }
/* The place on the photo under a place in the space. */
export const spot = (v, x, y) => [(x - v.x) / v.s, (y - v.y) / v.s];
/* Closer or further away, around the place x, y. base: the whole photo, which is as far as it goes. */
export function closer(v, by, x, y, base) { const s = Math.min(base.s * 8, Math.max(base.s, v.s * by)); if (s === base.s) return { ...base }; const [px, py] = spot(v, x, y); return { s, x: x - px * s, y: y - py * s }; }
/* The crop after its corner (nw, ne, sw or se) was brought to x, y. It stays on the photo and keeps at least LEAST on each side. */
const LEAST = 60, ROOM = 20;                                // ROOM: around the photo, so a finger can take the corners of the crop
export function cropTo(r, corner, x, y, W, H) {
  let l = r.x, t = r.y, R = r.x + r.w, B = r.y + r.h; if (corner[1] === "w") l = Math.max(0, Math.min(R - LEAST, x)); else R = Math.min(W, Math.max(l + LEAST, x)); if (corner[0] === "n") t = Math.max(0, Math.min(B - LEAST, y)); else B = Math.min(H, Math.max(t + LEAST, y)); return { x: l, y: t, w: R - l, h: B - t };
}

const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }, TELL = { rub: "Rub over what does not belong.", back: "Rub where a part is missing.", crop: "Drag the corners." }, NONE = "Nothing would be left. Bring some of it back.";
/* box: the window, with everything in it (see #fx in index.html). changed: told whenever it opens or closes.
   open({ photo, cut, x, y, again, done }): photo is the whole photo and cut the piece cut out of it, with its corner at x, y. again: a photo -> { canvas, x, y }, cut out by itself. done: told { photo, canvas, x, y, hand } once Rev is happy; hand: a finger had a part in it. */
export function makeFix(box, changed = () => { }) {
  const $ = q => box.querySelector(q), view = $("canvas"), pad = $(".pad"), g = view.getContext("2d"), corners = [...box.querySelectorAll(".dot")], size = $("input[type=range]"), msg = $("[aria-live]"); let F = null, raf = 0; const down = new Map();
  const paint = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); }, whole = () => ({ x: 0, y: 0, w: F.photo.width, h: F.photo.height }), brush = () => +size.value / F.v.s;
  function layout() { if (!F) return; const r = pad.getBoundingClientRect(), d = Math.min(3, window.devicePixelRatio || 1); view.width = Math.max(1, Math.round(r.width * d)); view.height = Math.max(1, Math.round(r.height * d)); F.d = d; F.base = fitted(F.photo.width, F.photo.height, Math.max(40, r.width - 2 * ROOM), Math.max(40, r.height - 2 * ROOM)); F.base.x += ROOM; F.base.y += ROOM; F.v = { ...F.base }; draw(); }
  function draw() {
    if (!F) return; const { v, d, photo, art, mode, rect } = F; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, view.width, view.height); g.setTransform(d * v.s, 0, 0, d * v.s, d * v.x, d * v.y); g.imageSmoothingQuality = "high";
    if (mode === "crop") { g.globalAlpha = .28; g.drawImage(photo, 0, 0); g.globalAlpha = 1; g.drawImage(photo, rect.x, rect.y, rect.w, rect.h, rect.x, rect.y, rect.w, rect.h); g.strokeStyle = "#28201e"; g.lineWidth = 1.5 / v.s; g.strokeRect(rect.x, rect.y, rect.w, rect.h); for (const b of corners) { const c = b.dataset.c; b.style.left = v.x + (rect.x + (c[1] === "w" ? 0 : rect.w)) * v.s + "px"; b.style.top = v.y + (rect.y + (c[0] === "n" ? 0 : rect.h)) * v.s + "px"; } return; }
    g.globalAlpha = mode === "back" ? .34 : .16; g.drawImage(photo, 0, 0); g.globalAlpha = 1; g.drawImage(art, 0, 0);
    if (F.at) { g.beginPath(); g.arc(F.at[0], F.at[1], brush() / 2, 0, 7); g.lineWidth = 3 / v.s; g.strokeStyle = "#fff"; g.stroke(); g.lineWidth = 1.4 / v.s; g.strokeStyle = "#28201e"; g.stroke(); }
  }
  /* A stroke, or the part of it from the i-th place on. */
  function rub(o, i = 1) { const a = F.art.getContext("2d"), p = o.to; a.globalCompositeOperation = o.back ? "source-over" : "destination-out"; a.strokeStyle = o.back ? a.createPattern(F.photo, "no-repeat") : "#000"; a.lineWidth = o.w; a.lineCap = a.lineJoin = "round"; a.beginPath(); a.moveTo(...p[Math.max(0, i - 1)]); for (let k = Math.max(1, i); k < p.length; k++) a.lineTo(...p[k]); if (p.length === 1) a.lineTo(p[0][0] + .01, p[0][1]); a.stroke(); a.globalCompositeOperation = "source-over"; }
  function base(photo, r) { F.photo = photo; F.cut = r; F.strokes = []; F.art = mk(photo.width, photo.height); F.art.getContext("2d").drawImage(r.canvas, r.x, r.y); F.rect = whole(); }
  const redo = () => { const s = F.strokes; F.art = mk(F.photo.width, F.photo.height); F.art.getContext("2d").drawImage(F.cut.canvas, F.cut.x, F.cut.y); for (const o of s) rub(o); };
  function buttons() { const [undo, fresh] = box.querySelectorAll(".fu button"); undo.disabled = !F.past.length; fresh.disabled = F.fresh; for (const r of box.querySelectorAll("input[type=radio]")) r.checked = r.value === F.mode; box.dataset.mode = F.mode; for (const b of corners) b.hidden = F.mode !== "crop"; $(".brush").classList.toggle("off", F.mode === "crop"); msg.textContent = TELL[F.mode]; msg.classList.remove("warn"); }
  const keep = () => { F.past.push({ photo: F.photo, cut: F.cut, strokes: [...F.strokes], hand: F.hand, fresh: F.fresh }); if (F.past.length > 60) F.past.shift(); };
  /* The crop counts once another tool is chosen, or at Done. The piece is then cut out again from what is left. */
  function cropped() { const r = F.rect, w = whole(); if (r.x < 1 && r.y < 1 && r.w > w.w - 1 && r.h > w.h - 1) return; keep(); const c = mk(Math.round(r.w), Math.round(r.h)); c.getContext("2d").drawImage(F.photo, r.x, r.y, r.w, r.h, 0, 0, c.width, c.height); base(c, F.again(c)); F.hand = false; F.fresh = false; F.changed = true; layout(); }
  function tool(m) { if (F.mode === "crop" && m !== "crop") cropped(); F.mode = m; F.at = null; F.rect = whole(); if (m === "crop") F.v = { ...F.base }; buttons(); draw(); }
  const at = e => { const r = pad.getBoundingClientRect(); return [e.clientX - r.x, e.clientY - r.y]; };
  pad.addEventListener("pointerdown", e => {
    if (!F || e.button || e.target.closest(".dot")) return; e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch (x) { } down.set(e.pointerId, at(e));
    if (down.size === 2) { if (F.now) { F.now = null; F.strokes.pop(); F.past.pop(); redo(); } F.at = null; buttons(); paint(); return; }      // a second finger: it was the start of a pinch and no stroke
    if (down.size > 2 || F.mode === "crop") return; const p = spot(F.v, ...at(e)); keep(); F.now = { back: F.mode === "back", w: brush(), to: [p] }; F.strokes.push(F.now); F.at = p; rub(F.now); F.hand = F.changed = true; F.fresh = false; buttons(); paint();
  });
  pad.addEventListener("pointermove", e => {
    if (!F) return; const p = at(e);
    if (down.size === 2 && down.has(e.pointerId)) { const [a, b] = [...down.values()], gap = Math.hypot(a[0] - b[0], a[1] - b[1]), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; down.set(e.pointerId, p); const [c, d] = [...down.values()], to = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2]; F.v = closer(F.v, Math.hypot(c[0] - d[0], c[1] - d[1]) / Math.max(1, gap), ...mid, F.base); if (F.v.s > F.base.s) { F.v.x += to[0] - mid[0]; F.v.y += to[1] - mid[1]; } paint(); return; }
    if (F.mode === "crop") return; if (F.now && down.has(e.pointerId)) { for (const q of e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]) F.now.to.push(spot(F.v, ...at(q))); rub(F.now, F.now.n || 1); F.now.n = F.now.to.length; F.at = F.now.to[F.now.to.length - 1]; paint(); } else if (e.pointerType === "mouse") { F.at = spot(F.v, ...p); paint(); }
  });
  for (const t of ["pointerup", "pointercancel"]) pad.addEventListener(t, e => { down.delete(e.pointerId); if (!F) return; if (F.now) F.now = null; if (e.pointerType !== "mouse") F.at = null; paint(); }); pad.addEventListener("pointerleave", () => { if (F && !F.now) { F.at = null; paint(); } });
  pad.addEventListener("wheel", e => { if (!F || F.mode === "crop") return; e.preventDefault(); F.v = closer(F.v, Math.exp(-e.deltaY * .003), ...at(e), F.base); paint(); }, { passive: false });
  for (const b of corners) { let on = false; const go = (x, y) => { F.rect = cropTo(F.rect, b.dataset.c, x, y, F.photo.width, F.photo.height); paint(); };
    b.addEventListener("pointerdown", e => { on = true; try { b.setPointerCapture(e.pointerId); } catch (x) { } e.stopPropagation(); e.preventDefault(); b.focus({ preventScroll: true }); }); b.addEventListener("pointermove", e => { if (on) go(...spot(F.v, ...at(e))); }); for (const t of ["pointerup", "pointercancel"]) b.addEventListener(t, () => { on = false; });
    b.addEventListener("keydown", e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); const c = b.dataset.c, r = F.rect, n = e.shiftKey ? 40 : 10; go((c[1] === "w" ? r.x : r.x + r.w) + d[0] * n, (c[0] === "n" ? r.y : r.y + r.h) + d[1] * n); }); }
  for (const r of box.querySelectorAll("input[type=radio]")) r.addEventListener("change", () => tool(r.value)); size.addEventListener("input", () => { F.at = spot(F.v, pad.clientWidth / 2, pad.clientHeight / 2); paint(); }); size.addEventListener("change", () => { F.at = null; paint(); });
  const [undo, fresh] = box.querySelectorAll(".fu button");
  undo.onclick = () => { const p = F.past.pop(); if (!p) return; const other = p.photo !== F.photo; F.photo = p.photo; F.cut = p.cut; F.strokes = p.strokes; F.hand = p.hand; F.fresh = p.fresh; F.rect = whole(); redo(); if (other) layout(); buttons(); paint(); };
  fresh.onclick = () => { keep(); base(F.photo, F.again(F.photo)); F.hand = false; F.fresh = F.changed = true; buttons(); paint(); };
  function close(ok) { if (!F) return; const f = F; if (ok) { if (f.mode === "crop") cropped(); if (f.changed) { const r = trimmed(f.art); if (!r) { tool("back"); msg.textContent = NONE; msg.classList.add("warn"); return; } F = null; end(); f.done({ photo: f.photo, ...r, hand: f.hand }); return; } } F = null; end(); if (f.left) f.left(); }
  const end = () => { down.clear(); box.hidden = true; changed(false); };
  $(".pri").onclick = () => close(true); $(".no").onclick = () => close(false); new ResizeObserver(() => { if (F) { const m = F.mode, r = F.rect; layout(); F.mode = m; F.rect = r; } }).observe(pad);
  /* Left with Escape or Back: work is not thrown away by a stray press. */
  const leave = () => { if (F && F.changed) { msg.textContent = "Press Done to keep this, or Cancel to leave it as it was."; msg.classList.add("warn"); } else close(false); };
  return { open(o) { F = { past: [], mode: "rub", changed: false, fresh: !o.hand, hand: !!o.hand, at: null, now: null, again: o.again, done: o.done, left: o.left }; base(o.photo, { canvas: o.cut, x: o.x, y: o.y }); box.hidden = false; changed(true); layout(); buttons(); $("input[type=radio]").focus({ preventScroll: true }); }, leave, get on() { return !!F; } };
}
