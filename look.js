/* Copy a look (window #ma): a picture of an outfit, and the closest one from Rev's own clothes beside it. Rev touches the top, the bottom and the shoes; match.js does the rest. The picture is only looked at here, never kept. */
import { sameLook, touched } from "./match.js?v=51";
import { loadImage } from "./cut.js?v=51";

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }, SLOTS = [["top", "Top"], ["bot", "Bottom"], ["sho", "Shoes"], ["lay", "Layer"]], ASK = { top: "Touch the top in the picture.", bot: "Now touch the trousers or skirt. Is it a dress? Go on with the shoes.", sho: "Now touch the shoes, if you can see them.", lay: "Touch the jacket or the coat." }, NAME = { top: "top", bot: "bottom", sho: "shoes", lay: "layer" };

/* app: closet() -> for sameLook, outfit(o) -> what is kept of an outfit, draw([outfits]) -> canvases, say(outfit), wear(outfit, canvas), close(). */
export function makeLook(box, app) {
  const $ = id => box.querySelector("#" + id), pic = $("maC"), seg = $("maK"), host = $("maO"); let base = null, data = null, marks = {}, at = "top", list = [], i = 0, run = 0, dot = null, last = null;      // last: what was just touched, whose dot stays while the next one is asked for
  for (const [k, t] of SLOTS) { const l = el("label"), r = el("input"), s = el("span"); r.type = "radio"; r.name = "mak"; r.value = k; r.onchange = () => { at = k; last = null; words(); paint(); }; s.append(el("i"), t); l.append(r, s); seg.append(l); }
  function words(t) {
    for (const r of seg.querySelectorAll("input")) { r.checked = r.value === at; const m = marks[r.value], d = r.nextSibling.firstChild; d.hidden = !m; if (m) d.style.background = m.tone; } const o = list[i]; $("maR").hidden = !base; $("maOn").disabled = !o; $("maN").hidden = list.length < 2; box.classList.toggle("has", !!base); if (!base) { $("maS").textContent = t || ""; return; }
    const next = marks[at] ? "" : ASK[at], far = o ? o.far.map(f => NAME[f.k]) : [], miss = far.length ? "You have nothing really close to the " + (far.length > 1 ? far.slice(0, -1).join(", ") + " and the " + far[far.length - 1] : far[0]) + "." : ""; $("maS").textContent = t || [next, next ? "" : miss].filter(Boolean).join(" ") || (Object.keys(marks).length && !o ? "There is nothing in your closet to put together like this." : "The closest you have. Touch again to change something.");
  }
  /* The picture, with a dot in the colour that was understood. */
  function paint() {
    if (!base) return; pic.getContext("2d").drawImage(base, 0, 0); const m = marks[at] || last, d = $("maM"), q = dot || (m && m.at); d.hidden = !q; if (q) { d.style.left = q[0] / pic.width * 100 + "%"; d.style.top = q[1] / pic.height * 100 + "%"; d.style.background = m && !dot ? m.tone : "none"; }
  }
  function touch(x, y) {
    marks[at] = { ...touched(data.data, pic.width, pic.height, x, y), at: [x, y] }; dot = null; const k = at; find(); const next = ["top", "bot", "sho"].find((s, n, l) => !marks[s] && n > l.indexOf(k)); last = marks[k]; if (next && k !== "lay") at = next; words(); paint();
  }
  function find() {
    list = sameLook({ ...app.closet(), marks }).map(o => ({ ...o, v: app.outfit(o) })).filter(o => o.v); i = 0; draw();
  }
  function draw() { host.textContent = ""; const o = list[i]; if (!o) return; const [c] = app.draw([o.v]); c.setAttribute("role", "img"); c.setAttribute("aria-label", app.say(o.v)); host.append(c); }
  async function take(file) {
    const me = ++run; let c = null; try { c = await loadImage(file, 560); } catch (e) { } if (me !== run || box.hidden) return; if (!c) { words("That file could not be read as a picture. JPG, PNG and WebP work."); return; }
    base = c; pic.width = c.width; pic.height = c.height; pic.parentNode.style.aspectRatio = c.width + "/" + c.height; pic.parentNode.style.setProperty("--r", c.width / c.height); const g = c.getContext("2d", { willReadFrequently: true }); g.globalCompositeOperation = "destination-over"; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = "source-over"; data = g.getImageData(0, 0, c.width, c.height); marks = {}; at = "top"; list = []; i = 0; dot = last = null; host.textContent = ""; words(); paint(); pic.focus({ preventScroll: true });
  }
  pic.addEventListener("click", e => { if (!base) return; const r = pic.getBoundingClientRect(); touch((e.clientX - r.left) / r.width * pic.width, (e.clientY - r.top) / r.height * pic.height); });
  pic.addEventListener("keydown", e => { if (!base) return; const s = Math.max(pic.width, pic.height) * .03, d = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); const q = dot || (marks[at] && marks[at].at) || [pic.width / 2, pic.height / 2]; dot = [Math.max(0, Math.min(pic.width - 1, q[0] + d[0])), Math.max(0, Math.min(pic.height - 1, q[1] + d[1]))]; paint(); } else if ((e.key === "Enter" || e.key === " ") && dot) { e.preventDefault(); e.stopPropagation(); touch(...dot); } });
  $("maF").addEventListener("change", e => { const f = e.target.files[0]; e.target.value = ""; if (f) take(f); }); $("maA").onclick = () => $("maF").click(); $("maN").onclick = () => { i = (i + 1) % list.length; draw(); words(); }; $("maOn").onclick = () => { const o = list[i]; if (o) app.wear(o.v, host.firstChild); }; $("maX").onclick = () => app.close();
  return { take, words, fresh() { run++; base = data = dot = last = null; marks = {}; at = "top"; list = []; host.textContent = ""; pic.width = pic.height = 8; pic.parentNode.style.aspectRatio = ""; $("maM").hidden = true; words(); } };
}
