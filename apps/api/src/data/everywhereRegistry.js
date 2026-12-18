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
  'Top Speed Everywhere (PT-395): the owned advertising network layer. Nothing publishes without staff approval, no channel spends from here, and every customer-facing placement is labeled Sponsored. The network rate card below is Owner-approved advertiser/publisher pricing for advertising services; the package’s repair-side examples and performance figures stay illustrative, and the locked repair price book governs every repair price. Its two-part advertising model is named Ad Share (the Owner, 2026-12-08): Part 1 — partners advertising on Top Speed platforms; Part 2 — Top Speed advertising on partner platforms and setups, served through the partner embed kit and tracked back into the Service OS (PT-396).';

// ─── Ad Share — the two-part model (PT-396) ────────────────────────
// Named by the Owner 2026-12-08 21:56 EST (final name, by option tap;
// it supersedes the "Shared Advertising" wording used minutes
// earlier). Part 1 is the PT-395 inbound network organised under
// this name; Part 2 is the outbound build: Top Speed campaigns on
// partner surfaces via the embed kit (the package's FlyCast
// pattern). Display naming only — no route, model or behaviour in
// Part 1 changed when the name landed.
export const EVERYWHERE_AD_SHARE = {
  name: 'Ad Share',
  namedBy: 'the Owner',
  namedAt: '2026-12-08',
  tagline: 'Your audience. Our audience. Shared exposure.',
  // Reconciled with the authoritative Codex 54 Ad Share spec
  // (PT-397, 2026-12-08): Part 1 is Ad Share In, Part 2 is
  // Ad Share Out, and the Exchange connects them.
  part1: {
    title: 'Part 1 · Ad Share In — Partners advertising on Top Speed platforms',
    note: 'Inbound: external businesses and publishers onboard as partners, submit placements, pass staff moderation, and publish to the owned Pulse surfaces (PulseTalk, PulseSearch, PulseReserve, PulseMap, FlyWall via FLY). Each placement carries its rate-card record from the approved card. Nothing bills from here.',
  },
  part2: {
    title: 'Part 2 · Ad Share Out — Top Speed advertising on partner platforms',
    note: 'Outbound / reciprocal: Top Speed campaigns run on partner surfaces and setups — their websites, apps, screens, portals and receipts — through the partner embed kit. Partners place the embed themselves; this system only serves approved live campaigns and tracks the results back. Campaign copy is booking-first and price-book only. An embed with no approved live campaign for that partner serves an honest empty state, never filler.',
  },
  in: {
    name: 'Ad Share In',
    note: 'The spec’s 18 owned surfaces where partners advertise. Statuses are honest: live means the surface exists and carries placements today; mapped means a live surface elsewhere in the OS carries it; specification means named in the spec only.',
    surfaces: [
      { name: 'Top Speed Appliance', status: 'live', note: 'The flagship site and its Pulse placements.' },
      { name: 'Top Speed 360', status: 'mapped', note: 'Carried by the Ignition / 360 registry surfaces.' },
      { name: 'Appliance Connect', status: 'live', note: 'Customer app — placements by reference; the app itself is unchanged.' },
      { name: 'Appliance Connect Pro', status: 'live', note: 'Commercial app — by reference.' },
      { name: 'Speed Local', status: 'live', note: 'Geographic discovery surface (/speed-local).' },
      { name: 'Turbo Search', status: 'live', note: 'PulseSearch sponsored array — labelled, organic untouched.' },
      { name: 'FlyWall', status: 'live', note: 'City walls ride the FLY layer (PT-375/376).' },
      { name: 'FlyStream', status: 'live', note: 'Streams ride the FLY layer.' },
      { name: 'Engaged Overdrive TV', status: 'mapped', note: 'Video publishing surface in Media OS.' },
      { name: 'Gaming OS', status: 'specification', note: 'Named in the spec; not built.' },
      { name: 'Publishing', status: 'specification', note: 'Top Speed Publishing — named in the spec; not built as an ad surface.' },
      { name: 'Speedy AI', status: 'live', note: 'PulseTalk labelled sponsored recommendations in Speedy chat.' },
      { name: 'Service OS', status: 'live', note: 'Supplier placements inside the workstation network (staff surfaces only).' },
      { name: 'Speed Rewards', status: 'partial', note: 'The points / credits ledger lives here; rewards redemption is the proposed credits schedule.' },
      { name: 'ScreenNet', status: 'specification', note: 'Signage network — named in the spec; partner screens are Ad Share Out records today.' },
      { name: 'Speed Daily', status: 'specification', note: 'Newsletter — named in the spec; not built.' },
      { name: 'Speed Marketplace', status: 'mapped', note: 'Carried by Pepper Lists and the shop surfaces.' },
      { name: 'Tech Pro', status: 'mapped', note: 'Carried by the Pro Tech management system.' },
    ],
  },
  out: {
    name: 'Ad Share Out',
    note: 'The spec’s partner setups where Top Speed advertises. The repair widget (the embed kit) and the tracked QR / link routes are live; the rest are placement records of the matching surface type until a partner actually runs one.',
    setups: [
      { name: 'Repair widget', status: 'live', note: 'The Ad Share embed kit (FlyCast pattern).' },
      { name: 'Property management maintenance portal', status: 'live', note: 'Portal placements.' },
      { name: 'Restaurant receipts', status: 'live', note: 'Receipt placements — QR through the tracked go-route.' },
      { name: 'Technician referral links', status: 'live', note: 'PulseStreet source links.' },
      { name: 'Blog sponsored ads', status: 'record', note: 'Web embed placements.' },
      { name: 'Mobile app cards', status: 'record', note: 'Web embed placements in partner apps.' },
      { name: 'Hotel directory', status: 'record', note: 'Portal placements.' },
      { name: 'E-commerce support widget', status: 'record', note: 'Web embed placements.' },
      { name: 'Real estate maintenance tools', status: 'record', note: 'Portal placements.' },
      { name: 'Community directory', status: 'record', note: 'Portal / web placements.' },
      { name: 'Laundromat assistance', status: 'record', note: 'Screen / receipt placements under Laundry Connect.' },
      { name: 'Streaming video', status: 'mapped', note: 'Rides FlyStream / Overdrive TV.' },
      { name: 'Newspaper service ads', status: 'specification', note: 'Named in the spec; print placement is a physical record only.' },
      { name: 'Checkout offers', status: 'specification', note: 'Named in the spec; no checkout integration is built.' },
      { name: 'Software embedded apps', status: 'record', note: 'Web embed placements.' },
    ],
  },
  exchange: {
    name: 'Ad Share Exchange',
    note: 'The connective layer: partner-to-partner placements under reciprocal agreements. A partner proposes an agreement (with a business model from the vocabulary below), the counterparty accepts, and staff activate it — the starter’s proposal + acceptance flow. Top Speed manages distribution, measurement, credits and settlement records. An agreement that is not accepted can never activate, and an agreement by itself serves nothing — serving still runs through the moderated placement rails.',
  },
};

// ─── Ad Share business models (Codex 54 §4) ────────────────────────
// The agreement model vocabulary, carried as the spec names them.
export const EVERYWHERE_BUSINESS_MODELS = [
  { id: 'swap', name: 'Swap', note: 'Reciprocal exposure — no direct payment.' },
  { id: 'pay', name: 'Pay', note: 'Paid exposure.' },
  { id: 'earn', name: 'Earn', note: 'Publisher revenue.' },
  { id: 'credit', name: 'Credit', note: 'Verified exposure credits.' },
  { id: 'affiliate', name: 'Affiliate', note: 'Referrals.' },
  { id: 'leads', name: 'Leads', note: 'Qualified leads.' },
  { id: 'booking', name: 'Booking', note: 'Completed jobs.' },
  { id: 'commerce', name: 'Commerce', note: 'Sales.' },
  { id: 'hybrid', name: 'Hybrid', note: 'Paid and reciprocal.' },
  { id: 'sponsor', name: 'Sponsor', note: 'Content and apps.' },
  { id: 'exclusive', name: 'Exclusive', note: 'Approved exclusivity.' },
  { id: 'subscription', name: 'Subscription', note: 'Membership.' },
];

// ─── Ad Share membership tiers (Codex 54 §8) ───────────────────────
// The tier names and prices map onto the Owner's APPROVED rate card
// (2026-12-08): Connect $19 is the card's Listing tier, Local $49
// its Sponsored profile / City wall tier, Business $99 its
// Geographic tier, Pro $199 its White label entry, Publisher $299
// its Multichannel tier, Enterprise $999+ its Regional tier. Free
// is the card's zero entry (a basic profile with reciprocal
// placements). Carried as approved prices; no billing is wired.
export const EVERYWHERE_MEMBERSHIP_TIERS = [
  { name: 'Free', price: 0, unit: '/mo', note: 'Basic profile and reciprocal placements.', rateCardItem: null },
  { name: 'Connect', price: 19, unit: '/mo', note: 'Widgets and analytics.', rateCardItem: 'Listing' },
  { name: 'Local', price: 49, unit: '/mo', note: 'City ads.', rateCardItem: 'Sponsored profile' },
  { name: 'Business', price: 99, unit: '/mo', note: 'Multiple formats.', rateCardItem: 'Geographic' },
  { name: 'Pro', price: 199, unit: '/mo', note: 'Targeting and integrations.', rateCardItem: 'White label' },
  { name: 'Publisher', price: 299, unit: '/mo', note: 'Publisher management.', rateCardItem: 'Multichannel' },
  { name: 'Enterprise', price: 999, unit: '+/mo', note: 'Custom.', rateCardItem: 'Regional' },
  { name: 'White Label', price: null, unit: '', note: 'Custom — priced per agreement on the approved card’s white-label basis ($199+).', rateCardItem: 'White label' },
];

// ─── Ad Share credits schedule — ADOPTED (the Owner, 2026-12-08) ──────
// Codex 54 §5. This award schedule was labelled PROPOSED in the
// package and was NOT part of the Owner's 2026-12-08 rate-card
// approval; the Owner adopted it as final the same evening
// (2026-12-08 22:37 EST, explicit option tap). The numbers below
// are adopted policy, unchanged from the package. The mechanics
// run on the existing idempotent points ledger (award by unique
// reference; a repeated award credits once), and every console
// surface that shows these numbers shows the ADOPTED flag with
// them. Credits are nontransferable promotional units — never
// cash, never crypto, no payout (the starter's gate).
export const EVERYWHERE_CREDITS = {
  status: 'ADOPTED',
  adopted: true,
  decidedBy: 'the Owner',
  note: 'ADOPTED schedule from the Ad Share package — the Owner adopted these numbers as final on 2026-12-08 (explicit option tap, 22:37 EST), a separate decision from that day’s advertising rate-card approval. The amounts are policy; the mechanics on the idempotent ledger carry them unchanged.',
  unit: 'Nontransferable promotional credits. Not cash, not crypto, no redemption for money — the network’s payout gate stands.',
  awards: [
    { event: 'standard_impressions_1000', label: '1,000 standard impressions', credits: 100 },
    { event: 'premium_impressions_1000', label: '1,000 premium impressions', credits: 200 },
    { event: 'qualified_referral', label: 'Qualified referral', credits: 50 },
    { event: 'completed_booking', label: 'Completed booking', credits: 250 },
    { event: 'approved_publisher_referral', label: 'Approved publisher referral', credits: 500 },
    { event: 'verified_video_completion', label: 'Verified video completion', credits: 2 },
    { event: 'qualified_interaction', label: 'Qualified interaction', credits: 5 },
  ],
  redemption: {
    creditsPer1000Impressions: 125,
    note: 'ADOPTED: 125 credits redeem 1,000 impressions (the package’s worked example: 1,000 earned credits redeem 8,000 impressions). Premium inventory costs more. Redemption writes a negative ledger entry under its own unique reference — idempotent like an award.',
  },
  guardrails: 'Credits are awarded by staff action against verified events only — the serving rails never self-award, and self-clicking or fabricated traffic earns nothing (the package’s own rule).',
};

// ─── Partner identity: verticals, programs, ID scheme (Codex 54) ──
// Partner IDs read ADS-<vertical>-##### (the spec’s tracking §10).
// The vertical also names the partner’s industry program family —
// the spec’s 14 Connect programs share this account infrastructure.
export const EVERYWHERE_PARTNER_VERTICALS = [
  { id: 'APL', name: 'Appliance', program: 'Appliance Connect Partners' },
  { id: 'LND', name: 'Laundry', program: 'Laundry Connect' },
  { id: 'HIM', name: 'Home improvement', program: 'Home Connect' },
  { id: 'PRT', name: 'Parts', program: 'Parts Connect' },
  { id: 'PMG', name: 'Property management', program: 'Property Connect' },
  { id: 'SVC', name: 'Services', program: 'Contractor Connect' },
  { id: 'PUB', name: 'Publisher', program: 'Publisher Connect' },
];
export const EVERYWHERE_PARTNER_PROGRAMS = [
  'Appliance Connect Partners', 'Laundry Connect', 'Home Connect', 'Parts Connect', 'Property Connect',
  'Contractor Connect', 'Retail Connect', 'Commercial Connect', 'Supply Connect', 'Publisher Connect',
  'Manufacturer Connect', 'Community Connect', 'Delivery Connect', 'Media Connect',
];

// Inventory ID prefixes (Codex 54 §9): PUB- publisher, PLT-
// platform, PLC- placement. Carried where they fit the existing
// models: a partner’s display inventory code is its partner code
// family (ADS-…), placements carry PLC- codes in the console, and
// the owned platforms are the PLT- family in the registry record.
export const EVERYWHERE_INVENTORY_IDS = {
  publisherPrefix: 'PUB-',
  platformPrefix: 'PLT-',
  placementPrefix: 'PLC-',
  note: 'ID families from the spec’s inventory section. Partner codes use the ADS-<vertical>-##### scheme; partner placements are numbered in the PLC- family per partner; the example inventory in the spec (PUB-10001, PLT-20001, PLC-30001) is an example record, not live inventory.',
};

// ─── Exchange agreements (Codex 54 §3 + the starter) ───────────────
// Proposal + acceptance, per adshare.py: an agreement is proposed
// by one approved partner to another, the counterparty accepts,
// and only then may staff activate it (the starter refuses
// activation before acceptance).
export const EVERYWHERE_AGREEMENT_STATES = ['proposed', 'accepted', 'active', 'declined', 'ended', 'cancelled'];
export const EVERYWHERE_AGREEMENT_TRANSITIONS = {
  proposed: ['accepted', 'declined', 'cancelled'],
  accepted: ['active', 'ended', 'cancelled'],
  active: ['ended', 'cancelled'],
  declined: [],
  ended: [],
  cancelled: [],
};

// ─── Spec records carried as proposals / plans (Codex 54) ──────────
// The spec's own honesty lines govern these: compensation figures
// are PROPOSALS, not adopted rates; the pilot and the Founding
// Partners 100 are PLANS — no partner has been contacted or
// enrolled; growth and reach figures are simulations.
export const EVERYWHERE_SPEC_RECORDS = {
  compensationProposals: {
    status: 'PROPOSED',
    note: 'Compensation proposals from the package (§8) — NOT adopted rates. Any real compensation is negotiated per agreement, with margins, law and terms reviewed; legal review before use (the package’s own line).',
    items: [
      { item: 'Completed residential repair', range: '$10–25' },
      { item: 'Installation', range: '$10–30' },
      { item: 'Commercial account', range: '$50–150' },
      { item: 'Appliance purchase', range: 'flat fee / percentage' },
      { item: 'Parts', range: 'percentage' },
      { item: 'Publisher recruitment', range: '$10–50' },
    ],
  },
  pilotPlan: {
    status: 'PLAN',
    note: 'The five-business pilot (one appliance store, one laundromat, one independent hardware store, one distributor, one property manager — 30 days, unique landing page, QR, reciprocal ad, referral agreement) and the Founding Partners 100 allocation are PLANS recorded from the package. No partner has been contacted or enrolled, and no outreach is made from this system.',
    foundingPartners100: { applianceRetailers: 10, propertyManagers: 15, laundromats: 15, homeServices: 15, localRetailers: 15, restaurants: 10, websites: 10, creators: 5, communityOrganizations: 5, startArea: 'Inverrary / Lauderhill' },
  },
  growthNote: 'All growth, reach and inventory figures in the package (including the partner-count inventory table and the simulated command-center numbers) are simulations and examples — never actual reach, never Top Speed results.',
  remainingSpecification: [
    'Automatic credit awards on verified impressions (awards here are staff action against verified events)',
    'Signed impression tokens, verified human impressions and frequency caps',
    'The Flywheel AI distribution ranking engine (validation → rank → serve → track → settlement) beyond the moderated rails built here',
    'Cash settlement and publisher earnings payouts (payouts are not enabled anywhere in this network)',
    'The Connect integration family beyond widget/QR/link (SDK, API keys, plugins, feeds, NFC, SMS)',
    'Domain and business verification, fraud-event records and dispute resolution workflows',
    'The five-business pilot and Founding Partners 100 recruitment (plans only — no outreach)',
  ],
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

// ─── Rate card — APPROVED by the Owner 2026-12-08 21:30 EST ──────────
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
  approvedBy: 'the Owner',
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
  {"id": "fly_stream", "name": "FlyStream", "group": "Media and entertainment advertising", "surface": "FLY Network (/fly) + Overdrive TV", "state": "reference", "note": "Already present and confirmed, not duplicated. Continuous commercial broadcasting rides the FLY layer and Overdrive TV by reference at its true state; no live broadcast claim beyond proof.", "gate": "Connected stream/screen inventory, rights and proof of play.", "href": "/fly"},
  // PT-431 (2026-12-10): the Owner's missing-types catalog. Placement
  // records may carry these formats under moderation, but code serves
  // by format only on the proven PulseTalk/PulseSearch/PulseReserve
  // rails; mapped/reference/specification/adapter-gated entries never
  // fake delivery.
  {"id": "pulse_tap", "name": "PulseTap", "group": "Pulse placements — added 2026-12-10", "surface": "PulseStreet Tap channel (/pulsestreet)", "state": "adapter-gated", "note": "NFC tap-to-engage advertising. Tap is a modeled PulseStreet channel and tracked links can carry the destination; no NFC tag is programmed or deployed by this system.", "gate": "NFC hardware, tag programming, partner placement and physical tap test.", "href": "/pulsestreet"},
  {"id": "pulse_scan", "name": "PulseScan", "group": "Pulse placements — added 2026-12-10", "surface": "Ad Share QR + tracked go/scan links", "state": "mapped", "note": "QR code advertising through staff-generated QR SVG and approved partner go-links or PulseStreet scan links, with attribution. Clicks are not verified bookings.", "gate": "Approved partner/campaign and staff moderation; printed placement is the partner's step.", "href": "/pulsestreet"},
  {"id": "pulse_cast", "name": "PulseCast", "group": "Pulse placements — added 2026-12-10", "surface": "PulseStreet Cast player (/pulsestreet-player)", "state": "reference", "note": "Connected screen broadcasting by reference to the browser PulseFrame player and Cast channel at their proven demo/browser state.", "gate": "Enrolled real screen/device, partner agreement and proof-of-play review.", "href": "/pulsestreet-player"},
  {"id": "pulse_receipt", "name": "PulseReceipt", "group": "Pulse placements — added 2026-12-10", "surface": "Everywhere receipt records + PulseStreet Receipt", "state": "adapter-gated", "note": "Advertising on customer receipts is recorded as a receipt placement with a tracked QR/link; no POS or receipt printer integration serves it today.", "gate": "POS/receipt adapter, partner permission, privacy review and print test.", "href": "/pulsestreet"},
  {"id": "pulse_wifi", "name": "PulseWiFi", "group": "Pulse placements — added 2026-12-10", "surface": "PulseStreet WiFi channel", "state": "adapter-gated", "note": "Wi-Fi portal advertising is a modeled channel only; no captive portal is connected.", "gate": "Captive-portal provider, venue agreement, consent/privacy terms and live test.", "href": "/pulsestreet"},
  {"id": "pulse_audio", "name": "PulseAudio", "group": "Pulse placements — added 2026-12-10", "surface": "PulseStreet Audio channel", "state": "adapter-gated", "note": "Audio commercials are modeled; the browser player is muted by default and gives no automatic audio playback guarantee.", "gate": "Approved audio inventory/adapter, playback permission and proof of play.", "href": "/pulsestreet"},
  {"id": "pulse_invoice", "name": "PulseInvoice", "group": "Pulse placements — added 2026-12-10", "surface": "PulseStreet Invoice channel", "state": "adapter-gated", "note": "Advertising on digital invoices is modeled only; no invoice system inserts placements today.", "gate": "Invoice integration, customer-document policy and moderated template test.", "href": "/pulsestreet"},
  {"id": "pulse_live", "name": "PulseLive", "group": "Pulse placements — added 2026-12-10", "surface": "PulseStreet Live + FLY by reference", "state": "adapter-gated", "note": "Live-stream advertising has no proven live insertion rail here.", "gate": "Stream provider/adapter, rights, insertion and proof-of-play tests.", "href": "/fly"},
  {"id": "pulse_print", "name": "PulsePrint", "group": "Pulse placements — added 2026-12-10", "surface": "PulseStreet Print + tracked QR/links", "state": "adapter-gated", "note": "Trackable physical advertising can carry tracked QR/go-links; printing and physical distribution are not performed by this system.", "gate": "Print partner, physical placement, scan test and campaign approval.", "href": "/pulsestreet"},
  {"id": "geo_pulse", "name": "GeoPulse", "group": "Pulse placements — added 2026-12-10", "surface": "GeoSearch (/geosearch) + PulseStreet city targeting", "state": "mapped", "note": "Geographic advertising mapped to GeoSearch search-event counts/records and exact city targeting. Only actual coverage may be sold or claimed.", "gate": "Real territory/campaign records and staff moderation.", "href": "/geosearch"},
  {"id": "time_pulse", "name": "TimePulse", "group": "Pulse placements — added 2026-12-10", "surface": "PulseStreet hour targeting", "state": "mapped", "note": "Time-based advertising using the device-timezone hour rules already in PulseStreet targeting.", "gate": "Real device/campaign schedule and moderation.", "href": "/pulsestreet"},
  {"id": "weather_pulse", "name": "WeatherPulse", "group": "Pulse placements — added 2026-12-10", "surface": "PulseStreet manual weather tag", "state": "partial", "note": "Weather-based rules exist, but weather is manually supplied on the device — there is no live weather feed.", "gate": "Live weather provider, location mapping and freshness/failure tests.", "href": "/pulsestreet"},
  {"id": "sequence_pulse", "name": "SequencePulse", "group": "Pulse placements — added 2026-12-10", "surface": "PulseStreet previous-campaign gate", "state": "partial", "note": "Sequence is device-level: a campaign can require a previous campaign in device history. Coordinated cross-platform sequencing is not proven.", "gate": "Cross-platform identity/consent, event reconciliation and sequence tests.", "href": "/pulsestreet"},
  {"id": "speed_embed", "name": "SpeedEmbed", "group": "Speed, screen, subscription and micro-app advertising", "surface": "Ad Share embed kit / widget / embed JSON", "state": "live", "note": "Embedded advertising on partner websites. Serves only an approved partner with a live placement and live campaign; otherwise an honest empty state, labelled Sponsored.", "gate": "Approved partner, live campaign/placement and partner installation.", "href": "/everywhere"},
  {"id": "speed_tag", "name": "SpeedTag", "group": "Speed, screen, subscription and micro-app advertising", "surface": "Source codes, QR and go/scan links", "state": "mapped", "note": "Physical and digital advertising tags: digital codes, QR and tracked links are live rails; NFC/physical tag programming is not built.", "gate": "NFC/physical production and placement for physical tags.", "href": "/everywhere"},
  {"id": "speed_text", "name": "SpeedText", "group": "Speed, screen, subscription and micro-app advertising", "surface": "Opt-in SMS — not connected here", "state": "specification", "note": "Opt-in SMS advertising specification only. Nothing sends from Everywhere.", "gate": "Documented consent, approved templates, Twilio, TCPA/DNC/opt-out review and Owner approval."},
  {"id": "speed_voice", "name": "SpeedVoice", "group": "Speed, screen, subscription and micro-app advertising", "surface": "Voice advertising — specification", "state": "specification", "note": "Voice-based advertising specification only; Speedy/Pepper conversation is not an ad network.", "gate": "Voice ad rail, consent/legal review, approved scripts and delivery proof."},
  {"id": "speed_link", "name": "SpeedLink", "group": "Speed, screen, subscription and micro-app advertising", "surface": "Everywhere go-links", "state": "live", "note": "Shareable promotional links for approved partners, carrying source and standard UTM attribution into the existing booking contract.", "gate": "Approved partner and moderated destination/campaign.", "href": "/everywhere"},
  {"id": "screen_net", "name": "ScreenNet", "group": "Speed, screen, subscription and micro-app advertising", "surface": "PulseStreet Cast/player + FLY", "state": "reference", "note": "Connected digital display network by reference only, at the proven browser/player and demo state; partner screens are records today.", "gate": "Enrolled screens, device management, partner agreements and proof of play.", "href": "/pulsestreet-player"},
  {"id": "fly_subscribe", "name": "FlySubscribe", "group": "Speed, screen, subscription and micro-app advertising", "surface": "Everywhere subscription records + approved rate card", "state": "specification", "note": "Subscription-based advertising distribution records and approved prices only; no billing, charges or subscription delivery are wired.", "gate": "Billing/subscription rail, terms, delivery and cancellation tests.", "href": "/fly"},
  {"id": "micro_apps", "name": "Micro-Apps", "group": "Speed, screen, subscription and micro-app advertising", "surface": "Widget/embed + existing service and booking doors", "state": "mapped", "note": "Embedded service and booking applications mapped to the existing widget/embed and Speedy/Pepper Assist/BookPOS doors by reference. Book OS remains booking authority; no new app SDK or unmoderated booking path.", "gate": "Partner approval and a separately approved SDK/app build for anything beyond existing doors.", "href": "/everywhere"},
  {"id": "fly_transit", "name": "FlyTransit", "group": "Public and transportation advertising", "surface": "External transit inventory", "state": "specification", "note": "Public and transportation advertising format. No transit inventory, contract or media buy exists here.", "gate": "Transit partner/contract, real inventory, creative approval and the Owner spend approval.", "href": "/fly"},
  {"id": "fly_billboard", "name": "FlyBillboard", "group": "Public and transportation advertising", "surface": "FLY registry — external billboard inventory", "state": "specification", "note": "Already present in the FLY specification registry; confirmed here without duplication. No billboard inventory or media buy is claimed.", "gate": "Media owner contract, real location/inventory and the Owner spend approval.", "href": "/fly"},
  {"id": "fly_wrap", "name": "FlyWrap", "group": "Public and transportation advertising", "surface": "Vehicle/venue wrap inventory", "state": "specification", "note": "Wrap advertising format only; no vehicle, venue, installer or contract is recorded as live inventory.", "gate": "Vehicle/venue permission, production/installation and spend approval.", "href": "/fly"},
  {"id": "fly_tunnel", "name": "FlyTunnel", "group": "Public and transportation advertising", "surface": "Venue/tunnel inventory", "state": "specification", "note": "Tunnel advertising format only; no venue inventory or contract exists here.", "gate": "Venue/media contract, safety/creative approval and spend approval.", "href": "/fly"},
  {"id": "fly_radio", "name": "FlyRadio", "group": "Media and entertainment advertising", "surface": "FLY registry — radio distribution", "state": "specification", "note": "Already present in the FLY specification registry; confirmed here. No radio station, spot or broadcast rail is connected.", "gate": "Station/partner contract, approved audio and broadcast proof.", "href": "/fly"},
  {"id": "fly_podcast", "name": "FlyPodcast", "group": "Media and entertainment advertising", "surface": "FLY registry — podcast distribution", "state": "specification", "note": "Already present in the FLY specification registry; confirmed here. No podcast distribution or ad insertion is connected.", "gate": "Podcast partner/feed, disclosure rules and delivery proof.", "href": "/fly"},
  {"id": "fly_cast_tv", "name": "FlyCast TV", "group": "Media and entertainment advertising", "surface": "FLY / Overdrive TV + PulseStreet Cast", "state": "reference", "note": "TV casting by reference at the true FLY/player demo and reference state; FlyCast embed remains a separate existing Everywhere rail. No live broadcast claim.", "gate": "Connected TV/screen inventory, rights and proof of play.", "href": "/fly"},
  {"id": "fly_game", "name": "FlyGame", "group": "Media and entertainment advertising", "surface": "Game advertising — specification", "state": "specification", "note": "Game advertising format only (FLY Global carries FlyGames as a separate specification name); no game or ad SDK is connected.", "gate": "Game partner/SDK, age/privacy review and delivery proof.", "href": "/fly"},
  {"id": "fly_reserve", "name": "FlyReserve", "group": "Interactive and transactional advertising", "surface": "PulseReserve + real Book OS windows", "state": "mapped", "note": "Already present in FLY registries; mapped to PulseReserve. Only real open Book OS windows may show while published — never invented capacity.", "gate": "Published PulseReserve placement and real availability.", "href": "/everywhere"},
  {"id": "fly_everywhere", "name": "FlyEverywhere", "group": "Interactive and transactional advertising", "surface": "Top Speed Everywhere umbrella", "state": "mapped", "note": "Umbrella name for the existing Everywhere network and its moderated rails; not a duplicate system.", "gate": "Each underlying format keeps its own gate.", "href": "/everywhere"},
  {"id": "fly_boost", "name": "FlyBoost", "group": "Interactive and transactional advertising", "surface": "FLY registry — sponsored boost", "state": "specification", "note": "Already present in the FLY specification registry. No separate paid or algorithmic boost is proven; moderated sponsored placements remain the live rail.", "gate": "Approved boost rules, pricing/billing decision and ranking disclosure.", "href": "/fly"},
  {"id": "fly_track", "name": "FlyTrack", "group": "Interactive and transactional advertising", "surface": "Attribution, go-links and signed delivery events", "state": "mapped", "note": "Already present in FLY registries; mapped to live source/UTM attribution, go-links, signed embed tokens and deduplicated events where those rails apply.", "gate": "Real campaign/events; clicks never become verified bookings without booking records.", "href": "/everywhere"},
  {"id": "fly_dash", "name": "FlyDash", "group": "Other previously discussed FLY formats", "surface": "Racing-themed FLY format", "state": "specification", "note": "FlyDash is a racing-themed FLY advertising format entry. No serving format, inventory or delivery rail is proven in existing code.", "gate": "Owner-approved format definition, real surface/inventory and delivery test.", "href": "/fly"},
  {"id": "fly_gauge", "name": "FlyGauge", "group": "Other previously discussed FLY formats", "surface": "Racing-themed FLY format", "state": "specification", "note": "FlyGauge is a racing-themed FLY advertising format entry. No serving format, inventory or delivery rail is proven in existing code.", "gate": "Owner-approved format definition, real surface/inventory and delivery test.", "href": "/fly"},
  {"id": "fly_flag", "name": "FlyFlag", "group": "Other previously discussed FLY formats", "surface": "Racing-themed FLY format", "state": "specification", "note": "FlyFlag is a racing-themed FLY advertising format entry. No serving format, inventory or delivery rail is proven in existing code.", "gate": "Owner-approved format definition, real surface/inventory and delivery test.", "href": "/fly"},
  {"id": "fly_pit", "name": "FlyPit", "group": "Other previously discussed FLY formats", "surface": "Racing-themed FLY format", "state": "specification", "note": "FlyPit is a racing-themed FLY advertising format entry. No serving format, inventory or delivery rail is proven in existing code.", "gate": "Owner-approved format definition, real surface/inventory and delivery test.", "href": "/fly"},
  {"id": "fly_grid", "name": "FlyGrid", "group": "Other previously discussed FLY formats", "surface": "FLY registry — racing-themed format", "state": "specification", "note": "Already present in FLY registries as specification; confirmed here. No separate serving format is proven.", "gate": "Approved definition, real surface/inventory and delivery test.", "href": "/fly"},
  {"id": "fly_circuit", "name": "FlyCircuit", "group": "Other previously discussed FLY formats", "surface": "FLY registry — racing-themed format", "state": "specification", "note": "Already present in the FLY specification registry; confirmed here. No separate serving format is proven.", "gate": "Approved definition, real surface/inventory and delivery test.", "href": "/fly"},
  {"id": "fly_ticker", "name": "FlyTicker", "group": "Other previously discussed FLY formats", "surface": "FLY registry — racing-themed format", "state": "specification", "note": "Already present in the FLY specification registry; confirmed here. No separate ticker serving format is proven.", "gate": "Approved definition, real display surface and delivery test.", "href": "/fly"},
  {"id": "fly_lap", "name": "FlyLap", "group": "Other previously discussed FLY formats", "surface": "Racing-themed FLY format", "state": "specification", "note": "FlyLap is a racing-themed FLY advertising format entry. No serving format, inventory or delivery rail is proven in existing code.", "gate": "Owner-approved format definition, real surface/inventory and delivery test.", "href": "/fly"},
  {"id": "live_ads", "name": "Live Ads", "group": "Ads formats", "surface": "Moderated Everywhere records", "state": "specification", "note": "Real-time offers may use real, current records only; no separate real-time offer rail or invented offer is claimed.", "gate": "Real offer source, expiry/freshness rules and moderation.", "href": "/everywhere"},
  {"id": "action_ads", "name": "Action Ads", "group": "Ads formats", "surface": "Real booking/call doors", "state": "mapped", "note": "Immediate customer actions route to the real booking or call doors, with Book OS as booking authority. No fake checkout, payment or completed transaction claim.", "gate": "Approved campaign and real destination; payment remains its own rail.", "href": "/book"},
  {"id": "route_ads", "name": "Route Ads", "group": "Ads formats", "surface": "General-area service openings", "state": "specification", "note": "Available service routes are general-area openings only — never exact technician/customer locations, addresses or live coordinates. Not built as a serving rail.", "gate": "Privacy-safe real route-opening records and moderation.", "href": "/book-os"},
  {"id": "reserve_ads", "name": "Reserve Ads", "group": "Ads formats", "surface": "PulseReserve + real Book OS windows", "state": "mapped", "note": "Unfilled appointment capacity maps to PulseReserve and real open Book OS windows only; never invented slots or capacity.", "gate": "Published PulseReserve placement and real availability.", "href": "/everywhere"},
  {"id": "smart_ads", "name": "Smart Ads", "group": "Ads formats", "surface": "Proven contextual targeting rules", "state": "mapped", "note": "Intelligent contextual advertising limited to proven keyword, city, channel, hour, manual-weather and sequence rules. No trained ML or personal-data targeting claim.", "gate": "Real campaign records; any ML/personal-data use needs separate approval and proof.", "href": "/pulsestreet"},
  {"id": "rescue_ads", "name": "Rescue Ads", "group": "Ads formats", "surface": "Real urgent service opportunities", "state": "specification", "note": "Urgent service opportunities must come from real records. No invented urgency, emergency, countdown or scarcity, and no separate serving rail is claimed.", "gate": "Real opportunity source, truthful copy review and moderation.", "href": "/book"},
  {"id": "community_ads", "name": "Community Ads", "group": "Ads formats", "surface": "Everywhere / Publishing / PulseMap", "state": "mapped", "note": "Neighborhood promotions mapped to moderated Everywhere, Publishing and discovery records at their true state.", "gate": "Approved partner/content and actual local coverage.", "href": "/everywhere"},
  {"id": "inventory_ads", "name": "Inventory Ads", "group": "Ads formats", "surface": "Proven product/parts records only", "state": "specification", "note": "Available products and parts only from proven records. Plus Select starts empty and distributors are manual, so no live parts availability or price is claimed.", "gate": "Verified inventory/price records and freshness rules.", "href": "/parts"},
  {"id": "broadcast_ads", "name": "Broadcast Ads", "group": "Ads formats", "surface": "FLY + PulseStreet Cast", "state": "reference", "note": "Continuous advertising by reference to FLY and PulseStreet Cast at their true demo/reference state.", "gate": "Connected broadcast/screen inventory and proof of play.", "href": "/fly"},
  {"id": "interactive_ads", "name": "Interactive Ads", "group": "Ads formats", "surface": "Everywhere embed, QR and tracked links", "state": "mapped", "note": "Customer engagement through proven embed, QR, go-link and booking-door rails; no unmoderated interaction or fake conversion.", "gate": "Approved campaign/partner and real destination.", "href": "/everywhere"},
  {"id": "demand_ads", "name": "Demand Ads", "group": "Ads formats", "surface": "PulseDemand / demand and proposal records", "state": "partial", "note": "Demand-based promotions mapped to consent-gated demand/proposal records; the wider reverse-advertising demand exchange remains specification. No fabricated demand.", "gate": "Real consented demand, approved proposal and moderation.", "href": "/everywhere"},

];


// PT-431 architecture stack (the Owner, 2026-12-10). Umbrella and
// reference layers only where code proves no separate system.
export const EVERYWHERE_ARCHITECTURE_STACK = [
  {"name": "PulseStreet Kiosks", "state": "adapter-gated", "role": "Physical kiosk surface", "note": "Mapped to PulseStreet devices/player and BookPOS kiosk device records; no deployed physical kiosk fleet is claimed.", "gate": "Real hardware, venue/partner agreement, device enrollment and physical test.", "links": [{"label": "PulseStreet", "href": "/pulsestreet"}, {"label": "BookPOS", "href": "/bookpos"}]},
  {"name": "BookPOS Mobile", "state": "live", "role": "Mobile booking pipeline", "note": "The live PT-427 role-gated mobile request pipeline inside BookPOS. Book OS remains booking authority.", "gate": "Staff roles and moderation; Top Connect identity bridge remains planned.", "links": [{"label": "BookPOS", "href": "/bookpos"}]},
  {"name": "PulseCounter", "state": "reference", "role": "Counter display", "note": "PulseStreet Counter channel and browser player by reference at proven demo/browser state.", "gate": "Enrolled counter device and partner agreement.", "links": [{"label": "Player", "href": "/pulsestreet-player"}]},
  {"name": "PulseScreen", "state": "reference", "role": "Connected screen", "note": "PulseStreet Cast/player, FLY and ScreenNet by reference; no connected screen fleet claimed.", "gate": "Enrolled screens, device management and proof of play.", "links": [{"label": "PulseStreet", "href": "/pulsestreet"}, {"label": "FLY", "href": "/fly"}]},
  {"name": "PulseTap / PulseScan", "state": "mapped", "role": "Tap and scan engagement", "note": "Existing PT-431 catalog entries, not duplicated: QR/go/scan links are mapped live rails; NFC tap remains adapter-gated.", "gate": "NFC hardware/programming for tap; approved partner for scan.", "links": [{"label": "Everywhere", "href": "/everywhere"}]},
  {"name": "FlyWindow", "state": "specification", "role": "Window display", "note": "Already present in the FLY specification registry; confirmed here. No window inventory or serving rail is proven.", "gate": "Real window/venue inventory, hardware and delivery test.", "links": [{"label": "FLY", "href": "/fly"}]},
  {"name": "Top Speed Ads • Flywheel AI • Ad Share", "state": "mapped", "role": "Campaign management and advertising exchange", "note": "Real existing consoles and moderated Ad Share exchange; no spend or billing is enabled from this stack.", "gate": "Each console keeps its own approval, spend and billing gates.", "links": [{"label": "Top Speed Ads", "href": "/ad-studio"}, {"label": "Flywheel AI", "href": "/flywheel"}, {"label": "Ad Share", "href": "/everywhere"}]},
  {"name": "Pulse Network", "state": "mapped", "role": "Intelligent placements", "note": "Umbrella over Everywhere Pulse formats and proven contextual rules; no trained ML or personal-data targeting claim.", "gate": "Real records and each format gate.", "links": [{"label": "Everywhere", "href": "/everywhere"}]},
  {"name": "PulseStreet", "state": "reference", "role": "Physical advertising", "note": "Existing PulseStreet campaigns, devices, player and scan links at true demo/browser state.", "gate": "Real devices/partners and proof of play.", "links": [{"label": "PulseStreet", "href": "/pulsestreet"}]},
  {"name": "FLY Network", "state": "reference", "role": "Media distribution", "note": "Existing FLY layer by reference; demo/nonbillable rules remain.", "gate": "Real placements, inventory and Owner approvals.", "links": [{"label": "FLY", "href": "/fly"}]},
  {"name": "Speed Distribution", "state": "mapped", "role": "Partner channels", "note": "Partner-channel layer over Ad Share Out, Publishing OS, PulseStreet and FLY; not a duplicate system.", "gate": "Approved partners/channels and moderation.", "links": [{"label": "Everywhere", "href": "/everywhere"}]},
  {"name": "Media OS", "state": "live", "role": "Video, audio and publishing", "note": "Existing Media OS console in the System Map.", "gate": "Its own publishing and approval gates.", "links": [{"label": "Media OS", "href": "/media"}]},
  {"name": "Speed Local", "state": "live", "role": "Local discovery", "note": "Existing Speed Local merchant lead center; Local OS remains its related system.", "gate": "Actual coverage only.", "links": [{"label": "Speed Local", "href": "/speed-local"}, {"label": "Local OS", "href": "/local"}]},
  {"name": "BookPOS", "state": "partial", "role": "Physical booking terminals", "note": "BookPOS software and mobile pipeline are live; physical Square terminals are planned, NOT_CONNECTED and NOT_CERTIFIED.", "gate": "Square account, banking, hardware, iPad, credentials and physical tests.", "links": [{"label": "BookPOS", "href": "/bookpos"}, {"label": "BookNex", "href": "/booknex"}]},
  {"name": "Ad Share", "state": "live", "role": "Partner advertising exchange", "note": "Existing moderated partner exchange, embed, credits and settlement records; cash payouts and ad billing are not executed.", "gate": "Approved partners/agreements; payout/billing rails remain gated.", "links": [{"label": "Everywhere", "href": "/everywhere"}]},
  {"name": "TOP SPEED SERVICE OS", "state": "live", "role": "Booking · Dispatch · Fulfillment · Attribution · Revenue", "note": "Foundation system. Book OS remains booking authority; revenue records do not imply live ad billing or payouts.", "gate": "Staff access and each subsystem gate.", "links": [{"label": "Book OS", "href": "/book-os"}, {"label": "Everywhere", "href": "/everywhere"}]},
];


// PT-431 management/network layers (the Owner, 2026-12-10).
export const EVERYWHERE_MANAGEMENT_LAYERS = [
  {"name": "Pulse Digital Advertising", "state": "mapped", "role": "Digital Pulse umbrella", "note": "PulseTalk, PulseSearch, PulseReserve and PulseMap at their moderated true state; empty until published records exist.", "gate": "Published records and each format gate.", "links": [{"label": "Everywhere", "href": "/everywhere"}]},
  {"name": "Pulse Intelligent Advertising", "state": "mapped", "role": "Contextual rules layer", "note": "Smart, Geo, Time, manual Weather and device Sequence rules only; no trained ML or personal-data targeting claim.", "gate": "Real records; ML/personal data needs separate approval and proof.", "links": [{"label": "PulseStreet", "href": "/pulsestreet"}, {"label": "GeoSearch", "href": "/geosearch"}]},
  {"name": "PulseStreet Physical Advertising", "state": "reference", "role": "Physical advertising", "note": "PulseStreet campaigns/devices/player/scan links at demo/browser state; physical deployment not claimed.", "gate": "Real hardware, partners and proof of play.", "links": [{"label": "PulseStreet", "href": "/pulsestreet"}]},
  {"name": "FLY Media Distribution", "state": "reference", "role": "Media distribution", "note": "FLY layer by reference under its demo/nonbillable rules.", "gate": "Real inventory/placements and approvals.", "links": [{"label": "FLY", "href": "/fly"}]},
  {"name": "Speed Distribution Network", "state": "mapped", "role": "Partner channels", "note": "Ad Share Out, Publishing OS, PulseStreet and FLY partner channels; not a duplicate system.", "gate": "Approved partners/channels.", "links": [{"label": "Everywhere", "href": "/everywhere"}]},
  {"name": "BookPOS Advertising and Booking", "state": "partial", "role": "Terminal ads and booking records", "note": "Approved in-window BookPOS device ads by reference to PulseStreet; booking records link to Book OS by reference. Square planned/not connected, no payments.", "gate": "Square/hardware/credential tests; Book OS remains authority.", "links": [{"label": "BookPOS", "href": "/bookpos"}, {"label": "Book OS", "href": "/book-os"}]},
  {"name": "Ad Share Partner Network", "state": "partial", "role": "Partner network", "note": "Approved-partner rails exist; production began with the first-party record only and no recruited partners are invented.", "gate": "Real partner approval and agreements.", "links": [{"label": "Everywhere", "href": "/everywhere"}]},
  {"name": "Advertising Exchange", "state": "partial", "role": "Ad Share Exchange", "note": "Existing AdExchange confirmed: agreements, acceptance, staff activation, embed delivery and settlement records; cash settlement not executed.", "gate": "Active agreements; payout rail gated.", "links": [{"label": "Everywhere", "href": "/everywhere"}]},
  {"name": "Publisher Management", "state": "partial", "role": "Publishers and channels", "note": "Existing Publisher OS confirmed through Everywhere partners and Publishing OS channels; payouts not enabled.", "gate": "Approved publishers; payout rail gated.", "links": [{"label": "Everywhere", "href": "/everywhere"}]},
  {"name": "Advertising Analytics and Attribution", "state": "mapped", "role": "Events and attribution", "note": "Go-links, source/UTM, signed delivery tokens, dedup and recorded events, with Intelligence HQ by reference. No invented impressions or revenue.", "gate": "Real events and booking records.", "links": [{"label": "Everywhere", "href": "/everywhere"}]},
  {"name": "Campaign Management", "state": "mapped", "role": "Campaign consoles", "note": "Everywhere/Ad Share, FLY, PulseStreet and Ads OS campaigns by reference; Ad Network remains draft and cannot spend.", "gate": "Each console approval/spend gate.", "links": [{"label": "Everywhere", "href": "/everywhere"}, {"label": "FLY", "href": "/fly"}, {"label": "PulseStreet", "href": "/pulsestreet"}, {"label": "Ads", "href": "/ad-studio"}]},
  {"name": "Advertising Hardware Management", "state": "partial", "role": "Device registry", "note": "PulsePassport devices, BookPOS devices and ScreenNet/kiosk records; MDM/OTA and physical deployment are gated.", "gate": "Enrolled hardware, MDM/OTA provider and physical tests.", "links": [{"label": "PulseStreet", "href": "/pulsestreet"}, {"label": "BookPOS", "href": "/bookpos"}]},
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
// the Owner's tap in the ad accounts themselves, exactly as PT-371 left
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
  { name: 'Ad Network', status: 'live', url: '/ad-network', note: 'Paid network campaigns with channel budgets and owner approval (PT-371). Campaigns stay DRAFT until the Owner enables them.' },
  { name: 'Everywhere Network', status: 'live', url: '/everywhere', note: 'This console — partners, moderated records, points, Pulse placements, channels.' },
  { name: 'Ad Share', status: 'live', url: '/everywhere', note: 'The two-part model (named by the Owner, 2026-12-08): Part 1 — partners advertising on Top Speed platforms; Part 2 — Top Speed advertising on partner platforms and setups through the embed kit.' },
  { name: 'FlyCast (Ad Share embed kit)', status: 'live', url: '/everywhere', note: 'The package’s third-party widget pattern, built as the Ad Share Part 2 embed kit: a per-partner embed that serves only approved live Top Speed campaigns and tracks every action through the existing attribution contract. Partners place it themselves; nothing is published onto a partner’s property from here.' },
  { name: 'IntentPulse', status: 'partial', url: '/everywhere', note: 'Intent-driven placements live as the Pulse formats here; the package’s reverse-advertising demand exchange is specification beyond the demand/proposal records.' },
  { name: 'Flywheel AI', status: 'mapped', url: '/fly', note: 'Observe → recommend → distribute approved content: the FLY console and flywheel surfaces carry this today.' },
  { name: 'AdStudio', status: 'live', url: '/ad-studio', note: 'Creative studio — live in the Service OS.' },
  { name: 'AdServe / FlyWall / FlyStream', status: 'mapped', url: '/fly', note: 'Serving, city walls and streams ride the FLY layer (PT-375/376).' },
  { name: 'Turbo Search (PulseSearch)', status: 'live', url: '/turbo-search', note: 'Discovery with sponsored results separated and labelled.' },
  { name: 'Speed Local', status: 'live', url: '/speed-local', note: 'Geographic discovery surface.' },
  { name: 'Media OS', status: 'live', url: '/media', note: 'Multimedia publishing surface.' },
  { name: 'AdGrid', status: 'specification', url: null, note: 'Geography tiers below — sell only actual coverage. The live footprint is the Broward-first service area; no tier beyond it is sold or claimed.' },
  { name: 'AdExchange', status: 'partial', url: '/everywhere', note: 'Ad Share Exchange is live as records + delivery: reciprocal agreements (proposal + acceptance + staff activation), partner-to-partner serving through the embed under an active agreement with the starter’s 1-credit serve debit, and settlement records. Cash settlement is NOT executed — settlements close as payable records on the NOT_CONNECTED rail.' },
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

// ─── Connect methods (Codex 54 §6) — PT-398 ────────────────────────
// The spec's integration family, with honest states. The widget is
// served from the real platform domain — the package's
// cdn.adshare.example script URL was a placeholder and is NOT
// used anywhere.
export const EVERYWHERE_CONNECT_METHODS = [
  { id: 'widget', name: 'Widget (JS embed)', status: 'live', note: 'GET /api/v1/everywhere/widget.js — a partner pastes one script tag with data-publisher (their source code), data-placement and data-category; the widget renders only approved live campaigns for that publisher and tracks end to end.' },
  { id: 'api', name: 'API (embed JSON)', status: 'live', note: 'GET /api/v1/everywhere/embed/<source code>.json — the same serving rule as the HTML embed, as data, for partner apps and plugins.' },
  { id: 'feed', name: 'Feed (discovery)', status: 'live', note: 'The PulseMap discovery feed over published public records.' },
  { id: 'qr', name: 'QR', status: 'live', note: 'Server-generated QR codes (SVG) for every partner go-route and placement, downloadable from the console.' },
  { id: 'receipt', name: 'Receipt', status: 'live', note: 'Receipt placements — QR through the tracked go-route.' },
  { id: 'screen', name: 'Screen', status: 'live', note: 'Screen placements — QR / embed on partner screens.' },
  { id: 'booking', name: 'Booking', status: 'live', note: 'Every click lands in the existing booking attribution contract.' },
  { id: 'search', name: 'Search', status: 'live', note: 'PulseSearch — sponsored separated from organic.' },
  { id: 'plugin', name: 'Plugin', status: 'record', note: 'Plugin connections are recorded as placements of the web type; no plugin package is published.' },
  { id: 'sdk', name: 'SDK', status: 'specification', note: 'Named in the spec; the JS widget is the embed path today.' },
  { id: 'nfc', name: 'NFC', status: 'specification', note: 'Named in the spec; NFC tags would carry the same go-route URL — no NFC writing is built.' },
  { id: 'email', name: 'Email', status: 'specification', note: 'Named in the spec; no email placement is sent from here.' },
  { id: 'sms', name: 'SMS (permission-based)', status: 'specification', note: 'Named in the spec; telephony stays behind its own consent gates (PT-322/376) and nothing sends from here.' },
  { id: 'checkout', name: 'Checkout', status: 'specification', note: 'Named in the spec; no checkout integration is built.' },
];

// ─── Trust: frequency caps + signed tokens (Codex 54 §17) ─────────
export const EVERYWHERE_FREQUENCY_CAP = {
  perCampaignPerViewerPerDay: 3,
  windowHours: 24,
  note: 'A single viewer (hashed viewer key from the embed cookie — never a raw identifier) sees one campaign at most 3 times per day through the embed. At the cap, delivery moves to the next eligible campaign or the honest empty state.',
};
export const EVERYWHERE_TOKEN_TTL_SECONDS = 3600;
export const EVERYWHERE_TOKEN_NOTE = 'Every embed serve issues a signed impression token (HMAC-SHA256, 1-hour window — the starter’s rule). View and click beacons validate the signature and expiry, and each token can be viewed once and clicked once (deduplicated flags, the starter’s model). Signing uses the platform’s server secret; with no secret configured, tokens are not issued and beacons refuse — never a fake token.';

// ─── Verification (Codex 54 §17) ───────────────────────────────────
export const EVERYWHERE_VERIFICATION_METHODS = [
  { id: 'dns_txt', name: 'DNS TXT record', note: 'Add a TXT record on the domain containing the verification token; the check reads the domain’s live TXT records.' },
  { id: 'file', name: 'Verification file', note: 'Serve the token in a file at https://<domain>/adshare-verify.txt; the check fetches it over HTTPS.' },
];
export const EVERYWHERE_VERIFICATION_STATES = ['unverified', 'pending', 'verified', 'failed'];

// ─── Referral chain (Codex 54 §10) ─────────────────────────────────
// source → interaction → booking → completion → compensation.
// qualified is the staff-verified step that fires the adopted
// schedule's qualified-referral award; completed fires the
// completed-booking award (both on the ADOPTED schedule — see
// EVERYWHERE_CREDITS).
export const EVERYWHERE_REFERRAL_STATES = ['referred', 'qualified', 'interacted', 'booked', 'completed', 'compensated', 'cancelled'];
export const EVERYWHERE_REFERRAL_TRANSITIONS = {
  referred: ['qualified', 'interacted', 'cancelled'],
  qualified: ['interacted', 'booked', 'cancelled'],
  interacted: ['booked', 'cancelled'],
  booked: ['completed', 'cancelled'],
  completed: ['compensated'],
  compensated: [],
  cancelled: [],
};
export const EVERYWHERE_SETTLEMENT_STATES = ['open', 'closed_payable'];
export const EVERYWHERE_SETTLEMENT_NOTE = 'Settlements close as PAYABLE records. Cash payouts are NOT executed — Stripe is not connected (the Owner’s step) — so a closed settlement is honestly labelled unpaid, on the NOT_CONNECTED rail, until a payout rail connects.';
