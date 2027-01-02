/* Pack for a trip (screen #vTrip): first what the days are for, then a case with few clothes and an outfit for every day. What goes in is thought out in pack.js. */
import { pack, swap } from "./pack.js?v=53";

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }, MOST = 31, OK = '<svg class="in_" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12"/><path d="M7 12.500l3.500 3.500L17 9"/></svg>';
const NUM = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"], word = n => NUM[n] || String(n), up = t => t[0].toUpperCase() + t.slice(1), some = (n, w) => word(n) + " " + w + (n === 1 ? "" : "s");
/* A day of a trip is kept as { v: occasion, o: outfit }; pack.js speaks of places on the pegs. */
const kept = d => ({ v: d.v, o: d.lay || d.sho ? [d.top, d.bot || d.top, d.lay ? [[d.lay, d.open]] : [], d.sho] : [d.top, d.bot || d.top] }), open_ = ({ v, o: [t, b, l = [], s = null] }) => ({ v, top: t, bot: b === t ? null : b, lay: l[0] ? l[0][0] : null, open: !!(l[0] && l[0][1]), sho: s });
const idsOf = d => [...new Set([d.o[0], d.o[1], ...(d.o[2] || []).map(x => x[0]), d.o[3]])].filter(Boolean);
export const bagOf = trip => [...new Set(trip.days.flatMap(idsOf))];

/* Where everything lies in a case that is wide pixels wide inside: { U, high, at: [{ id, x, y, w, h }] }. Every piece at its true size next to the others, as large as leaves the case no higher than most, but never smaller than least.
   over: tops, dresses and layers, low: bottoms, sho: shoes, each { id, w, h } in units. Shoes lie two above each other beside the bottoms. */
export function lieDown({ over, low, sho }, { wide, most, least, gap = 10 }) {
  const stacks = []; for (let i = 0; i < sho.length; i += 2) stacks.push(sho.slice(i, i + 2)); const under = [...low.map(p => [p]), ...stacks], w = b => Math.max(...b.map(p => p.w)), h = (b, U) => b.reduce((n, p) => n + p.h * U, 0) + (b.length - 1) * gap * 1.6;
  /* As few rows as fit, with as many in each as in the others. */
  const rows = (blocks, U) => { if (!blocks.length) return []; for (let n = 1; n <= blocks.length; n++) { const r = []; let i = 0; for (let k = 0; k < n; k++) { const m = Math.ceil((blocks.length - i) / (n - k)); r.push(blocks.slice(i, i + m)); i += m; } if (n === blocks.length || r.every(l => l.reduce((s, b) => s + w(b) * U, 0) + gap * (l.length + 1) <= wide)) return r; } };
  const all = U => [...rows(over.map(p => [p]), U), ...rows(under, U)], high = (R, U) => R.reduce((s, l) => s + Math.max(...l.map(b => h(b, U))), 0) + gap * 1.4 * (R.length + 1);
  let U = least; const widest = Math.max(...over.map(p => p.w), ...under.map(w)); for (let t = Math.floor((wide - 2 * gap) / widest); t > least; t -= 2) if (high(all(t), t) <= most) { U = t; break; } U = Math.min(U, (wide - 2 * gap) / widest);
  const R = all(U), full = high(R, U), at = []; let y = gap * 1.4; for (const l of R) { const tall = Math.max(...l.map(b => h(b, U))), space = (wide - l.reduce((s, b) => s + w(b) * U, 0)) / (l.length + 1); let x = space; for (const b of l) { const free = (tall - b.reduce((n, p) => n + p.h * U, 0)) / (b.length + 1); let v = y + free; for (const p of b) { at.push({ id: p.id, x: x + (w(b) - p.w) * U / 2, y: v, w: p.w * U, h: p.h * U }); v += p.h * U + free; } x += w(b) * U + space; } y += tall + gap * 1.4; }
  return { U, high: full, at };
}

/* app: trip() -> what is kept, set(trip), occasions() -> [{ id, n }], closet() -> for pack.js, hangs(id), size(id) -> { id, k, w, h }, pic(id), title(id), draw([outfits]) -> canvases, say(outfit), wear(outfit, canvas), toast, today(). */
export function makeTrip(view, app) {
  const $ = id => view.querySelector("#" + id), form = $("trF"), days = {}, S = { day: -1, swap: false, sizes: { key: "", all: [] }, setup: false }; let run = 0;
  const list = () => app.occasions(), total = () => Object.values(days).reduce((a, b) => a + b, 0), name = v => (list().find(x => x.id === v) || { n: "Any day" }).n, inOrder = () => list().flatMap(v => Array(days[v.id] || 0).fill(v.id));
  const think = (at, room, not) => { const r = pack({ ...app.closet(), days: at, room, not }); return r && { days: r.days.map(kept), room }; };
  /* ── what the days are for ── */
  function steps() {
    const n = total(), host = $("trS"); for (const v of list()) {
      let li = [...host.children].find(x => x.dataset.v === v.id); if (!li) { li = el("li"); li.dataset.v = v.id; const b = by => { const b = el("button", null, by > 0 ? "+" : "\u2212"); b.type = "button"; b.dataset.by = by; b.setAttribute("aria-label", (by > 0 ? "One more: " : "One less: ") + v.n); b.onclick = () => { days[v.id] = Math.max(0, Math.min(MOST - total() + (days[v.id] || 0), (days[v.id] || 0) + by)); steps(); }; return b; }; { const n = el("span", "nm"); n.innerHTML = app.icon(v.id); n.append(v.n); li.append(n, b(-1), el("b"), b(1)); } host.append(li); }
      const k = days[v.id] || 0; li.classList.toggle("some", k > 0); li.querySelector("span").lastChild.data = v.n; li.querySelector("b").textContent = k; li.children[1].disabled = !k; li.children[3].disabled = n >= MOST;
    }
    for (const li of [...host.children]) if (!list().some(v => v.id === li.dataset.v)) { delete days[li.dataset.v]; li.remove(); } $("trGo").disabled = !n; $("trGo").textContent = n ? "Pack for " + some(n, "day") : "Pack"; $("trM").textContent = "";
  }
  form.onsubmit = e => {
    e.preventDefault(); if (!total()) return; const was = app.trip(), at = inOrder(), same = was && was.days.map(d => d.v).join() === at.join(); if (same) { S.setup = false; show(); return; }
    const not = was ? was.not : [], t = think(at, was ? was.room : 0, not) || think(at, 0, []); if (!t) { $("trM").textContent = "There is nothing to pack yet. Add a top and a bottom first."; return; } const bag = bagOf(t); S.setup = false; S.day = -1; S.swap = false; app.set({ ...t, got: was ? was.got.filter(id => bag.includes(id)) : [], not, away: was ? was.away : null }); view.scrollTop = 0; focus();
  };
  const focus = () => { const h = $("trT"); h.tabIndex = -1; h.focus({ preventScroll: true }); };
  /* ── the case ── */
  /* The same days with fewer pieces or with more. They are thought out once, a moment after the case is there. */
  function sizes(t) {
    const key = JSON.stringify([t.days.map(d => d.v), t.not, app.key()]), host = $("trZ"), n = bagOf(t).length; if (S.sizes.key !== key) { S.sizes = { key, all: [] }; const me = ++run; host.textContent = ""; host.hidden = true; const next = room => { if (me !== run) return; if (room > 1) { if (app.trip()) sizes(app.trip()); return; } const r = think(t.days.map(d => d.v), room, t.not); if (r) S.sizes.all.push(r); setTimeout(next, 0, room + 1); }; setTimeout(next, 30, -1); return; }
    if (S.sizes.all.length < 3) return; const seen = new Set([n]), l = S.sizes.all.filter(r => { if (r.room === t.room) return true; const k = bagOf(r).length; return !seen.has(k) && (r.room < t.room ? k < n : k > n) && seen.add(k); }); host.textContent = ""; host.hidden = l.length < 2;
    for (const r of l) { const on = r.room === t.room, k = on ? n : bagOf(r).length, b = el("button", null, k + (k === 1 ? " piece" : " pieces")); b.type = "button"; b.setAttribute("aria-pressed", on); b.onclick = () => { if (on) return; const bag = bagOf(r), now = app.trip(); S.day = -1; S.swap = false; app.set({ ...now, days: r.days, room: r.room, got: now.got.filter(id => bag.includes(id)) }); const e = host.querySelector("[aria-pressed=true]"); if (e) e.focus({ preventScroll: true }); }; host.append(b); }
  }
  /* What the case can do, in numbers: how many outfits there are in it, whatever day it is, and how far the packing is. */
  function sum(t, n, all) {
    const of = k => bagOf(t).map(app.size).filter(p => p.k === k).length, many = of("top") * of("bot") + of("one"), host = $("trK"); host.textContent = ""; for (const [b, s] of [[t.days.length, t.days.length === 1 ? "day" : "days"], [all, all === 1 ? "piece" : "pieces"], [many, many === 1 ? "way to wear them" : "ways to wear them"]]) { const d = el("div"); d.append(el("b", null, b), el("span", null, s)); host.append(d); } $("trG").style.setProperty("--part", all ? n / all : 0); $("trG").classList.toggle("full", n === all);
  }
  function lines(t) {
    const bag = bagOf(t), n = t.got.filter(id => bag.includes(id)).length, d = t.days[S.day]; sum(t, n, bag.length); $("trN").textContent = S.swap ? "Press the piece that stays at home." : d ? "Day " + (S.day + 1) + ": " + app.say(d.o) : n === bag.length ? "Everything is packed" : n + " of " + bag.length + " packed"; $("trW").hidden = !!d; $("trW").textContent = S.swap ? "Cancel" : "Swap a piece"; $("trOn").hidden = !d;
    for (const b of $("trC").querySelectorAll(".cp")) { const id = b.dataset.id, on = t.got.includes(id); b.classList.toggle("dim", !!d && !idsOf(d).includes(id)); b.setAttribute("aria-pressed", on); b.setAttribute("aria-label", app.title(id) + (S.swap ? ": leave it at home" : on ? ", packed" : ", not packed yet")); } $("trC").classList.toggle("swap", S.swap); [...$("trD").querySelectorAll("button")].forEach((b, i) => b.setAttribute("aria-pressed", i === S.day));
  }
  function lay(t) {
    const host = $("trC"), wide = host.clientWidth - 22; if (wide < 100) return; const bag = bagOf(t).map(app.size), key = JSON.stringify([wide, bag.map(p => [p.id, p.w])]); if (host.dataset.key === key) return; host.dataset.key = key; const big = wide > 460;
    const { high, at } = lieDown({ over: bag.filter(p => p.k !== "bot" && p.k !== "sho"), low: bag.filter(p => p.k === "bot"), sho: bag.filter(p => p.k === "sho").map(p => ({ ...p, w: p.w * 1.12, h: p.h * 1.12 })) }, { wide, most: Math.min(big ? 500 : 340, Math.max(210, view.clientHeight - 60)), least: big ? 118 : 96, gap: big ? 14 : 9 }), box = el("div", "in"); box.style.height = Math.round(high) + "px";
    for (const p of at) { const b = el("button", "cp"); b.type = "button"; b.dataset.id = p.id; Object.assign(b.style, { left: p.x + "px", top: p.y + "px", width: p.w + "px", height: p.h + "px" }); b.append(app.pic(p.id)); b.insertAdjacentHTML("beforeend", OK); b.onclick = () => press(p.id); box.append(b); }
    host.textContent = ""; host.insertAdjacentHTML("beforeend", '<i class="hd"></i><i class="cl"></i><i class="cl"></i>'); host.append(box);
  }
  function week(t) {
    const host = $("trD"), key = JSON.stringify(t.days); if (host.dataset.key === key && host.children.length) return; host.dataset.key = key; host.textContent = ""; host.classList.toggle("long", t.days.length > 5);
    const all = app.draw(t.days.map(d => d.o)); t.days.forEach((d, i) => { const li = el("li"), b = el("button"); b.type = "button"; b.append(all[i], el("b", null, "Day " + (i + 1)), el("span", null, name(d.v))); b.setAttribute("aria-label", "Day " + (i + 1) + ", " + name(d.v) + ": " + app.say(d.o)); b.onclick = () => { S.day = S.day === i ? -1 : i; S.swap = false; lines(app.trip()); }; li.append(b); host.append(li); });
  }
  function press(id) {
    const t = app.trip(); if (!S.swap) { S.day = -1; app.set({ ...t, got: t.got.includes(id) ? t.got.filter(x => x !== id) : [...t.got, id] }); return; }
    S.swap = false; const q = swap({ ...app.closet(), was: t.days.map(open_), id, room: t.room, not: t.not }); if (!q) { lines(t); app.toast("There is nothing else to wear instead"); return; } const had = bagOf(t), next = { ...t, days: q.days.map(kept), not: [...t.not, id] }, bag = bagOf(next), fresh = bag.filter(x => !had.includes(x)); next.got = t.got.filter(x => bag.includes(x)); app.set(next); focusPiece(fresh[0]);
    app.toast(fresh.length ? fresh.map(app.title).join(" and ") + " instead of " + app.title(id) : "Without " + app.title(id) + ", the rest is enough", "Undo", () => app.set({ ...app.trip(), days: t.days, not: t.not, got: t.got }));
  }
  const focusPiece = id => { const b = [...$("trC").querySelectorAll(".cp")].find(x => x.dataset.id === id); if (b) b.focus({ preventScroll: true }); };
  $("trW").onclick = () => { S.swap = !S.swap; S.day = -1; lines(app.trip()); }; $("trOn").onclick = () => { const i = S.day, t = app.trip(); app.wear(t.days[i].o, $("trD").querySelectorAll("canvas")[i]); };
  $("trE").onclick = () => { S.setup = true; show(); view.scrollTop = 0; focus(); };
  $("trA").onclick = () => { const t = app.trip(); app.set({ ...t, away: t.away ? null : app.today() }); };
  $("trU").onclick = () => { const t = app.trip(); S.day = -1; S.setup = true; for (const k in days) delete days[k]; app.set(null); app.toast("Unpacked", "Undo", () => { S.setup = false; app.set(t); }); };
  new ResizeObserver(() => { const t = app.trip(); if (t && !$("trB").hidden) { lay(t); lines(t); } }).observe($("trC"));

  /* A piece that left the closet makes room for another one. */
  function mended(t) { let now = t; for (const id of bagOf(t)) if (!app.hangs(id)) { const q = swap({ ...app.closet(), was: now.days.map(open_), id, room: t.room, not: t.not }), r = q ? q.days.map(kept) : (think(t.days.map(d => d.v), t.room, []) || {}).days; if (!r) return null; now = { ...now, days: r }; } return now; }
  function show() {
    let t = app.trip(); if (t && bagOf(t).some(id => !app.hangs(id))) { const m = mended(t); app.set(m); return; } const setup = !t || S.setup; if (!t) S.setup = false; form.hidden = !setup; $("trB").hidden = $("trP").hidden = setup; $("trT").textContent = setup ? "Pack for a trip" : "Your trip";
    if (setup) { if (t && !total() || t && S.setup && !form.dataset.on) for (const v of list()) days[v.id] = t.days.filter(d => d.v === v.id).length; form.dataset.on = "1"; steps(); return; } delete form.dataset.on;
    const by = new Map(); for (const d of t.days) by.set(d.v, (by.get(d.v) || 0) + 1); $("trP").firstChild.data = up([...by].map(([v, n]) => word(n) + " " + name(v).toLowerCase()).join(", ")) + ". "; $("trA").setAttribute("aria-checked", !!t.away); if (S.day >= t.days.length) S.day = -1; lay(t); week(t); lines(t); sizes(t);
  }
  return { show, fresh() { S.day = -1; S.swap = false; S.setup = false; delete form.dataset.on; } };
}
