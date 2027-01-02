// Aplikace „Soustava živě“: stránka se bere vždy ze sítě (nejnovější verze), z úložiště jen bez internetu. Data si řídí stránka sama.
const C = 'soustava-1', PAGE = 'energie-zive.html';
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll([PAGE, 'app/icon-192.png'])).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('soustava-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith((async () => {
    const c = await caches.open(C);
    try { const r = await fetch(e.request, { signal: AbortSignal.timeout(8000) }); if (r.ok) e.waitUntil(c.put(PAGE, r.clone())); return r; }
    catch (x) { return (await c.match(PAGE)) || Promise.reject(x); }
  })());
});
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(w => w[0] ? w[0].focus() : self.clients.openWindow(PAGE))); });
