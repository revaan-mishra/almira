// Run from the repo folder with: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { COLOURS, colourName } from "../yours.js";
import { DEMO } from "../samples.js";

test("colours get the names people use", () => {
  const is = { "#0b0b0c": "black", "#1a1a1a": "black", "#ffffff": "white", "#f4f2ee": "white", "#8a8a8a": "grey", "#4a4a50": "grey", "#b2b2b6": "grey", "#cfd2d0": "white", "#2f3a2f": "green", "#2c3047": "navy", "#1f2a44": "navy", "#2d3a56": "navy", "#3b6fb5": "blue", "#8fb3dd": "blue", "#4f6f94": "blue", "#3f6b43": "green", "#5b6b3a": "green", "#9fc0a0": "green", "#5b3b2d": "brown", "#7a5230": "brown", "#3f2c20": "brown", "#d9c7a8": "beige", "#cbb79a": "beige", "#e8dcc8": "beige", "#b3202a": "red", "#7d1f28": "red", "#e9a7b8": "pink", "#f3c8d0": "pink", "#6b3f86": "purple", "#a583c4": "purple", "#e8c53a": "yellow", "#f2dd7a": "yellow", "#e0762b": "orange", "#d98a3d": "orange" };
  for (const t in is) assert.equal(colourName(t), is[t], t);
});
test("every colour there is has one of the names", () => { for (let r = 0; r < 256; r += 15) for (let g = 0; g < 256; g += 15) for (let b = 0; b < 256; b += 15) assert.ok(COLOURS.includes(colourName("#" + [r, g, b].map(v => v.toString(16).padStart(2, "0")).join("")))); });
test("the clothes that came with the app are called what their names say", () => {
  const says = { navy: "navy", black: "black", brown: "brown", white: "white", grey: "grey", charcoal: "grey", blue: "blue", red: "red", green: "green", tan: "brown", beige: "beige" }, off = []; let n = 0;
  for (const x of DEMO) { const w = Object.keys(says).find(c => new RegExp("\\b" + c + "\\b", "i").test(x.n)); if (!w) continue; n++; if (colourName(x.tone) !== says[w]) off.push(x.n + " " + x.tone + ": " + colourName(x.tone)); }
  assert.ok(n > 10); assert.deepEqual(off, []);
});
