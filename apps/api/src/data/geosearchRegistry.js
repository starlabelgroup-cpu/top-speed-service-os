// ─── Top Speed GeoSearch registry (PT-408, 2026-12-09) ───────────
// The vocabulary of the Codex 62 GeoSearch port (README.md +
// AGENTS.md + src/core.js + src/server.js + db/schema.sql, read as
// reference, never run). Kept as data so the console, the service
// and the drill all read the same truth.

// The package's service keys, exactly as defined in src/core.js.
// 'commercial' is a service key only — commercial work is priced by
// written quote on every Top Speed surface, and GeoSearch carries
// NO prices at all (the package's search response has none).
export const GEOSEARCH_SERVICES = [
  'refrigerator',
  'washer',
  'dryer',
  'oven',
  'dishwasher',
  'freezer',
  'commercial',
];

// The package's 12 modules (src/core.js), each with the state it
// honestly holds in this port. LIVE = the module's mechanics run in
// the Service OS today. MANUAL = the package's own design: metrics
// are ingested by hand only, no provider integration exists.
// NOT_CONNECTED = the external connection the module would need
// does not exist and is never faked.
export const GEOSEARCH_MODULES = [
  { key: 'GeoSearch', state: 'LIVE', note: 'Coverage search by city, ZIP or GPS coordinates over ACTIVE territories (POST /geosearch/search).' },
  { key: 'GeoDetect', state: 'LIVE', note: 'Location detection inside search: city name (case-insensitive), 5-digit ZIP against the territory ZIP list, or lat/lon point-in-polygon against a configured GeoJSON boundary. ZIP coverage is approximate; GPS requires a configured polygon (the package’s own rule).' },
  { key: 'GeoPages', state: 'LIVE', note: 'Server-rendered area page per ACTIVE territory (GET /geosearch/areas/:slug). All 12 territories were activated 2026-12-09 under the Owner’s operationalization directive, so every one of the 12 slugs serves its area page. The indexed public city surface stays the flagship’s existing 131 landing pages; no duplicate doorway pages are created (the package’s own continuation rule).' },
  { key: 'GeoIndex', state: 'LIVE', note: 'The GeoSearch sitemap (GET /geosearch/sitemap.xml) lists area pages for ACTIVE territories only; since the 2026-12-09 activation it lists all 12 territories.' },
  { key: 'GeoRank', state: 'MANUAL', note: 'Manual metrics ingestion only (POST /geosearch/admin/metrics). No live search-engine rank data exists — Search Console / Bing read NOT_CONNECTED for GeoSearch, and rankings are never fabricated.' },
  { key: 'GeoAds', state: 'MANUAL', note: 'Manual metrics ingestion only. No Google Ads connection and NO spend of any kind runs through GeoSearch; ad changes stay the Owner’s tap in the ad accounts.' },
  { key: 'GeoMatch', state: 'LIVE', note: 'Admin match: available technicians holding the service skill with a position fresher than 15 minutes, ordered by straight-line (haversine) distance in meters. Straight-line distance, never an ETA (the package’s own wording). Scores sort only — matching never blocks a booking (the standing platform rule).' },
  { key: 'GeoDispatch', state: 'LIVE', note: 'Manual assignment only: a requested GeoSearch booking is assigned to an available, skill-matching technician. Known package limitation, carried honestly: dispatch does not prevent assigning multiple jobs to the same technician — scheduling-conflict prevention is a recorded production gate, not a built claim.' },
  { key: 'GeoTrack', state: 'LIVE', note: 'Admin technician location updates (lat/lon + availability, position timestamped). Technician coordinates are staff-only and are NEVER exposed on any public route (the package’s own rule). Customer coordinates are never persisted by search.' },
  { key: 'GeoPulse', state: 'LIVE', note: 'Search demand signal: one event row per territory per search, counted on the admin dashboard by territory and kind.' },
  { key: 'GeoExpand', state: 'MANUAL', note: 'Manual metrics ingestion only. No demand forecasting exists in the package or this port — forecasts are a recorded production gate, never presented as built.' },
  { key: 'GeoAPI', state: 'LIVE', note: 'This API itself: public territories / search / bookings / area pages / sitemap under /api/v1/geosearch, staff-gated admin under /api/v1/geosearch/admin. The package’s shared ADMIN_KEY is replaced by the Service OS staff session (the platform pattern; the package’s own continuation requirement #1).' },
];

// Booking lifecycle inside GeoSearch: requested → assigned.
// A GeoSearch booking is a request record in the GeoSearch tables
// ONLY. It is not a Book OS job and creates no Service OS booking —
// the Service OS booking intake stays the single booking authority
// (the connected-ecosystem law); the console says so in plain words.
export const GEOSEARCH_BOOKING_STATES = ['requested', 'assigned'];

// The seed territories. CONFLICT, flagged not hidden: the package's
// schema.sql seeds Coconut Creek and Deerfield Beach in its 12; the
// locked platform fact is that the matcher’s original 12 cities are
// Lauderhill, Lauderdale Lakes, Fort Lauderdale, Plantation,
// Sunrise, Tamarac, North Lauderdale, Davie, Coral Springs,
// Pompano Beach, Oakland Park and Margate. The port seeds the
// LOCKED 12. Coconut Creek and Deerfield Beach remain covered
// cities in the 65-city registry — they are simply not in the
// original-12 matcher set, and either can be added as a territory
// by staff the moment the Owner directs it.
// Every territory started INACTIVE with an empty ZIP list and no
// boundary — the package’s own activation rule: verify actual
// coverage, ZIP codes and polygon boundaries BEFORE activating.
// the Owner made the activation call for all 12 on 2026-12-09
// (operationalization directive): the city set is verified against
// the canonical 65-city registry, so city-name search is live.
// ZIP lists and boundaries remain UNSET — no verified source
// exists — so ZIP and GPS search honestly return no coverage
// until that data lands. Staff can still adjust any territory in
// the console (PUT territories/:id).
export const GEOSEARCH_TERRITORIES = [
  { city: 'Lauderhill', slug: 'lauderhill' },
  { city: 'Lauderdale Lakes', slug: 'lauderdale-lakes' },
  { city: 'Fort Lauderdale', slug: 'fort-lauderdale' },
  { city: 'Plantation', slug: 'plantation' },
  { city: 'Sunrise', slug: 'sunrise' },
  { city: 'Tamarac', slug: 'tamarac' },
  { city: 'North Lauderdale', slug: 'north-lauderdale' },
  { city: 'Davie', slug: 'davie' },
  { city: 'Coral Springs', slug: 'coral-springs' },
  { city: 'Pompano Beach', slug: 'pompano-beach' },
  { city: 'Oakland Park', slug: 'oakland-park' },
  { city: 'Margate', slug: 'margate' },
];

// External connections GeoSearch would use at full production.
// None exists today; each reads NOT_CONNECTED and nothing in the
// module pretends otherwise (the package README states the same:
// “No external accounts configured”).
export const GEOSEARCH_PROVIDERS = [
  { name: 'Google Search Console', state: 'NOT_CONNECTED' },
  { name: 'Bing Webmaster', state: 'NOT_CONNECTED' },
  { name: 'Google Business Profile', state: 'NOT_CONNECTED' },
  { name: 'Google Ads', state: 'NOT_CONNECTED' },
  { name: 'Maps / routing (travel-time)', state: 'NOT_CONNECTED' },
  { name: 'Reverse geocoding', state: 'NOT_CONNECTED' },
];

// The package README/AGENTS production gates, recorded verbatim in
// substance as the go-live checklist. None is silently skipped.
export const GEOSEARCH_GO_LIVE_GATES = [
  'Verify actual coverage, ZIP codes and GeoJSON polygon boundaries per territory before any activation (all 12 start inactive)',
  'Booking contact retention and privacy controls before public booking use (contact is stored on the request record)',
  'Technician shift/territory eligibility, atomic reservation and scheduling-conflict prevention (current dispatch allows multiple jobs per technician — the package’s stated limitation)',
  'Travel-time routing and authenticated technician location updates (current match is straight-line distance, not ETA)',
  'Search Console, Google Business Profile (where authorized), Google Ads, Bing and analytics connected via approved APIs with OAuth and quotas — impressions, clicks, calls, bookings and attribution tracked, rankings never fabricated',
  'Geographic demand forecasts carry uncertainty and human approval for any ad spend',
  'Service OS and Ignition integration via signed webhooks with retries, outbox and idempotency; Speedy AI tool calls with permission checks',
  'End-to-end tests, security review, load tests and accessibility checks before production certification',
];

export const GEOSEARCH_LIMITS = {
  // The package’s booking rule: contact is a string of 5–200 chars.
  contactMin: 5,
  contactMax: 200,
  // The package’s match freshness window: 15 minutes.
  matchFreshMinutes: 15,
  matchLimit: 10,
  dashboardMetricsLimit: 500,
  dashboardBookingsLimit: 100,
};

export const GEOSEARCH_NOTE =
  'Top Speed GeoSearch (Codex 62) is the 12-module location platform ported into the Service OS: coverage search and detection over territories, server-rendered area pages and a sitemap for active territories, technician matching by straight-line distance, manual dispatch, location updates, search-event pulse counts, and manual metrics for the rank / ads / expansion modules. All 12 seeded territories are the locked original-12 matcher cities; they started inactive and were ACTIVATED on 2026-12-09 under the Owner’s operationalization directive — the city set is verified against the canonical 65-city registry, so city-name search, area pages and request records are live. ZIP lists and GeoJSON boundaries remain unset (no verified source exists), so ZIP and GPS search honestly return no coverage. A GeoSearch booking is a request record in the GeoSearch tables only, never a Book OS job. No provider is connected (Search Console, Bing, Business Profile, Ads, maps/routing and reverse geocoding all read NOT_CONNECTED), no rankings are fabricated, and no money is spent anywhere in this module.';
