const CACHE_NAME = "version-4";
const urlsToCache = [ './', './index.html', '/index.html', 'index.html' ];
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
                    swLog('Cache HIT - serving from cache', url);
                    return cachedResponse;
                }
                
                swLog('Cache MISS - trying network', url);
                return fetch(event.request)
                    .then((networkResponse) => {
                        swLog('Network SUCCESS', url);
                        // Cache the response for next time
                        if (networkResponse.ok) {
                            const responseClone = networkResponse.clone();
                            caches.open(CACHE_NAME).then(cache => {
                                cache.put(event.request, responseClone);
                                swLog('Cached new response', url);
                            });
                        }
                        return networkResponse;
                    })
                    .catch((error) => {
                        swLog('Network FAILED - offline detected', { url, error: error.message });
                        
                        // For navigation requests (HTML pages), always serve index.html
                        if (event.request.mode === 'navigate' || event.request.headers.get('accept').includes('text/html')) {
                            swLog('Navigation request - serving index.html');
                            return caches.match('/index.html').then(fallback => {
                                if (fallback) {
                                    swLog('Fallback SUCCESS - served index.html');
                                    return fallback;
                                }
                                return caches.match('./index.html').then(fallback2 => {
                                    if (fallback2) {
                                        swLog('Fallback SUCCESS - served ./index.html');
                                        return fallback2;
                                    }
                                    swLog('Fallback FAILED - index.html not found in cache');
                                    throw error;
                                });
                            });
                        }
                        
                        // For other requests, try to serve index.html as well
                        swLog('Non-navigation request failed - serving index.html as fallback');
                        return caches.match('./index.html').then(fallback => {
                            if (fallback) {
                                swLog('Fallback SUCCESS - served index.html for asset request');
                                return fallback;
                            }
                            swLog('Fallback FAILED - no cached content available');
                            throw error;
                        });
                    });
            })
            .catch((error) => {
                swLog('Fetch handler error', { url, error: error.message });
                // Last resort - try to serve index.html
                return caches.match('./index.html').then(fallback => {
                    if (fallback) {
                        swLog('Last resort SUCCESS - served index.html');
                        return fallback;
                    }
                    throw error;
                });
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