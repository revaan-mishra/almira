/* Lets Almira open without a connection. The network always comes first, so a new version shows up at once; the last copy of each file is only for when there is no network.
   Your clothes are not in here: they live in the browser's own database (see app.js). */
const KEPT = "almira-files", ROOT = new URL("./", location).href;
addEventListener("install", () => skipWaiting());
addEventListener("activate", e => e.waitUntil(clients.claim()));
addEventListener("fetch", e => {
  const q = e.request, u = new URL(q.url); if (q.method !== "GET" || !u.href.startsWith(ROOT)) return;
  e.respondWith(fetch(q).then(r => {
    if (r.status === 200) { const copy = r.clone(); e.waitUntil(caches.open(KEPT).then(async c => { if (u.search) await c.delete(q, { ignoreSearch: true }); await c.put(q, copy); }).catch(() => { })); }      // one copy of each file, whatever its number
    return r;
  }, async err => {
    const c = await caches.open(KEPT), page = q.mode === "navigate", r = await c.match(q, { ignoreSearch: page }) || page && await c.match(ROOT); if (r) return r; throw err;
  }));
});
