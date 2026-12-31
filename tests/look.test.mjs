// Run from the repo folder with: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = f => readFileSync(new URL("../" + f, import.meta.url), "utf8"), html = read("index.html"), app = read("app.js"), all = html.slice(html.indexOf("<style>") + 7, html.indexOf("</style></head>"));
/* The wardrobe and the case are painted: wood, brass and light have colours and corners of their own. Everything else keeps to the measures. */
const css = all.replace(/\/\* ── The wardrobe ──[\s\S]*?end of the wardrobe ── \*\//, "").replace(/\/\* ── The case ──[\s\S]*?end of the case ── \*\//, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/@font-face\{[^}]*\}/g, "").replace(/url\("data:[^"]*"\)/g, "url()");
const rules = css.replace(/:root\{[^}]*\}/g, ""), said = name => [...rules.matchAll(new RegExp("[{;]" + name + ":([^;}]+)", "g"))].map(m => m[1]);
test("both painted parts were found, so the rest is really checked", () => { assert.ok(css.length < all.length - 6000); assert.ok(css.length > 30000); });
test("there are six sizes of type and no others", () => {
  assert.deepEqual([...new Set([...css.matchAll(/--(t\d):/g)].map(m => m[1]))].sort(), ["t1", "t2", "t3", "t4", "t5", "t6"]);
  for (const v of said("font-size")) assert.match(v, /^(var\(--t[1-6]\)|0)$/, v); for (const v of said("font")) assert.ok(v === "inherit" || /var\(--t[1-6]\)/.test(v), v);
});
test("corners come in three sizes, and an outfit's arch", () => { for (const v of said("border-radius")) for (const w of v.split(/ (?![^(]*\))/)) assert.match(w, /^(0|var\(--(r1|r2|round|arch)\))$/, v); });
test("the room between things comes from one row of spaces", () => { for (const v of said("gap")) for (const n of v.split(" ")) assert.ok(["0", "2px", "4px", "8px", "12px", "16px", "24px", "32px", "48px", "64px"].includes(n), "gap: " + v); });
test("colours have names, and are only written out where they are named", () => assert.deepEqual([...rules.matchAll(/#[0-9a-f]{3,8}\b(?=[^{}]*\})/gi)].map(m => m[0]), []));
test("every icon and every button that only shows one says what it is", () => { for (const [b] of html.matchAll(/<button class="(?:ico|x)[^>]*>/g)) assert.match(b, /aria-label="[^"]+"/, b); });
test("every page has a tab or a page above it", () => {
  const views = [...app.match(/const VIEWS = \{([^}]*)\}/)[1].matchAll(/(\w+):/g)].map(m => m[1]), under = app.match(/UNDER = \{([^}]*)\}/)[1]; for (const v of views) assert.ok(html.includes('data-view="' + v + '"') || under.includes(v + ":"), v);
});
test("addresses from before still lead somewhere", () => { for (const a of ["#3d", "#vibes", "#pairs", "#week", "#yours"]) assert.ok(app.includes('"' + a + '"'), a); });
