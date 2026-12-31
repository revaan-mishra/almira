/* Before you buy (window #th): something Rev is thinking of buying, seen with the clothes that are there. It says what there is and why, and never whether to buy it.
   What it says comes from think.js; the outfits come from the same place as everywhere else. */
import { closest, fits } from "./think.js?v=50";
import { KINDS } from "./style.js?v=50";

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }, NUM = ["no", "one", "two", "three", "four"];
const low = t => /^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t, PLACE = { top: "Top", bot: "Bottom", lay: "Layer", sho: "Shoes", one: "One-piece", ext: "Extra" }, kindOf = x => x.kind !== "other" && (KINDS[x.k] || {})[x.kind] ? KINDS[x.k][x.kind].n : PLACE[x.k];
/* "a hoodie", "an overshirt", "joggers" */
export const aKind = n => { const t = low(n); return /s$/.test(t) && !/(ss)$/.test(t) ? t : (/^[aeiou]/.test(t) ? "an " : "a ") + t; };
const THICK = ["knit", "sweat", "hoodie", "cardigan"], SPORTY = ["joggers", "leggings", "runners", "hoodie"];
/* Why two pieces do not go together, in words. it: the new piece, y: one of Rev's own, why: see fits in think.js. */
export function because(it, y, why) {
  if (why === "rule") return "You keep these apart"; if (why === "pattern") return "Two bold patterns"; if (why === "colour") return "Two strong colours"; if (why === "bulky") return it.k === "lay" || it.fit < y.fit ? "Too bulky to go under it" : "Too slim to go over it";
  if (why === "dressy") return SPORTY.includes(it.kind) ? "Too dressy for " + aKind(kindOf(it)) : "Too sporty for " + aKind(kindOf(it)); return THICK.includes(it.kind) && THICK.includes(y.kind) ? "Too thick to wear together" : "Hardly ever worn together";
}
export const tagText = price => price === undefined || price === null ? "" : price % 1 ? price.toFixed(2) : String(price);
/* The shop tag on its string. */
export function tag(price, how = "span") {
  const t = el(how, "tag"), s = tagText(price); t.innerHTML = '<svg viewBox="0 0 44 40" aria-hidden="true"><path d="M22 0C15 13 19 21 21 35M22 0c8 12 4 22 1 35"/></svg><span class="tc"><i></i></span>'; const c = t.querySelector(".tc"); c.append(s); c.classList.toggle("long", s.length > 4); t.setAttribute("aria-label", s ? "Price " + s : "No price"); return t;
}

/* app: wear(piece) -> what style.js knows of it, clothes() -> Rev's pieces that hang in the closet, mine(a, b), never(a, b), looks(id) -> [{ n, p: the pieces, say }], draw([pieces]) -> canvases, pic(piece), title(piece), price(id), edges(list) and edge(list): a row that goes on past the edge fades there. */
export function makeBuy(box, app) {
  const $ = q => box.querySelector(q), as = x => ({ ...app.wear(x), k: x.k });
  const row = (host, list, most = 40) => { host.textContent = ""; for (const x of list.slice(0, most)) { const li = el("li"); li.append(app.pic(x)); li.title = app.title(x); host.append(li); } };
  const goes = $("#thW"); app.edges(goes); goes.addEventListener("load", () => app.edge(goes), true);
  return {
    show(x) {
      const it = as(x), all = app.clothes(), by = new Map(all.map(y => [y.id, y])), wears = all.map(as), like = closest(it, wears), near = like.filter(l => l.near).length, r = fits(it, wears, { mine: app.mine, may: ([a, b]) => !app.never(a, b) }), im = $("#thP"), hold = $("#thG"), price = app.price(x.id);
      im.src = x.src; im.alt = ""; $("#thT").textContent = app.title(x); $("#thS").textContent = "Not yours yet." + (all.length && !like.length ? " You have nothing like it." : ""); hold.replaceWith(Object.assign(tag(price), { id: "thG" }));
      /* What is like it: the closest one large, and how many. */
      const k = $("#thK"); k.hidden = !like.length; k.textContent = ""; if (like.length) { const ul = el("ul"), p = el("p"), shown = near ? like.slice(0, near) : like.slice(0, 1); row(ul, shown.map(l => by.get(l.x.id)), 3); p.append(el("b", null, near ? "You have " + NUM[near] + " much like it" : "The closest you have"), el("span", null, shown.length === 1 ? app.title(by.get(shown[0].x.id)) : shown.slice(0, 2).map(l => app.title(by.get(l.x.id)).split(",")[0]).join(", ") + (shown.length > 2 ? " and more" : ""))); k.append(ul, p); }
      /* What it goes with, and what not, with the reason once for all it is true of. */
      $("#thGo").hidden = !r.of; $("#thWt").textContent = r.yes.length === r.of ? r.of === 1 ? "Goes with the one piece you can wear it with" : "Goes with all " + r.of + " clothes you can wear it with" : r.yes.length ? "Goes with " + r.yes.length + " of the " + r.of + " clothes you can wear it with" : "Goes with none of the " + r.of + " clothes you could wear it with"; row(goes, r.yes.map(y => by.get(y.id))); goes.hidden = !r.yes.length; goes.scrollLeft = 0; app.edge(goes);
      const no = $("#thN"), why = new Map(); no.textContent = ""; for (const [y, w] of r.no) { const t = because(it, y, w); if (!why.has(t)) why.set(t, []); why.get(t).push(by.get(y.id)); } no.hidden = !why.size; for (const [t, l] of [...why].sort((a, b) => b[1].length - a[1].length)) { const li = el("li"), ul = el("ul"); row(ul, l, 6); li.append(ul, el("span", null, t)); no.append(li); }
      const out = $("#thO"), box_ = $("#thOw"); out.textContent = ""; box_.hidden = false; for (let i = 0; i < 3; i++) out.append(el("li", "wait")); setTimeout(() => { if (box.hidden && im.src !== x.src) return; const l = app.looks(x.id), all = app.draw(l.map(o => o.p)); out.textContent = ""; box_.hidden = !l.length; l.forEach(({ n, say }, i) => { const li = el("li"), c = all[i]; c.setAttribute("role", "img"); c.setAttribute("aria-label", say); li.append(c, el("b", null, n)); out.append(li); }); }, 40);
    },
    /* The tag comes off. Resolves when it is gone. */
    snip(still) { const t = $("#thG"); if (still || !t.animate) return Promise.resolve(); const a = t.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(14px) rotate(9deg)", opacity: 1, offset: .25 }, { transform: "translate(18px,190px) rotate(64deg)", opacity: 0 }], { duration: 460, easing: "cubic-bezier(.5,0,.9,.6)", fill: "forwards" }); return a.finished.catch(() => { }).then(() => a.cancel()); }
  };
}
