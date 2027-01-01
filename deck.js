/* The deck in Ideas: outfits on cards, one on top of the other. Flicked to the left a card is gone, flicked to the right it is kept, and pressed it goes on. */
const el = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
/* host: where the cards lie. app: draw(o) -> what is on the card, say(o) -> it in words, kept(o) and gone(o): it was flicked away, tap(o, card), out(): that was the last one, moved(o): which one is on top now. */
export function makeDeck(host, app, still) {
  const SEEN = 3, FAR = 92, FAST = .45; let list = [], i = 0, cards = [], at = null;
  const place = () => cards.forEach((c, n) => { c.style.setProperty("--d", n); c.inert = n > 0; c.setAttribute("aria-hidden", n > 0); });
  function fill() { while (cards.length < SEEN && i + cards.length < list.length) { const o = list[i + cards.length], c = el("button", "card"); c.type = "button"; c.setAttribute("aria-label", "Put on: " + app.say(o)); host.prepend(c); c.append(...app.draw(o)); c.insertAdjacentHTML("beforeend", '<span class="stamp yes">Keep</span><span class="stamp no">Next</span>'); c.onclick = () => { if (!at || !at.moved) app.tap(o, c); }; cards.push(c); } place(); app.moved(list[i], i, list.length); }
  /* dir: 1 keeps the one on top, -1 lets it go. from: where the finger left it. */
  function go(dir, from = [0, 0]) {
    const c = cards.shift(), o = list[i]; if (!c) return; i++; (dir > 0 ? app.kept : app.gone)(o); const end = () => c.remove(); c.style.pointerEvents = "none";
    if (still) end(); else c.animate([{ transform: "translate(" + from[0] + "px," + from[1] + "px) rotate(" + from[0] / 18 + "deg)", opacity: 1 }, { transform: "translate(" + dir * (innerWidth * .6 + 160) + "px," + (from[1] * 2 - 40) + "px) rotate(" + dir * 26 + "deg)", opacity: 0 }], { duration: 380, easing: "cubic-bezier(.3,.5,.6,1)", fill: "forwards" }).onfinish = end;
    if (i >= list.length) app.out(); else fill();
  }
  const top = e => cards[0] && cards[0].contains(e.target) ? cards[0] : null, lean = (c, x, y) => { c.style.transition = "none"; c.style.transform = "translate(" + x + "px," + y + "px) rotate(" + x / 18 + "deg)"; c.style.setProperty("--yes", Math.max(0, Math.min(1, x / FAR))); c.style.setProperty("--no", Math.max(0, Math.min(1, -x / FAR))); }, rest = c => { for (const p of ["transition", "transform", "--yes", "--no"]) c.style.removeProperty(p); };
  host.addEventListener("pointerdown", e => { const c = top(e); if (!c || e.button) return; at = { c, x: e.clientX, y: e.clientY, t: performance.now(), moved: false }; });
  host.addEventListener("pointermove", e => { if (!at || at.over) return; const x = e.clientX - at.x, y = e.clientY - at.y; if (!at.moved && Math.hypot(x, y) < 8) return; if (!at.moved) { at.moved = true; try { at.c.setPointerCapture(e.pointerId); } catch (err) { } } lean(at.c, x, y * .35); });
  const end = e => { if (!at || at.over) return; const { c, t } = at, x = e.clientX - at.x, y = (e.clientY - at.y) * .35, was = at; at.over = true; setTimeout(() => { if (at === was) at = null; }, 0); if (!was.moved) return; const fast = Math.abs(x) / (performance.now() - t); rest(c); if (e.type === "pointerup" && (Math.abs(x) > FAR || Math.abs(x) > 24 && fast > FAST)) go(Math.sign(x), [x, y]); };
  host.addEventListener("pointerup", end); host.addEventListener("pointercancel", end);
  return { set(l) { list = l; i = 0; cards = []; host.textContent = ""; if (l.length) fill(); }, go, get now() { return list[i]; }, get card() { return cards[0]; } };
}
