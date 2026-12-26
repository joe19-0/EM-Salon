const CACHE_NAME = 'em-salon-v1';
const CORE_ASSETS = [
    './',
    './index.html',
    './manifest.json',
    './CSS/style.css',
    './JS/main.js',
    './JS/pwa.js',
    './assets/icon-192.png',
    './assets/icon-512.png'
];

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache =>
            Promise.allSettled(
                CORE_ASSETS.map(url => cache.add(url))
            )
        ).then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(
                keys
                    .filter(key => key !== CACHE_NAME)
                    .map(key => caches.delete(key))
            )
        ).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', event => {
    const { request } = event;

    // Leave non-GET and cross-origin requests (APIs, Maps, Fonts, WhatsApp) untouched
    if (request.method !== 'GET') return;
    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;

    // Skip range requests (audio/video streaming)
    if (request.headers.has('range')) return;

    // Network-first so dynamic updates are always fresh, with cache fallback offline
    event.respondWith(
        fetch(request)
            .then(response => {
                if (response && response.ok && response.type === 'basic') {
                    const copy = response.clone();
                    caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
                }
                return response;
            })
            .catch(() => caches.match(request).then(cached => {
                if (cached) return cached;
                if (request.mode === 'navigate') return caches.match('./index.html');
            }))
    );
});
