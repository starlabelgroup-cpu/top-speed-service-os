// ─── Discovery OS registry data (PT-384, 2026-12-08) ───────────────
// Static data ported from the Top Speed 360 Codex 1 package (Master
// Manual 2, "Discovery OS 1.0–13.0"). The extracted package was read
// as reference and never run; this file carries its data, with the
// package's own honesty labels preserved:
//  - the manual states that all figures are illustrative and all
//    platforms are proposed unless identified as implemented in the
//    local MVP;
//  - the module registry below maps each of the package's 36 modules
//    against the LIVE System Map: a module gets a surface only where
//    the named platform itself is live today. Specification modules
//    carry surface: null and a truthful note — nothing is presented
//    as built that is not.
// Prices in this file are the package's proposals: stored with
// usedInComputation: false and shown under PROPOSED / ILLUSTRATIVE
// banners. The locked Top Speed price book governs all real pricing.

// ─── The service catalog — ported verbatim from core.mjs ───────────
// (id, name, generated description, availability 'check_required').
export const DISCOVERY_CATALOG = [
  'Refrigerator',
  'Freezer',
  'Washer',
  'Dryer',
  'Dishwasher',
  'Oven',
  'Range',
  'Ice maker',
  'Cooktop',
  'Wine cooler',
  'Commercial refrigeration',
  'Installation',
].map((name, i) => ({
  id: `SVC-${i + 1}`,
  name,
  description: `${name} service assessment`,
  availability: 'check_required',
}));

export const DISCOVERY_CATALOG_NOTE =
  'The Codex 1 MVP catalog (SVC-1…SVC-12), ported verbatim. Availability reads check_required for every service — the catalog makes no coverage promise; the 65-city registry and the booking flow are the coverage truth.';

// ─── The 36-module registry (modules.json) with surface mapping ────
// status: 'live' (the named platform is live at the surface),
// 'mapped' (the capability lives on an existing surface under the
// settled architecture), 'specification' (manual proposal only).
export const DISCOVERY_MODULES = [
  { name: 'ApplianceMan 360', status: 'live', areaId: 'applianceman', url: '/applianceman', note: 'The management console.' },
  { name: 'Turbo Search', status: 'live', areaId: 'turbo-search-site', url: '/turbo-search', note: 'The live universal search surface.' },
  { name: 'Discovery OS', status: 'live', areaId: 'discovery-os', url: '/discovery-os', note: 'This console — the Codex 1 MVP core, ported.' },
  { name: 'MarketForce', status: 'specification', areaId: null, url: null, note: 'Manual §§243–275 growth system family. No MarketForce console exists.' },
  { name: 'ServiceReach', status: 'specification', areaId: null, url: null, note: 'Manual §§214–242. No standalone surface.' },
  { name: 'ServiceSphere', status: 'specification', areaId: null, url: null, note: 'Manual §§161–185 exchanges and memberships. Its prices below are the manual’s illustrative proposals.' },
  { name: 'ServiceNet', status: 'specification', areaId: null, url: null, note: 'Manual §§139–160. Its search verticals are served by Turbo Search.' },
  { name: 'ServiceGrid', status: 'specification', areaId: null, url: null, note: 'Manual §§116–138. No standalone surface.' },
  { name: 'Service Web', status: 'specification', areaId: null, url: null, note: 'Manual §§95–115 distributed booking web. Booking distribution lives in the Service OS.' },
  { name: 'ServiceLink 360', status: 'specification', areaId: null, url: null, note: 'Manual §§186–213. No standalone surface.' },
  { name: 'Demand OS', status: 'specification', areaId: null, url: null, note: 'Manual demand-engine family (§§55–74). No standalone surface.' },
  { name: 'Speed Local', status: 'live', areaId: 'speed-local', url: '/speed-local', note: 'Merchant Lead Center.' },
  { name: 'Top Speed Ads', status: 'live', areaId: 'top-speed-ads', url: '/ad-studio', note: 'Ad Studio.' },
  { name: 'Flywheel AI AdStream', status: 'live', areaId: 'fly-network', url: '/fly', note: 'The FLY network console (PT-375/376).' },
  { name: 'Fly Network', status: 'live', areaId: 'fly-network', url: '/fly', note: 'The owned-network serving layer (PT-375/376).' },
  { name: 'Media OS', status: 'live', areaId: 'media-os', url: '/media', note: 'The media operating system.' },
  { name: 'Overdrive TV', status: 'specification', areaId: null, url: null, note: 'A named program under the Media OS family; no standalone console in the System Map.' },
  { name: 'Appliance Master AI', status: 'specification', areaId: null, url: null, note: 'Nearest live surface: Top Speed Intelligence (/intelligence), whose assistants carry honest engine states.' },
  { name: 'Speedy AI', status: 'live', areaId: 'speedy', url: '/speedy', note: 'The customer-facing AI on every customer surface.' },
  { name: 'Ignition Booking', status: 'mapped', areaId: 'book', url: '/book', note: 'Mapped onto the existing booking front door — no second booking door (PT-380 flag F5).' },
  { name: 'Top Speed Ignition — Predict', status: 'live', areaId: 'sensor-network', url: '/sensor', note: 'Ignition Predict 11.0 console (PT-380; package name Sensor Live; rebranded to the manual’s flagship identity 2026-12-08) — simulated telemetry only.' },
  { name: 'Book OS', status: 'live', areaId: 'book-os', url: '/book-os', note: 'Service Book Pro.' },
  { name: 'Service OS', status: 'live', areaId: null, url: '/os-hub', note: 'The platform itself — every console in the System Map runs on it.' },
  { name: 'Field Pro', status: 'live', areaId: 'tech', url: '/tech', note: 'The technician mobile app (Tech App surface).' },
  { name: 'Network Pro', status: 'live', areaId: 'tech-network', url: '/tech-network', note: 'The contractor network app surface.' },
  { name: 'Appliance Pro', status: 'live', areaId: 'appliance-pro', url: 'https://www.appliancepro.net', note: 'The commercial platform.' },
  { name: 'Property Connect', status: 'specification', areaId: null, url: null, note: 'Nearest live surface: Appliance Connect Pro, the property-manager portal.' },
  { name: 'Appliance Connect', status: 'live', areaId: 'customer-app', url: '/app', note: 'The customer app.' },
  { name: 'Appliance Passport', status: 'specification', areaId: null, url: null, note: 'Manual §§39–54 Passport. No standalone surface.' },
  { name: 'SpeedStock Pro', status: 'live', areaId: 'speedstock-pro', url: '/speedstock-pro', note: 'The parts division console (PT-382).' },
  { name: 'Commerce OS', status: 'specification', areaId: null, url: null, note: 'Nearest live surface: Top Speed Sales OS (/sales-os).' },
  { name: 'Service Wallet', status: 'specification', areaId: null, url: null, note: 'Payments are NOT_CONNECTED (Stripe) — no wallet exists.' },
  { name: 'Speed Care', status: 'specification', areaId: null, url: null, note: 'Care-plan routes exist in the Service OS API; no standalone console.' },
  { name: 'Speed Partners', status: 'specification', areaId: null, url: null, note: 'Partner records live in the network partners data; no standalone console.' },
  { name: 'Speed SEO OS', status: 'live', areaId: 'seo-dashboard', url: '/marketing-os/seo', note: 'The SEO Dashboard.' },
  { name: 'AppHub', status: 'mapped', areaId: null, url: '/software', note: 'Mapped onto the customer-facing platform directory (PT-378); this console’s module navigator is the staff-side grid.' },
];

export const DISCOVERY_MODULES_NOTE =
  'The Codex 1 platform registry (36 modules), mapped against the live System Map. A module is marked live only where the named platform itself is live today; mapped where the capability lives on an existing surface; specification where the manual proposes it and nothing is built. The manual’s own label stands: platforms are proposed unless implemented.';

// ─── The 13 manual ranges (Master Manual 2 / strategy.md) ──────────
export const DISCOVERY_RANGES = [
  { range: '1–9', title: 'Customer discovery', summary: 'Problem, location, brand, urgency and price searches across Search, Maps, Ads, LSA, directories, social, warranty and referrals; .net and Total Home feed Ignition.' },
  { range: '10–22', title: 'Universal search', summary: 'Search by appliance, model, serial, component, symptom, code, sound, location, price and availability; SEO/AEO/GEO and the Speed family (Radar, Match, Now, Quote, Voice, Scan, Vision, Nearby, Compare, Recall, Alert, Reserve, Direct, Reviews, Intelligence).' },
  { range: '23–38', title: 'Discovery Grid', summary: 'SearchStream, Sync, Feed, Index, Pulse, Radar, Reach, Bridge, Link, Track, Graph and Command; partner widgets, knowledge graph, demand forecasts, territories, publishing, microapps and agent approvals.' },
  { range: '39–54', title: 'Search-to-service commerce', summary: 'Speed Rescue, Sound, Codes, Quote, Now, Repair or Replace, Install, Parts, Passport, Home Care, Appliance Pro and Property Connect; the Service Exchange and the index family. Matching weights live in this range — see the NOT ADOPTED spec below.' },
  { range: '55–74', title: 'Demand Engine', summary: 'Active, passive, assisted, referral and predictive discovery; intent classification, landing page factory, repair cost and lifespan tools, recall, warranty, maintenance, parts and coverage; trust engine, Ask Speedy, attribution, market intelligence.' },
  { range: '75–94', title: 'Service Commerce Network', summary: 'The TSA-/TAP- service catalog codes, Field Team, Network Pro, Appliance Pro and remote support; cards, tiles, feeds, stories, clips, pins, links, codes, banners, answers, alerts, offers, widgets and profiles; voice gateway, SpeedText, wallet, capacity-aware ads.' },
  { range: '95–115', title: 'Service Web', summary: 'Distributed booking via QR, SMS, video, AI, partner widgets, email, phone and apps; trackable service, partner, campaign, technician and referral links; Service Reserve, ownership registry, community and academy.' },
  { range: '116–138', title: 'ServiceGrid', summary: 'Five engines — search, discovery, demand, conversion, retention; the Demand Router; the Fly distribution family; and the Scout/Hunter/Atlas/Signal/Publisher/Campaign/Match/Reserve/Recovery/Revenue/Quality/Compliance/Supervisor AI roster.' },
  { range: '139–160', title: 'ServiceNet', summary: 'Turbo Search verticals; the knowledge graph; the Crawler-to-Query pipeline; and the 13-step protocol — discover, identify, qualify, match, quote, availability, reserve, confirm, dispatch, track, complete, review, renew.' },
  { range: '161–185', title: 'ServiceSphere', summary: 'Residential, commercial, property, parts, capacity, referral, maintenance, installation, remote and warranty exchanges; reverse search, digital twin, predictive acquisition, federated search, demand allocation, transaction engine, enterprise portals and memberships.' },
  { range: '186–213', title: 'ServiceLink 360', summary: 'The appliance service internet: browser assist, Speed Lens, Acoustic, video gateway, opportunity search, Embed/Link/QR/Feed/Card/Widget/Button/Broadcast/Voice/API/SDK/Connect; Speed Origin attribution; English/Spanish/Haitian Creole; the Rouge 1 console.' },
  { range: '214–242', title: 'ServiceReach', summary: 'Demand capture vs creation, keyword families and SearchMatrix, legitimate search visibility, the Check tool family (FridgeCheck, WashCheck, DryCheck, IceCheck, OvenCheck, DishCheck, ModelCheck, CostCheck, RecallCheck, WarrantyCheck, ServiceCheck, TechCheck), Speed Partners and the 30-day sprint.' },
  { range: '243–275', title: 'MarketForce', summary: 'MarketScan, Radar, Pulse, Scope, Watch, Route, Signal, Cast, Match, Profit, Launch and Command; public competitor research, service gaps, audience segmentation, lead scoring, distribution, unit economics, campaign types, automation, content clusters, commercial CRM, lifetime value, launch kits and the executive dashboard.' },
];

// ─── Service Commerce Network catalog codes (§§75–94) ──────────────
// Specification data: the manual's code scheme. The implemented MVP
// catalog uses SVC-1…SVC-12 (above); these codes are carried as the
// manual's proposed naming, not as live catalog identifiers.
export const DISCOVERY_SERVICE_CODES = [
  { code: 'TSA-REF', label: 'Refrigerator' },
  { code: 'TSA-FRZ', label: 'Freezer' },
  { code: 'TSA-WSH', label: 'Washer' },
  { code: 'TSA-DRY', label: 'Dryer' },
  { code: 'TSA-DWS', label: 'Dishwasher' },
  { code: 'TSA-OVN', label: 'Oven' },
  { code: 'TSA-RNG', label: 'Range' },
  { code: 'TSA-ICE', label: 'Ice maker' },
  { code: 'TSA-INS', label: 'Installation' },
  { code: 'TSA-MNT', label: 'Maintenance' },
  { code: 'TSA-VDO', label: 'Video / remote diagnosis' },
  { code: 'TAP-REF', label: 'Commercial refrigeration (Appliance Pro)' },
  { code: 'TAP-ICE', label: 'Commercial ice (Appliance Pro)' },
  { code: 'TAP-CKL', label: 'Commercial kitchen line (Appliance Pro)' },
];

export const DISCOVERY_SERVICE_CODES_NOTE =
  'The manual’s proposed Service Commerce Network code scheme (§§75–94) — specification data. The implemented catalog above uses the MVP’s SVC codes; these TSA/TAP codes name no live catalog records.';

// ─── Matching spec (§§39–54) — NOT ADOPTED ─────────────────────────
// The manual proposes these weights with "eligibility first". That
// conflicts with the Owner's standing rule that dispatch match scores
// only sort and never block. Standing rule governs: this spec is
// stored for the record and used by nothing.
export const DISCOVERY_MATCHING_SPEC = {
  status: 'SPECIFICATION_NOT_ADOPTED',
  weights: { distance: 20, specialization: 30, availability: 25, quality: 15, price: 10 },
  eligibilityFirst: true,
  note: 'Proposed in Master Manual 2 §§39–54 with eligibility-first matching. NOT ADOPTED: the Owner’s standing rule is that dispatch scores only sort and never block, so eligibility-first matching is not built and these weights drive nothing.',
  usedInComputation: false,
};

// ─── Economics example (manual financial planning) ─────────────────
// The package's own worked example, verified by its unit test:
// economics(100, 250, 90, 45, 20, 35, 2500) = 3500. The manual labels
// every figure illustrative. These are NOT Top Speed prices or
// results: the locked price book governs real pricing, and the
// economics function is a calculator over staff-entered inputs.
export const DISCOVERY_ECONOMICS_EXAMPLE = {
  label: 'ILLUSTRATIVE — the manual’s worked example, not Top Speed pricing or results',
  jobs: 100,
  revenuePerJob: 250,
  laborPerJob: 90,
  partsPerJob: 45,
  otherPerJob: 20,
  cacPerJob: 35,
  fixedCosts: 2500,
  expectedResult: 3500,
  usedInComputation: false,
};

// ─── ServiceSphere membership prices (§§161–185) — PROPOSED ────────
export const DISCOVERY_MEMBERSHIP_PRICES = {
  status: 'PROPOSED',
  note: 'Illustrative monthly prices proposed in Master Manual 2 §§161–185. No membership exists, nothing is sold or billed (Stripe NOT_CONNECTED), and these figures are used in no computation. The locked price book governs real service pricing.',
  usedInComputation: false,
  tiers: [
    { name: 'Basic', monthly: 9.99 },
    { name: 'Plus', monthly: 19.99 },
    { name: 'Premium', monthly: 39.99 },
    { name: 'Property', monthly: 99, plus: true },
    { name: 'Commercial', monthly: 199, plus: true },
  ],
};

export const DISCOVERY_STATE_NOTE =
  'Discovery OS (PT-384) is the Top Speed 360 Codex 1 MVP core ported into the Service OS: the searchable service catalog, the consent-gated demo request, the module navigator and the economics calculator. The demo request is not a booking — it confirms no appointment, creates no Book OS job, and retains no contact. Everything beyond the MVP core is Master Manual 2 specification, labeled as such.';
