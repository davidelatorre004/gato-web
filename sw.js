// Permette di aprire Gato senza internet. Con la rete si usa sempre la
// versione più recente; la copia serve solo quando la rete manca.
const CACHE = 'gato';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

const ours = (url) => new URL(url).origin === self.location.origin;

async function load(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request.url, { cache: 'no-cache' });
    if (response.ok) await cache.put(request.url, response.clone());
    return response;
  } catch (error) {
    const copy = await cache.match(request.url, { ignoreSearch: true });
    if (copy) return copy;
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  if (event.request.method === 'GET' && ours(event.request.url)) {
    event.respondWith(load(event.request));
  }
});

// Al primo avvio i file sono già stati scaricati senza passare da qui.
self.addEventListener('message', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.allSettled(event.data.filter(ours).map((url) => cache.add(url)))),
  );
});
