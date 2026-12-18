/**
 * Tops Updates — Top Speed's OWN inner promotion system (Area 153).
 *
 * Owner directives 2026-12-18: "Create a new inner promotion system
 * called tops updates with images" (00:19 EST) · "Showing at footer
 * for all platforms, apps, websites, landing pages and city pages"
 * (00:20 EST) · "Create banner style ad layouts for ad placements"
 * (00:21 EST) · "Like Zillow layout" (00:22 EST) · "While fly stream
 * like Google style ads streaming" (00:23 EST) · "And pulse stream
 * video and display ads built for advertisers like Amazon" (00:24 EST).
 *
 * Tops Updates is the IN-HOUSE promotion system: staff create Top
 * Speed's own promotional cards/banners WITH IMAGES that stream
 * (Google-style timed rotation, FlyStream pattern) inside our own
 * surfaces — homepage offer slot, the fleet FOOTER placement on every
 * platform/app/website/landing/city page, portal slots, PulseStream
 * display + video slots. It is NOT a third-party ad system and does
 * not touch Ad Partnerships (Area 149) or the Flywheel Advertiser
 * Platform (Area 145): those sell/register partner inventory; Tops
 * Updates carries Top Speed house promos only, labelled HOUSE.
 *
 * Layout set (Zillow Native tile composition language — image-forward,
 * one headline, one supporting line, one CTA — in Top Speed red /
 * black / white + checkered motif; spec numbers kept consistent with
 * the Flywheel creative specs, Area 145: hero 828x372 max 100k, logo
 * 220w max 50k, headline <= 25 chars, subheader <= 70 chars):
 *   card             native tile (hero 828x372)
 *   footer-banner    the native tile stretched wide (fleet footer)
 *   leaderboard      728x90  (collapses to mobile banner)
 *   mobile-banner    320x50 / 320x100
 *   medium-rectangle 300x250
 *   skyscraper       160x600 / half-page 300x600 (explicit slots only)
 *   video            PulseStream video spot (MP4, 16:9 / 9:16)
 *
 * Persistence is the flagship serverless pattern (in-memory store;
 * records persist for the life of the function instance — the same
 * stated limitation as Areas 146/148/149/151; no external DB claimed).
 * Counts are real recorded events only — honest zeros at start.
 */
import { randomUUID } from 'node:crypto';

export const TU_AREA = 153;
import { PUBLISHED_CITIES, ALL_CITIES, DATABASE_ONLY_CITIES, cityDbSummary } from '../config/serviceAreas.js';
import { tkBuildMatrix, tkBuildCampaigns, tkCampaignsForAd } from './topsKnowledge.js';

export const TU_API_ORIGIN = 'https://top-speed-service-os.vercel.app';
export const TU_ROTATE_SECONDS = 12;

/** City/county targeting source: the platform's own published-city
 * table (65 cities: Broward 31, Palm Beach 16, Miami-Dade 18). */
export const TU_CITIES = PUBLISHED_CITIES;
/** FULL municipal city database (the Owner 2026-12-18 00:57 EST): all
 * 104 municipalities — Broward 31, Palm Beach 39, Miami-Dade 34.
 * The 65 published cities have landing pages; the other 39 are
 * database-only targeting/service records (hasPage false) — database
 * presence is NOT landing-page coverage. Targeting resolves against
 * the full database. */
export const TU_ALL_CITIES = ALL_CITIES;
export const TU_CITY_DB = cityDbSummary();
export const TU_COUNTIES = [...new Set(ALL_CITIES.map((c) => c.county))];
export const TU_CITY_COUNTY = {};
for (const c of ALL_CITIES) { TU_CITY_COUNTY[c.slug] = c.county; TU_CITY_COUNTY[c.name.toLowerCase()] = c.county; }
export function tuCountyFor(city) {
  if (!city) return null;
  return TU_CITY_COUNTY[String(city).toLowerCase()] || null;
}

/** Universal placement registry export (the Owner 2026-12-18 00:34 EST:
 * "Create ad placements all access Top Speed service platforms, apps,
 * websites, landing pages and city pages"). Tops Updates exposes its
 * placements/layouts in the shared registry shape — placement IDs,
 * accepted layouts, targeting keys (incl. city/county for the 65 city
 * pages) — so the Two-Way Marketing universal registry covers these
 * surfaces through THIS one embed, with no second embed. The
 * `placements` list is filled in after TU_PLACEMENTS/TU_LAYOUTS. */
export const TU_REGISTRY = {
  system: 'tops-updates',
  area: 153,
  name: 'Tops Updates — Inner Promotions',
  kind: 'house-promotions',
  version: '1.0.0',
  embed: 'https://topspeedserviceos.com/tops-updates-embed.js',
  serve: {
    delivery: 'adstream-os',
    feed: '/api/v1/adstream-os/tops-updates/feed',
    fallback: '/api/v1/tops-updates/active',
    events: '/api/v1/adstream-os/events (channel: tops)',
    click: '/api/v1/tops-updates/click/:id',
  },
  targetingKeys: ['placement', 'surface', 'layout', 'city', 'county', 'door'],
  targeting: {
    cities: ALL_CITIES.map((c) => ({ name: c.name, slug: c.slug, county: c.county, hasPage: c.hasPage, status: c.status })),
    counties: TU_COUNTIES,
    surfaces: 'per-hostname include/exclude on each promo',
    doors: 'door isolation enforced server-side (2026-12-18 defect fix): ?door=customer|pm|commercial filters curated promos by their doors[] (default customer-only) and matrix inventory by its door; explicit door wins over the surface-derived door',
  },
  cityDatabase: {
    total: TU_CITY_DB.total, published: TU_CITY_DB.published, databaseOnly: TU_CITY_DB.databaseOnly,
    byCounty: TU_CITY_DB.byCounty, sources: TU_CITY_DB.sources,
    note: 'Full municipal database (the Owner 2026-12-18): 104 municipalities. Database-only cities are targeting/service records — they have NO landing page; the 131 pages / 65 cities coverage claim is unchanged.',
  },
  placements: [],
};

export const TU_LAYOUTS = [
  { id: 'card', name: 'Native Card (Zillow tile)', spec: 'Hero 828x372 (max 100 KB) + logo 220w (max 50 KB) + headline <=25 + subheader <=70 + one CTA', hero: '828x372', headlineMax: 25, subheaderMax: 70 },
  { id: 'footer-banner', name: 'Footer Banner', spec: 'Full-width slim banner — the native tile stretched wide; hero thumb + headline + subheader + CTA in one row, stacks on mobile', hero: '828x372', headlineMax: 25, subheaderMax: 70 },
  { id: 'leaderboard', name: 'Leaderboard', spec: '728x90 desktop; collapses to mobile banner under 760px', hero: '728x90', headlineMax: 25, subheaderMax: 70 },
  { id: 'mobile-banner', name: 'Mobile Banner', spec: '320x50 / 320x100', hero: '320x100', headlineMax: 25, subheaderMax: 70 },
  { id: 'medium-rectangle', name: 'Medium Rectangle', spec: '300x250 in-page', hero: '1200x628', headlineMax: 25, subheaderMax: 70 },
  { id: 'skyscraper', name: 'Wide Skyscraper / Half Page', spec: '160x600 / 300x600 — portal side slots only where a real slot exists', hero: '600x600', headlineMax: 25, subheaderMax: 70 },
  { id: 'video', name: 'Video Spot (PulseStream)', spec: 'MP4, 16:9 or 9:16, lengths 6/15/30s (60s cap), muted autoplay, skippable after 5s, captions required, real Top Speed media only', hero: '16:9 / 9:16 video', headlineMax: 25, subheaderMax: 70 },
];

export const TU_PLACEMENTS = [
  { id: 'home', name: 'Flagship homepage offer slot', surface: 'topspeedserviceos.com homepage (the offer-card position above Book a Home Repair)', layouts: ['card', 'leaderboard', 'medium-rectangle'] },
  { id: 'footer', name: 'Fleet footer (everywhere)', surface: 'Footer of every platform, app web view, website, landing page and city page that loads the Tops Updates embed', layouts: ['footer-banner', 'mobile-banner'] },
  { id: 'portal-side', name: 'Portal side slot', surface: 'Explicit side slots on portal pages where a real slot exists (data-tops-updates data-placement="portal-side")', layouts: ['skyscraper', 'medium-rectangle'] },
  { id: 'pulsestream-display', name: 'PulseStream Display', surface: 'PulseStream (Area 133) display placements, served through the stream', layouts: ['card', 'leaderboard', 'medium-rectangle', 'mobile-banner', 'footer-banner'] },
  { id: 'pulsestream-video', name: 'PulseStream Video', surface: 'PulseStream video surfaces — pre-roll / in-stream style slots', layouts: ['video'] },
  { id: 'app-footer', name: 'Expo app footer banner', surface: 'Foot of the app home screens (Appliance Connect, Connect Pro, Appliance Pro) fed by the same API', layouts: ['footer-banner', 'mobile-banner'] },
  { id: 'appliance-express', name: 'Appliance Express storefront', surface: 'Appliance Express shops directory (Area 155) explicit slots (data-tops-updates data-placement="appliance-express")', layouts: ['card', 'leaderboard', 'medium-rectangle'] },
  /* Unique placement areas (Ramone 2026-12-18 02:53 + 03:01 EST — "Place
     them everywhere" expansion). status: 'live' = a real slot exists on
     the named surface and the embed serves it; 'registered' = registry
     only, with the reason recorded in the surface text. House promos
     only; every rendered slot carries the embed's HOUSE PROMO label;
     never on staff consoles/workstations. */
  { id: 'booking-confirmation', name: 'Booking confirmation (post-booking)', surface: 'Super Booking / zip-booking "You are booked" success state ONLY — the slot is rendered by the booking success markup (apps/web/shared/zip-booking.js doneHtml), never on the booking form itself', layouts: ['card', 'medium-rectangle'], status: 'live' },
  { id: 'track-tech', name: 'Track My Tech waiting/status screen', surface: 'topspeedserviceos.com/track status screen slot (data-tops-updates data-placement="track-tech"), beside the live status — never over the map or call actions', layouts: ['card', 'leaderboard', 'medium-rectangle'], status: 'live' },
  { id: 'get-apps', name: 'Get Apps page', surface: 'topspeedserviceos.com/app-download explicit slot (data-tops-updates data-placement="get-apps")', layouts: ['card', 'leaderboard', 'medium-rectangle'], status: 'live' },
  { id: 'speedy-video-empty', name: 'Speedy Video empty state', surface: 'Web /speedy-video library empty state — slot sits directly under the "No video matches" empty message (data-tops-updates data-placement="speedy-video-empty")', layouts: ['card', 'medium-rectangle'], status: 'live' },
  { id: 'speedy-video-shop', name: 'Speedy Video Shop / library area', surface: 'Web /speedy-video browse-and-shop library area foot (data-tops-updates data-placement="speedy-video-shop")', layouts: ['card', 'leaderboard', 'medium-rectangle'], status: 'live' },
  { id: 'pdf-hub', name: 'PDF hub', surface: 'PDF Full Package hub page slot (apps/web/pdf-full-package, data-tops-updates data-placement="pdf-hub")', layouts: ['card', 'leaderboard'], status: 'live' },
  { id: 'super-booking-side', name: 'Super Booking side/stage slot', surface: 'REGISTERED ONLY: the Super Booking page is a single-column layout with no sidebar/stage beside the form — there is no safe slot that sits beside (never inside or over) the form and call actions, so no slot is rendered; use booking-confirmation instead', layouts: ['skyscraper', 'medium-rectangle'], status: 'registered' },
  { id: 'email-footer', name: 'Customer email footer (house promo line)', surface: 'Customer notification emails — a clearly labelled "House promo — Tops Updates" line inside CUSTOMER_REACH_FOOTER (apps/api/src/services/notifications.js), appended centrally to customer-facing email templates only; transactional content stays primary', layouts: ['footer-banner'], status: 'live' },
  { id: 'sms-footer', name: 'Customer SMS footer', surface: 'REGISTERED ONLY: platform SMS design rule (services/notifications.js) is exactly ONE action link per customer SMS and no ecosystem/promo line, for length and clarity — a promo footer would break that rule, so SMS carries no promo until Ramone adopts a different SMS rule', layouts: ['mobile-banner'], status: 'registered' },
  { id: 'flyer-twin', name: 'Fly Book digital twin / QR landing', surface: 'Fly Book page (apps/web/fly-book) — the digital-twin/QR landing surface for Fly Book pieces; labelled slot on the twin view (data-tops-updates data-placement="flyer-twin")', layouts: ['card', 'leaderboard'], status: 'live' },
  { id: 'turbo-search-tile', name: 'Turbo Search results tile', surface: 'REGISTERED ONLY: Turbo Search is a SEPARATE deployment (turbo-ai-powered-search.vercel.app); its source is not in the flagship repo, so no tile can be added from this repo — a clearly labelled house-promo tile slot is registered here for the Turbo Search deployment to consume via this registry/feed', layouts: ['card'], status: 'registered' },
];

/* Registry placements in the shared shape: placement id + name +
 * surface classes + accepted layouts (with specs). */
TU_REGISTRY.placements = TU_PLACEMENTS.map((pl) => ({
  id: pl.id, name: pl.name, surface: pl.surface, status: pl.status || 'live',
  surfaceClasses: pl.id === 'footer' ? ['platform', 'app', 'website', 'landing-page', 'city-page'] : pl.id === 'app-footer' ? ['app'] : pl.id === 'home' ? ['website', 'landing-page'] : ['platform', 'website'],
  acceptedLayouts: pl.layouts.map((lid) => TU_LAYOUTS.find((l) => l.id === lid)).filter(Boolean),
  targetingKeys: TU_REGISTRY.targetingKeys,
}));

/** PulseStream advertiser placement registry (Amazon-Ads-style video +
 * display inventory). Registered here and in the Flywheel Advertiser
 * Platform product list (Area 145) so those systems can sell it;
 * PulseStream serves HOUSE promos through these slots today.
 * Advertisers 0, spend 0 — nothing invented. */
export const TU_PULSESTREAM_REGISTRY = [
  {
    id: 'pulsestream-display', name: 'PulseStream Display', kind: 'display',
    channel: 'PulseStream by AdStream (Area 133)',
    layouts: ['card', 'footer-banner', 'leaderboard', 'mobile-banner', 'medium-rectangle'],
    specs: { sizes: ['728x90', '300x250', '320x50', '320x100', '1200x628', '828x372 hero'], formats: ['jpeg', 'png', 'gif'], headlineMax: 25, subheaderMax: 70, logo: '220w max 50 KB' },
    servingToday: 'Top Speed house promos via Tops Updates (labelled HOUSE)',
    advertisers: 0, spend: 0,
  },
  {
    id: 'pulsestream-video', name: 'PulseStream Video', kind: 'video',
    channel: 'PulseStream by AdStream (Area 133)',
    layouts: ['video'],
    specs: { formats: ['mp4'], aspectRatios: ['16:9', '9:16'], lengthsSeconds: [6, 15, 30], maxLengthSeconds: 60, autoplay: 'muted only', skippableAfterSeconds: 5, captions: 'required', mediaRule: 'Real Top Speed media only — no fake footage' },
    servingToday: 'Slot machinery live; house video set empty until a real Top Speed video spot is added by staff — the slot renders nothing rather than fake footage',
    advertisers: 0, spend: 0,
  },
];

/** Platform image library — images already served by the flagship/API
 * (absolute URLs). Staff may also paste any HTTPS image URL or upload
 * an image (served back through /tops-updates/img/:id with CORP
 * cross-origin). */
export const TU_IMAGE_LIBRARY = [
  { id: 'flag', name: 'Top Speed flag', url: 'https://topspeedserviceos.com/flag.jpg' },
  { id: 'banner-hero', name: 'Hero banner (web)', url: 'https://topspeedserviceos.com/banner-hero-web.jpg' },
  { id: 'banner-journey', name: 'Journey banner (web)', url: 'https://topspeedserviceos.com/banner-journey-web.jpg' },
  { id: 'logo-header', name: 'Top Speed logo (header)', url: 'https://topspeedserviceos.com/logo-header.jpg' },
  { id: 'graphic-services', name: 'Services graphic', url: 'https://topspeedserviceos.com/graphic-services.jpg' },
  { id: 'graphic-commercial', name: 'Commercial graphic', url: 'https://topspeedserviceos.com/graphic-commercial.jpg' },
  { id: 'graphic-gettopspeed', name: 'Get Top Speed graphic', url: 'https://topspeedserviceos.com/graphic-gettopspeed.jpg' },
  { id: 'refer-earn', name: 'Refer & Earn creative (Ads Library)', url: TU_API_ORIGIN + '/api/v1/ads-os/img/display-refer-earn-rewards-landscape.jpg' },
];

// ---------------------------------------------------------------- store
const cuid = () => 'c' + randomUUID().replace(/-/g, '').slice(0, 24);
const now = () => new Date().toISOString();

export const tuDb = {
  promos: [],        // promo records
  uploads: new Map(), // uploadId -> { type, data: Buffer }
  audit: [],         // mutation audit log (platform pattern)
  events: [],        // impression/click events (capped tail)
  // Library classification store for staff uploads (IMAGES RULE,
  // the Owner 2026-12-18: "Do not add my images in ads."). Uploads enter
  // UNCLASSIFIED and ad-ineligible; only a staff classification as
  // business-creative (with attestation) makes one usable in an
  // active promo. uploadId -> { classification, adEligible, by, at, attestation }
  libraryClassifications: new Map(),
  // Ready-to-serve matrix inventory (Generative Knowledge DB batch,
  // data/topsKnowledge.js) — built once at module load; compact
  // records, materialized on the serve path only.
  inventory: null,
};
try {
  tuDb.inventory = tkBuildMatrix();
} catch (e) {
  tuDb.inventory = { ads: [], counts: { total: 0, house: 0, partner: 0, byDoor: {}, byLayout: {}, byChannelDoor: {} }, builtAt: null, error: String(e && e.message || e) };
}
try {
  tuDb.campaigns = tkBuildCampaigns(tuDb.inventory.ads);
} catch (e) {
  tuDb.campaigns = { campaigns: [], counts: { total: 0, byDoor: {}, byTheme: {}, byChannel: {}, ready: 0, draft: 0 }, builtAt: null, error: String(e && e.message || e) };
}

export function tuAudit(actor, action, entityId, metadata) {
  tuDb.audit.unshift({ id: cuid(), actor: actor || null, action, entityType: 'TopsUpdatePromo', entityId, metadata: metadata || null, createdAt: now() });
  if (tuDb.audit.length > 500) tuDb.audit.length = 500;
}

export function tuTrack(promo, type, placement, surface, cycle) {
  if (type === 'impression') promo.impressions += 1;
  if (type === 'click') promo.clicks += 1;
  tuDb.events.unshift({ id: cuid(), promoId: promo.id, type, placement: placement || null, surface: surface || null, cycle: cycle || null, at: now() });
  if (tuDb.events.length > 2000) tuDb.events.length = 2000;
}

// ---------------------------------------------------------------- seeds
function seed() {
  if (!tuDb.promos.some((p) => p.key === 'seed-turbo-search')) {
    tuDb.promos.push({
      id: 'seed-turbo-search', key: 'seed-turbo-search',
      title: 'Turbo AI Powered Search — Pepper card (system seed)',
      eyebrow: 'TOP SPEED OFFER', brand: 'PEPPER',
      headline: 'Turbo AI Powered Search — Ask for Anything',
      subline: 'Repairs, parts, services, how-tos and straight answers — one search across Top Speed and the web, in plain words. Free to use, no account needed.',
      ctaText: 'Try Turbo Search', ctaUrl: 'https://turbo-ai-powered-search.vercel.app/',
      image: null, // renders the designed Pepper brand-mark tile
      video: null,
      doors: ['customer', 'pm', 'commercial'], // door-neutral ecosystem search promo — no prices, serves every door
      placements: ['home', 'footer', 'pulsestream-display'],
      layouts: ['card', 'footer-banner', 'leaderboard', 'mobile-banner', 'medium-rectangle'],
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 100, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'System seed (2026-12-18): migrated verbatim from the live Ads Library house creative "text-turbo-search" so the homepage offer slot is powered by Tops Updates with zero visual change on day one.',
      impressions: 0, clicks: 0, createdBy: 'system-seed', updatedBy: 'system-seed',
      createdAt: now(), updatedAt: now(),
    });
  }
  if (!tuDb.promos.some((p) => p.key === 'seed-diagnostic-99')) {
    tuDb.promos.push({
      id: 'seed-diagnostic-99', key: 'seed-diagnostic-99',
      title: '$99 diagnostic credit offer (system seed)',
      eyebrow: 'TOP SPEED OFFER', brand: 'TOP SPEED APPLIANCE',
      headline: '$99 Diagnostic — Credited Toward Your Repair',
      subline: 'Residential diagnostic $99, credited toward the $210 flat labor when you repair with us. 90-day parts + labor warranty. Mon–Fri 8am–7pm.',
      ctaText: 'Book Service', ctaUrl: 'https://topspeedserviceos.com/super-booking',
      image: { url: 'https://topspeedserviceos.com/graphic-services.jpg', alt: 'Top Speed appliance services', source: 'library' },
      video: null,
      doors: ['customer'], // RESIDENTIAL copy ($99 / $210) — customer door ONLY, never pm/commercial
      placements: ['home', 'footer', 'pulsestream-display', 'booking-confirmation', 'track-tech', 'get-apps', 'speedy-video-empty', 'speedy-video-shop', 'pdf-hub', 'flyer-twin'],
      layouts: ['card', 'footer-banner', 'leaderboard', 'mobile-banner', 'medium-rectangle'],
      surfaces: [],
      // Price-bearing copy never renders on the price-free Broward
      // surfaces or the vent-only Cleanout Vents surface (the same
      // audience discipline promos-embed.js applies fleet-wide).
      excludeSurfaces: ['browardapplianceservice.com', 'browardappliancepros.com', 'cleanoutvents.com'],
      cities: [], counties: [],
      priority: 90, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'System seed (2026-12-18): locked-facts house offer, added so footer/home rotation is provable on day one.',
      impressions: 0, clicks: 0, createdBy: 'system-seed', updatedBy: 'system-seed',
      createdAt: now(), updatedAt: now(),
    });
  }
}
seed();

// ---------------------------------------------------------------- logic
function inSchedule(p, at) {
  const t = at ? new Date(at).getTime() : Date.now();
  if (p.startsAt && new Date(p.startsAt).getTime() > t) return false;
  if (p.endsAt && new Date(p.endsAt).getTime() < t) return false;
  return true;
}

function surfaceOk(p, surface) {
  const s = String(surface || '').toLowerCase();
  if (!s) return true;
  if (Array.isArray(p.excludeSurfaces) && p.excludeSurfaces.some((x) => s.includes(String(x).toLowerCase()))) return false;
  if (Array.isArray(p.surfaces) && p.surfaces.length) return p.surfaces.some((x) => s.includes(String(x).toLowerCase()));
  return true;
}

function geoOk(p, city, county) {
  const wantCounty = county || tuCountyFor(city);
  if (Array.isArray(p.counties) && p.counties.length && wantCounty && !p.counties.includes(wantCounty)) return false;
  if (Array.isArray(p.cities) && p.cities.length && city) {
    const c = String(city).toLowerCase();
    const hit = p.cities.some((x) => { const v = String(x).toLowerCase(); const entry = ALL_CITIES.find((pc) => pc.name === x || pc.slug === x); return v === c || (entry && (entry.slug === c || entry.name.toLowerCase() === c)); });
    if (!hit) return false;
  }
  return true;
}

/** Surfaces where price-bearing copy never renders (the fleet
 * audience discipline promos-embed.js applies: price-free Broward
 * satellites + vent-only Cleanout Vents). Matrix inventory is
 * price/quote-led, so it serves nothing on these hosts; curated
 * non-price promos (e.g. the Turbo Search seed) still serve. */
const TU_PRICE_FREE_SURFACES = ['browardapplianceservice.com', 'browardappliancepros.com', 'cleanoutvents.com'];

/** Door for a serving request, from the surface (doors separated):
 * Connect Pro surfaces -> pm; commercial surfaces -> commercial;
 * everything else -> customer. */
export function tuDoorForSurface(surface) {
  const s = String(surface || '').toLowerCase();
  if (s.includes('connect-pro')) return 'pm';
  if (s.includes('appliancepro') || s.includes('commercial')) return 'commercial';
  return 'customer';
}

/** Doors (audiences) a promo may serve to. DOOR ISOLATION
 * (defect fix, 2026-12-18): the apps send an explicit ?door=
 * (Connect Pro = pm, Appliance Pro = commercial) and the feed MUST
 * honour it — previously the door param was ignored and every door
 * received the customer set, including residential $99/$210 copy.
 * A promo with no explicit doors is CUSTOMER-ONLY by default, so
 * residential copy can never leak into pm/commercial contexts;
 * matrix records carry their own door. */
export const TU_DOORS = ['customer', 'pm', 'commercial'];
export function tuDoorOf(p) {
  if (Array.isArray(p.doors) && p.doors.length) return p.doors.filter((d) => TU_DOORS.includes(d));
  if (p.door && TU_DOORS.includes(p.door)) return [p.door];
  return ['customer'];
}
export function tuEffectiveDoor({ door, surface } = {}) {
  const d = String(door || '').toLowerCase();
  return TU_DOORS.includes(d) ? d : tuDoorForSurface(surface);
}

function dayHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h);
}

/**
 * Ready inventory for a serving request (house channel only —
 * partner-format records are outbound stock, never served on house
 * placements while partners are 0). Geo preference: exact city,
 * then the city's county, then county records. The returned window
 * rotates deterministically by day so the whole matrix cycles
 * through slots over time. Records are materialized to promo shape;
 * counters live on the stored inventory record.
 */
export function tuInventoryServe({ placement, layout, city, county, surface, door } = {}) {
  const inv = tuDb.inventory;
  if (!inv || !inv.ads.length) return [];
  const s = String(surface || '').toLowerCase();
  if (TU_PRICE_FREE_SURFACES.some((x) => s.includes(x))) return [];
  const doorEff = tuEffectiveDoor({ door, surface });
  const wantCounty = county || tuCountyFor(city) || null;
  const citySlug = city ? String(city).toLowerCase() : null;
  const matches = inv.ads.filter((a) => {
    if (a.channel !== 'house') return false;
    if (a.door !== doorEff) return false;
    if (placement && !(a.placements || []).includes(placement)) return false;
    if (layout && a.layout !== layout) return false;
    return true;
  });
  const tier = (a) => {
    if (citySlug && a.geo.type === 'city' && a.geo.slug === citySlug) return 0;
    if (wantCounty && a.geo.type === 'county' && a.geo.name === wantCounty) return 1;
    if (wantCounty && a.geo.type === 'city' && a.geo.county === wantCounty) return 2;
    if (a.geo.type === 'county') return 3;
    return 4;
  };
  matches.sort((x, y) => (tier(x) - tier(y)) || String(x.id).localeCompare(String(y.id)));
  const topTier = matches.length ? tier(matches[0]) : 0;
  const pool = matches.filter((a) => tier(a) <= Math.max(topTier, 1));
  if (!pool.length) return [];
  /* When a city is specified, the rotation window always STARTS
   * inside that city's own tier — a city page demonstrably leads
   * with its own city-targeted ads every day, then rolls into the
   * county tier. Without a city, the window rotates over the pool. */
  const tier0Count = pool.filter((a) => tier(a) === 0).length;
  const hashBase = dayHash(new Date().toISOString().slice(0, 10) + '|' + (placement || '') + '|' + (layout || '') + '|' + (citySlug || wantCounty || ''));
  const offset = citySlug && tier0Count ? hashBase % tier0Count : hashBase % pool.length;
  const windowed = [];
  for (let i = 0; i < Math.min(12, pool.length); i++) windowed.push(pool[(offset + i) % pool.length]);
  return windowed.map((a) => ({
    id: a.id, key: a.id, title: 'Matrix — ' + a.headline + ' (' + a.geo.name + ')',
    eyebrow: a.eyebrow, brand: a.brand, headline: a.headline, subline: a.subline,
    ctaText: a.ctaText, ctaUrl: a.ctaUrl, image: a.image, video: null,
    placements: a.placements, layouts: [a.layout], surfaces: [], excludeSurfaces: [],
    cities: a.geo.type === 'city' ? [a.geo.name] : [], counties: [a.county],
    priority: 40, status: 'ready', startsAt: null, endsAt: null,
    seed: false, house: true, matrix: true, door: a.door, sources: a.sources, campaigns: tkCampaignsForAd(a),
    impressions: a.impressions, clicks: a.clicks,
    _inv: a,
  }));
}

/** Find a servable record by id — curated promos first, then matrix
 * inventory (returns the stored inventory record so counters and
 * destinations resolve). */
export function tuFindAd(id) {
  const promo = tuDb.promos.find((p) => p.id === id);
  if (promo) return promo;
  const inv = tuDb.inventory;
  if (inv && inv.ads) return inv.ads.find((a) => a.id === id) || null;
  return null;
}

/** Active, in-schedule promos for a placement (+ optional surface /
 * layout / city / county filters), priority-weighted rotation order
 * (highest priority first; ties rotate by id for determinism). */
export function tuActivePromos({ placement, surface, layout, city, county, door } = {}) {
  const effDoor = tuEffectiveDoor({ door, surface });
  const curated = tuDb.promos
    .filter((p) => p.status === 'active')
    .filter((p) => tuDoorOf(p).includes(effDoor))
    .filter((p) => !placement || (p.placements || []).includes(placement))
    .filter((p) => !layout || (p.layouts || []).includes(layout))
    .filter((p) => inSchedule(p))
    .filter((p) => surfaceOk(p, surface))
    .filter((p) => geoOk(p, city, county))
    .sort((a, b) => (b.priority - a.priority) || String(a.id).localeCompare(String(b.id)));
  /* Matrix inventory joins real serving requests only (a placement,
   * layout or city context) — unfiltered registry-style calls (e.g.
   * the FlyStream house feed) keep the curated set alone. Inventory
   * records already passed the knowledge DB honesty locks at build. */
  if (!placement && !layout && !city) return curated;
  const inv = tuInventoryServe({ placement, layout, city, county, surface, door: effDoor });
  const seen = new Set(curated.map((p) => p.id));
  return [...curated, ...inv.filter((a) => !seen.has(a.id))];
}

/** Public shape: absolute URLs, click routed through the counted
 * redirect, house label always present. */
export function tuPublic(p, { placement, surface } = {}) {
  const click = TU_API_ORIGIN + '/api/v1/tops-updates/click/' + encodeURIComponent(p.id)
    + '?placement=' + encodeURIComponent(placement || '')
    + (surface ? '&surface=' + encodeURIComponent(surface) : '');
  return {
    id: p.id, key: p.key, house: true, label: 'HOUSE PROMO — TOPS UPDATES',
    eyebrow: p.eyebrow || 'TOP SPEED OFFER', brand: p.brand || 'TOP SPEED',
    headline: p.headline, subline: p.subline || '',
    ctaText: p.ctaText || 'Learn More', ctaUrl: p.ctaUrl, clickUrl: click,
    image: p.image ? { url: p.image.url, alt: p.image.alt || p.headline } : null,
    video: p.video ? { url: p.video.url, poster: p.video.poster || null, aspect: p.video.aspect || '16:9' } : null,
    layouts: p.layouts || [], priority: p.priority, doors: tuDoorOf(p),
    ...(Array.isArray(p.campaigns) && p.campaigns.length ? { campaigns: p.campaigns } : {}),
  };
}

export function tuDestination(p) {
  const sep = p.ctaUrl.includes('?') ? '&' : '?';
  return p.ctaUrl + sep + 'utm_source=tops-updates&utm_medium=house-promo&utm_campaign=' + encodeURIComponent(p.key || p.id);
}

export { cuid as tuId, now as tuNow };
