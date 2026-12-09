// ─── Top Speed Everywhere registry (PT-395, 2026-12-08) ────────────
// Static registry data for the Everywhere network, ported from the
// Top Speed Everywhere Master Codex 52 package (read as reference,
// never run): the network.py workspace vocabulary (record kinds,
// public/business sets, states), the blueprint's Advertising OS
// module list and AdGrid tiers, and the Part I campaign simulator
// defaults. Everything priced in the package is ILLUSTRATIVE and is
// carried here only as labeled specification — the locked price book
// ($99 diagnostic credited toward the repair / $210 flat labor;
// property managers $45 call + $185 labor) governs every real price,
// and no package figure is used in any computation or customer copy.

export const EVERYWHERE_NOTE =
  'Top Speed Everywhere (PT-395): the owned advertising network layer. Nothing publishes without staff approval, no channel spends from here, and every customer-facing placement is labeled Sponsored. The network rate card below is Ramone-approved advertiser/publisher pricing for advertising services; the package’s repair-side examples and performance figures stay illustrative, and the locked repair price book governs every repair price. Its two-part advertising model is named Ad Share (Ramone, 2026-12-08): Part 1 — partners advertising on Top Speed platforms; Part 2 — Top Speed advertising on partner platforms and setups, served through the partner embed kit and tracked back into the Service OS (PT-396).';

// ─── Ad Share — the two-part model (PT-396) ────────────────────────
// Named by Ramone 2026-12-08 21:56 EST (final name, by option tap;
// it supersedes the "Shared Advertising" wording used minutes
// earlier). Part 1 is the PT-395 inbound network organised under
// this name; Part 2 is the outbound build: Top Speed campaigns on
// partner surfaces via the embed kit (the package's FlyCast
// pattern). Display naming only — no route, model or behaviour in
// Part 1 changed when the name landed.
export const EVERYWHERE_AD_SHARE = {
  name: 'Ad Share',
  namedBy: 'Ramone',
  namedAt: '2026-12-08',
  part1: {
    title: 'Part 1 — Partners advertising on Top Speed platforms',
    note: 'Inbound: external businesses and publishers onboard as partners, submit placements, pass staff moderation, and publish to the owned Pulse surfaces (PulseTalk, PulseSearch, PulseReserve, PulseMap, FlyWall via FLY). Each placement carries its rate-card record from the approved card. Nothing bills from here.',
  },
  part2: {
    title: 'Part 2 — Top Speed advertising on partner platforms',
    note: 'Outbound / reciprocal: Top Speed campaigns run on partner surfaces and setups — their websites, apps, screens, portals and receipts — through the partner embed kit. Partners place the embed themselves; this system only serves approved live campaigns and tracks the results back. Campaign copy is booking-first and price-book only. An embed with no approved live campaign for that partner serves an honest empty state, never filler.',
  },
};

// Ad Share campaign lifecycle (Part 2): draft → approved (staff) →
// placed → live → ended; cancelled is reachable from any non-final
// state. The embed serves a campaign only in `live`.
export const EVERYWHERE_CAMPAIGN_STATES = ['draft', 'approved', 'placed', 'live', 'ended', 'cancelled'];
export const EVERYWHERE_CAMPAIGN_TRANSITIONS = {
  draft: ['approved', 'cancelled'],
  approved: ['placed', 'live', 'cancelled'],
  placed: ['live', 'ended', 'cancelled'],
  live: ['ended', 'cancelled'],
  ended: [],
  cancelled: [],
};

// Per-partner placement lifecycle (Part 2): a placement is created
// in draft, the partner places the embed (placed), staff confirm it
// live, and it ends. The embed serves only `live` placements of
// `live` campaigns for APPROVED partners.
export const EVERYWHERE_PARTNER_PLACEMENT_STATES = ['draft', 'placed', 'live', 'ended', 'cancelled'];
export const EVERYWHERE_PARTNER_PLACEMENT_TRANSITIONS = {
  draft: ['placed', 'cancelled'],
  placed: ['live', 'ended', 'cancelled'],
  live: ['ended', 'cancelled'],
  ended: [],
  cancelled: [],
};

// Partner surface types for Part 2 placements. web is served by the
// embed kit directly; screen / receipt / portal placements are
// records whose QR / link resolves through the tracked go-route.
export const EVERYWHERE_SURFACE_TYPES = [
  { id: 'web', name: 'Web embed', note: 'The partner pastes the embed kit snippet (iframe) into their own site or app. The embed serves only approved live campaigns for that partner.' },
  { id: 'screen', name: 'Screen', note: 'An in-store or lobby screen setup. Recorded with its destination; the QR resolves through the tracked go-route.' },
  { id: 'receipt', name: 'Receipt', note: 'A printed receipt or invoice setup. The QR resolves through the tracked go-route into the booking attribution contract.' },
  { id: 'portal', name: 'Portal', note: 'A resident / tenant / guest portal setup. The link or embed resolves through the same tracked routes.' },
];

// Campaign copy guard (Part 2): Top Speed offer copy is the locked
// repair price book only. The package's illustrative figures — the
// $89 service-fee example and the $79/$95 PulseDemand provider
// examples — are refused in campaign copy, exactly as they are
// refused everywhere else on the network.
export const EVERYWHERE_CAMPAIGN_FORBIDDEN_PRICE_PATTERNS = [/\$\s?89\b/, /\$\s?79\b/, /\$\s?95\b/];

// ─── Rate card — APPROVED by Ramone 2026-12-08 21:30 EST ──────────
// The package's revenue tiers, adopted as the network's
// advertiser/publisher prices (advertising services sold to
// businesses — NOT repair prices). The repair price book is
// unchanged and separate: $99 diagnostic credited / $210 labor;
// property managers $45 / $185. The package's $89 service-fee
// example and its $79/$95 PulseDemand provider examples were NOT
// adopted and remain illustrative. No billing is wired in this
// build: the card is carried as the network's approved prices, and
// nothing charges, invoices or collects against it from here.
export const EVERYWHERE_RATE_CARD = {
  status: 'APPROVED',
  approvedBy: 'Ramone',
  approvedAt: '2026-12-08',
  scope: 'Advertising services sold to businesses (advertisers and publishers). Not repair pricing — the repair price book is unchanged.',
  monthly: [
    { item: 'Listing', price: 19, unit: '/mo' },
    { item: 'Sponsored profile', price: 49, unit: '/mo' },
    { item: 'City wall', price: 49, unit: '/mo' },
    { item: 'Geographic', price: 99, unit: '/mo' },
    { item: 'Video', price: 149, unit: '/mo' },
    { item: 'Multichannel', price: 299, unit: '/mo' },
    { item: 'Regional', price: 999, unit: '+/mo' },
    { item: 'White label', price: 199, unit: '+/mo' },
  ],
  outcomes: [
    { item: 'Qualified lead', range: '$5–40' },
    { item: 'Confirmed booking', range: '$10–50' },
    { item: 'Transactions', range: '3–10%' },
  ],
  notAdopted: 'The package’s $89 service-fee example and $79/$95 PulseDemand provider examples are illustrative only and were NOT adopted. Repair pricing stays the locked book: $99 diagnostic credited toward the repair / $210 flat labor; property managers $45 call + $185 labor.',
  billing: 'No billing, invoicing or collection is wired in this build — the card is the approved price list for the network’s advertising services.',
};

// ─── Record vocabulary — ported field-for-field from network.py ────
// KINDS, PUBLIC and BUSINESS are the starter's own sets, unchanged.
export const EVERYWHERE_KINDS = [
  'campaign', 'publisher', 'placement', 'content', 'merchant', 'offer',
  'demand', 'proposal', 'booking', 'appliance', 'receipt', 'subscription',
  'referral', 'screen', 'inventory', 'event', 'partner', 'utility',
  'creative', 'consent', 'alert', 'product', 'territory', 'payout',
  'service', 'newsletter', 'playlist', 'integration',
];

// Kinds the starter allows into public discovery once published.
export const EVERYWHERE_PUBLIC_KINDS = [
  'campaign', 'content', 'merchant', 'offer', 'screen',
  'product', 'service', 'newsletter', 'playlist', 'utility',
];

// Kinds a moderated review may move to `published`. This is the
// starter's PUBLIC set plus ONE deliberate port extension:
// 'placement'. In the starter a placement could never publish
// because PUBLIC also gates its discovery endpoint — but a Pulse
// placement's surface is not discovery, it is the owned Pulse
// network (Speedy chat, Turbo Search, the reserve feed), and Slice 2
// serves only PUBLISHED placements. Discovery keeps the starter's
// PUBLIC set exactly: kind=placement is still refused there.
export const EVERYWHERE_PUBLISHABLE_KINDS = [...EVERYWHERE_PUBLIC_KINDS, 'placement'];

// Kinds the starter reserves for approved businesses.
export const EVERYWHERE_BUSINESS_KINDS = [
  'campaign', 'publisher', 'placement', 'content', 'merchant', 'offer',
  'proposal', 'screen', 'inventory', 'partner', 'creative', 'product',
  'territory', 'service', 'newsletter', 'playlist', 'integration',
];

// Kinds whose data must carry consent: true before the record is
// accepted (the starter's rule, unchanged).
export const EVERYWHERE_CONSENT_KINDS = ['booking', 'demand', 'subscription', 'consent'];

// The starter's record state set, unchanged. A record is created in
// SUBMITTED (the starter's insert state); publication is a separate
// moderated step and is only possible for PUBLIC kinds.
export const EVERYWHERE_STATES = ['draft', 'submitted', 'approved', 'published', 'closed', 'cancelled'];

// Partner (advertiser / publisher / ambassador) account states — the
// starter's business approval flow: an account starts as a consumer
// and becomes a business only on admin approval. Here the partner
// record itself carries the verdict.
export const EVERYWHERE_PARTNER_TYPES = ['ADVERTISER', 'PUBLISHER', 'AMBASSADOR', 'MERCHANT'];
export const EVERYWHERE_PARTNER_STATES = ['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'];

// Event kinds — ported from app.py (/api/events accepts exactly
// visit / click / served).
export const EVERYWHERE_EVENT_KINDS = ['visit', 'click', 'served'];

// The starter's points bound: one admin award carries 1–500 points.
export const EVERYWHERE_POINTS_MAX_PER_AWARD = 500;

// ─── Pulse placement formats (Slice 2) ─────────────────────────────
// A placement record carries data.format. pulse_talk and pulse_search
// match published placements against live customer text;
// pulse_reserve gates the real-availability feed; pulse_street is
// served by partner source codes (no placement record needed);
// fly_wall / fly_stream placements ride the FLY layer (PT-375/376)
// and are reference-only here — this module never serves them.
export const EVERYWHERE_PLACEMENT_FORMATS = [
  { id: 'pulse_talk', name: 'PulseTalk', surface: 'Speedy chat', state: 'live', note: 'Labelled sponsored options appended to Speedy chat replies when a published placement matches. No match → the chat reply is byte-identical to today.' },
  { id: 'pulse_search', name: 'PulseSearch', surface: 'Turbo Search', state: 'live', note: 'Published placements matching the query ride in a separate sponsored array, each item labelled Sponsored. Organic results and ranking are untouched.' },
  { id: 'pulse_reserve', name: 'PulseReserve', surface: 'Everywhere availability feed', state: 'live', note: 'While a PulseReserve placement is published, the feed serves the REAL open Book OS windows (services/availability) for today and tomorrow — never invented slots. Booked or past windows never appear.' },
  { id: 'pulse_map', name: 'PulseMap', surface: 'Everywhere discovery feed', state: 'live', note: 'Geographic discovery over published public records by city and category (the starter’s /api/network/discover). Sponsored kinds are labelled.' },
  { id: 'pulse_street', name: 'PulseStreet', surface: 'QR / share links', state: 'live', note: 'Each approved partner carries a source code; /everywhere/go/<code> redirects to the partner destination carrying ?source= plus the standard utm set, so the existing first-touch attribution capture lands it on the booking. QR codes print that URL.' },
  { id: 'pulse_route', name: 'PulseRoute', surface: '—', state: 'specification', note: 'General-area route openings only — never exact technician or customer locations (the package’s own rule). Not built in this slice.' },
  { id: 'fly_wall', name: 'FlyWall', surface: 'FLY Network (/fly)', state: 'reference', note: 'City ad walls ride the FLY serving layer (PT-375/376). Reference only — not rebuilt here.' },
  { id: 'fly_stream', name: 'FlyStream', surface: 'FLY Network (/fly)', state: 'reference', note: 'Continuous commercial broadcasting rides the FLY layer and Overdrive TV. Reference only — not rebuilt here.' },
];

// Kinds that are advertising in public discovery and must carry the
// Sponsored label wherever they surface.
export const EVERYWHERE_SPONSORED_KINDS = ['campaign', 'offer'];

// ─── Distribution channels (Slice 3) ───────────────────────────────
// Records only. The two external channels are registered as DRAFT
// connections wired by reference to the systems that already hold
// them (Ads Super System brand records, the Ad Network PT-371
// campaigns, the read-only Google Ads connector, Facebook OS).
// NOTHING here can enable, fund or spend — enabling and funding are
// Ramone's tap in the ad accounts themselves, exactly as PT-371 left
// them. Owned channels point at the surfaces this build lights up.
export const EVERYWHERE_CHANNELS = [
  {
    id: 'google_ads',
    name: 'Google Ads',
    kind: 'EXTERNAL',
    status: 'DRAFT',
    linkedSystem: 'Ads Super System (/ads-super-system) brand records + Ad Network (PT-371) GOOGLE_SEARCH channel + the read-only Google Ads connector',
    note: 'Registered as a distribution channel record only. Campaigns stay DRAFT in the Ad Network; no campaign is created, enabled or funded from Everywhere, and this module never contacts the ad account.',
  },
  {
    id: 'meta_facebook',
    name: 'Meta / Facebook',
    kind: 'EXTERNAL',
    status: 'DRAFT',
    linkedSystem: 'Ads Super System (/ads-super-system) brand records + Facebook OS + Ad Network (PT-371) SOCIAL_VIDEO channel',
    note: 'Registered as a distribution channel record only. No post, page change or campaign action is taken from Everywhere; publishing stays behind the standing per-post approval and the Facebook connection state.',
  },
  {
    id: 'pulse_network',
    name: 'Pulse Network (owned)',
    kind: 'OWNED',
    status: 'LIVE',
    linkedSystem: 'This console — PulseTalk, PulseSearch, PulseReserve, PulseMap, PulseStreet',
    note: 'The owned placements built in this slice. Every customer-facing item is labelled Sponsored and only published records serve.',
  },
  {
    id: 'fly_network',
    name: 'FLY Network (owned)',
    kind: 'OWNED',
    status: 'LIVE',
    linkedSystem: 'FLY console (/fly) — FlyWall and FlyStream serving (PT-375/376)',
    note: 'Reference connection: FLY remains the serving layer for walls and streams; Everywhere does not duplicate it. FLY serving is demo/nonbillable by its own rules.',
  },
  {
    id: 'turbo_search',
    name: 'Turbo Search (owned)',
    kind: 'OWNED',
    status: 'LIVE',
    linkedSystem: 'Turbo AI Powered Search — PulseSearch sponsored array',
    note: 'Sponsored results are separated from organic results and labelled; organic ranking is never adjusted by a placement.',
  },
  {
    id: 'speedy_chat',
    name: 'Speedy Chat (owned)',
    kind: 'OWNED',
    status: 'LIVE',
    linkedSystem: 'Speedy AI chat — PulseTalk sponsored options',
    note: 'Sponsored options are appended after the answer and labelled; Speedy’s answer itself is never altered by a placement.',
  },
];

// ─── Advertising OS modules (blueprint §9 + package catalog) ──────
// Carried as the package records them: most are specification. Where
// a module names a surface that is live in the Service OS today, the
// entry links to it and says so; nothing here promotes a specified
// module to a product.
export const EVERYWHERE_MODULES = [
  { name: 'Top Speed Ads', status: 'live', url: '/ads-super-system', note: 'Advertiser management — the Ads Super System brand records.' },
  { name: 'Ad Network', status: 'live', url: '/ad-network', note: 'Paid network campaigns with channel budgets and owner approval (PT-371). Campaigns stay DRAFT until Ramone enables them.' },
  { name: 'Everywhere Network', status: 'live', url: '/everywhere', note: 'This console — partners, moderated records, points, Pulse placements, channels.' },
  { name: 'Ad Share', status: 'live', url: '/everywhere', note: 'The two-part model (named by Ramone, 2026-12-08): Part 1 — partners advertising on Top Speed platforms; Part 2 — Top Speed advertising on partner platforms and setups through the embed kit.' },
  { name: 'FlyCast (Ad Share embed kit)', status: 'live', url: '/everywhere', note: 'The package’s third-party widget pattern, built as the Ad Share Part 2 embed kit: a per-partner embed that serves only approved live Top Speed campaigns and tracks every action through the existing attribution contract. Partners place it themselves; nothing is published onto a partner’s property from here.' },
  { name: 'IntentPulse', status: 'partial', url: '/everywhere', note: 'Intent-driven placements live as the Pulse formats here; the package’s reverse-advertising demand exchange is specification beyond the demand/proposal records.' },
  { name: 'Flywheel AI', status: 'mapped', url: '/fly', note: 'Observe → recommend → distribute approved content: the FLY console and flywheel surfaces carry this today.' },
  { name: 'AdStudio', status: 'live', url: '/ad-studio', note: 'Creative studio — live in the Service OS.' },
  { name: 'AdServe / FlyWall / FlyStream', status: 'mapped', url: '/fly', note: 'Serving, city walls and streams ride the FLY layer (PT-375/376).' },
  { name: 'Turbo Search (PulseSearch)', status: 'live', url: '/turbo-search', note: 'Discovery with sponsored results separated and labelled.' },
  { name: 'Speed Local', status: 'live', url: '/speed-local', note: 'Geographic discovery surface.' },
  { name: 'Media OS', status: 'live', url: '/media-os', note: 'Multimedia publishing surface.' },
  { name: 'AdGrid', status: 'specification', url: null, note: 'Geography tiers below — sell only actual coverage. The live footprint is the Broward-first service area; no tier beyond it is sold or claimed.' },
  { name: 'AdExchange', status: 'specification', url: null, note: 'A live exchange is not built; the Ad Network records campaigns and the FLY layer serves the owned network.' },
  { name: 'Audience OS', status: 'specification', url: null, note: 'Acquisition/engagement system as specified; ambassador source tracking in this build is its first working piece.' },
  { name: 'Publisher OS', status: 'partial', url: '/everywhere', note: 'Publisher accounts and approval live here as Everywhere partners; payouts are NOT enabled (the starter’s own gate).' },
  { name: 'AdMetrics', status: 'partial', url: '/everywhere', note: 'Source event counts (visit / click / served) are recorded here; verified conversion counting stays with the Ad Network’s consent-gated events.' },
  { name: 'Rewards OS', status: 'partial', url: '/everywhere', note: 'The admin-awarded idempotent points ledger lives here. Points are internal records — no payout, redemption or cash value is enabled.' },
];

// ─── AdGrid geography (blueprint §8) ───────────────────────────────
// Specification tiers with the package’s own honesty rule attached.
export const EVERYWHERE_ADGRID = [
  { tier: 'NanoGrid', scope: 'Building', state: 'specification' },
  { tier: 'MicroGrid', scope: 'Neighborhood', state: 'specification' },
  { tier: 'CityGrid', scope: 'Municipality', state: 'live-footprint', note: 'The 65-city landing footprint; the matcher auto-matches the original 12 Broward cities.' },
  { tier: 'MetroGrid', scope: 'Metropolitan area', state: 'specification' },
  { tier: 'CountyGrid', scope: 'County', state: 'specification' },
  { tier: 'StateGrid', scope: 'State', state: 'specification' },
  { tier: 'NationalGrid', scope: 'Nation', state: 'specification' },
  { tier: 'GlobalGrid', scope: 'International', state: 'specification' },
];
export const EVERYWHERE_ADGRID_NOTE = 'Sell only actual coverage (the package’s own rule). Only the CityGrid footprint exists today; every wider tier is specification and is never presented as coverage.';

// ─── Campaign simulator (Part I §7) ────────────────────────────────
// A formula, not a forecast: impressions = budget / CPM × 1000;
// clicks = impressions × CTR; leads = clicks × conversion;
// CPL = budget / leads. The package’s defaults reproduce its worked
// example (10,000 impressions, 200 clicks, 10 leads, $5 CPL). Inputs
// are assumptions the operator types — never measured performance.
export const EVERYWHERE_SIMULATOR_DEFAULTS = { budget: 50, cpm: 5, ctrPct: 2, conversionPct: 5 };
export const EVERYWHERE_SIMULATOR_RANGES = {
  budget: { min: 0, max: 1000000 },
  cpm: { min: 0.01, max: 1000 },
  ctrPct: { min: 0, max: 100 },
  conversionPct: { min: 0, max: 100 },
};
export const EVERYWHERE_SIMULATOR_NOTE = 'Simulator over operator-entered assumptions (the package’s formulas). These are not results, forecasts or Top Speed performance figures, and no figure here sets a price — the locked price book governs.';
