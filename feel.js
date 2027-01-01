/* How things feel under a finger: what flies, slides, sways and bursts. None of it is needed to use Almira, and all of it stays away when the phone asks for less motion.
   The springs are those of a weight on a spring, worked out once and written as a curve (the same two are in the styles). */
const can = CSS.supports("transition-timing-function", "linear(0,1)");
export const SPRING = can ? "linear(0,0.068,0.227,0.421,0.612,0.776,0.905,0.994,1.049,1.077,1.083,1.077,1.063,1.047,1.031,1.018,1.007,1,0.996,0.994,0.993,0.994,1)" : "cubic-bezier(.3,1.3,.5,1)", BOUNCE = can ? "linear(0,0.098,0.336,0.628,0.904,1.118,1.248,1.293,1.271,1.205,1.12,1.037,0.972,0.931,0.914,0.919,0.937,0.962,0.986,1.006,1.019,1.025,1.024,1.019,1.012,1.005,0.999,0.995,0.993,0.993,0.994,0.996,0.998,1,1)" : "cubic-bezier(.3,1.6,.5,1)";

export function makeFeel({ still }) {
  /* A chosen mark goes from the one that had it to the one that has it now. from: where the last one was. */
  function slide(from, to) { if (still || !from || !to) return; const b = to.getBoundingClientRect(); if (!b.width || !from.width || from.left === b.left && from.top === b.top) return; to.animate([{ transform: "translate(" + (from.left + from.width / 2 - b.left - b.width / 2) + "px," + (from.top - b.top) + "px) scaleX(" + from.width / b.width + ")", opacity: 1 }, { transform: "none", opacity: 1 }], { duration: 480, easing: SPRING, pseudoElement: "::before" }); }
  const was = new WeakMap(), marked = seg => { const i = seg.querySelector("input:checked"), e = i ? i.nextElementSibling : seg.querySelector(":scope>[aria-pressed=true]"); return e && e.getBoundingClientRect(); };
  for (const t of ["pointerdown", "keydown"]) document.addEventListener(t, e => { const s = e.target.closest && e.target.closest(".seg"); if (s) was.set(s, marked(s)); }, true);
  document.addEventListener("change", e => { const s = e.target.closest(".seg"); if (s && e.target.type === "radio") slide(was.get(s), e.target.nextElementSibling); });
  document.addEventListener("click", e => { const b = e.target.closest(".seg>button"); if (b && b.isConnected && b.getAttribute("aria-pressed") === "true") slide(was.get(b.parentNode), b); });

  /* A few petals of the flower on the doors, from the middle of e. */
  function burst(e, n = 14) {
    if (still || !e) return; const r = e.getBoundingClientRect ? e.getBoundingClientRect() : e, host = document.createElement("div"); host.className = "petals"; host.style.left = r.left + r.width / 2 + "px"; host.style.top = r.top + r.height / 2 + "px"; document.body.append(host);
    for (let i = 0; i < n; i++) { const p = document.createElement("i"), a = i / n * 2 * Math.PI + Math.random() * .4, far = 48 + Math.random() * 64, x = Math.cos(a) * far, y = Math.sin(a) * far - 24, turn = Math.random() * 540 - 270; host.append(p); p.animate([{ transform: "translate(0,0) rotate(0) scale(.2)", opacity: 1 }, { transform: "translate(" + x + "px," + y + "px) rotate(" + turn * .7 + "deg) scale(1)", opacity: 1, offset: .45, easing: "cubic-bezier(.4,0,.9,.6)" }, { transform: "translate(" + x * 1.15 + "px," + (y + 72) + "px) rotate(" + turn + "deg) scale(.7)", opacity: 0 }], { duration: 900 + Math.random() * 300, easing: "cubic-bezier(.1,.8,.3,1)", fill: "both" }); }
    setTimeout(() => host.remove(), 1300);
  }

  /* A picture is carried from where it was pressed to where it opens. The place it goes to may still be moving, so it is looked up again in every frame. */
  function carry(from, img) {
    if (still || !from || !from.width || !img) return; const g = new Image(), t0 = performance.now(), ms = 440; g.src = img.src; g.className = "carried"; document.body.append(g); img.style.visibility = "hidden"; const ease = u => 1 - (1 - u) ** 3, mix = (a, b, u) => a + (b - a) * u;
    (function frame(now) { const u = Math.min(1, Math.max(0, (now - t0) / ms)), e = ease(u), b = img.getBoundingClientRect(), off = !img.isConnected || !b.width; if (u >= 1 || off) { g.remove(); img.style.visibility = ""; return; } const w = mix(from.width, b.width, e), h = mix(from.height, b.height, e); g.style.width = w + "px"; g.style.height = h + "px"; g.style.transform = "translate(" + mix(from.left, b.left, e) + "px," + (mix(from.top, b.top, e) - Math.sin(u * Math.PI) * 28) + "px) rotate(" + Math.sin(u * Math.PI) * -5 + "deg)"; requestAnimationFrame(frame); })(t0);
  }

  /* Clothes on a rail swing when the rail is moved. view: what scrolls, host: gets --sway, in degrees. */
  function sway(view, host) {
    if (still) return; let a = 0, v = 0, last = view.scrollTop, on = false, then = 0; const frame = now => { const dt = Math.min(.032, (now - then) / 1000); then = now; v += (-130 * a - 5.5 * v) * dt; a += v * dt; if (Math.abs(a) < .05 && Math.abs(v) < .5) { a = v = 0; on = false; host.style.removeProperty("--sway"); return; } host.style.setProperty("--sway", a.toFixed(2) + "deg"); requestAnimationFrame(frame); };
    const push = by => { v = Math.max(-90, Math.min(90, v + by)); if (!on) { on = true; then = performance.now(); requestAnimationFrame(frame); } };
    view.addEventListener("scroll", () => { const d = view.scrollTop - last; last = view.scrollTop; if (Math.abs(d) < 400) push(d * .9); }, { passive: true }); return push;
  }

  /* Things that change their place go there, instead of being there. list(): the things, each with an id. change(): moves them, or makes them anew. */
  function rearrange(list, change) {
    const old = new Map(still ? [] : list().map(e => [e.dataset.id, e.getBoundingClientRect()]).filter(([, r]) => r.bottom > -200 && r.top < innerHeight + 200)); change(); if (!old.size) return;
    for (const e of list()) { const a = old.get(e.dataset.id), b = a && e.getBoundingClientRect(); if (b && b.width && b.top < innerHeight + 400) e.animate([{ transform: "translate(" + (a.left - b.left) + "px," + (a.top - b.top) + "px) scale(" + a.width / b.width + ")", transformOrigin: "0 0" }, { transform: "none", transformOrigin: "0 0" }], { duration: 560, easing: SPRING }); }
  }

  /* A message can be flicked away: up or to a side. gone(): it is. held(yes): a finger is on it. */
  function flick(e, gone, held) {
    let at = null; e.addEventListener("pointerdown", ev => { if (ev.target.closest("button")) return; at = { x: ev.clientX, y: ev.clientY, t: performance.now() }; e.setPointerCapture(ev.pointerId); held(true); });
    const move = ev => { const x = ev.clientX - at.x, y = ev.clientY - at.y; return Math.abs(x) > Math.abs(y) ? [x, 0] : [0, y > 0 ? y / (2 + y / 40) : y]; }; e.addEventListener("pointermove", ev => { if (at) { const [x, y] = move(ev); e.style.translate = x + "px " + y + "px"; e.style.transition = "none"; } });
    const end = ev => { if (!at) return; const [x, y] = move(ev), far = Math.abs(x) || -y, fast = far / (performance.now() - at.t); at = null; held(false); e.style.transition = ""; if (ev.type === "pointerup" && (far > 45 || far > 12 && fast > .11)) { const d = x ? [Math.sign(x) * 120, 0] : [0, -120]; if (still) { e.style.translate = ""; gone(); return; } e.animate([{ translate: x + "px " + y + "px", opacity: 1 }, { translate: x + d[0] + "px " + (y + d[1]) + "px", opacity: 0 }], { duration: 200, easing: "ease-out" }).onfinish = () => { e.style.translate = ""; gone(); }; } else e.style.translate = ""; };
    e.addEventListener("pointerup", end); e.addEventListener("pointercancel", end);
  }

  /* An iPhone lets a web page tick under the finger only when the finger itself turns a switch. So on an iPhone an unseen switch lies under the few buttons that matter; what it does is stopped there. (Worked out by the ios-haptics project.) */
  const apple = /iP(hone|ad|od)/.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  function tap(b) { if (!apple || !b || b.querySelector(".tap")) return; const l = document.createElement("label"), i = document.createElement("input"); l.className = "tap"; l.setAttribute("aria-hidden", "true"); i.type = "checkbox"; i.tabIndex = -1; i.setAttribute("switch", ""); i.addEventListener("click", e => e.stopPropagation()); l.append(i); b.append(l); }
  return { slide, burst, carry, sway, rearrange, flick, tap };
}
