import { fillIcons, icon, iconOf } from "./icons.js?v=53";
import { BOUNCE, makeFeel } from "./feel.js?v=53";
import { makeDeck } from "./deck.js?v=53";
import { makeCover } from "./cover.js?v=53";
import { makeCalendar } from "./calendar.js?v=53";
import { alikePrint, cutReady, lab, loadImage, loadLarge, cutout, measure, printOf, toBlob, readURL } from "./cut.js?v=53";
import { blank, cleanBin, cleanIds, FACE, keeper, LARGE, lostPhotos, outfit, photosOf, sameOutfit, unsavedOf, withPiece } from "./data.js?v=53";
import { merge, packBackup, readBackup } from "./backup.js?v=53";
import { AHEAD, blankMore, DAYPIC, joinMore, moreKeeper, priceOf, rulesOf, sayCut, takeOut } from "./more.js?v=53";
import { around, bestFirst, habitsOf, ideas, lookbook, pickOutfit, seeded } from "./pick.js?v=53";
import { boost, eleven, ENOUGH, evidence, leans, learn, mean, sayings, sentence, usualOf } from "./taste.js?v=53";
import { CUT, CUT_FOR, KINDS, describe, factsOf, groupOf, grown, looksOf, oddOne, ownFirst, pairsOf, railOf, rails, rater, startVibes, wear } from "./style.js?v=53";
import { DEMO, FIRST18, T0, B0 } from "./samples.js?v=53";
import { cloth, draw, extent, feet, isOne, legsIn, pair, places, room, tuck } from "./figure.js?v=53";
import { guessLine, lineOf, shapeFrom } from "./layer.js?v=53";
import { SORTS, crown, extrasAt, layDown, placeOf, sameOn, sketched, swapped } from "./extras.js?v=53";
import { makeRail } from "./rail.js?v=53";
import { makeCord } from "./cord.js?v=53";
import { ORDER, W, clash, cur, look, makeStage, onlyOne } from "./stage.js?v=53";
import { LETTERS, askPicture, askWords, laidPicture, rivals, sized, whichOf, yearPicture } from "./share.js?v=53";
import { begin, sheets } from "./sheet.js?v=53";
import { addDays, aWear, COLOURS, colourName, counts, month, yearOf, ymd } from "./yours.js?v=53";

const DEMO_ID = new Set(DEMO.map(x => x.id)), SAMPLES = DEMO.filter(x => !x.retired);

const $ = id => document.getElementById(id);
const mod = (a, n) => ((a % n) + n) % n;
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const setText = (e, t) => { if (e.textContent !== t) e.textContent = t; };
/* What had the focus, found again by its data-f after it was drawn anew. A name can have quotation marks in it, so it is compared and not written into a selector. */
const again_ = (host, f) => f && [...host.querySelectorAll("[data-f]")].find(e => e.dataset.f === f) || null;

fillIcons(document); const moves = makeFeel({ still: matchMedia("(prefers-reduced-motion:reduce)").matches });

/* ───────────── dates ───────────── */
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], MO = MONTHS.map(m => m.slice(0, 3));
const pad = (v, k = 2) => String(v).padStart(k, "0");
const ISO = /^\d{4}-\d\d-\d\d$/;

/* ───────────── state: kept in this browser and nowhere else ───────────── */
// Keep these storage names: renaming them would hide clothes and logs already saved.
const KEY = "hunting-tooth-v2", OLD = "hunting-tooth-v1", MORE = "almira-extras", NEW = "almira-more", LATER_ = "almira-ahead", NOW = "almira-now";      // NOW: what was on when the page was last open
const S = blank(), M = blankMore();                           // S: the closet and the log, see data.js. M: everything that came later, see more.js
let box = null; try { box = localStorage; } catch (e) { }                    // a browser may refuse storage altogether; box.getItem then fails inside keeper, which copes
const firstVisit = (() => { try { return ![KEY, OLD, MORE, NEW, LATER_, NOW].some(k => box.getItem(k)); } catch (e) { return false; } })();
const keep = keeper(box, KEY, MORE, S), keepM = moreKeeper(box, NEW, M), keepA = moreKeeper(box, LATER_, M, AHEAD), pull = () => { const a = keep.pull(), b = keepM.pull(), c = keepA.pull(); return a || b || c; }, allMine = () => [...S.own, ...M.items]; keepM.pull(); keepA.pull();
/* What Rev is thinking of buying (M.think): it has a photo and details like a piece, but it is not in the closet, so nothing suggests it or counts it. */
const thoughts = () => Object.entries(M.think).map(([id, x]) => ({ ...x, id })), withPhotos = () => [...allMine(), ...thoughts()];
if (!keep.pull()) try {
  const o = JSON.parse(localStorage.getItem(KEY) ? "null" : localStorage.getItem(OLD) || "null");       // the first version logged a day number on a fixed 84-day cycle: turn each into the pair it stood for
  if (o && typeof o === "object") {
    const bots = [...B0, null];
    if (o.log && typeof o.log === "object") for (const k of Object.keys(o.log)) { const n = o.log[k]; if (ISO.test(k) && Number.isInteger(n) && n >= 0 && n < 84 && bots[n % 7]) S.log[k] = [T0[n % 12].c, bots[n % 7].c]; }
    S.dirty = cleanIds(o.wash).filter(c => DEMO_ID.has(c)); S.sound = o.sound !== false; keep.put();
  }
} catch (e) { }

/* photos of added pieces live in the browser's database, keyed by piece id */
const idb = (() => {
  let p = null;
  const open = () => p || (p = new Promise((res, rej) => { try { const r = indexedDB.open("hunting-tooth", 1); r.onupgradeneeded = () => r.result.createObjectStore("g"); r.onsuccess = () => { r.result.onclose = () => { p = null; }; res(r.result); }; r.onerror = () => rej(r.error); } catch (e) { rej(e); } }));
  const tx = (mode, fn) => open().then(db => new Promise((res, rej) => { const t = db.transaction("g", mode), q = fn(t.objectStore("g")); t.oncomplete = () => res(q && q.result); t.onerror = t.onabort = () => rej(t.error); }));
  const lim = q => Promise.race([q, new Promise((_, rej) => setTimeout(() => rej(new Error("slow")), 5000))]);      // a frame that may not use the database can leave a request unanswered
  /* A phone can close the store while Almira is in the background. So a try that fails begins again with a store opened anew, once; after a slow one that is left to the next try. */
  const ask = (mode, fn) => lim(tx(mode, fn)).catch(e => { p = null; if (e && e.message === "slow") throw e; return lim(tx(mode, fn)); });
  return { get: k => ask("readonly", s => s.get(k)), put: (k, v) => ask("readwrite", s => s.put(v, k)), del: k => ask("readwrite", s => s.delete(k)) };
})();
/* Keeps a photo, and says yes only when it is really there: a browser that is full or private can answer that all went well and keep nothing. */
/* A try that fails never takes away the photo that was there before. */
const store = async (k, blob) => { try { await idb.put(k, { blob }); } catch (e) { } try { const r = await idb.get(k); return !!(r && r.blob && r.blob.size === blob.size); } catch (e) { return false; } };
const NO_ROOM = "This browser could not keep the photo. Free up space or try a different browser.", keepLarge = async (id, file) => { try { return await store(id + LARGE, await loadLarge(file)); } catch (e) { return false; } };
/* absent: photos that are not there any more. true: it is there, but it cannot be read as a picture. */
const absent = new Map(), there = k => !absent.has(k);
const urls = new Map(), blobs = new Map(), have = (k, blob) => { dropPhoto(k); absent.delete(k); blobs.set(k, blob); urls.set(k, URL.createObjectURL(blob)); }, dropPhoto = k => { if (urls.has(k)) URL.revokeObjectURL(urls.get(k)); urls.delete(k); blobs.delete(k); delete pics[k]; };
let keeps = true, askAgain = 0, asks = 0;                    // keeps: false when the browser would not open the store of photos. A photo that could not be asked for is not gone: it is asked for again
async function loadOwn() {                                  // true when a photo turned up that was not loaded before, or turned out to be gone
  let more = false, fine = true;
  await Promise.all(withPhotos().flatMap(x => photosOf(x)).filter(k => !urls.has(k) && !absent.get(k)).map(async k => {
    let blob = null; try { const r = await idb.get(k); blob = r && r.blob; } catch (e) { fine = false; return; }
    if (urls.has(k)) return; if (blob) { more = true; have(k, blob); } else if (there(k)) { more = true; absent.set(k, false); }
  }));
  clearTimeout(askAgain); if (fine) asks = 0; else askAgain = setTimeout(ownPhotos, Math.min(60000, 3000 * 2 ** asks++));
  if (keeps !== fine) { keeps = fine; alone(); storeNote(); } return more;
}
/* The photos of one's own pieces come in, and with them the pieces. Until something is pressed, the outfit of the day is chosen from all of them. */
async function ownPhotos() { if (await loadOwn()) { rebuild(); if (!handled) { openToday(); renderAll(); } } }

/* NOW holds what is on, and backup: { day, ids } of the last backup. */
const nowKept = () => { try { const o = JSON.parse(box.getItem(NOW)); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } }, keepNow = o => { try { box.setItem(NOW, JSON.stringify({ ...nowKept(), ...o })); } catch (e) { } };
/* Every change goes through edit(): take in what other tabs saved, make the change, save, redraw. Returns false when the browser would not store it. */
const pieces = () => JSON.stringify([S.own, S.hidden, S.facts, M.items, M.away, M.think]);
function show(was, focus) { known = null; sndShow(); if (pieces() === was) { renderAll(); return; } rebuild(focus); loadOwn().then(more => { if (more) rebuild(focus); }); }
let unsaved = 0;
function edit(change, focus) {
  const was = pieces(); pull(); change(); const ok = keepA.put() && keepM.put() && keep.put(); show(was, focus); clearTimeout(unsaved);
  if (!ok) unsaved = setTimeout(() => toast("This browser would not save that change, so it will be gone after a reload. A backup keeps it.", "Save a backup", backup));      // after whatever the caller has to say
  return ok;
}
function catchUp() { const was = pieces(); if (pull()) show(was); else if (!keeps) { asks = 0; ownPhotos(); } }
addEventListener("storage", e => { if ([KEY, MORE, NEW, LATER_].includes(e.key)) catchUp(); }); addEventListener("focus", catchUp); addEventListener("pageshow", catchUp);
document.addEventListener("visibilitychange", () => { if (!document.hidden) catchUp(); });
/* Safari clears what a site has saved after a week of browsing without a visit, unless it was opened from the Home Screen. */
const forgets = () => /apple/i.test(navigator.vendor || "") && !matchMedia("(display-mode:standalone)").matches;
function storeNote() {
  $("store").textContent = keeps ? "Your pieces and your log are saved in this browser. They stay on this device." + (allMine().length && forgets() ? " This browser can clear them if you don't open Almira for a week, so save a backup." : "") : "This browser could not open the photos of your pieces. Close other tabs with Almira and open it again.";
}

/* ───────────── the closet: every piece, and the pegs it can hang on ───────────── */
const BY = new Map(), pics = {}, coming = new Map(), shapes = new Map(), cv = $("cv");
const still = matchMedia("(prefers-reduced-motion:reduce)").matches, facts = it => factsOf(it, S.facts[it.id]), opens = it => !!it && facts(it).open, worn = it => wear(it, S.facts[it.id]);
const tucked = it => { if (it && pics[it.id]) it.dy = tuck(it, cloth(pics[it.id])); };      // read from the photo each time, so clothes saved before this meet at the waist too
/* failed: photos that came with the app and did not arrive, by where they are. They are tried again, sooner at first, and at once when the connection is back. Until then what they show is not suggested. */
const failed = new Map(), arrived = x => !x || !failed.has(x.src) && !(x.front && failed.has(x.front.src)); let tryLater = 0, tries = 0, retell = 0;
const tryAgain = () => { for (const it of [...failed.values()]) photo(it); }, changed_ = () => { clearTimeout(retell); retell = setTimeout(() => { if (began && !finger) words(); }, 60); }; addEventListener("online", () => { tries = 0; tryAgain(); });
/* Loads a photo once. Resolves either way, so one lost photo never stops the rest. */
function photo(it) {
  if (it && it.front) return Promise.all([it, it.front].map(x => photo({ id: x.id, src: x.src }))); if (!it || !it.src) return Promise.resolve(); if (coming.has(it.src)) return coming.get(it.src);
  const p = new Promise(res => { const im = new Image(); im.onload = () => { pics[it.id] = im; if (failed.delete(it.src)) { tries = 0; changed_(); } tucked(BY.get(it.id)); res(); st.paint(); };
    im.onerror = () => { if (urls.get(it.id) === it.src) { res(); dropPhoto(it.id); absent.set(it.id, true); rebuild(); return; } coming.delete(it.src); if (!failed.has(it.src)) changed_(); failed.set(it.src, it); res(); clearTimeout(tryLater); tryLater = setTimeout(tryAgain, Math.min(60000, 3000 * 2 ** Math.min(tries++, 6))); }; im.src = it.src; }); coming.set(it.src, p); return p;
}
/* wanted: photos for what is on or was asked for; they come at once, and the outfit in front is the first. later: photos for what hangs further round the rail; they wait until the wanted ones are in, and come three at a time. */
let urgent = 1, atOnce = 0; const rowOf = new Map(), wanted = list => { urgent++; return Promise.all(list.filter(Boolean).map(photo)).finally(() => { urgent--; morePhotos(); }); };
const later = list => Promise.all(list.filter(x => x && x.src).map(it => { if (coming.has(it.src) && !it.front) return photo(it); if (!rowOf.has(it.src)) { const o = { it }; o.p = new Promise(r => { o.r = r; }); rowOf.set(it.src, o); morePhotos(); } return rowOf.get(it.src).p; }));
function morePhotos() { for (const [src, o] of rowOf) { if (urgent || atOnce >= 3) return; if (o.on) continue; o.on = true; atOnce++; photo(o.it).finally(() => { atOnce--; rowOf.delete(src); o.r(); morePhotos(); }); } }
/* A piece with its neck, and with its front line if it opens: what Rev set, or what came with a sample, or a guess from the outline. */
function shape(it) {
  const said = (S.facts[it.id] || {}).line, op = opens(it), key = [it.src, said, op].join(), layered = it.k === "lay" || facts(it).over; if (shapes.has(key)) return shapes.get(key); let r;
  if (said) r = shapeFrom(said, op); else if (it.neck && (!layered || it.neck.l.length > 1)) { const m = it.neck.l[it.neck.l.length - 1]; r = { neck: it.neck, ...(op && { seam: it.seam || [m, [it.ax * 100, 98]] }) }; } else if (isOne(it)) { const on = cloth(pics[it.id]); r = shapeFrom(guessLine((x, y) => on(x, y >> 1), it.ax, it.w / it.h * 2).map((v, i) => i % 2 ? v / 2 : v), false); }      // only its upper half has a neck to find
  else r = shapeFrom(guessLine(cloth(pics[it.id]), it.ax, it.w / it.h), op);
  const full = { ...it, ...r, seam: op ? r.seam : undefined }; shapes.set(key, full); return full;
}

/* ───────────── sound ───────────── */
let AC = null, lastTick = 0, handled = false;
/* Setting sound up can take a fifth of a second, so that is done while nothing moves; a browser only lets it be heard after a press. */
function tune() { if (!AC && S.sound) try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } }
function unlock() { handled = true; if (!S.sound) return; if (AC) { if (AC.state !== "running") AC.resume().catch(() => { }); } else setTimeout(() => { tune(); if (AC && AC.state !== "running") AC.resume().catch(() => { }); }, 60); }
function tick(k, land) {
  if (land && S.sound && navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(7);      // Android only: an iPhone gives web pages no way to do this
  if (!AC || !S.sound || AC.state !== "running") return; const t = AC.currentTime, hi = k === "top";
  if (!land) { if (t - lastTick < .060) return; lastTick = t; }
  const o = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain(), len = land ? .105 : .042;
  o.type = "triangle"; o.frequency.setValueAtTime(land ? (hi ? 290 : 190) : (hi ? 1050 : 740), t); o.frequency.exponentialRampToValueAtTime(land ? (hi ? 150 : 95) : (hi ? 490 : 330), t + len * .6);
  f.type = "bandpass"; f.frequency.value = land ? 340 : (hi ? 980 : 720); f.Q.value = land ? 1.2 : 3;
  g.gain.setValueAtTime(land ? .095 : .024, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(f); f.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + len + .01);
}

/* A page that is torn off: a short breath of noise. */
let paper = null; function rip(loud = 1) {
  if (S.sound && navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate([4, 18, 5, 14, 7]); if (!AC || !S.sound || AC.state !== "running") return; const t = AC.currentTime, len = .2, rate = AC.sampleRate;
  if (!paper) { paper = AC.createBuffer(1, Math.ceil(rate * len), rate); const d = paper.getChannelData(0); for (let i = 0; i < d.length; i++) { const u = i / d.length; d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * u) ** .6 * (.45 + .55 * Math.abs(Math.sin(u * 46))); } }
  const n = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); n.buffer = paper; f.type = "bandpass"; f.Q.value = .8; f.frequency.setValueAtTime(1500, t); f.frequency.exponentialRampToValueAtTime(3600, t + len); g.gain.value = .07 * loud; n.connect(f); f.connect(g); g.connect(AC.destination); n.start(t);
}

/* ───────────── where you stand (cover.js) ─────────────
   Close by there is one outfit in an arch, with the day and the names of its pieces. Further off there is the whole wardrobe. farOff: which of the two it was last. */
let farOff = false; const scene = $("scene"), near = makeCover({ today: $("today"), scene, stage: $("stage"), names: $("names"), threads: $("threads"), calendar: $("cal"), still, open: id => { unlock(); openOne(id); },
  moved(p) { rail.only(1 - p); if (p > .5 !== farOff) { farOff = p > .5; if (began) { bar(); tick("lay"); } } }, rested: stoodStill });
/* Standing still, in one place or the other. Close by nothing is chosen piece by piece, so what was open for that closes. */
function stoodStill(close) {
  const b = $("pullUp"), t = close ? "Open the wardrobe" : "Back to the outfit"; b.setAttribute("aria-expanded", !close); b.setAttribute("aria-label", t); b.title = t; setText(b.lastChild, t); if (close && N.at) tray(null); if (close && AK.on) closeAsk(); if (AK.on) askCover();
  if (!close && began && (nowKept().back || 0) < 3) keepNow({ back: (nowKept().back || 0) + 1 }); if (began) { thread(); if (close) sew(); }
}
$("pullUp").onclick = () => { unlock(); near.to(near.p < .5 ? 1 : 0); };

/* ───────────── what is on now ─────────────
   at: the kind being chosen by hand, or null. vibe: the one Shuffle aims for. own: built by hand, so no vibe's name fits it. A vibe is what an outfit is for or how it looks: an occasion or a style. */
const st = makeStage(cv, { pics, shape, wanted, tick, still, extras: () => ready_(E) }), N = { at: null, vibe: null, own: false };
st.lift(() => N.at === "top" && !!cur("lay") && !W.open);      // while a top is being chosen, a closed layer comes off so the top can be seen
const SLOT = { lay: "Layer", top: "Top", bot: "Bottom", sho: "Shoes", ext: "Extras" }, ONE = { one: "one-piece", lay: "layer", top: "top", bot: "bottom", sho: "pair of shoes", ext: "extra" };
/* E: the extras that are on, by id. They are not part of an outfit's own short form: which ones went with a day or a saved outfit is kept in M.with. */
let E = []; const extraOf = id => { const x = BY.get(id); return x && x.k === "ext" ? x.kind : undefined; }, ready_ = ids => (ids || []).map(id => BY.get(id)).filter(x => x && x.k === "ext" && x.src), owned = () => ready_(M.items.filter(x => x.k === "ext" && !M.away[x.id]).map(x => x.id)).sort((a, b) => SORTS.indexOf(placeOf(a.kind)) - SORTS.indexOf(placeOf(b.kind))), putE = id => { if (BY.has(id) && !E.includes(id)) E = swapped(E, id, extraOf); };
const withKey = k => typeof k === "string" ? k : JSON.stringify(k), withIt = k => M.with[withKey(k)] || [], keepWith = (k, ids) => { if (ids && ids.length) M.with[withKey(k)] = [...ids]; else delete M.with[withKey(k)]; }, sameExtras = ids => sameOn(ready_(ids).map(x => x.id), ready_(E).map(x => x.id));
const TOPS = () => W.top.items, BOTS = () => W.bot.items, title = it => it.n || (it.k === "ext" || isOne(it) ? kindName(it) : "Untitled " + (it.k === "sho" ? "shoes" : ONE[it.k])), dressed = () => !!cur("top") && (onlyOne() || !!cur("bot"));
/* Which peg a piece hangs on: a dress or a jumpsuit hangs where the tops do. What the first place is called while one is on. */
const pegOf = x => isOne(x) ? "top" : x.k, slotOf = k => k !== "top" || !onlyOne() ? SLOT[k] : KINDS.one[facts(cur("top")).kind] === KINDS.one.other ? "One-piece" : kindName(cur("top")), plain = () => TOPS().findIndex(x => !isOne(x) && !clash("top", x));
const here = () => ({ t: W.top.i, b: onlyOne() ? null : W.bot.i, l: W.lay.i, s: W.sho.i, open: W.open }), whole_ = p => !!p.top && (isOne(p.top) || !!p.bot), got = o => ({ top: TOPS()[o.t], bot: o.b === null ? null : BOTS()[o.b], lay: W.lay.items[o.l], sho: W.sho.items[o.s], open: o.open });
/* An outfit with a dress is written with the same piece as top and bottom. Its places have no bottom: b is null. */
const proper = o => ({ ...o, b: isOne(TOPS()[o.t]) ? null : o.b ?? W.bot.i });
const asSaved = ({ top, bot, lay, sho, open }) => whole_({ top, bot }) ? outfit(top.id, (bot || top).id, lay ? [[lay.id, !!open]] : [], sho && sho.id) : null, saved = () => asSaved(got(here()));
/* A saved outfit as pieces to draw. A piece whose photo is gone is left out. */
const asPieces = (v, ids) => { const f = id => { const x = BY.get(id); return x && x.src ? x : null; }, l = v[2] && v[2][0], top = f(v[0]); return { top, bot: v[0] === v[1] || isOne(top) ? null : f(v[1]), lay: l && f(l[0]), sho: v[3] && f(v[3]), open: !!(l && l[1]), ex: ready_(ids) }; };
const idsIn = v => [...new Set([v[0], v[1], ...(v[2] || []).map(x => x[0]), v[3]])].filter(Boolean);
const idsOn = day => [...idsIn(S.log[day]), ...withIt(day)], names = (v, ids) => [...idsIn(v).map(i => BY.get(i) ? title(BY.get(i)) : "a removed piece"), ...ready_(ids).map(title)].join(", ");
/* An outfit in words, from the outside in. The colour after a comma is left out, or the list would be hard to read. */
const short = n => n.split(",")[0].replace(/\S*-\S*/g, w => w.length > 10 ? w : w.replace(/-/g, "\u2060-\u2060")), named = (v, ids) => [((v[2] || [])[0] || [])[0], v[0], v[1] !== v[0] && v[1], v[3], ...ready_(ids).map(x => x.id)].filter(Boolean).map(i => BY.get(i) ? short(title(BY.get(i))) : "a removed piece").join(", ").replace(/^a /, "A ");
const hangs = id => { const x = BY.get(id); return !!x && ORDER.some(k => place(k, id) >= 0); };
const place = (k, id) => W[k].items.findIndex(x => (x && x.id) === (id || undefined) || !x && !id);

function rebuild(focus) {
  known = null;
  const was = ORDER.map(k => cur(k) && cur(k).id), cleared = FIRST18.every(c => S.hidden.includes(c)), out = x => S.hidden.includes(x.id) || cleared && !FIRST18.includes(x.id);
  BY.clear(); const both = x => x.front ? { ...x, front: { ...x, small: null, ...x.front, id: x.id + FACE, face: true, front: null } } : x; for (const x of DEMO) BY.set(x.id, both(x)); for (const x of S.own) BY.set(x.id, both({ ...x, src: urls.get(x.id), front: x.front && urls.has(x.id + FACE) ? { ...x.front, src: urls.get(x.id + FACE) } : null })); for (const x of M.items) BY.set(x.id, { ...x, src: urls.get(x.id), kind: (S.facts[x.id] || {}).kind }); for (const x of thoughts()) BY.set(x.id, { ...x, src: urls.get(x.id), kind: (S.facts[x.id] || {}).kind, think: true }); BY.forEach(tucked); E = E.reduce((on, id) => BY.has(id) && !M.away[id] ? swapped(on, id, extraOf) : on, []);
  const all = [...[...S.own, ...M.items.filter(isOne)].map(x => BY.get(x.id)).filter(x => x.src && !M.away[x.id]), ...SAMPLES.filter(x => !out(x)).map(x => BY.get(x.id))], of = k => all.filter(x => x.k === k);
  W.top.items = [...of("top"), ...of("one")]; W.bot.items = of("bot"); W.sho.items = of("sho"); W.lay.items = [null, ...of("lay"), ...of("top").filter(x => facts(x).over)];
  ORDER.forEach((k, j) => { const w = W[k]; let i = w.items.findIndex(x => x && x.id === was[j]); if (i < 0 || !was[j]) { if (was[j]) w.hold = false; i = k === "lay" ? 0 : Math.max(0, Math.min(w.i, w.items.length - 1)); } w.i = i; });
  const f = focus && BY.get(focus); if (f && f.k === "ext") putE(focus); else if (f && place(pegOf(f), focus) >= 0) { const k = pegOf(f); if (k === "bot" && onlyOne()) offOne(); W[k].i = place(k, focus); W[k].hold = true; N.own = true; if (f.k === "lay") W.open = opens(f); }
  if (!$("sh").hidden && SH.order.some(id => !BY.get(id) || !BY.get(id).src)) closeShare();      // another tab took away a piece on offer
  if (!$("one").hidden && !(BY.get(oneId) || {}).src) closeOne();
  sensible(); if (began) later([...all, ...owned()]).then(() => st.paint()); st.settle(); buildParts(); size(); renderAll();
}
let began = false;                                          // at the start only what is on is loaded; the rest follows once that is on screen
/* Off with a dress, for a top to go with a bottom. */
function offOne() { const i = plain(); if (i >= 0) { W.top.i = i; W.top.hold = false; } }
/* One piece cannot be the top and the layer at once, and only a piece that opens can be open. A dress has no bottom to lock, and without a single bottom only a dress can go on. */
function sensible() { if (!onlyOne() && !BOTS().length && TOPS().some(isOne)) { W.top.i = TOPS().findIndex(isOne); W.top.hold = false; } if (onlyOne()) W.bot.hold = false; if (cur("lay") && cur("lay") === cur("top")) { W.lay.i = 0; W.lay.hold = false; } if (!opens(cur("lay"))) W.open = false; }

/* ───────────── choosing: occasions, styles and Shuffle ───────────── */
const vibes = () => !S.vibes ? startVibes() : S.sets ? S.vibes : grown(S.vibes), inGroup = g => vibes().filter(v => groupOf(v) === g), vibeNow = () => vibes().find(v => v.id === N.vibe) || null;
const hung = () => Object.fromEntries(ORDER.map(k => [k, W[k].items.map(x => x && worn(x))])), FOR = { t: "top", b: "bot", l: "lay", s: "sho" };
/* The chance of each outfit: how well it suits the occasion, and own clothes before samples. Each occasion is weighed against the others, and so is each style, so they don't all land on the same outfits.
   sharp: for places that raise these odds to the third power, where what is not about the occasion must not grow with it. plain: without what Almira learned. */
function rated(v, P, sharp, plain) {
  const suit = rater(v, P, v ? inGroup(groupOf(v)) : [], true, mine_()), liked = favour(P, sharp, plain); return (list, ds) => { const all = liked.sees ? ds || looksOf(list, P) : ds, f = liked(list, all); return suit(list, all).map((c, i) => c * f[i]); };
}
/* Whether Rev wore two pieces together or saved them so. A day that was not quite right is no yes. */
const mine_ = () => pairsOf([...Object.entries(S.log).filter(([d]) => M.felt[d] !== -1).map(([, v]) => v), ...S.saved]);
/* What counts besides the occasion. sees: whether it looks at the qualities of an outfit. */
function favour(P, sharp, plain) {
  const on = Object.entries(FOR).map(([at, kind]) => [at, P[kind].map(x => x && { kind, demo: !!BY.get(x.id).demo })]), shares = new WeakMap(), power = sharp ? 1 / 3 : 1, know = plain ? null : learned();
  const share = list => { if (!shares.has(list)) shares.set(list, ownFirst(list.map(o => { const all = []; for (const [at, on_] of on) { const x = o[at] === null ? null : on_[o[at]]; if (x) all.push(x); } return all; }), list.map(() => 1), power)); return shares.get(list); };
  return Object.assign((list, ds) => { const s = share(list), b = know && boost(know.leans, (ds || looksOf(list, P)).map(eleven), know.usual, power); return b ? s.map((v, i) => v * b[i]) : s; }, { sees: !!know });
}
const wheelOf = k => ({ ids: W[k].items.map(x => x && x.id), cur: W[k].i, hold: W[k].hold });
const closet = () => ({ top: { ...wheelOf("top"), ...(TOPS().some(isOne) && { ones: TOPS().map(isOne) }) }, bot: wheelOf("bot"), ...(W.lay.items.length > 1 && { lay: { ...wheelOf("lay"), open: W.open, opens: W.lay.items.map(opens) } }), ...(W.sho.items.length && { sho: wheelOf("sho") }), log: S.log, today: forDay(), felt: M.felt, may: rules(), how: habitsOf(M.picks), tint: tint_() });
/* What Rev said about colours, for one piece at a time. */
const tint_ = () => { const { like, avoid } = M.you; return like.length || avoid.length ? id => { const x = BY.get(id), n = x && colourName(x.tone); return avoid.includes(n) ? -1 : like.includes(n) ? 1 : 0; } : undefined; };
/* What Rev never wears together or does not want to be shown. What Rev locked or put on by hand is no reason for a no, and an extra that is on counts as part of the outfit. */
const rules = () => { const on = ready_(E).map(x => x.id), held = ORDER.filter(k => W[k].hold && cur(k)).map(k => cur(k).id), may = onlyCase(drawable(rulesOf(M, [...held, ...on]), held), held); return on.length ? (ids, part) => may([...ids, ...on], part) : may; };
/* While Rev is away, only what is in the case is suggested (see trip.js). Extras are not packed, so they do not count. */
const away = () => M.trip && M.trip.away ? new Set(M.trip.days.flatMap(d => idsIn(d.o))) : null, onlyCase = (may, held) => { const bag = away(); return bag ? (ids, part) => ids.every(id => bag.has(id) || held.includes(id) || extraOf(id)) && may(ids, part) : may; };
/* A piece whose photo did not arrive is not suggested, unless Rev put it on. */
const drawable = (may, held) => failed.size ? (ids, part) => ids.every(id => held.includes(id) || arrived(BY.get(id))) && may(ids, part) : may;
/* The day the outfit is for: 0 is today, 1 tomorrow, and so on for a week. Each day keeps what was on for it, with its locks and its way back, for as long as Almira stays open. */
const DAY = { n: 0, of: new Map() }, dayAt = (n = DAY.n) => addDays(new Date(), n), forDay = () => ymd(dayAt());
const recent = [];                                         // what the last spins showed, so they move on
let wornOn = ymd(new Date());                               // the day what is on was put on
let today_ = { day: "", all: [] };                          // the outfits shown today, as qualities, the last twelve
const note = () => { wornOn = ymd(new Date()); if (today_.day !== wornOn) today_ = { day: wornOn, all: [] }; if (dressed() && !DAY.n) { today_.all.push(eleven(onScreen().d)); if (today_.all.length > 12) today_.all.shift(); } recent.unshift(ORDER.map(k => cur(k) && cur(k).id).filter(Boolean)); recent.length = Math.min(recent.length, 6); };
const goesWith = k => k === "bot" && onlyOne() && (W.top.hold || TOPS().length < 2), kept = () => ORDER.filter(k => W[k].hold), full = () => ORDER.every(k => W[k].hold || W[k].items.length < 2 || goesWith(k)), free = () => { for (const k of ORDER) W[k].hold = false; };
const tell = t => { setText($("say"), t || ""); if (t && near.p < .5) toast(t); };      // close by the button is too small for words
const dayN = () => Math.round(Date.parse(ymd(new Date())) / 864e5);
const partOf = d => d.getDay() % 6 ? "week" : "end"; let usual = {};      // what Rev last dressed for, on a weekday and on a weekend: the next such day opens on it
function choose(id) { if (full()) free(); N.own = false; N.vibe = id; N.at = null; usual[partOf(dayAt())] = id; }
/* Puts an outfit on and brings it round to the front. spun: how far the rail runs, in places, or 0 when it only has to come from where it hangs. */
function show_(o, spun) { reveal(); bringOn({ l: 0, s: 0, open: false, ...o }, spun); }
/* What Shuffle will leave alone, said on the button itself. */
function stays() {
  const on = kept(), left = ORDER.filter(k => !W[k].hold && W[k].items.length > 1 && !goesWith(k)), n = k => slotOf(k).toLowerCase(), some = k => k === "sho" || k === "top" && slotOf(k) === "Overalls"; if (!on.length || !dressed()) return dressed() && away() ? "Only from your case" : ""; if (!left.length) return "Everything is locked";
  if (on.length > 1 && left.length === 1) return "Only the " + n(left[0]) + (some(left[0]) ? " change" : " changes"); const real = on.filter(cur), none = real.length < on.length; if (!real.length) return "No layer";
  const t = real.map(n).join(" and "); return t[0].toUpperCase() + t.slice(1) + (real.length > 1 || some(real[0]) ? " stay" : " stays") + (none ? ", no layer" : "");
}

/* ───────────── what Almira learned (taste.js) ─────────────
   Worked out when it is first needed after something changed. usual: what outfits from Rev's own clothes are like. Samples never count. */
let known = null, usually = { key: "" };
function knows() {
  if (known) return known; const own = k => W[k].items.filter(x => x && !x.demo), P = { top: own("top"), bot: own("bot"), lay: [null, ...own("lay")], sho: own("sho") }, key = JSON.stringify(Object.values(P).map(l => l.map(x => x && [x.id, x.tone, S.facts[x.id]]))); if (!P.sho.length) P.sho.push(null);
  if (usually.key !== key) {
    const ones = P.top.filter(isOne); P.top = P.top.filter(x => !isOne(x)); const n = P.top.length * P.bot.length * P.lay.length * P.sho.length, rnd = seeded(1), w = Object.fromEntries(Object.entries(P).map(([k, l]) => [k, l.map(x => x && worn(x))])), at = i => { const o = {}; for (const [q, k] of [["s", "sho"], ["l", "lay"], ["b", "bot"], ["t", "top"]]) { o[q] = i % P[k].length; i = Math.floor(i / P[k].length); } return { ...o, open: opens(P.lay[o.l]) }; };
    const all = Array.from({ length: Math.min(n, 3000) }, (_, i) => at(n > 3000 ? Math.floor(rnd() * n) : i)).filter(o => !P.lay[o.l] || P.lay[o.l] !== P.top[o.t]), first = w.top.length; w.top.push(...ones.map(x => worn(x)));
    const more = ones.flatMap((_, t) => P.lay.flatMap((x, l) => P.sho.map((_, s) => ({ t: first + t, b: null, l, s, open: opens(x) })))).slice(0, 1500); usually = { key, usual: usualOf(looksOf([...all, ...more], w).map(eleven)) };
  }
  const { usual } = usually, isOwn = id => { const x = BY.get(id); return !!x && !x.demo; }, see = v => { const l = v[2] && v[2][0], w = id => id ? worn(BY.get(id)) : null; return eleven(describe({ top: w(v[0]), bot: w(v[1]), lay: l ? w(l[0]) : null, open: !!(l && l[1]), sho: w(v[3]) })); };
  const got_ = learn(evidence({ log: S.log, saved: S.saved, ctx: M.ctx, felt: M.felt, from: M.taste.from, today: ymd(new Date()), see, isOwn, usual }), usual); return known = { ...got_, usual, leans: leans(got_, M.pins) };
}
/* What it acts on, or null when there is nothing to act on. */
const learned = () => { if (!M.taste.on) return null; const k = knows(); return k.leans.some(Boolean) ? k : null; };
/* The others on the rail only change with it when it leans another way than before, not with every outfit worn. */
const leaning = () => { const k = learned(); return k ? k.leans.map(l => Math.round(l * 5)).join() : ""; };
let spins = 0;                                              // every fifth Shuffle goes without it, so the closet never narrows

/* Starts a movement in the styles over again. */
function again(e, name) { e.classList.remove(name); void e.offsetWidth; e.classList.add(name); }

/* Shuffle: another outfit for the same thing, around whatever is locked. sharp: the first look for something else is chosen more strictly. */
function spin(sharp, hard) { reveal(); again($("spin"), "spun"); if (!hard) cord.tug();
  unlock(); st.finish(); if (!dressed()) { tell("Add a top and bottom first"); return; }
  if (full()) { N.at = null; words(); tell(kept().length ? "Unlock a piece first" : "Add more clothes first"); return; }
  const v = vibeNow(), rate = rated(v, hung(), sharp === true, ++spins % 5 === 0), r = pickOutfit({ ...closet(), recent, rate: sharp === true ? l => rate(l).map(c => c ** 3) : rate }); if (r.none) { N.at = null; words(); tell(kept().length ? "Nothing else goes with what is locked" : "Nothing else is left to suggest"); return; }
  if (sharp !== true) before(); N.own = false; N.at = null; words();
  show_(proper({ t: r.top ?? W.top.i, b: r.bot, l: r.lay ?? W.lay.i, s: r.sho ?? W.sho.i, open: (r.lay ?? null) === null ? W.open : r.open }), 5 + Math.round((typeof hard === "number" ? hard : .3) * 5));
}
/* An occasion or a style pressed: the same closet, and whatever is locked, made for that. Pressed again, it spins. */
function dressFor(id) { st.finish(); if (!dressed()) return; if (id === N.vibe && !N.own) { spin(); return; } before(); choose(id); spin(true); }
/* Undo: the outfit before this one, with its locks and its vibe. */
const past = [], isOn = p => sameOutfit(p.v, saved()) && sameExtras(p.ex);
function before() { turnNo++; const v = saved(); if (!v) return; past.push({ v, ex: E, hold: ORDER.map(k => W[k].hold), vibe: N.vibe, own: N.own }); if (past.length > 50) past.shift(); }
const canUndo = () => past.some(p => !isOn(p) && idsIn(p.v).every(hangs));
function undoLook() {
  st.finish(); let p = past.pop(); while (p && (isOn(p) || !idsIn(p.v).every(hangs))) p = past.pop(); if (!p) { words(); return; } unlock();
  ORDER.forEach((k, i) => { W[k].hold = p.hold[i]; }); N.vibe = p.vibe; N.own = p.own; if (sameOutfit(p.v, saved())) { st.swap(() => { E = p.ex; }); words(); return; } E = p.ex; N.at = null; words(); show_(placesOf(p.v));
}

/* ───────────── building it by hand ─────────────
   What goes on by hand goes on at once and is locked: Shuffle and the vibes work around it. */
function puton(k, i, put) {                                  // put: how the picture follows, when a finger already moved it
  if (i < 0) return; if (!put) st.finish(); unlock(); const x = W[k].items[i], change = () => { if (k === "bot" && onlyOne()) offOne(); W[k].i = i; if (k === "lay") { W.open = opens(cur("lay")); if (cur("lay") && cur("lay") === cur("top")) W.top.i = Math.max(0, plain()); } if (!W[k].hold) N.snap = k; W[k].hold = true; N.own = true; sensible(); };
  const go = () => { before(); (put || st.swap)(change); note(); words(); }; if (put) { go(); return; } const me = ++turnNo; wanted([x]).then(() => { i = place(k, x && x.id); if (me === turnNo && i >= 0) go(); });      // its photo may take a moment: something pressed after it wins, and the list may be another one by then
}
/* An extra goes on, or comes off when it was on. It says nothing about the outfit, so no lock and no occasion changes. */
function pressExtra(id) { unlock(); st.finish(); wanted([BY.get(id)]).then(() => { if (!ready_([id]).length) return; before(); st.swap(() => { E = swapped(E, id, extraOf); }); wornOn = ymd(new Date()); tick("lay", true); words(); }); }
function tray(k) { reveal(); if (k) closeAsk();const prev=N.at; st.finish(); if (k && !(k === "ext" ? owned() : W[k].items).some(Boolean)) { openDlg(k); return; } N.at = k; if (k) near.to(1); words(); const at = document.querySelector('#wear [data-f="' + (k || prev) + 'pic"]'); if (at && !touch) at.focus({ preventScroll: true }); if (cur("lay")) st.dress(); }
function step(k, d) { if (k === "bot" && onlyOne() && plain() < 0) return; const list = W[k].items, n = list.length; if (n < 2) return; let i = W[k].i; do i = mod(i + d, n); while (clash(k, list[i]) && i !== W[k].i); if (i !== W[k].i) puton(k, i); }
function flip(open) { const l = cur("lay"); if (!opens(l) || W.open === open) return; st.finish(); W.open = open; sw(); st.flip(); words(); }

const oc = $("oc"), ocO = $("ocO"), ocC = $("ocC"); oc.remove();      // Open or Closed belongs to the layer, so it lives with the layer's own controls and never on top of the clothes
function sw() { oc.classList.toggle("shutd", !W.open); ocO.setAttribute("aria-pressed", W.open); ocC.setAttribute("aria-pressed", !W.open); }
ocO.onclick = () => flip(true); ocC.onclick = () => flip(false);
const btn = (cls, t, fn) => { const b = el("button", cls, t); b.type = "button"; b.onclick = fn; return b; };
/* The lock on a piece. Its word stays the same; the padlock closes and the button fills. */
const PADLOCK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path class="un" d="M4.900 8V4a3.100 3.100 0 0 1 6.200 0v.8"/><path class="on" d="M4.900 8V5.300a3.100 3.100 0 0 1 6.200 0V8"/><rect x="2.500" y="7.300" width="11" height="7.700" rx="1.600"/></svg>';
function lockBtn(k, big) { const b = btn((big ? "ico lock" : "lk") + (N.snap === k ? " snap" : ""), null, () => hold_(k)); b.innerHTML = PADLOCK; b.dataset.f = k + (big ? "lock2" : "lock"); b.setAttribute("aria-pressed", W[k].hold); b.title = W[k].hold ? "Unlock" : "Lock: Shuffle leaves it alone"; b.setAttribute("aria-label", "Lock the " + (k === "top" ? slotOf(k).toLowerCase() : ONE[k])); return b; }
const ABOUT_ = icon("about");
/* Held for a moment, a tile locks its piece, or lets it go. KEEP.done: the press that ends the hold means nothing more. */
const shown0 = {}, KEEP = { t: 0, done: false, at: null }; function hold_(k) { unlock(); W[k].hold = !W[k].hold; tick(k, true); if (W[k].hold) { N.snap = k; keepNow({ held: true }); } words(); }
function toKeep(p, k) {
  const off = () => { clearTimeout(KEEP.t); KEEP.at = null; p.parentNode && p.parentNode.classList.remove("holding"); }; p.addEventListener("pointerdown", e => { if (e.button) return; KEEP.done = false; KEEP.at = [e.clientX, e.clientY]; p.parentNode.classList.add("holding"); clearTimeout(KEEP.t); KEEP.t = setTimeout(() => { if (!KEEP.at) return; KEEP.done = true; hold_(k); setTimeout(() => { KEEP.done = false; }, 700); }, 420); });
  p.addEventListener("pointermove", e => { if (KEEP.at && Math.hypot(e.clientX - KEEP.at[0], e.clientY - KEEP.at[1]) > 9) off(); }); for (const t of ["pointerup", "pointercancel", "pointerleave"]) p.addEventListener(t, off); p.addEventListener("contextmenu", e => e.preventDefault());
}
/* The words on top: whose clothes these are, and what the outfit is for. Read together they say what Almira does, whoever is holding the phone. */
function said(v) {
  const on = dressed(), mine = ORDER.map(cur).filter(Boolean).filter(x => !x.demo).length, all = ORDER.map(cur).filter(Boolean).length, own = N.own || !v, end = own ? "," : groupOf(v) === "in" ? ", in" : ", for";
  setText($("line"), !on ? "Almira makes outfits from the clothes you own." : (mine === all ? "Made from the clothes you own" : mine ? "Made from yours and samples" : "Made from sample clothes") + end);
  setText($("vibe"), on ? own ? "Your pick" : v.n : "Add a " + (TOPS().length ? "bottom" : BOTS().length ? "top" : "top and a bottom")); $("app").classList.toggle("dressed", on); cats(on, own ? null : v.id);
}
/* What a day like this usually asks for. It stands first in the row. */
const suits_ = () => partOf(dayAt()) === "end" ? "weekend" : "everyday";
function cats(on, id) {
  const host = $("cats"), first = v => v.id === suits_(), list = [...inGroup("for").sort((a, b) => first(b) - first(a)), ...inGroup("in")], key = JSON.stringify(list.map(v => [v.id, v.n])); host.hidden = !on;
  if (host.dataset.key !== key) {
    host.dataset.key = key; host.textContent = ""; const own = el("span", null, "Your pick"); own.id = "ownT"; host.append(own); let g = "for";
    for (const v of list) { if (groupOf(v) !== g || host.children.length === 1) { g = groupOf(v); host.append(el("h3", null, g === "for" ? "Occasions" : "Styles")); } const b = btn(null, null, () => dressFor(v.id)); b.innerHTML = icon(iconOf(v.id)); b.append(el("span", null, v.n)); b.dataset.v = v.id; host.append(b); }
  }
  const was = host.dataset.on, now = id || "own"; host.firstChild.hidden = !!id; for (const b of host.querySelectorAll("button")) b.setAttribute("aria-pressed", b.dataset.v === id);
  if (on && was !== now) { host.dataset.on = now; const b = id ? host.querySelector('[data-v="' + id + '"]') : host.firstChild; host.scrollTo({ left: Math.max(0, b.offsetLeft - (host.clientWidth - b.offsetWidth) / 2), behavior: was === undefined || still ? "auto" : "smooth" }); }
}
/* What hangs on a wheel, what goes best with the rest of the outfit first. The order is made when the tray opens and stays while Rev tries one after the other, so nothing moves under the finger. */
const sorted = { k: null, ids: [] };
function inOrder(k, same) {
  const ids = W[k].items.map(x => x && x.id), had = same && sorted.k === k && sorted.ids.length === ids.length && sorted.ids.every(id => ids.includes(id)); if (had) return sorted.ids.map(id => ids.indexOf(id));
  const may = rules(), P = hung(), id = (q, i) => i === null || !P[q][i] ? null : P[q][i].id, now = { t: W.top.i, b: onlyOne() && k !== "top" ? null : W.bot.i, l: W.lay.i ? W.lay.i : null, open: W.open, s: W.sho.items.length ? W.sho.i : null };
  const l = !dressed() ? ids.map((_, i) => i) : bestFirst({ k, n: ids.length, now, none: k === "lay", opens: W.lay.items.map(opens), ones: TOPS().map(isOne), plain: Math.max(0, plain()), rate: rated(askFor(), P), odd: oddOne(P, mine_()), may: o => may([id("top", o.t), o.b === null ? null : id("bot", o.b), id("lay", o.l), id("sho", o.s)].filter(Boolean)) });
  sorted.k = k; sorted.ids = l.map(i => ids[i]); return l;
}
/* What is on: on a computer the left side, on a phone the column beside the outfit. Choosing a piece opens the tray: in the same place on a computer, and where the buttons are on a phone, with the column still there to go from piece to piece. */
const wide = () => innerWidth >= 1024;
function words() {
  sw(); tell(""); const v = vibeNow(), host = $("wear"), box = $("tray"), grid = $("grid"), now = box.querySelector(".now"), me = document.activeElement, f = host.contains(me) || box.contains(me) ? me.dataset.f : null, same = !box.hidden && grid.dataset.k === N.at, scroll = [grid.scrollLeft, grid.scrollTop];
  said(v); $("stage").setAttribute("aria-label", "On now: " + ([...ORDER.map(cur), ...ready_(E)].filter(Boolean).map(title).join(", ") || "nothing yet"));
  const rows = ORDER.filter(k => k !== "sho" || W.sho.items.length), canOpen = opens(cur("lay")); host.textContent = grid.textContent = now.textContent = ""; $("app").classList.toggle("build", !!N.at); box.hidden = !N.at;
  for (const k of rows) {
    const x = cur(k), gone_ = k === "bot" && onlyOne(), r = el("div", "r"), can = W[k].items.length > 1 && (x || W[k].hold), p = btn("pic" + (x ? "" : " none"), null, () => { if (KEEP.done) KEEP.done = false; else tray(N.at === k ? null : k); }); p.dataset.f = k + "pic"; r.dataset.part = k;
    p.setAttribute("aria-label", (x ? "Change " + slotOf(k).toLowerCase() + ": " + title(x) : "Add a " + ONE[k]) + (W[k].hold ? ", locked" : "")); p.setAttribute("aria-expanded", N.at === k); r.classList.toggle("at", N.at === k); r.classList.toggle("held", W[k].hold);
    if (gone_) { p.append(el("span", "slot", "With the " + slotOf("top").toLowerCase())); p.setAttribute("aria-label", "Bottom: goes with the " + slotOf("top").toLowerCase() + (plain() < 0 ? "" : ". Choose a bottom instead")); p.disabled = plain() < 0; } else { if (x) p.append(pic(look(x))); else p.innerHTML = icon(k); p.append(el("span", "slot", slotOf(k))); }
    if (x && shown0[k] && shown0[k] !== x.id) r.classList.add("fresh"); shown0[k] = x && x.id; r.append(p); if (can && !gone_) { r.append(lockBtn(k)); toKeep(p, k); } host.append(r);
  }
  if (dressed()) {                                          // the last place in the row: everything that finishes an outfit
    const on = ready_(E), r = el("div", "r extra"), p = btn("pic" + (on.length ? "" : " none"), null, () => tray(N.at === "ext" ? null : "ext")); r.dataset.part = "ext"; r.classList.toggle("at", N.at === "ext"); p.dataset.f = "extpic"; p.setAttribute("aria-expanded", N.at === "ext"); p.setAttribute("aria-label", on.length ? "Change extras: " + on.map(title).join(", ") : owned().length ? "Choose extras" : "Add a hat, a bag or another extra");
    if (on.length) { const w = el("span", "few"); for (const x of on.slice(0, 3)) w.append(pic(x)); p.append(w); } else p.innerHTML = icon("ext"); p.append(el("span", "slot", "Extras")); r.append(p); host.append(r);
  }
  const done = btn("t", "Done", () => tray(null)); done.dataset.f = "done";
  if (N.at === "ext") {
    grid.dataset.k = "ext";
    for (const x of owned()) { const b = btn("pic", null, () => pressExtra(x.id)); b.append(pic(x)); b.setAttribute("aria-label", title(x)); b.setAttribute("aria-pressed", E.includes(x.id)); b.dataset.f = x.id; grid.append(b); }
    const b = btn("pic none", null, () => openDlg("ext")); b.append(el("i", null, "+"), el("span", null, "Add")); b.setAttribute("aria-label", "Add an extra"); b.dataset.f = "addext"; grid.append(b);
    now.append(el("b", null, ready_(E).map(title).join(", ") || "No extras on"), done);
    if (same) [grid.scrollLeft, grid.scrollTop] = scroll;
  } else if (N.at) {
    const k = N.at, x = cur(k); grid.dataset.k = k;
    inOrder(k, same).forEach(i => { const y = W[k].items[i]; if (clash(k, y)) return; const b = btn("pic" + (y ? "" : " none"), y ? null : "No layer", () => puton(k, i)); if (y) b.append(pic(look(y))); b.dataset.f = k + i; b.setAttribute("aria-label", y ? title(y) : "No layer"); b.setAttribute("aria-pressed", i === W[k].i && !(k === "bot" && onlyOne())); grid.append(b); });
    now.append(el("b", null, x ? title(x) : k === "bot" ? "Goes with the " + slotOf("top").toLowerCase() : "No layer")); if (k === "lay" && canOpen) now.append(oc);
    if (W[k].items.length > 1 && (x || W[k].hold) && !(k === "bot" && onlyOne())) now.append(lockBtn(k, true));
    if (x) { const b = btn("ico", null, () => openOne(x.id)); b.innerHTML = ABOUT_; b.setAttribute("aria-label", "About " + title(x)); b.title = "About this piece"; b.dataset.f = k + "about"; now.append(b); }
    now.append(done); if (same) [grid.scrollLeft, grid.scrollTop] = scroll; else grid.scrollTo(0, 0);
  }
  if (f) { const e = document.querySelector(':is(#wear,#tray:not([hidden])) [data-f="' + f + '"]') || host.querySelector("button"); if (e) e.focus({ preventScroll: true }); }
  N.snap = null; instruments(); alternatives(); wearing(); dressCover(); asked(); thread(); $("undo").disabled = !canUndo(); remember(); askNow(); watch();
}
const isSaved = v => !!v && S.saved.some(x => sameOutfit(x, v)), savedSo = v => isSaved(v) && sameExtras(withIt(v));      // savedSo: with the extras that are on, too
const wornSo = (day, v) => sameOutfit(S.log[day], v) && sameExtras(withIt(day));
function wearing() {
  const d = forDay(), v = saved(), w = DAY.n ? !!M.plan[d] && sameOutfit(M.plan[d], v) && sameExtras(withIt(d)) : wornSo(d, v), l = $("log"), on = DAYS[dayAt().getDay()]; setText($("logL"), DAY.n ? w ? "Planned" : "Wear it " + (DAY.n === 1 ? "tomorrow" : "on " + on) : w ? "Wearing it" : "Wear it"); setText($("logS"), DAY.n ? w ? "Planned" : "Plan it" : w ? "Wearing it" : "Wear it");
  l.setAttribute("aria-pressed", w && dressed()); l.disabled = $("share").disabled = $("save").disabled = $("askGo").disabled = !dressed(); const k = savedSo(saved()); $("save").setAttribute("aria-pressed", k); $("save").title = k ? "Saved" : "Save"; calendar.mark();
}

/* Room for the outfit. On a phone the words are above it, the pieces beside it and the buttons below. The tray takes the place of the buttons, so choosing by hand never makes the outfit jump. */
function size() {
  const cs = getComputedStyle(scene), n = k => parseFloat(cs.getPropertyValue(k)) || 0, rise = n("--sheet") ? Math.max(0, $("low").offsetHeight - n("--s0")) : 0; scene.style.setProperty("--rise", rise + "px"); near.measure({ rise, lap: n("--lap") }); st.size(doorW()); rail.size(); hangCord(); fitCover(); sew();
}
const onSheet = () => parseFloat(getComputedStyle(scene).getPropertyValue("--sheet")) > 0;      // on a phone the buttons are on a sheet; elsewhere they stand beside the wardrobe
/* How near the outfit comes in the arch: as near as it can without touching the sides. */
function fitCover() {
  const cs = getComputedStyle(scene), n = k => parseFloat(cs.getPropertyValue(k)) || 0, b = st.box(); if (!b.W) return; const f = x => x && pics[x.id] ? shape(x) : null, o = { top: f(cur("top")), bot: f(cur("bot")), lay: f(cur("lay")), sho: null }, e = o.top || o.bot ? extent(o, pics) : { x0: -.5, x1: .5 }, edge = n("--side"), at = Math.max($("stage").offsetLeft, innerWidth < 1024 ? edge : 0);
  near.fit({ rail: b.rail, floor: b.floor, mid: doorW() + b.mid, half: Math.max(-e.x0, e.x1) * st.spot().U }, { col: n("--col"), edge: n("--edge"), top: n("--atop"), cover: n("--sheet") ? 26 : 0, foot: n("--foot") });
  const left = at + (near.arch ? near.arch.side : 0); scene.style.setProperty("--pl", left + "px"); scene.style.setProperty("--pt", $("stage").offsetTop + n("--atop") + 8 + "px"); if (near.arch) scene.style.setProperty("--pw", $("stage").offsetLeft + near.arch.x - left - 12 + "px");
}
new ResizeObserver(() => scene.style.setProperty("--ct", $("cal").offsetHeight + "px")).observe($("cal"));      // the tins stand under the calendar, which is higher on another day

/* Where the thread of each piece is sewn on: at its left edge, as it hangs there now, in pixels of the wardrobe. The edge of the cloth is looked up in a small drawing of the outfit. */
const small2 = el("canvas"), marked = el("canvas"); function seams() {
  const f = x => x && pics[x.id] ? shape(x) : null, o = { top: f(cur("top")), bot: f(cur("bot")), lay: f(cur("lay")) }, sho = f(look(cur("sho"))), { x, y, U } = st.spot(), b = st.box(), in_ = doorW(), k = 80, cx = 1.5 * k, cy = 1.5 * k, out = [], open = W.open ? 1 : 0; if (!o.top && !o.bot) return out;
  const g = small2.getContext("2d", { willReadFrequently: true }), drawn = imgs => { small2.width = 3 * k; small2.height = 3.4 * k; draw(g, o, imgs, { x: cx, y: cy, U: k, open }); return g.getImageData(0, 0, small2.width, small2.height).data; }, w = 3 * k, d = drawn(pics), side = u => { const row = Math.round(cy + u * k); for (let i = 0; i < w; i++) if (d[(row * w + i) * 4 + 3] > 150) return (i - cx) / k + .012; return null; };
  const at = places(o, pics, open), one = isOne(cur("top")), put = (x_, u, v) => { if (x_ && u !== null) out.push({ id: x_.id, name: short(title(x_)), x: in_ + x + u * U, y: y + v * U }); };
  if (o.lay && at.lay) { const v = at.lay.y + at.lay.h * .6; put(cur("lay"), side(v), v); }
  if (o.top && at.top) { const v = at.top.y + at.top.h * (one ? .5 : .46), seen = o.lay && !one && seenTop(d, drawn, o, { w, k, cx, cy }); if (seen) put(cur("top"), ...seen); else if (o.lay && !one) { let row = 0; while (row < cy && d[(row * w + cx) * 4 + 3] < 150) row++; put(cur("top"), 0, (row - cy) / k + .03); } else put(cur("top"), side(v), v); }      // one that does not show at all: at the neck of what is over it
  if (o.bot && at.bot) { const v = at.bot.y + at.bot.h * .52; put(cur("bot"), side(v), v); }
  if (sho) { const all = feet(sho, legsIn({ top: o.top, bot: o.bot }), pics), h = pair(sho).h, leg = at.bot || at.top, hem = leg ? y + (leg.y + leg.h) * U : 0; out.push({ id: cur("sho").id, name: short(title(cur("sho"))), x: in_ + x + (Math.min(...all.map(q => q.x - q.w / 2)) + .02) * U, y: Math.min(b.floor - h * .16 * U, Math.max(b.floor - h * .5 * U, hem + .03 * U)) }); }      // under a long hem it is the toe that shows
  for (const q of st.extras().slice(0, 2)) { const low = q.y > (sho ? .7 : .9); out.push({ id: q.e.id, name: short(title(BY.get(q.e.id))), x: in_ + x + (q.x - q.w / 2 + .02) * U, y: y + (q.y + (low ? q.h * .3 : 0)) * U, low }); } return out;      // what stands on the floor has its thread run along the floor
}
/* Where a top can be seen that is worn under a layer: the outfit is drawn once more with the top in one plain colour, and what differs is the top. */
function seenTop(d, drawn, o, { w, k, cx, cy }) {
  const img = pics[o.top.id]; marked.width = 200; marked.height = Math.round(200 * o.top.h / o.top.w); const m = marked.getContext("2d"); m.drawImage(img, 0, 0, marked.width, marked.height); m.globalCompositeOperation = "source-in"; m.fillStyle = "#f0f"; m.fillRect(0, 0, marked.width, marked.height);
  const e = drawn(Object.assign(Object.create(pics), { [o.top.id]: marked })), rows = []; let all = 0; for (let y = 0; y < cy; y++) { let n = 0, l = w, r = 0; for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (Math.abs(d[i] - e[i]) + Math.abs(d[i + 1] - e[i + 1]) + Math.abs(d[i + 2] - e[i + 2]) > 90) { n++; l = Math.min(l, x); r = x; } } rows.push([n, l, r]); all += n; }
  if (all < 24) return null; let sum = 0; const y = rows.findIndex(([n]) => (sum += n) >= all * .5), [, l, r] = rows[y]; return [(l + (r - l) * .3 - cx) / k, (y - cy) / k];
}
/* The names are sewn on once the outfit hangs still, and its photos are there. soon: it has all but stopped. */
let sewing = 0, sewn = ""; function sew(soon, wait = 40) {
  clearTimeout(sewing); sewing = setTimeout(() => {
    if (!began || !dressed() || rail.busy() && !soon || cabinet.classList.contains("shut")) return; if (ORDER.map(cur).map(look).some(x => x && !pics[x.id] && !failed.has(x.src))) { sewing = setTimeout(sew, 260); return; }
    const list = seams(), twice = n => list.filter(q => q.name === n).length > 1; fitCover(); near.tie(list.map(q => twice(q.name) ? { ...q, name: title(BY.get(q.id)) } : q));      // two of the same name are told apart by their colour
  }, wait);
}
/* The page takes the one of its three colours that stands out most from the clothes. Two that are as good take turns, by the outfit, so the same outfit always has the same one. */
function dressCover() {
  const key = JSON.stringify([saved(), E, W.open]); if (key !== sewn) { sewn = key; near.loose(); if (!rail.busy()) sew(); }
  const cs = getComputedStyle(document.documentElement), of = k => { const c = cs.getPropertyValue(k).trim(), o = [0, 0, 0]; if (/^#[0-9a-f]{6}$/i.test(c)) lab(...[1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), o, 0); return o; }, on = [cur("lay") || cur("top"), cur("bot")].filter(Boolean).map(worn), seed = [...key].reduce((n, c) => n * 31 + c.charCodeAt(0) | 0, 7);
  let best = 0, most = -1; ["--tint", "--tint2", "--tint3"].forEach((k, i) => { const [L, a, b] = of(k), far = Math.min(52, ...on.map(x => Math.hypot(x.L - L, x.a - a, x.b - b))) + (seed >>> i * 5 & 31) * .6; if (far > most) { most = far; best = i + 1; } }); if (scene.dataset.cover !== String(best)) { scene.dataset.cover = best; if (began) bar(); }
}
/* A press on the outfit opens the same choice as Change; a drag takes the piece along to the next one. */
cv.addEventListener("pointermove", e => { if (!e.buttons) cv.style.cursor = st.under(e.offsetX, e.offsetY) || rail.under(e.offsetX, e.offsetY) !== null ? "pointer" : ""; });
st.drag({ scale: () => near.scale, whole: () => near.p < .5, tap: k => { if (near.walking) return; tray(k); }, put: puton, nudge: step, rail: {
  grab() { st.finish(); rail.grab(); }, pull: dx => rail.pull(dx), drop(v) { const i = rail.drop(v); if (i !== RING.on) wearPlace(i, true); },
  tap(x, y) { const i = rail.under(x, y); if (i !== null) wearPlace(i); else if (near.p < .5 && !near.walking) near.to(1); }      // from close by, a press beside the outfit steps back
}, sliding: on => rail.dim(on) });
/* Leaves whatever is on top: a window, then a screen, then the tray. Escape does this, and so does Back on an Android phone while something is open over the outfit. */
const BOXES = { dlg: leaveDlg, ed: leaveEdit, vb: closeVb, sh: closeShare, one: backOne, lk: backLook, pl: closePlus, th: closeThink, ma: closeCopy };      // every window, and how it closes
sheets(BOXES);                                              // on a phone each one can also be pulled down, and a press beside it closes it (see sheet.js)
/* A screen that has a file of its own comes after the start. f(): fetches it, once. f.ready(): the same, and says so when it cannot be had. */
const apart = (load, make) => { let p = null; const f = () => p = p || load().then(make, () => { p = null; return null; }); f.ready = async () => await f() || (toast("This could not be loaded. Try again in a moment"), null); return f; };
/* What only photos need comes a moment after the start: fixing a cut-out by hand (over Add clothes or Edit, and no sheet: a finger draws in it), and many photos at once. */
let fix = null, batch = null, photos_ = null; const learnPhotos = () => photos_ = photos_ || Promise.all([import("./fix.js?v=53"), import("./batch.js?v=53"), cutReady()]).then(([f, b]) => { fix = f.makeFix($("fx"), () => { $("dlg").inert = $("ed").inert = fix.on; cover(); }); BOXES.fx = fix.leave; batch = b.makeBatch($("bt"), batchApp()); BOXES.bt = batch.close; return true; }, () => { photos_ = null; return false; }), photosReady = async () => !!batch || await learnPhotos() || (toast("This could not be loaded. Try again in a moment"), false);
function leave() { const b = fix && fix.on ? "fx" : Object.keys(BOXES).find(id => !$(id).hidden); if (b) BOXES[b](); else if (MANY.on) manyEnd(true); else if (!onOutfit()) view(UNDER[at_] || "outfit"); else if (AK.on) closeAsk(true); else if (N.at) tray(null); else if (near.p > .5) near.to(0); }
let watcher = null; const touch = matchMedia("(pointer:coarse)").matches;
function watch() {
  if (!touch || !window.CloseWatcher) return; const open = boxed() || !!N.at || AK.on || MANY.on;
  if (open && !watcher) { watcher = new CloseWatcher(); watcher.onclose = () => { watcher = null; leave(); watch(); }; } else if (!open && watcher) { watcher.onclose = null; watcher.destroy(); watcher = null; }
}
addEventListener("keydown", e => {
  if ($("picker").open) return;
  const k = e.key, field = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target && e.target.tagName); if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && k.toLowerCase() === "z" && !field && !boxed() && onOutfit()) { e.preventDefault(); undoLook(); return; }
  if (e.metaKey || e.ctrlKey || e.altKey) return; if (k === "Escape") { e.preventDefault(); leave(); return; }
  if (boxed() || !onOutfit()) return; const tag = e.target && e.target.tagName;
  if (k === "ArrowRight" || k === "ArrowLeft") { const d = k === "ArrowRight" ? 1 : -1; if (N.at === "ext") return; if (N.at || e.shiftKey) step(N.at || "top", d); else wearPlace(rail.p + d); e.preventDefault(); }
  else if (k === "ArrowUp" || k === "ArrowDown") { if (N.at || field) return; near.to(k === "ArrowDown" ? 1 : 0); e.preventDefault(); }
  else if ((k === " " || k === "Spacebar") && tag !== "BUTTON" && tag !== "INPUT") { e.preventDefault(); spin(); }
});
$("spin").onclick = () => spin(); $("undo").onclick = undoLook;

/* ───────────── the closet ───────────── */
const wears = id => Object.keys(S.log).filter(day => idsOn(day).includes(id)).length;
const times = n => n ? n === 1 ? "Worn once" : n === 2 ? "Worn twice" : "Worn " + n + " times" : "Not worn yet";
const dayShort = day => { const [y, m, d] = day.split("-").map(Number); return d + " " + MO[m - 1] + (y === new Date().getFullYear() ? "" : " " + y); };
const lastWorn = id => { const k = Object.keys(S.log).filter(k => idsOn(k).includes(id)).sort().pop(); return !k ? "" : k === ymd(new Date()) ? ", today" : ", last on " + dayShort(k); };
const pic = (it, late) => { const im = new Image(); im.alt = ""; im.decoding = "sync"; if (late) im.loading = "lazy"; im.draggable = false; if (it.small) im.onerror = () => { im.onerror = null; im.src = it.src; }; im.src = it.small || it.src; return im; };      // without a connection the small photo may be missing while the large one is there
/* Everything on rails, by what people call it, each piece as big as it is next to the others. */
const partsEl = $("parts"), hanging = () => [...W.lay.items.filter(x => x && x.k === "lay"), ...TOPS(), ...BOTS(), ...W.sho.items], everything = () => [...hanging(), ...owned()], kindName = it => { const f = facts(it).kind, k = (KINDS[it.k] || {})[f]; return k && f !== "other" ? k.n : railOf(it.k, f); };
function clearSamples() { let h; edit(() => { h = S.hidden; S.hidden = DEMO.map(x => x.id); }); toast("Samples put away.", "Undo", () => edit(() => { S.hidden = h; })); }
/* A row that goes on past the edge fades there, and only there. */
const edge = u => { u.classList.toggle("pastl", u.scrollLeft > 4); u.classList.toggle("paste", u.scrollWidth - u.clientWidth - u.scrollLeft > 4); }, seen = new ResizeObserver(l => l.forEach(e => edge(e.target))), edges = u => { u.addEventListener("scroll", () => edge(u), { passive: true }); seen.observe(u); };
/* Finding a piece: by its name, what it is, its colour and its brand, once there are many, and favourites once there are any. */
const HEART = '<svg class="heart" viewBox="0 0 16 15" aria-hidden="true"><path d="M8 14C3.500 10.700 1 8 1 5.100 1 2.900 2.600 1.300 4.600 1.300 6 1.300 7.300 2.100 8 3.400 8.700 2.100 10 1.300 11.400 1.300 13.400 1.300 15 2.900 15 5.100 15 8 12.500 10.700 8 14z"/></svg>', FEW = 12, F = { q: "", k: null };
const GROUPS = [["top", "Tops"], ["lay", "Layers"], ["one", "One-pieces"], ["bot", "Bottoms"], ["sho", "Shoes"], ["ext", "Extras"]], byRail = l => rails(l, x => facts(x).kind);
const finds = x => { if (F.k === "fav" && !(M.info[x.id] || {}).fav || GROUPS.some(([k]) => k === F.k) && x.k !== F.k) return false; if (!F.q) return true; const t = [title(x), kindName(x), railOf(x.k, facts(x).kind), colourName(x.tone), (M.info[x.id] || {}).brand || ""].join(" ").toLowerCase().split(/[^\p{L}\p{N}]+/u); return F.q.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).every(w => t.some(y => y.startsWith(w))); };
/* What the chips over the clothes offer: only what there is. k: the one that is pressed. */
function finder(all, away) {
  const n = k => all.filter(x => x.k === k).length, l = [[null, "All", all.length], ...GROUPS.map(([k, t]) => [k, t, n(k)]).filter(q => q[2]), ["fav", "Favourites", all.filter(x => (M.info[x.id] || {}).fav).length], ["think", "To buy", thoughts().length], ["away", "Put away", away.length]].filter(q => !q[0] || q[2]), host = $("kinds"), key = JSON.stringify(l), at = document.activeElement;
  if (!l.some(q => q[0] === F.k)) F.k = null; $("findB").hidden = all.length < FEW; if ($("findB").hidden) F.q = $("findQ").value = "";
  if (host.dataset.key !== key) { const had = host.contains(at), x = host.scrollLeft; host.dataset.key = key; host.textContent = ""; for (const [k, t, m] of l) { const b = btn("chip", null, () => { F.k = k; tick("lay"); arrive(partsEl, "come"); $("vCloset").scrollTop = Math.min($("vCloset").scrollTop, $("findB").offsetHeight); buildParts(); }); b.innerHTML = icon({ think: "buy", null: "all" }[k] || k); b.append(t, el("span", null, m)); b.dataset.k = k || ""; host.append(b); } host.scrollLeft = x; if (had) host.firstChild.focus({ preventScroll: true }); }
  for (const b of host.children) b.setAttribute("aria-pressed", b.dataset.k === (F.k || ""));
}
$("findQ").addEventListener("input", () => { F.q = $("findQ").value.trim(); buildParts(); }); edges($("kinds"));
/* How the clothes are arranged: by what they are, by colour, or by how often they were worn. */
let arranged = ["colour", "worn"].includes(nowKept().by) ? nowKept().by : "kind", worn_ = {};
function arrange_(l) {
  const at = x => GROUPS.findIndex(g => g[0] === x.k); if (arranged === "colour") return COLOURS.map(c => [c[0].toUpperCase() + c.slice(1), l.filter(x => colourName(x.tone) === c).sort((a, b) => at(a) - at(b) || b.L - a.L)]).filter(p => p[1].length);
  worn_ = {}; for (const d of Object.keys(S.log)) for (const id of idsOn(d)) worn_[id] = (worn_[id] || 0) + 1; const n = x => worn_[x.id] || 0, by = l.slice().sort((a, b) => n(b) - n(a)); return [["Worn the most", by.filter(x => n(x) > 2)], ["Now and then", by.filter(x => n(x) > 0 && n(x) < 3)], ["Still waiting", by.filter(x => !n(x))]].filter(p => p[1].length);
}
for (const i of document.querySelectorAll("#by input")) { i.checked = i.value === arranged; i.onchange = () => { moves.rearrange(() => [...partsEl.querySelectorAll(".pr")], () => { arranged = i.value; keepNow({ by: arranged }); buildParts(); }); tick("top"); }; }
/* One piece as it hangs on a rail or stands on a shelf. */
function tile_(it, press) { const b = btn("pr", null, press); b.dataset.id = it.id; b.setAttribute("aria-label", title(it)); b.append(pic(it, true)); if ((M.info[it.id] || {}).fav) { b.insertAdjacentHTML("beforeend", HEART); b.setAttribute("aria-label", title(it) + ", a favourite"); } return b; }
/* Opened from its picture, a piece is carried into its window. */
function openFrom(e, id, from) { const im = e && e.currentTarget && e.currentTarget.querySelector("img"), r = im && im.getBoundingClientRect(); openOne(id, from); moves.carry(r, $("oneP")); }
/* What has just come into sight comes in one after the other, once. */
const arriving = new Map(); function arrive(host, name) { clearTimeout(arriving.get(host)); host.classList.add(name); arriving.set(host, setTimeout(() => host.classList.remove(name), 1200)); }
/* How large the clothes hang: three to a row, four, or two. */
const SIZES_ = [3, 4, 2]; let cols = nowKept().cols; if (!SIZES_.includes(cols)) cols = 3; partsEl.dataset.cols = cols;
$("cGrid").onclick = () => { cols = SIZES_[(SIZES_.indexOf(cols) + 1) % 3]; keepNow({ cols }); moves.rearrange(() => [...partsEl.querySelectorAll(".pr")], () => { partsEl.dataset.cols = cols; }); tick("top"); };
moves.sway($("vCloset"), partsEl);
const stands = x => x.k === "sho" || x.k === "ext" && !/^(scarf|tie)$/.test(x.kind);
function buildParts() {
  let nth = 0; partsEl.textContent = ""; const all = everything(), lost = lostPhotos(allMine(), there), hidden_ = allMine().filter(x => M.away[x.id]).map(x => BY.get(x.id)).filter(x => x && x.src); alone(); finder(all, hidden_);
  if (lost.length) {
    const s = el("section", "rl lost"), h = el("div", "sh"), t = el("h3", null, "Photo missing"), ul = el("ul"); t.append(el("span", null, lost.length)); h.append(t); s.append(h, ul); partsEl.append(s);
    for (const id of lost) { const x = allMine().find(y => y.id === id), li = el("li"), add = btn("lnk", "Add the photo again", () => { againId = id; $("againF").click(); }), rm = btn("lnk", "Remove", () => removePiece(id)); li.innerHTML = HANGER; for (const b of [add, rm]) b.setAttribute("aria-label", b.textContent + ": " + title(x)); li.append(el("b", null, title(x)), add, rm); ul.append(li); }
  }
  /* All of it: one rail for each place it is worn. One place chosen: a rail for each kind. */
  const only = F.k === "think" || F.k === "away", shown_ = only ? [] : all.filter(finds), away = !F.k || F.k === "away" ? hidden_.filter(finds) : [], split = shown_.length > FEW && GROUPS.some(([k]) => k === F.k);
  $("by").hidden = only || all.length < FEW; const parts = arranged !== "kind" ? arrange_(shown_) : split ? byRail(shown_) : GROUPS.map(([k, t]) => [t, byRail(shown_.filter(x => x.k === k)).flatMap(r => r[1])]).filter(p => p[1].length);
  for (const [name, items] of [...parts, ...(away.length ? [["Put away", away]] : [])]) {
    const s = el("section", "rl"), h = el("div", "sh"), t = el("h3", null, name); if (arranged === "colour" && SWATCH[name.toLowerCase()]) { const d = el("i", "swatch"); d.style.background = SWATCH[name.toLowerCase()]; t.prepend(d); } t.append(el("span", null, items.length)); h.append(t, allOf_(name, items)); s.append(h);
    for (const l of [items.filter(x => !stands(x)), items.filter(stands)]) { if (!l.length) continue; const ul = el("ul"); if (stands(l[0])) ul.className = "shelf"; for (const it of l) { const li = el("li"); li.style.setProperty("--n", nth++); li.append(tile_(it, e => { if (HOLD.done) HOLD.done = false; else if (MANY.on) pickOne(it.id); else openFrom(e, it.id); })); if (arranged === "worn" && worn_[it.id]) li.firstChild.append(el("span", "count", worn_[it.id] + "×")); ul.append(li); } s.append(ul); }
    partsEl.append(s);
  }
  if (!MANY.on && (!F.k || F.k === "think") && !F.q && dressed()) wishes();
  if (!shown_.length && !away.length && !only) partsEl.append(el("p", "note", "Nothing here matches. "), btn("lnk", "Show everything", () => { F.q = $("findQ").value = ""; F.k = null; buildParts(); }));
  if (!F.k && !F.q && !TOPS().some(isOne)) for (const [k, list] of [["top", TOPS()], ["bot", BOTS()]]) if (!list.length) partsEl.append(btn("sec", "Add a " + ONE[k], () => openDlg(k)));
  const sm = $("samples"), shown = all.filter(x => x.demo).length, link = (t, fn) => btn("lnk", t, fn); sm.textContent = "";
  if (shown) sm.append((allMine().length ? shown + " of these are samples that came with the app. You can " : "These are samples that came with the app. Add your own, or "), link("put all " + shown + " samples away", clearSamples), ".");
  if (shown < SAMPLES.length) { if (shown) sm.append(" "); sm.append(link("Bring back " + (shown ? "the other " : "the ") + (SAMPLES.length - shown) + " samples", () => edit(() => { S.hidden = []; })), "."); }
  storeNote(); weigh(); if (MANY.on) manyShow();
}
/* What Rev is thinking of buying hangs behind the clothes, with the shop tag on. Behind it, the place for the next one. */
let wishKey = ""; const wishNow = () => JSON.stringify(thoughts().map(x => priceOn(x.id)));
function wishes() {
  const all = thoughts().sort((a, b) => (b.day || "") < (a.day || "") ? -1 : 1), s = el("section", "rl"), h = el("div", "sh"), t = el("h3", null, "Thinking of buying"), ul = el("ul"); wishKey = wishNow(); if (all.length) t.append(el("span", null, all.length)); h.append(t); s.append(h, ul);
  for (const x of all) {
    const it = BY.get(x.id), li = el("li"); if (!it || !it.src) { if (there(x.id)) continue; const b = btn("new", x.n + ": its photo is gone. Let it go", () => passOn(x.id)); li.append(b); ul.append(li); continue; }
    const b = tile_(it, e => { const r = e.currentTarget.querySelector("img").getBoundingClientRect(); openThink(x.id).then(() => moves.carry(r, $("thP"))); }); b.classList.add("wish"); b.setAttribute("aria-label", title(it) + ", not yours yet"); li.append(b); ul.append(li); buying().then(m => { if (m) b.append(m.tag(priceOn(x.id))); });
  }
  const li = el("li"); { const b = btn("new", null, () => openDlg(null, true)); b.innerHTML = icon("buy"); b.append(all.length ? "Something else?" : "Seen something? Try it with your clothes first"); li.append(b); } ul.append(li); partsEl.append(s);
}

/* ───────────── Closet: several pieces at once ─────────────
   on: a press on a piece chooses it instead of opening it. ids: the chosen ones. */
const MANY = { on: false, ids: new Set() }, HOLD = { t: 0, at: null, done: false }, OKAY = '<svg class="ok" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11"/><path d="M7 12.500l3.500 3.500L17 9"/></svg>';
const chosen = () => [...MANY.ids].map(id => BY.get(id)).filter(Boolean), isAway = x => x.demo ? S.hidden.includes(x.id) : !!M.away[x.id], isFav = x => !!(M.info[x.id] || {}).fav, every_ = (l, f) => l.length > 0 && l.every(f);
/* The button on a rail that takes all of it, or lets all of it go. */
function allOf_(name, items) { const b = btn("t all", "All", () => { const ids = items.map(x => x.id), full = ids.every(id => MANY.ids.has(id)); for (const id of ids) if (full) MANY.ids.delete(id); else MANY.ids.add(id); manyShow(); }); b.setAttribute("aria-label", "All " + items.length + ": " + name); return b; }
function manyShow() {
  for (const id of [...MANY.ids]) if (!partsEl.querySelector('.pr[data-id="' + id + '"]')) MANY.ids.delete(id);
  const l = chosen(), [away, fav, out] = $("many").querySelectorAll(".ma button"); partsEl.classList.add("many"); document.body.classList.add("picking"); $("many").hidden = false; $("cMany").hidden = true;
  for (const w of partsEl.querySelectorAll(".wish")) w.closest(".rl").remove(); for (const b of partsEl.querySelectorAll(".pr")) { b.setAttribute("aria-pressed", MANY.ids.has(b.dataset.id)); if (!b.querySelector(".ok")) b.insertAdjacentHTML("beforeend", OKAY); }
  setText($("manyN"), l.length ? l.length + " chosen" : "Choose pieces"); setText(away, every_(l, isAway) ? "Bring back" : "Put away"); setText(fav, every_(l, isFav) ? "Not a favourite" : "Favourite"); setText(out, every_(l, x => M.out[x.id]) ? "Suggest again" : "Don't suggest"); for (const b of $("many").querySelectorAll(".ma button")) b.disabled = !l.length;
}
const pickOne = id => { if (MANY.ids.has(id)) MANY.ids.delete(id); else MANY.ids.add(id); manyShow(); };
function manyStart(id) { MANY.on = true; MANY.ids.clear(); if (id) MANY.ids.add(id); manyShow(); if (!id) $("manyX").focus({ preventScroll: true }); watch(); }
function manyEnd(back) { if (!MANY.on) return; MANY.on = false; MANY.ids.clear(); partsEl.classList.remove("many"); document.body.classList.remove("picking"); for (const b of partsEl.querySelectorAll(".pr")) { b.removeAttribute("aria-pressed"); const o = b.querySelector(".ok"); if (o) o.remove(); } $("many").hidden = true; $("cMany").hidden = false; buildParts(); watch(); if (back) $("cMany").focus({ preventScroll: true }); }
/* What can be done with all of them, each with one Undo that gives every piece back what it had and touches nothing else. */
function manyDo(what) {
  const l = chosen(), ids = l.map(x => x.id), n = l.length, all = many(n, "piece"), are = n === 1 ? " is " : " are "; if (!n) return; if (what === "gone") { manyEnd(true); removePieces(ids); return; }
  const on = !every_(l, what === "away" ? isAway : what === "fav" ? isFav : x => M.out[x.id]), was = l.map(x => [x, what === "away" ? isAway(x) : what === "fav" ? isFav(x) : !!M.out[x.id]]), wasOn = E;
  const set = (x, yes) => { if (what === "fav") { const i = { ...M.info[x.id] }; if (yes) i.fav = true; else delete i.fav; if (Object.keys(i).length) M.info[x.id] = i; else delete M.info[x.id]; } else if (what === "away" && x.demo) S.hidden = yes ? cleanIds([...S.hidden, x.id]) : S.hidden.filter(y => y !== x.id); else if (yes) M[what][x.id] = true; else delete M[what][x.id]; };
  manyEnd(true); edit(() => { for (const x of l) set(x, on); }); buildParts();
  toast(all + are + (what === "away" ? on ? "put away" : "back in the closet" : what === "fav" ? (on ? "now " : "no longer ") + (n === 1 ? "a favourite" : "favourites") : on ? "not suggested any more" : "suggested again"), "Undo", () => { edit(() => { for (const [x, y] of was) set(x, y); }); buildParts(); if (wasOn.some(id => !E.includes(id))) { st.swap(() => { E = wasOn; }); words(); } });
}
$("cMany").onclick = () => manyStart(); $("manyX").onclick = () => manyEnd(true); for (const b of $("many").querySelectorAll(".ma button")) b.onclick = () => manyDo(b.dataset.do);
/* Holding a piece begins with that one. A finger that moves is scrolling. */
const letGo = () => { clearTimeout(HOLD.t); HOLD.at = null; };
partsEl.addEventListener("pointerdown", e => { const b = e.target.closest(".pr:not(.wish)"); HOLD.done = false; if (!b || MANY.on || e.button) return; HOLD.at = [e.clientX, e.clientY]; clearTimeout(HOLD.t); HOLD.t = setTimeout(() => { if (!HOLD.at) return; HOLD.at = null; HOLD.done = true; tick("lay", true); manyStart(b.dataset.id); }, 480); });
partsEl.addEventListener("pointermove", e => { if (HOLD.at && Math.hypot(e.clientX - HOLD.at[0], e.clientY - HOLD.at[1]) > 9) letGo(); }); for (const t of ["pointerup", "pointercancel", "pointerleave"]) partsEl.addEventListener(t, letGo); $("vCloset").addEventListener("scroll", letGo, { passive: true });
partsEl.addEventListener("contextmenu", e => { if (e.target.closest(".pr") && (HOLD.done || touch)) e.preventDefault(); });
partsEl.addEventListener("dragstart", e => { if (e.target.closest(".pr")) e.preventDefault(); });

/* A piece whose photo is gone keeps its name, its log and its details. Only the photo has to come back. */
const HANGER = '<svg viewBox="0 0 64 40" aria-hidden="true"><path d="M27 9a5 5 0 1 1 6.500 4.800Q32 14.500 32 17v1.500L58 33q2 3-1.500 3h-49Q4 36 6 33l26-14.500"/></svg>';
let againId = null; $("againF").addEventListener("change", async e => {
  const f = e.target.files[0], id = againId, x = allMine().find(y => y.id === id); e.target.value = ""; if (!f || !x) return;
  try {
    const r = cutout(await loadImage(f), { pair: x.k === "sho" || inTwo((S.facts[id] || {}).kind) }), m = measure(r.canvas, x.k, r.mode), blob = await toBlob(r.canvas); if (!(await store(id, blob))) { toast(NO_ROOM); return; }
    have(id, blob); edit(() => { const y = allMine().find(o => o.id === id); if (y) Object.assign(y, m); if (S.facts[id]) S.facts[id] = lineless(S.facts[id]); }); rebuild(); toast(title(x) + " is back" + (r.note ? ". " + r.note : "")); large(await keepLarge(id, f));
  } catch (err) { toast("That file could not be read as a photo. JPG, PNG and WebP work."); }
});
/* Pieces that no backup holds. Clothes live in this browser only, so this is said where they hang, and only as long as it is true. */
let lonely = 0; function alone(lost = lostPhotos(allMine(), there)) {
  const due = keeps ? 0 : allMine().filter(x => !urls.has(x.id) && there(x.id)).length; if (due) { $("alone").hidden = false; setText($("alone"), "The photos of " + many(due, "piece") + " have not opened yet. Almira keeps trying."); return; }
  const n = unsavedOf(allMine(), nowKept().backup, lost).length, p = $("alone"); p.hidden = $("safe").hidden = !n; p.textContent = ""; lonely = n; if (!n) return;
  const where = touch ? innerWidth < 600 || innerHeight < 480 ? "phone" : "tablet" : "computer"; setText($("safe"), many(n, "piece") + (n === 1 ? " is" : " are") + " only on this " + where + "."); p.append(many(n, "piece") + (n === 1 ? " is" : " are") + " only on this " + where + ". ", btn("lnk", "Save a backup", backup));
}

/* ───────────── one piece: what it is, how often it was worn, and with what ───────────── */
let oneId = null, oneBack = null, oneFrom = null;      // oneFrom: the outfit it was opened from, which comes back when it closes
/* What a piece was worn with, most often first: [[id, times, the last day], ...]. */
function wornWith(id) {
  const n = {}; for (const day of Object.keys(S.log).sort()) { const ids = new Set(idsOn(day)); if (ids.has(id)) for (const x of ids) if (x !== id && (hangs(x) || ready_([x]).length) && BY.get(x).src) n[x] = [x, (n[x] || [0, 0])[1] + 1, day]; }
  return Object.values(n).sort((a, b) => b[1] - a[1]).slice(0, 12);
}
function openOne(id, from) {
  const x = BY.get(id); if (!x) return; if ($("one").hidden) oneBack = document.activeElement; const again = oneId === id; oneId = id; if (from) oneFrom = from; const im = $("oneP"), list = $("oneL"), mates = wornWith(id), away = !!M.away[id]; im.src = x.small || x.src; if (x.src !== im.src) photo(x).then(() => { if (oneId === id) im.src = x.src; });
  oneWords(); list.textContent = ""; $("oneW").hidden = !mates.length;
  for (const [o, k, day] of mates) { const y = BY.get(o), li = el("li"), b = btn("pic", null, () => together(id, o, day)); b.setAttribute("aria-label", "Wear it with " + title(y) + ", worn together " + k + (k === 1 ? " time" : " times")); b.append(pic(look(y))); li.append(b, k + "×"); list.append(li); }
  setText($("oneOn"), away ? "Take it back out" : E.includes(id) ? "Take it off" : "Put it on"); $("oneAw").hidden = !!x.demo || away; askFront(S.own.find(o => o.id === id)); if (!again) { $("oneM").open = false; choosing = null; } oneDetails(); wearWith(id); if (!again) tied(id); $("one").hidden = false; cover(); if (!again) { $("one").querySelector(".dbox").scrollTop = 0; $("oneOn").focus({ preventScroll: true }); }
}
/* The next piece along the rail, as the closet is arranged now. */
function along(d) { const l = [...partsEl.querySelectorAll(".pr:not(.wish)")].map(b => b.dataset.id), i = l.indexOf(oneId); if (i < 0 || l.length < 2) return; oneSave(); openOne(l[mod(i + d, l.length)]); if (!still) $("oneP").parentNode.animate([{ transform: "translateX(" + d * 120 + "px) rotate(" + d * 10 + "deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 520, easing: "cubic-bezier(.3,1.3,.5,1)" }); tick("lay"); }
$("onePv").onclick = () => along(-1); $("oneNx").onclick = () => along(1); { let at = null; const h = $("oneHero"); h.addEventListener("pointerdown", e => { at = [e.clientX, e.clientY]; }); h.addEventListener("pointerup", e => { const x = at && e.clientX - at[0], y = at && e.clientY - at[1]; at = null; if (Math.abs(x) > 44 && Math.abs(x) > 1.6 * Math.abs(y)) along(x < 0 ? 1 : -1); }); h.addEventListener("pointercancel", () => { at = null; }); }
function oneNumbers(x, i, n) { const host = $("oneN3"), day = Object.keys(S.log).filter(d => idsOn(d).includes(x.id)).sort().pop(), per = x.demo ? "" : aWear(i.price, n), l = [[n || "0", n === 1 ? "time worn" : "times worn"], [day ? day === ymd(new Date()) ? "Today" : dayShort(day).split(" ").slice(0, 2).join(" ") : "Never", "last worn"], per ? [per, "a wear so far"] : [Object.keys(wornPairs(x.id)).length, "worn with"]]; host.textContent = ""; for (const [a, b] of l) { const d = el("div"); d.append(el("b", null, a), el("span", null, b)); host.append(d); } }
const wornPairs = id => Object.fromEntries(wornWith(id).map(x => [x[0], 1]));
function oneWords() { const x = BY.get(oneId), i = M.info[oneId] || {}; oneNumbers(x, i, wears(oneId)); $("oneHero").classList.toggle("floor", stands(x)); $("onePv").hidden = $("oneNx").hidden = !partsEl.querySelector('.pr[data-id="' + x.id + '"]'); setText($("oneT"), title(x)); setText($("oneS"), (x.k === "ext" && !x.n ? "" : kindName(x) + ". ") + (i.brand ? i.brand + ". " : "") + (M.away[oneId] ? " Put away." : M.out[oneId] ? " Not suggested." : "")); $("oneH").toggleAttribute("hidden", !i.fav); }
function closeOne() { if (oneId && BY.has(oneId)) oneSave(); const id = oneId; $("one").hidden = true; oneId = oneFrom = null; cover(); const b = oneBack && oneBack.isConnected && oneBack.offsetParent ? oneBack : document.querySelector('.view:not([hidden]) [data-id="' + id + '"]'); if (b) b.focus({ preventScroll: true }); }
function backOne() { const f = oneFrom; closeOne(); if (f) openLook(f); }
/* Everything a piece is tied to: the outfits it is planned for, saved in and was worn in, and the case it is packed in. Each one opens. */
function tied(id) {
  const today = ymd(new Date()), l = [], add = (v, ex, t, o) => { if ([...idsIn(v), ...ex].includes(id) && !l.some(q => sameOutfit(q.v, v)) && whole_(asPieces(v))) l.push({ v, ex, t, o }); }, host = $("oneDL"), t = M.trip, n = t ? t.days.filter(d => idsIn(d.o).includes(id)).length : 0;
  for (const d of Object.keys(M.plan).filter(d => d > today).sort()) add(M.plan[d], withIt(d), dayTitle(d).split(" ")[0], { day: d }); for (const v of S.saved) add(v, withIt(v), "Saved", { v }); for (const d of Object.keys(S.log).sort().reverse()) { if (l.length > 11) break; add(S.log[d], withIt(d), d === today ? "Today" : dayShort(d), { day: d }); }
  host.textContent = ""; $("oneD").hidden = !l.length; for (const { v, ex, t, o } of l.slice(0, 12)) { const li = el("li"), b = btn(null, null, () => { closeOne(); openLook({ ...o, from: id }); }); b.append(hang(asPieces(v, ex)), el("b", null, t)); b.setAttribute("aria-label", t + ": " + names(v, ex)); li.append(b); host.append(li); } host.scrollLeft = 0;
  $("oneC").hidden = !n; setText($("oneCt"), "In your case, for " + (n === t?.days.length ? "every day" : many(n, "day")) + " of the trip.");
}
$("oneCb").onclick = () => { closeOne(); view("trip"); };
for (const id of ["oneIL", "oneDL", "oneL", "oneNL", "lkL", "shIds", "trD", "akQ"]) edges($(id)); edges($("oneY").querySelector("ul"));
/* Wear it with: up to three outfits around this piece, each for another occasion it suits. The room for them is there at once, and they come a moment later, so the window opens without waiting. */
function wearWith(id) {
  const x = BY.get(id), host = $("oneIL"), k = pegOf(x), at = ORDER.includes(k) ? place(k, id) : -1, ones = TOPS().filter(isOne).length, set = inGroup("for").length ? inGroup("for") : vibes(); host.textContent = ""; const can = at >= 0 && (ones > 0 && k !== "bot" || TOPS().length > ones && BOTS().length > 0) && set.length > 0; $("oneI").hidden = !can; if (!can) return;
  const room_ = Math.min(3, isOne(x) ? W.lay.items.length * Math.max(1, W.sho.items.length) : (TOPS().length - ones) * BOTS().length + ones); for (let i = 0; i < room_; i++) host.append(el("li", "wait")); setTimeout(() => {
    if (oneId !== id) return; const P = hung(), l = around({ ...closet(), k, i: at, may: drawable(rulesOf(M, [id], true), [id]), raters: set.map(v => rated(v, P, true)), looks: o => looksOf(o, P), rnd: seeded(dayN() * 7 + [...id].reduce((n, c) => n * 31 + c.charCodeAt(0) | 0, 0)) }); host.textContent = ""; $("oneI").hidden = !l.length;
    for (const o of l) {
      const c = hang(got(o)), v = set[o.v], li = el("li"), b = btn(null, null, () => wearThis(c, o, () => { closeOne(); choose(v.id); free(); W[W.lay.items[o.l] && W.lay.items[o.l].id === id ? "lay" : k].hold = true; })); b.append(c, el("b", null, v.n)); b.setAttribute("aria-label", v.n + ": " + named(asSaved(got(o)))); li.append(b); host.append(li);
    }
  }, 40);
}
/* What Rev may add about a piece. All of it can be left out, and everything is kept as soon as it is filled in. */
const oneInfo = () => { const r = { brand: $("inB").value.trim().slice(0, 60), price: priceOf($("inP").value), got: ISO.test($("inG").value) ? $("inG").value : "", note: $("inN").value.trim().slice(0, 300), fav: $("oneV").getAttribute("aria-checked") === "true" }; return Object.fromEntries(Object.entries(r).filter(([, v]) => v !== "" && v !== undefined && v !== false)); };
function oneSave() { const id = oneId; if (!id) return; const next = oneInfo(), was = M.info[id] || {}; if (["brand", "price", "got", "note", "fav"].every(k => next[k] === was[k])) return; const fav = !!next.fav !== !!was.fav; edit(() => { if (Object.keys(next).length) M.info[id] = next; else delete M.info[id]; }); if (fav) buildParts(); if (oneId === id) oneWords(); }
/* What it is never worn with, and what it always comes with: two halves of a suit. choosing: which of the two is being filled in, or null. */
let choosing = null; const PAIRS = { never: ["oneN", "Not with…", "Press what it is never worn with.", "Shuffle and Ideas keep these apart.", "Never with "], suits: ["oneY", "Only with…", "Press what it always comes with.", "Shuffle and Ideas keep these together.", "Only with "] };
const meets = (a, b) => a.id !== b.id && (a.k === "top" && b.k === "top" ? facts(a).over || facts(b).over : a.k === "ext" && b.k === "ext" ? placeOf(a.kind) !== placeOf(b.kind) : isOne(a) || isOne(b) ? ![a, b].some(x => x.k === "bot" || x.k === "top" && !facts(x).over) && a.k !== b.k : a.k !== b.k), pairOf = (a, b) => [a, b].sort().join("|"), halves = (a, b) => meets(a, b) && ![a, b].some(x => x.k === "sho" || x.k === "ext");
function oneDetails() {
  const id = oneId, x = BY.get(id), i = M.info[id] || {}; $("inB").value = i.brand || ""; $("inP").value = i.price ?? ""; $("inG").value = i.got || ""; $("inG").max = ymd(new Date()); $("inN").value = i.note || ""; $("oneV").setAttribute("aria-checked", !!i.fav); $("oneO").setAttribute("aria-checked", !!M.out[id]); onePairs();
}
function onePairs() {
  const id = oneId, x = BY.get(id); for (const [list, [at_, ask, press, so, say]] of Object.entries(PAIRS)) {
    const row = $(at_), host = row.querySelector("ul"), open = choosing === list, has = y => !!M[list][pairOf(id, y.id)], all = everything().filter(y => (list === "suits" ? halves : meets)(x, y)), l = open ? all : all.filter(has), at = host.scrollLeft, b_ = row.querySelector("button"); host.textContent = ""; host.hidden = !l.length; setText(b_, open ? "Done" : ask); setText(row.querySelector("p"), open ? press : l.length ? so : "Nothing chosen."); row.hidden = !all.length;
    for (const y of l) { const li = el("li"), b = btn("pic", null, () => { const k = pairOf(id, y.id), on = !M[list][k]; edit(() => { if (on) { M[list][k] = true; delete M[list === "suits" ? "never" : "suits"][k]; } else delete M[list][k]; }); onePairs(); if (choosing) host.querySelector('[data-id="' + y.id + '"]').focus({ preventScroll: true }); else b_.focus({ preventScroll: true }); wearWith(id); }); b.dataset.id = y.id; b.append(pic(look(y))); b.setAttribute("aria-label", say + title(y)); b.setAttribute("aria-pressed", has(y)); li.append(b); host.append(li); } host.scrollLeft = at;
  }
}
for (const n of ["inB", "inP", "inG", "inN"]) $(n).addEventListener("change", oneSave); $("oneM").querySelector("form").addEventListener("submit", e => { e.preventDefault(); oneSave(); });
$("oneV").onclick = () => { $("oneV").setAttribute("aria-checked", $("oneV").getAttribute("aria-checked") !== "true"); oneSave(); };
$("oneO").onclick = () => { const id = oneId; edit(() => { if (M.out[id]) delete M.out[id]; else M.out[id] = true; }); $("oneO").setAttribute("aria-checked", !!M.out[id]); oneWords(); };
for (const [list, [at_]] of Object.entries(PAIRS)) $(at_).querySelector("button").onclick = () => { choosing = choosing === list ? null : list; $(at_).querySelector("ul").scrollLeft = 0; onePairs(); };
/* Off the pegs, but still in the closet: for clothes that wait for another season. */
function putAway(id) { const on = E.includes(id); edit(() => { M.away[id] = true; }); toast(title(BY.get(id)) + " is put away", "Undo", () => bringBack(id, on ? id : undefined)); }
function bringBack(id, focus) { edit(() => { delete M.away[id]; }, focus); }
$("oneAw").onclick = () => { const id = oneId; closeOne(); putAway(id); };
/* Two pieces the way they were worn together that day, both locked. */
function together(a, b, day) {
  const v = S.log[day]; closeOne(); view("outfit"); if (!v) return; st.finish(); before(); N.at = null; N.own = true; const o = here(), p = placesOf(v), has = id => id === a || id === b;
  if (has(v[0])) { o.t = p.t; W.top.hold = true; } if (has(v[1]) && p.b !== null) { if (o.b === null) o.t = p.t; o.b = p.b; W.bot.hold = true; } if (has(v[3])) { o.s = p.s; W.sho.hold = true; } if (((v[2] || [])[0] || []).some(has)) { o.l = p.l; o.open = p.open; W.lay.hold = true; }
  if (o.l && W.lay.items[o.l] === TOPS()[o.t]) { o.l = 0; o.open = false; W.lay.hold = false; } for (const id of [a, b]) if (extraOf(id)) putE(id); show_(proper(o));
}
/* A pair seen from the side stands sideways. With a photo from the front, each shoe stands under its own leg. */
const askFront = x => { $("oneF").hidden = !(x && x.k === "sho" && !x.demo && !x.front && x.w / x.h > 1.05); };
$("oneFb").onclick = () => $("oneFf").click(); $("oneFf").addEventListener("change", async e => {
  const f = e.target.files[0], id = oneId; e.target.value = ""; if (!f || !S.own.some(o => o.id === id)) return; $("oneFb").disabled = true;
  try {
    const { canvas } = cutout(await loadImage(f), { pair: true }), blob = await toBlob(canvas); if (!(await store(id + FACE, blob))) toast(NO_ROOM);
    else { have(id + FACE, blob); edit(() => { const y = S.own.find(o => o.id === id); if (y) y.front = { w: canvas.width, h: canvas.height }; }); rebuild(); toast("The shoes face you now"); if (oneId === id) askFront(S.own.find(o => o.id === id)); }
  } catch (err) { toast("That file could not be read as a photo. JPG, PNG and WebP work."); }
  $("oneFb").disabled = false;
});
$("oneX").onclick = backOne; $("oneOn").onclick = () => { const x = BY.get(oneId); closeOne(); if (!x) return; if (M.away[x.id]) { bringBack(x.id); toast(title(x) + " is back in the closet", "Undo", () => putAway(x.id)); return; } unlock(); view("outfit"); near.to(1, true); N.at = null; if (x.k === "ext") pressExtra(x.id); else puton(pegOf(x), place(pegOf(x), x.id)); };
$("oneEd").onclick = () => { const id = oneId; closeOne(); openEdit(id); }; $("oneRm").onclick = () => { const id = oneId; closeOne(); removePiece(id); };
const many = (n, one, more) => n + " " + (n === 1 ? one : more || one + "s");
function renderAll() {
  words(); setText($("cStat"), many(everything().length, "piece")); if (wishKey !== wishNow()) buildParts(); redraw(); if (LK) lookShow();
}
/* The page that is open, drawn anew. */
function redraw() { if (!$("vSet").hidden) { tasteShow(); picksShow(); youShow(); } if (!$("vIdeas").hidden) book(); if (!$("vYours").hidden) yours(); if (!$("vTrip").hidden) tripping().then(t => { if (t && at_ === "trip" && ready) t.show(); }); }

/* ───────────── before you buy: something seen with the clothes that are here (buy.js) ─────────────
   It is kept in M.think, with a photo and details like a piece, and hangs on a rail of its own with the shop tag on. thId: the one that is open. */
let thId = null, thBack = null; const priceOn = id => (M.info[id] || {}).price, ownOnes = () => { const l = hanging(), mine = l.filter(x => !x.demo); return mine.length ? mine : l; };
const buying = apart(() => import("./buy.js?v=53"), m => Object.assign(m.makeBuy($("th"), { wear: worn, draw: hangAll, clothes: ownOnes, get mine() { return mine_(); }, never: (a, b) => !!M.never[pairOf(a, b)], looks: looksWith, pic: x => pic(look(x)), title, price: priceOn, edges, edge }), { tag: m.tag }));
/* Three outfits with a piece that is not in the closet: it hangs there only as long as this takes. */
function looksWith(id) {
  const x = BY.get(id), k = pegOf(x), set = inGroup("for").length ? inGroup("for") : vibes(); if (!ORDER.includes(k) || !set.length) return []; const on = [W[k], ...(k === "top" && facts(x).over ? [W.lay] : [])]; for (const w of on) w.items.push(x);
  try { const P = hung(); return around({ ...closet(), k, i: W[k].items.length - 1, may: drawable(rulesOf(M, [id], true), [id]), raters: set.map(v => rated(v, P, true)), looks: o => looksOf(o, P), rnd: seeded(dayN() * 7 + id.charCodeAt(3)) }).map(o => { const p = got(o); return { n: set[o.v].n, p, say: set[o.v].n + ": " + [p.lay, p.top, p.bot, p.sho].filter(Boolean).map(title).join(", ") }; }); } finally { for (const w of on) w.items.pop(); }
}
async function openThink(id) {
  const b = await buying.ready(), x = BY.get(id); if (!b || !x || !x.think || !x.src) return; if ($("th").hidden) thBack = document.activeElement; thId = id; b.show(x); $("th").hidden = false; cover(); $("th").querySelector(".dbox").scrollTop = 0; $("thT").tabIndex = -1; $("thT").focus({ preventScroll: true });
}
function closeThink() { const id = thId; $("th").hidden = true; thId = null; cover(); const b = thBack && thBack.isConnected && thBack.offsetParent ? thBack : [...partsEl.querySelectorAll("[data-id]")].find(e => e.dataset.id === id) || partsEl.querySelector(".new"); if (b && b.offsetParent) b.focus({ preventScroll: true }); }
/* Bought: it becomes a piece like any other. Everything known of it stays with it. */
$("thB").onclick = async () => {
  const id = thId, x = M.think[id], b = await buying(); if (!x || $("thB").disabled) return; $("thB").disabled = true; if (b) await b.snip(still); $("thB").disabled = false; if (!M.think[id]) return; closeThink(); hold(); let was;
  edit(() => { was = M.think[id]; const { day: _, ...it } = was; delete M.think[id]; (IN_MORE.includes(it.k) ? M.items : S.own).push({ id, c: nextCode(it.k), ...it }); M.since[id] = ymd(new Date()); });
  moves.burst({ left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 }, 20); toast(title(BY.get(id)) + " is in your closet", "Undo", () => edit(() => { S.own = S.own.filter(o => o.id !== id); M.items = M.items.filter(o => o.id !== id); delete M.since[id]; M.think[id] = was; }));
};
function passOn(id) {
  const was = M.think[id], name = title(BY.get(id)), held = inHand(id); if (!was) return; if (thId === id) closeThink(); let said, back; edit(() => { said = S.facts[id]; delete M.think[id]; delete S.facts[id]; back = takeOut(M, id); }); toBin(id);
  toast(name + " is gone", "Undo", async () => { clearTimeout(bin.get(id)); bin.delete(id); binned(id); let fine = true; for (const [k, b] of await held) { const ok = await store(k, b); if (k !== id + LARGE) { have(k, b); fine = fine && ok; } } edit(() => { M.think[id] = was; if (said) S.facts[id] = said; back(); }); if (!fine) toast(NO_ROOM); });
}
$("thL").onclick = () => passOn(thId); $("thX").onclick = closeThink; $("thE").onclick = () => { const id = thId; closeThink(); openEdit(id); };

/* ───────────── actions ───────────── */
let toastT = 0, toastGo = null;
function toast(m, label, act, ms) {
  const t = $("toast"), again_t = t.classList.contains("on"); t.textContent = m;
  if (act) { const b = el("button", null, label); b.type = "button"; b.onclick = () => { t.classList.remove("on"); act(); }; t.append(b); }
  t.classList.add("on"); if (again_t && !still) t.animate([{ scale: .94 }, { scale: 1 }], { duration: 300, easing: "cubic-bezier(.3,1.6,.5,1)" }); toastGo = () => { clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), ms || (act ? 7000 : Math.max(2800, m.length * 65))); }; toastGo();
}
moves.flick($("toast"), () => { clearTimeout(toastT); $("toast").classList.remove("on"); }, held => { if (held) clearTimeout(toastT); else if (toastGo) toastGo(); });
/* A removed photo is kept until Undo is no longer on offer. Which ones those are is written down, so a photo is gone for good even when the app is closed before then. */
const BIN = "almira-bin", bin = new Map(), toGo = () => { try { return cleanBin(box.getItem(BIN)); } catch (e) { return []; } }, allOf = id => id.endsWith(DAYPIC) ? [id] : [id, id + FACE, id + LARGE];
const binned = (id, on) => { const l = toGo().filter(([x]) => x !== id); if (on) l.push([id, Date.now()]); try { if (l.length) box.setItem(BIN, JSON.stringify(l)); else box.removeItem(BIN); } catch (e) { } };
function empty(id) { clearTimeout(bin.get(id)); bin.delete(id); if (allMine().some(x => x.id === id) || M.think[id] || id.endsWith(DAYPIC) && M.shots[id.slice(0, 10)]) { binned(id); return; } const k = allOf(id); Promise.all(k.map(idb.del)).then(() => binned(id), () => { }); k.forEach(dropPhoto); }
addEventListener("pagehide", () => { for (const id of [...bin.keys()]) empty(id); });
/* What was left behind goes too, but not in the first ten seconds: another tab may still offer Undo for it. */
function sweep() { let left = false; for (const [id, at] of toGo()) if (!bin.has(id)) { if (Math.abs(Date.now() - at) > 10000) empty(id); else left = true; } if (left) setTimeout(() => { catchUp(); sweep(); }, 10200); }
sweep();
/* The photos of a piece, copied into memory, so Undo has them whatever happens to the stored ones. */
const inHand = id => Promise.all(allOf(id).map(async k => { try { const b = blobs.get(k) || ((await idb.get(k)) || {}).blob; return b && [k, new Blob([await b.arrayBuffer()], { type: b.type })]; } catch (e) { return null; } })).then(l => l.filter(Boolean));
const toBin = id => { bin.set(id, setTimeout(empty, 8000, id)); binned(id, true); };
const removePiece = id => removePieces([id]);
function removePieces(ids) {
  const wasOn = E, l = ids.map(id => BY.get(id)).filter(Boolean).map(it => { const [of, list] = M.items.some(x => x.id === it.id) ? [M, "items"] : [S, "own"], at = of[list].findIndex(x => x.id === it.id); return { it, id: it.id, of, list, at, was: of[list][at], said: S.facts[it.id], back: null, held: it.demo ? [] : inHand(it.id) }; }); if (!l.length) return;
  edit(() => { for (const x of l) if (x.it.demo) S.hidden = cleanIds([...S.hidden, x.id]); else { x.of[x.list] = x.of[x.list].filter(y => y.id !== x.id); delete S.facts[x.id]; x.back = takeOut(M, x.id); } }); for (const x of l) if (!x.it.demo) toBin(x.id);
  toast((l.length === 1 ? title(l[0].it) : many(l.length, "piece")) + " removed", "Undo", async () => {
    for (const { id } of l) { clearTimeout(bin.get(id)); bin.delete(id); binned(id); } let fine = true;      // the photos first, so no piece ever comes back without its own
    for (const { id, held } of l) for (const [k, b] of await held) { const ok = await store(k, b); if (k !== id + LARGE) { have(k, b); fine = fine && ok; } }
    edit(() => { for (const { it, id, of, list, at, was, said, back } of [...l].sort((a, b) => a.at - b.at)) if (it.demo) S.hidden = S.hidden.filter(x => x !== id); else if (was && !of[list].some(x => x.id === id)) { of[list].splice(at, 0, was); if (said) S.facts[id] = said; back(); } }, wasOn.find(id => ids.includes(id))); if (wasOn.some(id => !E.includes(id) && ids.includes(id))) { st.swap(() => { E = wasOn; }); words(); } if (!fine) toast(NO_ROOM);
  });
}
/* What a day is called: by its weekday when it is close, by its date when it is not. */
const asDate = day => { const [y, m, d] = day.split("-").map(Number); return new Date(y, m - 1, d); }, away_ = day => Math.round((Date.parse(day) - Date.parse(ymd(new Date()))) / 864e5), dateOf = day => { const d = asDate(day), y = d.getFullYear(); return d.getDate() + " " + MONTHS[d.getMonth()] + (y === new Date().getFullYear() ? "" : " " + y); };
const dayName = (day, cap) => { const n = away_(day), near = n === 0 ? "today" : n === 1 ? "tomorrow" : n === -1 ? "yesterday" : ""; return near ? cap ? near[0].toUpperCase() + near.slice(1) : near : Math.abs(n) < 7 ? DAYS[asDate(day).getDay()] : dateOf(day); }, dayTitle = day => Math.abs(away_(day)) < 2 ? dayName(day, true) : DAYS[asDate(day).getDay()] + " " + dateOf(day);
/* Everything that is kept of one day, so Undo brings all of it back. A coming day has its outfit in M.plan. It opens on that, and only what is worn goes into the log. */
const OF_DAY = ["plan", "with", "ctx", "felt", "shots"], ahead = day => away_(day) > 0, onDay = day => S.log[day] || ahead(day) && M.plan[day] || null, putIn = (o, k, v) => { if (v === undefined) delete o[k]; else o[k] = v; };
const dayNow = day => [S.log[day], ...OF_DAY.map(n => M[n][day])], setDay = (day, was) => edit(() => { putIn(S.log, day, was[0]); OF_DAY.forEach((n, i) => putIn(M[n], day, was[i + 1])); });
/* What else was shown on the day something was worn. Only for today, and only when there was a choice. */
const shownBy = (day, v) => day === ymd(new Date()) && day === today_.day && today_.all.length > 2 && sameOutfit(v, saved()) ? { m: mean(today_.all).map(n => Math.round(n * 100) / 100), own: N.own } : null;
function logDay(day, v, ex, quiet) {
  let was; const c = shownBy(day, v), plan = ahead(day), today = ymd(new Date()), at = day === today && !N.own && sameOutfit(v, saved()) ? N.vibe : null, ids = ready_(ex).map(x => x.id);
  edit(() => {
    was = dayNow(day); keepWith(day, ids); if (plan) { for (const d of Object.keys(M.plan)) if (d < today) { delete M.plan[d]; if (!S.log[d]) delete M.with[d]; } M.plan[day] = v; return; }
    S.log[day] = v; putIn(M.ctx, day, c || at ? { ...c, ...(at && { at }) } : undefined); if (!was[0] || !sameOutfit(was[0], v)) delete M.felt[day];
  });
  const had = plan ? was[1] : was[0]; if (quiet && !had) return; toast((had && !sameOutfit(had, v) ? "Replaced the outfit for " : plan ? "Planned for " : "Logged for ") + dayName(day), "Undo", () => setDay(day, was));
}
function clearDay(day) { let was; const shot = !!M.shots[day]; edit(() => { was = dayNow(day); delete S.log[day]; for (const n of OF_DAY) delete M[n][day]; }); if (shot) toBin(day + DAYPIC); if (was[0] || was[1]) toast("Cleared " + dayName(day), "Undo", () => setDay(day, was)); }
/* How it was: 1 for good, -1 for not quite, undefined for no answer. */
function feel(day, n) { let was; edit(() => { was = M.felt[day]; putIn(M.felt, day, n); }); toast(n > 0 ? "Good to know" : n < 0 ? "Noted. It will come up less often" : "Taken back", "Undo", () => edit(() => putIn(M.felt, day, was))); }
for (const id of ["spin", "log", "save", "add"]) moves.tap($(id));
$("log").onclick = () => { unlock(); st.finish(); if (!dressed()) return; const day = forDay(), v = saved(); if (!DAY.n) wornOn = day; if ($("log").getAttribute("aria-pressed") === "true") clearDay(day); else { logDay(day, v, E, true); moves.burst($("log")); fly("yours"); } };
/* The outfit that is on goes, small, to the tab that keeps it. */
function fly(name) {
  const to = document.querySelector('nav [data-view="' + name + '"]'); if (!to) return; const done = () => { to.classList.remove("got"); void to.offsetWidth; to.classList.add("got"); setTimeout(() => to.classList.remove("got"), 600); }; if (still) return;
  const a = cv.getBoundingClientRect(), b = to.getBoundingClientRect(), g = el("canvas", "ghost"), k = 40 / a.height; g.width = cv.width; g.height = cv.height; g.getContext("2d").drawImage(cv, 0, 0); g.style.width = a.width + "px"; g.style.height = a.height + "px"; document.body.append(g);
  g.animate([{ transform: "translate(" + a.left + "px," + a.top + "px)", opacity: .9 }, { opacity: .9, offset: .7 }, { transform: "translate(" + (b.left + b.width / 2 - a.width * k / 2) + "px," + (b.top + b.height / 2 - 20) + "px) scale(" + k + ")", opacity: 0 }], { duration: 520, easing: "cubic-bezier(.5,0,.3,1)" }).onfinish = () => { g.remove(); done(); tick("top", true); };
}
/* An outfit kept for later, without wearing it. */
function drop_(v) { const was = S.saved, had = withIt(v); edit(() => { S.saved = S.saved.filter(x => !sameOutfit(x, v)); keepWith(v); }); toast("Taken out of Saved", "Undo", () => edit(() => { S.saved = was; keepWith(v, had); })); }
$("save").onclick = () => { unlock(); if (!dressed()) return; st.finish(); const v = saved(); if (savedSo(v)) drop_(v); else { const had = isSaved(v); edit(() => { if (!had) S.saved = [v, ...S.saved]; keepWith(v, ready_(E).map(x => x.id)); }); fly("ideas"); toast(had ? "Saved the way it is now." : "Saved. It waits in Ideas.", "Show", () => { view("ideas"); const r = document.querySelector("#book [data-g=saved]"); if (r) r.scrollIntoView({ block: "center" }); }); } };
const sndShow = () => { $("snd").setAttribute("aria-checked", S.sound); };
$("snd").onclick = () => { const on = !S.sound; edit(() => { S.sound = on; }); if (S.sound) { tune(); unlock(); tick("top"); } };
sndShow();
const SIDE = { outfit: 0, ideas: 1, trip: 1.5, closet: 2, yours: 3, set: 3.5 }, rectOf = e => { const { left, top, width, height } = e.getBoundingClientRect(); return { left, top, width, height }; };
const VIEWS = { ideas: "vIdeas", closet: "vCloset", yours: "vYours", trip: "vTrip", set: "vSet" }, UNDER = { trip: "ideas", set: "yours" };      // a page under one of the screens
function view(name) {
  const tab0 = document.querySelector("nav [aria-pressed=true]"), box0 = tab0 && { ...rectOf(tab0) }, from_ = SIDE[at_] || 0, to_ = SIDE[name] || 0; document.body.style.setProperty("--dir", Math.sign(to_ - from_));
  document.querySelectorAll("nav button").forEach(b => b.setAttribute("aria-pressed", b.dataset.view === (UNDER[name] || name))); const tab1 = document.querySelector("nav [aria-pressed=true]"); if (tab1 !== tab0) moves.slide(box0, tab1); if (name !== at_ && name === "closet") arrive(partsEl, "come"); if (name !== at_ && name === "yours") arrive($("yoM"), "came"); const was = at_; for (const v in VIEWS) $(VIEWS[v]).hidden = v !== name; $("toast").classList.remove("on"); if (name !== "closet") manyEnd(); if (name !== "outfit") closeAsk(); cover(); trail(name);
  if (name === "outfit" && was !== name) sew();
  if (name === "ideas") { if (was !== name) { I.edit = null; I.run = Math.floor(Math.random() * 2 ** 31); $("vIdeas").scrollTop = 0; } book(); } if (name === "set") { tasteShow(); picksShow(); youShow(); if (was !== name) $("vSet").scrollTop = 0; } if (name === "yours") { if (was !== name) { const d = new Date(); Y.at = [d.getFullYear(), d.getMonth() + 1]; $("vYours").scrollTop = 0; } yours(); } if (name === "trip") tripping.ready().then(t => { if (!t || at_ !== "trip") return; if (was !== name) { t.fresh(); $("vTrip").scrollTop = 0; } if (ready) t.show(); });      // not before the photos are in: a case full of clothes that seem to be gone would be packed anew
}
/* What lies behind an open screen or window cannot be pressed or reached with the keyboard. */
const onOutfit = () => Object.values(VIEWS).every(id => $(id).hidden), boxed = () => Object.keys(BOXES).some(id => !$(id).hidden);
function cover() { const box = boxed(); for (const id of Object.values(VIEWS)) $(id).inert = box; $("head").inert = box; if (began) bar(); $("today").inert = box || !onOutfit(); watch(); }
/* Each screen has an address, so Back returns to the outfit instead of leaving, and a reload stays where it was. history holds the outfit, one screen, and on top of Ideas or Diary one more. in: how deep that is. */
const AT = { ideas: ["#ideas", "Ideas", 1], closet: ["#closet", "Closet", 1], yours: ["#diary", "Diary", 1], set: ["#settings", "Settings", 2], trip: ["#trip", "Pack for a trip", 2] }, MOVED = { "#3d": "outfit", "#vibes": "ideas", "#pairs": "closet", "#week": "yours", "#yours": "yours" }; let at_ = "outfit", going = false, moving = false;
function trail(name) {
  at_ = name; const [h, t, to] = AT[name] || ["", "", 0]; document.title = t ? t + " – Almira" : "Almira"; if (going || moving || location.hash === h) return; const at = Number(history.state && history.state.in) || 0;
  if (to < at) { going = true; history.go(to - at); } else if (to > at && (at || !location.hash)) { if (to - at > 1) history.pushState({ in: 1 }, "", AT[UNDER[name]][0]); history.pushState({ in: to }, "", h); } else history.replaceState(to ? history.state : null, "", h || location.pathname + location.search);
}
function goTo(name) {
  if (name === at_) return; moving = true; view(name); moving = false; trail(at_);
}
const fromAddress = () => Object.keys(AT).find(k => AT[k][0] === location.hash) || MOVED[location.hash] || "outfit";
addEventListener("popstate", () => { if (going) { going = false; trail(at_); return; } if (boxed()) { leave(); trail(at_); return; } goTo(fromAddress()); });
document.querySelector("nav").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.view === "outfit" && onOutfit()) { $("home").onclick(); return; } view(b.dataset.view); tick("lay"); });
/* The sign, or the tab that is open already: first back to the outfit, and from there it shuts the doors or opens them. */
$("home").onclick = () => { if (!onOutfit()) { view("outfit"); return; } if (N.at) tray(null); if (near.p > .5) { near.to(0); return; } openDoors(cabinet.classList.contains("shut"), true); };

/* ───────────── outfits in small: ideas, the week, saved ones ───────────── */
function hang(o) {
  const c = el("canvas"); if (!o) return c;
  const ex = o.ex || []; wanted([o.top, o.bot, o.lay, look(o.sho), ...ex]).then(() => requestAnimationFrame(() => {
    const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight, g = c.getContext("2d"), f = x => x && pics[x.id] ? shape(x) : null, p = { top: f(o.top), bot: f(o.bot), lay: f(o.lay), sho: f(look(o.sho)) }; if (!w || !p.top && !p.bot) return; c.width = w * d; c.height = h * d;
    const e = extent(p, pics), extra = extrasAt(ex.filter(x => pics[x.id]), p, pics, { side: .8 }), all = W.sho.items.length ? 2.27 : 2.12, U = Math.min(w / .82, h / all), { k, dy } = room(extra.reduce((r, q) => ({ x0: Math.min(r.x0, q.x - q.w / 2), x1: Math.max(r.x1, q.x + q.w / 2), y0: Math.min(r.y0, q.y - q.h / 2), y1: Math.max(r.y1, q.y + q.h / 2) }), e), { width: w, x: 0, U, edge: 7, high: h - 4, waist: () => h * 1.04 / all - 1 }); c.at = { x: w / 2 - (e.x0 + e.x1) / 2 * U * k, y: h * 1.04 / all + 1 + dy, U: U * k }; const at = { x: c.at.x * d, y: c.at.y * d, U: c.at.U * d }; draw(g, p, pics, { ...at, open: o.open ? 1 : 0 }); if (extra.length) { g.shadowColor = "rgba(28,34,37,.22)"; g.shadowBlur = .06 * at.U; g.shadowOffsetY = .045 * at.U; layDown(g, extra, pics, at); }
  })); return c;
}
/* A row of outfits, all at one scale and standing on one floor. */
function hangAll(list) {
  const all = list.map(() => el("canvas")); if (all.length) wanted(list.flatMap(o => [o.top, o.bot, o.lay, look(o.sho)])).then(() => requestAnimationFrame(() => {
    const d = Math.min(2, devicePixelRatio || 1), w = all[0].clientWidth, h = all[0].clientHeight, f = x => x && pics[x.id] ? shape(x) : null, P = list.map(o => ({ top: f(o.top), bot: f(o.bot), lay: f(o.lay), sho: f(look(o.sho)) })), E = P.map(p => p.top || p.bot ? extent(p, pics) : null), on = E.filter(Boolean); if (!w || !on.length) return;
    const U = Math.min(...on.map(e => Math.min(w * .9 / (e.x1 - e.x0), h * .92 / (e.y1 - e.y0)))), low = Math.max(...on.map(e => e.y1)), top = (h - (low - Math.min(...on.map(e => e.y0))) * U) / 2; all.forEach((c, i) => { const e = E[i]; if (!e) return; c.width = w * d; c.height = h * d; c.at = { x: w / 2 - (e.x0 + e.x1) / 2 * U, y: h - top - e.y1 * U, U }; draw(c.getContext("2d"), P[i], pics, { x: c.at.x * d, y: c.at.y * d, U: U * d, open: list[i].open ? 1 : 0 }); });
  })); return all;
}
/* Straight into an outfit seen somewhere else: the picture that was pressed flies to where it hangs on the first screen. o: places on the pegs. set: what else changes. */
const puts = o => { W.top.i = o.t; if (o.b !== null) W.bot.i = o.b; W.lay.i = o.l || 0; W.sho.i = o.s || 0; W.open = !!o.open; sensible(); st.settle(); rail.finish(); };
let landed = null;
function wearThis(c, o, set) {
  if (landed) landed(); const from = !still && c && c.at && c.getBoundingClientRect(), at = c && c.at; unlock(); st.finish(); before(); set(); view("outfit"); near.to(0, true); words(); puts(o); note(); words(); fitCover(); wanted(ORDER.map(cur)).then(() => { st.paint(); sew(); }); if (!from || !from.width) return;
  const g = el("canvas", "ghost"), to = st.spot(), r = cv.getBoundingClientRect(), z = r.width / cv.clientWidth, k = to.U * z / at.U; g.width = c.width; g.height = c.height; g.getContext("2d").drawImage(c, 0, 0); g.style.width = from.width + "px"; g.style.height = from.height + "px"; document.body.append(g); cv.style.opacity = 0;
  const a = g.animate([{ transform: "translate(" + from.left + "px," + from.top + "px)" }, { transform: "translate(" + (r.left + to.x * z - at.x * k) + "px," + (r.top + to.y * z - at.y * k) + "px) scale(" + k + ")" }], { duration: 420, easing: "cubic-bezier(.32,.72,0,1)", fill: "both" }); landed = () => { landed = null; a.cancel(); g.remove(); cv.style.opacity = ""; }; a.onfinish = () => { if (landed) landed(); };
}
/* What else there is to begin with: a picture, a trip, something in a shop. Each has its own shape, here as everywhere. */
const tripSays = () => { const t = M.trip; if (!t) return ["Pack for a trip", "Few clothes, an outfit a day"]; const bag = new Set(t.days.flatMap(d => idsIn(d.o))), n = t.got.filter(id => bag.has(id)).length; return ["Your trip", t.away ? "You are away now" : n === bag.size ? "Everything is packed" : n + " of " + bag.size + " packed"]; };
const besidesEl = $("ideasX"); function besides() {
  const n = thoughts().length, l = [["look", "Copy a look", "From a picture", openCopy], ["trip", ...tripSays(), () => view("trip")], ["buy", "Before you buy", n ? many(n, "thing") + " with a tag on" : "Try it with your clothes", () => { if (!n) { openDlg(null, true); return; } F.k = "think"; F.q = $("findQ").value = ""; buildParts(); view("closet"); $("vCloset").scrollTop = 0; }]], key = JSON.stringify(l); if (besidesEl.dataset.key === key) return; besidesEl.dataset.key = key; besidesEl.textContent = "";
  for (const [i, t, p, fn] of l) { const b = btn(null, null, fn), w = el("div"); b.innerHTML = icon(i === "add" ? "camera" : i); b.dataset.f = i; w.append(el("b", null, t), el("span", null, p)); b.append(w); besidesEl.append(b); }
}
/* Ideas: the same closet, made into an outfit for each occasion and in each style, and the outfits that were saved. Every kind is a row. run: which looks these are; the same number gives the same ones. edit: the row that is being changed. */
const I = { run: 1, edit: null, v: null, key: "" }, HEADS = { for: "Occasions", in: "Styles", saved: "Kept" }, listed = a => a.length > 1 ? a.slice(0, -1).join(", ") + " and " + a[a.length - 1] : a[0];
/* The deck: a dozen outfits for one occasion or style. What was kept goes to the saved ones, each with one Undo. */
const deck = makeDeck($("deck"), {
  draw: o => { const c = hang(got(o)), w = el("span", "who"); w.append(named(asSaved(got(o)))); return [c, w]; }, say: o => named(asSaved(got(o))), gone() { tick("lay"); },
  kept(o) { const v = asSaved(got(o)); if (!v || isSaved(v)) return; tick("top", true); moves.burst($("dkY"), 10); I.quiet = true; edit(() => { S.saved = [v, ...S.saved]; }); I.quiet = false; kept_(); toast("Kept", "Undo", () => { edit(() => { S.saved = S.saved.filter(x => !sameOutfit(x, v)); }); }); },
  tap: (o, c) => wearThis(c.querySelector("canvas"), o, () => choose(I.v)), moved: (o, i, n) => setText($("dkN"), i + 1 + " of " + n), out() { I.run = Math.floor(Math.random() * 2 ** 31); dealt(true); }
}, still);
function dealt(fresh) {
  const all = vibes(), v = all.find(v => v.id === I.v) || vibeNow() || all.find(v => v.id === suits_()) || all[0], P = hung(), key = JSON.stringify([v && v.id, I.run, ORDER.map(k => [W[k].items.map(x => x && x.id), W[k].hold && W[k].i]), M.never, M.suits, M.out, v && v.like.length]); I.v = v && v.id;
  for (const b of $("deckK").children) b.setAttribute("aria-pressed", b.dataset.v === I.v); if (!v || key === I.key && !fresh) return; I.key = key; const c = closet(); if (full() && kept().length) for (const k of ORDER) if (c[k]) c[k].hold = false;
  const seen = new Set(), l = lookbook({ ...c, raters: Array(12).fill(rated(v, P, true)), looks: x => looksOf(x, P), rnd: seeded(I.run + v.id.length * 97 + v.id.charCodeAt(0)) }).filter(o => { const k = o && keyO(o); return o && !seen.has(k) && seen.add(k); }); deck.set(l); $("deckW").classList.toggle("none", !l.length);
}
$("dkY").onclick = () => deck.go(1); $("dkX").onclick = () => deck.go(-1); $("dkOn").onclick = () => { if (deck.card) deck.card.click(); };
edges($("deckK")); function deckKinds() { const host = $("deckK"), all = [...inGroup("for"), ...inGroup("in")], key = JSON.stringify(all.map(v => [v.id, v.n])); if (host.dataset.key === key) return; host.dataset.key = key; host.textContent = ""; for (const v of all) { const b = btn("chip", null, () => { I.v = v.id; I.run = Math.floor(Math.random() * 2 ** 31); tick("lay"); dealt(); }); b.innerHTML = icon(iconOf(v.id)); b.append(v.n); b.dataset.v = v.id; host.append(b); } }
/* The ones that were kept, as they come in while the deck is played. */
function kept_() { const s = $("book").querySelector("[data-g=saved]"); if (s) savedRow(s.querySelector("ul")); }
function savedRow(ul) { ul.textContent = ""; for (const v of S.saved) { const li = el("li"), b = btn(null, null, () => openLook({ v })), t = "Kept: " + names(v, withIt(v)); b.dataset.f = t; b.setAttribute("aria-label", t); b.append(hang(asPieces(v, withIt(v)))); li.append(b); ul.append(li); } if (!S.saved.length) { const e = el("li", "empty"); e.innerHTML = icon("save"); e.append("Flick a card to the right, or press the ribbon on Today, and it waits here."); ul.append(e); } }
function book() {
  if (I.quiet) return; $("deckW").hidden = !dressed() || !!I.edit; if (dressed() && !I.edit) { deckKinds(); dealt(); }
  besides(); const host = $("book"), on = dressed(), at = host.contains(document.activeElement) && document.activeElement.dataset.f, was = Object.fromEntries([...host.querySelectorAll("[data-g]")].map(r => [r.dataset.g, r.querySelector("ul").scrollLeft])); host.textContent = ""; if (!on) I.edit = null; $("mix").hidden = !on || !!I.edit;
  const stuck = full() && kept().length > 0; setText($("bookP"), !on ? "" : stuck ? "Everything is locked, so these start fresh" : kept().length ? "Around what you locked" : "");
  if (!on) { const p = el("p", "note", "Add a top and a bottom to see outfits here."); host.append(p, btn("sec", "Add clothes", () => openDlg()), besidesEl); return; }
  const row = (g, tools = []) => { const s = el("section", "sect"), h = el("div", "sh"), ul = el("ul", "looks outs " + (I.edit === g ? "edit" : "strip")); s.dataset.g = g; h.append(el("h3", null, HEADS[g]), ...tools); s.append(h, ul); host.append(s); if (I.edit !== g) edges(ul); return ul; };
  const card = (ul, c, n, fn, say, i) => { const li = el("li"), b = btn(null, null, fn); b.dataset.f = say; b.setAttribute("aria-label", say); b.append(c); if (n) { const t = el("b"); t.innerHTML = i ? icon(i) : ""; t.append(el("span", null, n)); b.append(t); } li.append(b); ul.append(li); return li; };
  const c = closet(), P = hung(), mine = onScreen(); if (stuck) for (const k of ORDER) if (c[k]) c[k].hold = false;
  const made = g => {
    const all = inGroup(g), ed = I.edit === g, b_ = btn("t", ed ? "Done" : "Edit", () => { I.edit = ed ? null : g; book(); }); b_.dataset.f = "edit" + g; b_.setAttribute("aria-label", (ed ? "Done with " : "Edit ") + (g === "for" ? "occasions" : "styles")); const ul = row(g, [b_]), foot = el("p", "foot"), seen = new Set(), thin = [];
    const looks = all.length ? lookbook({ ...c, raters: all.map(v => rated(v, P, true)), looks: list => looksOf(list, P), rnd: seeded(I.run) }) : [];
    all.forEach((v, i) => {
      const o = looks[i], key = o && [o.t, o.b, o.l, o.open, o.s].join(); if (!ed && (!o || seen.has(key))) { thin.push(v.n); return; } seen.add(key); const pic_ = hang(o && got(o)), li = card(ul, pic_, v.n, () => { if (o) wearThis(pic_, o, () => choose(v.id)); }, v.n, iconOf(v.id)), b = li.firstChild; b.disabled = ed;
      if (!ed) return; const does = el("div", "do"), act = (t, fn, on) => { const x = btn("t", t, fn); x.setAttribute("aria-label", t + ": " + v.n); if (on != null) x.setAttribute("aria-pressed", on); does.append(x); }, has = v.like.some(y => sameOutfit(y.o, mine.o));
      act(has ? "Outfit added" : "Add my outfit", () => { const was = S.vibes && vibes(); setVibes(a => a.map(y => y.id !== v.id ? y : { ...y, like: has ? y.like.filter(z => !sameOutfit(z.o, mine.o)) : [...y.like, mine] })); toast((has ? "Taken out of " : "Added to ") + v.n, "Undo", () => putVibes(was)); }, has);
      act("Rename", () => openVb(v.id)); act("Remove", () => { const was = S.vibes && vibes(); setVibes(a => a.filter(x => x.id !== v.id)); if (N.vibe === v.id) N.own = true; words(); toast(v.n + " removed", "Undo", () => putVibes(was)); }); li.append(does);
    });
    if (ed) foot.append("Add the outfit you have on, and Shuffle finds more like it. "); else if (thin.length) foot.append(listed(thin) + (thin.length > 1 ? " need" : " needs") + " a few more clothes. "); if (ed && g === "for") foot.append(btn("t", "New occasion from this outfit", () => openVb()));
    const gone = startVibes().filter(v => groupOf(v) === g && !all.some(x => x.id === v.id)); if (gone.length && (ed || !all.length)) foot.append(btn("t", "Bring back " + listed(gone.map(v => v.n)), () => { setVibes(a => [...a, ...gone]); words(); })); if (foot.childNodes.length) ul.after(foot);
  };
  if (I.edit) made(I.edit); else { host.append(besidesEl); const ul = row("saved"); savedRow(ul); }
  for (const r of host.querySelectorAll("[data-g]")) if (was[r.dataset.g]) r.querySelector("ul").scrollLeft = was[r.dataset.g]; const e = again_(host, at); if (e) e.focus({ preventScroll: true });
}
$("mix").onclick = () => { const v = vibes().find(v => v.id === I.v); I.edit = v ? groupOf(v) : "for"; book(); $("vIdeas").scrollTop = 0; };

/* ───────────── the plus: everything that can come in ───────────── */
let plBack = null; const PLUS = () => { const day = ymd(new Date()), t = tripSays(); return [["add", allMine().length ? "Add clothes" : "Add your clothes", "One photo, or a whole pile at once", () => openDlg()], ["buy", "Something you might buy", "See it with your clothes first", () => openDlg(null, true)], ["look", "A look to copy", "The closest you have to a picture", openCopy], ["trip", ...t, () => view("trip")], ...(dressed() ? [["day", S.log[day] ? "Today's outfit" : "Write down today's outfit", S.log[day] ? "It is in your diary" : "For your diary", () => openLook({ day })]] : [])]; };
function openPlus() { plBack = document.activeElement; const host = $("plL"); host.textContent = ""; for (const [i, t, p, fn] of PLUS()) { const li = el("li"), b = btn(null, null, () => { closePlus(); fn(); }), c = el("span", "c"), w = el("span"); c.innerHTML = icon(i === "add" ? "camera" : i); w.append(el("b", null, t), el("span", null, p)); b.append(c, w); li.style.setProperty("--n", host.children.length); li.append(b); host.append(li); } $("pl").hidden = false; cover(); host.querySelector("button").focus({ preventScroll: true }); }
function closePlus() { $("pl").hidden = true; cover(); if (plBack && plBack.isConnected) plBack.focus({ preventScroll: true }); }
$("plX").onclick = closePlus;

/* ───────────── the thread: one line under the outfit that says what it is tied to ─────────────
   What matters most right now comes first. What can wait takes turns, a different one each hour, so it stays quiet. */
function threadOf() {
  const now = new Date(), today = ymd(now), next = ymd(addDays(now, 1)), for_ = forDay(), v = saved(), t = M.trip, on = kept(), was = yesterday(), close = near.p < .5; if (!dressed()) return ["Your first outfit needs a top and a bottom.", ["Add", () => openDlg()]];
  if (scene.classList.contains("painting")) return ["Pick a tin, and the doors are painted.", ["Open them", () => openDoors(true, true)]];
  if (on.length) return [stays() || "Locked", [on.length > 1 ? "Unlock all" : "Unlock", () => { free(); words(); $("spin").focus({ preventScroll: true }); }]];
  if (DAY.n) { const p = M.plan[for_], d = dayName(for_); return p && sameOutfit(p, v) ? ["Planned for " + d + ".", ["See it", () => openLook({ day: for_ })]] : p ? ["You had planned something else.", ["Put it back", () => bring(p)]] : ["Nothing is planned for " + d + " yet."]; }
  if (close && S.ask) return ["You asked a friend something.", ["They answered", () => near.to(1)]];
  if (was) return ["How was yesterday's outfit?", ["Good", () => feel(was, 1)], ["Not quite", () => feel(was, -1)]]; if (t && t.away) return ["Only from your case while you are away.", ["Open it", () => view("trip")]];
  if (close && onSheet() && (nowKept().back || 0) < 2) return ["Swipe up for the whole wardrobe.", ["Open it", () => near.to(1)]];
  if (!close && spins > 5 && !nowKept().theme) return ["Tired of walnut? Paint the wardrobe.", ["Paint", () => openDoors(false, true)]]; if (!close && spins > 1 && !nowKept().held) return ["Hold a piece below to keep it on."];
  const day = Object.keys(S.log).filter(d => sameOutfit(S.log[d], v)).sort().pop(); if (day) return [day === today ? "In your diary for today." : "You wore this " + (Math.abs(away_(day)) < 7 ? (away_(day) === -1 ? "" : "on ") + dayName(day) : "on " + dayShort(day)) + ".", ["See the day", () => openLook({ day })]]; if (isSaved(v)) return ["One you saved.", ["See it", () => openLook({ v })]];
  const l = [], wait = batch ? batch.waiting() : 0, think = thoughts().find(x => (BY.get(x.id) || {}).src), top = cur("top"); if (wait) return [many(wait, "photo") + (wait === 1 ? " waits" : " wait") + " for a name.", ["Go on", () => { D.had = clothes_(); D.ready = enough(); dBack = $("add"); batch.open(); }]];
  if (M.plan[next]) l.push(["Tomorrow is planned.", ["See it", () => openLook({ day: next })]]); else if (now.getHours() > 18) l.push(["Lay out something for tomorrow?", ["Turn the page", () => { near.to(0); calendar.next(); }]]); if (t) l.push(["Your trip: " + tripSays()[1].toLowerCase() + ".", ["Open the case", () => view("trip")]]); if (think) l.push(["Still thinking about the " + small1(short(title(think))) + "?", ["See it", () => openThink(think.id)]]);
  if (lonely) l.push([many(lonely, "piece") + " without a backup.", ["Save one", backup]]); if (top && !top.demo) l.push([short(title(top)) + ": " + times(wears(top.id)).toLowerCase() + lastWorn(top.id) + ".", ["About it", () => openOne(top.id)]]); if (!allMine().length) return ["These are samples to try.", ["Add your own", () => openDlg()]];
  return l.length ? l[Math.floor(Date.now() / 36e5) % l.length] : ["Swipe the rail, or pull the cord."];
}
function thread() {
  const [t, ...l] = threadOf(), host = $("threadB"), f = host.contains(document.activeElement), key = t + l.map(x => x[0]); if ($("thread").dataset.key !== key) { $("thread").dataset.key = key; $("thread").classList.remove("sew"); void $("thread").offsetWidth; $("thread").classList.add("sew"); setText($("threadT"), t); }
  host.textContent = ""; for (const [n, fn] of l) host.append(btn("t", n, fn)); if (f) (host.firstChild || $("spin")).focus({ preventScroll: true });
}
/* The light in the wardrobe goes with the hour. */
function light() { const h = new Date().getHours(); $("stage").dataset.light = h >= 5 && h < 10 ? "morning" : h < 17 && h >= 10 ? "day" : h >= 17 && h < 21 ? "evening" : "night"; } light(); setInterval(light, 60000);
/* What Almira learned, in at most three sentences, and what Rev said about them. */
function tasteShow() {
  const on = M.taste.on, k = knows(), list = $("tasteL"), at = list.contains(document.activeElement); list.textContent = ""; $("learn").setAttribute("aria-checked", on); $("startOver").hidden = !on || !k.n && !Object.keys(M.pins).length;
  const sure = Object.entries(M.pins).filter(([, p]) => p).map(([trait, p]) => ({ trait, up: p > 0, text: sentence(trait, p > 0), said: true })).filter(q => q.text), all = on ? [...sure, ...sayings(k, M.pins)].slice(0, Math.max(3, sure.length)) : [];
  const samples = Object.entries(S.log).some(([d, v]) => (!M.taste.from || d >= M.taste.from) && idsIn(v).some(id => (BY.get(id) || {}).demo));
  setText($("tasteP"), !on ? "Shuffle and Ideas go by the occasion only." : k.n < ENOUGH ? "Almira learns from what you wear. " + k.n + " of " + ENOUGH + " outfits so far." + (samples ? " Outfits with samples in them don't count." : "") : all.length ? "Seen in what you wore and saved. Shuffle and Ideas lean this way a little." : "No clear favourites yet. You wear a bit of everything.");
  const answer = (q, v) => { const was = M.pins[q.trait]; edit(() => { M.pins[q.trait] = v; }); toast(v ? "Good to know" : "Taken back. It won't count", "Undo", () => edit(() => { if (was === undefined) delete M.pins[q.trait]; else M.pins[q.trait] = was; })); };
  for (const q of all) { const li = el("li"); const two = el("span"); li.append(el("p", null, q.text), two); if (!q.said) two.append(btn("t", "That's me", () => answer(q, q.up ? 1 : -1))); two.append(btn("t", "Not really", () => answer(q, 0))); for (const b of li.querySelectorAll("button")) b.setAttribute("aria-label", b.textContent + ": " + q.text); list.append(li); }
  if (at) { const b = list.querySelector("button") || $("yoT"); b.focus({ preventScroll: true }); }
}
$("learn").onclick = () => edit(() => { M.taste.on = !M.taste.on; });
$("startOver").onclick = () => { let from, pins; edit(() => { from = M.taste.from; pins = M.pins; M.taste.from = ymd(new Date()); M.pins = {}; }); toast("Almira forgot what it learned", "Undo", () => edit(() => { M.taste.from = from; M.pins = pins; })); };

/* A line with something to choose under it: what is chosen so far, and a button that opens the choices. unfolded: which line is open. all: [value, words, colour]. */
let unfolded = null;
function chooseLine(id, on, all, words, pick) {
  const row = $(id), open = unfolded === id, box_ = row.querySelector(".chips"), b = row.querySelector("button"); setText(row.querySelector("p"), words || "None chosen"); setText(b, open ? "Done" : "Choose"); b.setAttribute("aria-expanded", open); b.onclick = () => { unfolded = open ? null : id; picksShow(); youShow(); }; box_.hidden = !open; if (!open) { box_.textContent = ""; return; }
  if (!box_.children.length) for (const [v, t, dot] of all) { const l = el("label"), i = el("input"), s = el("span", null, t); i.type = "checkbox"; i.value = v; if (dot) { const d = el("i"); d.style.background = dot; s.prepend(d); } i.onchange = () => edit(() => pick(v, i.checked)); l.append(i, s); box_.append(l); }
  for (const i of box_.querySelectorAll("input")) i.checked = on.includes(i.value);
}
/* One of two lists that exclude each other: colours liked or avoided, parts shown or softened. order: how the list is kept. */
const either = (k, other, order) => (v, yes) => { M.you[k] = order.filter(x => x === v ? yes : M.you[k].includes(x)); if (yes) M.you[other] = M.you[other].filter(x => x !== v); };
/* How Almira picks: how soon an outfit may come back, how much each Shuffle changes, and colours. A colour is liked, to be avoided, or neither. */
function picksShow() {
  const { rest, less, vary } = M.picks, near = [0, 3, 7, 14].reduce((a, b) => Math.abs(b - rest) < Math.abs(a - rest) ? b : a); for (const [n, v] of [["pkR", near], ["pkV", vary]]) for (const i of document.querySelectorAll("#picks input[name=" + n + "]")) i.checked = +i.value === v; $("pkL").setAttribute("aria-checked", less);
  const all = COLOURS.map(c => [c, up_(c), SWATCH[c]]); for (const [k, other, id] of [["like", "avoid", "pkY"], ["avoid", "like", "pkN"]]) chooseLine(id, M.you[k], all, M.you[k].length && up_(listed(M.you[k])), either(k, other, COLOURS));
}
/* The style knowledge is large and only needed now and then, so it comes after everything else. */
let guide = null, fetched = null; const learnStyle = () => fetched = fetched || import("./expert.js?v=53").then(x => { guide = x; youShow(); return x; }, () => { fetched = null; return null; });
/* About you: what Rev wants from clothes, and parts to show or soften. All of it is empty until Rev chooses something, and none of it is ever guessed. */
function youShow() {
  const { goals, show, soften } = M.you; $("abX").hidden = !(goals.length + show.length + soften.length); if (!guide || !$("you_").open) return;
  const parts = guide.entries("part"), names = l => l.length && up_(listed(l.map(id => guide.entry("part", id)).filter(Boolean).map(p => small1(p.name)))), can = guide.entries("group").filter(g => ["look", "line"].includes(g.id)).flatMap(g => g.goals.split(",")).map(id => [id, guide.entry("goal", id).name]), mine = goals.filter(id => guide.entry("goal", id)), lost = mine.filter(id => !guide.followed(mine).includes(id)), name = id => guide.entry("goal", id).name;
  chooseLine("abG", goals, can, mine.length && up_(listed(mine.map(id => small1(name(id))))), (v, yes) => { M.you.goals = yes ? [...M.you.goals, v] : M.you.goals.filter(x => x !== v); });
  setText($("abW"), lost.length ? name(lost[0]) + " pulls against " + small1(name(mine.find(id => guide.opposed(id, lost[0])))) + ". Almira follows the one you chose first." : ""); $("abW").hidden = !lost.length;
  for (const [k, other, id] of [["show", "soften", "abS"], ["soften", "show", "abF"]]) chooseLine(id, M.you[k], parts.map(p => [p.id, p.name]), names(M.you[k]), either(k, other, parts.map(p => p.id)));
}
$("you_").addEventListener("toggle", async () => { if ($("you_").open && !await learnStyle()) toast("This could not be loaded. Try again in a moment"); youShow(); });
$("abX").onclick = () => { let was; edit(() => { was = M.you; M.you = { ...blankMore().you, like: was.like, avoid: was.avoid }; }); toast("Cleared", "Undo", () => edit(() => { M.you = { ...was, like: M.you.like, avoid: M.you.avoid }; })); }; $("youF").addEventListener("submit", e => e.preventDefault());
const up_ = t => t[0].toUpperCase() + t.slice(1), SWATCH = { black: "#1b1a1c", white: "#f7f6f2", grey: "#8b8b8a", navy: "#232c49", blue: "#4a78b8", green: "#4a6b45", brown: "#6e4b33", beige: "#d8c6a6", red: "#ab2430", pink: "#e3a3b1", purple: "#6a4a80", yellow: "#e0b53a", orange: "#d9762f" };
$("picks").addEventListener("change", e => { const n = e.target.name, v = +e.target.value; if (n === "pkR") edit(() => { M.picks.rest = v; }); else if (n === "pkV") edit(() => { M.picks.vary = v; }); }); $("picks").addEventListener("submit", e => e.preventDefault());
$("pkL").onclick = () => edit(() => { M.picks.less = !M.picks.less; });

/* Yesterday's outfit, asked about once: on the thread and in Diary, until there is an answer or the day is over. */
function yesterday() { const day = ymd(addDays(new Date(), -1)), v = S.log[day]; return v && M.felt[day] === undefined && idsIn(v).every(id => BY.has(id) && !BY.get(id).demo) ? day : null; }
function howWas() {
  const day = yesterday(), host = $("how"); host.textContent = ""; host.hidden = !day; if (!day) return; const v = S.log[day];
  const say = n => () => { feel(day, n); $("yoT").tabIndex = -1; $("yoT").focus({ preventScroll: true }); }, two = el("div"); two.append(btn("chip", "Good", say(1)), btn("chip", "Not quite", say(-1))); const q = el("div"); q.append(el("b", null, "How was it?"), el("p", null, "What you wore yesterday.")); host.append(hang(asPieces(v, withIt(day))), q, two);
}
/* One outfit from before or to come: a day, or a saved one. LK: { v } for a saved outfit, { day } for a day. pick: the outfits to choose from for that day, and which one is shown. days: whether a day is being chosen for it. */
let LK = null, lkBack = null, lkUrl = null;
/* What a day could get: what was planned for it, what is on now, and what was saved. */
function choices(day, no) {
  const l = [], add = (v, ex, n) => { if (!v || no && sameOutfit(no, v) || l.some(x => sameOutfit(x.v, v))) return; if (whole_(asPieces(v))) l.push({ v, ex, n }); };
  if (!ahead(day)) add(M.plan[day], withIt(day), "Planned"); add(saved(), E, "On now"); for (const v of S.saved) add(v, withIt(v), ""); return { list: l.slice(0, 14), i: 0, no };
}
function openLook(o) { LK = { ...o }; lkBack = document.activeElement; if (o.day && !onDay(o.day)) LK.pick = choices(o.day); $("lk").hidden = false; lookShow(); $("lk").querySelector(".dbox").scrollTop = 0; cover(); ($("lkOn").hidden ? $("lkX") : $("lkOn")).focus({ preventScroll: true }); }
function lookShow() {
  if (LK.day && !LK.pick && !onDay(LK.day)) LK.pick = choices(LK.day); const { day, pick } = LK, one = pick ? pick.list[pick.i] : null, v = pick ? one && one.v : LK.v || onDay(day), ex = pick ? one && one.ex : withIt(LK.v || day), soon = !!day && ahead(day), was = !!day && !pick && !!S.log[day], p = v && asPieces(v, ex), host = $("lkC"), say = n => { $(n).hidden = false; };
  setText($("lkT"), day ? dayTitle(day) : "A saved outfit"); lookPieces(v && !pick ? v : null, ex); for (const n of ["lkC", "lkL", "lkOn", "lkH", "lkPh", "lkDs", "lkSh", "lkCh", "lkDy", "lkRm"]) $(n).hidden = true; const key = JSON.stringify([v, ex, was && M.shots[day]]), same = key === LK.key; LK.key = key; if (!same) { host.textContent = ""; host.classList.toggle("two", was && !!M.shots[day]); if (lkUrl) URL.revokeObjectURL(lkUrl); lkUrl = null; }
  setText($("lkP"), pick ? pick.no ? "Which one instead?" : (soon ? "Nothing chosen for " : "Nothing saved for ") + dayName(day) + (soon ? " yet." : ".") + (!one ? "" : pick.list.length > 1 ? soon ? " Which one?" : " Which one was it?" : soon ? " You could take the outfit you have on now." : " Was it the outfit you have on now?") : named(v, ex) + "." + (soon ? " Almira opens with it that day." : ""));
  setText($("lkOn"), !pick ? "Put it on" : !soon ? "I wore this" : away_(day) === 1 ? "Wear it tomorrow" : "Wear it on " + dayName(day)); $("lkX").setAttribute("aria-label", pick && pick.no ? "Back" : "Close"); if (!v) return;
  say("lkC"); say("lkOn"); if (!same) host.append(hang(p));
  if (pick) { if (pick.list.length > 1) { say("lkL"); const l = $("lkL"), x = l.scrollLeft; l.textContent = ""; pick.list.forEach((c, i) => { const li = el("li"), b = btn(null, null, () => { pick.i = i; lookShow(); $("lkL").children[i].firstChild.focus({ preventScroll: true }); }); b.append(hang(asPieces(c.v, c.ex)), el("b", null, c.n || "Saved")); b.setAttribute("aria-pressed", i === pick.i); b.setAttribute("aria-label", (c.n || "Saved") + ": " + names(c.v, c.ex)); li.append(b); l.append(li); }); l.scrollLeft = x; } return; }
  if (whole_(p)) say("lkSh"); say("lkRm"); setText($("lkRm"), day ? "Clear" : "Remove"); if (day && choices(day, v).list.length) say("lkCh"); if (!day) { say("lkDy"); $("lkDy").setAttribute("aria-expanded", !!LK.days); }
  if (LK.days) { say("lkDs"); const l = $("lkDs"); l.textContent = ""; for (let j = 1; j < 8; j++) { const d = addDays(new Date(), j), k = ymd(d), li = el("li"), b = btn(M.plan[k] ? "has" : null, null, () => { closeLook(); logDay(k, v, ex); }); b.append(el("span", null, DAYS[d.getDay()].slice(0, 3)), el("b", null, d.getDate())); b.setAttribute("aria-label", dayTitle(k) + (M.plan[k] ? ", already has an outfit" : "")); li.append(b); l.append(li); } }
  if (!was) return; if (day < ymd(new Date())) { say("lkH"); for (const [id, n] of [["lkG", 1], ["lkN", -1]]) $(id).setAttribute("aria-pressed", M.felt[day] === n); }
  say("lkPh"); setText($("lkPh"), M.shots[day] ? "Remove the photo of you" : "Add a photo of you in it"); if (M.shots[day] && !same) stock(day + DAYPIC).then(b => { if (!b || !LK || LK.day !== day || LK.pick || !M.shots[day] || host.querySelector("img")) return; const im = new Image(); lkUrl = im.src = URL.createObjectURL(b); im.alt = "You, on " + dateOf(day); host.append(im); });
}
/* Its pieces, tied on a thread. Each one opens, and closing it comes back here. */
function lookPieces(v, ex) { const host = $("lkW"), l = v ? [...new Set([((v[2] || [])[0] || [])[0], v[0], v[1], v[3], ...(ex || [])])].map(id => id && BY.get(id)).filter(x => x && x.src) : []; host.textContent = ""; host.hidden = !l.length; for (const x of l.slice(0, 6)) { const li = el("li"), b = btn("pic", null, () => { const { key: _, ...from } = LK, r = b.querySelector("img").getBoundingClientRect(); closeLook(); openOne(x.id, from); moves.carry(r, $("oneP")); }); b.setAttribute("aria-label", "About " + title(x)); b.append(pic(look(x))); li.append(b); host.append(li); } }
function backLook() { const id = LK && LK.from; closeLook(); if (id && BY.has(id)) openOne(id); }
function closeLook() { $("lk").hidden = true; const f = lkBack && lkBack.dataset.f; LK = null; if (lkUrl) URL.revokeObjectURL(lkUrl); lkUrl = null; cover(); const b = lkBack && lkBack.isConnected ? lkBack : again_(document.querySelector(".view:not([hidden])") || document, f); if (b) b.focus({ preventScroll: true }); }
$("lkX").onclick = () => { if (LK.pick && LK.pick.no) { delete LK.pick; lookShow(); $("lkCh").focus({ preventScroll: true }); } else backLook(); };
$("lkOn").onclick = () => { const { day, v, pick } = LK; if (pick) { const c = pick.list[pick.i]; closeLook(); logDay(day, c.v, c.ex); return; } const was = v || onDay(day), ex = withIt(v || day); wearThis($("lkC").firstChild, placesOf(was), () => { closeLook(); free(); N.at = null; N.own = true; E = ex.filter(id => BY.has(id)); }); };
$("lkSh").onclick = () => { const { day } = LK, v = LK.v || onDay(day), ex = withIt(LK.v || day); closeLook(); openShare(v, null, !!day && !ahead(day), ex); }; $("lkRm").onclick = () => { const { day, v } = LK; closeLook(); if (day) clearDay(day); else drop_(v); };
$("lkCh").onclick = () => { LK.pick = choices(LK.day, onDay(LK.day)); lookShow(); $("lkOn").focus({ preventScroll: true }); }; $("lkDy").onclick = () => { LK.days = !LK.days; lookShow(); $("lkDy").focus({ preventScroll: true }); if (LK.days) $("lkDs").scrollIntoView({ block: "nearest" }); };
for (const [id, n] of [["lkG", 1], ["lkN", -1]]) $(id).onclick = () => { feel(LK.day, M.felt[LK.day] === n ? undefined : n); };
/* A photo of Rev in the outfit of that day. It stays with the day: never in a picture to share, and nobody else gets to see it. */
$("lkPh").onclick = () => { const day = LK.day; if (!M.shots[day]) { $("lkPf").click(); return; } let was; edit(() => { was = M.shots[day]; delete M.shots[day]; }); toBin(day + DAYPIC); toast("Photo removed", "Undo", () => edit(() => { M.shots[day] = was; })); };
$("lkPf").addEventListener("change", async e => {
  const f = e.target.files[0], day = LK && LK.day; e.target.value = ""; if (!f || !day) return; $("lkPh").disabled = true;
  try { const c = await loadImage(f, 1280), blob = await toBlob(c, "image/jpeg", .85); if (!(await store(day + DAYPIC, blob))) toast(NO_ROOM); else { hold(); edit(() => { if (S.log[day]) M.shots[day] = { w: c.width, h: c.height }; }); } }
  catch (err) { toast("That file could not be read as a photo. JPG, PNG and WebP work."); }
  $("lkPh").disabled = false;
});

/* ───────────── Diary: a month of outfits, and what they are made of ─────────────
   Y.at: the month that is shown, [year, month]. A week begins as it does where Rev's phone is set to. */
const Y = { at: [2000, 1] }, WEEK = (() => { try { const l = new Intl.Locale(navigator.language); return (l.getWeekInfo ? l.getWeekInfo() : l.weekInfo).firstDay || 1; } catch (e) { return 1; } })();
function yours() { howWas(); tasteShow(); sums();
  const [y, m] = Y.at, today = ymd(new Date()), view_ = $("vYours"), f = view_.contains(document.activeElement) && document.activeElement.dataset.f, host = $("yoM"), all = { ...Object.fromEntries(Object.entries(M.plan).filter(([d]) => d >= today)), ...S.log };
  setText($("yoMt"), MONTHS[m - 1] + " " + y); $("yoD").textContent = host.textContent = ""; for (let i = 0; i < 7; i++) $("yoD").append(el("span", null, DAYS[(WEEK + i) % 7].slice(0, 3)));
  for (const { day, in: in_, v } of month(y, m, all, WEEK).flat()) {
    const li = el("li"); li.style.setProperty("--n", host.children.length); host.append(li); if (!in_) { li.className = "off"; li.setAttribute("aria-hidden", true); continue; } const plan = !!v && !S.log[day], b = btn(plan ? "plan" : null, null, () => openLook({ day })); b.dataset.f = day; if (day === today) b.setAttribute("aria-current", "date");
    b.setAttribute("aria-label", dayTitle(day) + (v ? (plan ? ", planned: " : ": ") + names(v, withIt(day)) : day > today ? ": nothing chosen" : ": nothing saved")); if (v) b.append(hang(asPieces(v, withIt(day)))); b.append(el("b", null, +day.slice(8))); li.append(b);
  }
  const mine = allMine().map(x => BY.get(x.id)).filter(x => x && x.src), c = counts({ own: mine, log: S.log, today, with: M.with, since: M.since });
  const strip = (box, list, word) => { const ul = box.querySelector("ul"), x = ul.scrollLeft; box.hidden = !list.length; ul.textContent = ""; for (const q of list) { const it = BY.get(q[0]), li = el("li"), b = btn("pic", null, () => openOne(it.id)), [t, say] = word(q); b.dataset.id = b.dataset.f = it.id; b.append(pic(look(it), true)); b.setAttribute("aria-label", title(it) + ", " + say); li.append(b, t); ul.append(li); } ul.scrollLeft = x; edge(ul); };
  strip($("yoMost"), c.most.slice(0, 12), ([, n]) => [n + "×", times(n).toLowerCase()]); strip($("yoWait"), c.waiting.filter(([id]) => !M.away[id]).slice(0, 24), ([, d]) => d ? [dayShort(d), "last worn on " + dayShort(d)] : ["Not yet", "not worn yet"]);
  const bar = $("tones"), key = $("yoCol").querySelector("ul"); $("yoCol").hidden = !c.colours.length; bar.textContent = key.textContent = ""; for (const [n, k, tone] of c.colours) { const i = el("i"), li = el("li"), dot = el("i"); i.style.flexGrow = k; i.style.setProperty("--n", bar.children.length); i.style.background = dot.style.background = tone; bar.append(i); li.append(dot, n[0].toUpperCase() + n.slice(1) + " ", el("span", null, k)); key.append(li); }
  const yr = $("yoYr"); yr.hidden = yearIn(y).days < ENOUGH_YEAR; setText(yr.firstChild, "Your " + y); $("yoNote").hidden = !!mine.length; if (f) { const e = view_.querySelector('[data-f="' + f + '"]'); if (e) e.focus({ preventScroll: true }); }
}
/* A year in one picture, once enough days of it are written down. It goes through the same window as every picture to share. */
const ENOUGH_YEAR = 10, yearIn = y => yearOf({ own: allMine().map(x => BY.get(x.id)).filter(x => x && x.src), log: S.log, year: y, with: M.with }); const yearOut = y => { SH.year = y; SH.back = document.activeElement; SH.v = null; SH.ex = []; $("toast").classList.remove("on"); $("shModes").hidden = true; $("sh").hidden = false; cover(); shMode("year"); $("shX").focus({ preventScroll: true }); };
/* What the diary adds up to, before the month: how many days, how much of the closet, and the year once there is enough of it. */
function sums() {
  const host = $("sums"), now = new Date().getFullYear(), own = allMine().filter(x => BY.get(x.id) && BY.get(x.id).src && !M.away[x.id]), a = [yearIn(now), yearIn(now - 1)], y = a.find(y => y.days >= ENOUGH_YEAR), days = Object.keys(S.log).length, c = counts({ own, log: S.log, today: ymd(new Date()), with: M.with, since: M.since }), n = Object.keys(c.worn).length, part = own.length ? n / own.length : 0; host.textContent = ""; host.hidden = !days && !own.length; if (host.hidden) return;
  const tile = (cls, big, small, fn) => { const b = fn ? btn(cls, null, fn) : el("div", cls); b.append(...[].concat(big), el("span", null, small)); host.append(b); return b; };
  tile("sum", el("b", null, days), days === 1 ? "day written down" : "days written down"); const ring = el("i", "ring"); ring.style.setProperty("--part", part); ring.append(el("b", null, Math.round(part * 100) + "%")); tile("sum", ring, own.length ? n + " of " + own.length + " worn" : "of your clothes worn");
  const t = el("div", "sumi"); t.innerHTML = icon("story"); const s = tile("sum tale", [t, el("b", null, y ? "Your " + y.year : "Your year")], y ? "Play it" : ENOUGH_YEAR - a[0].days + " more days", y ? () => openStory(y) : null); if (!y) s.classList.add("yet");
}
let stBack = null; const telling = apart(() => import("./story.js?v=53"), m => { BOXES.st = closeStory; return m.makeStory($("st")); });
async function openStory(y) {
  const t = await telling.ready(); if (!t) return; stBack = document.activeElement; const own = allMine().map(x => BY.get(x.id)).filter(x => x && x.src), mine = new Set(own.map(x => x.id)), worn = {}; for (const d of Object.keys(S.log).filter(d => d.startsWith(y.year + "-"))) for (const id of idsOn(d)) if (mine.has(id)) worn[id] = (worn[id] || 0) + 1;
  $("st").hidden = false; cover(); t.open({ y, still, total: own.length, some: Object.keys(worn).sort((a, b) => worn[b] - worn[a]), tone: d => { const v = S.log[d], x = v && BY.get(((v[2] || [])[0] || [v[0]])[0]); return x ? x.tone : null; }, pic: id => pic(look(BY.get(id))), title: id => short(title(BY.get(id))), draw: v => hang(asPieces(v)), cost: id => { const c = aWear(priceOn(id), wears(id)); return c ? "That is about " + c + " a wear." : ""; }, share: () => { closeStory(); yearOut(y); }, close: closeStory }); $("stX").focus({ preventScroll: true }); tick("top", true);
}
function closeStory() { $("st").hidden = true; telling().then(t => t && t.stop()); cover(); if (stBack && stBack.isConnected) stBack.focus({ preventScroll: true }); }
$("stX").onclick = closeStory; $("yoYr").firstChild.onclick = () => openStory(yearIn(Y.at[0]));
{ let at = null; const m = $("yoM"); m.addEventListener("pointerdown", e => { at = [e.clientX, e.clientY]; }); m.addEventListener("pointerup", e => { if (!at) return; const x = e.clientX - at[0], y = e.clientY - at[1]; at = null; if (Math.abs(x) > 50 && Math.abs(x) > 1.6 * Math.abs(y)) { m.addEventListener("click", c => { c.stopPropagation(); c.preventDefault(); }, { capture: true, once: true }); setTimeout(() => turnTo(x < 0 ? 1 : -1), 0); } }); m.addEventListener("pointercancel", () => { at = null; }); }
const turned_ = d => { if (!still) $("yoM").animate([{ transform: "translateX(" + d * 56 + "px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.2,.9,.3,1)" }); again($("yoMt"), "roll"); tick("lay"); };
const turnTo = d => { const n = new Date(Y.at[0], Y.at[1] - 1 + d, 1); Y.at = [n.getFullYear(), n.getMonth() + 1]; yours(); turned_(d); };
$("yoP").onclick = () => turnTo(-1); $("yoN").onclick = () => turnTo(1); /* ───────────── the colour of the wardrobe ───────────── [name, the doors, their handles]. What each one means for the rest of the page is at the top of the styles. */
const PAINTS = { walnut: ["Walnut", "#6b4530", "#d1ac87"], indigo: ["Indigo", "#34469a", "#f3cf8e"], pistachio: ["Pistachio", "#8db873", "#fff3d6"], marigold: ["Marigold", "#eea32c", "#a53c0c"], rani: ["Rani", "#cf2f74", "#ffc46b"], midnight: ["Midnight", "#2f2650", "#f0ab62"] }, painted = () => PAINTS[document.documentElement.dataset.theme] ? document.documentElement.dataset.theme : "walnut";
/* The bar of the browser takes the colour of the page, darker while a window is open. */
function bar() {
  const cs = getComputedStyle(scene), hex = cs.getPropertyValue(onOutfit() && near.p < .5 ? "--cover" : "--paper").trim(), c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), k = boxed() ? .54 : 1, rgb = "rgb(" + c.map((v, i) => Math.round(v * k + [40, 32, 30][i] * (1 - k))).join(",") + ")"; if (c.some(Number.isNaN)) return; document.querySelector("meta[name=theme-color]").content = rgb; document.body.style.backgroundColor = innerWidth < 1024 ? rgb : "";      // newer iPhones take it from the page itself
}
function pots() { for (const id of ["pots", "pots2"]) { const host = $(id); if (!host.children.length) for (const [k, [n, d, a]] of Object.entries(PAINTS)) { const b = btn(null, null, e => paintIt(k, e.currentTarget)), i = el("i"); i.style.setProperty("--d", d); i.style.setProperty("--a", a); b.append(i); if (id === "pots2") b.append(n); b.setAttribute("aria-label", n); b.dataset.p = k; b.style.setProperty("--n", host.children.length); if (id === "pots") b.append(el("span", null, n)); host.append(b); } for (const b of host.children) b.setAttribute("aria-pressed", b.dataset.p === painted()); } bar(); }
function paintIt(name, from) {
  unlock(); if (name === painted()) { moves.burst(from, 8); return; } const r = rectOf(from), x = r.left + r.width / 2, y = r.top + r.height / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)), go = () => { document.documentElement.dataset.theme = name; keepNow({ theme: name }); pots(); dressCover(); }; tick("bot", true);
  if (still || !document.startViewTransition) { go(); return; } document.startViewTransition(go).ready.then(() => document.documentElement.animate([{ clipPath: "circle(0 at " + x + "px " + y + "px)" }, { clipPath: "circle(" + far + "px at " + x + "px " + y + "px)" }], { duration: 620, easing: "cubic-bezier(.5,0,.2,1)", pseudoElement: "::view-transition-new(root)" })).catch(() => { });
}
pots();
$("stage").addEventListener("pointermove", e => { if (e.pointerType === "mouse") { const r = $("frame").getBoundingClientRect(); $("stage").style.setProperty("--mx", e.clientX - r.left + "px"); $("stage").style.setProperty("--my", e.clientY - r.top + "px"); } }, { passive: true });
$("gear").onclick = () => { view("set"); $("seX").focus({ preventScroll: true }); }; $("seX").onclick = () => { view("yours"); $("gear").focus({ preventScroll: true }); }; for (const id of ["yoMost", "yoWait"]) edges($(id).querySelector("ul"));
/* A saved outfit back on: pieces that have left the closet stay as they are. k: the piece to lock with it. */
const placesOf = v => { const l = v[2] && v[2][0], or = (i, d) => i < 0 ? d : i, li = l ? or(place("lay", l[0]), 0) : 0; return { ...proper({ t: or(place("top", v[0]), W.top.i), b: or(place("bot", v[1]), W.bot.i) }), l: li, s: v[3] ? or(place("sho", v[3]), W.sho.i) : W.sho.i, open: !!(li && l[1] && opens(W.lay.items[li])) }; };
function bring(v, k) { st.finish(); before(); free(); if (k) W[k].hold = true; N.at = null; N.own = true; words(); show_(placesOf(v)); }

/* ───────────── a trip (trip.js) ───────────── What can come along: Rev's own clothes, or the samples while there are not enough of those to get dressed. */
function packable() {
  const mine = k => W[k].items.filter(x => x && !x.demo), own = mine("top").some(isOne) || mine("top").length > 0 && mine("bot").length > 0, L = Object.fromEntries(ORDER.map(k => [k, W[k].items.filter(x => !x || !own || !x.demo)])), P = Object.fromEntries(ORDER.map(k => [k, L[k].map(x => x && worn(x))])), wheel = k => ({ ids: L[k].map(x => x && x.id) }), liked = favour(P, true), together = mine_(), known_ = new Map();
  const rate = id => { if (!known_.has(id)) { const v = vibes().find(x => x.id === id) || inGroup("for")[0] || vibes()[0], suit = rater(v, P, v ? inGroup(groupOf(v)) : [], false, together); known_.set(id, (list, ds) => { const f = liked(list, ds); return suit(list, ds).map((c, i) => c * f[i]); }); } return known_.get(id); };
  return { top: { ...wheel("top"), ...(L.top.some(isOne) && { ones: L.top.map(isOne) }) }, bot: wheel("bot"), ...(L.lay.length > 1 && { lay: { ...wheel("lay"), opens: L.lay.map(opens) } }), ...(L.sho.length && { sho: wheel("sho") }), P, may: drawable(rulesOf(M, [], true), []), rate, looks: l => looksOf(l, P), rnd: seeded(11) };
}
const tripping = apart(() => import("./trip.js?v=53"), m => m.makeTrip($("vTrip"), {
  trip: () => M.trip, set: t => edit(() => { M.trip = t; }), occasions: () => inGroup("for").length ? inGroup("for") : vibes(), closet: packable, hangs, key: () => JSON.stringify([ORDER.map(k => W[k].items.map(x => x && x.id)), M.never, M.suits, M.out]), size: id => { const x = BY.get(id), { w, h } = sized(x); return { id, k: x.k, w, h }; }, pic: id => pic(BY.get(id)), title: id => { const x = BY.get(id); return x ? short(title(x)) : "A piece"; },
  draw: l => hangAll(l.map(v => asPieces(v))), say: v => named(v), icon: id => icon(iconOf(id)), wear: (v, c) => wearThis(c, placesOf(v), () => { free(); N.at = null; N.own = true; }), toast, today: () => ymd(new Date())
}));
$("trX").onclick = () => { view("ideas"); const b = besidesEl.querySelector("[data-f=trip]"); if (b) b.focus({ preventScroll: true }); };
/* A trip that is long over no longer keeps the rest of the closet away. */
function backHome() { const t = M.trip; if (t && t.away && -away_(t.away) > t.days.length + 1) edit(() => { M.trip = { ...M.trip, away: null }; }); }

/* ───────────── a look from a picture (look.js) ───────────── */
let maBack = null; const copying = apart(() => Promise.all([import("./look.js?v=53"), cutReady()]), ([m]) => m.makeLook($("ma"), {
  closet: () => { const c = packable(), v = vibeNow() || inGroup("for")[0] || vibes()[0]; return { ...c, rate: v ? l => c.rate(v.id)(l, c.looks(l)) : l => l.map(() => 1) }; }, outfit: o => { const c = packable(), id = (k, i) => i === null || i === undefined || !c[k] ? null : c[k].ids[i], l = id("lay", o.l); return outfit(id("top", o.t), id("bot", o.b) || id("top", o.t), l ? [[l, !!o.open]] : [], id("sho", o.s)); },
  draw: l => hangAll(l.map(v => asPieces(v))), say: v => named(v), wear: (v, c) => wearThis(c, placesOf(v), () => { closeCopy(); free(); N.at = null; N.own = true; }), close: () => closeCopy()
}));
async function openCopy() { const m = await copying.ready(); if (!m) return; if (!dressed()) { openDlg(); return; } maBack = document.activeElement; $("ma").hidden = false; $("maPa").hidden = !(navigator.clipboard && navigator.clipboard.read); m.fresh(); cover(); $("maF").focus({ preventScroll: true }); }
function closeCopy() { $("ma").hidden = true; copying().then(m => m && m.fresh()); cover(); if (maBack && maBack.isConnected) maBack.focus({ preventScroll: true }); }
const pasted = async () => { for (const it of await navigator.clipboard.read()) { const t = it.types.find(x => x.startsWith("image/")); if (t) return new File([await it.getType(t)], "pasted", { type: t }); } return null; };
$("maPa").onclick = async () => { const m = await copying(), none = "There is no picture to paste. Copy one first."; try { const f = await pasted(); if (f) m.take(f); else m.words(none); } catch (e) { m.words(e && e.name === "NotAllowedError" ? "Almira may not read what you copied. Allow it when the browser asks, or choose the picture instead." : none); } };
document.addEventListener("paste", e => { if ($("ma").hidden || !e.clipboardData) return; const f = [...e.clipboardData.files].find(f => f.type.startsWith("image/")); if (f) { e.preventDefault(); copying().then(m => m && m.take(f)); } });
/* ───────────── sharing: a question for a friend, or the outfit itself ─────────────
   The picture is ready before anything is pressed: browsers open their share menu only straight after a press. */
const SH = { v: null, ex: [], mode: "ask", k: "sho", ids: [], order: [], run: 0, file: null, back: null };
const SAYS = { year: "Made from the days you wrote down. It stays here until you send it.", ask: "Your friend just answers with a letter.", show: "Every piece on its own, so people can see what you have on." };
/* What could go in one place of an outfit: never the piece that is already on as its top or its layer. */
const fits = (v, k) => { const no = k === "lay" ? v[0] : k === "top" ? ((v[2] || [])[0] || [])[0] : null; const one = v[0] === v[1]; return k === "bot" && one ? [] : W[k].items.filter(x => x && x.src && x.id !== no && (k !== "top" || isOne(x) === one)); }, askable = (v, k) => !!v && fits(v, k).length > 1;
const inPlace = (v, k) => k === "top" ? v[0] : k === "bot" ? v[1] : k === "lay" ? ((v[2] || [])[0] || [])[0] : v[3];
/* The piece that is on, and two that also go with the rest. What is made to go over something rarely goes under a layer. */
function suggest(v, k) {
  const list = fits(v, k).filter(x => arrived(x) || idsIn(v).includes(x.id)), P = hung(), at = placesOf(v), slot = { top: "t", bot: "b", lay: "l", sho: "s" }[k], looks = list.map(x => ({ ...at, l: at.l || null, s: W.sho.items.length ? at.s : null, [slot]: place(k, x.id), ...(k === "lay" && { open: opens(x) }) })), one = !N.own && vibeNow();
  const rates = (one ? [one] : inGroup("for")).map(v => rated(v, P)(looks)), score = list.map((_, i) => rates.reduce((n, r) => n + r[i] / Math.max(1e-9, ...r), 0)), all = list.map((x, i) => { const { L, a, b } = worn(x); return { id: x.id, score: score[i] * (k === "top" && at.l && facts(x).over ? .1 : 1), L, a, b }; }), on = all.find(x => x.id === inPlace(v, k));
  const may = rulesOf(M, idsIn(v)), good = all.filter(x => x === on || may(idsIn(v).map(id => id === inPlace(v, k) ? x.id : id))); return [on, ...rivals(good.length > 1 ? good : all, on, on ? 2 : 3)].filter(Boolean).map(x => x.id);
}
const address = () => /\.[a-z]{2,}$/i.test(location.hostname) ? (location.host + location.pathname).replace(/index\.html$/, "").replace(/\/+$/, "") : "";
const shMsg = (t, warn) => { setText($("shM"), t || ""); $("shM").classList.toggle("warn", !!warn); };
const canSend = f => { try { return !!navigator.share && navigator.canShare({ files: [f] }); } catch (e) { return false; } }, canCopy = () => !!(navigator.clipboard && navigator.clipboard.write && window.ClipboardItem);
function shReady(file) { SH.file = file; for (const id of ["shGo", "shCopy", "shSave"]) $(id).disabled = !file; }
async function drawShare() {
  const me = ++SH.run, ask = SH.mode === "ask"; shReady(null); if (ask && SH.ids.length < 2) { shMsg("Pick one more."); return; } shMsg("");
  if (SH.mode === "year") { drawYear(me); return; }
  const p = asPieces(SH.v, SH.ex), list = ask ? SH.ids.map(id => look(BY.get(id))) : [], why = $("shWhy").value.trim(), at = address(); await wanted([p.top, p.bot, p.lay, look(p.sho), ...list, ...p.ex]); if (document.fonts) await Promise.all(["650 expanded 92px Mona", "500 44px Mona"].map(f => document.fonts.load(f))).catch(() => { }); if (me !== SH.run) return;
  try {
    const f = x => x && pics[x.id] ? shape(x) : null, o = { top: f(p.top), bot: f(p.bot), lay: f(p.lay), sho: f(look(p.sho)), open: p.open, ex: p.ex.filter(x => pics[x.id]) }, c = ask ? askPicture(o, SH.k, list, pics, { why, at }) : laidPicture(o, pics, { at, mine: idsIn(SH.v).every(id => { const x = BY.get(id); return x && !x.demo; }) }), b = await toBlob(c, "image/png"); if (me !== SH.run) return;
    putPicture(b, ask ? whichOf(SH.k, SH.v[0] === SH.v[1]) + " " + SH.ids.map((id, i) => LETTERS[i] + ": " + title(BY.get(id))).join(", ") : "The outfit: " + [...ORDER.map(k => p[k]), ...p.ex].filter(Boolean).map(title).join(", "), ask ? "question" : "outfit");
  } catch (e) { if (me === SH.run) shMsg("That picture could not be made.", true); }
}
async function drawYear(me) {
  const y = SH.year, o = y.repeat && asPieces(y.repeat[0]), x = y.most && BY.get(y.most[0]); await wanted([...(o ? [o.top, o.bot, o.lay, look(o.sho)] : []), x]); if (document.fonts) await Promise.all(["600 32px Mona", "500 40px Mona"].map(f => document.fonts.load(f))).catch(() => { }); if (me !== SH.run) return;
  try { const f = x => x && pics[x.id] ? shape(x) : null, c = yearPicture(y, o && { top: f(o.top), bot: f(o.bot), lay: f(o.lay), sho: f(look(o.sho)), open: o.open, ex: [] }, x && pics[x.id] ? x : null, pics, { at: address() }), b = await toBlob(c, "image/png"); if (me === SH.run) putPicture(b, "My " + y.year + ": " + y.days + " days" + (x ? ", most worn: " + title(x) : ""), "year"); } catch (e) { if (me === SH.run) shMsg("That picture could not be made.", true); }
}
/* The picture is there: shown, and ready to be sent, copied or saved. */
function putPicture(b, says, name) {
    const im = $("shP"), old = im.src; im.src = URL.createObjectURL(b); if (old) URL.revokeObjectURL(old); im.alt = says;
    shReady(new File([b], "almira-" + name + ".png", { type: "image/png" })); $("shGo").hidden = !canSend(SH.file); $("shSave").hidden = homeApp && !$("shGo").hidden; $("shCopy").hidden = !canCopy(); $("shCopy").classList.toggle("pri", $("shGo").hidden); $("shSave").classList.toggle("pri", $("shGo").hidden && $("shCopy").hidden);
}
function shPieces() {
  const host = $("shIds"), f = host.contains(document.activeElement) && document.activeElement.dataset.id; host.textContent = "";
  for (const id of SH.order) { const x = BY.get(id), i = SH.ids.indexOf(id), b = btn("pic", null, () => { if (i >= 0) SH.ids.splice(i, 1); else SH.ids.splice(2, 1, id); shPieces(); drawShare(); }); b.dataset.id = id; b.append(pic(look(x))); if (i >= 0) b.append(el("i", "letter", LETTERS[i])); b.setAttribute("aria-pressed", i >= 0); b.setAttribute("aria-label", title(x) + (i >= 0 ? ", " + LETTERS[i] : "")); host.append(b); }
  if (f) { const e = host.querySelector('[data-id="' + f + '"]'); if (e) e.focus({ preventScroll: true }); }
}
function shKind(k) { SH.k = k; SH.ids = suggest(SH.v, k); SH.order = [...SH.ids, ...fits(SH.v, k).map(x => x.id).filter(id => !SH.ids.includes(id))]; document.querySelector("#shK input[value=" + k + "]").checked = true; $("shIds").scrollTop = 0; shPieces(); }
function shMode(m) { SH.mode = m; const r_ = document.querySelector("#shF input[name=shm][value=" + m + "]"); if (r_) r_.checked = true; setText($("shT"), m === "year" ? "Your " + SH.year.year : "Share"); $("shAsk").hidden = m !== "ask"; setText($("shS"), SAYS[m]); drawShare(); }
/* v: a saved outfit. k: the piece in doubt, if one is. past: this one has been worn, so there is nothing left to ask. */
function openShare(v, k, past, ex = []) {
  if (!v) return; st.finish(); const some = past ? [] : ORDER.filter(j => askable(v, j)); SH.v = v; SH.ex = ex; SH.back = document.activeElement; $("toast").classList.remove("on"); $("shWhy").value = ""; $("shModes").hidden = !some.length; SH.order = [];
  document.querySelectorAll("#shK input").forEach(i => { i.parentNode.hidden = !some.includes(i.value); setText(i.nextElementSibling, i.value === "top" && v[0] === v[1] ? "One-piece" : SLOT[i.value]); }); if (some.length) shKind(some.includes(k) ? k : some.includes("sho") ? "sho" : some[0]);
  $("sh").hidden = false; cover(); shMode(some.length ? "ask" : "show"); (some.length ? document.querySelector("#shF input[name=shm]:checked") : $("shX")).focus({ preventScroll: true });
}
function closeShare() { SH.run++; shReady(null); $("sh").hidden = true; const im = $("shP"); if (im.src) URL.revokeObjectURL(im.src); im.removeAttribute("src"); im.alt = ""; cover(); const b = SH.back; (b && b.isConnected ? b : $("share")).focus({ preventScroll: true }); }
/* A question that went out waits on the Outfit screen until there is an answer. */
function gone(t) {
  if (SH.mode !== "ask") { if (t) shMsg(t); else closeShare(); return; } const q = { k: SH.k, ids: [...SH.ids], o: SH.v, why: $("shWhy").value.trim() }; closeShare(); edit(() => { S.ask = q; }); toast((t ? t + " " : "") + "Your question waits here for the answer.");
}
$("shGo").onclick = () => { const f = SH.file; if (!f) return; navigator.share({ files: [f], ...(SH.mode === "ask" && { text: askWords(SH.k, SH.ids.length, $("shWhy").value.trim(), SH.v[0] === SH.v[1]) }) }).then(() => gone(), e => { if (!e || e.name !== "AbortError") shMsg("The share menu did not open. Copy or save the picture instead.", true); }); };
$("shCopy").onclick = () => { const f = SH.file; if (f) navigator.clipboard.write([new ClipboardItem({ "image/png": f })]).then(() => gone("Copied. Paste it in a chat."), () => shMsg("The picture could not be copied. Save it instead.", true)); };
$("shSave").onclick = () => { const f = SH.file; if (!f) return; download(f); gone("Saved. Look in your downloads."); };
$("shF").addEventListener("change", e => { if (e.target.name === "shm") shMode(e.target.value); else if (e.target.name === "shk") { shKind(e.target.value); drawShare(); } });
let whyT = 0; $("shWhy").addEventListener("input", () => { shReady(null); clearTimeout(whyT); whyT = setTimeout(() => { if (!$("sh").hidden) drawShare(); }, 200); }); $("shF").addEventListener("submit", e => e.preventDefault());
$("shX").onclick = closeShare; $("share").onclick = () => { unlock(); openShare(saved(), null, false, E); };
/* The open question. Pressing the letter a friend gave puts the outfit it was about back on, with that piece. */
function asked() {
  const q = S.ask, host = $("asked"), was = host.hidden, left = q ? q.ids.filter(id => { const x = BY.get(id); return x && x.src && place(q.k, id) >= 0; }) : []; host.hidden = !left.length || !dressed(); host.textContent = "";
  if (!host.hidden) { const top = el("div", "qh"), row = el("div", "qs"), no = btn("t", "Forget it", () => { edit(() => { S.ask = null; }); toast("Question dropped", "Undo", () => edit(() => { S.ask = q; })); }); top.append(el("b", null, whichOf(q.k, q.o[0] === q.o[1])), el("span", null, "What did they say?"), no); for (const id of left) { const x = BY.get(id), l = LETTERS[q.ids.indexOf(id)], b = btn("pic", null, () => answer(id)); b.append(pic(look(x)), el("i", "letter", l)); b.setAttribute("aria-label", "They said " + l + ": " + title(x)); row.append(b); } host.append(top, row); }
  if (was !== host.hidden) size();
}
function answer(id) {
  const q = S.ask, before = saved(), x = BY.get(id); if (!q || !x) return; st.finish(); unlock(); edit(() => { S.ask = null; }); bring(id === inPlace(q.o, q.k) ? q.o : withPiece(q.o, q.k, id, opens(x)), q.k);      // the piece that was on goes back as it was, open or closed
  toast("Put on: " + title(x), "Undo", () => { st.finish(); edit(() => { S.ask = q; }); if (before) bring(before); });
}

/* ───────────── Ask: what is going on in this outfit, and a change that helps (coach.js) ─────────────
   on: it is open, over the lower part of the first screen, so the outfit stays in view and changes there. want: the quick choice that is pressed, or a goal from About you, as "goal:taller". key: what the answer is about; once that changes it is asked again.
   a: the answer. list, i: its changes and then what can be done with the clothes that are on, and which one shows. back: the outfit from before the change that was tried. not: changes passed over since it was opened. */
const AK = { on: false, want: null, key: "", a: null, list: [], i: 0, back: null, not: [] }, held = () => ORDER.filter(k => W[k].hold), askFor = () => vibeNow() || vibes().find(v => v.id === usual[partOf(new Date())]) || vibes().find(v => v.id === suits_()) || vibes()[0];
let coach = null, coming_ = null, expertOf = { key: "", it: null }; const learnCoach = () => coming_ = coming_ || Promise.all([import("./coach.js?v=53"), learnStyle()]).then(([x]) => { coach = x; return x; }, () => { coming_ = null; return null; });
const laid = () => ({ ...here(), open: !!cur("lay") && W.open, s: W.sho.items.length ? W.sho.i : null, e: ready_(E).map(x => x.id) }), askKey = (x = laid()) => JSON.stringify([x.t, x.b, x.l, !!x.l && x.open, x.s, x.e, askFor().id, AK.want, held(), known_()]), known_ = () => JSON.stringify([pieces(), M.cuts, vibes(), M.never, M.suits, M.out, M.you, M.felt]);
/* The closet as the coach sees it. What may be suggested is looked up each time, because locks change. */
let mayAsk = () => true; function theCoach() {
  const key = known_() + [S.saved.length, Object.keys(S.log).length]; mayAsk = drawable(rulesOf(M, held().filter(cur).map(k => cur(k).id)), idsIn(saved())); if (expertOf.key === key) return expertOf.it; const as = x => x && { ...worn(x), n: x.n, k: x.k, tone: x.tone, demo: !!x.demo }, P = Object.fromEntries(ORDER.map(k => [k, W[k].items.map(as)])), tint = tint_(), off = new Set(Object.keys(M.felt).filter(d => M.felt[d] === -1 && S.log[d]).map(d => S.log[d]).map(v => [v[0], v[1], ((v[2] || [])[0] || [""])[0], v[3] || ""].join("|")));
  expertOf = { key, it: coach.coachOf({ ...P, ext: owned().map(as), suit: v => rater(v, P, inGroup(groupOf(v)), false, mine_()), like: (list, ds) => favour(P)(list, ds), may: ids => mayAsk(ids), ...(tint && { tint }), off, cuts: M.cuts }) }; return expertOf.it;
}
/* What Rev said in About you always counts a little: the goals, and what a part to show or to soften asks for. */
const standing = () => guide.followed([...M.you.goals, ...["show", "soften"].flatMap(how => M.you[how].map(id => (guide.entry("part", id) || {})[how]))].filter(Boolean)), turnedDown = () => Object.keys(M.told).filter(k => M.told[k].n > 1 && -away_(M.told[k].day) < coach.WAIT);
function askNow() {
  if (!AK.on) return; if (!dressed()) { closeAsk(); return; } if (!coach || !guide) { $("ask").classList.add("wait_"); setText($("akS"), "Looking"); return; } const key = askKey(); if (key === AK.key) return; $("ask").classList.remove("wait_");
  const v = askFor(), goal = (AK.want || "").startsWith("goal:") && AK.want.slice(5); AK.key = key; AK.back = null; AK.i = 0; AK.a = theCoach().answer(laid(), { occasion: v, name: v.n, style: groupOf(v) === "in", want: goal ? undefined : AK.want || undefined, goals: goal ? [goal] : [], standing: standing(), keep: held(), not: [...AK.not, ...turnedDown()] });
  AK.list = [...AK.a.options, ...AK.a.free]; later(AK.a.options.slice(0, 2).flatMap(o => o.move.changed.map(c => BY.get(c.to)))); askShow();
}
function askShow() {
  const { a, list, i, back } = AK, it = list[i], move = it && it.move, box = $("ask"), row = $("akQ"), goals = M.you.goals.filter(id => guide.entry("goal", id)), all = [...coach.QUICK.map(q => [q[0], q[1]]), ...goals.map(id => ["goal:" + id, guide.entry("goal", id).name])], key = JSON.stringify(all);
  if (row.dataset.key !== key) { row.dataset.key = key; row.textContent = ""; for (const [w, n] of all) { const b = btn("chip", n, () => { AK.want = AK.want === w ? null : w; AK.key = ""; askNow(); }); b.dataset.w = w; row.append(b); } } for (const b of row.children) b.setAttribute("aria-pressed", b.dataset.w === AK.want);
  box.classList.toggle("fine", a.works); box.classList.toggle("tip", !!it && !move); setText($("akH"), a.works ? a.text : back && move.now >= .85 && !AK.want ? "This works for " + askFor().n + " now." : ""); $("akH").hidden = !$("akH").textContent;
  setText($("akS"), a.works ? a.see : back ? it.then ? up_(it.then.slice(5)) : "The rest stays as it was." : move ? it.see : a.options.length ? "Or keep everything on, and do this." : a.text);
  $("akC").hidden = !it; if (!it) return; const P = $("akP"); P.textContent = ""; P.hidden = !move; if (move) { const ch = move.changed, come = ch.filter(c => c.to); for (const c of come.length ? come : ch) { const im = pic(look(BY.get(c.to || c.from))); im.classList.toggle("off", !c.to); P.append(im); } }
  setText($("akT"), move ? (back ? "On now: " + small1(it.short) : move.changed.every(c => !c.from) ? it.title.slice(0, -1) : it.short) : it.title); setText($("akF"), move ? back ? "On now: " + small1(it.short) : it.title.slice(0, -1) : it.title); setText($("akE"), move ? it.text : it.do); setText($("akM"), move && !back ? it.helps.join(" ") : ""); $("akM").hidden = !$("akM").textContent;
  $("akY").hidden = !move; setText($("akY"), back ? "Undo" : "Try it"); $("akY").classList.toggle("tried", !!back); $("akN").hidden = i >= list.length - 1;
}
/* The outfit changes where it hangs, without the rail turning. */
function putOn(o) { AK.key = askKey(o); st.swap(() => { W.top.i = o.t; if (o.b !== null) W.bot.i = o.b; W.lay.i = o.l; if (o.s !== null) W.sho.i = o.s; W.open = o.open; E = [...o.e]; sensible(); }); note(); words(); }
function tryOut() {
  const it = AK.list[AK.i], move = it && it.move; if (!move) return; unlock(); st.finish(); if (AK.back) { takeBack(); askShow(); return; } const k = coach.changeKey(move.changed);
  wanted(move.changed.map(c => BY.get(c.to)).filter(Boolean)).then(() => { if (!AK.on || AK.list[AK.i] !== it || AK.back) return; const was = laid(); before(); AK.back = was; putOn(move.outfit); tick("lay", true); if (M.told[k]) edit(() => { delete M.told[k]; }); askShow(); });
}
function takeBack() { const was = AK.back; AK.back = null; past.pop(); putOn(was); }
/* Another: this one was not it. Turned down on two different days, a change stays away for ninety days. */
function askMore() {
  const it = AK.list[AK.i], today = ymd(new Date()); st.finish(); if (it.move) { const k = coach.changeKey(it.move.changed), t = M.told[k]; if (AK.back) takeBack(); AK.not.push(k); if (!t || t.day !== today) edit(() => { for (const o of Object.keys(M.told)) if (-away_(M.told[o].day) > 365) delete M.told[o]; M.told[k] = { n: (t ? t.n : 0) + 1, day: today }; }); } AK.i = Math.min(AK.i + 1, AK.list.length - 1); askShow();
}
function openAsk() {
  if (!dressed()) return; unlock(); st.finish(); reveal(); if (N.at) tray(null); near.to(1); Object.assign(AK, { on: true, want: null, key: "", a: null, list: [], i: 0, back: null, not: [] }); $("ask").hidden = false; $("akC").hidden = $("akH").hidden = true; setText($("akS"), ""); $("askGo").setAttribute("aria-expanded", "true"); askCover(); askNow(); if (AK.a === null) learnCoach().then(x => { if (!x || !guide) { closeAsk(); toast("This could not be loaded. Try again in a moment"); } else askNow(); }); watch(); $("ask").focus({ preventScroll: true });
}
function closeAsk(back) { if (!AK.on) return; AK.on = false; $("ask").hidden = true; $("askGo").setAttribute("aria-expanded", "false"); askCover(); watch(); if (back) $("askGo").focus({ preventScroll: true }); }
/* What lies under it cannot be pressed. On a phone held upright that includes the tabs. */
function askCover() { $("wear").inert = $("panel").inert = $("thread").inert = AK.on; $("app").classList.toggle("asking", AK.on); }
$("askGo").onclick = openAsk; $("akX").onclick = () => closeAsk(true); $("akY").onclick = tryOut; $("akN").onclick = askMore;

/* ───────────── occasions and styles: naming them, and starting a new one from the outfit on screen ───────────── */
function putVibes(v) { edit(() => { S.vibes = v; S.sets = !!v; }); }
function setVibes(change) { edit(() => { S.vibes = change(JSON.parse(JSON.stringify(vibes()))); S.sets = true; }); }
let vbId = null, vbBack = null;
const onScreen = () => dressed() ? { o: saved(), d: describe({ top: worn(cur("top")), bot: worn(cur("bot") || cur("top")), lay: cur("lay") && worn(cur("lay")), open: W.open, sho: cur("sho") && worn(cur("sho")) }) } : null;
function openVb(id) {
  vbId = id || null; vbBack = document.activeElement; const v = vibes().find(x => x.id === id); if (!v && !dressed()) return;
  $("vbT").textContent = v ? "Rename " + v.n : "A new occasion"; $("vbP").textContent = v ? "" : "Shuffle will find more outfits like the one you have on."; $("vbS").textContent = v ? "Save" : "Add"; $("vbM").textContent = ""; $("vbN").value = v ? v.n : ""; $("vb").hidden = false; cover(); begin($("vbN"), true);
}
function closeVb() { $("vb").hidden = true; cover(); if (vbBack && vbBack.isConnected) vbBack.focus({ preventScroll: true }); else if (!$("vIdeas").hidden) { const b = $("book").querySelector("[data-f^=edit]"); if (b) b.focus({ preventScroll: true }); }; }
$("vbF").addEventListener("submit", e => {
  e.preventDefault(); const n = $("vbN").value.trim().slice(0, 24), was = S.vibes && vibes(), id = vbId; if (!n) { $("vbM").textContent = "Give it a name first."; return; }
  if (vibes().some(v => v.id !== id && v.n.toLowerCase() === n.toLowerCase())) { $("vbM").textContent = "You already have one called " + n + "."; return; }
  if (id) setVibes(a => a.map(v => v.id === id ? { ...v, n } : v)); else { const shown = onScreen(), v = { id: "v-" + (Math.random().toString(36) + "000000").slice(2, 10), n, like: [shown] }; setVibes(a => [...a, v]); N.vibe = v.id; N.own = false; }
  closeVb(); words(); toast(id ? "Renamed to " + n : n + " is ready. Shuffle finds more like this.", "Undo", () => { putVibes(was); words(); });
});
$("vbX").onclick = closeVb;

/* ───────────── what a piece is: one tap for the kind, the rest filled in from it ───────────── */
const DETAILS = [["fit", "Fit", [[1, "Slim"], [2, "Regular"], [3, "Loose"]]], ["dress", "Dressiness", [[1, "Casual"], [2, "Smart casual"], [3, "Smart"]]], ["weight", "Weight", [[1, "Light"], [2, "Medium"], [3, "Heavy"]]], ["pat", "Pattern", [[0, "Plain"], [1, "Fine"], [2, "Bold"]]]];
/* The photo with four dots on it: where a layer opens. Almira guesses; a dragged dot is remembered. */
function lineBox(host) {
  const box = el("div", "where"), c = el("canvas"), svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), path = document.createElementNS("http://www.w3.org/2000/svg", "path"); let line = null, front = false, moved = false; svg.setAttribute("viewBox", "0 0 100 100"); svg.setAttribute("preserveAspectRatio", "none"); svg.append(path); box.append(c, svg);
  const show = () => { const [a, b, d, e, m, n, h, i] = line; path.setAttribute("d", "M" + a + " " + b + "L" + m + " " + n + "L" + d + " " + e + (front ? "M" + m + " " + n + "L" + h + " " + i : "")); dots.forEach((x, j) => { x.style.left = line[j * 2] + "%"; x.style.top = line[j * 2 + 1] + "%"; x.hidden = j === 3 && !front; }); };
  const put = (j, x, y) => { line[j * 2] = Math.max(0, Math.min(100, x)); line[j * 2 + 1] = Math.max(0, Math.min(100, y)); moved = true; show(); };
  const dots = ["Left end of the collar", "Right end of the collar", "Where the two sides meet", "Front line at the hem"].map((n, j) => {
    const b = el("button", "dot"); b.type = "button"; b.setAttribute("aria-label", n + ". Move with the arrow keys"); box.append(b);
    /* The collar's dots stand close together: a press takes the nearest one, and it moves with the finger from where it is, so it is never hidden under it. */
    let from = null; b.addEventListener("pointerdown", e => { e.preventDefault(); const r = box.getBoundingClientRect(), far = i => Math.hypot(r.left + line[i * 2] / 100 * r.width - e.clientX, r.top + line[i * 2 + 1] / 100 * r.height - e.clientY), i = [0, 1, 2, 3].filter(i => !dots[i].hidden).sort((a, b) => far(a) - far(b))[0]; dots[i].take(e); });
    b.take = e => { from = [e.clientX, e.clientY, line[j * 2], line[j * 2 + 1]]; b.setPointerCapture(e.pointerId); b.focus({ preventScroll: true }); };
    b.addEventListener("pointermove", e => { if (!from || !b.hasPointerCapture(e.pointerId)) return; const r = box.getBoundingClientRect(); put(j, from[2] + (e.clientX - from[0]) / r.width * 100, from[3] + (e.clientY - from[1]) / r.height * 100); });
    b.addEventListener("keydown", e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); put(j, line[j * 2] + d[0], line[j * 2 + 1] + d[1]); }); return b;
  });
  host.append(box);
  return { clear() { moved = false; line = null; }, set(img, l, opens) { const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, k = Math.min(1, 480 / Math.max(w, h)); c.width = w * k; c.height = h * k; c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); if (!moved) line = [...l]; front = opens; show(); }, opens(v) { front = v; if (line) show(); }, get: () => moved ? line : null };
}
function pieceForm(host, name) {
  let type = null, photo = null; const input = (kind, group, value, text) => { const l = el("label"), i = el("input"); i.type = kind; i.name = name + group; i.value = value; l.append(i, el("span", null, text)); return l; };
  const kinds = el("fieldset"), chips = el("div", "chips"), more = el("details"), sum = el("summary"), read = g => { const i = host.querySelector("input[name=" + name + g + "]:checked"); return i && i.value; }, tick = g => host.querySelector("input[name=" + name + g + "]");
  const layer = el("fieldset"), both = el("div", "chips"), over = input("checkbox", "over", 1, "Also works as a layer"), open = input("checkbox", "open", 1, "Opens all the way down"), spot = el("div", "spot"), hint = el("p", null, "Drag the dots if they are off the collar or the front.");
  kinds.append(el("legend", null, "What is it?"), chips); both.append(over, open); layer.append(el("legend", null, "As a layer"), both, spot); const where = lineBox(spot); spot.append(hint); more.append(sum);
  for (const [g, label, opts] of DETAILS) { const f = el("fieldset"), seg = el("div", "seg"); f.dataset.g = g; f.append(el("legend", null, label)); opts.forEach(o => seg.append(input("radio", g, ...o))); f.append(seg); more.append(f); }
  /* The cut: only what Rev touches here counts as said. */
  for (const [g, label] of [["rise", "Waist"], ["length", "Length"], ["neck", "Neck"], ["surface", "Surface"]]) { const f = el("fieldset"), opts = [["", "Not sure"], ...CUT[g]], seg = el("div", "seg" + (opts.length > 4 ? " six" : "")); f.dataset.c = g; f.append(el("legend", null, label)); opts.forEach(o => seg.append(input("radio", "-" + g, ...o))); f.append(seg); more.append(f); }
  let told = {}; host.append(kinds, layer, more);
  const put = (g, v) => { const i = host.querySelector("input[name=" + name + g + '][value="' + v + '"]'); if (i) i.checked = true; };
  const say = () => { sum.textContent = DETAILS.filter(d => d[0] !== "fit" || type !== "sho").map(([g, , opts]) => { const t = (opts.find(o => String(o[0]) === read(g)) || opts[1])[1]; return t + (g === "fit" ? " fit" : g === "weight" ? " weight" : g === "pat" && t !== "Plain" ? " pattern" : ""); }).join(", ").toLowerCase().replace(/^./, c => c.toUpperCase()); };
  const usual = f => { for (const g of ["fit", "dress", "weight"]) put(g, f[g]); say(); }, isLayer = () => type === "lay" || type === "top" && tick("over").checked;
  const layers = () => { layer.hidden = type !== "top" && type !== "lay"; over.hidden = type === "lay"; open.hidden = !isLayer(); spot.hidden = !isLayer() || !photo; where.opens(tick("open").checked); };
  host.addEventListener("change", e => { const g = e.target.name.slice(name.length); if (g[0] === "-") { told[g.slice(1)] = e.target.value; return; } if (g === "kind") { usual(KINDS[type][e.target.value]); tick("open").checked = !!KINDS[type][e.target.value].open; } else say(); layers(); });
  return {
    set(k, f, cut = {}) { type = k; told = {}; for (const x of more.querySelectorAll("[data-c]")) { x.hidden = !CUT_FOR[k].includes(x.dataset.c); put("-" + x.dataset.c, cut[x.dataset.c] || ""); } host.classList.toggle("pick", k === "ext"); chips.textContent = ""; for (const id in KINDS[k]) chips.append(input("radio", "kind", id, KINDS[k][id].n)); const v = f || factsOf({ k }); put("kind", KINDS[k][v.kind] ? v.kind : "other"); put("pat", v.pat); usual(v); tick("over").checked = !!v.over; tick("open").checked = f ? !!v.open : k === "lay"; more.open = false; more.hidden = k === "ext"; more.querySelector("[data-g=fit]").hidden = k === "sho"; layers(); },
    /* What Rev said about the cut, { part: value }, with "" for not sure. */
    cut: () => told,
    /* The photo to put the dots on. line: where they start. */
    photo(img, line) { photo = img; where.set(img, line, tick("open").checked); layers(); }, fresh() { photo = null; where.clear(); },
    get: () => type === "ext" ? { kind: read("kind") || "" } : ({ kind: read("kind"), fit: +read("fit"), dress: +read("dress"), weight: +read("weight"), pat: +read("pat"), ...(type === "top" && { over: tick("over").checked }), ...(isLayer() && { open: tick("open").checked }), ...(isLayer() && where.get() && { line: where.get() }) })
  };
}
for (const i of document.querySelectorAll("input[name=kind],input[name=ek]")) i.nextElementSibling.insertAdjacentHTML("afterbegin", icon(i.value));
const addForm = pieceForm($("dKind"), "a"), edForm = pieceForm($("eKind"), "e");

/* ───────────── adding a piece from a photo ───────────── */
const D = { queue: [], file: null, src: null, res: null, raf: 0, run: 0, added: 0, busy: false, reading: false, said: null, last: null, told: "", what: "" }, PRE = { top: "TP-", bot: "BT-", lay: "LY-", sho: "SH-", one: "OP-", ext: "EX-" }, inTwo = kind => ["socks", "tights", "jewel"].includes(kind), IN_MORE = ["ext", "one"];      // what: the kind of extra. inTwo: may come as two of the same      // said: the kind Rev chose, which a guess must not undo
const TIP = { top: "Lay it flat on a plain floor, bed or wall and take the photo from above.", lay: "Zip or button it up, lay it flat on a plain floor or bed and take the photo from above. Almira opens it for you.", sho: "Stand the pair on a plain floor and take the photo from the side, a little above. Edit lets you add a front view later.", ext: "Take a hat or a bag from the front. Lay anything else flat on a plain floor and take it from above." }; TIP.bot = TIP.one = TIP.top;
/* A small fingerprint of every photo, worked out when it is first needed. A piece of the same kind with nearly the same one is probably the same piece. */
const prints = new Map(), small1 = t => /^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t, tiny = im => { const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, k = Math.min(1, 240 / Math.max(w, h)), c = el("canvas"); c.width = Math.max(8, Math.round(w * k)); c.height = Math.max(8, Math.round(h * k)); const g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, c.width, c.height); return c; };
async function alikeOne(canvas, kind) {
  const p = printOf(tiny(canvas)); for (const x of allMine().map(o => BY.get(o.id))) { if (!x || !x.src || facts(x).kind !== kind) continue; if (!prints.has(x.src)) { await photo({ id: x.id, src: x.src }); if (!pics[x.id]) continue; prints.set(x.src, printOf(tiny(pics[x.id]))); } if (alikePrint(p, prints.get(x.src)) <= 6) return x; } return null;
}
const kindOf = () => (document.querySelector('#dlgF input[name=kind]:checked') || {}).value, setKind = k => { document.querySelectorAll('#dlgF input[name=kind]').forEach(r => { r.checked = r.value === k; }); tip(); }, keepOf = () => document.querySelector('#dlgF input[name=cut]:checked').value === "keep";
const tip = () => setText($("dlgP"), (D.think ? "Take a photo in the shop, or paste a picture from its page." : TIP[kindOf() || "top"]) + " The background is cut away here in your browser.");
function nextCode(kind) { const used = new Set([...BY.values(), ...allMine()].map(x => x.c)); let n = allMine().filter(x => x.k === kind).length + 1; while (used.has(PRE[kind] + pad(n))) n++; return PRE[kind] + pad(n); }
function dMsg(t, warn) { const m = $("dMsg"); m.textContent = t || ""; m.classList.toggle("warn", !!warn); }
function clearPhoto(msg) {
  D.src = D.res = D.hand = null; addForm.fresh(); $("drop").classList.add("empty"); $("prev").hidden = true; $("dropT").textContent = touch ? "Choose photos" : "Choose photos, or drop them here";
  $("dlgF").classList.add("bare"); $("dAdd").disabled = true; $("dSkip").hidden = true; $("nm").value = ""; $("tol").value = 50; $("tolRow").hidden = false;
  document.querySelector('#dlgF input[name=cut][value=cut]').checked = true; dMsg(msg || "");
}
let dBack = null;
/* An iPhone gives Safari and the Home Screen app a closet each, so clothes had better go straight into the one that stays. */
const iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1, homeFirst = () => !allMine().length && iOS && !matchMedia("(display-mode:standalone)").matches && !navigator.standalone;
const enough = () => S.own.filter(x => x.k === "top").length > 2 && S.own.filter(x => x.k === "bot").length > 1 || M.items.filter(isOne).length > 2, clothes_ = () => S.own.length + M.items.filter(isOne).length;
/* think: it is for something Rev is thinking of buying (see above), one at a time. */
function openDlg(kind, think = false) { D.run++; D.busy = D.reading = false; D.think = think; setText($("dlgT"), think ? "Before you buy" : "Add clothes"); setText($("dAdd"), think ? "See it with your clothes" : "Add to closet"); $("dPr").hidden = !think; $("dPrI").value = ""; $("dlgH").hidden = !homeFirst(); $("dTips").hidden = think || allMine().length > 9; $("dPaH").hidden = !iOS || !$("dlgH").hidden; D.had = clothes_(); D.ready = enough(); dBack = document.activeElement; D.queue = []; D.added = 0; D.last = null; D.said = kind || null; D.what = ""; clearPhoto(); setKind(kind || "top"); addForm.set(kindOf()); $("dlg").hidden = false; cover(); $("file").focus({ preventScroll: true }); }
function closeDlg() { D.run++; $("dlg").hidden = true; D.queue = []; D.src = D.res = null; cover(); (dBack && dBack.isConnected ? dBack : $("add")).focus({ preventScroll: true }); settled(); }
/* Said once the first clothes, or enough of them, are in. */
function settled() {
  if (clothes_() <= D.had) return; if (enough() && !D.ready && hanging().some(x => x.demo)) toast("You can now dress entirely from your own closet.", "Put the samples away", clearSamples); else if (!D.had) toast(clothes_() === 1 ? "Your first piece is on. Shuffle builds around it with samples until you add more." : "Your first clothes are in. Shuffle builds around them with samples until you add more."); else return; return true;
}
function leaveDlg() { if (D.busy) return; if (D.src) dMsg("Press Close to leave without " + (D.think ? "keeping " : "adding ") + (D.queue.length ? many(D.queue.length + 1, "photo") : "this photo") + ".", true); else closeDlg(); }    // a stray click or Escape does not throw photos away
/* hand: the cut-out as Rev left it, with where it was in the photo. It stays until another photo comes or the background is chosen again. */
const paired = () => kindOf() === "sho" || kindOf() === "ext" && inTwo(D.what);
$("dHand").onclick = async () => {
  if (!fix && !await photosReady() || !D.src || !D.res || D.busy) return; const run = D.run, back = () => $("dHand").focus({ preventScroll: true });
  fix.open({ photo: D.src, cut: D.res.canvas, x: D.res.x, y: D.res.y, hand: !!D.hand, left: back, again: c => cutout(c, { tol: +$("tol").value, keep: keepOf(), pair: paired() }), done: r => { if (D.run !== run) return; D.src = r.photo; D.hand = r.hand ? r : null; if (r.hand) document.querySelector('#dlgF input[name=cut][value=cut]').checked = true; addForm.fresh(); compute(false); back(); } });
};
/* A picture that was copied somewhere else. On an iPhone, Copy in Photos gives the piece already cut out. */
$("dPa").hidden = !(navigator.clipboard && navigator.clipboard.read); 
$("dPaste").onclick = async () => {
  const run = D.run, none = "There is no picture to paste. Copy one first."; try { const got = []; for (const it of await navigator.clipboard.read()) { const t = it.types.find(x => x.startsWith("image/")); if (t) got.push(new File([await it.getType(t)], "pasted", { type: t })); } if (D.run !== run) return; if (got.length) takeFiles(got); else dMsg(none, true); }
  catch (e) { if (D.run === run) dMsg(e && e.name === "NotAllowedError" ? "Almira may not read what you copied. Allow it when the browser asks, or choose the photo instead." : none, true); }
};
document.addEventListener("paste", e => { if ($("dlg").hidden || fix && fix.on || !e.clipboardData) return; const fs = [...e.clipboardData.files].filter(f => f.type.startsWith("image/")); if (fs.length) { e.preventDefault(); takeFiles(fs); } });
function cutNow() { if (D.hand) { D.res = { ...D.hand, mode: "cut", note: "" }; return; } D.res = cutout(D.src, { tol: +$("tol").value, keep: keepOf(), pair: paired() }); }
function compute(first) {
  if (!D.src) return; cutNow(); const shapeOf = () => { const c = D.res.canvas; return c.height / c.width > 1.22 ? "bot" : "top"; };
  if (first && !D.said && D.res.note) setKind(null);          // the photo's shape says nothing about the piece, so ask
  else if (first && !D.said || !kindOf()) { const c = D.res.canvas; setKind(D.last === "ext" ? "ext" : D.last === "sho" && c.height < c.width * .8 ? "sho" : shapeOf()); }
  if (first) addForm.set(kindOf() || "top", kindOf() === "ext" && D.what ? { kind: D.what } : undefined);
  const c = D.res.canvas, pv = $("prev"), k = kindOf(), which = k === "ext" && !D.what; pv.width = c.width; pv.height = c.height; pv.getContext("2d").drawImage(c, 0, 0); pv.hidden = false;
  if (k === "top" || k === "lay") addForm.photo(c, guessLine(cloth(c), measure(c, "top", D.res.mode).ax, c.width / c.height));
  $("tolRow").hidden = keepOf() || !!D.hand || D.res.mode === "alpha";
  dMsg(D.res.note ? D.res.note + (k ? " Choose another photo, or add this one as a full picture." : " Choose another photo, or say what it is to add this one as a full picture.") : which ? "Now say which kind of extra it is." : D.res.mode === "alpha" ? "Already cut out, so it comes in as it is." : (D.res.unsure && !D.res.edge && !keepOf() ? "The edge was hard to find here, so look closely. " : "") + (D.res.edge && !keepOf() ? "Part of it is outside the photo. One with some floor on every side cuts out better. " : D.told) + (D.queue.length ? D.queue.length + (D.queue.length === 1 ? " more photo" : " more photos") + " waiting after this one." : ""), !!D.res.note || !!D.res.edge && !keepOf());
  $("drop").classList.remove("empty"); $("dropT").textContent = "Press to change the photo"; $("dAdd").disabled = !k || which; $("dSkip").hidden = !D.queue.length; $("dlgF").classList.remove("bare"); if (which) $("dKind").scrollIntoView({ block: "nearest" });
}
/* One photo is read at a time. What is chosen while one is being read, or while a piece is being saved, waits its turn; what is chosen in its place comes next. */
async function nextPhoto() {
  const f = D.queue.shift(), run = D.run;
  if (!f) { clearPhoto(D.added ? D.added + (D.added === 1 ? " piece added." : " pieces added.") + " Choose more, or close." : ""); return; }
  clearPhoto("Reading the photo…"); D.reading = true; let src = null; try { src = await loadImage(f); } catch (e) { }
  if (D.run !== run) return; D.reading = false; if (!src) { clearPhoto(); dMsg("That file could not be read as a photo. JPG, PNG and WebP work.", true); setTimeout(() => { if (D.run === run && D.queue.length && !D.src && !D.reading) nextPhoto(); }, 900); return; }
  D.src = src; D.file = f; compute(true);
}
async function startMany(fs) { if (batch || await photosReady()) batch.start(fs); else closeDlg(); }
function takeFiles(list) { const fs = [...list].filter(f => /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(f.name)); if (!fs.length) { dMsg("Those are not photos.", true); return; } if (D.think) { fs.length = 1; D.queue = []; } if (fs.length > 1 && !D.busy && !D.reading && !D.queue.length) { D.run++; $("dlg").hidden = true; startMany(fs); return; } if (D.src && !D.busy) D.queue.unshift(...fs); else D.queue.push(...fs); if (!D.reading && !D.busy) nextPhoto(); }
$("file").addEventListener("change", e => { takeFiles(e.target.files); e.target.value = ""; });
const drop = $("drop");
drop.addEventListener("dragover", e => { e.preventDefault(); drop.classList.add("over"); }); drop.addEventListener("dragleave", () => drop.classList.remove("over"));
drop.addEventListener("drop", e => { e.preventDefault(); drop.classList.remove("over"); if (e.dataTransfer && e.dataTransfer.files) takeFiles(e.dataTransfer.files); });
$("tol").addEventListener("input", () => { cancelAnimationFrame(D.raf); D.raf = requestAnimationFrame(() => compute(false)); });
$("dlgF").addEventListener("change", e => { if (e.target.name === "cut") { D.hand = null; compute(false); } if (e.target.name === "kind") { D.said = kindOf(); tip(); D.what = ""; addForm.set(D.said); compute(false); } if (e.target.name === "akind" && kindOf() === "ext") { D.what = e.target.value; compute(false); } });
/* What is added is what was there at the press, whatever is pressed while it is being saved. Closing the window does not stop it. */
$("dlgF").addEventListener("submit", async e => {
  e.preventDefault(); if (!D.res || D.busy || D.reading || !kindOf() || kindOf() === "ext" && !D.what) return; D.busy = true; $("dAdd").disabled = true;
  const { run, src, file, res } = D, kind = kindOf(), more = addForm.get(), cut = Object.entries(addForm.cut()), name = $("nm").value.trim().slice(0, 60), here_ = () => D.run === run, no = t => { if (!here_()) { toast(t); return; } D.busy = false; $("dAdd").disabled = false; dMsg(t, true); };
  try {
    const think = D.think, twin = !think && D.sure !== src && await alikeOne(res.canvas, more.kind); if (twin && here_()) { D.sure = src; no("This looks like " + (twin.n ? "your " + small1(short(twin.n)) : "one you already have") + ". Add it anyway?"); return; }
    const m = measure(res.canvas, kind, res.mode), id = "u-" + (Math.random().toString(36) + "00000000").slice(2, 10), blob = await toBlob(res.canvas); if (!(await store(id, blob))) { no(NO_ROOM); return; }
    if (think) {
      const cost = priceOf($("dPrI").value), what = more.kind !== "other" && KINDS[kind][more.kind] ? KINDS[kind][more.kind].n : ONE[kind], tone = up_(colourName(m.tone)); have(id, blob); hold();
      edit(() => { M.think[id] = { k: kind, n: name || tone + " " + small1(what), ...m, day: ymd(new Date()) }; S.facts[id] = more; for (const [c, v] of cut) sayCut(M, id, c, v); if (cost !== undefined) M.info[id] = { price: cost }; });
      keepLarge(id, file); if (!here_()) { toast(title(BY.get(id)) + " is under Thinking about", "Show", () => openThink(id)); return; } D.busy = false; D.run++; $("dlg").hidden = true; D.src = D.res = null; cover(); openThink(id); return;
    }
    have(id, blob); hold(); edit(() => { (IN_MORE.includes(kind) ? M.items : S.own).push({ id, k: kind, c: nextCode(kind), n: name, ...m }); S.facts[id] = more; M.since[id] = ymd(new Date()); for (const [c, v] of cut) sayCut(M, id, c, v); }, id);
    const told = (name || "New " + (IN_MORE.includes(kind) && more.kind !== "other" ? KINDS[kind][more.kind].n.toLowerCase() : ONE[kind])) + " added"; if (here_()) { D.added++; D.last = kind; D.said = null; D.what = ""; D.told = told + ". "; } else toast(told); large(await keepLarge(id, file));
  } catch (err) { no("That piece could not be saved. Try a smaller photo."); return; }
  if (here_()) try { await nextPhoto(); } finally { if (here_()) { D.told = ""; D.busy = false; } }
});
/* Several photos at once have a screen of their own (batch.js). What is not in the closet yet waits, and the closet says so. */
const batchApp = () => ({
  put: store, get: async k => blobs.get(k) || ((await idb.get(k)) || {}).blob || null, del: keys => { for (const k of keys) idb.del(k).catch(() => { }); }, box, fix, twin: alikeOne, colour: colourName, toast, full: () => toast(NO_ROOM), bin: toBin, unbin: id => { clearTimeout(bin.get(id)); bin.delete(id); binned(id); },
  changed() { waitLine(); cover(); },
  add(l) { const first = !clothes_() && l.find(x => x.k === "top" || x.k === "bot" || x.k === "one"); hold(); for (const x of l) have(x.id, x.blob); edit(() => { for (const { id, k, kind, n, m } of l) { (IN_MORE.includes(k) ? M.items : S.own).push({ id, k, c: nextCode(k), n, ...m }); const { n: _, ...usual } = KINDS[k][kind]; S.facts[id] = k === "ext" ? { kind } : { kind, pat: 0, ...usual }; M.since[id] = ymd(new Date()); } }, first ? first.id : undefined); weighed = ""; weigh(); },
  left(n, added) { (dBack && dBack.isConnected ? dBack : $("add")).focus({ preventScroll: true }); if (n) toast(many(n, "photo") + (n === 1 ? " waits" : " wait") + " in Closet until " + (n === 1 ? "it has" : "they have") + " a name.", "Go on", () => batch.open()); else if (!settled() && added) toast(many(added, "piece") + " added"); }
});
/* Photos that were chosen and have no name yet, also from another time. */
const waits_ = () => { try { return !!box.getItem("almira-wait"); } catch (e) { return false; } };
function waitLine() { const n = batch ? batch.waiting() : 0; $("waits").hidden = !n; $("waits").textContent = ""; if (n) $("waits").append(many(n, "photo") + (n === 1 ? " waits" : " wait") + " for a name. ", btn("lnk", "Go on", () => { D.had = clothes_(); D.ready = enough(); dBack = $("cMany"); batch.open(); })); }
setTimeout(() => learnPhotos().then(yes => { if (yes) waitLine(); }), waits_() ? 0 : 1500);      // soon anyway, so it is there without a connection too
/* The larger copy is an extra: a piece does without it. Said once. */
let small_ = false; function large(ok) { weighed = ""; weigh(); if (ok || small_) return; small_ = true; toast("There was no room for the larger copy of the photo. The piece itself is kept."); }
$("dSkip").onclick = () => { if (!D.busy) nextPhoto(); }; $("dClose").onclick = closeDlg;
$("add").onclick = openPlus;

/* ───────────── changing a piece: its name and type when it is Rev's own, what it is for any piece ───────────── */
/* edNew: a new picture of the piece: { c, mode, turns, src, tol }. src: the larger copy it is being cut from again. */
let edNew = null; const turned = c => { const r = el("canvas"), g = r.getContext("2d"); r.width = c.height; r.height = c.width; g.translate(r.width, 0); g.rotate(Math.PI / 2); g.drawImage(c, 0, 0); return r; }, asCanvas = im => { const c = el("canvas"); c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height; c.getContext("2d").drawImage(im, 0, 0); return c; }, edKind = () => document.querySelector("#edF input[name=ek]:checked").value;
function showPic() {
  const x = BY.get(edId), img = edNew ? edNew.c : pics[x.id], c = $("edPic"), k = edKind(); $("edPh").hidden = !!x.demo || !img; $("edTolR").hidden = !(edNew && edNew.src) || edNew.hand || edNew.mode === "alpha"; if (!img) return; const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height; c.width = w; c.height = h; c.getContext("2d").drawImage(img, 0, 0);
  if (edNew && (k === "top" || k === "lay")) edForm.photo(edNew.c, guessLine(cloth(edNew.c), measure(edNew.c, "top", edNew.mode).ax, w / h));
}
function recut() { const k = edKind(), r = cutout(edNew.src, { tol: edNew.tol, pair: k === "sho" || k === "ext" && inTwo(edForm.get().kind) }); edNew.mode = r.mode; edNew.c = r.canvas; edNew.at = [r.x, r.y]; edNew.hand = false; for (let i = 0; i < edNew.turns % 4; i++) edNew.c = turned(edNew.c); setText($("edMsg"), r.note || ""); showPic(); }
$("edTurn").onclick = () => { const x = BY.get(edId); if (!edNew) edNew = { c: asCanvas(pics[x.id]), mode: x.photo ? "photo" : "cut", turns: 0 }; edNew.c = turned(edNew.c); edNew.turns++; edForm.fresh(); showPic(); };
/* With the larger copy at hand a missing part can be brought back from it. Without it there is only what is left in the picture. */
$("edHand").onclick = async () => {
  if (!fix && !await photosReady() || edId === null) return; const id = edId, x = BY.get(id), k = edKind(), was = edNew, cut = was ? was.c : asCanvas(pics[x.id]), whole = was && was.src, mode = was ? was.mode : x.photo ? "photo" : "cut", pair = k === "sho" || k === "ext" && inTwo(edForm.get().kind), back = () => $("edHand").focus({ preventScroll: true }); let photo = whole || cut, [px, py] = whole ? was.at : [0, 0];
  if (whole) { let w = cut.width, h = cut.height; if (was.turns % 2) [w, h] = [h, w]; for (let i = 0; i < was.turns % 4; i++) { [px, py] = [photo.height - py - h, px]; [w, h] = [h, w]; photo = turned(photo); } }
  fix.open({ photo, cut, x: px, y: py, hand: !whole || was.hand, left: back, again: c => whole ? cutout(c, { tol: was.tol, pair }) : { canvas: c, x: 0, y: 0 }, done: r => { if (edId !== id) return; edNew = { c: r.canvas, at: [r.x, r.y], mode: r.hand ? "cut" : mode, turns: 0, tol: was ? was.tol : 50, hand: r.hand, ...(whole && { src: r.photo }) }; edForm.fresh(); showPic(); back(); } });
};
$("edAgain").onclick = async () => { const id = edId; $("edAgain").disabled = true; try { const r = await idb.get(id + LARGE), src = await loadImage(r.blob); if (edId === id) { edNew = { src, turns: 0, tol: 50 }; $("edTol").value = 50; edForm.fresh(); recut(); } } catch (e) { setText($("edMsg"), "The larger copy of the photo could not be read."); } $("edAgain").disabled = false; };
let edRaf = 0; $("edTol").addEventListener("input", () => { cancelAnimationFrame(edRaf); edRaf = requestAnimationFrame(() => { if (edNew && edNew.src) { edNew.tol = +$("edTol").value; recut(); } }); });
let edId = null, face;                                      // face: a new front view for shoes, null once it is taken away, undefined while nothing changed
function showFace(k) {
  const x = BY.get(edId), img = face ? face.c : face === undefined && x && pics[x.id + FACE], c = $("faceC"); $("edFace").hidden = k !== "sho" || !x || !!x.demo || !!x.think; c.hidden = $("faceX").hidden = !img; setText($("faceB"), img ? "Change photo" : "Add a photo");
  if (img) { c.width = img.width; c.height = img.height; c.getContext("2d").drawImage(img, 0, 0); }
}
$("faceB").onclick = () => $("faceF").click(); $("faceX").onclick = () => { face = null; showFace("sho"); $("faceB").focus(); };
$("faceF").addEventListener("change", async e => {
  const f = e.target.files[0], id = edId; e.target.value = ""; if (!f) return; setText($("edMsg"), "");
  try { const r = cutout(await loadImage(f), { pair: true }); if (edId !== id) return; face = { c: r.canvas }; showFace("sho"); setText($("edMsg"), r.note || ""); } catch (err) { setText($("edMsg"), "That file could not be read as a photo. JPG, PNG and WebP work."); }
});
/* What is known of a piece without its front line, which belongs to one photo: another photo needs another line. */
const lineless = ({ line, ...f } = {}) => f;
const edPhoto = (x, k) => { const im = pics[x.id]; if (im && (k === "top" || k === "lay")) { const s = k === x.k && (S.facts[x.id] || {}).line; edForm.photo(im, s || (x.neck && x.neck.l.length > 1 ? lineOf(x) : guessLine(cloth(im), x.ax, x.w / x.h))); } };
function openEdit(id) {
  const x = BY.get(id); if (!x) return; edId = id; $("edPr").hidden = !x.think; $("edPrI").value = priceOn(id) ?? ""; $("edN").value = x.n; $("edOwn").hidden = $("edType").hidden = !!x.demo; $("edT").textContent = x.demo ? title(x) : "Edit this piece"; edForm.fresh();
  document.querySelector("#edF input[name=ek][value=" + x.k + "]").checked = true; $("edMsg").textContent = ""; edForm.set(x.k, facts(x), M.cuts[id]); edPhoto(x, x.k); face = undefined; showFace(x.k); edNew = null; $("edAgain").hidden = true; photo(x).then(() => { if (edId === id && !edNew) showPic(); }); showPic(); if (!x.demo) idb.get(id + LARGE).then(r => { if (edId === id) $("edAgain").hidden = !(r && r.blob); }, () => { });
  edWas = edNow(); $("ed").hidden = false; cover(); begin(x.demo ? $("eKind").querySelector("input:checked") : $("edN"));
}
/* Pulled down, or left with Back or a press beside it: what was changed is not saved, but it is not lost either. */
const edNow = () => JSON.stringify([$("edN").value, $("edPrI").value, (document.querySelector("#edF input[name=ek]:checked") || {}).value, edForm.get(), edForm.cut(), face === undefined ? 0 : face ? 1 : 2, edNew ? [edNew.turns % 4, !!edNew.src, edNew.tol, !!edNew.hand] : 0]); let edWas = "";
function leaveEdit() {
  const id = edId, f = face, p = edNew, was = edWas, lost = edNow() !== was; closeEdit(); if (!lost) return;
  toast("Your changes were not saved", "Go back", () => { if (!BY.get(id) || boxed()) return; edId = id; face = f; edNew = p; edWas = was; $("ed").hidden = false; cover(); $("edT").tabIndex = -1; $("edT").focus({ preventScroll: true }); });
}
function closeEdit() { const b = partsEl.querySelector('.pr[data-id="' + edId + '"]'); $("ed").hidden = true; edId = null; cover(); if (b) b.focus({ preventScroll: true }); }
$("edType").addEventListener("change", e => { const x = BY.get(edId); edForm.fresh(); edForm.set(e.target.value, e.target.value === x.k ? facts(x) : undefined, M.cuts[x.id]); edPhoto(x, e.target.value); showFace(e.target.value); if (edNew && edNew.src) recut(); else showPic(); });
$("edF").addEventListener("submit", async e => {
  e.preventDefault(); const id = edId, x = BY.get(id), more = edForm.get(), cut = Object.entries(edForm.cut()); if (!x || !x.demo && !withPhotos().some(o => o.id === id)) { closeEdit(); return; }
  const n = $("edN").value.trim().slice(0, 60), k = document.querySelector("#edF input[name=ek]:checked").value; let again = {}; if (k === "ext" && !more.kind) { $("edMsg").textContent = "Say which kind of extra it is first."; return; }
  const next = x.demo ? null : edNew; if (k !== x.k || next) try { again = { ...measure(next ? next.c : await loadImage(blobs.get(id)), k, next ? next.mode : x.photo ? "photo" : "cut"), ...(k !== x.k && { k, c: nextCode(k) }) }; }      // a waistband sits elsewhere than a hem, so measure again
  catch (err) { $("edMsg").textContent = "The photo could not be read, so the type stays as it was."; return; }
  const shoes = k === "sho" && !x.demo, off = x.front && (!shoes || face === null), now = shoes && face; let blob;
  let cut_; if (next) try { cut_ = await toBlob(next.c); } catch (err) { $("edMsg").textContent = "The photo could not be saved. Try again."; return; } if (edId !== id) return; if (next && !(await store(id, cut_))) { $("edMsg").textContent = NO_ROOM; return; }
  if (now) try { blob = await toBlob(now.c); } catch (err) { $("edMsg").textContent = "The front view could not be saved. Try a smaller photo."; return; }
  if (edId !== id) return; if (now && !(await store(id + FACE, blob))) { $("edMsg").textContent = NO_ROOM; return; }
  if (next) have(id, cut_); if (now) { have(id + FACE, blob); again.front = { w: now.c.width, h: now.c.height }; } else if (off) { dropPhoto(id + FACE); idb.del(id + FACE).catch(() => { }); }
  edit(() => { S.facts[id] = k === x.k ? { ...(next ? lineless(S.facts[id]) : S.facts[id]), ...more } : more; for (const [c, v] of cut) sayCut(M, id, c, v); const y = M.think[id] || allMine().find(o => o.id === id); if (M.think[id]) { const cost = priceOf($("edPrI").value), i = { ...M.info[id] }; if (cost === undefined) delete i.price; else i.price = cost; if (Object.keys(i).length) M.info[id] = i; else delete M.info[id]; delete again.c; } if (y) { if (off) delete y.front; Object.assign(y, again, { n }); const [from, to] = IN_MORE.includes(k) ? [S.own, M.items] : [M.items, S.own], i = from.indexOf(y); if (i >= 0) { from.splice(i, 1); to.push(y); } } }); if (now || next) rebuild(); if (edId === id) closeEdit(); if (M.think[id]) openThink(id); else toast("Saved");
});
$("edX").onclick = closeEdit;

/* ───────────── backups ───────────── */
let filing = false;
/* Asks the browser not to clear the closet when it runs short of room. */
const hold = () => { try { navigator.storage.persist().catch(() => { }); } catch (e) { } };
/* The larger copies of the photos, as they were taken. They are only read when someone wants them in the file. */
const stock = async k => { try { return ((await idb.get(k)) || {}).blob || null; } catch (e) { return null; } }, mb = n => { const m = n / 1e6; return (m < 10 ? Math.max(.1, m).toFixed(1).replace(".0", "") : Math.round(m)) + " MB"; }, AS_TEXT = 4 / 3;
let weighed = "";
async function weigh() {
  const list = withPhotos(), shots = Object.keys(M.shots), key = list.map(x => x.id).join() + urls.size + shots.join(); if (key === weighed) return; weighed = key;
  const big = await Promise.all(list.map(x => stock(x.id + LARGE))), more = big.reduce((n, b) => n + (b ? b.size : 0), 0) * AS_TEXT, usual = (list.flatMap(x => photosOf(x)).reduce((n, k) => n + (blobs.has(k) ? blobs.get(k).size : 0), 0) + (await Promise.all(shots.map(d => stock(d + DAYPIC)))).reduce((n, b) => n + (b ? b.size : 0), 0)) * AS_TEXT;
  if (key !== weighed) return; $("bigL").hidden = !more; if (!more) $("big").checked = false; $("bigT").textContent = "With full-size photos. The file will be about " + mb(usual + more) + " instead of " + mb(usual) + ".";
}
async function backup() {
  if (filing) return; filing = true; let file = null, lost = 0, ids = []; const day = ymd(new Date());
  try {
    catchUp(); await loadOwn(); const list = withPhotos(), photos = {}, add = async (k, blob) => { if (blob) photos[k] = await readURL(blob); };
    for (const k of list.flatMap(x => photosOf(x))) await add(k, blobs.get(k)); for (const d of Object.keys(M.shots)) await add(d + DAYPIC, await stock(d + DAYPIC)); if ($("big").checked) for (const x of list) await add(x.id + LARGE, await stock(x.id + LARGE));
    ids = list.filter(x => photos[x.id]).map(x => x.id); lost = list.length - ids.length; file = new File([packBackup(S, photos, new Date().toISOString(), M)], "almira-backup-" + day + ".json", { type: "application/json" });
  } catch (e) { toast("The backup could not be made"); }
  filing = false; if (!file) return;
  const made = said => { keepNow({ backup: { day, ids } }); alone(); toast(lost ? "Backup made, but " + many(lost, "photo") + " could not be read" : said); };
  if (homeApp && canSend(file)) handOver(file, () => made("Backup saved")); else { download(file); made("Backup made. Look in your downloads."); }
}
/* Opened from the Home Screen, an iPhone only shows a file that is downloaded, and keeps nothing. There a file goes through the share menu, where Save to Files is, and a backup counts once it was handed over.
   The menu only opens straight after a press. When making the file took too long for that, it gets a press of its own: pressed. */
const homeApp = navigator.standalone === true, download = f => { const a = el("a"), u = URL.createObjectURL(f); a.href = u; a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
function handOver(file, done, pressed) {
  navigator.share({ files: [file] }).then(done, e => { if (e && e.name === "AbortError") toast("The backup was not saved"); else if (pressed) toast("The backup could not be saved. Try it again in a moment."); else toast("Your backup is ready", "Save it", () => handOver(file, done, true), 60000); });
}
async function restore(file) {
  if (filing) return; filing = true; const put = [];
  const undo = () => put.forEach(k => { idb.del(k).catch(() => { }); dropPhoto(k); });
  try {
    const r = readBackup(await file.text()); if (r.error) { toast(r.error); filing = false; return; }
    if (r.state.vibes && !r.state.sets) { r.state.vibes = grown(r.state.vibes); r.state.sets = true; } catchUp(); if (S.vibes && !S.sets) edit(() => { S.vibes = vibes(); S.sets = true; }); await loadOwn(); if (!keeps) { toast("The photos of your closet did not open just now, so nothing was restored. Try again in a moment."); filing = false; return; } const here = new Map(withPhotos().map(x => [x.id, x])), theirs = [...r.state.own, ...r.more.items, ...Object.entries(r.more.think).map(([id, x]) => ({ ...x, id }))], put_ = async (k, shown) => { const blob = await (await fetch(r.photos[k])).blob(); if (!(await store(k, blob))) throw new Error("full"); put.push(k); if (shown) have(k, blob); }; let back = 0;
    for (const x of theirs) for (const k of photosOf(x)) if (!urls.has(k) && (!here.has(x.id) || photosOf(here.get(x.id)).includes(k))) { await put_(k, true); if (k === x.id) back++; }      // photos first, so the closet never lists a piece it cannot show
    for (const k of [...theirs.map(x => x.id + LARGE), ...Object.keys(r.more.shots).map(d => d + DAYPIC)]) if (r.photos[k] && !await stock(k)) await put_(k);
    let was = null, days = 0;
    const ok = edit(() => { was = [{ ...S }, { ...M }]; const next = merge(S, r.state, M.items.map(x => x.id)), later = joinMore(M, r.more, S, r.state); days = Object.keys(next.log).length - Object.keys(S.log).length; Object.assign(S, next, { hidden: next.hidden.filter(c => DEMO_ID.has(c)) }); Object.assign(M, later); });
    if (!ok) { edit(() => { Object.assign(S, was[0]); Object.assign(M, was[1]); }); throw new Error("full"); }
    const had = nowKept().backup || {}; keepNow({ backup: { day: had.day || ymd(new Date()), ids: [...new Set([...(had.ids || []), ...theirs.map(x => x.id)])] } }); if (put.length) { hold(); rebuild(); } else alone();
    const got = [back && many(back, "piece"), days && many(days, "logged day")].filter(Boolean).join(" and ");
    toast((got ? "Restored " + got : "Your closet already has everything in that backup") + (r.lost ? ". " + many(r.lost, "piece") + " had no photo in the file" : ""));
  } catch (e) { undo(); rebuild(); toast("That could not be restored, so nothing was changed. The browser may be out of room."); }
  filing = false;
}
$("bBackup").onclick = backup; $("bRestore").onclick = () => $("fRestore").click();
$("fRestore").addEventListener("change", e => { const f = e.target.files[0]; e.target.value = ""; if (f) restore(f); });

/* ───────────── start ───────────── */
/* What is on, with its locks, is remembered for the rest of the day: a reload, or a phone that let go of the page, changes nothing. */
let ready = false, last = null; try { const o = nowKept(); if (o.usual && typeof o.usual === "object") usual = o.usual; if (o.day === ymd(new Date())) { if (Array.isArray(o.v) && outfit(...o.v)) last = { ...o, v: outfit(...o.v), e: cleanIds(o.e) }; } } catch (e) { }
function remember() { if (DAY.n) return; const v = ready && saved(); if (v) keepNow({ day: wornOn, v, hold: ORDER.map(k => W[k].hold), vibe: N.vibe, own: N.own, usual, e: E }); }
/* Open dressed: in what was on last, or in what was logged or planned for today, or else in an outfit for the day. A weekday opens on Everyday and a weekend on Weekend, or on what Rev dressed for on the last such day. It stays the same all day. */
function todays() {
  const v = S.log[ymd(new Date())] || M.plan[ymd(new Date())], all = vibes(), n = dayN(), part = partOf(new Date()); if (!dressed()) return null; const day = all.find(v => v.id === usual[part]) || all.find(v => v.id === suits_()) || all[0];
  if (last && idsIn(last.v).every(hangs)) return { o: placesOf(last.v), own: last.own === true, vibe: typeof last.vibe === "string" ? last.vibe : null, hold: last.hold, ex: last.e };
  if (v && place("top", v[0]) >= 0 && (v[0] === v[1] || place("bot", v[1]) >= 0)) return { o: placesOf(v), own: true, vibe: day ? day.id : null, ex: withIt(ymd(new Date())) };
  if (!day) return null; const P = hung(), set = inGroup(groupOf(day)), [look] = ideas({ ...closet(), raters: set.map(v => rated(v, P, true)), looks: list => looksOf(list, P), n: 1, from: set.indexOf(set.find(v => v.id === day.id)), rnd: seeded(n) }); return look ? { o: look.o, own: false, vibe: day.id } : null;
}
function openToday() { const t = todays(); if (!t) return; N.own = t.own; N.vibe = t.vibe; E = t.ex || []; puts(t.o); if (Array.isArray(t.hold)) ORDER.forEach((k, i) => { W[k].hold = t.hold[i] === true; }); note(); }
/* What another day opens on: what is planned for it, or else an outfit that suits it. The same one each time. */
function onFor(n) {
  const d = dayAt(n), k = ymd(d), v = M.plan[k], all = vibes(), part = partOf(d); if (v && place("top", v[0]) >= 0 && (v[0] === v[1] || place("bot", v[1]) >= 0)) return { o: placesOf(v), own: true, vibe: null, ex: withIt(k) };
  const like = all.find(v => v.id === usual[part]) || all.find(v => v.id === (part === "end" ? "weekend" : "everyday")) || all[0]; if (!like || !dressed()) return null;
  const P = hung(), rate = rated(like, P, true), near = new Map(); for (const back of [2, 1]) { const q = DAY.of.get(n - back), v = q && q.v || M.plan[ymd(dayAt(n - back))] || S.log[ymd(dayAt(n - back))]; if (v) for (const id of idsIn(v)) near.set(id, 3 - back); }
  const list = lookbook({ ...closet(), raters: Array(12).fill(rate), looks: l => looksOf(l, P), rnd: seeded(dayN() + n * 7) }).filter(Boolean), again = o => { const q = got(o); return (near.get((q.lay || q.top || {}).id) || 0) * 3 + [q.top, q.bot].reduce((a, x) => a + (x && near.get(x.id) || 0), 0) + (q.sho && near.get(q.sho.id) || 0) * .3; };
  const look = list.reduce((a, o) => !a || again(o) < again(a) ? o : a, null); return look ? { o: look, own: false, vibe: like.id } : null;
}
/* The calendar was turned. What was on stays with its own day, and the other day's outfit comes round. */
function turnDay(n) {
  if (n === DAY.n) return; unlock(); st.finish(); if (N.at) tray(null); closeAsk(); if (!dressed()) { DAY.n = n; words(); return; }
  DAY.of.set(DAY.n, { v: saved(), hold: ORDER.map(k => W[k].hold), vibe: N.vibe, own: N.own, ex: E, past: past.splice(0) }); DAY.n = n; free();
  const was = DAY.of.get(n), t = was && was.v && idsIn(was.v).every(hangs) ? { ...was, o: placesOf(was.v) } : onFor(n); if (was) past.push(...was.past); if (!t) { words(); return; }
  N.own = t.own; N.vibe = t.vibe; E = (t.ex || []).filter(id => BY.has(id)); if (Array.isArray(t.hold)) ORDER.forEach((k, i) => { W[k].hold = t.hold[i] === true; }); RING.key = ""; words(); show_(t.o);
}
/* Left open past midnight, or brought back on another day: the locks of yesterday go and an outfit for today comes round. Undo brings the unfinished one back. It waits until nothing is open or moving. */
let dayKey = ymd(new Date()), waiting = 0, finger = false; for (const [n, on] of [["pointerdown", true], ["pointerup", false], ["pointercancel", false]]) addEventListener(n, () => { finger = on; }, true);
function newDay() {
  const k = ymd(new Date()); clearTimeout(waiting); if (k === dayKey || !ready) return; if (boxed() || N.at || $("picker").open || finger || rail.busy()) { waiting = setTimeout(newDay, 2000); return; }
  dayKey = k; last = null; if (DAY.n) { const was = DAY.of.get(0); DAY.n = 0; if (was && was.v && idsIn(was.v).every(hangs)) hangOn(placesOf(was.v)); } DAY.of.clear(); calendar.show(0); near.to(0); backHome(); if (wornOn !== k && dressed()) { before(); free(); const t = todays(); if (t) { N.own = t.own; N.vibe = t.vibe; E = t.ex || []; bringOn({ l: 0, s: 0, open: false, ...t.o }, 8); } } renderAll();
}

const modal=$("picker");
$("choose").onclick=()=>{ $("options").append($("cats"));modal.showModal() };
modal.addEventListener("close",()=>{$("parking").append($("cats"));$("choose").focus({preventScroll:true})});
modal.onclick=e=>{if(e.target===modal)modal.close()};
$("dismiss").onclick=()=>modal.close();
$("cats").addEventListener('click',e=>{if(e.target.closest('button')&&modal.open)modal.close()});
function instruments(){ setText($("choice"),$("vibe").textContent);$("choose").disabled=!dressed(); }
/* ── the outfits on the rail ──
   All for the occasion chosen, all with the pieces that are locked. at: which outfit hangs at which place. on: the place in front. They are thought of as they come into sight, so the rail never ends, and turning back finds the same ones. */
const cabinet = $("stage"), RING = { key: "", at: new Map(), on: 0, pool: [], turn: 0 };
const keyO = o => [o.t, o.b, o.l || 0, o.l ? !!o.open : false, o.s || 0].join();
const rail = makeRail($("ring"), cv, { pics, still, box: () => st.box(), beside: () => st.beside(), passed: () => { if (began) tick("lay"); }, settling: () => sew(true), arrived: () => { st.finishing(); st.sharpen(); hear(); sew(); }, at: i => {
  const o = thinkOf(i); if (!o) return null; const q = got(o), s = look(q.sho), hat = ready_(E).find(x => x.kind === "hat" && pics[x.id]), f = x => x && pics[x.id] ? shape(x) : null, need = [q.top, q.bot, q.lay, s].filter(Boolean), due = need.filter(x => !pics[x.id] && !failed.has(x.src)); if (due.length) later(due).then(() => rail.warm(i, i));
  return { key: keyO(o) + "|" + need.map(x => x.id).join() + (hat ? "|" + crown([hat]) : ""), open: o.open, hat, ready: () => need.every(x => pics[x.id]), get o() { return { top: f(q.top), bot: f(q.bot), lay: f(q.lay), sho: s && pics[s.id] ? s : null }; } };
} }); rail.only(1 - near.p);
/* The outfit for a place: the next good one that is not already in sight. null when the closet has no other. */
function thinkOf(i) {
  if (RING.at.has(i)) return RING.at.get(i); if (!dressed() || full()) return null; const near = new Set([keyO(here())]); for (const [j, o] of RING.at) if (o && Math.abs(j - i) < rail.n) near.add(keyO(o));
  for (let go = 0; go < 3; go++) { const k = RING.pool.findIndex(o => !near.has(keyO(o))); if (k >= 0) { const o = RING.pool.splice(k, 1)[0]; RING.at.set(i, o); return o; } if (go < 2) RING.pool.push(...think()); if (RING.pool.length > 80) RING.pool.splice(0, 40); }
  RING.at.set(i, null); return null;
}
/* Thinking up outfits takes a moment, so there are always a few in store, thought up while the rail stands still. */
let storing = 0; function store_() { clearTimeout(storing); storing = setTimeout(() => { if (rail.busy() || finger) { store_(); return; } if (dressed() && !full() && RING.pool.length < 12) RING.pool.push(...think()); }, 350); }
function think() { const pieces = hung(), rate = rated(vibeNow(), pieces, true); return lookbook({ ...closet(), raters: Array(12).fill(rate), most: 5000, looks: o => looksOf(o, pieces), rnd: seeded(dayN() * 31 + RING.turn++ * 137) }); }
/* After anything changes: what is on hangs in front. When the occasion or a lock changed, the others change with it. */
function alternatives() {
  if (!dressed()) { RING.at.clear(); rail.paint(); return; }
  const now = here(), key = JSON.stringify([ORDER.map(k => [W[k].items.map(x => x && x.k + x.id), W[k].hold && W[k].i]), leaning(), M.picks, M.you.like, M.you.avoid, M.never, M.suits, M.out, M.trip && M.trip.away && M.trip.days, E.some(id => Object.keys(M.never).some(k => k.includes(id))) && E, [...failed.keys()], N.own ? RING.v : RING.v = vibeNow() && vibeNow().id]);
  if (key !== RING.key) { RING.key = key; RING.at.clear(); RING.pool = []; rail.forget(); } RING.at.set(RING.on, now); if (RING.at.size > 90) for (const j of RING.at.keys()) if (Math.abs(j - RING.on) > 40) RING.at.delete(j);
  rail.paint(); rail.warm(RING.on - 3); others(); store_();
}
/* For someone who cannot see the rail: what came round, said once, when it has stopped. */
let hearing = 0; function hear() { clearTimeout(hearing); if (began) hearing = setTimeout(() => { if (!rail.busy() && dressed()) setText($("worn"), spoken()); }, 60); }
const spoken = () => ORDER.map(cur).filter(Boolean).map((x, i) => { const n = short(title(x)).replace(/\u2060/g, ""); return i && x.demo ? n[0].toLowerCase() + n.slice(1) : n; }).join(", ");
/* The same outfits as a row of buttons. */
function others() { const host = $("others"); host.textContent = ""; for (const d of [-2, -1, 1, 2]) { const o = thinkOf(RING.on + d); if (!o) continue; const li = el("li"), i = RING.on + d; li.append(btn(null, "Put on: " + named(asSaved(got(o))), () => wearPlace(i))); host.append(li); } }
function hangOn(o) { W.top.i = o.t; if (o.b !== null) W.bot.i = o.b; W.lay.i = o.l || 0; W.sho.i = o.s || 0; W.open = !!o.open; sensible(); }
/* An outfit comes round whole, never half dressed: when a photo is still on its way, the rail waits for it. A newer press, a lock or a change in the closet makes the waiting one void. */
let turnNo = 0;
const asHung = () => JSON.stringify(ORDER.map(k => [W[k].items.map(x => x && x.id), W[k].hold]));
function whole(o, go) {
  const q = got(o), need = [q.top, q.bot, q.lay, look(q.sho)].filter(Boolean), me = ++turnNo, was = asHung(); if (need.every(x => pics[x.id])) { go(); return; }
  const say = setTimeout(() => { if (me === turnNo) tell("Getting the photos"); }, 500); Promise.race([wanted(need), new Promise(r => setTimeout(r, 12000))]).then(() => { clearTimeout(say); if (me !== turnNo) return; const gone = need.some(x => failed.has(x.src)); if (was === asHung() && !gone) go(); else words(); if (gone) tell("A photo did not load. Try another outfit"); });
}
/* The outfit at this place goes on. turned: a finger is already bringing it round. */
function wearPlace(i, turned) {
  const o = thinkOf(i); if (!o) { if (rail.p !== RING.on) rail.turn(RING.on); return; } let now = false; whole(o, () => { now = true; wearNow(o, i, turned); }); if (!now) rail.turn(RING.on);
}
function wearNow(o, i, turned) {
  unlock(); if (!turned) st.finish(); before(); N.at = null; N.own = false; const far = Math.abs(i - rail.p); hangOn(o); RING.on = i; if (!turned) rail.turn(i); st.settle(); note(); words();
}
/* An outfit chosen some other way: from the place where it hangs, or hung a few places on and brought round. */
function bringOn(o, run) { whole(o, () => bringNow(o, run)); }
function bringNow(o, run) {
  const same = [...RING.at].filter(([, x]) => x && keyO(x) === keyO(o)).map(([j]) => j).sort((a, b) => Math.abs(a - RING.on) - Math.abs(b - RING.on))[0]; let i = run ? RING.on + run : same !== undefined && Math.abs(same - RING.on) < 12 ? same : RING.on - 1;
  if (run && RING.pool.length < 6 && !full()) RING.pool.push(...think());      // before the rail sets off, not on the way
  hangOn(o); RING.on = i; RING.at.set(i, here()); st.settle(); if (run) rail.spin(i, 700 + run * 150); else if (Math.abs(i - rail.p) > 3) rail.spin(i, 1100); else rail.turn(i); note(); words();
}


const cordB = $("tug"), cord = makeCord($("cordArt"), cordB, { still, press: () => { if (N.at) tray(null); spin(); }, pulled: k => { if (N.at) tray(null); spin(false, k); } });
function hangCord() { const w = cabinet.clientWidth, h = cabinet.clientHeight; if (!w) return; const x = w - doorW() - Math.max(17, w * .03); $("cordArt").setAttribute("viewBox", "0 0 " + w + " " + h); const long = w < 560 ? Math.max(38, h * .115) : h * .15; scene.style.setProperty("--hx", x + "px"); cordB.style.left = x + "px"; cordB.style.top = long + "px"; cord.size(x, long); }
function doorW() { const w = cabinet.clientWidth, d = Math.max(12, Math.min(34, w * .036)); cabinet.style.setProperty("--reveal", d + "px"); return d; }
const doors = [...cabinet.querySelectorAll(".door")], frame = $("frame");
/* The page of a day: its date, and the stamp when it is settled. */
const calendar = makeCalendar($("cal"), { still, rip, turned: turnDay, bounce: BOUNCE, face: n => { const d = dayAt(n), k = ymd(d), done = n > 0 ? M.plan[k] : n < 0 ? S.log[k] : S.log[k]; return { week: DAYS[d.getDay()].slice(0, 3), day: d.getDate(), month: MONTHS[d.getMonth()], mark: done ? n > 0 ? "Planned" : "Worn" : "", name: n === 0 ? "Today" : n === 1 ? "Tomorrow" : n === -1 ? "Yesterday" : DAYS[d.getDay()], say: DAYS[d.getDay()] + " " + d.getDate() + " " + MONTHS[d.getMonth()] + (n === 0 ? ", today" : n === 1 ? ", tomorrow" : "") }; } });
let entry, releaseSound;

function openDoors(open, audible = false) {
  clearTimeout(entry);
  clearTimeout(releaseSound);
  const moving = cabinet.classList.contains("shut") === open, tins = scene.classList.contains("painting");
  cabinet.classList.toggle("shut", !open); scene.classList.toggle("painting", !open && audible); if (!open) { near.to(0); near.loose(); } else sew(false, tins ? 240 : 40); if (began) thread();      // the names come when the tins have gone
  for (const door of doors) {
    door.setAttribute("aria-expanded", open);
    door.setAttribute("aria-label", open ? "Close wardrobe" : "Open wardrobe");
  }
  cordB.inert = !open;
  if (moving && audible) {
    unlock();
    releaseSound = setTimeout(() => tick("bot", true), still ? 0 : open ? 500 : 390);
  }
}

function reveal() {
  if (cabinet.classList.contains("shut")) openDoors(true);
}

for (const door of doors) {
  let gesture;
  const direction = door.classList.contains("left") ? 1 : -1;
  door.onclick = () => openDoors(cabinet.classList.contains("shut"), true);
  door.onpointerdown = event => {
    if (event.button || !event.isPrimary) return;
    clearTimeout(entry);
    handled = true;
    const reveal = parseFloat(cabinet.style.getPropertyValue("--reveal")) * near.p;
    const opened = !cabinet.classList.contains("shut");
    const edge = frame.getBoundingClientRect().left;
    const start = Math.max(0, edge - doors[0].getBoundingClientRect().left);
    gesture = { x: event.clientX, start, opened, max: doors[0].offsetWidth - reveal };
    door.setPointerCapture(event.pointerId);
  };
  door.onpointermove = event => {
    if (!gesture) return;
    const delta = (event.clientX - gesture.x) * direction;
    if (!gesture.drag && Math.abs(delta) < 6) return;
    gesture.drag = true;
    gesture.amount = Math.max(0, Math.min(gesture.max, gesture.start - delta));
    doors.forEach((panel, index) => {
      panel.style.transition = "none";
      panel.style.transform = (index ? "scaleX(-1) " : "") +
        "translateX(-" + gesture.amount + "px)";
    });
  };
  function end(event) {
    if (!gesture) return;
    if (gesture.drag) {
      const preventClick = click => click.stopImmediatePropagation();
      door.addEventListener("click", preventClick, { once: true, capture: true });
      setTimeout(() => door.removeEventListener("click", preventClick, true), 250);
      // Commit the dragged position to layout so the doors settle from that position.
      cabinet.getBoundingClientRect();
      doors.forEach(panel => {
        panel.style.transition = "";
        panel.style.transform = "";
      });
      const threshold = gesture.opened ? .66 : .33;
      openDoors(event.type === "pointercancel" ? gesture.opened : gesture.amount > gesture.max * threshold, true);
    }
    gesture = null;
  }
  door.onpointerup = door.onpointercancel = end;
}

/* The first time on a new day, yesterday's page comes off the calendar and the doors open. Any press goes before it. */
const fresh_ = !still && fromAddress() === "outfit" && nowKept().seen !== ymd(new Date()), intro = fresh_;
openDoors(!intro); if (fresh_ && !firstVisit) calendar.show(-1); keepNow({ seen: ymd(new Date()) });
function goodMorning() { if (calendar.n < 0) calendar.next(true); entry = setTimeout(() => openDoors(true), calendar.n < 0 || !firstVisit ? 420 : 60); }

/* Nothing shows before it works, and a closet of one's own not before its photos are in, or it would look empty for a moment. A store that does not answer gets two seconds. */
const opened = () => document.body.classList.remove("boot"); doorW(); rebuild(); openToday(); renderAll(); size(); if (allMine().length) setTimeout(opened, 2000); else opened();
setTimeout(() => { learnCoach(); buying(); tripping(); copying(); }, 4000);                                                                                            // ready before it is asked for, and kept for when there is no network
new ResizeObserver(size).observe($("stage"));
cabinet.classList.add("soon"); const firstOnes = dress(); urgent--; firstOnes.then(() => { began = true; requestAnimationFrame(() => scene.classList.add("live")); st.paint(); cabinet.classList.remove("soon"); setTimeout(tune, 500); bar(); near.stopped(); if (intro && cabinet.classList.contains("shut")) { if (handled) { calendar.show(0); openDoors(true); } else entry = setTimeout(goodMorning, 260); } else sew(); return later([...BY.values()].filter(x => x.src && !x.retired)); }).then(() => st.paint());
/* The first outfit, with its photos. One whose photo does not arrive makes room for another. */
async function dress() { for (let go = 0; go < 4; go++) { const on = ORDER.map(cur).map(look).filter(Boolean); await wanted(on); if (handled || on.every(arrived)) return; openToday(); renderAll(); } }
if (fromAddress() === "outfit") trail("outfit"); else goTo(fromAddress());      // an address that no longer leads anywhere goes away
let shape0 = ""; new ResizeObserver(() => { const now = [innerWidth, innerHeight].join(); size(); if (now !== shape0) { shape0 = now; words(); redraw(); } }).observe($("app"));
if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
setInterval(newDay, 60000); addEventListener("pageshow", newDay); document.addEventListener("visibilitychange", () => { if (!document.hidden) newDay(); });
/* Away for a good while, it opens on today again, and on the outfit. */
let leftAt = 0; document.addEventListener("visibilitychange", () => { if (document.hidden) { leftAt = Date.now(); return; } if (!leftAt || Date.now() - leftAt < 12e5 || boxed() || !onOutfit() || N.at || AK.on) return; if (DAY.n) calendar.home(); near.to(0, true); });
ownPhotos().then(async () => { if (document.body.classList.contains("boot")) await wanted(ORDER.map(cur).map(look)); st.paint(); opened(); storeNote(); ready = true; remember(); backHome(); redraw(); moveSketch(); });
/* Extras from the first sketch come over, once. Only when every one of them is safely in the closet does their old store go. */
async function moveSketch() {
  const old = await sketched(); if (!old) return; const got = [];
  for (const x of old.list) { if (allMine().some(y => y.id === x.id)) continue; try { const c = await loadImage(x.blob); if (!(await store(x.id, x.blob))) return; got.push([x, measure(c, "ext", "cut")]); } catch (e) { } }      // one that is no picture is left behind
  if (got.length) { for (const [x] of got) have(x.id, x.blob); if (!edit(() => { for (const [{ id, kind }, m] of got) if (!M.items.some(y => y.id === id)) { M.items.push({ id, k: "ext", c: nextCode("ext"), n: "", ...m }); S.facts[id] = { kind: KINDS.ext[kind] ? kind : "bag" }; M.since[id] = ymd(new Date()); } })) return; for (const [x] of got) if (x.on) putE(x.id); await wanted(ready_(E)); st.paint(); words(); }
  await old.done();
}
/* On the web, a copy of the files is kept so Almira opens without a connection (see sw.js). The first visit fills it. */
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").then(async () => {
  if (navigator.serviceWorker.controller) return; await later([...BY.values()].filter(x => x.demo && !x.retired)); const here = new URL("./", location).href, had = performance.getEntriesByType("resource").map(e => e.name).filter(u => u.startsWith(here) && !u.endsWith("/sw.js"));
  await (await caches.open("almira-files")).addAll([...new Set([here, ...had, ...["manifest.webmanifest", "favicon.ico", "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png"].map(f => new URL(f, here).href)])]);
}).catch(() => { });
