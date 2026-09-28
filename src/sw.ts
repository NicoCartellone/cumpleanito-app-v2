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
  url: string;
}

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<{ url: string; revision: string }>;
};

const CACHE_NAME = 'cumpleanito-v1';
const STATIC_ASSETS = ['/', '/index.html', '/manifest.webmanifest'];

// Reference self.__WB_MANIFEST so workbox can inject the manifest
// This is required for injectManifest strategy
const WB_MANIFEST = self.__WB_MANIFEST;

self.addEventListener('install', (event: ExtendableEvent) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event: ExtendableEvent) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event: FetchEvent) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }

  // Skip cross-origin requests
  if (url.origin !== location.origin) {
    return;
  }

  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(request).then((networkResponse) => {
        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
          return networkResponse;
        }

        const responseToCache = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(request, responseToCache);
        });

        return networkResponse;
      });
    })
  );
});

self.addEventListener('push', (event: PushEvent) => {
  if (!event.data) {
    return;
  }

  const data = event.data.json() as {
    title?: string;
    body?: string;
    url?: string;
    actions?: Array<{ action: string; title: string }>;
    tag?: string;
  };
  const title = data.title || 'Cumpleanito';
  const options: NotificationOptions = {
    body: data.body || '',
    icon: '/icons/icon-192x192.png',
    badge: '/icons/icon-72x72.png',
    // vibrate is not in standard NotificationOptions but works in browsers
    // @ts-expect-error - vibrate is supported by browsers
    vibrate: [200, 100, 200],
    data: {
      url: data.url || '/',
    },
    actions: data.actions || [],
    tag: data.tag || 'cumpleanito-notification',
    renotify: true,
    requireInteraction: true,
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event: NotificationEvent) => {
  event.notification.close();

  const url = event.notification.data?.url || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (windowClients: readonly WindowClient[]) => {
      // Check if there's already a window open
      for (const client of windowClients) {
        if (client.url === url && 'focus' in client) {
          return client.focus();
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
  console.log('Notification closed:', event.notification.tag);
});

self.addEventListener('sync', ((event: ExtendableEvent) => {
  const syncEvent = event as SyncEvent;
  if (syncEvent.tag === 'sync-birthdays') {
    event.waitUntil(syncBirthdays());
  }
}) as EventListener);

async function syncBirthdays(): Promise<void> {
  // Background sync logic for birthdays
  console.log('Syncing birthdays in background...');
}

export {};