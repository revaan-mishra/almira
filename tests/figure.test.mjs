// Run from the repo folder with: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { room } from "../figure.js";

const inside = (span, at) => { const { k, dx } = room(span, at), left = at.x + dx + span.x0 * at.U * k, right = at.x + dx + span.x1 * at.U * k; assert.ok(left >= at.edge - .001 && right <= at.width - at.edge + .001, left + " to " + right); return { k, dx }; };
test("an outfit that fits stays where it is, at full size", () => assert.deepEqual(room({ x0: -.3, x1: .5 }, { width: 500, x: 220, U: 400, edge: 20 }), { k: 1, dx: 0 }));
test("one that sticks out at a side is moved, not made smaller", () => { const { k, dx } = inside({ x0: -.3, x1: .7 }, { width: 500, x: 220, U: 400, edge: 20 }); assert.equal(k, 1); assert.ok(dx < 0); });
test("one that is too wide is made just small enough", () => { const { k } = inside({ x0: -.65, x1: .75 }, { width: 460, x: 170, U: 380, edge: 20 }); assert.ok(k < 1 && k > .7); });
