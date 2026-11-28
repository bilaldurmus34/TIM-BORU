const CACHE_NAME = 'tim-boru-v1';
const ASSETS = ['/TIM-BORU/', '/TIM-BORU/index.html', '/TIM-BORU/manifest.json'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
});

self.addEventListener('fetch', (e) => {
  e.respondWith(
    fetch(e.request).catch(() => caches.match(e.request))
  );
});
