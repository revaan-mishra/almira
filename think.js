/* Before you buy: what a piece would do in Rev's closet. It says what there is and never whether to buy it. The outfits with it come from around() in pick.js.
   Every piece here is one from wear() in style.js, with its place as k. */
import { oddPair, railOf } from "./style.js?v=53";

const SPORTY = ["joggers", "leggings", "runners"], SMART = ["blazer", "formal", "loafers", "heels"], LOUD = 40, BOLD = 2;
/* Where two pieces can be worn in one outfit: [place, place], with l for the one on top, or null. A top that is worn over others can also be the layer. */
function meet(a, b) {
  const at = { top: "t", one: "t", bot: "b", lay: "l", sho: "s", ext: "e" }, x = at[a.k], y = at[b.k]; if (a.k === "one" && b.k === "bot" || a.k === "bot" && b.k === "one") return null; if (x !== y) return [x, y];
  if (x !== "t") return null; if (a.over && a.k === "top") return ["l", "t"]; return b.over && b.k === "top" ? ["t", "l"] : null;
}
const hue = x => Math.atan2(x.b, x.a) * 180 / Math.PI, between = (a, b) => { const d = Math.abs(hue(a) - hue(b)) % 360; return d > 180 ? 360 - d : d; }, earthy = x => hue(x) > 50 && hue(x) < 90 && x.C < 50, loud = x => x.C > LOUD && !earthy(x);
const smart = x => SMART.includes(x.kind) || x.kind === "trousers" && x.dress > 2, dressy = (a, b) => SPORTY.includes(a.kind) && smart(b) && (a.kind === "runners" || b.k !== "bot") || a.kind === "hoodie" && ["formal", "heels"].includes(b.kind);
/* What speaks against two pieces together: a word for it, or nothing. */
function against(a, b, [x, y]) {
  if (dressy(a, b) || dressy(b, a)) return "dressy"; if (oddPair(x, a, y, b) && !(a.over && b.over && !oddPair(y, a, x, b))) return "seldom"; if (a.pat >= BOLD && b.pat >= BOLD) return "pattern"; if (loud(a) && loud(b) && between(a, b) > 40) return "colour";
  const l = x === "l" ? a : y === "l" ? b : null, t = l === a ? b : a; return l && (x === "t" || y === "t") && t.fit - l.fit > 1 ? "bulky" : "";
}
/* Which of the clothes a piece goes with: { of, yes: [piece], no: [[piece, why]] }. of: how many it could be worn with at all.
   mine: two ids -> whether Rev wore or saved them together, which settles it. may: a rule of Rev's, see rulesOf in more.js. why: rule, dressy, seldom, pattern, colour or bulky. */
export function fits(it, closet, { mine = () => false, may = () => true } = {}) {
  const yes = [], no = []; for (const y of closet) { if (y.id === it.id) continue; const at = meet(it, y); if (!at) continue; const why = !may([it.id, y.id], true) ? "rule" : mine(it.id, y.id) ? "" : against(it, y, at); if (why) no.push([y, why]); else yes.push(y); }
  return { of: yes.length + no.length, yes, no };
}

/* Kinds that do the same job in a closet, though they are not the same. */
const LIKE = [["knit", "cardigan", "sweat", "hoodie"], ["shirt", "blouse", "polo"], ["tee", "polo", "tank"], ["trousers", "chinos", "easy"], ["trainers", "runners"], ["loafers", "formal", "flats"], ["jacket", "overshirt", "coat", "vest"], ["dress", "jumpsuit"]], NEAR = 11, FAR = 26;
/* The clothes that look like a piece, closest first: [{ x, far, near }]. near: nearly the same thing. */
export function closest(it, closet, most = 4) {
  const over = k => k === "lay" ? "top" : k, out = []; for (const x of closet) {
    if (x.id === it.id || over(x.k) !== over(it.k)) continue; const kind = x.kind === it.kind ? 0 : railOf(x.k, x.kind) === railOf(it.k, it.kind) ? 4 : LIKE.some(l => l.includes(x.kind) && l.includes(it.kind)) ? 10 : null; if (kind === null) continue;
    const far = kind + Math.hypot(.6 * (x.L - it.L), x.a - it.a, x.b - it.b) + 8 * Math.abs(x.pat - it.pat) + 3 * Math.abs(x.fit - it.fit) + 3 * Math.abs(x.weight - it.weight); if (far < FAR) out.push({ x, far, near: far < NEAR });
  } return out.sort((a, b) => a.far - b.far).slice(0, most);
}
