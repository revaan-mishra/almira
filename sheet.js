/* Windows. On a phone each one is a sheet that rises from the bottom edge and can be pulled down to close.
   The pulling is the browser's own scrolling: the window is a scroller with two stops, an empty one (shut) and the sheet (open).
   The look and the rise are at the end of the styles in index.html. An open window is one without `hidden`, as everywhere else in Almira. */
const phone = matchMedia("(max-width:1023px)"), still = matchMedia("(prefers-reduced-motion:reduce)"), finger = matchMedia("(pointer:coarse)").matches;

/* windows: the id of each window with the function that closes it. That function may refuse, by leaving the window open. */
export function sheets(windows) { for (const id in windows) wire(document.getElementById(id), windows[id]); }

/* What has the focus when a window opens. With a finger that is the heading, so the keyboard stays down until the field is pressed. */
export function begin(field, pick) {
  const h = finger && field.closest(".dbox").querySelector("h2"); if (h) h.tabIndex = -1;
  (h || field).focus({ preventScroll: true }); if (!h && pick) field.select();
}

function wire(box, close) {
  const card = box.querySelector(".dbox"), grip = document.createElement("i"); grip.className = "grip"; box.prepend(grip);      // the grip lies over the top of the sheet, so pulling there moves the sheet even when what is in it has been scrolled
  let keys = 0, low = false, open = true, held = false, back = false, beside = false;      // keys: height of the on-screen keyboard. low: it was opened as a sheet. open: the sheet is all the way up. held: a finger is on it. back: it was refused and is on its way up
  const asSheet = () => low && phone.matches && !box.hidden, rise = () => { open = true; box.scrollTop = card.offsetHeight; };

  /* Brings something inside the sheet into view, clear of the grip and of the buttons that stay at the bottom. */
  function show(e) {
    const a = e.getBoundingClientRect(), b = card.getBoundingClientRect(), foot = card.querySelector(".dbtn"), floor = b.top + card.clientHeight - (foot ? foot.offsetHeight : 0) - 8, high = b.top + 32;
    if (a.bottom > floor) card.scrollTop += a.bottom - floor; else if (a.top < high) card.scrollTop -= high - a.top;
  }
  function shut() {
    const down = asSheet() && box.scrollTop < 8; if (down) box.classList.add("down"); close();
    if (box.hidden) { if (down) { void box.offsetHeight; box.classList.remove("down"); } return; }      // already out of sight, so there is nothing left to slide away
    box.classList.remove("down"); const why = card.querySelector("[aria-live]"); if (why && why.textContent) show(why);
    if (down) { back = true; box.scrollTo({ top: card.offsetHeight, behavior: still.matches ? "instant" : "smooth" }); }
  }
  function moved() {
    if (!asSheet()) return; const h = card.offsetHeight, y = box.scrollTop; open = y > h - 4; if (y >= 8) back = false;
    box.style.setProperty("--pull", Math.max(0, Math.min(1, y / h)).toFixed(3)); if (y < 8 && !held && !back) shut();
  }
  box.addEventListener("scroll", moved, { passive: true });
  box.addEventListener("touchstart", () => { held = true; }, { passive: true });
  for (const t of ["touchend", "touchcancel"]) box.addEventListener(t, e => { held = e.touches.length > 0; if (!held) { back = false; moved(); } }, { passive: true });
  /* With a keyboard, Up at the top of the sheet would scroll it shut. */
  box.addEventListener("keydown", e => { if (asSheet() && /^(ArrowUp|PageUp|Home)$/.test(e.key) && card.scrollTop <= 0 && !/^(text|radio|range)$/.test(e.target.type)) e.preventDefault(); });

  /* A press beside the window closes it when it began there too, and on the click, so nothing behind gets the same press. */
  box.addEventListener("pointerdown", e => { beside = e.target === box; });
  box.addEventListener("click", e => { if (beside && e.target === box) shut(); beside = false; });

  /* The keyboard covers the page without changing its size, so the sheet is lifted by the part that is covered. */
  function lift(slide) {
    const v = window.visualViewport; if (!v || box.hidden) return; const hides = v.scale > 1.05 ? 0 : Math.round(box.offsetHeight - v.offsetTop - v.height), k = hides > 40 ? hides : 0, was = card.getBoundingClientRect().top;
    box.style.setProperty("--over", (k ? Math.round(v.offsetTop) : 0) + "px"); if (k !== keys) { const up = open; keys = k; box.style.setProperty("--keys", k + "px"); if (up) rise(); }
    const by = was - card.getBoundingClientRect().top; if (slide && asSheet() && !still.matches && Math.abs(by) > 2) card.animate([{ translate: "0 " + by + "px" }, { translate: "none" }], { duration: 250, easing: "cubic-bezier(.32,.72,0,1)" });
    if (k && card.contains(document.activeElement)) show(document.activeElement);
  }
  if (window.visualViewport) for (const t of ["resize", "scroll"]) visualViewport.addEventListener(t, () => lift(true));
  box.addEventListener("focusin", e => { if (keys) show(e.target); });

  const opened = () => { if (box.hidden) return; held = back = false; box.style.removeProperty("--pull"); lift(); card.scrollTop = 0; low = phone.matches; if (low) rise(); };
  new MutationObserver(opened).observe(box, { attributeFilter: ["hidden"] }); phone.addEventListener("change", opened);
  new ResizeObserver(() => { if (asSheet() && open) rise(); }).observe(card);      // what is in it grew or shrank
}
