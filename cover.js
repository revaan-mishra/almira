/* Today, from close by and from further off. Close by you look through an arch at one outfit. Swipe up and you step back, until the whole wardrobe is there. p says where you stand: 0 is close by, 1 is further off.
   It is one scene that stays where it is, and the page is scrolled under it, so the browser does the following, the slowing down and the stopping, as it does everywhere else on the phone. What is drawn from p is in the styles. (The idea of leaving it to the browser comes from viliket/pure-web-bottom-sheet.) */

const clamp = (v, a, b) => v < a ? a : v > b ? b : v, px = n => Math.round(n * 100) / 100 + "px";

/* ───────────── only numbers, so they can be tested without a page ───────────── */
/* The arch in a space of W by H: it stands on the right, with room for the names to its left (col) and a little to its right (edge). wide: as far away as the names may be. What is left over goes to both sides, so arch and names stay together in the middle. side: how far from the left the names begin. */
export function archIn({ W, H, col, edge = 0, wide = 264 }) {
  const w = Math.max(Math.min(W - col - edge, H * .58), Math.min(W - edge, W * .46)), over = Math.max(0, W - edge - w - wide), x = W - edge - w - over / 2; return { x, w, h: H, side: over / 2, rx: w / 2, ry: Math.min(w * .5, H * .3) };
}
/* How near the outfit comes, and where the wardrobe has to move for that: as large as fits between the top of the arch and its floor, and never wider than the arch. y: how far down the arch begins.
   room: rail and floor say how far down they are in the wardrobe, mid where the outfit hangs, half how far it reaches to a side. */
export function closeUp({ x, w, h }, { rail, floor, mid, half }, y = 0) {
  const above = clamp(h * .078, 26, 64), below = clamp(h * .05, 16, 44), z = Math.min((h - above - below) / (floor - rail), (w - 28) / (2 * half)); return { z, x: x + w / 2 - z * mid, y: y + h - below - z * floor };
}
/* Names under each other, each as near as can be to the piece it belongs to. list: { at: where the line under it would like to be, h: how high it is }, from the top down. Gives the lines. */
export function spread(list, { from, to, gap }) {
  const y = []; list.forEach((q, i) => { y[i] = Math.max(q.at, i ? y[i - 1] + gap + q.h : from + q.h); });
  for (let i = list.length - 1, low = to; i >= 0; i--) { y[i] = Math.min(y[i], low); low = y[i] - list[i].h - gap; } list.forEach((q, i) => { y[i] = Math.max(y[i], i ? y[i - 1] + gap + q.h : from + q.h); }); return y;
}
/* A thread that runs along under a name, from x0 to x1 at the height y, and on to the piece at [a, b], sagging a little on the way. On its way up it goes past all of the name first. */
export function threadTo(x0, x1, y, [a, b]) {
  const n = v => Math.round(v * 10) / 10, far = a - x1, sag = clamp(Math.abs(far) * .13, 3, 16); return "M" + n(x0) + " " + n(y) + "C" + n(x0 + (x1 - x0) * .36) + " " + n(y + 1.8) + " " + n(x1 - Math.min(24, (x1 - x0) * .4)) + " " + n(y - 1.2) + " " + n(x1) + " " + n(y) + "S" + n(a - far * .4) + " " + n(b + sag) + " " + n(a) + " " + n(b);
}

/* ───────────── on the screen ───────────── */
/* ui: today (what scrolls), scene, stage, names (the list), threads (the picture they are drawn in), calendar (what stands over the names). moved(p): it changed. rested(near): it stands still, close by or not. open(id): a name was pressed. */
export function makeCover({ today, scene, stage, names, threads, calendar, still, moved, rested, open }) {
  let p = 0, run = 0, far = 0, quiet = 0, arch = null, zoom = { z: 1, x: 0, y: 0 }, tied = { key: "", list: [] }, asked = 0;
  const parts = [...scene.querySelectorAll("[data-p]")], set = (k, v) => scene.style.setProperty(k, v), on = () => !today.hidden && today.clientHeight > 0;

  /* ── where you stand ── */
  function look() { const q = far ? clamp(today.scrollTop / far, 0, 1) : 0; if (Math.abs(q - p) < .0005) return; p = q; const v = p.toFixed(4); for (const e of parts) e.style.setProperty("--p", v); scene.classList.toggle("far", p > .5); moved(p); }
  function stopped() { clearTimeout(quiet); scene.classList.remove("going"); const near = p < .5; for (const e of scene.querySelectorAll("[data-near]")) e.inert = !near; for (const e of scene.querySelectorAll("[data-far]")) e.inert = near; rested(near); }
  today.addEventListener("scroll", () => { scene.classList.add("going"); look(); clearTimeout(quiet); quiet = setTimeout(stopped, 110); }, { passive: true });
  const let_ = () => { if (!run) return; cancelAnimationFrame(run); run = 0; today.style.scrollSnapType = ""; }; for (const t of ["pointerdown", "touchstart"]) today.addEventListener(t, let_, { passive: true });
  /* Walks there. now: be there at once. */
  function to(q, now) {
    let_(); const goal = q * far, from = today.scrollTop; if (Math.abs(goal - from) < 1) { look(); stopped(); return; } if (still || now || !on()) { today.style.scrollSnapType = "none"; today.scrollTop = goal; look(); today.style.scrollSnapType = ""; stopped(); return; }
    today.style.scrollSnapType = "none"; let t0 = 0; const ms = 560, step = t => { t0 ||= t; const u = Math.min(1, (t - t0) / ms), e = u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2; today.scrollTop = from + (goal - from) * e; look(); if (u < 1) run = requestAnimationFrame(step); else { run = 0; today.style.scrollSnapType = ""; stopped(); } }; run = requestAnimationFrame(step);
  }
  /* A mouse wheel takes one step at a time, whatever it is made of: a notch, or the long tail of a trackpad. */
  let wheeled = 0; today.addEventListener("wheel", e => {
    if (e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return; for (let n = e.target; n && n !== today; n = n.parentElement) if (n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY)) return;
    e.preventDefault(); const now = performance.now(), fresh = now - wheeled > 180; wheeled = now; if (fresh && !run && Math.abs(e.deltaY) > 3) to(e.deltaY > 0 ? 1 : 0);
  }, { passive: false });

  /* ── how it is laid out ── */
  /* Before the wardrobe is measured: how large it is from further off. low: how much of the sheet comes up (rise), and how far it lies over the wardrobe (lap). */
  function measure({ rise = 0, lap = 0 }) { far = Math.round(clamp(today.clientHeight * .4, 150, 300)); today.style.setProperty("--run", far + "px"); set("--sw", stage.clientWidth + "px"); set("--sh", stage.clientHeight - rise - lap + "px"); }
  /* And after: the arch, and how near the outfit comes in it. hang: where it hangs (see closeUp). cover: how much of the foot of the wardrobe lies under the sheet. foot: how far the arch goes on below it, to stand on the edge of the page. */
  function fit(hang, { col, edge, top, cover = 0, foot = 0 }) {
    const W = stage.clientWidth, H = stage.clientHeight - top - cover; if (W < 40 || H < 40) return; arch = archIn({ W, H, col, edge }); zoom = closeUp(arch, hang, top);
    for (const [k, v] of [["--fx", px(arch.x)], ["--fe", px(W - arch.x - arch.w)], ["--fy", px(top)], ["--fb", px(-foot)], ["--rx", px(arch.rx)], ["--ry", px(arch.ry)], ["--z", zoom.z.toFixed(4)], ["--tx", px(zoom.x)], ["--ty", px(zoom.y)]]) set(k, v);
    /* The cord hangs from the arch itself, close by: under the wood, a little in from its right side, where the curve is that high. */
    const at = Math.min(arch.w * .2, 64), x = arch.x + arch.w - at, rim = 8, u = (arch.rx - at) / (arch.rx - rim); set("--cx", px(x)); set("--cy", px(top + rim + (arch.ry - rim) * (1 - Math.sqrt(1 - u * u)))); if (scene.classList.contains("tied")) tie(tied.list);
  }

  /* ── the names, and their threads ── */
  /* list: { id, name, x, y, low }: where on the wardrobe the thread of a piece is sewn on, and whether it stands on the floor. Names that are already there are only put in their places again. */
  function tie(list) {
    tied.list = list; cancelAnimationFrame(asked); if (!arch || !on()) return; const key = JSON.stringify(list.map(q => [q.id, q.name])), fresh = key !== tied.key, sewn = !fresh && scene.classList.contains("tied"); tied.key = key;
    if (fresh) {
      names.textContent = threads.textContent = ""; for (const q of list) { const li = document.createElement("li"), b = document.createElement("button"), t = document.createElement("span"), g = document.createElementNS("http://www.w3.org/2000/svg", "g"); b.type = "button"; b.dataset.id = b.dataset.f = q.id; t.textContent = q.name; b.setAttribute("aria-label", "About " + q.name.replace(/\u2060/g, "")); b.onclick = () => open(q.id, b); b.append(t); li.append(b); names.append(li); g.innerHTML = '<path class="under" pathLength="1"/><path pathLength="1"/><circle r="3.6"/>'; threads.append(g); }
    }
    if (!list.length) return; const box = scene.getBoundingClientRect(), col = names.getBoundingClientRect(), under = calendar.getBoundingClientRect().bottom, left = names.parentNode.offsetLeft, shift = col.left - box.left - left, origin = [stage.offsetLeft, stage.offsetTop];
    const goal = list.map(q => [origin[0] + zoom.x + zoom.z * q.x, origin[1] + zoom.y + zoom.z * q.y]), items = [...names.children], lines = [...threads.children], size = items.map(li => { const r = document.createRange(); r.selectNodeContents(li.firstChild.firstChild); const all = [...r.getClientRects()].map(q => q.right - box.left - shift); return { h: li.offsetHeight, end: all.length ? all[all.length - 1] : left, wide: Math.max(left, ...all) }; });
    /* On a small screen not every name may fit. The last ones in the list stay away then. */
    const low = parseFloat(getComputedStyle(scene).getPropertyValue("--s0")) || 0, from = under - box.top + 16, to = scene.clientHeight - low - 14, gap = 10; let n = list.length; while (n > 1 && size.slice(0, n).reduce((a, q) => a + q.h + gap, -gap) > to - from) n--; items.forEach((li, i) => { li.hidden = i >= n; lines[i].style.display = i >= n ? "none" : ""; });
    const down = i => goal[i][1] + (list[i].low ? 24 : 0), order = goal.map((g, i) => i).slice(0, n).sort((a, b) => down(a) - down(b)), y = spread(order.map(i => ({ at: down(i) - 4, h: size[i].h })), { from, to, gap });
    order.forEach((i, n) => { const li = items[i], g = lines[i], [a, b] = goal[i]; li.style.top = y[n] - size[i].h - (col.top - box.top) + "px"; li.style.setProperty("--n", n); g.style.setProperty("--n", n); const d = threadTo(left, (b < y[n] - 8 ? size[i].wide : size[i].end) + 3, y[n], [a, b]); for (const e of g.querySelectorAll("path")) e.setAttribute("d", d); g.lastChild.setAttribute("cx", a.toFixed(1)); g.lastChild.setAttribute("cy", b.toFixed(1)); });
    threads.setAttribute("viewBox", "0 0 " + scene.clientWidth + " " + scene.clientHeight); if (!sewn) { scene.classList.remove("sewing"); void scene.offsetWidth; scene.classList.add("sewing"); } scene.classList.add("tied");
  }
  /* The threads come loose at once when the outfit goes. */
  const loose = () => { scene.classList.remove("tied", "sewing"); };
  return { get p() { return p; }, get scale() { return 1 + (zoom.z - 1) * (1 - p); }, get zoom() { return zoom; }, get arch() { return arch; }, get walking() { return !!run; }, to, measure, fit, tie, loose, look, stopped };
}
