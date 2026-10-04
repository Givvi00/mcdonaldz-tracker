// Offline support for the installed web app.
// - Pages: network first, fall back to the cached copy when offline.
// - Same-origin files (hashed JS/CSS, icons): serve from cache and refresh in the background.
// - version.json and data/ are never cached here: the app uses them to detect newer builds and newer restaurant lists.
// Map tiles and Google Fonts are cross-origin and are left to the browser.
//
// The build id arrives as ?v=<id> on the script URL (see main.tsx). A new build therefore installs a new worker,
// which uses a new cache name and deletes the caches of older builds on activation.
const BUILD = new URL(self.location.href).searchParams.get('v') || 'dev';
const PREFIX = 'mcdz-';
const CACHE = PREFIX + BUILD;

// Kept from the start, not only once shown: the sign-in screen can appear offline (e.g. after Esci) and its logo
// would otherwise be missing
const ESSENTIALS = [
  './',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
  'icons/icon.svg',
  // Inter and Fredoka (src/fonts.css): precached so the text looks right offline from the very first launch
  'fonts/inter-latin-400-normal.woff2',
  'fonts/inter-latin-500-normal.woff2',
  'fonts/inter-latin-600-normal.woff2',
  'fonts/inter-latin-700-normal.woff2',
  'fonts/fredoka-latin-500-normal.woff2',
  'fonts/fredoka-latin-600-normal.woff2',
  'fonts/fredoka-latin-700-normal.woff2',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(ESSENTIALS))
      .catch(() => {}) // offline while installing: they are cached as they are used, as before
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/version.json')) return;
  // The restaurant list is refreshed and cached by the app itself; the worker must never serve a stale copy
  if (url.pathname.includes('/data/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request).then((hit) => hit || caches.match(self.registration.scope)))
    );
    return;
  }

  event.respondWith(
    caches.open(CACHE).then((cache) =>
      cache.match(request).then((hit) => {
        const refresh = fetch(request)
          .then((response) => {
            if (response.ok) cache.put(request, response.clone());
            return response;
          })
          .catch(() => hit);
        return hit || refresh;
      })
    )
  );
});
