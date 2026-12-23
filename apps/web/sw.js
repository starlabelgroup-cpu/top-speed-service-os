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
const CACHE_VERSION = 'v281'; // PT-779 fleet (2026-12-22): super-fly-embed.js gains SPA MutationObserver mounting for React city/landing pages; favicon untouched (locked). // PT-779 (2026-12-22): Super Fly Stream replaces the Fly Stream rotation in the flagship header (new /shared/super-fly-embed.js player + /api/v1/super-fly routes + /super-fly staff console); favicon untouched (locked). // Ad Run (2026-12-22, PT-775): /ad-run weekly scheduling console + /api/v1/ad-run routes; favicon untouched (locked). // Flywheel Bridge (2026-12-22, APR-20261222): /flywheel staff console added + Flywheel API routes mounted; favicon untouched (locked). // PT-771 (2026-12-22, APR-20261222-003): FlyOS console rebuilt as an easy dashboard (plain-language sections, live ad rotation panel, Fly Book designs grid) + rate-card renderer crash fix D-2026-12-22-01 (tables object/array normalized); favicon untouched (locked). // PT-700 (2026-12-21, APR-20261221-006): unadopted $150 installation line pulled from the homepage rate line + Speedy pricing snippet — installation labor now reads as priced in the written quote; favicon untouched (locked). // PT-738 (hardened): movable floating controls (movable-controls.js loaded via speedy-guide.js; dock coordinator skips .ts-moved pills) + Guide present on Cleanout via the shared script. // PT-713 (wrap polish): footer Analytics-consent separator (shared/intelligence-consent.js addFooterLink appends a middot separator before the link); favicon untouched (locked). // PT-727/728: Ad Spend AI (spend intelligence + methods & strategies over the ads system); favicon untouched (locked). // PT-725+726: print options, flyer actions (download/print/share/upload/edit/delete), D-05 image fix; favicon untouched (locked). // PT-724: Book Alerts + Biz Alerts systems live; favicon untouched (locked). // PT-723: Speedy Task console + Pepper Intelligence registered; Workstation X launcher extended; favicon untouched (locked). // PT-722 leg: Speed Print internal branding wired into Pepper Print Agent + ecosystem; favicon untouched (locked). // PT-722 leg: PulseStreet + Everywhere + Circle Flyers channels wired in; favicon untouched (locked). // PT-722: flyer campaigns database + flyer search + ad visuals library + Pepper Print Agent; favicon untouched (locked). // PT-721: Setters Dash full dashboard + Dispatch Dash rename; favicon untouched (locked). // PT-719/720: workstation menu fleet rollout + Speedy Dialer/Calendar inside Book OS; favicon untouched (locked). // PT-718: Turbo AI rename — search embed button/panel and /search page now carry the Turbo AI name (GPT-5 power is API-side); favicon untouched (locked). // PT-711: Flywheel Media Kit PDF added to the advertiser ecosystem (API download + links on /media-kit and /flywheel-ads). Favicon untouched (locked). // FAVICON LOCKED (the Owner 2026-12-19 16:17 EST, with his image): the flagship favicon is the Speedy robot in the red circle (his supplied master, brand-assets/speedy-favicon-master.png) - full set restored from that image. DO NOT CHANGE THIS FAVICON AGAIN. The v252/v254 swaps are superseded. // Favicon correction (the Owner 2026-12-19 16:13 EST): the flagship's original favicon is the Speedy circle mark (orbit rings + red bolt) - the full set (SVG original bytes + ICO/PNG renders of that artwork) restored in the tsas site-logo slots; the v252 TSAS speedometer-emblem swap was the wrong mark for this surface and is reversed. Nothing else changed. // PT-710 (Owner screenshot 2026-12-19, APR-20261219-038): Tops Updates embed stage can no longer collapse - .tu-stage now guarantees display:block;width:100% (its slides are absolutely positioned, so the stage had no intrinsic width and could render as a thin sliver at full card height on mobile). Skyscraper/leaderboard widths unchanged (their rules come later in the embed stylesheet). // Favicon restore (the Owner 2026-12-19): flagship favicon set restored to the original Top Speed Appliance Service emblem (speedometer + red bolt) - TSAS icon set in siteLogos + tsas redirects + favicon.svg; reverses the PT-662 Logo Suite swap that pointed the flagship favicon at the Top Speed 360 mark. // Flagship poster phone fix, fleet follow-on PT-684 / blanket approval APR-20261219-013 (the Owner 2026-12-19): the remaining 17 flagship-served posters/graphics (visual-book-now / visual-cities / visual-commercial / visual-diagnostic / visual-fast-reliable / visual-fix-fast / visual-freezer-ice / visual-high-performance / visual-microwave-disposal / visual-oven-range / visual-refrigerator / visual-same-day / visual-speedy / visual-track / graphic-commercial / graphic-gettopspeed / banner-journey-web .jpg) now serve the 844-covered bytes via API poster-images (posterFixImages3-8) + vercel.json redirects shadowing the stale statics; bump purges cache-first copies of the old 954 posters. // Flagship poster phone fix PT-681 / APR-20261219-016 (the Owner 2026-12-19 01:28 EST): the seven flagship-served posters (visual-fridge-not-cooling / visual-washer-dryer / visual-dishwasher / visual-dryer / visual-installation / visual-oven / graphic-services .jpg) now serve the 844-covered bytes via API poster-images + vercel.json redirects shadowing the stale statics; bump purges cache-first copies of the old 954 posters. // Header/hero fix PT-677 / APR-20261219-009 (Owner screenshot 2026-12-19 00:34 EST): gloss.css fpCur/brand single-line ellipsis restored (screen-long letter column removed), shell bar small-screen fit in both shells (fpCur + brand wordmark cleanly hidden <=640/480px, bar overflow clipped), Guide middle-pin removed so it docks clear of the hero, homepage player mobile compaction (headline/offer/meta clear of the pill dock + page rail at font scale 1.0-1.5). // Appliance Master (Area 160): industry-oversight OS console at /appliance-master + System Map Area 160 + workstation card (the Owner 2026-12-19). // Logo Suite 2026 favicon install (PT-662): flagship favicon set + PWA icons now the suite master mark (Top Speed 360) via site-logos API + vercel.json redirects; Pepper Lists favicon = suite PL mark. // Nearby (Area 158): foundation console at /nearby (event spine, agents, sources, alerts) + System Map Area 158 + workstation card. // Speed Reviews (Area 157): unified review system — /speed-reviews staff console + workstation card, tracked /review/:ref link, /top-reviews + homepage Speed Reviews branding (APR-20261218-036, the Owner 2026-12-18) // Ad Updates: CocoCane separate-business set + tu-coco embed brand treatment (APR-20261218-034, the Owner 2026-12-18) // PT-653 homepage 7-fix: Ad Updates top leaderboard slot added to the homepage top section (the Owner 2026-12-18) // Ad Updates OS (Area 156): operating console for the Ad Updates system — /ad-updates-os console + /api/v1/ad-updates-os overview & health (the Owner 2026-12-18) // Ad Updates everywhere (Area 153): static Ad Updates slots (top leaderboard + in-content rectangle + footer stream) on every customer page + embed data-door honoured + Ad Updates naming (the Owner 2026-12-18) // P-183: 320px structural overflow fix — city-grid minmax(0,1fr) tracks + .ts-price table soft-wrap + tips-card long-domain soft-wrap (the Owner 2026-12-18) // Workstation rename: ApplianceMan -> Appliance Manager (System Map area name, /applianceman console + /appliance-man portal display titles) + Appliance Manager Expo app recreated (Get Apps card replaced, new Expo/APK links + QR) (the Owner 2026-12-18) // Pepper Agent in ApplianceMan (app tab + /applianceman chat section, live /pepper/chat + /pepper/photo) + web portals for Man /appliance-man, Fix /appliance-fix, X /appliance-x, FieldOS /fieldos + Get Apps portal links (the Owner 2026-12-18) // Appliance Express (Area 155): shops & stores storefront + directory API, menu registry entry in both shells, portal hub cards, /app Shops screen, Tops Updates placement (the Owner 2026-12-18) // Tops Updates advanced upgrade (Area 153): design-fidelity embed v2 (container queries, big fluid layouts, brand-block heroes) + designed console (Library / Knowledge Studio / Matrix & Campaigns) + 33,255-ad matrix + 458 campaigns + 104-city database; web files restored after a parallel-build overwrite, brand red #c8111a preserved (the Owner 2026-12-18) // Get Apps: Top Speed FieldOS staff app card LIVE with APK (the Owner 2026-12-18) // Menu audience filter: customer sessions no longer list workstation/staff systems in the flagship menu (the Owner 2026-12-18) // OS information-consistency pass: Area 151 System Map entry restored to the areas array (it had been appended inside the Academy lessons array, where it also broke the generated lesson set), InterConnect 146 exact-package truth + IC_TOKEN gate, Area 152 FieldOS state, Academy modules 34/38 area lists extended to the Dec 17-18 systems, ApplianceMan 146 card, Speedy glossary +4 entries, Pepper Tasks console data appended through PT-619/APR-20261218, Appliance Intelligence server mount restored after a concurrent-push wipe (the Owner 2026-12-18) // Tops Updates — Inner Promotions (Area 153): homepage offer slot + fleet footer embed + PulseStream slots; Area 153 wiring restored after a parallel-build overwrite (the Owner 2026-12-18) // Get Apps: Appliance Fix LIVE with APK (the Owner 2026-12-17) // Get Apps: Appliance Man LIVE with APK; Appliance Fix, Appliance X, Speedy Video builds in progress with Expo build links (the Owner 2026-12-17) // Header overlap + Recent Repairs label fix: purge stale cache-first shells (mixed shell versions stacked the interface bar over the brand header and clipped the TOP SPEED logo on returning devices) + feed title composition no longer doubles "repair" when the service name already ends in Repair (the Owner 2026-12-18) // Get Apps: Top Speed 360 + Speedy Video + Appliance Intelligence + Man/Fix/X Expo apps registered with logo suite (the Owner 2026-12-17) // Circle Flyers — Field Marketing & Flyer Distribution, Top Connect Services Marketing (Area 152) built from the Full Product Blueprint v0.1 (the Owner 2026-12-17) // Speed Print (Area 151) — internal branding & print production system built exactly from the supplied codex + Full Specification (the Owner 2026-12-17) // Appliance X integrated into Appliance Connect + Appliance Connect Pro (the Owner 2026-12-17) // Area renumber: Top Speed 360 148 -> 150, Appliance Intelligence System Map entry restored at Area 148 (the Owner 2026-12-17) // Ad Partnerships V5 (Area 149) — private staff workspace built exactly from the supplied codex + Operating Guide V1–V5 (the Owner 2026-12-17) // Top Speed 360 Media OS Area 150 — nine flagship apps + spec + Smart TV + Operations Console, package-exact (the Owner 2026-12-17) // Fly Book — Flyer Campaigns Playbook (Area 147) + PulseStreet street entries + FlyOS playbook registration SF-13..26 (the Owner 2026-12-17) // Super-advanced Get Apps page at /app-download - every app, every door, QR + device-aware (the Owner 2026-12-17) // InterConnect OS EXACT package build - code files + PDF as written, no exceptions (the Owner 2026-12-17) // InterConnect architecture shell upgrade + Speed Home console + app-download + Connect Pro PM rate card (the Owner 2026-12-17) // InterConnect OS 5.0 Area 146 (the Owner 2026-12-17) // Flywheel Advertiser Platform in Super Ads + /flywheel-ads (the Owner 2026-12-17) // Advertise tick icon SVG leak fix (the Owner 2026-12-17) // AI FlyStream grid fallback (the Owner 2026-12-17) // AI FlyStream sitemap/llms merge (the Owner 2026-12-17) // Customer Google pages (the Owner 2026-12-17) // Search visibility feature pages (the Owner 2026-12-17) // Location expansion SpeedStations/GreaterZone/Pulse Market-Mall (the Owner 2026-12-17) // Square Pulse + interconnect to Book OS (the Owner 2026-12-17) // FlyStream 5.0 secondary in Zillow manager (the Owner 2026-12-17) // Zillow creative to specs in Super Ads (the Owner 2026-12-17) // Zillow management in Super Ads (the Owner 2026-12-17) // Super Ads OS Area 145 (the Owner 2026-12-17) // Media Kit Area 144 (the Owner 2026-12-17) // FlyStream OS Area 143 (the Owner 2026-12-16) // PDF Full Package Area 142 (the Owner 2026-12-16) // PulseStreet Marketing OS Area 141 (the Owner 2026-12-16) // AdStream OS Area 139 (the Owner 2026-12-16) // Pepper Lists menu + Top Speed promotional link page (the Owner 2026-12-16) // Two-Way Marketing System (Area 154) — unified two-way console + AdStream/Ad Share/Flywheel interconnect + universal placement registry (the Owner 2026-12-18) // Tops Updates everywhere (Area 153 expansion, the Owner 2026-12-18): embed fills dynamic booking-confirmation slots + gap pages (app-download, fly-book, offers, flystream-ads, es, speedy-video channel/watch) now load the embed; new unique placements registered // FlyStream — Digital Ad Network: FlyStream converted from a flyers system to a digital ad network — FlyStream OS console + network dashboard + GET /flystream-os/network, /flystream-ads hub + homepage naming, System Map Area 143 (the Owner 2026-12-18) // Homepage customer directory complete: PLAN BLOCKS grid carries every customer app & platform + /connect hub cards + /app ecosystem list additions (the Owner 2026-12-18) Top Speed Apps (2026-12-18): /app-download renamed + five audience categories (Customer/Business/Technician/Field Reps/Managers Apps), Plug -> Business + Technician, sticky-header measured offset fix; Get Apps labels renamed fleet-wide.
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

