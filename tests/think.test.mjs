// Before you buy (think.js): what a piece would do in a closet that does not have it yet.
import test from "node:test";
import assert from "node:assert/strict";
import { closest, fits } from "../think.js";
import { wear } from "../style.js";
import { DEMO } from "../samples.js";

let n = 0; const it = (k, kind, tone, f = {}) => ({ ...wear({ id: k + ++n, k, tone, f: { kind, ...f } }), k });
const CALM = [it("top", "tee", "#efeeea"), it("top", "shirt", "#abb0cc"), it("bot", "jeans", "#30405c"), it("bot", "trousers", "#1d1d1f"), it("bot", "chinos", "#b48a57"), it("lay", "blazer", "#26324e"), it("lay", "jacket", "#26324e"), it("sho", "trainers", "#eeeeee"), it("sho", "formal", "#5b4030")];
const no = (x, l, o) => fits(x, l, o).no.map(([y, why]) => [y.kind, why]), SHOP = DEMO.filter(x => !x.retired).map(x => ({ ...wear(x), k: x.k, n: x.n })), named = s => SHOP.find(x => x.n.startsWith(s)), but = x => SHOP.filter(y => y !== x);

test("a plain piece goes with everything it can be worn with", () => { const r = fits(it("top", "tee", "#1d1d1f"), CALM); assert.equal(r.of, 7, "two bottoms and more, but not the other T-shirt or the shirt"); assert.deepEqual(r.no, []); assert.equal(r.yes.length, 7); });
test("what does not go says why, in one word the screen can turn into a sentence", () => {
  assert.deepEqual(no(it("bot", "joggers", "#8c8f94"), CALM), [["blazer", "dressy"], ["formal", "dressy"]]); assert.deepEqual(no(it("sho", "runners", "#eeeeee"), CALM), [["trousers", "dressy"], ["blazer", "dressy"]]);
  const loud = it("bot", "trousers", "#b23a32", { pat: 2 }); assert.deepEqual(no(it("top", "shirt", "#26324e", { pat: 2 }), [loud]), [["trousers", "pattern"]]); assert.deepEqual(no(it("top", "polo", "#2f8a4c"), [it("bot", "chinos", "#b23a32")]), [["chinos", "colour"]]); assert.deepEqual(no(it("top", "polo", "#a81d1e"), [it("sho", "trainers", "#b23a32")]), [], "two reds are fine");
  assert.deepEqual(no(it("lay", "coat", "#8c8f94"), [it("bot", "shorts", "#b48a57")]), [["shorts", "seldom"]]); assert.deepEqual(no(it("lay", "blazer", "#26324e", { fit: 1 }), [it("top", "hoodie", "#8c8f94")]), [["hoodie", "seldom"]]); assert.deepEqual(no(it("lay", "jacket", "#26324e", { fit: 1 }), [it("top", "knit", "#8c8f94", { fit: 3 })]), [["knit", "bulky"]]);
});
test("a top that is worn over others goes with tops too, but not with a thick one", () => { const r = fits(it("top", "cardigan", "#4a4a50", { over: true }), [CALM[0], CALM[1], it("top", "hoodie", "#8c8f94", { over: true })]); assert.deepEqual([r.of, r.yes.length, r.no[0][1]], [3, 2, "seldom"]); });
test("a dress has no bottom, and what Rev has worn or ruled out counts more than any of this", () => {
  assert.equal(fits(it("one", "dress", "#672733"), CALM).of, 4, "layers and shoes only"); const joggers = it("bot", "joggers", "#8c8f94"), blazer = CALM[5]; assert.deepEqual(no(joggers, [blazer], { mine: (a, b) => a === joggers.id && b === blazer.id }), []);
  assert.deepEqual(no(it("top", "tee", "#1d1d1f"), [CALM[2]], { may: () => false }), [["jeans", "rule"]]);
});
test("own pieces that look like it: the same kind of thing in nearly the same colour, closest first", () => {
  const l = closest(named("Half-zip, black"), but(named("Half-zip, black"))); assert.equal(l[0].x.n, "Crewneck knit, black"); assert.ok(l[0].near, "said as nearly the same"); assert.ok(l.length <= 4 && l.every((r, i) => !i || r.far >= l[i - 1].far) && !l.some(r => /polo|shirt|trouser/i.test(r.x.n)), JSON.stringify(l.map(r => r.x.n)));
  assert.deepEqual(closest(it("top", "tee", "#c79a34"), SHOP), [], "nothing like a mustard T-shirt"); assert.ok(closest(it("bot", "trousers", "#1f1f22"), SHOP).slice(0, 2).every(r => /trouser, black/.test(r.x.n)));
  assert.ok(!closest(it("top", "shirt", "#26324e", { pat: 2 }), [it("top", "shirt", "#26324e")]).some(r => r.near), "stripes are not plain"); assert.deepEqual(closest(it("lay", "cardigan", "#4a4a50"), SHOP).map(r => r.x.n)[0], "Zip cardigan, charcoal rib", "a layer looks like a top of the same kind");
});
