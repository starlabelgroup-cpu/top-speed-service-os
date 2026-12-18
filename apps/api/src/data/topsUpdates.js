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
  name: 'Ad Updates — Inner Promotions', /* Snippet/publishing system renamed 'Ad Updates' by the Owner 2026-12-18 13:06 EST; Area 153 console name unchanged. */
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

// =============================================================
// FLYSTREAM PARTNER NETWORK — the partner-side deployment of the
// SAME ad structure (Phase 2, Ramone 2026-12-18 03:32 EST: "After
// the on partners sites everywhere same ad structure"). Phase 1
// put the standard layout set + the unique placements on OWNED
// surfaces (the All Access Network, TU_PLACEMENTS above). Phase 2
// packages the identical structure for PARTNER sites: the same
// layouts rendered by a partner embed kit, the same placement
// discipline (in-flow stages, labelled ads, never overlaying host
// content, fail-dark), door/context matching, and the FlyStream
// 70/30 revenue-share terms attached.
//
// HONEST STATE: partners live = 0. This section is STRUCTURE ONLY —
// the kit, the placement definitions, the terms and the gates. The
// approved-partner registry (TU_PARTNERS) is EMPTY, and the
// partner feed serves NOTHING until a partner is added there after
// EVERY publisher gate below is implemented and verified and
// Ramone approves that specific partner (publisher gate spec,
// workspace/ai-flystream-network/PUBLISHER-SDK-GATE-SPEC.md, also
// served at /api/v1/super-ads/ai-flystream/publisher-gates).
// Nothing here contacts, onboards or launches a partner.
// =============================================================

/** Partner inventory formats -> the embed stage layout that renders
 * them. Partner stock already exists in the matrix (9,180 records,
 * channel 'partner', placements ['partner-platforms']). */
export const TU_PARTNER_FORMAT_STAGES = {
  'partner-tile': 'card',
  'partner-embed': 'footer-banner',
  'realtor-rect': 'medium-rectangle',
};

/** The placement structure a partner site implements — the mirror
 * of the owned unique-placement set (TU_PLACEMENTS), expressed as
 * partner surface classes. Every placement: an in-flow stage the
 * host page owns, sized by the stage rules; the embed NEVER
 * injects, floats, overlays or pops up a slot the host did not
 * place. status: 'structure-ready' = format + stage + specs exist
 * in the kit today; 'registered' = definition only (no servable
 * format yet), with the reason recorded. */
export const TU_PARTNER_PLACEMENTS = [
  { id: 'partner-tile', name: 'Partner native tile', mirrors: 'home / speedy-video-shop (owned tile slots)', format: 'partner-tile', stage: 'card', spec: 'Hero 828x372 (max 100 KB) + logo 220w (max 50 KB) + headline <=25 + subheader <=70 + one CTA; stage height clamp(360px, 92vw, 480px) of slot width', rules: 'In-flow content slot on the partner page (home, article, listing or directory page). Labelled AD chip rendered by the embed.', status: 'structure-ready' },
  { id: 'partner-embed', name: 'Partner footer / stream embed', mirrors: 'footer (fleet footer stream)', format: 'partner-embed', stage: 'footer-banner', spec: 'Full-width slim banner placed by the host directly above its own page footer; 128px stage (150-160px on small screens); 12s rotation', rules: 'Host places the slot in its footer flow — the embed never inserts itself, never fixes/sticks, never overlays page content.', status: 'structure-ready' },
  { id: 'partner-rectangle', name: 'Partner display rectangle', mirrors: 'portal-side / pdf-hub (owned in-page rectangles)', format: 'realtor-rect', stage: 'medium-rectangle', spec: '300x250 class (fluid 336x280 stage), in-page', rules: 'In-flow sidebar or in-content slot the host reserves; fixed stage size so rotation never shifts host layout.', status: 'structure-ready' },
  { id: 'partner-confirmation', name: 'Partner confirmation / thank-you slot', mirrors: 'booking-confirmation (owned unique placement)', format: 'partner-tile', stage: 'card', spec: 'Same tile spec as partner-tile', rules: 'Renders ONLY inside the partner site\'s own post-action confirmation state (booked / ordered / submitted) — never on a form, never before the action completes. The embed watches for the slot to appear, exactly like the owned booking-confirmation slot.', status: 'structure-ready' },
  { id: 'partner-empty-state', name: 'Partner empty-state slot', mirrors: 'speedy-video-empty (owned unique placement)', format: 'partner-tile', stage: 'card', spec: 'Same tile spec as partner-tile', rules: 'Sits directly under the partner surface\'s own empty message (no results / empty cart / empty library). Never replaces or disguises the empty message itself.', status: 'structure-ready' },
  { id: 'partner-sidebar', name: 'Partner sidebar skyscraper', mirrors: 'portal-side (skyscraper)', format: null, stage: 'skyscraper', spec: '160x600 / 300x600 stage exists in the renderer', rules: 'REGISTERED ONLY: no partner-format inventory is built for the skyscraper stage yet, so the slot serves nothing until a partner format is added to the matrix. Definition + stage reserved.', status: 'registered' },
  { id: 'partner-video', name: 'Partner video slot', mirrors: 'pulsestream-video (owned video registry)', format: null, stage: 'video', spec: 'MP4 16:9 or 9:16, 6/15/30s (60s cap), muted autoplay, skippable after 5s, captions required, real media only', rules: 'REGISTERED ONLY: no partner video format or transcode/CDN pipeline is built (publisher gate spec lists video transcode/CDN/player as a pre-partner requirement). The slot definition is reserved; it renders nothing.', status: 'registered' },
  { id: 'partner-email-footer', name: 'Partner newsletter email footer', mirrors: 'email-footer (owned unique placement)', format: null, stage: 'template', spec: 'One clearly labelled line in the partner\'s own customer email footer: "Ad — Top Speed Appliance: $99 diagnostic credited toward your repair. Book: https://topspeedserviceos.com/super-booking" (door-matched variants supplied in the kit)', rules: 'REGISTERED ONLY: template placement, no embed. Supplied to an approved partner as kit text at onboarding; transactional clarity stays primary, exactly like the owned email-footer rule. Nothing is sent by Top Speed to partner lists, ever.', status: 'registered' },
];

/** Registry states per partner surface class. 'structure-ready' =
 * the kit + specs cover this class today (activation still gated);
 * 'registered' = definition recorded, kit/format work outstanding;
 * 'live' = a partner actually serves — NONE are live. */
export const TU_PARTNER_SURFACE_CLASSES = [
  { id: 'partner-website', name: 'Partner website (own domain)', state: 'structure-ready', placements: ['partner-tile', 'partner-embed', 'partner-rectangle', 'partner-confirmation', 'partner-empty-state', 'partner-sidebar'], note: 'Embed kit covers standard pages, confirmation states and empty states.' },
  { id: 'partner-directory', name: 'Partner directory / listing site', state: 'structure-ready', placements: ['partner-tile', 'partner-rectangle', 'partner-embed'], note: 'Tile + rectangle slots on listing/directory pages (the HOA/community and local-directory class).' },
  { id: 'partner-marketplace', name: 'Partner marketplace / community platform', state: 'structure-ready', placements: ['partner-tile', 'partner-embed', 'partner-empty-state'], note: 'Same embed kit; door/context set per placement by the host.' },
  { id: 'partner-video-channel', name: 'Partner video channel', state: 'registered', placements: ['partner-video'], note: 'Video format + transcode/CDN pipeline are pre-partner gate items — not built.' },
  { id: 'partner-newsletter', name: 'Partner newsletter / email list', state: 'registered', placements: ['partner-email-footer'], note: 'Template kit only, supplied at onboarding. Top Speed never sends to partner lists.' },
  { id: 'partner-signage', name: 'Partner signage / PulseStream displays', state: 'registered', placements: ['partner-video', 'partner-tile'], note: 'Offline signage cache is a publisher-gate item (spec) — not built; PulseStream house slots on OWNED displays are Area 133, not partner signage.' },
];

/** FlyStream partner terms, attached to the kit and the registry.
 * The 70/30 share is the network's adopted partner term (offered
 * in the Owner-approved 2026-12-17 partner outreach). Money never
 * moves on structure alone: payouts require a signed agreement,
 * verified domain/origin, Stripe settlement and audited payouts —
 * every publisher gate item implemented and verified first. */
export const TU_PARTNER_TERMS = {
  revenueShare: { partnerPercent: 70, topSpeedPercent: 30, label: '70/30 — 70% to the partner', basis: 'FlyStream partner revenue share, as offered in the Owner-approved partner outreach (2026-12-17). Applies to partner-attributable ad revenue under a signed partner agreement.' },
  accounting: 'Ad Share credits denominate partner value exchange day one (promotional credits, never cash — Area 138 rules). Cash settlement, when a signed agreement enables it, runs through Stripe with reconciliation before payout.',
  payoutGates: ['Signed partner agreement', 'Verified partner domain/origin', 'Stripe settlement configured', 'Verified viewability + fraud controls', 'Audited payout review (publisher acceptance gate 4)'],
  spend: 0, note: 'Terms are attached to the structure so a partner integrates against the real offer. No partner is approved, no revenue exists, and no payout is owed or promised while partners are 0.',
};

/** Pre-partner publisher gates (adopted spec, P-179 leg 3). The
 * partner feed enforces the registry half of this list today
 * (approved-partner keys only — the registry is empty); the rest
 * must be implemented and verified before the first partner is
 * added to TU_PARTNERS. Full spec: GET
 * /api/v1/super-ads/ai-flystream/publisher-gates. */
export const TU_PARTNER_GATES = [
  'Domain verification', 'Placement tokens', 'Origin checks', 'Signed requests',
  'Consent enforcement', 'Safe rendering', 'Viewability', 'Click redirect allowlist',
  'Rate limiting', 'Fraud detection',
  'Acceptance gate 4: Publisher SDK, signed events, consent, fraud controls, budget enforcement, verified attribution and audited payouts',
  'Ramone approves each specific partner before it is added to the registry',
];

/** Approved partner registry — EMPTY by design. A partner appears
 * here only after every gate above is implemented and verified
 * AND Ramone approves that partner. Entry shape:
 * { key, name, domain, status: 'approved', doors: ['customer'],
 *   agreement: '<reference>', addedAt: '<iso>' }. */
export const TU_PARTNERS = [];

export function tuPartnerByKey(key) {
  if (!key) return null;
  return TU_PARTNERS.find((p) => p.key === key && p.status === 'approved') || null;
}

/** The partner network object — served at
 * GET /tops-updates/partner-kit and summarised in the universal
 * registry. One structure, every partner surface class, honest
 * states throughout. */
export const TU_PARTNER_NETWORK = {
  id: 'flystream-partner-network',
  name: 'FlyStream Partner Network — All Access Partner Structure',
  area: 153,
  phase: 'Phase 2 — partner-side deployment of the owned All Access structure (Phase 1: owned surfaces)',
  kind: 'partner-ad-structure',
  state: 'structure-ready',
  partnersLive: 0,
  partners: [],
  embed: 'https://topspeedserviceos.com/tops-updates-partner-embed.js',
  kitPage: 'https://topspeedserviceos.com/partner-ad-kit',
  kitApi: '/api/v1/tops-updates/partner-kit',
  feed: '/api/v1/tops-updates/partner-feed',
  snippet: '<script async src="https://topspeedserviceos.com/tops-updates-partner-embed.js" data-partner="YOUR_PARTNER_KEY"></script>',
  slotExample: '<div data-ts-partner data-placement="partner-tile" data-door="customer" data-city="fort-lauderdale"></div>',
  rotateSeconds: TU_ROTATE_SECONDS,
  label: 'AD — TOP SPEED',
  rules: [
    'Slots are placed by the host in its own page flow — the embed never injects, floats, sticks, pops up or overlays host content.',
    'Every rendered ad carries the AD label and the Top Speed brand block; ads are never disguised as host content or organic results.',
    'Fixed stage sizes per placement — rotation never shifts host layout.',
    'Door/context matching: the host sets data-door (customer | pm | commercial) and data-city per slot; the feed honours them server-side — residential copy never serves into PM/commercial contexts.',
    'Fail dark: no approved partner key, no feed, no ads — the slot renders nothing and leaves no empty box.',
    'Clicks ride the counted Top Speed redirect (allowlisted destinations only); impressions/clicks are measurement, never billing proof.',
  ],
  placements: TU_PARTNER_PLACEMENTS,
  surfaceClasses: TU_PARTNER_SURFACE_CLASSES,
  terms: TU_PARTNER_TERMS,
  gates: TU_PARTNER_GATES,
  onboarding: [
    '1. Build your campaign/application in the Flywheel Advertiser Platform (/flywheel-ads) — drafts only.',
    '2. Office review: the Top Speed office approves the partner and the placements (Ad Partnerships, Area 149 tracks the relationship).',
    '3. Sign the partner agreement (carries the 70/30 FlyStream share) and verify your domain/origin.',
    '4. Receive your partner key and place the kit slots (this page is the spec).',
    '5. Go live only when every publisher gate item is verified for your integration — the feed serves nothing before that.',
  ],
  interconnect: {
    flywheel: 'Flywheel Advertiser Platform (Area 145) — partner applications/campaign drafts',
    adPartnerships: 'Ad Partnerships (Area 149) — partner relationship + inventory workspace',
    twoWay: 'Two-Way Marketing (Area 154) — outbound channel registry',
    delivery: 'AdStream OS (Area 139) delivery layer; partner events are recorded separately from house events',
    publisherGates: '/api/v1/super-ads/ai-flystream/publisher-gates',
  },
  honestState: 'Structure and kit are built and published. Partners live: 0. No partner site runs this embed, no partner has been contacted by this build, and nothing has been launched. Serving activates per partner only after the full publisher gate set is implemented and verified and Ramone approves that partner.',
};

/* The universal registry carries the partner network summary so
 * the Two-Way universal registry covers partner surface classes
 * through the same registry read. */
TU_REGISTRY.partnerNetwork = {
  id: TU_PARTNER_NETWORK.id, name: TU_PARTNER_NETWORK.name, state: TU_PARTNER_NETWORK.state,
  partnersLive: 0, embed: TU_PARTNER_NETWORK.embed, kit: TU_PARTNER_NETWORK.kitApi, kitPage: TU_PARTNER_NETWORK.kitPage,
  terms: TU_PARTNER_TERMS.revenueShare.label,
  placements: TU_PARTNER_PLACEMENTS.map((p) => ({ id: p.id, format: p.format, stage: p.stage, status: p.status })),
  surfaceClasses: TU_PARTNER_SURFACE_CLASSES.map((c) => ({ id: c.id, state: c.state })),
};

/** Partner-format inventory for an APPROVED partner request
 * (channel 'partner' records only — the outbound stock; house
 * records never serve on partner placements). Mirrors the house
 * serve discipline: door honoured, geo preference exact city ->
 * county, deterministic daily rotation window, capped at 12.
 * Called by the partner feed ONLY after tuPartnerByKey passes —
 * with the registry empty it is unreachable in production. */
export function tuPartnerInventoryServe({ format, city, county, door } = {}) {
  const inv = tuDb.inventory;
  if (!inv || !inv.ads.length) return [];
  const doorEff = TU_DOORS.includes(String(door || '').toLowerCase()) ? String(door).toLowerCase() : 'customer';
  const wantCounty = county || tuCountyFor(city) || null;
  const citySlug = city ? String(city).toLowerCase() : null;
  const matches = inv.ads.filter((a) => {
    if (a.channel !== 'partner') return false;
    if (a.door !== doorEff) return false;
    if (format && a.layout !== format) return false;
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
  const tier0Count = pool.filter((a) => tier(a) === 0).length;
  const hashBase = dayHash(new Date().toISOString().slice(0, 10) + '|partner|' + (format || '') + '|' + (citySlug || wantCounty || ''));
  const offset = citySlug && tier0Count ? hashBase % tier0Count : hashBase % pool.length;
  const windowed = [];
  for (let i = 0; i < Math.min(12, pool.length); i++) windowed.push(pool[(offset + i) % pool.length]);
  return windowed.map((a) => ({
    id: a.id, key: a.id, title: 'Partner matrix — ' + a.headline + ' (' + a.geo.name + ')',
    eyebrow: a.eyebrow, brand: a.brand, headline: a.headline, subline: a.subline,
    ctaText: a.ctaText, ctaUrl: a.ctaUrl, image: a.image, video: null,
    placements: ['partner-platforms'], layouts: [TU_PARTNER_FORMAT_STAGES[a.layout] || 'card'], format: a.layout,
    cities: a.geo.type === 'city' ? [a.geo.name] : [], counties: [a.county],
    priority: 40, status: 'ready-outbound', seed: false, house: false, matrix: true, door: a.door, sources: a.sources,
    impressions: a.impressions, clicks: a.clicks,
    _inv: a,
  }));
}

/** Public shape for partner serving: AD label (never the house
 * label), network attribution, clicks through the counted partner
 * redirect. */
export function tuPartnerPublic(p, { partner, placement } = {}) {
  const click = TU_API_ORIGIN + '/api/v1/tops-updates/partner-click/' + encodeURIComponent(p.id)
    + '?partner=' + encodeURIComponent(partner && partner.key ? partner.key : '')
    + '&placement=' + encodeURIComponent(placement || '');
  return {
    id: p.id, key: p.key, house: false, partner: true, network: 'flystream-partner-network',
    label: 'AD — TOP SPEED', eyebrow: p.eyebrow || 'TOP SPEED OFFER', brand: p.brand || 'TOP SPEED',
    headline: p.headline, subline: p.subline || '',
    ctaText: p.ctaText || 'Learn More', ctaUrl: p.ctaUrl, clickUrl: click,
    image: p.image ? { url: p.image.url, alt: p.image.alt || p.headline } : null,
    video: null, layouts: p.layouts || [], format: p.format || null, priority: p.priority, doors: [p.door],
  };
}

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
      headline: 'Turbo AI Search — Ask Anything',
      subline: 'Repairs, parts, services & straight answers in one search.',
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
      headline: 'The $99 that comes back',
      subline: 'Diagnostic credited toward your repair. Same-week service.',
      ctaText: 'Book Service', ctaUrl: 'https://topspeedserviceos.com/super-booking',
      image: { url: 'https://topspeedserviceos.com/graphic-services.jpg', alt: 'Top Speed appliance services', source: 'library' },
      video: null,
      doors: ['customer'], // RESIDENTIAL copy ($99 / $210) — customer door ONLY, never pm/commercial
      placements: ['home', 'footer', 'pulsestream-display', 'booking-confirmation', 'track-tech', 'get-apps', 'speedy-video-empty', 'speedy-video-shop', 'pdf-hub', 'flyer-twin'],
      layouts: ['card'],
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
  /* AD UPDATES PUBLISHED SET (Owner, 2026-12-18 13:07 EST: "Only
     these ads on platform" — the exact ads from his approved layout
     screenshots, and nothing else, stream on the platforms. Copy is
     verbatim from those approved designs; no invented ads. The
     generative matrix remains console inventory (see tuActivePromos)
     and does not join platform serving. */
  const AU_CTA_BOOK = 'https://topspeedserviceos.com/super-booking';
  const auSeeds = [
    {
      id: 'au-fridge-down', key: 'au-fridge-down',
      title: 'Ad Updates — Fridge down? Food down. (leaderboard)',
      eyebrow: 'TOP SPEED OFFER', brand: 'TOP SPEED APPLIANCE',
      headline: 'Fridge down? Food down.',
      subline: 'Book in 60 seconds — (844) 460-7038',
      ctaText: 'Book Now', ctaUrl: AU_CTA_BOOK,
      image: { url: 'https://topspeedserviceos.com/visual-fridge-not-cooling.jpg', alt: 'Refrigerator repair', source: 'library' },
      video: null,
      doors: ['customer', 'pm', 'commercial'],
      placements: ['home', 'footer', 'pulsestream-display'],
      layouts: ['leaderboard'],
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 95, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates set (2026-12-18): approved leaderboard creative, verbatim from the Owner layout screenshots.',
    },
    {
      id: 'au-pair-deals', key: 'au-pair-deals',
      title: 'Ad Updates — Washer & dryer pair deals (mobile banner)',
      eyebrow: 'TOP SPEED OFFER', brand: 'TOP SPEED APPLIANCE',
      headline: 'Washer & dryer pair deals',
      subline: '',
      ctaText: 'See Offers', ctaUrl: 'https://topspeedserviceos.com/offers',
      image: { url: 'https://topspeedserviceos.com/visual-washer-dryer.jpg', alt: 'Washer and dryer pair', source: 'library' },
      video: null,
      doors: ['customer', 'pm', 'commercial'],
      placements: ['home', 'footer', 'pulsestream-display'],
      layouts: ['mobile-banner'],
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 85, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates set (2026-12-18): approved mobile-banner creative, verbatim from the Owner layout screenshots.',
    },
    {
      id: 'au-pm-rectangle', key: 'au-pm-rectangle',
      title: 'Ad Updates — Property Managers (medium rectangle, PM door)',
      eyebrow: 'PROPERTY MANAGERS', brand: 'TOP SPEED APPLIANCE',
      headline: '$45 diagnostic for PMs',
      subline: '$185 flat labor · portfolio dashboard',
      ctaText: 'Connect Pro', ctaUrl: 'https://topspeedserviceos.com/connect-pro',
      image: { url: 'https://topspeedserviceos.com/graphic-commercial.jpg', alt: 'Property manager appliance service', source: 'library' },
      video: null,
      doors: ['pm'],
      placements: ['home', 'portal-side', 'pulsestream-display', 'appliance-express'],
      layouts: ['medium-rectangle'],
      surfaces: [], excludeSurfaces: ['browardapplianceservice.com', 'browardappliancepros.com', 'cleanoutvents.com'], cities: [], counties: [],
      priority: 95, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates set (2026-12-18): approved PM medium-rectangle creative, PM door ONLY (adopted $45/$185 PM rate card).',
    },
    {
      id: 'au-video-spot', key: 'au-video-spot',
      title: 'Ad Updates — Top Speed video spot (PulseStream video slot)',
      eyebrow: 'TOP SPEED OFFER', brand: 'TOP SPEED APPLIANCE',
      headline: 'Top Speed video spot',
      subline: 'Click-through to booking',
      ctaText: 'Book Service', ctaUrl: AU_CTA_BOOK,
      image: { url: 'https://topspeedserviceos.com/visual-hero.jpg', alt: 'Top Speed appliance repair', source: 'library' },
      video: null,
      doors: ['customer', 'pm', 'commercial'],
      placements: ['pulsestream-video'],
      layouts: ['video'],
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 95, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates set (2026-12-18): approved video-slot composition from the Owner screenshots. No MP4 exists in the library yet, so the slot renders the approved spot composition as an image slide in the 16:9 stage until a real video file is added (video.url stays null — nothing invented).',
    },
  ];
  for (const a of auSeeds) {
    if (!tuDb.promos.some((p) => p.key === a.key)) {
      tuDb.promos.push({ ...a, impressions: 0, clicks: 0, createdBy: 'system-seed', updatedBy: 'system-seed', createdAt: now(), updatedAt: now() });
    }
  }
  /* AD UPDATES EXPANSION SET (Owner, 2026-12-18: 15:52 EST "Create
     more ad updates promoting customer platforms and apps and
     business products" · 15:54 EST advertiser-recruitment set for the
     Flywheel + Ad Share networks · 15:57 EST definitive inventory —
     app AND web-portal ads per customer platform · 15:59 + 16:00 EST
     EXCLUSIONS: NO ads for Appliance Manager, Top Speed Field Pro,
     Network Pro, Top Speed FieldOS or Turbo Vault — staff/provider/
     internal surfaces carry no promos, app or portal). Same design
     language as the approved six (embed renders every creative from
     this data: dark charcoal cards, thin light outlines, red emblem
     band, red CTAs, HOUSE PROMO label). The original six stay;
     this set JOINS their rotation at lower priorities. Door
     discipline holds: PM creative serves the pm door only,
     commercial the commercial door only, residential default
     customer. Every CTA deep-links to the promoted surface's OWN
     working page (app ads -> the Get Apps page; portal ads -> the
     portal itself). Locked facts only — no invented prices, reviews,
     counts or urgency; commercial copy carries NO prices (written
     quote only); partner ads are framed PARTNER PROMO. */
  const TS = 'https://topspeedserviceos.com';
  const ALL_LAYOUTS = ['card', 'leaderboard', 'mobile-banner', 'medium-rectangle', 'footer-banner'];
  const au2Seeds = [
    // ---- Customer platforms — WEB PORTAL ads (land on the portal) ----
    {
      id: 'au-plat-connect', key: 'au-plat-connect',
      title: 'Ad Updates — Appliance Connect (web portal)',
      eyebrow: 'APPLIANCE CONNECT', brand: 'TOP SPEED APPLIANCE',
      headline: 'Your home, in one place',
      subline: 'Appliance Connect: your appliance registry, bookings & records.',
      ctaText: 'Open Connect', ctaUrl: TS + '/connect',
      image: null, video: null,
      doors: ['customer'],
      placements: ['home', 'footer', 'pulsestream-display'],
      layouts: ALL_LAYOUTS,
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 78, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates expansion (2026-12-18): customer platform portal ad — Appliance Connect.',
    },
    {
      id: 'au-plat-connect-pro', key: 'au-plat-connect-pro',
      title: 'Ad Updates — Appliance Connect Pro (web portal, PM door)',
      eyebrow: 'APPLIANCE CONNECT PRO', brand: 'TOP SPEED APPLIANCE',
      headline: 'Every unit, one dashboard',
      subline: 'Connect Pro: bookings, records & billing for your whole portfolio.',
      ctaText: 'Open Connect Pro', ctaUrl: TS + '/connect-pro',
      image: null, video: null,
      doors: ['pm'],
      placements: ['home', 'footer', 'pulsestream-display'],
      layouts: ALL_LAYOUTS,
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 78, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates expansion (2026-12-18): PM platform portal ad — Appliance Connect Pro, PM door ONLY.',
    },
    {
      id: 'au-plat-appliance-pro', key: 'au-plat-appliance-pro',
      title: 'Ad Updates — Appliance Pro (web portal, commercial door)',
      eyebrow: 'APPLIANCE PRO', brand: 'TOP SPEED APPLIANCE',
      headline: 'Commercial, handled',
      subline: 'Appliance Pro: commercial accounts, written quotes before work.',
      ctaText: 'Open Appliance Pro', ctaUrl: TS + '/appliance-pro',
      image: null, video: null,
      doors: ['commercial'],
      placements: ['home', 'footer', 'pulsestream-display'],
      layouts: ALL_LAYOUTS,
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 78, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates expansion (2026-12-18): commercial platform portal ad — Appliance Pro, commercial door ONLY, no prices (written quote only).',
    },
    {
      id: 'au-plat-x', key: 'au-plat-x',
      title: 'Ad Updates — Appliance X (web portal)',
      eyebrow: 'APPLIANCE X', brand: 'TOP SPEED APPLIANCE',
      headline: 'Every record, kept',
      subline: 'Appliance X keeps your appliance records, warranties & history.',
      ctaText: 'Open Appliance X', ctaUrl: TS + '/appliance-x',
      image: null, video: null,
      doors: ['customer'],
      placements: ['home', 'footer', 'pulsestream-display'],
      layouts: ALL_LAYOUTS,
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 78, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates expansion (2026-12-18): customer platform portal ad — Appliance X.',
    },
    {
      id: 'au-plat-fix', key: 'au-plat-fix',
      title: 'Ad Updates — Appliance Fix (web portal)',
      eyebrow: 'APPLIANCE FIX', brand: 'TOP SPEED APPLIANCE',
      headline: 'Answers first, free',
      subline: 'Appliance Fix: answers first — a tech only when you need one.',
      ctaText: 'Try Appliance Fix', ctaUrl: TS + '/appliance-fix',
      image: null, video: null,
      doors: ['customer'],
      placements: ['home', 'footer', 'pulsestream-display'],
      layouts: ALL_LAYOUTS,
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 78, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates expansion (2026-12-18): customer platform portal ad — Appliance Fix.',
    },
    {
      id: 'au-plat-speedy-video', key: 'au-plat-speedy-video',
      title: 'Ad Updates — Speedy Video (web portal)',
      eyebrow: 'SPEEDY VIDEO', brand: 'TOP SPEED APPLIANCE',
      headline: 'Watch it get fixed',
      subline: 'Speedy Video: real Top Speed repairs & how-tos on video.',
      ctaText: 'Watch Speedy Video', ctaUrl: TS + '/speedy-video',
      image: null, video: null,
      doors: ['customer'],
      placements: ['home', 'footer', 'pulsestream-display', 'speedy-video-shop', 'speedy-video-empty'],
      layouts: ALL_LAYOUTS,
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 78, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates expansion (2026-12-18): customer platform portal ad — Speedy Video.',
    },
    {
      id: 'au-plat-360', key: 'au-plat-360',
      title: 'Ad Updates — Top Speed 360 (web portal)',
      eyebrow: 'TOP SPEED 360', brand: 'TOP SPEED APPLIANCE',
      headline: 'See Top Speed in 360',
      subline: 'Top Speed 360: our media OS — tours, stories & the full view.',
      ctaText: 'Enter 360', ctaUrl: TS + '/top-speed-360',
      image: null, video: null,
      doors: ['customer'],
      placements: ['home', 'footer', 'pulsestream-display'],
      layouts: ALL_LAYOUTS,
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 78, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates expansion (2026-12-18): customer platform portal ad — Top Speed 360.',
    },
    {
      id: 'au-plat-intelligence', key: 'au-plat-intelligence',
      title: 'Ad Updates — Appliance Intelligence (web portal)',
      eyebrow: 'APPLIANCE INTELLIGENCE', brand: 'TOP SPEED APPLIANCE',
      headline: 'Know before it breaks',
      subline: 'Appliance Intelligence: smart insight on every appliance you own.',
      ctaText: 'See Intelligence', ctaUrl: TS + '/appliance-intelligence',
      image: null, video: null,
      doors: ['customer'],
      placements: ['home', 'footer', 'pulsestream-display'],
      layouts: ALL_LAYOUTS,
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 78, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates expansion (2026-12-18): customer platform portal ad — Appliance Intelligence.',
    },
    {
      id: 'au-plat-pepper-lists', key: 'au-plat-pepper-lists',
      title: 'Ad Updates — Pepper Lists (partner promo, web portal)',
      eyebrow: 'PARTNER PROMO', brand: 'PEPPER LISTS',
      headline: 'Buy & sell locally',
      subline: 'Pepper Lists, our partner marketplace — list it, sell it, local.',
      ctaText: 'Visit Pepper Lists', ctaUrl: TS + '/pepper-lists',
      image: null, video: null,
      doors: ['customer'],
      placements: ['home', 'footer', 'pulsestream-display'],
      layouts: ALL_LAYOUTS,
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 70, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates expansion (2026-12-18): PARTNER promo — Pepper Lists is an independent partner (own surface rules); this is a clearly-framed partner placement on Top Speed surfaces, landing on its flagship promo page.',
    },
    // ---- Customer platforms — APP ads (land on the Get Apps page) ----
    {
      id: 'au-app-connect', key: 'au-app-connect',
      title: 'Ad Updates — Appliance Connect (app)',
      eyebrow: 'APPLIANCE CONNECT APP', brand: 'TOP SPEED APPLIANCE',
      headline: 'Get the Connect app',
      subline: 'Book repairs, track your tech and pay — right from your phone.',
      ctaText: 'Get the App', ctaUrl: TS + '/app-download',
      image: null, video: null,
      doors: ['customer'],
      placements: ['get-apps', 'home', 'footer', 'pulsestream-display'],
      layouts: ALL_LAYOUTS,
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 76, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates expansion (2026-12-18): customer app ad — Appliance Connect app, lands on Get Apps.',
    },
    {
      id: 'au-app-connect-pro', key: 'au-app-connect-pro',
      title: 'Ad Updates — Appliance Connect Pro (app, PM door)',
      eyebrow: 'CONNECT PRO APP', brand: 'TOP SPEED APPLIANCE',
      headline: 'Your portfolio, in pocket',
      subline: 'The Connect Pro app: approve, track and manage every property.',
      ctaText: 'Get the App', ctaUrl: TS + '/app-download',
      image: null, video: null,
      doors: ['pm'],
      placements: ['get-apps', 'home', 'footer', 'pulsestream-display'],
      layouts: ALL_LAYOUTS,
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 76, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates expansion (2026-12-18): PM app ad — Connect Pro app, PM door ONLY, lands on Get Apps.',
    },
    {
      id: 'au-app-appliance-pro', key: 'au-app-appliance-pro',
      title: 'Ad Updates — Appliance Pro (app, commercial door)',
      eyebrow: 'APPLIANCE PRO APP', brand: 'TOP SPEED APPLIANCE',
      headline: 'Pro service, in the app',
      subline: 'The Appliance Pro app for commercial accounts & service requests.',
      ctaText: 'Get the App', ctaUrl: TS + '/app-download',
      image: null, video: null,
      doors: ['commercial'],
      placements: ['get-apps', 'home', 'footer', 'pulsestream-display'],
      layouts: ALL_LAYOUTS,
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 76, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates expansion (2026-12-18): commercial app ad — Appliance Pro app, commercial door ONLY, lands on Get Apps.',
    },
    {
      id: 'au-app-x', key: 'au-app-x',
      title: 'Ad Updates — Appliance X (app)',
      eyebrow: 'APPLIANCE X APP', brand: 'TOP SPEED APPLIANCE',
      headline: 'Records in your pocket',
      subline: 'The Appliance X app: your appliance records, anywhere you go.',
      ctaText: 'Get the App', ctaUrl: TS + '/app-download',
      image: null, video: null,
      doors: ['customer'],
      placements: ['get-apps', 'home', 'footer', 'pulsestream-display'],
      layouts: ALL_LAYOUTS,
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 76, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates expansion (2026-12-18): customer app ad — Appliance X app, lands on Get Apps.',
    },
    {
      id: 'au-app-fix', key: 'au-app-fix',
      title: 'Ad Updates — Appliance Fix (app)',
      eyebrow: 'APPLIANCE FIX APP', brand: 'TOP SPEED APPLIANCE',
      headline: 'Answers in the app',
      subline: 'The Appliance Fix app: quick answers before you ever book.',
      ctaText: 'Get the App', ctaUrl: TS + '/app-download',
      image: null, video: null,
      doors: ['customer'],
      placements: ['get-apps', 'home', 'footer', 'pulsestream-display'],
      layouts: ALL_LAYOUTS,
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 76, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates expansion (2026-12-18): customer app ad — Appliance Fix app, lands on Get Apps.',
    },
    {
      id: 'au-app-speedy-video', key: 'au-app-speedy-video',
      title: 'Ad Updates — Speedy Video (app)',
      eyebrow: 'SPEEDY VIDEO APP', brand: 'TOP SPEED APPLIANCE',
      headline: 'Repairs on video, free',
      subline: 'The Speedy Video app: watch real repairs before you book.',
      ctaText: 'Get the App', ctaUrl: TS + '/app-download',
      image: null, video: null,
      doors: ['customer'],
      placements: ['get-apps', 'home', 'footer', 'pulsestream-display'],
      layouts: ALL_LAYOUTS,
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 76, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates expansion (2026-12-18): customer app ad — Speedy Video app, lands on Get Apps.',
    },
    {
      id: 'au-app-360', key: 'au-app-360',
      title: 'Ad Updates — Top Speed 360 (app)',
      eyebrow: 'TOP SPEED 360 APP', brand: 'TOP SPEED APPLIANCE',
      headline: '360, in the app',
      subline: 'The Top Speed 360 app: immersive tours & media on your phone.',
      ctaText: 'Get the App', ctaUrl: TS + '/app-download',
      image: null, video: null,
      doors: ['customer'],
      placements: ['get-apps', 'home', 'footer', 'pulsestream-display'],
      layouts: ALL_LAYOUTS,
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 76, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates expansion (2026-12-18): customer app ad — Top Speed 360 app, lands on Get Apps.',
    },
    {
      id: 'au-app-intelligence', key: 'au-app-intelligence',
      title: 'Ad Updates — Appliance Intelligence (app)',
      eyebrow: 'INTELLIGENCE APP', brand: 'TOP SPEED APPLIANCE',
      headline: 'Smart alerts, in app',
      subline: 'The Appliance Intelligence app: insight on your appliances.',
      ctaText: 'Get the App', ctaUrl: TS + '/app-download',
      image: null, video: null,
      doors: ['customer'],
      placements: ['get-apps', 'home', 'footer', 'pulsestream-display'],
      layouts: ALL_LAYOUTS,
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 76, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates expansion (2026-12-18): customer app ad — Appliance Intelligence app, lands on Get Apps.',
    },
    {
      id: 'au-app-pepper-lists', key: 'au-app-pepper-lists',
      title: 'Ad Updates — Pepper Lists (partner promo, web app)',
      eyebrow: 'PARTNER PROMO', brand: 'PEPPER LISTS',
      headline: 'Pepper Lists, anywhere',
      subline: 'Our partner marketplace — no install, it runs in your browser.',
      ctaText: 'Open Pepper Lists', ctaUrl: TS + '/pepper-lists',
      image: null, video: null,
      doors: ['customer'],
      placements: ['get-apps', 'home', 'footer', 'pulsestream-display'],
      layouts: ALL_LAYOUTS,
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 70, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates expansion (2026-12-18): PARTNER promo — Pepper Lists is web-only (no native app exists), so its app-version ad honestly promotes the web app and lands on its own page, NOT the Get Apps page.',
    },
    // ---- Business products & services (customer door) ----
    {
      id: 'au-svc-fridge', key: 'au-svc-fridge',
      title: 'Ad Updates — Refrigerator repair (service)',
      eyebrow: 'REFRIGERATOR REPAIR', brand: 'TOP SPEED APPLIANCE',
      headline: 'Fridge not cooling?',
      subline: 'Refrigerator repair by Top Speed techs — book in 60 seconds.',
      ctaText: 'Book Repair', ctaUrl: TS + '/refrigerator-repair',
      image: { url: TS + '/visual-fridge-not-cooling.jpg', alt: 'Refrigerator repair', source: 'library' },
      video: null,
      doors: ['customer'],
      placements: ['home', 'footer', 'pulsestream-display', 'booking-confirmation', 'track-tech'],
      layouts: ALL_LAYOUTS,
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 74, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates expansion (2026-12-18): business product ad — refrigerator repair service.',
    },
    {
      id: 'au-svc-washer', key: 'au-svc-washer',
      title: 'Ad Updates — Washer repair (service)',
      eyebrow: 'WASHER REPAIR', brand: 'TOP SPEED APPLIANCE',
      headline: 'Washer stopped cold?',
      subline: 'Washer repair, all major brands — Mon–Fri 8am–7pm.',
      ctaText: 'Book Repair', ctaUrl: TS + '/washer-repair',
      image: { url: TS + '/visual-washer-dryer.jpg', alt: 'Washer repair', source: 'library' },
      video: null,
      doors: ['customer'],
      placements: ['home', 'footer', 'pulsestream-display', 'booking-confirmation', 'track-tech'],
      layouts: ALL_LAYOUTS,
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 74, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates expansion (2026-12-18): business product ad — washer repair service.',
    },
    {
      id: 'au-svc-dryer', key: 'au-svc-dryer',
      title: 'Ad Updates — Dryer repair (service)',
      eyebrow: 'DRYER REPAIR', brand: 'TOP SPEED APPLIANCE',
      headline: 'Dryer not heating?',
      subline: 'Dryer repair by Top Speed — book online in 60 seconds.',
      ctaText: 'Book Repair', ctaUrl: TS + '/dryer-repair',
      image: { url: TS + '/visual-dryer.jpg', alt: 'Dryer repair', source: 'library' },
      video: null,
      doors: ['customer'],
      placements: ['home', 'footer', 'pulsestream-display', 'booking-confirmation', 'track-tech'],
      layouts: ALL_LAYOUTS,
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 74, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates expansion (2026-12-18): business product ad — dryer repair service.',
    },
    {
      id: 'au-svc-oven', key: 'au-svc-oven',
      title: 'Ad Updates — Oven & range repair (service)',
      eyebrow: 'OVEN & RANGE REPAIR', brand: 'TOP SPEED APPLIANCE',
      headline: 'Oven out of service?',
      subline: 'Oven & range repair by Top Speed techs. Book in 60 seconds.',
      ctaText: 'Book Repair', ctaUrl: TS + '/oven-stove-repair',
      image: { url: TS + '/visual-oven.jpg', alt: 'Oven repair', source: 'library' },
      video: null,
      doors: ['customer'],
      placements: ['home', 'footer', 'pulsestream-display', 'booking-confirmation', 'track-tech'],
      layouts: ALL_LAYOUTS,
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 74, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates expansion (2026-12-18): business product ad — oven & range repair service.',
    },
    {
      id: 'au-svc-dishwasher', key: 'au-svc-dishwasher',
      title: 'Ad Updates — Dishwasher repair (service)',
      eyebrow: 'DISHWASHER REPAIR', brand: 'TOP SPEED APPLIANCE',
      headline: 'Dishwasher down?',
      subline: 'Dishwasher repair, all major brands — book in 60 seconds.',
      ctaText: 'Book Repair', ctaUrl: TS + '/dishwasher-repair',
      image: { url: TS + '/visual-dishwasher.jpg', alt: 'Dishwasher repair', source: 'library' },
      video: null,
      doors: ['customer'],
      placements: ['home', 'footer', 'pulsestream-display', 'booking-confirmation', 'track-tech'],
      layouts: ALL_LAYOUTS,
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 74, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates expansion (2026-12-18): business product ad — dishwasher repair service.',
    },
    {
      id: 'au-svc-installation', key: 'au-svc-installation',
      title: 'Ad Updates — Appliance installation (service)',
      eyebrow: 'APPLIANCE INSTALLATION', brand: 'TOP SPEED APPLIANCE',
      headline: 'New appliance going in?',
      subline: 'Professional appliance installation by the Top Speed team.',
      ctaText: 'Book Installation', ctaUrl: TS + '/listings/services/appliance-installation',
      image: { url: TS + '/visual-installation.jpg', alt: 'Appliance installation', source: 'library' },
      video: null,
      doors: ['customer'],
      placements: ['home', 'footer', 'pulsestream-display', 'booking-confirmation', 'track-tech'],
      layouts: ALL_LAYOUTS,
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 74, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates expansion (2026-12-18): business product ad — appliance installation. No install price stated (the $150 figure is unverified — never published).',
    },
    {
      id: 'au-svc-delivery', key: 'au-svc-delivery',
      title: 'Ad Updates — Appliance delivery (service)',
      eyebrow: 'APPLIANCE DELIVERY', brand: 'TOP SPEED APPLIANCE',
      headline: 'Delivered to your door',
      subline: 'Appliance delivery across Broward, Palm Beach & Miami-Dade.',
      ctaText: 'Book Delivery', ctaUrl: 'https://www.topspeedappliance.net/appliance-delivery-fort-lauderdale',
      image: null, video: null,
      doors: ['customer'],
      placements: ['home', 'footer', 'pulsestream-display', 'booking-confirmation', 'track-tech'],
      layouts: ALL_LAYOUTS,
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 74, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates expansion (2026-12-18): business product ad — appliance delivery. The flagship has no delivery page; the CTA lands on the service\'s own working page (.net appliance-delivery service page, verified 200).',
    },
    {
      id: 'au-svc-everywhere', key: 'au-svc-everywhere',
      title: 'Ad Updates — Top Speed Everywhere (program)',
      eyebrow: 'TOP SPEED EVERYWHERE', brand: 'TOP SPEED APPLIANCE',
      headline: 'Top Speed, everywhere',
      subline: 'One program: repairs, installs & delivery across the tri-county.',
      ctaText: 'See Everywhere', ctaUrl: TS + '/everywhere',
      image: null, video: null,
      doors: ['customer', 'pm', 'commercial'],
      placements: ['home', 'footer', 'pulsestream-display'],
      layouts: ALL_LAYOUTS,
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 72, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates expansion (2026-12-18): business product ad — the Everywhere program. No prices (door-neutral program copy).',
    },
    {
      id: 'au-partner-vents', key: 'au-partner-vents',
      title: 'Ad Updates — Cleanout Vents (partner promo)',
      eyebrow: 'PARTNER — DRYER VENTS', brand: 'CLEANOUT VENTS',
      headline: 'Dryer vent cleaning',
      subline: 'By Cleanout Vents, our vent partner — call 954-931-7997.',
      ctaText: 'Visit Cleanout Vents', ctaUrl: 'https://cleanoutvents.com',
      image: null, video: null,
      doors: ['customer'],
      placements: ['home', 'footer', 'pulsestream-display'],
      layouts: ALL_LAYOUTS,
      surfaces: [], excludeSurfaces: ['cleanoutvents.com'], cities: [], counties: [],
      priority: 70, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates expansion (2026-12-18): PARTNER promo — Cleanout Vents (registered vendor partner). NO vent price anywhere (vent-safe rule); Speedy routes vent work to 954-931-7997 and this ad does the same. Never serves on the vent surface itself.',
    },
    // ---- Advertiser recruitment — Flywheel + Ad Share (business audiences) ----
    {
      id: 'au-adv-flywheel', key: 'au-adv-flywheel',
      title: 'Ad Updates — Join Flywheel (advertiser recruitment)',
      eyebrow: 'FOR ADVERTISERS', brand: 'TOP SPEED APPLIANCE',
      headline: 'Your ads, everywhere',
      subline: 'Advertise on the Flywheel network — platforms, apps & city pages.',
      ctaText: 'Join Flywheel', ctaUrl: TS + '/flywheel-ads',
      image: null, video: null,
      doors: ['customer', 'pm', 'commercial'],
      placements: ['home', 'footer', 'pulsestream-display'],
      layouts: ['card', 'leaderboard', 'medium-rectangle', 'footer-banner'],
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 58, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates advertiser set (2026-12-18): recruitment ad for the Flywheel advertiser platform. Sells the mechanism only — no invented earnings, reach counts or advertiser numbers. Priority sits below the customer six and it never enters the booking-confirmation slot.',
    },
    {
      id: 'au-adv-adshare', key: 'au-adv-adshare',
      title: 'Ad Updates — Join Ad Share (advertiser recruitment)',
      eyebrow: 'AD SHARE NETWORK', brand: 'TOP SPEED APPLIANCE',
      headline: 'Partners keep 70%',
      subline: 'Join Ad Share: stream Top Speed ads — partners keep 70%.',
      ctaText: 'Join Ad Share', ctaUrl: TS + '/ad-partnerships',
      image: null, video: null,
      doors: ['customer', 'pm', 'commercial'],
      placements: ['home', 'footer', 'pulsestream-display'],
      layouts: ['card', 'leaderboard', 'medium-rectangle', 'footer-banner'],
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 58, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates advertiser set (2026-12-18): recruitment ad for the Ad Share network. The 70% is the adopted FlyStream partner share (70/30 to the partner); Ad Share value moves in promotional credits, never cash — full terms on the join surface.',
    },
    {
      id: 'au-adv-partner', key: 'au-adv-partner',
      title: 'Ad Updates — FlyStream partner kit (advertiser recruitment)',
      eyebrow: 'FLYSTREAM PARTNERS', brand: 'TOP SPEED APPLIANCE',
      headline: 'Stream ads, earn share',
      subline: 'Put FlyStream placements on your site — 70/30 to partners.',
      ctaText: 'Get the Partner Kit', ctaUrl: TS + '/partner-ad-kit',
      image: null, video: null,
      doors: ['customer', 'pm', 'commercial'],
      placements: ['home', 'footer', 'pulsestream-display'],
      layouts: ['card', 'leaderboard', 'medium-rectangle', 'footer-banner'],
      surfaces: [], excludeSurfaces: [], cities: [], counties: [],
      priority: 58, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates advertiser set (2026-12-18): recruitment ad landing on the FlyStream Partner Ad Kit (the real join/spec surface). 70/30 is the adopted partner share term.',
    },
  ];
  for (const a of au2Seeds) {
    if (!tuDb.promos.some((p) => p.key === a.key)) {
      tuDb.promos.push({ ...a, impressions: 0, clicks: 0, createdBy: 'system-seed', updatedBy: 'system-seed', createdAt: now(), updatedAt: now() });
    }
  }
  // ---- CocoCane — SEPARATE BUSINESS set (Owner one-word directive
  // "CocoCane", 2026-12-18 17:12 EST; APR-20261218-034 / PT-656).
  // CocoCane (Coconut + Sugarcane Juice Co., Coconut Creek FL) is the
  // Owner's separate juice business — NOT a Top Speed service. Its
  // creatives carry CocoCane's own branding (brand COCOCANE -> the
  // embed's deep-green tu-coco treatment; never the red Top Speed
  // emblem). Prices are the Owner's own published book (his v4 edit
  // of the CocoCane Juice Shop space; the same book as the FreshRoute
  // catalog seed). NO stock or availability claims anywhere — stock
  // is hand-entered and unverified. SURFACE GATE: surfaces
  // ['cococane'] means these serve ONLY where the surface hostname
  // contains "cococane". No such surface carries this embed today
  // (FreshRoute's site has no Ad Updates embed; the flagship
  // /cococane-site page runs the FlyOS rotation embed, a different
  // system; the Juice Shop itself is an unshared in-app preview
  // space) — so the set is REGISTRY-READY, streams nowhere yet, and
  // can never enter Top Speed booking paths. LANDING: the CocoCane
  // Juice Shop web experience; no public CocoCane domain is live and
  // the space has no public address, so ctaUrl points at the
  // flagship's live CocoCane page as the public reference — repoint
  // when the Owner publishes the shop or buys a domain.
  const COCO = TS + '/cococane-site';
  // CocoCane Express (Owner directive 2026-12-18 17:13 EST): the
  // express order-ahead front door, live on FreshRoute — CocoCane's
  // own ecosystem — at /express/. Its creative lands there.
  const COCO_EXPRESS = 'https://freshroute-three.vercel.app/express/';
  const au3Seeds = [
    {
      id: 'au-coco-shop', key: 'au-coco-shop',
      title: 'Ad Updates — CocoCane Juice Shop (separate business set)',
      eyebrow: 'COCONUT + SUGARCANE JUICE CO.', brand: 'COCOCANE',
      headline: 'Fresh-pressed & pure',
      subline: 'Coconut water, sugarcane juice & fresh coconuts — Coconut Creek, FL.',
      ctaText: 'Visit CocoCane', ctaUrl: COCO,
      image: { url: 'https://top-speed-service-os.vercel.app/api/v1/app/platform-images/cococane-juice.webp', alt: 'CocoCane coconut and sugarcane juice', source: 'library' },
      video: null,
      doors: ['customer'],
      placements: ['home', 'footer', 'pulsestream-display'],
      layouts: ALL_LAYOUTS,
      surfaces: ['cococane'], excludeSurfaces: [], cities: [], counties: [],
      priority: 68, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates CocoCane set (2026-12-18): the shop itself. Separate business (Coconut + Sugarcane Juice Co.); CocoCane colours via the embed tu-coco treatment. Surface-gated to cococane hostnames — registry-ready, streams nowhere yet. No stock claims.',
    },
    {
      id: 'au-coco-coconut-water', key: 'au-coco-coconut-water',
      title: 'Ad Updates — CocoCane bottled coconut water (separate business set)',
      eyebrow: 'BOTTLED COCONUT WATER', brand: 'COCOCANE',
      headline: 'Coconut water, bottled',
      subline: '12 oz $5 · half gallon $15 · gallon $30 — fresh coconut water.',
      ctaText: 'Shop CocoCane', ctaUrl: COCO,
      image: null, video: null,
      doors: ['customer'],
      placements: ['home', 'footer', 'pulsestream-display'],
      layouts: ALL_LAYOUTS,
      surfaces: ['cococane'], excludeSurfaces: [], cities: [], counties: [],
      priority: 68, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates CocoCane set (2026-12-18): bottled coconut water at the Owner published prices ($5/$15/$30 by size — his v4 Juice Shop space edit; FreshRoute catalog book). No stock or availability claim.',
    },
    {
      id: 'au-coco-cane-juice', key: 'au-coco-cane-juice',
      title: 'Ad Updates — CocoCane bottled sugarcane juice (separate business set)',
      eyebrow: 'BOTTLED SUGARCANE JUICE', brand: 'COCOCANE',
      headline: 'Sugarcane juice, bottled',
      subline: '12 oz $5 · half gallon $15 · gallon $30 — fresh-pressed cane juice.',
      ctaText: 'Shop CocoCane', ctaUrl: COCO,
      image: null, video: null,
      doors: ['customer'],
      placements: ['home', 'footer', 'pulsestream-display'],
      layouts: ALL_LAYOUTS,
      surfaces: ['cococane'], excludeSurfaces: [], cities: [], counties: [],
      priority: 68, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates CocoCane set (2026-12-18): bottled sugarcane juice at the Owner published prices ($5/$15/$30 by size). No stock or availability claim.',
    },
    {
      id: 'au-coco-whole', key: 'au-coco-whole',
      title: 'Ad Updates — CocoCane whole coconuts (separate business set)',
      eyebrow: 'WHOLE COCONUTS', brand: 'COCOCANE',
      headline: 'Whole coconuts, by size',
      subline: 'Fresh whole $2–$4 each · dry coconuts $2–$3 each, priced by size.',
      ctaText: 'See the Coconuts', ctaUrl: COCO,
      image: null, video: null,
      doors: ['customer'],
      placements: ['home', 'footer', 'pulsestream-display'],
      layouts: ALL_LAYOUTS,
      surfaces: ['cococane'], excludeSurfaces: [], cities: [], counties: [],
      priority: 68, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates CocoCane set (2026-12-18): whole coconuts priced by size (fresh $2–$4, dry $2–$3 — the Owner published book; inquiry-only in his catalog). No stock or availability claim, no bulk-delivery mention.',
    },
    {
      id: 'au-coco-sticks-meat', key: 'au-coco-sticks-meat',
      title: 'Ad Updates — CocoCane cane sticks & coconut meat (separate business set)',
      eyebrow: 'CANE STICKS & COCONUT MEAT', brand: 'COCOCANE',
      headline: 'Sticks & coconut meat',
      subline: 'Sugarcane stick bundles $7 · coconut meat by the container $7.',
      ctaText: 'Shop CocoCane', ctaUrl: COCO,
      image: null, video: null,
      doors: ['customer'],
      placements: ['home', 'footer', 'pulsestream-display'],
      layouts: ALL_LAYOUTS,
      surfaces: ['cococane'], excludeSurfaces: [], cities: [], counties: [],
      priority: 68, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates CocoCane set (2026-12-18): sugarcane sticks ($7/bundle) and coconut meat ($7/container) at the Owner published prices. No stock or availability claim.',
    },
    {
      id: 'au-coco-express', key: 'au-coco-express',
      title: 'Ad Updates — CocoCane Express order-ahead (separate business set)',
      eyebrow: 'COCOCANE EXPRESS', brand: 'COCOCANE',
      headline: 'Order ahead, skip the wait',
      subline: 'Coconut water & cane juice for pickup or delivery — the desk confirms every request.',
      ctaText: 'Order on Express', ctaUrl: COCO_EXPRESS,
      image: { url: 'https://top-speed-service-os.vercel.app/api/v1/app/platform-images/cococane-juice.webp', alt: 'CocoCane coconut and sugarcane juice', source: 'library' },
      video: null,
      doors: ['customer'],
      placements: ['home', 'footer', 'pulsestream-display'],
      layouts: ALL_LAYOUTS,
      surfaces: ['cococane'], excludeSurfaces: [], cities: [], counties: [],
      priority: 68, status: 'active', startsAt: null, endsAt: null,
      seed: true, house: true, flywheelDraftId: null,
      seedNote: 'Ad Updates CocoCane set (2026-12-18): CocoCane Express, the order-ahead front door live on FreshRoute at /express/ (Owner directive 17:13 EST). Separate business; CocoCane colours via the embed tu-coco treatment. Lands on the Express page itself. Surface-gated to cococane hostnames like the rest of the set — registry-ready. No prices in copy, no stock or availability claim.',
    },
  ];
  for (const a of au3Seeds) {
    if (!tuDb.promos.some((p) => p.key === a.key)) {
      tuDb.promos.push({ ...a, impressions: 0, clicks: 0, createdBy: 'system-seed', updatedBy: 'system-seed', createdAt: now(), updatedAt: now() });
    }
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
  /* AD UPDATES PLATFORM SET (Owner, 2026-12-18 13:07 EST: "Only
   * these ads on platform"): platform serving returns the curated
   * Ad Updates set ALONE. The generative matrix (33,255 records)
   * remains library/console inventory — it no longer joins platform
   * serving. Reversible: restore the tuInventoryServe join below
   * this note to return the matrix to rotation. */
  return curated;
}

/** Public shape: absolute URLs, click routed through the counted
 * redirect, house label always present. */
export function tuPublic(p, { placement, surface } = {}) {
  const click = TU_API_ORIGIN + '/api/v1/tops-updates/click/' + encodeURIComponent(p.id)
    + '?placement=' + encodeURIComponent(placement || '')
    + (surface ? '&surface=' + encodeURIComponent(surface) : '');
  return {
    id: p.id, key: p.key, house: true, label: 'HOUSE PROMO — AD UPDATES',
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
