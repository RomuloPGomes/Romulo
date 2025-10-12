const CACHE_NAME = 'romulo-cache-v2';
const STATIC_CACHE = [
  '/Romulo/',
  '/Romulo/index.html',
  '/Romulo/manifest.json',
  '/Romulo/icons/icon-192.png',
  '/Romulo/icons/icon-512.png',
  '/Romulo/lib/xlsx.full.min.js',
  '/Romulo/lib/dexie.js',
  // Select2/jQuery locais para funcionamento offline
  '/Romulo/lib/jquery-3.6.0.min.js',
  '/Romulo/lib/select2/select2.min.js',
  '/Romulo/lib/select2/pt-BR.js',
  '/Romulo/lib/select2/select2.min.css',
  '/Romulo/lib/select2/select2-bootstrap4.min.css',
  '/Romulo/service-worker.js',
  '/Romulo/sw.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(STATIC_CACHE))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    Promise.all([
      // Limpar caches antigos
      caches.keys().then(cacheNames => {
        return Promise.all(
          cacheNames.filter(name => name !== CACHE_NAME)
            .map(name => caches.delete(name))
        );
      }),
      // Tomar controle imediatamente
      clients.claim()
    ])
  );
});

self.addEventListener('fetch', event => {
  // Estratégia Cache First com Network Fallback
  event.respondWith(
    (async () => {
      try {
        // Primeiro tenta o cache
        const cachedResponse = await caches.match(event.request);
        if (cachedResponse) {
          return cachedResponse;
        }

        // Se não estiver no cache, tenta a rede
        const networkResponse = await fetch(event.request);
        
        // Salva no cache se for uma resposta válida
        if (networkResponse && networkResponse.status === 200) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(event.request, networkResponse.clone());
        }
        
        return networkResponse;
      } catch (error) {
        // Se não conseguir acessar a rede
        console.error('Fetch falhou:', error);
        
        // Para navegações, retorna a página inicial do cache
        if (event.request.mode === 'navigate') {
          const cache = await caches.open(CACHE_NAME);
          return cache.match('/Romulo/index.html');
        }

        // Para outros recursos, retorna erro
        return new Response('Offline: Recurso não disponível', {
          status: 503,
          statusText: 'Serviço Indisponível'
        });
      }
    })()
  );
});