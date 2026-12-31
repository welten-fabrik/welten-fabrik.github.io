// Spielt auch ohne Internet. Mit Internet kommt immer die neueste Fassung.
const LAGER = 'welten-fabrik', DATEIEN = ["./", "stil.css", "welten.js", "aussehen.js", "manager.js", "foto.js", "gestalten.js", "werbung.js", "regeln.js", "spiel.js", "installieren.js", "manifest.webmanifest", "logo-180.png", "logo-192.png", "logo-512.png", "schrift/baloo-2-latin-500-normal.woff2", "schrift/baloo-2-latin-700-normal.woff2", "schrift/baloo-2-latin-800-normal.woff2", "schrift/lilita-one-latin-400-normal.woff2"];
self.addEventListener('install', e => e.waitUntil(caches.open(LAGER).then(c => c.addAll(DATEIEN)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (new URL(e.request.url).pathname.includes('/gesicht/')) return e.respondWith((async () => {   // große, feste Dateien: einmal laden, dann behalten
    const c = await caches.open('welten-fabrik-gesicht-1'), da = await c.match(e.request.url); if (da) return da;
    const r = await fetch(e.request); if (r.ok) await c.put(e.request.url, r.clone()); return r; })());
  const seite = e.request.mode === 'navigate', key = seite ? './' : e.request;
  e.respondWith((async () => {
    const c = await caches.open(LAGER);
    try {
      const stopp = new AbortController(), t = setTimeout(() => stopp.abort(), 4000);
      const r = await fetch(seite ? './' : e.request, { signal: stopp.signal, cache: 'no-cache' }); clearTimeout(t);
      if (r.ok) await c.put(key, r.clone()); return r;
    } catch { return await c.match(key) || Response.error(); }
  })());
});
