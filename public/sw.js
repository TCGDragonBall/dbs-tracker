// Persistent Cache-First Service Worker ONLY for external card images.
// Never intercepts HTML, JS, CSS, Firebase Auth, or Firestore API requests.

const CACHE_NAME = 'dbs-card-images-v1';
const MAX_CACHE_ENTRIES = 2500;

const IMAGE_HOSTS = new Set([
  'wsrv.nl',
  'www.dbs-cardgame.com',
  'dbs-cardgame.com',
  'dragonball.center',
  'www.dragonball.center',
  'static.fw.dbscards.fr',
  'static.dbscards.fr',
  'tier1games.com',
]);

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith('dbs-card-images-') && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

async function pruneCache(cache) {
  try {
    const keys = await cache.keys();
    if (keys.length > MAX_CACHE_ENTRIES) {
      const removeCount = keys.length - MAX_CACHE_ENTRIES + 200;
      await Promise.all(keys.slice(0, removeCount).map((req) => cache.delete(req)));
    }
  } catch {
    // Ignore pruning errors
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }

  if (!IMAGE_HOSTS.has(url.hostname)) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(req);
      if (cached) return cached;

      const response = await fetch(req);
      if (response && (response.ok || response.type === 'opaque')) {
        cache.put(req, response.clone()).then(() => {
          if (Math.random() < 0.02) pruneCache(cache);
        }).catch(() => {});
      }
      return response;
    })
  );
});
