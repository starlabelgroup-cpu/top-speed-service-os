/**
 * Tops Library — the Super Advanced Library for the Tops Updates ad
 * platform (Area 153). Owner directive 2026-12-18 00:54 EST: "Create
 * everything with muse agent super advanced library and business and
 * create generative knowledge database. No cheap stuff."
 *
 * Two halves:
 *  1. CREATIVE LIBRARY — every Top Speed creative asset catalogued
 *     with metadata (kind, sizes, doors/audiences, usage rights,
 *     version, provenance, classification). Sources: the flagship
 *     business image library, the logo suite marks (design sources),
 *     the Fly Book print pieces (Area 147), the Media Kit placement
 *     specs (Area 144) and the Ads Library service heroes.
 *  2. BUSINESS LIBRARY — the locked facts that are the ONLY copy
 *     sources the ad platform may use: the real service catalog, the
 *     adopted rate card per door, the adopted offers (diagnostic
 *     credit, referral economics, review credit), brand facts
 *     (hours, phone, warranty, slogan, booking doors) and the full
 *     104-city municipal database (config/serviceAreas.js).
 *
 * IMAGES RULE (the Owner 2026-12-18 00:54 EST: "Do not add my images in
 * ads."): the Owner's OWN images — personal photos and anything he
 * uploads to chat — are NEVER ad creative. Classification model:
 *   business-creative  designed business creative (brand graphics,
 *                      logo suite, Fly Book / Media Kit artwork,
 *                      designed service graphics) — AD-ELIGIBLE.
 *   personal-excluded  the Owner's personal photos / chat uploads —
 *                      never catalogued as creative, never eligible.
 *   unclassified       staff uploads / pasted URLs — NOT eligible
 *                      until a staff member classifies them as
 *                      business-creative with the attestation that
 *                      the asset is designed business creative and
 *                      not a personal photo.
 * The generator (data/topsKnowledge.js) draws imagery ONLY from
 * ad-eligible business creative. This module never ingests chat
 * uploads or personal media — there is no import path for them.
 */
import { ALL_CITIES, PUBLISHED_CITIES, DATABASE_ONLY_CITIES, CITY_DB_SOURCES } from '../config/serviceAreas.js';
import { FLY_BOOK_PIECES } from './flyBook.js';
import { MK_CATALOG } from './mediaKit.js';
import { AD_CREATIVE_SEEDS } from './adCreativeSeeds.js';

export const TL_RULE_IMAGES = 'Owner directive 2026-12-18: "Do not add my images in ads." Only designed Top Speed BUSINESS creative is ad-eligible. Personal photos and chat uploads are excluded by default and are never ingested as creative.';

export const TL_CLASSIFICATIONS = ['business-creative', 'personal-excluded', 'unclassified'];
export function tlAdEligible(asset) {
  return !!asset && asset.classification === 'business-creative' && asset.adEligible === true;
}

// ------------------------------------------------------------------
// Creative library
// ------------------------------------------------------------------
const BIZ = { classification: 'business-creative', adEligible: true };

export const TL_PLATFORM_IMAGES = [
  { id: 'flag', name: 'Top Speed flag', url: 'https://topspeedserviceos.com/flag.jpg', kind: 'brand-graphic', sizes: ['500x558'], doors: ['customer', 'pm', 'commercial'], audiences: ['all'], rights: 'Top Speed owned brand graphic', version: '1.0', provenance: 'Flagship business creative library (apps/web root)' },
  { id: 'banner-hero', name: 'Hero banner (web)', url: 'https://topspeedserviceos.com/banner-hero-web.jpg', kind: 'brand-graphic', sizes: ['web hero'], doors: ['customer'], audiences: ['homeowners'], rights: 'Top Speed owned brand graphic', version: '1.0', provenance: 'Flagship business creative library (apps/web root)' },
  { id: 'banner-journey', name: 'Journey banner (web)', url: 'https://topspeedserviceos.com/banner-journey-web.jpg', kind: 'brand-graphic', sizes: ['web banner'], doors: ['customer'], audiences: ['homeowners'], rights: 'Top Speed owned brand graphic', version: '1.0', provenance: 'Flagship business creative library (apps/web root)' },
  { id: 'logo-header', name: 'Top Speed logo (header)', url: 'https://topspeedserviceos.com/logo-header.jpg', kind: 'logo', sizes: ['header'], doors: ['customer', 'pm', 'commercial'], audiences: ['all'], rights: 'Top Speed owned logo', version: '1.0', provenance: 'Flagship business creative library (apps/web root)' },
  { id: 'graphic-services', name: 'Services graphic', url: 'https://topspeedserviceos.com/graphic-services.jpg', kind: 'service-graphic', sizes: ['1600x900'], doors: ['customer', 'pm'], audiences: ['homeowners', 'property-managers'], rights: 'Top Speed owned designed graphic', version: '1.0', provenance: 'Flagship business creative library — designed services collage ($99 diagnostic panel), audited 2026-12-18: designed business creative, no personal imagery' },
  { id: 'graphic-commercial', name: 'Commercial graphic', url: 'https://topspeedserviceos.com/graphic-commercial.jpg', kind: 'service-graphic', sizes: ['1600x900'], doors: ['commercial'], audiences: ['commercial'], rights: 'Top Speed owned designed graphic', version: '1.0', provenance: 'Flagship business creative library — designed commercial services graphic' },
  { id: 'graphic-gettopspeed', name: 'Get Top Speed graphic', url: 'https://topspeedserviceos.com/graphic-gettopspeed.jpg', kind: 'service-graphic', sizes: ['1600x900'], doors: ['customer'], audiences: ['homeowners'], rights: 'Top Speed owned designed graphic', version: '1.0', provenance: 'Flagship business creative library — designed graphic with real repair photography panels' },
  { id: 'refer-earn', name: 'Refer & Earn creative (Ads Library)', url: 'https://top-speed-service-os.vercel.app/api/v1/ads-os/img/display-refer-earn-rewards-landscape.jpg', kind: 'offer-graphic', sizes: ['landscape'], doors: ['customer'], audiences: ['homeowners'], rights: 'Top Speed owned designed graphic', version: '1.0', provenance: 'Ads Library designed creative (API-served, CORP cross-origin)' },
].map((a) => ({ ...a, ...BIZ, served: true }));

/** Logo suite marks (26) — design sources in the suite folder; an
 * exported render is required before one can serve in an ad, so they
 * catalogue as business creative but served:false. */
const LOGO_SUITE_MARKS = ['Appliance Connect', 'Appliance Connect Pro', 'Appliance Pro', 'Field Pro', 'Network Pro', 'Appliance Plug', 'BookPOS', 'Top Speed 360 (master)', 'Engage Overdrive TV', 'Speedy Video', 'Appliance Master', 'Appliance Pro TV', 'Smart Home TV', 'Top Speed 360 TV', 'Top Speed Local TV', 'Overdrive Appliance TV', 'Appliance Marketplace TV', 'Appliance Intelligence', 'Appliance Man', 'Appliance Fix', 'Appliance X', 'InterConnect OS', 'Speed Home', 'FlyStream', 'PulseStream', 'Pepper Lists'];
export const TL_LOGO_SUITE = LOGO_SUITE_MARKS.map((name, i) => ({
  id: 'logo-suite-' + (i + 1), name: name + ' logo (suite)', url: null, kind: 'logo',
  sizes: ['1024 icon', 'lockup', 'dark lockup'], doors: ['customer', 'pm', 'commercial'], audiences: ['all'],
  rights: 'Top Speed owned logo suite mark', version: '1.0',
  provenance: 'Logo suite 2026-12-17 (~/workspace/logo-suite-2026-12-17) — SVG master + PNG renders; export a render to serve',
  ...BIZ, served: false,
}));

export const TL_FLYBOOK = FLY_BOOK_PIECES.map((p) => ({
  id: 'flybook-' + p.id.toLowerCase(), name: 'Fly Book ' + p.id + ' — ' + p.name, url: p.png, pdf: p.pdf,
  kind: 'print-creative', sizes: [p.size], doors: [String(p.door || '').toLowerCase().includes('property') ? 'pm' : String(p.door || '').toLowerCase().includes('commercial') ? 'commercial' : 'customer'],
  audiences: [p.audience || p.door], rights: 'Top Speed owned print creative — ' + p.status, version: '1.0',
  provenance: 'Fly Book (Area 147) registered piece ' + p.id + ', play ' + p.play + ', facts: ' + p.facts,
  ...BIZ, served: true,
}));

export const TL_SERVICE_HEROES = AD_CREATIVE_SEEDS.filter((s) => s.kind === 'IMAGE').map((s) => ({
  id: 'hero-' + s.key, name: s.title, url: null, assetRef: s.key, kind: 'service-hero',
  sizes: s.formats || [], doors: ['customer'], audiences: ['homeowners'], service: s.serviceTag || null,
  rights: 'Top Speed designed service creative (Pepper visual service module)', version: '1.0',
  provenance: 'Ads Library creative seeds (data/adCreativeSeeds.js) — designed creative, assetKind MODULE',
  ...BIZ, served: false,
}));

export const TL_MEDIAKIT_PLACEMENTS = (MK_CATALOG.placements || []).map((p) => ({
  id: 'mediakit-' + p.id, name: 'Media Kit placement — ' + p.name, url: null, kind: 'placement-spec',
  sizes: [p.spec], doors: ['customer', 'pm', 'commercial'], audiences: ['advertisers'],
  rights: 'Placement spec — PROPOSED rate $' + p.proposedMonthly + '/mo (not adopted)', version: '1.0',
  provenance: 'Media Kit (Area 144) placement catalog — ' + p.surface + ' · ' + p.channel,
  classification: 'business-creative', adEligible: false, served: false,
}));

export const TL_CREATIVE_ASSETS = [...TL_PLATFORM_IMAGES, ...TL_LOGO_SUITE, ...TL_FLYBOOK, ...TL_SERVICE_HEROES, ...TL_MEDIAKIT_PLACEMENTS];
export const TL_ASSET_BY_ID = {};
for (const a of TL_CREATIVE_ASSETS) TL_ASSET_BY_ID[a.id] = a;
/** Imagery the generator/serving may actually use: eligible + served + has a URL. */
export const TL_SERVABLE_IMAGES = TL_CREATIVE_ASSETS.filter((a) => tlAdEligible(a) && a.served && a.url);

// ------------------------------------------------------------------
// Business library — the ONLY copy sources for generation
// ------------------------------------------------------------------
export const TL_SERVICES = [
  { id: 'svc:refrigerator', name: 'Refrigerator', short: 'Refrigerator', headlineForm: 'Refrigerator Repair', symptom: 'Not Cooling', doors: ['customer', 'pm', 'commercial'] },
  { id: 'svc:washer', name: 'Washer', short: 'Washer', headlineForm: 'Washer Repair', symptom: 'Leaking', doors: ['customer', 'pm', 'commercial'] },
  { id: 'svc:dryer', name: 'Dryer', short: 'Dryer', headlineForm: 'Dryer Repair', symptom: 'Not Heating', doors: ['customer', 'pm', 'commercial'] },
  { id: 'svc:oven-range', name: 'Oven & Range', short: 'Oven & Range', headlineForm: 'Oven & Range Repair', symptom: 'Not Heating', doors: ['customer', 'pm', 'commercial'] },
  { id: 'svc:dishwasher', name: 'Dishwasher', short: 'Dishwasher', headlineForm: 'Dishwasher Repair', symptom: null, doors: ['customer', 'pm', 'commercial'] },
  { id: 'svc:freezer-ice-maker', name: 'Freezer & Ice Maker', short: 'Ice Maker', headlineForm: 'Ice Maker Repair', symptom: null, doors: ['customer', 'pm', 'commercial'] },
  { id: 'svc:microwave', name: 'Microwave', short: 'Microwave', headlineForm: 'Microwave Repair', symptom: null, doors: ['customer', 'pm', 'commercial'] },
  { id: 'svc:garbage-disposal', name: 'Garbage Disposal', short: 'Disposal', headlineForm: 'Disposal Repair', symptom: null, doors: ['customer', 'pm', 'commercial'] },
  { id: 'svc:installation', name: 'Appliance Installation', short: 'Installation', headlineForm: 'Appliance Installation', symptom: null, doors: ['customer', 'pm', 'commercial'] },
];

export const TL_RATE_CARDS = {
  customer: { id: 'rate:residential', door: 'customer', label: 'Residential rate card (adopted)', diagnostic: 99, diagnosticCredited: true, flatLabor: 210, parts: 'separate', warranty: '90-day parts + labor warranty', hours: 'Mon–Fri 8am–7pm', source: 'Adopted rate card — MEMORY.md pricing + Media Kit audience sheet (Area 144)' },
  pm: { id: 'rate:pm', door: 'pm', label: 'Property-manager rate card (adopted)', diagnostic: 45, diagnosticCredited: false, flatLabor: 185, parts: 'separate', warranty: '90-day parts + labor warranty', hours: 'Mon–Fri 8am–7pm', source: 'Adopted PM rate card — MEMORY.md pricing + Media Kit audience sheet (Area 144)' },
  commercial: { id: 'rate:commercial', door: 'commercial', label: 'Commercial — written quote only', diagnostic: null, flatLabor: null, parts: 'per written quote', warranty: 'per written quote', hours: 'Mon–Fri 8am–7pm', publicPrices: false, source: 'Commercial is quote-only in public (internal $210/$410 never published) — MEMORY.md pricing' },
};

export const TL_OFFERS = [
  { id: 'offer:diagnostic', door: 'customer', name: 'Diagnostic credit', line: '$99 diagnostic, credited toward your repair', detail: 'Residential diagnostic $99 collected at booking, credited toward the approved repair ($210 flat labor, parts separate).', ctaText: 'Book Service', ctaUrl: 'https://topspeedserviceos.com/super-booking', source: 'House promotions registry (data/promotions.js promo-diagnostic) + adopted rate card' },
  { id: 'offer:referral', door: 'customer', name: 'Referral rewards', line: 'Refer a friend — you both save $25', detail: 'Referred friend gets $25 off their first repair; referrer earns $25 per completed referral, $35 each at 5–9, $50 each at 10+, $100 bonus at 10 referrals, $250 bonus at 25. Credits expire 12 months after issue. No monthly cap has been set, so none is stated.', ctaText: 'Start Referring', ctaUrl: 'https://www.appliancereferral.com/appliance-referral', source: 'Referral program approved 2026-11-12 (data/promotions.js promo-referral)' },
  { id: 'offer:review-credit', door: 'customer', name: 'Review credit', line: 'Get a $25 credit for your review', detail: 'Customers who had a repair with us earn a $25 credit toward their next service for a platform review. This is a credit offer — never a review claim, rating or testimonial.', ctaText: 'Open the App', ctaUrl: 'https://topspeedserviceos.com/app', source: 'House promotions registry (data/promotions.js promo-review-credit)' },
  { id: 'offer:pm-rate', door: 'pm', name: 'PM rate card', line: '$45 diagnostic · $185 flat labor', detail: 'Property-manager diagnostic $45 and flat labor $185, parts separate, 90-day parts + labor warranty, portfolio dashboard in Appliance Connect Pro.', ctaText: 'Connect Pro', ctaUrl: 'https://topspeedserviceos.com/connect-pro', source: 'Adopted PM rate card (rate:pm)' },
  { id: 'offer:quote', door: 'commercial', name: 'Written quote', line: 'Written quote before any work', detail: 'Commercial appliance service is quoted in writing before work begins. No commercial prices are published — ever.', ctaText: 'Request a Quote', ctaUrl: 'https://topspeedserviceos.com/appliance-pro', source: 'Commercial quote-only rule (rate:commercial)' },
];

export const TL_BRAND = {
  id: 'brand:top-speed', name: 'Top Speed Appliance', slogan: 'The Faster, The Better.',
  phone: '(844) 460-7038', hours: 'Mon–Fri 8am–7pm',
  doors: {
    customer: { name: 'Appliance Connect (customers)', url: 'https://topspeedserviceos.com/super-booking' },
    pm: { name: 'Appliance Connect Pro (property managers)', url: 'https://topspeedserviceos.com/connect-pro' },
    commercial: { name: 'Appliance Pro (commercial)', url: 'https://topspeedserviceos.com/appliance-pro' },
  },
  source: 'Locked business facts — MEMORY.md + Media Kit audience sheet (Area 144)',
};

/** Every fact the knowledge DB may draw from, as one queryable list. */
export const TL_FACTS = [
  ...TL_SERVICES.map((s) => ({ id: s.id, kind: 'service', door: 'all', text: s.name, record: s })),
  ...Object.values(TL_RATE_CARDS).map((r) => ({ id: r.id, kind: 'rate-card', door: r.door, text: r.label, record: r })),
  ...TL_OFFERS.map((o) => ({ id: o.id, kind: 'offer', door: o.door, text: o.line, record: o })),
  { id: TL_BRAND.id, kind: 'brand', door: 'all', text: TL_BRAND.name + ' — ' + TL_BRAND.slogan, record: TL_BRAND },
  ...ALL_CITIES.map((c) => ({ id: 'city:' + c.slug, kind: 'city', door: 'all', text: c.name + ' (' + c.county + ')' + (c.hasPage ? '' : ' — database-only, no landing page'), record: c })),
];
export const TL_FACT_BY_ID = {};
for (const f of TL_FACTS) TL_FACT_BY_ID[f.id] = f;

export function tlLibrarySummary() {
  return {
    creativeAssets: TL_CREATIVE_ASSETS.length,
    byKind: TL_CREATIVE_ASSETS.reduce((m, a) => { m[a.kind] = (m[a.kind] || 0) + 1; return m; }, {}),
    adEligible: TL_CREATIVE_ASSETS.filter(tlAdEligible).length,
    servableImages: TL_SERVABLE_IMAGES.length,
    services: TL_SERVICES.length,
    offers: TL_OFFERS.length,
    rateCards: Object.keys(TL_RATE_CARDS).length,
    cities: { total: ALL_CITIES.length, published: PUBLISHED_CITIES.length, databaseOnly: DATABASE_ONLY_CITIES.length },
    citySources: CITY_DB_SOURCES,
    imagesRule: TL_RULE_IMAGES,
  };
}

export function tlSearchLibrary(q, { kind, door, eligibleOnly } = {}) {
  const needle = String(q || '').toLowerCase();
  return TL_CREATIVE_ASSETS.filter((a) => {
    if (kind && a.kind !== kind) return false;
    if (door && !(a.doors || []).includes(door)) return false;
    if (eligibleOnly && !tlAdEligible(a)) return false;
    if (!needle) return true;
    return (a.name + ' ' + a.kind + ' ' + (a.provenance || '') + ' ' + (a.audiences || []).join(' ')).toLowerCase().includes(needle);
  });
}

export function tlSearchFacts(q, { kind, door } = {}) {
  const needle = String(q || '').toLowerCase();
  return TL_FACTS.filter((f) => {
    if (kind && f.kind !== kind) return false;
    if (door && f.door !== 'all' && f.door !== door) return false;
    if (!needle) return true;
    return (f.id + ' ' + f.text).toLowerCase().includes(needle);
  });
}
