/// <reference types="vite-plugin-pwa/client" />
/// <reference lib="webworker" />

interface PushEvent extends ExtendableEvent {
  data: PushMessageData | null;
}

interface NotificationEvent extends ExtendableEvent {
  notification: Notification;
  action: string;
}

interface SyncEvent extends ExtendableEvent {
  tag: string;
  lastChance: boolean;
}

interface ExtendableEvent extends Event {
  waitUntil(promise: Promise<unknown>): void;
}

interface PushMessageData {
  json(): unknown;
  text(): string;
  blob(): Blob;
  arrayBuffer(): ArrayBuffer;
}

interface WindowClient extends Client {
  focus(): Promise<WindowClient>;
  navigate(url: string): Promise<WindowClient>;
  url: string;
}

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: { url: string; revision: string }[];
};

// Reference self.__WB_MANIFEST so workbox can inject the manifest
// This is required for injectManifest strategy
const WB_MANIFEST = self.__WB_MANIFEST;

const CACHE_NAME = 'cumpleanito-v2';
const STATIC_CACHE = 'cumpleanito-static-v2';
const DYNAMIC_CACHE = 'cumpleanito-dynamic-v2';
const API_CACHE = 'cumpleanito-api-v2';
const IMAGE_CACHE = 'cumpleanito-images-v2';

const CACHE_STRATEGIES = {
  // Cache first - for static assets
  static: [/\.(js|css|woff2?|png|svg|jpg|jpeg|webp|ico|avif)$/],
  // Network first - for API calls
  api: [/\/api\//, /\.json$/],
  // Stale while revalidate - for HTML pages
  pages: [/^\/$/],
  // Cache first with long TTL - for images
  images: [/\.(png|jpg|jpeg|webp|avif|svg)$/],
};

const MAX_DYNAMIC_ENTRIES = 100;
const MAX_API_ENTRIES = 50;
const CACHE_TTL = 7 * 24 * 60 * 60 * 1000; // 7 days

// Install - precache static assets
self.addEventListener('install', (event: ExtendableEvent) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => {
      const staticAssets = [
        '/',
        '/index.html',
        '/manifest.webmanifest',
        '/icons/icon-72x72.png',
        '/icons/icon-96x96.png',
        '/icons/icon-128x128.png',
        '/icons/icon-144x144.png',
        '/icons/icon-152x152.png',
        '/icons/icon-192x192.png',
        '/icons/icon-384x384.png',
        '/icons/icon-512x512.png',
        '/favicon.svg',
      ];
      return cache.addAll(staticAssets).catch((err) => {
        console.warn('[SW] Some static assets failed to cache:', err);
      });
    })
  );
  self.skipWaiting();
});

// Activate - clean old caches
self.addEventListener('activate', (event: ExtendableEvent) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      const validCaches = [STATIC_CACHE, DYNAMIC_CACHE, API_CACHE, IMAGE_CACHE];
      return Promise.all(
        cacheNames.filter((name) => !validCaches.includes(name)).map((name) => caches.delete(name))
      );
    })
  );
  self.clients.claim();
});

// Helper: get cache strategy for request
function getCacheStrategy(request: Request): string {
  const url = new URL(request.url);
  const pathname = url.pathname;

  if (CACHE_STRATEGIES.static.some((regex) => regex.test(pathname))) {
    return 'static';
  }
  if (CACHE_STRATEGIES.api.some((regex) => regex.test(pathname))) {
    return 'api';
  }
  if (CACHE_STRATEGIES.images.some((regex) => regex.test(pathname))) {
    return 'images';
  }
  if (CACHE_STRATEGIES.pages.some((regex) => regex.test(pathname))) {
    return 'pages';
  }
  return 'dynamic';
}

// Helper: limit cache size
async function limitCacheSize(cacheName: string, maxEntries: number) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length > maxEntries) {
    await cache.delete(keys[0]);
    return limitCacheSize(cacheName, maxEntries);
  }
}

// Helper: is response cacheable
function isCacheableResponse(response: Response): boolean {
  return response.status === 200 && response.type === 'basic';
}

// Fetch handler with multiple strategies
self.addEventListener('fetch', (event: FetchEvent) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }

  // Skip chrome-extension and other non-http(s) schemes
  if (!url.protocol.startsWith('http')) {
    return;
  }

  // Skip cross-origin requests (except for fonts/images from CDN)
  if (url.origin !== location.origin) {
    // Allow caching fonts and images from common CDNs
    const isFont = request.destination === 'font';
    const isImage = request.destination === 'image';
    const allowedOrigins = ['https://fonts.gstatic.com', 'https://fonts.googleapis.com'];
    if (!(isFont || isImage) || !allowedOrigins.some((o) => url.origin.includes(o))) {
      return;
    }
  }

  const strategy = getCacheStrategy(request);

  event.respondWith(
    (async () => {
      const cache = await caches.open(
        strategy === 'api' ? API_CACHE : strategy === 'images' ? IMAGE_CACHE : DYNAMIC_CACHE
      );

      switch (strategy) {
        case 'static':
          // Cache first - serve from cache, fallback to network
          const cachedStatic = await cache.match(request);
          if (cachedStatic) return cachedStatic;
          const staticResponse = await fetch(request);
          if (isCacheableResponse(staticResponse)) {
            cache.put(request, staticResponse.clone());
          }
          return staticResponse;

        case 'images':
          // Cache first with long TTL - serve from cache, fallback to network
          const cachedImage = await cache.match(request);
          if (cachedImage) return cachedImage;
          const imageResponse = await fetch(request);
          if (isCacheableResponse(imageResponse)) {
            const headers = new Headers(imageResponse.headers);
            headers.set('sw-cached-at', Date.now().toString());
            const newResponse = new Response(imageResponse.body, {
              status: imageResponse.status,
              statusText: imageResponse.statusText,
              headers,
            });
            cache.put(request, newResponse);
          }
          return imageResponse;

        case 'api':
          // Network first with short timeout, fallback to cache
          try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 5000);
            const apiResponse = await fetch(request, {
              signal: controller.signal,
              headers: { 'Cache-Control': 'no-cache' },
            });
            clearTimeout(timeoutId);

            if (isCacheableResponse(apiResponse)) {
              const headers = new Headers(apiResponse.headers);
              headers.set('sw-cached-at', Date.now().toString());
              const newResponse = new Response(apiResponse.body, {
                status: apiResponse.status,
                statusText: apiResponse.statusText,
                headers,
              });
              await cache.put(request, newResponse);
              await limitCacheSize(API_CACHE, MAX_API_ENTRIES);
            }
            return apiResponse;
          } catch (err) {
            // Network failed, try cache
            const cachedApi = await cache.match(request);
            if (cachedApi) {
              // Add stale header to indicate cached response
              const headers = new Headers(cachedApi.headers);
              headers.set('x-sw-stale', 'true');
              return new Response(cachedApi.body, {
                status: cachedApi.status,
                statusText: cachedApi.statusText,
                headers,
              });
            }
            // Return offline response for API
            return new Response(JSON.stringify({ error: 'Offline', cached: false }), {
              status: 503,
              headers: { 'Content-Type': 'application/json' },
            });
          }

        case 'pages':
          // Stale while revalidate - serve cache immediately, update in background
          const cachedPage = await cache.match(request);
          const fetchPromise = fetch(request).then(async (networkResponse) => {
            if (isCacheableResponse(networkResponse)) {
              await cache.put(request, networkResponse.clone());
            }
            return networkResponse;
          });

          if (cachedPage) {
            // Serve cached version immediately
            fetchPromise.catch(() => {}); // Suppress error
            return cachedPage;
          }
          return fetchPromise;

        default:
          // Network first with cache fallback
          try {
            const networkResponse = await fetch(request);
            if (isCacheableResponse(networkResponse)) {
              await cache.put(request, networkResponse.clone());
              await limitCacheSize(DYNAMIC_CACHE, MAX_DYNAMIC_ENTRIES);
            }
            return networkResponse;
          } catch (err) {
            const cached = await cache.match(request);
            if (cached) return cached;
            // Offline fallback for navigation
            if (request.mode === 'navigate') {
              const offlinePage = await caches.match('/');
              if (offlinePage) return offlinePage;
            }
            return new Response('Offline', { status: 503 });
          }
      }
    })()
  );
});

// Push notifications
self.addEventListener('push', (event: PushEvent) => {
  if (!event.data) return;

  let data: {
    title?: string;
    body?: string;
    url?: string;
    actions?: { action: string; title: string }[];
    tag?: string;
  } = {};

  try {
    // Try to parse as JSON (our real notifications)
    data = event.data.json();
  } catch {
    // Fallback: treat as plain text (DevTools test push)
    const text = event.data.text();
    data = {
      title: '🎂 Cumpleanito',
      body: text,
      url: '/',
      tag: 'cumle-test-notification',
    };
  }

  const title = data.title || '🎂 Cumpleanito';
  const options: NotificationOptions = {
    body: data.body || '',
    icon: '/icons/icon-192x192.png',
    badge: '/icons/icon-72x72.png',
    // @ts-expect-error - vibrate is supported by browsers
    vibrate: [200, 100, 200],
    data: { url: data.url || '/' },
    actions: data.actions || [],
    tag: data.tag || 'cumpleanito-notification',
    renotify: true,
    requireInteraction: true,
    timestamp: Date.now(),
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event: NotificationEvent) => {
  event.notification.close();

  const url = event.notification.data?.url || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (clients) => {
      // Find existing window
      for (const client of clients) {
        if (client.url === url && 'focus' in client) {
          return client.focus();
        }
        // Check if client is on same origin and can navigate
        if (client.url.startsWith(self.location.origin) && 'navigate' in client) {
          return client.navigate(url);
        }
      }

      // Open new window
      if (self.clients.openWindow) {
        return self.clients.openWindow(url);
      }
      return null;
    })
  );
});

self.addEventListener('notificationclose', (event: NotificationEvent) => {
  console.log('[SW] Notification closed:', event.notification.tag);
});

// Background sync for offline actions
self.addEventListener('sync', ((event: ExtendableEvent) => {
  const syncEvent = event as SyncEvent;
  if (syncEvent.tag === 'sync-birthdays') {
    event.waitUntil(syncBirthdays());
  } else if (syncEvent.tag === 'sync-notifications') {
    event.waitUntil(syncNotificationSubscriptions());
  }
}) as EventListener);

async function syncBirthdays(): Promise<void> {
  console.log('[SW] Syncing birthdays in background...');
  // Background sync logic would go here
  // Could fetch updated birthdays from server and update cache
}

async function syncNotificationSubscriptions(): Promise<void> {
  console.log('[SW] Syncing notification subscriptions...');
  // Sync push subscription changes when back online
}

// Periodic background sync (if supported)
self.addEventListener('periodicsync', ((event: ExtendableEvent) => {
  const syncEvent = event as any;
  if (syncEvent.tag === 'daily-birthday-check') {
    event.waitUntil(syncBirthdays());
  }
}) as EventListener);

// Message handler for communication with main thread
self.addEventListener('message', (event: ExtendableMessageEvent) => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (event.data?.type === 'GET_VERSION') {
    event.ports[0].postMessage({ version: CACHE_NAME });
  } else if (event.data?.type === 'CLEAR_CACHE') {
    event.waitUntil(
      caches.keys().then((names) => Promise.all(names.map((name) => caches.delete(name))))
    );
  } else if (event.data?.type === 'SUBSCRIBE_PUSH') {
    // Handle push subscription from main thread
    const { subscription } = event.data;
    // Store subscription for background sync
  }
});

// Periodic cleanup of old cache entries
async function cleanupOldCacheEntries() {
  const cache = await caches.open(DYNAMIC_CACHE);
  const keys = await cache.keys();
  const now = Date.now();

  for (const request of keys) {
    const response = await cache.match(request);
    if (response) {
      const cachedAt = response.headers.get('sw-cached-at');
      if (cachedAt && now - parseInt(cachedAt) > CACHE_TTL) {
        await cache.delete(request);
      }
    }
  }
}

// Run cleanup periodically
setInterval(cleanupOldCacheEntries, 60 * 60 * 1000); // Every hour

export {};
