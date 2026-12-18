/**
 * Tops Updates — Top Speed's OWN inner promotion system (Area 153).
 *
 * Ramone directives 2026-12-18: "Create a new inner promotion system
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
import { PUBLISHED_CITIES } from '../config/serviceAreas.js';

export const TU_API_ORIGIN = 'https://top-speed-service-os.vercel.app';
export const TU_ROTATE_SECONDS = 12;

/** City/county targeting source: the platform's own published-city
 * table (65 cities: Broward 31, Palm Beach 16, Miami-Dade 18). */
export const TU_CITIES = PUBLISHED_CITIES;
export const TU_COUNTIES = [...new Set(PUBLISHED_CITIES.map((c) => c.county))];
export const TU_CITY_COUNTY = {};
for (const c of PUBLISHED_CITIES) { TU_CITY_COUNTY[c.slug] = c.county; TU_CITY_COUNTY[c.name.toLowerCase()] = c.county; }
export function tuCountyFor(city) {
  if (!city) return null;
  return TU_CITY_COUNTY[String(city).toLowerCase()] || null;
}

/** Universal placement registry export (Ramone 2026-12-18 00:34 EST:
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
  targetingKeys: ['placement', 'surface', 'layout', 'city', 'county'],
  targeting: {
    cities: PUBLISHED_CITIES.map((c) => ({ name: c.name, slug: c.slug, county: c.county })),
    counties: TU_COUNTIES,
    surfaces: 'per-hostname include/exclude on each promo',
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
];

/* Registry placements in the shared shape: placement id + name +
 * surface classes + accepted layouts (with specs). */
TU_REGISTRY.placements = TU_PLACEMENTS.map((pl) => ({
  id: pl.id, name: pl.name, surface: pl.surface,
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
};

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
      placements: ['home', 'footer', 'pulsestream-display'],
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
    const hit = p.cities.some((x) => { const v = String(x).toLowerCase(); const entry = PUBLISHED_CITIES.find((pc) => pc.name === x || pc.slug === x); return v === c || (entry && (entry.slug === c || entry.name.toLowerCase() === c)); });
    if (!hit) return false;
  }
  return true;
}

/** Active, in-schedule promos for a placement (+ optional surface /
 * layout / city / county filters), priority-weighted rotation order
 * (highest priority first; ties rotate by id for determinism). */
export function tuActivePromos({ placement, surface, layout, city, county } = {}) {
  return tuDb.promos
    .filter((p) => p.status === 'active')
    .filter((p) => !placement || (p.placements || []).includes(placement))
    .filter((p) => !layout || (p.layouts || []).includes(layout))
    .filter((p) => inSchedule(p))
    .filter((p) => surfaceOk(p, surface))
    .filter((p) => geoOk(p, city, county))
    .sort((a, b) => (b.priority - a.priority) || String(a.id).localeCompare(String(b.id)));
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
    layouts: p.layouts || [], priority: p.priority,
  };
}

export function tuDestination(p) {
  const sep = p.ctaUrl.includes('?') ? '&' : '?';
  return p.ctaUrl + sep + 'utm_source=tops-updates&utm_medium=house-promo&utm_campaign=' + encodeURIComponent(p.key);
}

export { cuid as tuId, now as tuNow };
