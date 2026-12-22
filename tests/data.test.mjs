// Run from the repo folder with: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { blank, cleanLog, cleanOwn, fill, keeper, merge, packBackup, readBackup } from "../data.js";

const piece = (id, k = "top", n = id) => cleanOwn([{ id, k, c: "TP-01", n, w: 300, h: 280 }])[0];
const state = o => ({ ...blank(), ...o });
const PIC = "data:image/webp;base64,UklGRg==";
const day = i => new Date(Date.UTC(2020, 0, 1 + i)).toISOString().slice(0, 10);

/* ── two tabs on one closet ── */
function browser() { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, v); } }; }
function tab(box) { const S = blank(), keep = keeper(box, "closet", S); keep.pull(); return { S, keep, edit(fn) { keep.pull(); fn(S); return keep.put(); } }; }

test("an older tab's change keeps the outfit another tab logged", () => {
  const box = browser(), a = tab(box), b = tab(box);
  b.edit(S => { S.log["2026-12-22"] = ["KN-01", "TR-01"]; });
  a.edit(S => { S.dirty.push("TR-02"); });
  const now = tab(box).S;
  assert.deepEqual(now.log, { "2026-12-22": ["KN-01", "TR-01"] }); assert.deepEqual(now.dirty, ["TR-02"]);
});
test("a piece removed in one tab does not come back from another", () => {
  const box = browser(), a = tab(box); a.edit(S => { S.own.push(piece("u-aaaa")); });
  const b = tab(box); b.edit(S => { S.own = []; }); a.edit(S => { S.dirty.push("TR-02"); });
  assert.deepEqual(tab(box).S.own, []);
});
test("pull says whether anything changed elsewhere", () => {
  const box = browser(), a = tab(box), b = tab(box);
  b.edit(S => { S.dirty.push("TR-02"); });
  assert.equal(a.keep.pull(), true); assert.equal(a.keep.pull(), false); assert.equal(b.keep.pull(), false);
});
test("a change the browser refuses to store is reported and stays on screen", () => {
  const box = browser(), a = tab(box); a.edit(S => { S.dirty.push("TR-01"); });
  box.setItem = () => { throw new Error("full"); };
  assert.equal(a.edit(S => { S.dirty.push("TR-02"); }), false);
  a.keep.pull(); assert.deepEqual(a.S.dirty, ["TR-01", "TR-02"]);
});
test("unreadable saved data leaves the closet as it is", () => {
  const box = browser(), a = tab(box); box.setItem("closet", "{oops"); assert.equal(a.keep.pull(), false); assert.deepEqual(a.S, blank());
});

/* ── nothing dropped as the closet grows ── */
test("three years of outfits are all kept", () => {
  const log = {}; for (let i = 0; i < 1100; i++) log[day(i)] = ["t", "b"];
  assert.equal(Object.keys(cleanLog(log)).length, 1100);
});
test("five hundred pieces are all kept", () => {
  assert.equal(cleanOwn(Array.from({ length: 500 }, (_, i) => ({ id: "u-" + String(i).padStart(4, "0"), k: "top" }))).length, 500);
});

/* ── backup ── */
test("a backup restored into an empty closet gives the same closet", () => {
  const S = state({ log: { "2026-12-22": ["u-aaaa", "TR-01"] }, dirty: ["TR-01", "u-aaaa"], hidden: ["KN-01"], own: [piece("u-aaaa")], sound: false });
  const r = readBackup(packBackup(S, { "u-aaaa": PIC }, "2026-12-22"));
  assert.equal(r.error, undefined); assert.deepEqual(r.photos, { "u-aaaa": PIC }); assert.deepEqual(merge(blank(), r.state), S);
});
test("restoring keeps everything already here", () => {
  const here = state({ log: { "2026-12-21": ["KN-01", "TR-01"] }, dirty: ["KN-01"], own: [piece("u-aaaa", "top", "New name")] });
  const there = state({ log: { "2026-12-20": ["SH-02", "TR-02"], "2026-12-21": ["SH-02", "TR-02"] }, own: [piece("u-aaaa", "top", "Old name"), piece("u-bbbb")] });
  const m = merge(here, there);
  assert.deepEqual(m.log, { "2026-12-20": ["SH-02", "TR-02"], "2026-12-21": ["KN-01", "TR-01"] });
  assert.deepEqual(m.own.map(x => x.n), ["New name", "u-bbbb"]); assert.deepEqual(m.dirty, ["KN-01"]);
});
test("a piece washed since the backup does not go back in the wash", () => {
  const here = state({ own: [piece("u-aaaa")] }), there = state({ own: [piece("u-aaaa"), piece("u-bbbb")], dirty: ["u-aaaa", "u-bbbb"] });
  assert.deepEqual(merge(here, there).dirty, ["u-bbbb"]);
});
test("samples removed in the backup are removed here too", () => {
  assert.deepEqual(merge(state({ hidden: ["KN-01"], own: [piece("u-aaaa")] }), state({ hidden: ["KN-01", "SH-02"] })).hidden, ["KN-01", "SH-02"]);
});
test("a piece whose photo is not in the file is left out and counted", () => {
  const r = readBackup(packBackup(state({ own: [piece("u-aaaa"), piece("u-bbbb")] }), { "u-aaaa": PIC }, "2026-12-22"));
  assert.deepEqual(r.state.own.map(x => x.id), ["u-aaaa"]); assert.equal(r.lost, 1);
});
test("only real picture types are taken as photos", () => {
  const r = readBackup(packBackup(state({ own: [piece("u-aaaa")] }), { "u-aaaa": "data:image/svg+xml;base64,PHN2Zz4=" }, "2026-12-22"));
  assert.deepEqual(r.photos, {}); assert.equal(r.lost, 1);
});
test("other files are refused in plain words", () => {
  for (const t of ["", "hello", "null", "[]", "{}", '{"app":"other","v":1}', '{"app":"almira","v":1}']) assert.equal(readBackup(t).error, "That is not an Almira backup.");
  assert.equal(readBackup('{"app":"almira","v":2,"state":{"v":2}}').error, "That backup was made by a newer version of Almira.");
});
test("saved data in the first form this app used still opens", () => {
  const S = blank(); fill(S, { v: 2, log: { "2026-12-01": ["KN-01", "TR-01"], bad: 1 }, dirty: ["KN-01"], hidden: [], own: [{ id: "u-abcd1234", k: "bot", c: "BT-01", n: "Jeans", w: 400, h: 700, ww: .5 }], sound: true });
  assert.deepEqual(S.log, { "2026-12-01": ["KN-01", "TR-01"] }); assert.equal(S.own[0].ww, .5); assert.equal(S.own[0].n, "Jeans");
});
