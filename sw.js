// Always tries the network first, so new questions show up as soon as they are pushed.
// Falls back to the saved copy when there is no internet.
const CACHE = "dailyprof-1";
const CORE = ["./", "index.html", "style.css", "app.js", "manifest.webmanifest", "icon.svg", "data/index.json",
  "fonts/archivo.woff2", "fonts/stix-400.woff2", "fonts/stix-600.woff2", "fonts/stix-greek-400.woff2", "fonts/stix-greek-600.woff2", "fonts/plex-mono.woff2"];
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(async (c) => { await c.addAll(CORE); const i = await (await c.match("data/index.json")).json(); await c.addAll(i.subjects.map((x) => `data/${x}.json`)); })); });
self.addEventListener("activate", (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (/^(pasco|dailyprof)/.test(k) && k !== CACHE) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    if (/\.woff2$/.test(u.pathname)) { const hit = await c.match(e.request); if (hit) return hit; }
    try { const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }
    catch (err) { const hit = await c.match(e.request, { ignoreSearch: true }); if (hit) return hit; throw err; }
  })());
});
