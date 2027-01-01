/* The style knowledge at work: it measures an outfit on 27 things, says how far a change goes towards a goal or an occasion, and finds the few entries that matter for a question.
   The words are in style-guide.js. No page or storage in here, and nothing about a body is ever worked out: Almira only knows what Rev said. */
import { GUIDE } from "./style-guide.js?v=51";
import { KINDS } from "./style.js?v=51";

const TABLES = new Map(), ONES = new Map();
/* What a goal pulls on, "legs+3 dark-1", as [["legs", 3], ["dark", -1]]. */
export const LEVERS = "legs legline column vertical eyeup eyedown loosebot loose contrast layered dark matt close pattern texture structure heavy waist smart colour statement mix spread shine warm flatshoe balance".split(" ");
const pulls = text => (text || "").split(/\s+/).filter(Boolean).map(t => { const m = /^([a-z]+)([+-][\d.]+)$/.exec(t); if (!m || !LEVERS.includes(m[1])) throw Error("unknown measure " + t); return [m[1], +m[2]]; });
for (const [kind, cols, rows] of GUIDE) TABLES.set(kind, rows.map(r => { const e = Object.fromEntries(cols.map((c, i) => [c, r[i]])); if (e.levers) e.pulls = pulls(e.levers); ONES.set(kind + ":" + e.id, e); return e; }));
export const entries = kind => TABLES.get(kind) || [];
export const entry = (kind, id) => ONES.get(kind + ":" + id);
/* A goal, or an occasion, which pulls on the same measures. */
const wish = id => entry("goal", id) || entry("steer", id), said = v => !!v && !/^None\.?$/.test(v), split = s => s.split(",").map(x => x.trim()).filter(said);

/* What is usual for a kind. A kind that is not in a list is not known there, and then the measure is left out. */
const SHOULDER = { blazer: 1, coat: .9, jacket: .7, overshirt: .5, shirt: .5, polo: .35, vest: .4, blouse: .2, cardigan: .2, knit: .15, tee: .1, sweat: .1, hoodie: 0, tank: 0 };
const NECKS = { shirt: .7, polo: .6, blouse: .6, cardigan: .6, tank: .5, tee: .2, knit: .1, sweat: .1, hoodie: .2 }, NECKLINE = { round: .2, v: .8, scoop: .7, collar: .65, high: 0 };
const ROUGH = { knit: .8, cardigan: .8, jeans: .7, overalls: .6, coat: .6, overshirt: .5, cargos: .4, hoodie: .4, blazer: .4, boots: .4, sweat: .3, scarf: .8 }, SMOOTH = .2;
const EASY = { trainers: 1, runners: 1, boots: .7, sandals: .6, flats: .6, loafers: .5, formal: .4, heels: 0 };
const BARE = ["dress", "skirt", "shorts"], RISE = { low: 0, mid: .4, high: .8 }, HEM = { short: .2, hip: 0, long: -.3 }, WAIST = { short: .3, hip: 0, long: -.2 };
const lim = v => v < 0 ? 0 : v > 1 ? 1 : v, apart = (p, q) => Math.hypot(p.L - q.L, p.a - q.a, p.b - q.b), near = (p, q) => lim(1 - apart(p, q) / 50);
/* How much each piece stands out from the rest. A small thing needs more to be seen, so extras count for less. */
const SMALL = .7;
function strength(o) {
  const all = [o.top, o.bot === o.top ? null : o.bot, o.lay, o.sho].filter(Boolean), n = all.length, extras = o.ext || []; all.push(...extras);
  return all.map((p, i) => { let least = Infinity; for (const q of all) if (q !== p) least = Math.min(least, apart(p, q)); return { p, small: i >= n, v: ((least === Infinity ? 0 : least) / 50 + p.C / 60 + p.pat * .3) * (i >= n ? SMALL : 1) }; }).sort((a, b) => b.v - a.v);
}
/* The piece the eye goes to first, and how far ahead of the next it is. */
export function leader(o) { const [first, next] = strength(o); return { id: first.p.id, ahead: first.v - (next ? next.v : 0) }; }
/* A piece named as the statement has to stay, and to stay the strongest. */
export const holds = (star, o) => !star || leader(o).id === star;

/* An outfit on every measure, from 0 to 1. o: { top, bot, lay, open, sho, ext }, each from wear(); a one-piece is both top and bot. d: what describe() says of it. cuts: id -> what is known of its cut, as in more.js.
   What is not known is left out, so it never counts for or against anything. */
export function levers(o, d, cuts = {}) {
  const { top, bot, lay, sho } = o, one = bot === top || !bot, by = Object.fromEntries((o.ext || []).map(x => [x.kind, x])), cut = p => p && cuts[p.id] || {}, over = lay && !o.open ? lay : top, low = one ? top : bot, bare = BARE.includes(low.kind), rank = strength(o), lead = rank[0], worn = rank.filter(r => !r.small).map(r => r.p), l = {};
  /* lines: how far top, bottom and shoes run on into each other. A belt in another shade cuts them. */
  const belt = by.belt ? 1 - Math.max(near(by.belt, low), near(by.belt, over)) : 0; l.column = lim((over === low ? 1 : near(over, low)) - .3 * belt);
  const sock = by.socks || by.tights, leg = by.tights && bare ? by.tights : bare ? null : low; if (sho && leg) l.legline = lim(near(leg, sho) + (sock && !bare ? (Math.max(near(sock, low), near(sock, sho)) - .6) * .35 : 0));
  const neck = by.scarf ? 0 : by.tie ? .6 : NECKLINE[cut(top).neck] ?? NECKS[top.kind]; if (neck !== undefined) l.vertical = lim((lay && o.open ? .6 : 0) + neck * (lay && !o.open ? .5 : .6));
  /* where the eye goes */
  const high = lead.p === lay || lead.p === top && !one || ["hat", "scarf", "tie", "glasses", "jewel"].includes(lead.p.kind);
  l.eyeup = lim((high ? .6 : 0) + (one ? 0 : (top.L - bot.L) / 100) + .2 + (by.hat ? .2 : 0) + (by.glasses ? .15 : 0) + (by.jewel ? .12 : 0) + (by.tie ? .15 : 0) + (by.scarf ? .1 : 0));
  l.eyedown = lim((lead.p === sho || lead.p.kind === "socks" || lead.p.kind === "tights" ? 1 : lead.p === bot && !one ? .6 : 0) + (by.socks && !bare ? .4 * (1 - Math.max(near(by.socks, low), sho ? near(by.socks, sho) : 0)) : 0));
  /* shape */
  if (low.kind !== "dress") l.loosebot = (low.fit - 1) / 2; const fits = [over, lay && o.open && lay, !one && bot].filter(Boolean); l.loose = (fits.reduce((a, p) => a + p.fit, 0) / fits.length - 1) / 2; l.close = 1 - l.loose; l.layered = d.layered; l.heavy = d.heavy; if (!one) l.balance = lim(1 - Math.abs(over.fit + (lay ? .5 : 0) - (4 - bot.fit)) / 2.5);
  const frame = SHOULDER[(lay || top).kind]; if (frame !== undefined) l.structure = frame; const rise = RISE[cut(low).rise], hem = cut(top).length; if (rise !== undefined || !one && HEM[hem] !== undefined) l.legs = lim((rise ?? .4) + (one ? 0 : HEM[hem] ?? 0));
  l.waist = lim({ 1: .35, 2: .2, 3: .05 }[over.fit] + (over === top && !one ? WAIST[hem] ?? 0 : 0) + (rise === .8 && !one ? .1 : 0) + (by.belt ? .25 : 0));
  /* surface and colour */
  const rough = worn.map(p => cut(p).surface === "textured" ? .9 : ROUGH[p.kind] ?? SMOOTH); l.texture = lim(Math.max(...rough, by.scarf ? ROUGH.scarf * .8 : 0) * .6 + rough.reduce((a, v) => a + v, 0) / rough.length * .4);
  if (worn.some(p => cut(p).surface)) { const share = s => worn.filter(p => cut(p).surface === s).length / worn.length; l.matt = share("matt"); l.shine = lim(share("shiny") + (by.jewel ? .2 : 0)); }
  l.dark = d.dark; l.contrast = lim(d.contrast + (by.glasses ? .1 * (1 - by.glasses.L / 100) : 0)); l.pattern = d.pattern; l.colour = d.colour; l.spread = d.spread;
  for (const x of o.ext || []) { l.pattern = lim(l.pattern + x.pat * .08); l.colour = Math.max(l.colour, lim(SMALL * x.C / 55)); for (const p of worn) l.spread = Math.max(l.spread, lim(.8 * SMALL * Math.hypot(x.a - p.a, x.b - p.b) / 45)); }
  /* a belt, a bag and shoes in one colour tie the outfit together */
  const tied = [by.belt, by.bag, sho].filter(Boolean); if (tied.some((p, i) => tied.some((q, j) => j > i && near(p, q) > .75))) l.spread *= .8;
  l.statement = lim(lim(lead.v / 1.6) * (1 - .4 * lim((rank[1] ? rank[1].v : 0) / (lead.v + .01))) + (by.jewel ? .06 : 0));
  /* how smart, how warm, how easy to walk in */
  l.smart = lim(.06 + .82 * d.dress + (by.tie ? .12 : 0) + (by.watch ? .04 : 0) + (by.jewel ? .03 : 0) - (by.hat ? .06 : 0)); l.mix = d.mix; l.warm = lim(.55 * d.heavy + .45 * d.layered + (by.scarf ? .2 : 0) + (by.hat ? .08 : 0) + (by.tights && bare ? .12 : 0) + (by.socks ? .03 : 0));
  if (sho && EASY[sho.kind] !== undefined) l.flatshoe = EASY[sho.kind]; return l;
}
/* How much each measure usually differs between the outfits of this closet. A step counts by that. */
export function spreadOf(list) {
  const r = {}; for (const k of LEVERS) { let n = 0, sum = 0, sq = 0; for (const l of list) if (l[k] !== undefined) { n++; sum += l[k]; sq += l[k] * l[k]; } if (n) r[k] = Math.max(.05, Math.sqrt(Math.max(0, sq / n - (sum / n) ** 2))); } return r;
}
/* The first bit of a change counts most, so one thing taken very far never outweighs all the rest. */
const step = (k, a, b, usual) => { const v = (b[k] - a[k]) / (usual[k] || 1); return 1.5 * Math.tanh(v / 1.5); };
/* How far a change goes towards the goals: above 0 when it serves them. before and after: from levers(). usual: from spreadOf(). */
export function towards(goals, before, after, usual) {
  let s = 0, n = 0; for (const id of goals) { const g = wish(id); if (g) for (const [k, w] of g.pulls) if (before[k] !== undefined && after[k] !== undefined) { s += w * step(k, before, after, usual); n += Math.abs(w); } } return n ? s / n : 0;
}
/* The least a change has to do to be worth offering. */
export const LEAST = .08;
export const worth = (goals, before, after, usual) => { const t = towards(goals, before, after, usual); return t >= LEAST ? t : 0; };
/* Goals no change of clothes can serve, where Almira only gives advice. */
export const ADVICE = [];
/* The same in words: what a change helps, and what it costs, for these goals. */
export function trade(goals, before, after, usual) {
  const sum = new Map(); for (const id of goals) { const g = wish(id); if (g) for (const [k, w] of g.pulls) if (before[k] !== undefined && after[k] !== undefined) { const by = step(k, before, after, usual); if (Math.abs(by) > .35) sum.set(k, { by, v: (sum.has(k) ? sum.get(k).v : 0) + w * by }); } }
  const list = [...sum].sort((p, q) => Math.abs(q[1].v) - Math.abs(p[1].v)), say = ([k, x]) => entry("lever", k)[x.by > 0 ? "more" : "less"]; return { helps: list.filter(([, x]) => x.v > .3).slice(0, 3).map(say), costs: list.filter(([, x]) => x.v < -.3).slice(0, 2).map(say) };
}
/* Two goals that pull most measures in opposite directions. */
export function opposed(a, b) {
  const p = wish(a), q = wish(b); if (!p || !q) return false; const other = new Map(q.pulls); let both = 0, n = 0, m = 0; for (const [k, w] of p.pulls) { both += w * (other.get(k) || 0); n += w * w; } for (const [, w] of q.pulls) m += w * w; return both / Math.sqrt(n * m) < -.35;
}
/* The goals that are followed: each once, and never two that pull apart. The one said first wins. */
export const followed = goals => goals.reduce((r, id) => wish(id) && !r.includes(id) && !r.some(x => opposed(x, id)) ? [...r, id] : r, []);

/* The entries of a kind whose usual phrases are in a line, the longest match first. */
const inLine = (line, phrase) => phrase.length > 2 && new RegExp("(^|[^a-z])" + phrase.toLowerCase().replace(/[^a-z0-9 ']/g, ".") + "([^a-z]|$)").test(line);
const matches = (line, kind, ok) => entries(kind).map(e => [Math.max(0, ...split(e["they say"]).filter(p => inLine(line, p) && (!ok || ok(p))).map(p => p.length)), e]).filter(([n]) => n).sort((a, b) => b[0] - a[0]).map(([, e]) => e);
export const heard = (line, kind) => matches(line.toLowerCase(), kind);
/* What a person says about their own body. Only with I, my or me in the line. A word for a size has to be said of the person, so a long flight or a heavy coat is no remark about a body. */
const SIZES = "short small petite tall long lanky thin slim skinny big large heavy broad fat athletic muscular curvy young older mature masculine feminine seated middle".split(" "), OF_ME = "\\b(?:i'?m|i am|i feel|i look|me look|me feel|makes? me|main|mujhe)(?:\\s+(?:look|feel|a|bit|little|so|too|very|quite|really|rather|pretty|more|all|just|not|thoda|thodi|bahut))*\\s+";
export function aboutBody(text) {
  const line = text.toLowerCase().replace(/’/g, "'"); if (!/\b(i|i'm|im|my|me|main|mera|meri|mujhe)\b/.test(line)) return [];
  return matches(line, "body", p => !SIZES.includes(p) || new RegExp(OF_ME + p + "\\b(?!\\s+(?:on|of|in|into|about)\\b)").test(line));
}

/* What can be done with the clothes that are on, best first. kinds: the kinds that are on. */
export function freeMoves(goals, kinds) {
  const list = []; for (const h of entries("how")) { const fits = split(h.kinds); if (!fits.includes("any") && !fits.some(k => kinds.includes(k))) continue; let s = 0; for (const id of goals) { const g = entry("goal", id); if (!g) continue; if (split(g.how).includes(h.id)) s += 3; const w = new Map(g.pulls); for (const [k, v] of h.pulls) s += .4 * v * (w.get(k) || 0); } if (s > 0) list.push([s, h]); }
  return list.sort((a, b) => b[0] - a[0]).map(([, { id, title, do: what, why, but }]) => ({ id, title, do: what, why, ...(said(but) && { but }) }));
}
/* The few entries that matter now, as short lines, most useful first, together never longer than size. body: what Rev said, with manner: balance, show or soften. show, soften: parts from "About you"; they are only named, nobody is described. */
export function knowledge({ goals = [], body = [], manner = "balance", show = [], soften = [], problem, style, occasion, kinds = [], colours = [], tags = [] }, size = 1500) {
  const L = [], add = (name, text) => { const s = (name ? name + ": " : "") + text; if (said(text) && !L.includes(s)) L.push(s); }, get = (kind, id, f) => { const e = id && entry(kind, id); if (e) f(e); };
  if (goals.length > 1) for (const c of entries("conflict")) if (goals.includes(c.a) && goals.includes(c.b)) { add("Both at once", c.do); break; }
  for (const id of goals) get("goal", id, g => { add(g.name, g.do); add("Careful", g.watch); });
  for (const id of body) get("body", id, b => { add(b.name + ", to " + manner, b[manner]); add("", b.note); });
  for (const [how, list] of [["show", show], ["soften", soften]]) for (const id of list) get("part", id, p => get("body", p.body, b => add(p.name + ", to " + how, b[how])));
  get("problem", problem, p => { add("Likely causes", p.likely); add("Fix", p.fix); }); get("style", style, s => { add(s.name, s["made of"] + " " + s["with what you have"]); add("", s["keep it real"]); }); get("occasion", occasion, o => { add(o.name, o.aim); add("Avoid", o.avoid); add("Think of", o["think of"]); });
  for (const k of kinds) get("piece", k, p => add(p.name, p.wear)); const about = [...goals, ...tags, ...kinds]; for (const [, c] of entries("card").map(c => [split(c.tags).filter(t => about.includes(t)).length, c]).filter(([n]) => n).sort((a, b) => b[0] - a[0]).slice(0, 4)) add(c.title, c.do);
  for (const c of colours) get("colour", c, k => add(k.name, "calm with " + k["calm with"] + "; strong with " + k["strong with"] + ". " + k.tip));
  const out = []; let n = -1; for (const s of L) if (n + 1 + s.length <= size) { out.push(s); n += 1 + s.length; } return out;
}

/* Mistakes in the guide: an id twice, a cell left empty, or a name that does not exist. list: entries to look at, each with its kind; all of them unless given. */
export function faults(list) {
  const known = [...new Set(Object.values(KINDS).flatMap(Object.keys))].filter(k => k !== "other"), bad = [], seen = new Set(), all = list || [...TABLES].flatMap(([kind, rows]) => rows.map(e => ({ ...e, kind })));
  for (const { pulls: _, kind, ...e } of all) {
    const at = kind + ":" + e.id, check = (cell, to, also) => { for (const id of split(e[cell])) if (!entry(to, id) && id !== also) bad.push(at + " " + cell + " " + id); }; if (seen.has(at)) bad.push("twice " + at); seen.add(at); for (const [c, v] of Object.entries(e)) if (!v) bad.push("empty " + at + " " + c); if ("levers" in e) try { pulls(e.levers); } catch (err) { bad.push(at + " " + err.message); } if ("sure" in e && !/^[TCO]$/.test(e.sure)) bad.push(at + " sure " + e.sure);
    if (kind === "goal") { check("how", "how"); if (entry("steer", e.id)) bad.push(at + " is also an occasion"); if (!entries("group").some(g => split(g.goals).includes(e.id))) bad.push(at + " is in no group"); } if (kind === "how") check("kinds", "piece", "any"); if (kind === "piece" && !known.includes(e.id)) bad.push(at + " is no kind"); if (kind === "conflict") { check("a", "goal"); check("b", "goal"); }
    if (kind === "problem" || kind === "group") check("goals", "goal"); if (kind === "style") check("fits goals", "goal"); if (kind === "part") { check("show", "goal"); check("soften", "goal"); check("body", "body"); } if (kind === "occasion" && !entry("steer", e.id)) bad.push(at + " does not steer"); if (kind === "steer" && !entry("occasion", e.id)) bad.push(at + " is no occasion");
  }
  for (const k of known) if (!entry("piece", k)) bad.push("nothing about " + k); for (const k of LEVERS) if (!entry("lever", k)) bad.push("no words for " + k); return bad;
}
