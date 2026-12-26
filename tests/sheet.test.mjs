// Run from the repo folder with: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = f => readFileSync(new URL("../" + f, import.meta.url), "utf8"), html = read("index.html"), app = read("app.js"), names = [...html.matchAll(/class="box" id="(\w+)"/g)].map(m => m[1]);
test("every window has a way to close, and so counts as open and can be pulled down", () => {
  const known = app.match(/\nconst BOXES = \{([^}]*)\}/)[1]; assert.ok(names.length > 5); assert.match(app, /\nsheets\(BOXES\)/);
  for (const id of names) assert.match(known, new RegExp("\\b" + id + ": \\w+"), id);
});
test("every file the app loads at the start is asked for early", () => { for (const [, f] of app.matchAll(/^import .* from "\.\/([a-z]+\.js\?v=\d+)";$/gm)) assert.ok(html.includes('rel="modulepreload" href="' + f + '"'), f); });
test("the styles and the script agree on when a phone counts as lying on its side", () => { const q = app.match(/side = matchMedia\("([^"]+)"\)/)[1]; assert.equal(html.split("@media" + q + "{").length, 3); });
