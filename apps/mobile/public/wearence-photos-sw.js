// Only URLs issued by the local photo store are served by this worker.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith('/_wearence/photos/')) return;
  event.respondWith((async () => {
    const photo = await caches.match(event.request, { cacheName: 'wearence-photos-v1' });
    return photo || new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  })());
});
