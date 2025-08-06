const CACHE_NAME = "version-3";
const urlsToCache = [ 'index.html' ];
const self = this;

// Debug logging for service worker
function swLog(message, data = null) {
    console.log(`[SW DEBUG] ${message}`, data || '');
}

swLog('Service Worker script loaded');

// Install SW
self.addEventListener('install', (event) => {
    swLog('Install event fired');
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                swLog('Cache opened successfully', CACHE_NAME);
                return cache.addAll(urlsToCache);
            })
            .then(() => {
                swLog('URLs cached successfully', urlsToCache);
            })
            .catch((error) => {
                swLog('Install error', error.message);
            })
    );
    swLog('Install event processed');
});

// Listen for requests
self.addEventListener('fetch', (event) => {
    const url = event.request.url;
    swLog('Fetch request', { url, method: event.request.method });
    
    event.respondWith(
        caches.match(event.request)
            .then((cachedResponse) => {
                if (cachedResponse) {
                    swLog('Cache HIT', url);
                    return cachedResponse;
                } else {
                    swLog('Cache MISS, trying network', url);
                    return fetch(event.request)
                        .then((networkResponse) => {
                            swLog('Network SUCCESS', url);
                            return networkResponse;
                        })
                        .catch((error) => {
                            swLog('Network FAILED, falling back to index.html', { url, error: error.message });
                            return caches.match('index.html')
                                .then((fallback) => {
                                    if (fallback) {
                                        swLog('Fallback SUCCESS - serving index.html');
                                        return fallback;
                                    } else {
                                        swLog('Fallback FAILED - index.html not in cache');
                                        throw error;
                                    }
                                });
                        });
                }
            })
            .catch((error) => {
                swLog('Fetch handler error', { url, error: error.message });
                throw error;
            })
    );
});

// Activate the SW
self.addEventListener('activate', (event) => {
    swLog('Activate event fired');
    const cacheWhitelist = [];
    cacheWhitelist.push(CACHE_NAME);
    
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            swLog('Found caches', cacheNames);
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if(!cacheWhitelist.includes(cacheName)) {
                        swLog('Deleting old cache', cacheName);
                        return caches.delete(cacheName);
                    } else {
                        swLog('Keeping cache', cacheName);
                    }
                })
            );
        })
        .then(() => {
            swLog('Activate completed successfully');
            return self.clients.claim();
        })
        .catch((error) => {
            swLog('Activate error', error.message);
        })
    );
});

swLog('Service Worker setup complete');