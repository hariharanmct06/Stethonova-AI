// STETHONOVA AI Service Worker (PWA Offline Support)
// DEVELOPED BY HARI BOT & BUSINESS SOLUTIONS

const CACHE_NAME = 'stethonova-ai-v2';
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.ico?v=2',
  '/branding/stethonova-logo-full.png',
  '/branding/stethonova-symbol.png',
  '/branding/favicon-32x32.png?v=2',
  '/branding/favicon-16x16.png?v=2',
  '/branding/apple-touch-icon.png?v=2',
  '/branding/icon-192x192.png?v=2',
  '/branding/icon-512x512.png?v=2',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // Only cache GET requests
  if (event.request.method !== 'GET') return;

  // Stethonova clinical policy: Never cache dynamic API or WebSocket calls
  const url = new URL(event.request.url);
  if (url.protocol === 'ws:' || url.protocol === 'wss:' || url.pathname.startsWith('/api')) {
    return;
  }

  // Use network-first for navigation/HTML/manifest so branding updates take effect immediately
  const isShellMetadata =
    event.request.destination === 'document' ||
    url.pathname === '/' ||
    url.pathname === '/index.html' ||
    url.pathname === '/manifest.json';

  if (isShellMetadata) {
    event.respondWith(
      fetch(event.request)
        .then((networkResponse) => {
          if (
            networkResponse &&
            networkResponse.status === 200 &&
            (networkResponse.type === 'basic' || networkResponse.type === 'cors')
          ) {
            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseToCache);
            });
          }
          return networkResponse;
        })
        .catch(() => caches.match(event.request).then((res) => res || caches.match('/index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(event.request).then((networkResponse) => {
        // Cache successful shell assets
        if (
          networkResponse &&
          networkResponse.status === 200 &&
          (networkResponse.type === 'basic' || networkResponse.type === 'cors')
        ) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      });
    })
  );
});
