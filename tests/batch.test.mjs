// Many photos at once (batch.js): the parts that need no browser.
import test from "node:test";
import assert from "node:assert/strict";
import { callIt, cleanWaits, placeFor } from "../batch.js";

test("a piece is called by its colour and what it is", () => { assert.equal(callIt("Navy", "T-shirt"), "Navy T-shirt"); assert.equal(callIt("Black", "Dress shoes"), "Black dress shoes"); assert.equal(callIt("Many colours", "Shirt"), "Many colours shirt"); assert.equal(callIt("", "Shirt"), "Shirt"); });
test("the first guess comes from the shape: long is a bottom, low and wide are shoes, the rest a top", () => { assert.equal(placeFor(300, 700), "bot"); assert.equal(placeFor(720, 380), "sho"); assert.equal(placeFor(600, 620), "top"); });
test("what waits is read back as it was written, and anything else is left out", () => {
  const good = [{ id: "u-abcd1234", mode: "cut", w: 300, h: 500, tone: "#112233", look: true }, { id: "u-abcd1235", raw: true }, { id: "u-abcd1236", mode: "photo", w: 10, h: 20, tone: "#000000", k: "top", kind: "tee", hand: true }];
  assert.deepEqual(cleanWaits(JSON.stringify(good)), good); for (const bad of ["", "{", "3", "null", '[{"id":"x"}]', '[{"id":"u-abcd1234"}]', '[{"id":"u-abcd1234","mode":"cut","w":-1,"h":5,"tone":"#112233"}]']) assert.deepEqual(cleanWaits(bad), [], bad);
  assert.deepEqual(cleanWaits(JSON.stringify([{ ...good[0], k: "nope", kind: "tee", extra: 1 }])), [good[0]], "a kind nobody knows is asked for again"); assert.equal(cleanWaits(JSON.stringify([good[1], good[1]])).length, 1, "each photo waits once");
});
