// Run from the repo folder with: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { DEMO } from "../samples.js";

const root = new URL("../", import.meta.url), read = f => readFileSync(new URL(f, root), "utf8"), files = ["index.html", ...readdirSync(root).filter(f => f.endsWith(".js"))];
test("every file is loaded under the same version number, so a browser never mixes old and new ones", () => {
  const seen = new Set(); for (const f of files) for (const [, name, v] of read(f).matchAll(/(?:from |import\(|src=|href=|\[)"(?:\.\/)?([a-z]+\.js)(?:\?v=(\d+))?"/g)) { assert.ok(v, f + " loads " + name + " without a number"); seen.add(v); } assert.equal(seen.size, 1, [...seen].join());
});
/* Two fetches are allowed: a photo out of a backup file that is already open, and Almira's own files for opening without a connection. The page may name its own address for link previews; nothing is loaded from it. */
const own = s => s.replace(/<(?:meta property="og:(?:url|image)" content|link rel="canonical" href)="https:\/\/revaan-mishra\.github\.io\/almira\/[\w./-]*">/g, "");
test("nothing is fetched from anywhere else", () => { for (const f of files) assert.ok(!/https?:\/\/|fetch\(|XMLHttpRequest|sendBeacon/.test(own(read(f)).replaceAll("http://www.w3.org/", "").replace("fetch(r.photos[", "").replace(f === "sw.js" ? "e.respondWith(fetch(q)" : "-", "")), f); assert.match(read("sw.js"), /!u\.href\.startsWith\(ROOT\)\) return;/); });
test("the icons, the link picture and the home screen file are there", () => {
  const html = read("index.html"), man = JSON.parse(read("manifest.webmanifest")), png = f => { const b = readFileSync(new URL(f, root)); return b.readUInt32BE(16) + "x" + b.readUInt32BE(20); };
  for (const [, f] of html.matchAll(/<link rel="(?:icon|apple-touch-icon|apple-touch-startup-image|manifest|preload|modulepreload)"[^>]*? href="([^"?]+)/g)) assert.ok(existsSync(new URL(f, root)), f);
  for (const i of man.icons) assert.equal(png(i.src), i.sizes, i.src); assert.equal(png("icons/apple-touch-icon.png"), "180x180"); assert.ok(man.icons.some(i => i.purpose === "maskable")); assert.ok(existsSync(new URL("icons/card.jpg", root)));
  assert.equal(new Set(["index.html", "404.html"].map(f => read(f).match(/theme-color" content="([^"]+)/)[1]).concat(man.theme_color)).size, 1);
});
test("every sample has its photo", () => { for (const x of DEMO) { assert.ok(existsSync(new URL(x.src, root)), x.src); if (x.front) assert.ok(existsSync(new URL(x.front.src, root)), x.front.src); } });
test("every sample is a real photo, and the three with cut-off parts stay readable without hanging in the closet", () => {
  assert.ok(!DEMO.some(x => /^A[TBLS]-/.test(x.id))); assert.deepEqual(DEMO.filter(x => x.retired).map(x => x.id).sort(), ["EZ-01", "KN-03", "SH-02"]); assert.equal(DEMO.filter(x => !x.retired).length, 21);
});
test("the page can only reach itself", () => {
  const [, rule] = read("index.html").match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/) || []; assert.equal(rule, "default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; font-src 'self'; connect-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'");
  assert.ok(read("index.html").indexOf("Content-Security-Policy") < read("index.html").indexOf("<link "), "the rule comes before anything is loaded");
});
test("nothing is left of the 3D view or the weather", () => { assert.ok(!existsSync(new URL("fit.js", root))); for (const f of [...files, "README.md"]) assert.doesNotMatch(read(f), /fit\.js|id="fit"|fitMod|#fit\b|#d3\b|"d3"|#sky|open-meteo|in 3D\b|3D view|id="mom"|moment\(|__rail/i, f); });
test("nothing works before it is ready, so nothing shows before it works", () => {
  const html = read("index.html"), app = read("app.js"), start = app.indexOf("else opened();");
  assert.match(html, /<body class="boot">/); assert.match(html, /\.boot :is\(header,main\)>\*\{visibility:hidden\}/); assert.match(html, /<noscript><style>\.boot::after\{content:none\}<\/style>/);
  assert.ok(start > app.indexOf("rebuild(); openToday();") && app.indexOf("rebuild(); openToday();") > 0, "the controls come once the outfit is laid out"); assert.equal(app.split('classList.remove("boot")').length, 2, "in one place"); assert.match(app, /setTimeout\(opened, 2000\)/, "and never later than two seconds");
});
test("no style is left for something that is not on the page", () => {
  const html = read("index.html"), css = html.slice(html.indexOf("<style>"), html.indexOf("</head>")).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\{[^{}]*\}/g, "{}"), app = read("app.js"), gone = new Set();
  for (const [, id] of css.matchAll(/#([a-zA-Z][\w-]*)/g)) if (!html.includes('id="' + id + '"') && !app.includes('id = "' + id + '"')) gone.add(id); assert.deepEqual([...gone], []);
});
test("there is one palette", () => { const css = read("index.html").replace(/\/\*[\s\S]*?\*\//g, ""), roots = [...css.matchAll(/:root\s*\{([^{}]*)\}/g)].map(m => m[1]); assert.equal(roots.filter(r => r.includes("--paper:")).length, 1); for (const r of roots.slice(1)) assert.doesNotMatch(r, /#[0-9a-f]{3}/i, "a size gets no colours of its own"); });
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
test("every file can be read by a browser: no name is declared twice", () => {
  for (const f of files.filter(f => f.endsWith(".js"))) { const r = spawnSync(process.execPath, ["--check", "--input-type=module"], { input: read(f), encoding: "utf8" }); assert.equal(r.status, 0, f + ": " + r.stderr.split("\n").slice(0, 5).join(" ")); }
});
