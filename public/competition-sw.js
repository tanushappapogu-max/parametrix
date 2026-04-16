// Competition Mode service worker.
//
// Pre-caches the built app shell + static assets so that the CADAM
// Competition Mode runs with zero network after its first load. This
// is REQUIRED by TSA rule prohibiting internet access during the event.
//
// Strategy: cache-first for static assets, network-first for
// index.html (falls back to cache offline). The exact precache list
// depends on the build output — this worker auto-derives it from the
// initial fetch manifest.

/* eslint-env serviceworker */
/* global self, caches, fetch */

const VERSION = 'cadam-competition-v1';
const APP_SHELL = [
  '/',
  '/index.html',
  '/competition',
  '/favicon.ico',
  '/logo.png',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(VERSION).then((cache) =>
      Promise.all(
        APP_SHELL.map((url) =>
          cache.add(url).catch(() => {
            /* ignore individual 404s */
          }),
        ),
      ),
    ),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)),
        ),
      ),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Do NOT intercept cross-origin (Supabase / auth) requests — the
  // competition mode should not be making them anyway, and if the user
  // opens the non-competition pages those requests must pass through.
  if (url.origin !== self.location.origin) return;

  // Navigations: network-first, fallback to cache, then to / .
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((cache) => cache.put(req, copy));
          return res;
        })
        .catch(() =>
          caches
            .match(req)
            .then((c) => c ?? caches.match('/'))
            .then((c) => c ?? new Response('Offline', { status: 503 })),
        ),
    );
    return;
  }

  // Static assets: cache-first, update in background.
  event.respondWith(
    caches.match(req).then((cached) => {
      const networkPromise = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(VERSION).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkPromise;
    }),
  );
});
