// Run from the repo folder with: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { OV, room, tuck } from "../figure.js";

const inside = (span, at) => { const { k, dx } = room(span, at), left = at.x + dx + span.x0 * at.U * k, right = at.x + dx + span.x1 * at.U * k; assert.ok(left >= at.edge - .001 && right <= at.width - at.edge + .001, left + " to " + right); return { k, dx }; };
test("an outfit that fits stays where it is, at full size", () => assert.deepEqual(room({ x0: -.3, x1: .5 }, { width: 500, x: 220, U: 400, edge: 20 }), { k: 1, dx: 0, dy: 0 }));
test("one that sticks out at a side is moved, not made smaller", () => { const { k, dx } = inside({ x0: -.3, x1: .7 }, { width: 500, x: 220, U: 400, edge: 20 }); assert.equal(k, 1); assert.ok(dx < 0); });
test("one that is too wide is made just small enough", () => { const { k } = inside({ x0: -.65, x1: .75 }, { width: 460, x: 170, U: 380, edge: 20 }); assert.ok(k < 1 && k > .7); });

/* ── the waist: no gap between a hem and a waistband ── */
const photo = edge => (x, y) => x > 5 && x < 95 && edge(x, y), TOP = { k: "top", w: 600, h: 600, bw: .7, ax: .5 }, BOT = { k: "bot", w: 600, h: 960, ww: .6, ax: .5 };
const low = (it, dy) => { const h = (it.k === "top" ? .5 / it.bw : .4 / it.ww) * it.h / it.w; return (i) => OV + dy * h - i / 100 * h; };      // how far past the waist line cloth reaches where the photo has i rows of nothing
test("a hem that reaches the photo's edge all along stays where it was", () => { assert.equal(tuck({ ...TOP, dy: .02 }, photo(() => true)), .02); assert.equal(tuck(BOT, photo(() => true)), 0); });
test("a hem that curves up at one side is lowered until it reaches the waist there", () => { const d = tuck(TOP, photo((x, y) => y < 92 + (x < 50 ? 0 : 6))); assert.ok(d > 0 && low(TOP, d)(8) > 0, d); });
test("a waistband that dips in the middle is raised until it reaches the waist there", () => { const d = tuck(BOT, photo((x, y) => y >= (x > 40 && x < 60 ? 7 : 0))); assert.ok(d > 0 && low(BOT, d)(7) > 0, d); });
test("doing it twice changes nothing more", () => { const on = photo((x, y) => y < 90), d = tuck(TOP, on); assert.equal(tuck({ ...TOP, dy: d }, on), d); });
test("full pictures, layers and shoes are left alone", () => { for (const x of [{ ...TOP, photo: true }, { ...TOP, k: "lay" }, { ...TOP, k: "sho" }]) assert.equal(tuck({ ...x, dy: .05 }, photo((x, y) => y < 80)), .05); });
test("a photo with hardly any cloth cannot push a piece away", () => assert.ok(tuck(TOP, photo((x, y) => y < 62)) <= .16));
const upDown = (span, at) => { const { k, dy } = room({ x0: -.3, x1: .3, ...span }, { width: 900, x: 450, edge: 10, waist: U => (at.high - 2 * U) / 2 + U, ...at }), u = at.U * k, y = (at.high - 2 * u) / 2 + u + dy; assert.ok(y + span.y0 * u >= -.001 && y + span.y1 * u <= at.high + .001, y + span.y0 * u + " to " + (y + span.y1 * u)); return { k, dy }; };
test("a high collar moves the outfit down, and does not make it smaller", () => { const { k, dy } = upDown({ y0: -1.07, y1: .9 }, { high: 400, U: 200 }); assert.equal(k, 1); assert.ok(dy > 13 && dy < 15); });
test("an outfit with room above and below stays where it is", () => assert.deepEqual(upDown({ y0: -.8, y1: .9 }, { high: 400, U: 200 }), { k: 1, dy: 0 }));
test("one taller than its picture is made smaller, no more than it takes", () => assert.ok(Math.abs(upDown({ y0: -1.2, y1: 1 }, { high: 400, U: 200 }).k - 400 / 440) < 1e-9));
