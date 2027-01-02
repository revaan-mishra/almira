/* The calendar beside the outfit: a block of pages on the wall, one for every day. Press the page, or pull at it, and the next day is under it. A page that is pulled turns round the corner that still holds, comes loose along its holes and falls; let go too soon, it springs back.
   (How a page like that should behave was learned from two projects: alzoldik/dayleaf and dotruru/old-kazakh-calendar.) */

const clamp = (v, a, b) => v < a ? a : v > b ? b : v, el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
/* How far a page has come loose, from 0 to 1, and how it leans: dx, dy: how far the finger has gone. side: 1 when it is held on the right half, so the left corner holds on, -1 the other way. */
export function torn(dx, dy, side, width) {
  const far = Math.hypot(dx, dy), away = Math.max(0, dx * side * .8 + dy), loose = clamp(Math.max(away, far * .7) / (width * .86), 0, 1); return { loose, turn: side * 15 * (1 - (1 - loose) ** 1.7) };
}

/* face(n): what the page of n days from now says: { week, day, month, mark, say }. turned(n): that day is on top now. rip(): the sound of it. most: how many days on it goes. */
export function makeCalendar(host, { face, turned, rip, still, most = 7, spring, bounce }) {
  const block = host.firstElementChild, pad = block.firstElementChild, [word, back] = host.lastElementChild.children; let n = 0, top = null, next = null, held = null, busy = false;
  /* The page is seen to move first. Only then is the other outfit thought of, which takes a moment. */
  const tell = () => { const k = n; if (still) turned(k); else requestAnimationFrame(() => setTimeout(() => { if (n === k) turned(k); })); };
  function leaf(k) { const e = el("span", "leaf"), f = face(k); e.append(el("b", "week", f.week), el("b", "num", f.day), el("span", "month", f.month)); if (f.mark) e.append(el("i", "seal", f.mark)); e.dataset.mark = f.mark || ""; return e; }
  function words() { const f = face(n); block.setAttribute("aria-label", f.say + (n < most ? ". Turn the page" : "")); word.textContent = f.name; back.hidden = n < 1; host.classList.toggle("on", n > 0); }
  function show(k) { n = k; pad.textContent = ""; next = k < most ? leaf(k + 1) : null; top = leaf(k); if (next) pad.append(next); pad.append(top); words(); }
  /* The stamp on the day that is on top, when there is one to put on it or to take off. */
  function mark() { const f = face(n), had = top.dataset.mark; if (had === (f.mark || "")) return; const old = top.querySelector(".seal"); if (old) old.remove(); top.dataset.mark = f.mark || ""; if (f.mark) { const s = el("i", "seal", f.mark); top.append(s); if (!still) s.animate([{ transform: "rotate(-30deg) scale(2.4)", opacity: 0 }, { transform: "rotate(-7deg) scale(.9)", opacity: 1, offset: .55 }, { transform: "rotate(-7deg) scale(1)", opacity: 1 }], { duration: 380, delay: 180, easing: "cubic-bezier(.3,.6,.4,1)", fill: "backwards" }); } }
  /* Off with the page on top. from: how it leans already. fling: the speed of the finger. */
  function off(from, [vx, vy] = [0, 0], side = 1, quiet) {
    if (n >= most) { if (!still) top.animate([{ transform: "none" }, { transform: "rotate(3deg)" }, { transform: "none" }], { duration: 260, easing: "ease-out" }); return; } const old = top; n++; top = next; next = n < most ? leaf(n + 1) : null; if (next) pad.prepend(next); words(); rip();
    if (still) old.remove(); else { old.style.transformOrigin = side > 0 ? "0 0" : "100% 0"; const way = clamp(vx * 120, -130, 130) + side * 26, down = 560 + clamp(vy * 90, 0, 160); old.animate([...(from ? [{ transform: from, opacity: 1 }] : [{ transform: "none", opacity: 1, easing: "cubic-bezier(.5,0,.8,.6)" }, { transform: "translate(" + side * 2 + "px,3px) rotate(" + side * 15 + "deg)", opacity: 1, offset: .22 }]), { transform: "translate(" + way * .6 + "px," + down * .32 + "px) rotate(" + side * 34 + "deg)", opacity: 1, offset: .62, easing: "cubic-bezier(.4,.1,.9,.7)" }, { transform: "translate(" + way + "px," + down + "px) rotate(" + side * 62 + "deg)", opacity: .4 }], { duration: from ? 760 : 900, easing: "cubic-bezier(.3,.2,.7,.6)", fill: "forwards" }).onfinish = () => old.remove(); }
    if (!quiet) tell();
  }
  /* The pages come back up, the last one first, until today is on top again. */
  function home(quiet) {
    if (!n || busy) return; const from = n; n = 0; if (still) { show(0); } else { busy = true; const stay = [...pad.children]; for (let k = Math.min(from, 3) - 1, i = 0; k >= 0; k--, i++) { const e = leaf(k); pad.append(e); e.animate([{ transform: "translate(18px,220px) rotate(26deg)", opacity: 0 }, { opacity: 1, offset: .4 }, { transform: "none", opacity: 1 }], { duration: 420, delay: i * 90, easing: "cubic-bezier(.2,.8,.3,1)", fill: "backwards" }); } setTimeout(() => { busy = false; stay.forEach(e => e.remove()); show(0); }, 440 + Math.min(from, 3) * 90); words(); rip(.5); }
    if (!quiet) tell();
  }
  block.addEventListener("pointerdown", e => { if (e.button || busy || !e.isPrimary) return; const r = pad.getBoundingClientRect(); held = { id: e.pointerId, x: e.clientX, y: e.clientY, side: e.clientX > r.left + r.width / 2 ? 1 : -1, w: r.width, page: top, on: false, off: false, seen: [[e.timeStamp, e.clientX, e.clientY]] }; });
  block.addEventListener("pointermove", e => {
    if (!held || held.off || e.pointerId !== held.id) return; const dx = e.clientX - held.x, dy = e.clientY - held.y; if (!held.on) { if (Math.hypot(dx, dy) < 6) return; held.on = true; try { block.setPointerCapture(e.pointerId); } catch (x) { } } held.seen.push([e.timeStamp, e.clientX, e.clientY]); if (held.seen.length > 6) held.seen.shift();
    const { loose, turn } = torn(dx, dy, held.side, held.w), last = n >= most; held.page.style.transformOrigin = held.side > 0 ? "0 0" : "100% 0"; held.at = "translate(" + dx * .12 * loose + "px," + Math.max(0, dy) * .12 * loose + "px) rotate(" + turn * (last ? .25 : 1) + "deg)"; held.page.style.transform = held.at; if (loose >= 1 && !last) { held.off = true; const a = held.seen[0], b = held.seen[held.seen.length - 1], ms = Math.max(8, b[0] - a[0]); off(held.at, [(b[1] - a[1]) / ms, (b[2] - a[2]) / ms], held.side); }
  });
  const end = () => { const h = held; if (!h) return; setTimeout(() => { if (held === h) held = null; }, 0); if (h.on && !h.off) { const was = h.page.style.transform; h.page.style.transform = ""; if (!still) h.page.animate([{ transform: was }, { transform: "none" }], { duration: 520, easing: bounce }); } }; for (const t of ["pointerup", "pointercancel"]) block.addEventListener(t, end);
  block.onclick = () => { if (held && held.on || busy) return; if (n >= most) home(); else off(null, [0, 0], 1); }; back.onclick = () => { home(); block.focus({ preventScroll: true }); }; show(0);
  return { show, mark, next: quiet => off(null, [0, 0], 1, quiet), home, get n() { return n; } };
}
