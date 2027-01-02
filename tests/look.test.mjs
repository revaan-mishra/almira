// Run from the repo folder with: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = f => readFileSync(new URL("../" + f, import.meta.url), "utf8"), html = read("index.html"), app = read("app.js"), all = html.slice(html.indexOf("<style>") + 7, html.indexOf("</style></head>"));
/* The wardrobe, the calendar and the case are painted: wood, brass, paper and light have colours and corners of their own. Everything else keeps to the measures. */
const css = all.replace(/\/\* ── The wardrobe ──[\s\S]*?end of the wardrobe ── \*\//, "").replace(/\/\* ── The calendar ──[\s\S]*?end of the calendar ── \*\//, "").replace(/\/\* ── The case ──[\s\S]*?end of the case ── \*\//, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/@font-face\{[^}]*\}/g, "").replace(/url\("data:[^"]*"\)/g, "url()");
const rules = css.replace(/:root[^{}]*\{[^}]*\}/g, ""), said = name => [...rules.matchAll(new RegExp("[{;]" + name + ":([^;}]+)", "g"))].map(m => m[1]);
test("both painted parts were found, so the rest is really checked", () => { assert.ok(css.length < all.length - 6000); assert.ok(css.length > 30000); });
test("there are six sizes of type and no others, but for the one large number in the story", () => {
  assert.deepEqual([...new Set([...css.matchAll(/--(t\d):/g)].map(m => m[1]))].sort(), ["t0", "t1", "t2", "t3", "t4", "t5", "t6"]);
  for (const v of said("font-size")) assert.match(v, /^(var\(--t[0-6]\)|0)$/, v); for (const v of said("font")) assert.ok(v === "inherit" || /var\(--t[0-6]\)/.test(v), v);
});
test("corners come in three sizes, and an outfit's arch", () => { for (const v of said("border-radius")) for (const w of v.split(/ (?![^(]*\))/)) assert.match(w, /^(0|var\(--(r1|r2|round|arch)\))$/, v); });
test("the room between things comes from one row of spaces", () => { for (const v of said("gap")) for (const n of v.split(" ")) assert.ok(["0", "2px", "4px", "8px", "12px", "16px", "24px", "32px", "48px", "64px"].includes(n), "gap: " + v); });
test("colours have names, and are only written out where they are named", () => assert.deepEqual([...rules.matchAll(/#[0-9a-f]{3,8}\b(?=[^{}]*\})/gi)].map(m => m[0]), []));
test("every icon and every button that only shows one says what it is", () => { for (const [b] of html.matchAll(/<button class="(?:ico|x)[^>]*>/g)) assert.match(b, /aria-label="[^"]+"/, b); });
test("every page has a tab or a page above it", () => {
  const views = [...app.match(/const VIEWS = \{([^}]*)\}/)[1].matchAll(/(\w+):/g)].map(m => m[1]), under = app.match(/UNDER = \{([^}]*)\}/)[1]; for (const v of views) assert.ok(html.includes('data-view="' + v + '"') || under.includes(v + ":"), v);
});
test("addresses from before still lead somewhere", () => { for (const a of ["#3d", "#vibes", "#pairs", "#week", "#yours"]) assert.ok(app.includes('"' + a + '"'), a); });
test("every colour a wardrobe can be painted gives the same names a value, and can be chosen", () => {
  const sets = [...css.matchAll(/:root\[data-theme=(\w+)\]\{([^}]*)\}/g)].map(([, n, r]) => [n, [...r.matchAll(/--([\w-]+):([^;]+)/g)].map(m => [m[1], m[2]])]), names = sets[0][1].map(x => x[0]).join(); assert.ok(sets.length > 5); for (const [n, l] of sets) assert.equal(l.map(x => x[0]).join(), names, n);
  const paints = [...app.match(/const PAINTS = \{(.*?)\}, painted/)[1].matchAll(/(\w+): \[/g)].map(m => m[1]); assert.deepEqual(paints, sets.map(x => x[0]));
});
test("words can be read in every colour", () => {
  const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }, ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  for (const [, n, r] of css.matchAll(/:root\[data-theme=(\w+)\]\{([^}]*)\}/g)) { const v = Object.fromEntries([...r.matchAll(/--([\w-]+):([^;]+)/g)].map(m => [m[1], m[2]])); for (const [a, b] of [["ink", "paper"], ["ink2", "paper"], ["ink2", "slab"], ["signal", "paper"], ["on", "signal"], ["signal", "blush"], ["ink", "tint"], ["ink", "tint2"], ["ink", "tint3"], ["wash", "paper"], ["tint", "ink"]]) assert.ok(ratio(v[a], v[b]) >= 4.5, n + ": " + a + " on " + b + " " + ratio(v[a], v[b]).toFixed(2)); }
});
test("the threads can be seen on every page colour", () => {
  const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }, ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  for (const [, n, r] of css.matchAll(/:root\[data-theme=(\w+)\]\{([^}]*)\}/g)) { const v = Object.fromEntries([...r.matchAll(/--([\w-]+):([^;]+)/g)].map(m => [m[1], m[2]])); for (const t of ["tint", "tint2", "tint3"]) assert.ok(ratio(v.signal, v[t]) >= 3, n + ": signal on " + t + " " + ratio(v.signal, v[t]).toFixed(2)); }
});
test("what moves with a swipe on Today is told where you stand", () => {      // --p reaches only the parts that have data-p; without it a part would never move
  const page = html.slice(html.indexOf("<body")), missing = [], bare = all.replace(/\/\*[\s\S]*?\*\//g, ""); let n = 0;
  for (const [, sel, body] of bare.matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (/var\(--[pq]\)/.test(body) && !sel.includes("[data-p]")) for (const one of sel.replace(/:is\(([^)]*)\)/g, (_, l) => l.split(",")[0]).split(",")) {
    const last = one.trim().split(/\s+/).pop().replace(/::?(before|after)$/, ""), id = last.match(/#([\w-]+)/), cls = last.match(/\.([\w-]+)/), tags = [...page.matchAll(/<\w+[^>]*>/g)].map(m => m[0]).filter(t => id ? t.includes('id="' + id[1] + '"') : cls && new RegExp('class="[^"]*\\b' + cls[1] + '\\b').test(t)); n++; if (!tags.length || tags.some(t => !/ data-p[ >]/.test(t))) missing.push(last);
  }
  assert.ok(n > 20, n); assert.deepEqual(missing, []);
});
test("every icon the page and the app ask for has been drawn", async () => { const { NAMES } = await import("../icons.js"); for (const [, n] of html.matchAll(/data-i="(\w+)"/g)) assert.ok(NAMES.includes(n), n); for (const [, n] of app.matchAll(/icon\("(\w+)"\)/g)) assert.ok(NAMES.includes(n), n); const { startVibes } = await import("../style.js"), { iconOf } = await import("../icons.js"); for (const v of startVibes()) assert.notEqual(iconOf(v.id), "needle", v.id); });
