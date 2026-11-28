/**
 * Gawah Offline Service Worker (Cache API, zero dependencies).
 * Precaches static app shell, ES modules, vendored jsPDF, and bundled Devanagari fonts
 * so attendance records and Case File remain viewable even when offline.
 */

const CACHE_NAME = 'gawah-offline-v2';

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './src/styles.css',
  './src/app.js',
  './src/dialogue.js',
  './src/i18n.js',
  './src/chain/hash.js',
  './src/db/store.js',
  './src/db/offlineCache.js',
  './src/parse/index.js',
  './src/parse/number.js',
  './src/parse/phone.js',
  './src/parse/date.js',
  './src/parse/text.js',
  './src/parse/yesno.js',
  './src/pdf/caseFile.js',
  './src/ui/calendar.js',
  './src/ui/checkInView.js',
  './src/ui/feedbackTimer.js',
  './src/voice/speech.js',
  './vendor/jspdf.umd.min.js',
  './vendor/fonts/noto-sans-devanagari-devanagari-400-normal.woff2',
  './vendor/fonts/noto-sans-devanagari-devanagari-500-normal.woff2',
  './vendor/fonts/noto-sans-devanagari-devanagari-600-normal.woff2',
  './vendor/fonts/noto-sans-devanagari-devanagari-700-normal.woff2',
  './vendor/fonts/noto-sans-devanagari-latin-400-normal.woff2',
  './vendor/fonts/noto-sans-devanagari-latin-500-normal.woff2',
  './vendor/fonts/noto-sans-devanagari-latin-600-normal.woff2',
  './vendor/fonts/noto-sans-devanagari-latin-700-normal.woff2',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok) {
          const clone = response.clone();
          caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(request, clone))
            .catch(() => {});
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request, { ignoreSearch: true });
        if (cached) return cached;
        if (request.mode === 'navigate') {
          return caches.match('./index.html');
        }
        return new Response('Offline', { status: 503, statusText: 'Offline' });
      })
  );
});
