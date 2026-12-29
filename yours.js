/* What Rev has and wears, in pictures and plain words. Nothing here judges. No page or storage in here, so it can be tested on its own (see tests/). */
import { lab } from "./cut.js?v=33";

export const COLOURS = ["black", "white", "grey", "navy", "blue", "green", "brown", "beige", "red", "pink", "purple", "yellow", "orange"];
/* What people would call a colour. tone: "#rrggbb", the middle of a piece. */
export function colourName(tone) {
  const t = [0, 0, 0]; lab(...[1, 3, 5].map(i => parseInt(tone.slice(i, i + 2), 16)), t, 0); const [L, a, b] = t, C = Math.hypot(a, b), h = (Math.atan2(b, a) * 180 / Math.PI + 360) % 360, blue = h > 225 && h < 305, leaf = h > 112 && h < 180 && C >= 6;
  if (C < 5 || C < 9 && !blue && !leaf && L < 72) return L < 22 ? "black" : L < 79 ? "grey" : "white";      // in a photo indoors a white shirt is seldom lighter than this if (L > 93 && C < 9) return "white"; if (blue && C < 8 && L > 30) return L > 88 ? "white" : "grey";
  if (blue) return L < 33 && C < 42 ? L < 9 ? "black" : "navy" : "blue"; if (h >= 305 && h < 340) return L > 66 ? "pink" : "purple"; if (h >= 340 || h < 18) return L > 58 ? "pink" : L < 26 && C < 24 ? "purple" : "red";
  if (h < 42) return C > 42 ? L > 66 ? "orange" : "red" : L > 68 ? C < 16 ? "beige" : "pink" : L < 34 && C > 28 ? "red" : "brown"; if (h < 72) return L < 48 || L < 58 && C < 50 ? "brown" : C > 44 ? "orange" : "beige";
  if (h < 104) return L < 30 && h > 96 ? "green" : L < 50 ? "brown" : C > 42 ? "yellow" : "beige"; if (h < 118 && L > 82 && C < 22) return "beige"; if (h < 112 && L > 70 && C > 42) return "yellow"; return h < 205 ? "green" : "blue";
}
