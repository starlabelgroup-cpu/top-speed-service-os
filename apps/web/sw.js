/**
 * Top Speed PWA service worker.
 *
 * Strategy:
 *  - Static app shell (HTML/CSS/JS/images/manifest): CACHE-FIRST, so the
 *    installed app opens instantly and works offline for the shell.
 *  - API calls (/api/): NETWORK-FIRST, falling back to the last good
 *    cached response when offline — API data is never served stale when
 *    the network is up.
 *  - Navigations: network-first with the cached shell as the offline
 *    fallback.
 *
 * Bump CACHE_VERSION whenever the shell changes so old caches are purged
 * on activate.
 */
const CACHE_VERSION = 'v344'; // PT-874/PT-875 (Ramone 2026-12-29): Fly TV One appliance-only rundown + Fly Videos YouTube library stage + Top Speed on-demand row + Speedy AI category chips + sources links; Track-section flag image locked to true proportions. Favicon untouched (locked). PT-892 (Ramone 2026-12-30): Ad Visuals footer-only separation — footer band box retitled AD VISUALS, duplicate end-of-body Ad Visuals mount removed; Super Fly Stream OS carries only the Google Ads system playlist. PT-892 label rename (Ramone 2026-12-30, Approve all): footer discovery tiles/labels renamed to destination names - Top Speed Web Ads, TurboFind, Ask TurboFind. PT-269 (Ramone 2026-12-31): /app price line corrected to written-quote wording (D-2026-12-31-01). PT-271 (Ramone 2026-12-31): $150 installation line on /appliance-referral, /links, /listings, /listings/services/appliance-installation, /social-hub, /top-speed-os corrected to written-quote wording (D-2026-12-31-02). PT-909 (Ramone 2027-01-01): Speedy Video page restored to its original interface and renamed Speedy Video Platform; ad slots and streaming rotation removed from the page, video library kept. PT-915 (Ramone 2027-01-02): the /overdrive/embed streaming-ads rotation (FlyOS rotation-embed) removed at source — the platform player frame is now ads-clean; Speedy Video Ads native sponsored-spot module added to the platform page.
const SHELL_CACHE = `top-speed-shell-${CACHE_VERSION}`;
const RUNTIME_CACHE = `top-speed-runtime-${CACHE_VERSION}`;

const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/fullpkg-shell.js',
  '/fullpkg-shell-home-original.js',
  '/manifest.webmanifest',
  '/install.js',
  '/logo.jpg',
  '/flag.jpg',
  '/banner-hero-web.jpg',
  '/banner-journey-web.jpg',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
  '/download/',
  '/download/index.html',
  '/web-apps/',
  '/web-apps/index.html',
  '/web-apps/manifest.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== SHELL_CACHE && key !== RUNTIME_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // API: network-first, cache fallback (same-origin /api or the local
  // skeleton API on :4000 during development).
  const isApi =
    url.pathname.startsWith('/api/') ||
    (url.port === '4000' && url.pathname.startsWith('/api/'));
  if (isApi) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request)),
    );
    return;
  }

  // Page navigations: network-first, shell fallback when offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => caches.match('/index.html')),
    );
    return;
  }

  // Scripts & styles: NETWORK-FIRST. Code must never be stranded by a
  // stale cache entry (v1 cached speedy-widget.js cache-first forever,
  // so devices kept running an old chat widget after the fix shipped).
  // Fresh copies are cached only as an offline fallback.
  const isCode =
    request.destination === 'script' ||
    request.destination === 'style' ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.css');
  if (isCode) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && url.origin === self.location.origin) {
            const copy = response.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request)),
    );
    return;
  }

  // Everything else (static shell assets): cache-first, then network,
  // caching fresh responses for next time.
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok && url.origin === self.location.origin) {
          const copy = response.clone();
          caches.open(SHELL_CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    }),
  );
});

/* ------------------------------------------------------------------ */
/* Web Push (2026-11-20): booking updates for the customer app. The   */
/* payload is composed server-side from recorded booking facts        */
/* (services/notifications.js queueBookingPushes) and delivered to    */
/* the subscriptions customers explicitly opted into per device.      */
/* ------------------------------------------------------------------ */
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  const title = data.title || 'Top Speed Appliance';
  const options = {
    body: data.body || '',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: data.tag || data.referenceCode || 'booking-update',
    data: {
      url: data.url || '/app',
      bookingId: data.bookingId || null,
      referenceCode: data.referenceCode || null,
    },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || '/app';
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((windows) => {
        for (const client of windows) {
          if (client.url.includes('/app') && 'focus' in client) {
            if ('navigate' in client) client.navigate(target).catch(() => {});
            return client.focus();
          }
        }
        return self.clients.openWindow(target);
      }),
  );
});

