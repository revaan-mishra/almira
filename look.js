/* Copy a look (window #ma): a picture of an outfit, and the closest one from Rev's own clothes beside it. Rev touches the top, the bottom and the shoes; match.js does the rest. The picture is only looked at here, never kept. */
import { sameLook, touched } from "./match.js?v=48";
import { loadImage } from "./cut.js?v=48";

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }, SLOTS = [["top", "Top"], ["bot", "Bottom"], ["sho", "Shoes"], ["lay", "Layer"]], ASK = { top: "Touch the top in the picture.", bot: "Now touch the trousers or skirt. Is it a dress? Go on with the shoes.", sho: "Now touch the shoes, if you can see them.", lay: "Touch the jacket or the coat." }, NAME = { top: "top", bot: "bottom", sho: "shoes", lay: "layer" };

/* app: closet() -> for sameLook, outfit(o) -> what is kept of an outfit, draw([outfits]) -> canvases, say(outfit), wear(outfit, canvas), close(). */
export function makeLook(box, app) {
  const $ = id => box.querySelector("#" + id), pic = $("maC"), seg = $("maK"), host = $("maO"); let base = null, data = null, marks = {}, at = "top", list = [], i = 0, run = 0, dot = null;
  for (const [k, t] of SLOTS) { const l = el("label"), r = el("input"), s = el("span"); r.type = "radio"; r.name = "mak"; r.value = k; r.onchange = () => { at = k; words(); paint(); }; s.append(el("i"), t); l.append(r, s); seg.append(l); }
  function words(t) {
    for (const r of seg.querySelectorAll("input")) { r.checked = r.value === at; const m = marks[r.value], d = r.nextSibling.firstChild; d.hidden = !m; if (m) d.style.background = m.tone; } const o = list[i]; $("maR").hidden = !o; $("maOn").disabled = !o; $("maN").hidden = list.length < 2; box.classList.toggle("has", !!base); if (!base) { $("maS").textContent = t || ""; return; }
    const next = marks[at] ? "" : ASK[at], far = o ? o.far.map(f => NAME[f.k]) : [], miss = far.length ? "You have nothing really close to the " + (far.length > 1 ? far.slice(0, -1).join(", ") + " and the " + far[far.length - 1] : far[0]) + "." : ""; $("maS").textContent = t || [next, next ? "" : miss].filter(Boolean).join(" ") || (Object.keys(marks).length && !o ? "There is nothing in your closet to put together like this." : "The closest you have. Touch again to change something.");
  }
  /* The picture, with a line round what was understood. */
  function paint() {
    if (!base) return; const g = pic.getContext("2d", { willReadFrequently: true }), w = pic.width, h = pic.height; g.drawImage(base, 0, 0); const m = marks[at]; if (m) { const o = g.getImageData(0, 0, w, h), p = o.data, M = m.M, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && M[y * w + x]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!M[y * w + x]) continue; if (!on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1)) { const j = (y * w + x) * 4; p[j] = p[j + 1] = p[j + 2] = 255; } } g.putImageData(o, 0, 0); }
    const d = $("maM"), q = dot || (m && m.at); d.hidden = !q; if (q) { d.style.left = q[0] / w * 100 + "%"; d.style.top = q[1] / h * 100 + "%"; d.style.background = m ? m.tone : "none"; }
  }
  function touch(x, y) {
    marks[at] = { ...touched(data.data, pic.width, pic.height, x, y), at: [x, y] }; dot = null; const k = at; find(); const next = ["top", "bot", "sho"].find((s, n, l) => !marks[s] && n > l.indexOf(k)); if (next && k !== "lay") at = next; words(); paint(); if (next && k !== "lay") { const was = at; at = k; paint(); at = was; }      // the line stays round what was just touched
  }
  function find() {
    list = sameLook({ ...app.closet(), marks }).map(o => ({ ...o, v: app.outfit(o) })).filter(o => o.v); i = 0; draw();
  }
  function draw() { host.textContent = ""; const o = list[i]; if (!o) return; const [c] = app.draw([o.v]); c.setAttribute("role", "img"); c.setAttribute("aria-label", app.say(o.v)); host.append(c); }
  async function take(file) {
    const me = ++run; let c = null; try { c = await loadImage(file, 560); } catch (e) { } if (me !== run || box.hidden) return; if (!c) { words("That file could not be read as a picture. JPG, PNG and WebP work."); return; }
    base = c; pic.width = c.width; pic.height = c.height; pic.parentNode.style.aspectRatio = c.width + "/" + c.height; pic.parentNode.style.setProperty("--r", c.width / c.height); const g = c.getContext("2d", { willReadFrequently: true }); g.globalCompositeOperation = "destination-over"; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = "source-over"; data = g.getImageData(0, 0, c.width, c.height); marks = {}; at = "top"; list = []; i = 0; dot = null; host.textContent = ""; words(); paint(); pic.focus({ preventScroll: true });
  }
  pic.addEventListener("click", e => { if (!base) return; const r = pic.getBoundingClientRect(); touch((e.clientX - r.left) / r.width * pic.width, (e.clientY - r.top) / r.height * pic.height); });
  pic.addEventListener("keydown", e => { if (!base) return; const s = Math.max(pic.width, pic.height) * .03, d = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); const q = dot || (marks[at] && marks[at].at) || [pic.width / 2, pic.height / 2]; dot = [Math.max(0, Math.min(pic.width - 1, q[0] + d[0])), Math.max(0, Math.min(pic.height - 1, q[1] + d[1]))]; paint(); } else if ((e.key === "Enter" || e.key === " ") && dot) { e.preventDefault(); e.stopPropagation(); touch(...dot); } });
  $("maF").addEventListener("change", e => { const f = e.target.files[0]; e.target.value = ""; if (f) take(f); }); $("maA").onclick = () => $("maF").click(); $("maN").onclick = () => { i = (i + 1) % list.length; draw(); words(); }; $("maOn").onclick = () => { const o = list[i]; if (o) app.wear(o.v, host.firstChild); }; $("maX").onclick = () => app.close();
  return { take, words, fresh() { run++; base = data = dot = null; marks = {}; at = "top"; list = []; host.textContent = ""; pic.width = pic.height = 8; pic.parentNode.style.aspectRatio = ""; $("maM").hidden = true; words(); } };
}
