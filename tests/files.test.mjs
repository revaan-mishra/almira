// Run from the repo folder with: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { DEMO } from "../samples.js";

const root = new URL("../", import.meta.url), read = f => readFileSync(new URL(f, root), "utf8"), files = ["index.html", ...readdirSync(root).filter(f => f.endsWith(".js"))];
test("every file is loaded under the same version number, so a browser never mixes old and new ones", () => {
  const seen = new Set(); for (const f of files) for (const [, name, v] of read(f).matchAll(/(?:from |import\(|src=)"(?:\.\/)?([a-z]+\.js)(?:\?v=(\d+))?"/g)) { assert.ok(v, f + " loads " + name + " without a number"); seen.add(v); } assert.equal(seen.size, 1, [...seen].join());
});
/* The one fetch allowed reads a photo out of a backup file that is already open. */
test("nothing is fetched from anywhere else", () => { for (const f of files) assert.ok(!/https?:\/\/|fetch\(|XMLHttpRequest|sendBeacon/.test(read(f).replaceAll("http://www.w3.org/", "").replace("fetch(r.photos[", "")), f); });
test("every sample has its photo", () => { for (const x of DEMO) { assert.ok(existsSync(new URL(x.src, root)), x.src); if (x.k === "sho") assert.ok(existsSync(new URL(x.front.src, root)), x.front.src); } });
test("the page has everything the app asks for", () => { const html = read("index.html"), app = read("app.js"); for (const [, id] of app.matchAll(/\$\("(\w+)"\)/g)) assert.ok(id === "grid" || html.includes('id="' + id + '"'), id); });
test("whatever a file uses from another one, it loads", () => {
  const code = Object.fromEntries(files.filter(f => f.endsWith(".js")).map(f => [f, read(f).replace(/\/\*[\s\S]*?\*\/|\/\/ .*$/gm, "")])), out = new Set();
  for (const f in code) for (const [, a, b] of code[f].matchAll(/export (?:async )?(?:function|const) (\w+)|export \{([^}]*)\}/g)) for (const n of a ? [a] : b.split(",").map(s => s.trim())) out.add(n);
  for (const f in code) {
    const has = new Set([...code[f].matchAll(/import \{([^}]*)\}/g)].flatMap(m => m[1].split(",").map(s => s.trim()))), missing = [];
    for (const n of out) if (!has.has(n) && new RegExp("(?<![.\\w])" + n + "\\(").test(code[f]) && !new RegExp("(const|let|function) " + n + "\\b|\\b" + n + " = |\\b" + n + " =>|\\{ [\\w, ]*\\b" + n + "\\b[\\w, ]* \\}\\) ").test(code[f])) missing.push(n);
    assert.deepEqual(missing, [], f);
  }
});
