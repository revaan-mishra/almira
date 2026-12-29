/* ───────────── the pieces this closet came with ─────────────
   w/h are the cut-out's pixels, bw/ww the share of that width taken by the body (tops) or waistband (bottoms),
   ax where its centre line sits, dy how far the hem sits above the image's lower edge. Added pieces carry the same fields, measured on upload.
   f is what a photo cannot tell; style.js says what each part means. neck and seam say where a piece opens, read off the photo; see layer.js. */
export const T0 = [
  { c: "KN-01", n: "Zip cardigan, charcoal rib", m: "JW Anderson × Uniqlo", w: 960, h: 922, bw: .62, ax: .527, tone: "#4a4a50", L: 24, C: 1, f: { kind: "cardigan", over: true, open: true },
    neck: { l: [[48, .5], [48, 6], [49, 12], [50.6, 17], [52.2, 20.5], [53.4, 24]], r: [[63, 2.4], [62.2, 6], [60, 12], [57.4, 17], [55, 20.7], [53.6, 24]], back: 2.5 }, seam: [[53.4, 27], [53.1, 36], [52.8, 50], [51.6, 70], [51.1, 83], [50.9, 97]] },
  { c: "SH-02", retired: true, n: "Dress shirt, pale blue", m: "Uniqlo", w: 890, h: 960, bw: .58, ax: .507, tone: "#abb0cc", L: 71, C: 13, f: { kind: "shirt", dress: 3 },
    neck: { l: [[50.3, 6]], r: [[64.6, 12]], back: 8.5, mid: 56.8 } },
  { c: "TS-02", dy: .05, n: "Half-zip, black rib", m: "", w: 918, h: 960, bw: .60, ax: .5, tone: "#151515", L: 4, C: 0, f: { kind: "knit", fit: 1, over: true },
    neck: { l: [[47, .6], [50.4, 2.7], [53.6, 3.8], [55.6, 5], [57.4, 5.9]], r: [[65.4, .8], [61.4, 3.2], [59.6, 4.4], [58.4, 5.3], [57.6, 5.9]], back: 3 } },
  { c: "TS-01", dy: .06, n: "Half-zip, olive rib", m: "", w: 960, h: 850, bw: .56, ax: .505, tone: "#5e4b2d", L: 29, C: 17, earth: 1, f: { kind: "knit", over: true },
    neck: { l: [[48.4, 5.4], [49, 7.4], [49.8, 9.2], [51.4, 10.7], [53, 11.1]], r: [[58.2, 5.8], [57, 7.8], [55.8, 9.8], [54.4, 10.8], [53.2, 11.1]], back: 6.4 } },
  { c: "PO-02", n: "Tipped polo, black", m: "Original Penguin", w: 806, h: 960, bw: .68, ax: .525, tone: "#1b1a18", L: 7, C: 1, f: { kind: "polo", dress: 3 },
    neck: { l: [[45, 15]], r: [[59.5, 14]], back: 16, mid: 52.4 } },
  { c: "HD-01", n: "Zip hoodie, navy", m: "Tommy Hilfiger", w: 823, h: 960, bw: .62, ax: .5, tone: "#2c3047", L: 21, C: 6, f: { kind: "hoodie", over: true, open: true },
    neck: { l: [[43, 20], [46.4, 23.4], [48.8, 26.5], [49.2, 31], [49.7, 35.5]], r: [[62, 20], [58, 24], [55, 27.6], [53.2, 31.5], [51, 35.5]], back: 25.5 }, seam: [[50.4, 38], [50.1, 42], [49.1, 50], [48.1, 66], [46.4, 79], [45.7, 90], [46, 98]] },
  { c: "OS-01", n: "Crewneck knit, black", m: "", w: 960, h: 877, bw: .62, ax: .52, tone: "#242328", L: 13, C: 2, f: { kind: "knit", over: true },
    neck: { l: [[43, 1.2], [45, 5], [47.4, 7.6], [50.4, 9.2], [54, 9.7]], r: [[63.7, 5], [62.4, 7], [60.4, 8.7], [58, 9.5], [54.4, 9.7]], back: 5.5 } },
  { c: "SH-01", n: "Oxford shirt, short sleeve", m: "Supreme", w: 960, h: 940, bw: .66, ax: .527, tone: "#a8b4d6", L: 73, C: 16, f: { kind: "shirt", dress: 2 },
    neck: { l: [[47, 6]], r: [[52, 6]], back: 6.6, mid: 49.6 } },
  { c: "KN-02", dy: .05, n: "Half-zip, brown", m: "Le 31", w: 826, h: 960, bw: .64, ax: .5, tone: "#5b3b2d", L: 26, C: 13, earth: 1, f: { kind: "knit", over: true },
    neck: { l: [[42.6, 1], [42, 6], [42.3, 11], [44.4, 15.4], [48, 18.2], [50.8, 20.6], [52.6, 24.5], [53.4, 25.6]], r: [[65, 1], [65.4, 6], [64.8, 11.5], [62, 16], [57.6, 19.4], [55, 22.4], [54.2, 24.8], [53.6, 25.6]], back: 8 } },
  { c: "PO-01", n: "Striped polo, red", m: "", w: 896, h: 960, bw: .66, ax: .46, tone: "#a81d1e", L: 34, C: 63, f: { kind: "polo", dress: 1, pat: 2 },
    neck: { l: [[43.7, 13]], r: [[59.5, 13]], back: 15.6, mid: 51.4 } },
  { c: "LS-01", dy: .02, n: "Merino crew, forest", m: "Uniqlo", w: 960, h: 878, bw: .66, ax: .51, tone: "#2f3a2f", L: 23, C: 5, f: { kind: "knit", fit: 1, weight: 1, over: true },
    neck: { l: [[42.9, 1.5], [44, 4], [46.2, 6.8], [48.8, 8.2], [51.5, 8.6]], r: [[58.6, 2], [58, 4.5], [56.4, 7], [54.4, 8.2], [51.7, 8.6]], back: 2.4 } },
  { c: "KN-03", retired: true, dy: .03, n: "Knit polo, grey", m: "H&M", w: 895, h: 960, bw: .58, ax: .44, tone: "#6a6660", L: 35, C: 4, f: { kind: "polo" },
    neck: { l: [[36.8, 4.4]], r: [[54.6, 6]], back: 4, mid: 45.8 } }
];
export const B0 = [
  { c: "TR-01", n: "Pleated wide trouser, black", m: "", w: 659, h: 960, ww: .55, ax: .47, tone: "#27272b", L: 18, C: 2, f: { kind: "trousers", fit: 3 } },
  { c: "TR-02", n: "Pinstripe wide trouser, navy", m: "Howell", w: 712, h: 960, ww: .53, ax: .468, tone: "#2d3041", L: 20, C: 2, f: { kind: "trousers", fit: 3, pat: 1 } },
  { c: "EZ-02", n: "Drawstring trouser, black", m: "", w: 589, h: 960, ww: .63, ax: .477, tone: "#2b2827", L: 16, C: 1, f: { kind: "easy", dress: 2, fit: 2 } },
  { c: "CG-01", n: "Cargo pant, brown", m: "", w: 601, h: 960, ww: .62, ax: .5, tone: "#5d4638", L: 31, C: 13, earth: 1, f: { kind: "cargos" } },
  { c: "DN-01", n: "Wide jean, indigo", m: "", w: 756, h: 960, ww: .50, ax: .45, tone: "#2a3a68", L: 22, C: 21, f: { kind: "jeans", fit: 3 } },
  { c: "EZ-01", retired: true, n: "Easy pant, washed navy", m: "", w: 888, h: 960, ww: .47, ax: .508, tone: "#3c3d4a", L: 23, C: 2, f: { kind: "easy" } }
];
/* Free-to-use photos, cut out for Almira; the README says who took them. */
export const L0 = [
  { c: "JK-01", n: "Zip jacket, navy", m: "", w: 724, h: 960, bw: .582, ax: .486, dy: .058, tone: "#2d3a56", L: 24, C: 19, f: { kind: "jacket", dress: 1, open: true },
    neck: { l: [[37.5, 3], [38, 5.4], [39.5, 7.6], [42, 9.8], [44.6, 11.8], [47, 13.6], [48.4, 14.4]], r: [[61.8, 3.2], [62.8, 5.4], [61.6, 7.6], [58.5, 10], [55.4, 11.7], [51, 13.7], [48.6, 14.4]], back: 8, mid: 49.6 }, seam: [[48.5, 16], [48.4, 50], [48.8, 94.5]] }
];
/* front: the same pair seen from the front, in a second picture. */
export const S0 = [
  { c: "TN-01", n: "Canvas trainers, white", m: "", w: 720, h: 387, front: { w: 520, h: 560 }, tone: "#c3c8c6", L: 80, C: 2, f: { kind: "trainers" } },
  { c: "BT-01", n: "Lace-up boots, black", m: "", w: 720, h: 621, front: { w: 398, h: 560 }, tone: "#2e2f2a", L: 19, C: 3, f: { kind: "boots" } },
  { c: "DS-01", n: "Penny loafers, black", m: "", w: 720, h: 380, front: { w: 518, h: 560 }, tone: "#2d3133", L: 20, C: 2, f: { kind: "loafers" } },
  { c: "BR-01", n: "Derby shoes, tan leather", m: "", w: 720, h: 367, front: { w: 532, h: 560 }, tone: "#7a5032", L: 38, C: 29, earth: 1, f: { kind: "formal", dress: 2 } },
  { c: "RD-01", n: "Slip-ons, red", m: "", w: 720, h: 358, front: { w: 560, h: 537 }, tone: "#95402d", L: 38, C: 48, f: { kind: "trainers" } }
];
/* The first eighteen: whoever cleared all of these does not want the later samples either. */
export const FIRST18 = [...T0, ...B0].map(x => x.c);
/* retired: parts of these three were cut off in the photo, so they no longer hang in the closet. A day or an outfit saved with one still shows it. */
export const DEMO = [["top", T0], ["bot", B0], ["lay", L0], ["sho", S0]].flatMap(([k, set]) => set.map(x => ({ bw: .7, ww: .7, ax: .5, ...x, k }))).map(x => ({ ...x, id: x.c, src: "img/" + x.c + ".webp", small: "img/small/" + x.c + ".webp", demo: true })).map(x => x.front ? { ...x, front: { ...x.front, src: "img/" + x.c + "-front.webp" } } : x);
