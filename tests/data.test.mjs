// Run from the repo folder with: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { blank, cleanBin, cleanLog, cleanOwn, FACE, LARGE, lostPhotos, photosOf, fill, keeper, unsavedOf } from "../data.js";
import { merge, packBackup, readBackup } from "../backup.js";

const piece = (id, k = "top", n = id) => cleanOwn([{ id, k, c: "TP-01", n, w: 300, h: 280 }])[0];
const state = o => ({ ...blank(), ...o });
const PIC = "data:image/webp;base64,UklGRg==";
const day = i => new Date(Date.UTC(2020, 0, 1 + i)).toISOString().slice(0, 10);

/* ── two tabs on one closet ── */
function browser() { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, v); }, removeItem: k => { m.delete(k); } }; }
function tab(box) { const S = blank(), keep = keeper(box, "closet", "more", S); keep.pull(); return { S, keep, edit(fn) { keep.pull(); fn(S); return keep.put(); } }; }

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
  assert.equal(readBackup('{"app":"almira","v":4,"state":{"v":2}}').error, "That backup was made by a newer version of Almira.");
});
test("saved data in the first form this app used still opens", () => {
  const S = blank(); fill(S, { v: 2, log: { "2026-12-01": ["KN-01", "TR-01"], bad: 1 }, dirty: ["KN-01"], hidden: [], own: [{ id: "u-abcd1234", k: "bot", c: "BT-01", n: "Jeans", w: 400, h: 700, ww: .5 }], sound: true });
  assert.deepEqual(S.log, { "2026-12-01": ["KN-01", "TR-01"] }); assert.equal(S.own[0].ww, .5); assert.equal(S.own[0].n, "Jeans");
});

/* ── layers, shoes and vibes sit beside the first form, which stays as it was ── */
const kit = (id, k) => cleanOwn([{ id, k, c: "X", n: id, w: 300, h: 280 }], ["lay", "sho"])[0];
const FULL = ["KN-01", "TR-01", [["u-coat", true]], "u-shoe"];
const look = { o: ["KN-01", "TR-01"], d: { dark: .8, kinds: ["knit"] } };
const everything = () => state({ log: { "2026-12-22": FULL, "2026-12-21": ["SH-02", "TR-02"] }, own: [piece("u-aaaa"), kit("u-coat", "lay"), kit("u-shoe", "sho")],
  facts: { "u-aaaa": { kind: "knit", fit: 3 } }, vibes: [{ id: "street", n: "Street", like: [look] }], vibe: "street", layers: false });
/* What the version before layers did on every change: keep only what it knew, under the first key only. */
function oldTab(box) {
  const d = JSON.parse(box.getItem("closet")), log = {};
  for (const k in d.log) if (Array.isArray(d.log[k]) && d.log[k].length === 2) log[k] = d.log[k];
  return { edit(fn) { const S = { v: 2, log, dirty: d.dirty, hidden: d.hidden, own: d.own.filter(x => x.k === "top" || x.k === "bot"), sound: d.sound }; fn(S); box.setItem("closet", JSON.stringify(S)); } };
}
test("everything new is still there after a reload", () => {
  const box = browser(); tab(box).edit(S => Object.assign(S, everything())); assert.deepEqual(tab(box).S, everything());
});
test("the first key keeps its first form", () => {
  const box = browser(); tab(box).edit(S => Object.assign(S, everything())); const d = JSON.parse(box.getItem("closet"));
  assert.deepEqual(Object.keys(d).sort(), ["dirty", "hidden", "log", "own", "sound", "v"]);
  assert.deepEqual(d.log["2026-12-22"], ["KN-01", "TR-01"]); assert.deepEqual(d.own.map(x => x.id), ["u-aaaa"]);
});
test("a closet that uses nothing new writes nothing new", () => {
  const box = browser(); tab(box).edit(S => { S.dirty.push("TR-01"); }); assert.equal(box.getItem("more"), null);
});
test("a tab still running the old version cannot lose layers, shoes, details or vibes", () => {
  const box = browser(), now = tab(box); now.edit(S => Object.assign(S, everything()));
  oldTab(box).edit(S => { S.dirty.push("TR-02"); }); assert.deepEqual(tab(box).S, { ...everything(), dirty: ["TR-02"] });
  now.edit(S => { S.sound = false; }); assert.deepEqual(tab(box).S, { ...everything(), dirty: ["TR-02"], sound: false });
});
test("a day the old version replaced does not keep the layer and shoes of the outfit before", () => {
  const box = browser(); tab(box).edit(S => Object.assign(S, everything()));
  oldTab(box).edit(S => { S.log["2026-12-22"] = ["SH-02", "TR-02"]; }); assert.deepEqual(tab(box).S.log["2026-12-22"], ["SH-02", "TR-02"]);
});
test("a save that fails halfway leaves both keys as they were", () => {
  const box = browser(), a = tab(box); a.edit(S => Object.assign(S, everything())); const was = [box.getItem("closet"), box.getItem("more")], set = box.setItem;
  box.setItem = (k, v) => { if (k === "closet") throw new Error("full"); set(k, v); };
  assert.equal(a.edit(S => { S.dirty.push("TR-02"); S.layers = true; S.log["2026-12-20"] = FULL; }), false);
  assert.deepEqual([box.getItem("closet"), box.getItem("more")], was);
});
test("a change to new things only is seen by other tabs", () => {
  const box = browser(), a = tab(box), b = tab(box); a.edit(S => { S.dirty.push("TR-01"); }); b.keep.pull();
  a.edit(S => { S.vibe = "clean"; }); assert.equal(b.keep.pull(), true); assert.equal(b.S.vibe, "clean");
});
test("a piece changed from top to layer is not in the closet twice", () => {
  const box = browser(), a = tab(box); a.edit(S => { S.own = [kit("u-aaaa", "lay")]; });
  const d = JSON.parse(box.getItem("closet")); d.own = [piece("u-aaaa")]; box.setItem("closet", JSON.stringify(d));
  assert.deepEqual(tab(box).S.own.map(x => x.k), ["lay"]);
});
test("damaged new data is dropped without touching the rest", () => {
  const S = blank(); fill(S, { v: 2, log: { "2026-12-01": ["a", "b"] }, own: [] }, { v: 1, days: { "2026-12-01": ["a", "b", [["c"], 7, ["d", 1]], 4], x: 1 }, facts: { "u-aaaa": { fit: 9, kind: 4, open: 1 }, b: 3 }, vibes: [{ id: "Bad Id", n: "x" }, { id: "ok", n: "", like: 3 }, 5], vibe: 9, layers: "no" });
  assert.deepEqual(S.log, { "2026-12-01": ["a", "b", [["c", false], ["d", false]], null] });
  assert.deepEqual(S.facts, { "u-aaaa": { fit: 3 } }); assert.deepEqual(S.vibes, [{ id: "ok", n: "Vibe", like: [] }]); assert.equal(S.vibe, "any"); assert.equal(S.layers, true);
});

/* ── backups with everything ── */
const PICS = { "u-aaaa": PIC, "u-coat": PIC, "u-shoe": PIC };
test("a backup carries layers, shoes, details and vibes", () => {
  const r = readBackup(packBackup(everything(), PICS, "2026-12-22")); assert.equal(r.lost, 0); assert.deepEqual(merge(blank(), r.state), everything());
});
test("a backup carries the front view of a pair of shoes, and does without one that is missing", () => {
  const two = cleanOwn([{ id: "u-shoe", k: "sho", w: 700, h: 400, front: { w: 500, h: 9999 } }, { id: "u-coat", k: "lay", front: { w: 1, h: 1 } }], ["lay", "sho"]); assert.deepEqual(two[0].front, { w: 500, h: 4000 }); assert.equal(two[1].front, undefined); assert.deepEqual(photosOf(two[0]), ["u-shoe", "u-shoe" + FACE]);
  const S = state({ own: [two[0]], front: true }), P = { "u-shoe": PIC, ["u-shoe" + FACE]: PIC }, all = readBackup(packBackup(S, P, "")), one = readBackup(packBackup(S, { "u-shoe": PIC }, ""));
  assert.deepEqual(all.photos, P); assert.deepEqual(all.state.own, S.own); assert.equal(all.state.front, true); assert.equal(one.lost, 0); assert.deepEqual(one.photos, { "u-shoe": PIC }); assert.equal(one.state.own[0].front, undefined);
});
test("which way the shoes face is kept", () => { const box = browser(); tab(box).edit(S => { S.front = true; }); assert.equal(tab(box).S.front, true); });
test("a backup made before layers still restores", () => {
  const r = readBackup(JSON.stringify({ app: "almira", v: 1, state: { v: 2, log: { "2026-12-22": ["KN-01", "TR-01"] }, dirty: [], hidden: [], own: [piece("u-aaaa")], sound: true }, photos: PICS }));
  assert.equal(r.error, undefined); assert.deepEqual(r.state, state({ log: { "2026-12-22": ["KN-01", "TR-01"] }, own: [piece("u-aaaa")] }));
});
test("restoring adds vibes and details, and keeps the ones here", () => {
  const here = state({ facts: { a: { fit: 1 } }, vibes: [{ id: "street", n: "My street", like: [] }], own: [piece("u-bbbb")] });
  const m = merge(here, state({ facts: { a: { fit: 3 }, b: { fit: 2 } }, vibes: [{ id: "street", n: "Street", like: [look] }, { id: "v-1", n: "Rainy", like: [] }] }));
  assert.deepEqual(m.facts, { a: { fit: 1 }, b: { fit: 2 } });
  assert.deepEqual(m.vibes, [{ id: "street", n: "My street", like: [look] }, { id: "v-1", n: "Rainy", like: [] }]);
});

test("where a piece opens is saved with it, and nonsense is not", () => {
  const box = browser(), a = tab(box); a.edit(S => { S.facts["u-aaaa"] = { kind: "jacket", open: true, line: [40, 1.04, 60, 1, 50, 9, 51, 960] }; S.facts["u-bbbb"] = { kind: "jacket", line: [1, 2, "x"] }; });
  assert.deepEqual(tab(box).S.facts, { "u-aaaa": { kind: "jacket", open: true, line: [40, 1, 60, 1, 50, 9, 51, 100] }, "u-bbbb": { kind: "jacket" } });
});

/* ── saved outfits, and the occasions ── */
test("a saved outfit is still there after a reload, once, and goes into a backup", () => {
  const box = browser(); tab(box).edit(S => { S.saved = [["SH-01", "DN-01", [["KN-01", true]], "BT-01"], ["SH-01", "DN-01"]]; }); const S = tab(box).S; assert.equal(S.saved.length, 2); assert.deepEqual(S.saved[0], ["SH-01", "DN-01", [["KN-01", true]], "BT-01"]);
  const r = readBackup(packBackup(S, {}, "x")); assert.deepEqual(r.state.saved, S.saved); const here = { ...blank(), log: { "2026-12-20": ["a", "b"] }, saved: [["SH-01", "DN-01"], ["SH-02", "TR-01"]] }; assert.equal(merge(here, r.state).saved.length, 3);
});
test("nonsense among the saved outfits is dropped", () => {
  const box = browser(), k = "more"; tab(box).edit(S => { S.front = true; }); const d = JSON.parse(box.getItem(k)); d.saved = [["a", "b"], ["a", "b"], ["a"], 7, null, { a: 1 }]; box.setItem(k, JSON.stringify(d)); assert.deepEqual(tab(box).S.saved, [["a", "b"]]);
});
test("which list of vibes it is, is remembered", () => { const box = browser(); tab(box).edit(S => { S.vibes = [{ id: "work", n: "Work", like: [] }]; S.sets = true; }); assert.equal(tab(box).S.sets, true); assert.equal(tab(browser()).S.sets, false); });

/* ── nothing gets lost ── */
test("a piece is lost when its own photo is gone, not when only the front view is", () => {
  const own = [piece("u-aaaa"), { ...piece("u-bbbb"), k: "sho", front: { w: 9, h: 9 } }, piece("u-cccc")], has = k => ["u-aaaa", "u-bbbb"].includes(k);
  assert.deepEqual(lostPhotos(own, has), ["u-cccc"]); assert.deepEqual(lostPhotos([], has), []); assert.equal(LARGE, "~o");
});
test("the list of removed pieces is read with its times, and in the form it had before", () => {
  assert.deepEqual(cleanBin('[["u-aaaa",5000],["u-bbbb",9000]]'), [["u-aaaa", 5000], ["u-bbbb", 9000]]); assert.deepEqual(cleanBin('["u-aaaa"]'), [["u-aaaa", 0]]); assert.deepEqual(cleanBin('[["2026-12-22~d",7000],["2026-12-22",1],["u-aaaa~d",1],["tomorrow~d",1]]'), [["2026-12-22~d", 7000]], "the photo of a day waits for Undo too");
  for (const t of ["", null, "{", "7", '[7,[],["u-aaaa","x"]]']) assert.deepEqual(cleanBin(t).filter(([, at]) => at), []);
});
test("a piece counts as saved once it was in a backup, and one without a photo cannot be", () => {
  const own = ["u-aaaa", "u-bbbb", "u-cccc"].map(id => piece(id));
  assert.deepEqual(unsavedOf(own, null, []), ["u-aaaa", "u-bbbb", "u-cccc"]); assert.deepEqual(unsavedOf(own, { day: "2026-12-29", ids: ["u-aaaa"] }, ["u-cccc"]), ["u-bbbb"]); assert.deepEqual(unsavedOf(own, "nonsense", []), ["u-aaaa", "u-bbbb", "u-cccc"]);
});
test("a piece that is another kind here by now does not come back a second time", () => {
  const there = state({ own: [piece("u-dress"), piece("u-bbbb")], log: { "2026-12-20": ["u-dress", "u-bbbb"] } });
  assert.deepEqual(merge(state({ own: [piece("u-aaaa")] }), there, ["u-dress"]).own.map(x => x.id), ["u-aaaa", "u-bbbb"]);
  const m = merge(blank(), there, ["u-dress"]); assert.deepEqual(m.own.map(x => x.id), ["u-bbbb"], "also when nothing else is here"); assert.ok(m.log["2026-12-20"]);
});
