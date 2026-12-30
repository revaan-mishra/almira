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
test("and nothing else is: what only photos need, and the style guide, come later", () => {
  const seen = new Set(["app.js"]), go = f => { for (const [, g] of readFileSync(new URL("../" + f, import.meta.url), "utf8").matchAll(/^(?:import|export) [^;]*? from "\.\/([a-z-]+\.js)\?v=\d+"/gm)) if (!seen.has(g)) { seen.add(g); go(g); } }; go("app.js");
  assert.deepEqual([...html.matchAll(/rel="modulepreload" href="([a-z-]+\.js)/g)].map(m => m[1]).sort(), [...seen].sort()); for (const f of ["fix.js", "batch.js", "outline.js", "buy.js", "think.js", "trip.js", "pack.js", "look.js", "match.js", "coach.js", "expert.js", "style-guide.js"]) assert.ok(!seen.has(f), f + " is loaded at the start");
});
