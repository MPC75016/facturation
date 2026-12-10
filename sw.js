// Mode hors ligne de l'appli Facturation MADY PROCLEAN
// La page est toujours prise sur internet si possible (mises à jour immédiates),
// sinon la dernière version enregistrée est utilisée. Les données (Supabase) ne sont jamais mises en cache ici.
const CACHE = 'facturation-v1-p15';
const LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    for (const u of ['./', './index.html', LIB]) { try { await c.add(u); } catch (_) {} }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.hostname.endsWith('supabase.co')) return; // données : jamais en cache

  if (r.mode === 'navigate' || (u.origin === self.location.origin && /\/(index\.html)?$/.test(u.pathname))) {
    e.respondWith((async () => {
      try {
        const res = await fetch(r);
        if (res.ok) { const c = await caches.open(CACHE); c.put('./index.html', res.clone()); }
        return res;
      } catch (_) {
        return (await caches.match('./index.html')) || (await caches.match('./')) || Response.error();
      }
    })());
    return;
  }

  if (u.hostname === 'cdn.jsdelivr.net' || u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith((async () => {
      const hit = await caches.match(r);
      if (hit) return hit;
      try {
        const res = await fetch(r);
        if (res.ok || res.type === 'opaque') { const c = await caches.open(CACHE); c.put(r, res.clone()); }
        return res;
      } catch (_) { return Response.error(); }
    })());
  }
});
