// Top Speed InterConnect OS 5.0 (the Owner 2026-12-17, Area 146) — the shared
// integration layer INSIDE Service OS. Service OS stays the single business
// authority (CRM, booking, dispatch, calendar, finance, comms — same live
// records). InterConnect is registry + contracts + governance only: it holds
// NO parallel records store, NO second identity system, NO second booking
// path. The supplied Python/SQLite codex is reference-only (frozen per the
// 2026-12-17 analysis) and is never deployed.
// Status labels are honest: LIVE / PARTIAL / PLANNED / CONFLICT-GOVERNED.
// Blueprint pilot targets and illustrative economics are proposals, never
// results, and are never shown as achieved numbers anywhere in this module.

export const IC_META = {
  name: 'InterConnect OS 5.0',
  area: 146,
  console: '/interconnect-os',
  mission: 'Top Speed Service OS is the business operating system; InterConnect is the shared integration infrastructure — not another isolated customer app. It coordinates the systems that already exist; it never replaces them and never keeps its own copy of their records.',
  authority: 'Service OS / Book OS is the single authority for customers, bookings, jobs, dispatch, calendar, finance and communications. InterConnect surfaces link to the owning system for every record.',
  codex: 'The InterConnect Python/SQLite codex package the Owner supplied on 2026-12-17 was analyzed the same day and is frozen as reference only: no deployment, no schema import, no sidecar, no generic console. Its blueprint vocabulary and governance (canonical registry, Event Contract v1, partner passport, consent discipline, public/private equipment boundary) are adopted here inside Service OS.',
  lockedFacts: {
    residential: '$99 diagnostic credited toward $210 flat labor; parts separate; 90-day parts+labor warranty',
    propertyManager: '$45 diagnostic / $185 labor',
    commercial: 'Written quote only — no public commercial price',
    hours: 'Mon–Fri 8am–7pm',
    phone: '(844) 460-7038',
    coverage: '131 landing pages / 65 Florida cities (Broward 31 / Palm Beach 16 / Miami-Dade 18); matcher Core 12',
  },
  excludedEcosystems: ['SalonExpress', 'FreshRoute / CocoCane', 'Book AI / Pepper Book (standalone)', 'Appliance Plus Air LLC', 'Jade Group', 'GreaterZone (separate; a SuperGrid neighbour only when the Owner directs)', 'Top Connect'],
  excludedNote: 'Separate ecosystems are NOT InterConnect nodes and are not in the Top Speed System Map unless the Owner directs it. Pepper Lists is an independent partner of Service OS (own menu; Service OS reached by promotional link/page only).',
};

export const IC_SYSTEMS = [
  { id: 'nexus', name: 'Nexus', role: 'Industry collaboration layer', status: 'PARTIAL',
    liveSurface: 'Partner Network + PulseStream Connect + PulseStreet Corporate Connect + FlyStream partner embed',
    coordinates: ['Partner Network', 'PulseStream Connect (Area 134)', 'PulseStreet Corporate Connect (Area 141)', 'FlyStream partner embed', 'Pepper Lists Facebook gateway', 'Cleanout Vents — registered vendor partner (dryer-vent routing)'],
    gap: 'Active partners 0. No unified collaboration layer, partner passport enforcement, scoped capability exchange, or dispute flow is live yet — partner-facing surfaces exist, the operating network does not.',
    gates: ['Signed partner agreement + verified domain before any partner serving', 'Partner Passport + Consent Gate spec (this console) must be adopted before partner scale'] },
  { id: 'supergrid', name: 'SuperGrid', role: 'Connects business nodes', status: 'PARTIAL',
    liveSurface: 'InterConnect node registry (this console, Area 146) + the 12-node Interconnect map in Super Ads (Area 145)',
    coordinates: ['12-node registry: FlyStream, PulseStream, PulseStreet, Flyers, AdStream OS, Ad Share, Media Kit, Super Ads, Super Booking, BookPOS, Square Station, Book OS', 'Fleet sites connected through the shared Pepper/API gateway', 'GreaterZone microhub network — separate ecosystem, locations 0, custom-domain DNS gate open'],
    gap: 'The registry is a management view, not a runtime federation fabric: no live node health subscriptions, capability exchange, or cross-node event routing yet. Event Contract v1 (this console) is the adopted standard the fabric will be built on.',
    gates: ['GreaterZone DNS fix (Name.com records) is the Owner-gated', 'Separate ecosystems join the grid only when the Owner names them'] },
  { id: 'superbridge', name: 'SuperBridge', role: 'Connects external systems', status: 'PARTIAL',
    liveSurface: 'Service OS API gateway + named point integrations',
    coordinates: ['OpenAI (Speedy / Pepper / Turbo Search)', 'Resend (email sending + receiving)', 'Twilio (SMS/voice paths)', 'QuickBooks (in the locked job flow)', 'Google services (Search Console / Ads read-only reporting)', 'Meta/Facebook gateway work for Pepper Lists'],
    gap: 'Point integrations are real but there is no single bridge registry with versioned contracts, credential/health state, replay and error isolation. Square is NOT_CONNECTED. Stripe state must be verified before relying on any summary.',
    unconfirmedTargets: ['Shopify', 'WooCommerce', 'WordPress', 'Housecall Pro', 'ServiceTitan', 'Manufacturer APIs'],
    unconfirmedNote: 'Blueprint external targets are UNCONFIRMED — a name in a list is not a connection. QuickBooks, Stripe and Twilio have live point paths above; the rest have none.',
    gates: ['Square account/banking/hardware/credentials are the Owner gates', 'No external target is claimed connected without a live verified call'] },
  { id: 'superrouter', name: 'SuperRouter', role: 'Routes opportunities', status: 'PARTIAL',
    liveSurface: 'Service OS lead routing + Speedy routing rules + ad token chain',
    coordinates: ['Customer/provider leads → Service Setters → dispatch (humans decide)', 'Speedy routes dryer-vent questions to Cleanout Vents at 954-931-7997 — never booked as an appliance service, no vent price on Top Speed surfaces', 'FlyStream/PulseStream ad token chain: impression → click → call tap → booking into Super Booking / Book OS', 'Pepper Lists routes Facebook actions through Pepper — sellers never direct'],
    gap: 'No universal opportunity passport preserving source, partner, territory, platform, booking, service and status across every route yet. Routing is a referral/lead handoff plus human handling — by rule it never becomes automated job assignment.',
    gates: ['Dispatch stays sort-only: SuperRouter hands off, Service Setters/humans assign'] },
  { id: 'superlink', name: 'SuperLink', role: 'Connects physical and digital entry points', status: 'PARTIAL',
    liveSurface: 'Tracked QR/link system + SpeedBoard scan doors + partner embed + print-set QRs',
    coordinates: ['Print set QRs → Super Booking with utm tracking (flyer, door hanger, SpeedBoard, Speed Posters — designed, verified, unprinted)', 'SpeedBoard scan doors on customer surfaces', 'FlyStream one-script partner embed', 'Location Expansion designs: SpeedStation kiosk, GreaterZone hub, Street Pulse Market/Mall — each with QR/NFC, flyer display, PulseStream screen, BookPOS point, tracking to Book OS'],
    gap: 'The physical estate is not operating: locations 0, Square NOT_CONNECTED, nothing from the Dec 17 print set has been printed or placed, NFC is a design element, not a deployed device network.',
    gates: ['Printing, placement and station installation are Owner-approved spend/permission steps', 'Location permission required before any physical placement'] },
  { id: 'supercart', name: 'SuperCart', role: 'Coordinates checkout', status: 'PARTIAL',
    liveSurface: 'Super Booking (service booking) + BookPOS (physical point of sale) + payment doctrine',
    coordinates: ['Super Booking → Book OS (single booking authority)', 'BookPOS — physical book-kiosk point', 'Square = physical / main book-kiosk collection rail for any service; Stripe = online; both reconcile to Book OS', 'PlusCart 360 / Commerce OS commerce surfaces'],
    gap: 'No unified multi-seller cart coordinating service, parts, appliance, delivery, installation, removal, maintenance, refunds and tax across sellers. Pepper Lists payments are built but OFF (dark). Square is NOT_CONNECTED.',
    gates: ['Square connection is a the Owner gate (account/banking/hardware)', 'Pepper Lists payments stay dark until the Owner flips them', 'Seller-of-record / ledger / refund-tax contract must be settled before any multi-seller cart'] },
  { id: 'supersearch', name: 'SuperSearch', role: 'Discovers authorized resources', status: 'LIVE',
    liveSurface: 'Turbo AI Powered Search — live across customer surfaces',
    coordinates: ['Turbo AI Powered Search (OpenAI connected, 437/437 embedded documents at last full check)', 'Routes searchers to booking/call — never a dead end'],
    gap: 'Scope-limited LIVE: it discovers Top Speed ecosystem content and resources. It is not yet a federated, permission-filtered search over partner capabilities, inventory, locations and devices; "filter permissions before results" is adopted as a requirement to verify, not a proven universal contract. Never marketed as the full federation.',
    gates: ['Permission-filter-before-results verification is an open requirement'] },
  { id: 'superexchange', name: 'SuperExchange', role: 'Matches demand and capacity', status: 'CONFLICT-GOVERNED',
    liveSurface: 'Advertising inventory only: FlyStream / AdStream OS / Flywheel placements, rotation, targeting, dark budget gate',
    coordinates: ['FlyStream + AdStream OS + Flywheel Advertiser Platform (Area 145) — advertising capacity, human-managed', 'P-179: deterministic pick ordering (score desc → weight desc → slug asc) stated in responses; budget gate ships DARK until a paid campaign exists'],
    gap: 'As a service-work exchange the blueprint conflicts with a locked Top Speed rule and is NOT built: dispatch ranking is sort-only. See the SuperExchange Redline in this console — it is part of the registry and binds every future build.',
    gates: ['REDLINE: SuperExchange may describe advertising inventory/capacity and human-managed opportunities only. It may never match, rank as an eligibility gate, assign, suppress, or dispatch service jobs. Service Setters/humans decide dispatch.'] },
  { id: 'superflow', name: 'SuperFlow', role: 'Orchestrates workflows', status: 'PARTIAL',
    liveSurface: 'Book OS locked job flow on shared Service OS records',
    coordinates: ['Job flow: Notes → Diagnostics → Estimate → Approval → Invoice → Parts → Payments → QuickBooks → Checklist last → work order close; closed jobs locked in Book OS', 'Booking, dispatch, calendar, finance and communications share the same live Service OS records', 'P-179 event idempotency on POST /super-ads/ai-flystream/event: eventKey first delivery records, repeat returns 409 with the original — never double-counted'],
    gap: 'No generic cross-platform orchestration fabric yet: durable outbox, idempotent consumers, retry, dead-letter queue, replay and audit across all systems are specified in Event Contract v1 (this console) but not built. The blueprint generic transaction states never replace the locked job flow.',
    gates: ['SUPER_ADS_DATABASE_URL persistence — event dedupe is in-memory until set', 'No consumer migrates to Event Contract v1 without a named follow-up verification'] },
  { id: 'superai', name: 'SuperAI', role: 'Coordinates intelligence', status: 'PARTIAL',
    liveSurface: 'Speedy (customer AI) + Pepper (staff AI) + FlyStream AI selection',
    coordinates: ['Speedy — customer/public AI everywhere: chat, photo diagnosis, booking below the classic form; calm, never a salesman', 'Pepper — staff-facing AI (Ask Pepper); Speedy is Ask Speedy for customers/public', 'FlyStream AI pick: deterministic ordering + dark budget gate (P-179)', 'Anomaly language spec (P-179): 3 consecutive out-of-range readings → review_required, never a diagnosis; under 3 samples → insufficient_data'],
    gap: 'No 18-agent coordination layer and no production forecasting (demand, parts, capacity, maintenance, acquisition cost, retention with confidence/freshness). Those stay roadmap labels until the underlying records are real and dense.',
    gates: ['AI may never independently release payments, approve contracts, disclose records, certify safety, override technician credentials, or assign dispatch'] },
  { id: 'supercloud', name: 'SuperCloud', role: 'Hosts shared services', status: 'PARTIAL',
    liveSurface: 'Vercel hosting + shared Pepper/API gateway, one build/deployment per project',
    coordinates: ['Flagship Service OS + satellite sites/apps on Vercel', 'Shared Pepper/API gateway pattern across projects', 'System Map registry (areas, groups, purpose, access, actions)'],
    gap: 'Hosting plus point integration is not a SuperCloud control plane: no shared-service registry covering version, capabilities, subscriptions, published events, identity provider, health, data classification and tenant/partner scope beyond the System Map + this registry.',
    gates: ['The codex local SQLite service is never a SuperCloud component — reference only'] },
  { id: 'supercommand', name: 'SuperCommand', role: 'Administers the network', status: 'PARTIAL',
    liveSurface: 'System Map / Navigator + ApplianceMan + this InterConnect console (Area 146)',
    coordinates: ['System Map + Navigator directory + Academy modules 30–38', 'ApplianceMan workstation directory', 'Approval Log (staff-only)', 'Pepper Tasks ledger (staff; close owner-only)', 'Super Ads Interconnect map (Area 145)'],
    gap: 'Administration and directory functions exist; one authoritative command plane for platform version/capabilities, event subscriptions, health, consent, partner agreements, device lifecycle, incidents and external bridges is not yet unified. Signed-out workstations show only the customer front door — this console never weakens that boundary.',
    gates: ['Master-only actions stay Master-only; no console may outrank or lock out the COMPANY_OWNER'] },
  { id: 'geogrid', name: 'GeoGrid', role: 'Geographic grid support', status: 'PARTIAL',
    liveSurface: '65-city Florida coverage + 131 landing pages + Core 12 matcher',
    coordinates: ['Coverage: Broward 31 / Palm Beach 16 / Miami-Dade 18 = 65 cities, 131 landing pages', 'GeoGrid pilot = the original Core 12 matcher cities', 'PulseStreet (Area 141) + Location Expansion territory/location concepts'],
    core12: ['Lauderdale Lakes', 'Lauderhill', 'Sunrise', 'Fort Lauderdale', 'Coral Springs', 'Margate', 'Pompano Beach', 'Tamarac', 'Plantation', 'Deerfield Beach', 'Oakland Park', 'North Lauderdale'],
    gap: 'No operational grid nodes yet: verified coverage/licensing by node, partner/station density, territory permissions, route performance and expansion controls are not live. Blueprint pilot targets (1,000 residential accounts, 100 commercial, 10,000 flyers, 3 stations…) are PROPOSED targets, not results — never shown as achieved.',
    gates: ['Florida-only until the Owner directs expansion', 'Pilot targets never surface as real numbers'] },
  { id: 'digital-twin', name: 'Digital Twin', role: 'Synchronized digital representation of equipment, households, businesses, locations and the network', status: 'PLANNED',
    liveSurface: 'Nothing built — named only',
    coordinates: ['Depends on: Equipment Passport (canonical equipment ID, model/serial, install/location, warranty, photos, service history, parts, recalls) + event history from Event Contract v1'],
    gap: 'Customer/equipment records, job photos and diagnostics are not a digital twin. A twin requires a governed, current, queryable state model with event updates and provenance — none exists. The codex generic device JSON is not a twin either.',
    gates: ['Stays a roadmap label until canonical assets + event history are real'] },
  { id: 'device-os', name: 'Device OS', role: 'Device identity and lifecycle', status: 'PARTIAL',
    liveSurface: 'Device endpoints and station designs (no device cloud)',
    coordinates: ['BookPOS terminals', 'Square Pulse Station design (Stand + iPad / Handheld-Terminal presets)', 'SpeedStation kiosk + PulseStream screens', 'Field Pro / Network Pro apps (technician devices)', 'Station/source IDs in the Location Expansion design'],
    gap: 'No enrollment, cryptographic device identity, scoped credentials, health, remote revocation, configuration/version control or lifecycle audit for POS terminals, screens, kiosks, NFC tags, sensors, printers and mobile devices. Square hardware is not connected.',
    gates: ['Square hardware connection is a the Owner gate', 'No physical device fleet ships before identity + revocation exist'] },
  { id: 'partner-cloud', name: 'Partner Cloud', role: 'Partner-facing cloud', status: 'PARTIAL',
    liveSurface: 'Partner-facing surfaces (operating cloud not live)',
    coordinates: ['PulseStream Connect', 'PulseStreet Corporate Connect', 'Flywheel Advertiser Platform (Area 145, drafts only)', 'Partner-network pages + FlyStream embed', 'Pepper Lists gateway controls'],
    gap: 'Active partners 0 on every Dec 17 system; several write paths are gated/persistence-off; signed agreements and verified domains outstanding. No partner passport ties capabilities, locations, agreements, permissions, attribution, disputes and settlement eligibility together — the spec is adopted in this console, enforcement is not built.',
    gates: ['Partners remain 0 and no outreach happens under this build', 'Partner Passport + Consent Gate spec must be enforced before partner onboarding'] },
  { id: 'developer-os', name: 'Developer OS', role: 'Developer platform and SDKs', status: 'PARTIAL',
    liveSurface: 'Platform APIs with gateway/OpenAPI/docs patterns + Publisher SDK gate spec',
    coordinates: ['Service OS platform APIs (gateway, OpenAPI/docs, batch patterns)', 'P-179 Publisher SDK gate spec — served at GET /super-ads/ai-flystream/publisher-gates; partners 0'],
    gap: 'No live developer portal: no versioned SDK kits, sandbox credentials, app registration, scopes, event catalog, changelog, rate limits, support or production approval flow. The blueprint 25 Kit names (AccountKit, AssetKit, BookingKit, PartnerKit, ConsentKit, DeviceKit…) are a roadmap, not SDKs.',
    gates: ['No external developer access before app registration + scopes + approval flow exist'] },
  { id: 'reliability-os', name: 'Reliability OS', role: 'Reliability, incidents and recovery', status: 'PARTIAL',
    liveSurface: 'Health endpoints + scheduled sweeps + defect/proposal ledgers',
    coordinates: ['API health endpoints across platforms', 'OPS-12 daily platform test (06:15 EST) incl. the guarded FlyStream route registry', 'Daily systems-health sweep with auth-integrity probe (bogus login must 401)', 'API keep-warm every 5 minutes (P-38)', 'Defect/proposal ledgers (D-/P- numbers) with approval-gated fixes', 'P-179 event idempotency (one endpoint pattern, in-memory until persistence)'],
    gap: 'No unified incident model, status plane, circuit breakers, queue/retry visibility, durable DLQ/replay, backup/restore proof, reconciliation console or service-level history across all bridges and workflows.',
    gates: ['Reliability consolidation comes before federation or partner traffic increases'] },
  { id: 'speed-home', name: 'Speed Home', role: 'Residential acquisition and physical distribution', status: 'PARTIAL',
    liveSurface: 'Speed Home console at /speed-home (Area 146 extension, the Owner 2026-12-17) + Speed Flyers / FlyOS + print sets + QR attribution (ready, not launched)',
    coordinates: ['Speed Home console /speed-home + API /interconnect/os5/speed-home/console — campaign taxonomy, channels, creative inventory, QR tracking model, consent controls (this build)',
      'Speed Flyer 8.5×11, door hanger 4.25×11, SpeedBoard 18×24, Speed Posters 11×17 + 18×24 — print-ready files, QRs verified to Super Booking with utm tracking',
      'Dec 17 night creative: 3 Speed Hangers (missed-you, move-in, washer-dryer-pair), 3 Speed Flyers (move-in, refer-members, speed-home-station), 3 app flyers (Connect / Connect Pro / Appliance Pro, doors separate) — print-ready, QR-verified, NOT printed', 'Fresh creative set in design (Fridge Down, $99 Comes Back, Property Manager, Holiday editions)', 'FlyOS 12 campaign playbooks; blueprint campaign taxonomy: Surround, Cluster, Repeat, Move-In, Community, Rescue, Seasonal, Referral, Reactivate, Membership, Route Fill, Group, Local, Direct, Protect, Smart, Express', 'Referral program live in Book OS (friend $25 off; referrer $25/$35/$50, $100 at 10, $250 at 25, 12-month expiry)'],
    gap: 'The operating field system is not live: printed 0, distributed 0, physical locations 0. Speed Walk route execution, offline queue, stop verification, deduplication, inventory custody, incident reporting and BookPOS field handoff are not proven as one live system. NFC tags, welcome kits, magnets, bags and mail remain planned/gated.',
    gates: ['Readiness checklist in this console must pass before any launch', 'Property permission, solicitation rules, mailbox restrictions and marketing consent are mandatory controls — not optional metadata', 'No printing, distribution, spend or field-rep activity under this build'] },
];

export const IC_NODES = [
  { id: 'flystream', name: 'FlyStream', area: 143, url: '/flystream-os', owner: 'FlyStream OS (Area 143)', authority: 'Ad rotation + click tokens on owned inventory', door: 'Public stream; staff management', health: '/super-ads/ai-flystream', status: 'LIVE — owned inventory; partners 0', gates: ['Signed partner agreement + verified domain before partner serving'] },
  { id: 'pulsestream', name: 'PulseStream', area: 133, url: '/pulsestream', owner: 'PulseStream (Area 133)', authority: 'Display/video ad registry (139 ads)', door: 'Public stream; staff management', health: '/super-ads/health', status: 'LIVE — owned inventory', gates: [] },
  { id: 'pulsestreet', name: 'PulseStreet', area: 141, url: '/pulsestreet-marketing', owner: 'PulseStreet Marketing OS (Area 141)', authority: 'Physical-location marketing sections (84) + location expansion registry', door: 'Staff console', health: '/super-ads/health', status: 'LIVE console — partners 0, locations 0', gates: ['Location permission before any placement'] },
  { id: 'flyers', name: 'Flyers (Speed Flyers / FlyOS)', area: null, url: '/flystream', owner: 'FlyOS / Speed Flyers', authority: 'Flyer campaigns + tracked QR attribution — Fly Book (Area 147) is the piece registry + playbook, Speed Print (Area 151) the production department, Circle Flyers (Area 152) the field distribution division', door: 'Public hub', health: '/super-ads/health', status: 'LIVE surfaces — print set ready, printed 0, distributed 0', gates: ['No printing/distribution without Owner approval'] },
  { id: 'adstream-os-by-ad-share', name: 'AdStream OS', area: 139, url: '/adstream-os', owner: 'AdStream OS (Area 139)', authority: '1,000 weekly campaign pool + attribution tokens', door: 'Staff console', health: '/super-ads/health', status: 'LIVE', gates: [] },
  { id: 'ad-share', name: 'Ad Share', area: null, url: '/adshare', owner: 'Ad Share (Everywhere rate card)', authority: 'Reciprocal partner publishing + promotional credits (never cash)', door: 'Public page', health: '/super-ads/health', status: 'LIVE page — partners 0', gates: ['Credits are promotional only, never cash'] },
  { id: 'media-kit', name: 'Media Kit', area: 144, url: '/media-kit', owner: 'Media Kit (Area 144)', authority: 'Placement catalog + PROPOSED rate card + partner directory', door: 'Public kit; staff records gated', health: '/media-kit/health', status: 'LIVE — 20 placements, prices PROPOSED, partners 0', gates: ['All rates PROPOSED until the Owner adopts the rate card'] },
  { id: 'super-ads', name: 'Super Ads', area: 145, url: '/super-ads', owner: 'Super Ads OS (Area 145)', authority: 'Campaign manager, Flywheel advertiser drafts, Zillow management record, AI FlyStream network, Square Pulse + Interconnect map', door: 'Public console + previews; staff records/reports gated', health: '/super-ads/health', status: 'LIVE — drafts only, spend 0, partners 0', gates: ['No spend, no launch, no payment collected', 'SUPER_ADS_DATABASE_URL persistence'] },
  { id: 'super-booking', name: 'Super Booking', area: null, url: '/super-booking', owner: 'Super Booking', authority: 'Customer booking entry (classic form leads, Speedy below) — writes into Book OS', door: 'Public customer door', health: '/health', status: 'LIVE', gates: ['No test bookings until the Owner lifts the rule'] },
  { id: 'bookpos', name: 'BookPOS', area: null, url: '/bookpos', owner: 'BookPOS', authority: 'Physical point of sale at the book kiosk — reconciles to Book OS', door: 'Staff/physical', health: '/super-ads/health', status: 'LIVE surface — Square rail NOT_CONNECTED', gates: ['Square connection is a the Owner gate'] },
  { id: 'square-station', name: 'Square Station', area: 145, url: '/super-ads', owner: 'Square Pulse Station (inside Super Ads, Area 145)', authority: 'Physical collection rail for any service — pending/paid/refunded/cancelled/failed states reconcile to Book OS/BookPOS', door: 'Physical device', health: '/super-ads/square-pulse', status: 'NOT_CONNECTED', gates: ['Square account, banking, Appointments plan, hardware/iPad, credentials, location, live tests — all the Owner gates'] },
  { id: 'book-os', name: 'Book OS', area: null, url: '/book-os', owner: 'Book OS / Service OS', authority: 'THE single authority: CRM, bookings, jobs, dispatch (sort-only), calendar, finance, communications', door: 'Staff workstation (signed-out = customer front door only)', health: '/health', status: 'LIVE — single authority', gates: ['Closed jobs locked', 'Dispatch ranking sort-only — humans/Service Setters assign'] },
];

export const IC_EVENT_CONTRACT = {
  version: 'Event Contract v1',
  status: 'ADOPTED AS STANDARD (this console, 2026-12-17) — fabric not yet built',
  fields: [
    { name: 'eventId', rule: 'Globally unique per event; consumers dedupe on it' },
    { name: 'type', rule: 'Namespaced event type, e.g. booking.created, ad.click' },
    { name: 'schemaVersion', rule: 'Contract version of the payload shape' },
    { name: 'source', rule: 'Canonical node ID from the InterConnect registry' },
    { name: 'orgOrCustomerRef', rule: 'Reference only where lawful — never unrestricted record copies' },
    { name: 'correlationId', rule: 'Ties one complete transaction across systems' },
    { name: 'timestamp', rule: 'Event time, ISO 8601' },
    { name: 'data', rule: 'Payload typed by the event schema — no generic unvalidated JSON in production flows' },
  ],
  deliveryRules: ['Durable outbox on the producer side (target state — not yet built)', 'Idempotent consumers: a repeat delivery returns the original result, never a double count', 'Bounded retry with backoff', 'Dead-letter queue for exhausted retries', 'Replay from the outbox/audit log', 'Full audit: actor, role, source, correlation ID'],
  firstImplementation: 'P-179 (2026-12-17): POST /super-ads/ai-flystream/event accepts eventKey — first delivery records, repeat returns 409 with the original event. Proven in production with a synthetic house-ad key; keyless events unchanged. Persistence is in-memory until SUPER_ADS_DATABASE_URL is set.',
  rule: 'No existing consumer migrates to Event Contract v1 without a named follow-up verification. The contract is a standard, not a claim that the fabric exists.',
};

export const IC_PARTNER_PASSPORT = {
  status: 'SPECIFICATION ADOPTED (this console, 2026-12-17) — enforcement not built; partners 0',
  partners: 0,
  fields: ['Legal entity identity', 'Approved capabilities', 'Locations', 'Agreement type + status', 'Scopes / permissions', 'Placement rights', 'Verified domain / origin', 'Consent basis', 'Attribution identity', 'Channel-conflict rules', 'Dispute state', 'Settlement eligibility', 'Revocation', 'Audit trail'],
  rewardRule: 'No reward becomes payable merely because an account or referral record exists: eligibility, service completion, payment and refund status must all verify first. Payouts only through licensed payment processors.',
  referralLive: 'The referral core is live separately (ApplianceReferral + Book OS approval/credit flow): friend $25 off; referrer $25/$35/$50, $100 at 10, $250 at 25, 12-month expiry, cap unset.',
  gates: ['No partner onboarding, outreach or settlement under this build', 'Passport enforcement must exist before partner scale'],
};

export const IC_SPEED_HOME_READINESS = {
  status: 'READINESS CHECKLIST — NOT A LAUNCH. Printed 0, distributed 0, locations 0, spend 0.',
  counts: { printed: 0, distributed: 0, locations: 0, stations: 0, spend: 0 },
  checklist: [
    { item: 'Creative + print files (flyer, door hanger, SpeedBoard, posters)', state: 'READY — print-ready files exist incl. the Dec 17 night hanger/flyer/app-flyer sets, QRs verified to Super Booking with utm tracking; Speed Home console live at /speed-home' },
    { item: 'Booking attribution (scan → booking → Book OS by token)', state: 'LIVE — ad token chain into Super Booking / Book OS' },
    { item: 'Property permission proof per route/stop', state: 'REQUIRED BEFORE LAUNCH — mandatory control' },
    { item: 'Solicitation + mailbox compliance per territory', state: 'REQUIRED BEFORE LAUNCH — mandatory control' },
    { item: 'Marketing consent capture + honoring', state: 'REQUIRED BEFORE LAUNCH — mandatory control' },
    { item: 'Route assignment + stop verification (Speed Walk)', state: 'NOT BUILT' },
    { item: 'Offline queue for field distribution', state: 'NOT BUILT' },
    { item: 'Deduplication of distributed stops/households', state: 'NOT BUILT' },
    { item: 'Inventory custody (flyers/boards in and out)', state: 'NOT BUILT' },
    { item: 'Incident reporting from the field', state: 'NOT BUILT' },
    { item: 'QR/NFC identity per piece (opaque campaign IDs)', state: 'QR LIVE on print files; NFC DESIGN ONLY' },
    { item: 'BookPOS field handoff', state: 'DESIGN — BookPOS live surface, Square rail NOT_CONNECTED' },
  ],
  campaigns: ['Surround', 'Cluster', 'Repeat', 'Move-In', 'Community', 'Rescue', 'Seasonal', 'Referral', 'Reactivate', 'Membership', 'Route Fill', 'Group', 'Local', 'Direct', 'Protect', 'Smart', 'Express'],
  rule: 'Technician neighborhood distribution must be authorized and never interfere with service work. Every physical or paid step remains the Owner-gated.',
};


export const IC_SPEED_HOME = {
  status: 'CONSOLE LIVE (Area 146 extension, the Owner 2026-12-17) — ACQUISITION SYSTEM READY, NOT LAUNCHED. Printed 0, distributed 0, stations 0, locations 0, spend 0.',
  counts: { printed: 0, distributed: 0, stations: 0, locations: 0, fieldReps: 0, spend: 0 },
  console: '/speed-home',
  api: '/interconnect/os5/speed-home/console',
  doctrine: 'Speed Home is the residential acquisition layer of InterConnect: physical pieces in South Florida neighbourhoods, every piece carrying a unique opaque QR identity, every scan landing on Super Booking (classic form leads, Speedy below, English + Spanish), every booking attributed in Book OS. Doors never mix: homeowner pieces carry residential facts only; property-manager pieces live behind the Connect Pro door with PM facts only; commercial is written-quote only and never appears on homeowner pieces.',
  campaigns: [
    { id: 'surround', name: 'Surround', play: 'Ring one service neighbourhood on every side — flyers, hangers and signs around a single cluster so the name is seen from every street.', channels: ['Flyers', 'Door hangers', 'Signs'], audience: 'Homeowners', status: 'PLAYBOOK READY — NOT LAUNCHED' },
    { id: 'cluster', name: 'Cluster', play: 'Concentrate pieces on one building or street cluster that shares a service day.', channels: ['Door hangers', 'Flyers'], audience: 'Homeowners', status: 'PLAYBOOK READY — NOT LAUNCHED' },
    { id: 'repeat', name: 'Repeat', play: 'Second and third passes over the same streets on a set cadence — familiarity converts.', channels: ['Flyers', 'Door hangers', 'Mail'], audience: 'Homeowners', status: 'PLAYBOOK READY — NOT LAUNCHED' },
    { id: 'move-in', name: 'Move-In', play: 'Welcome new homeowners in the first weeks after a move, when every appliance is a stranger: full-home appliance check offer.', channels: ['Door hangers', 'Flyers', 'Welcome kits'], audience: 'New homeowners', status: 'PLAYBOOK READY — NOT LAUNCHED' },
    { id: 'community', name: 'Community', play: 'HOA and community-board placements and partner counters — only with written permission per location.', channels: ['Flyers', 'Signs', 'Cards'], audience: 'Communities / HOAs', status: 'PLAYBOOK READY — NOT LAUNCHED' },
    { id: 'rescue', name: 'Rescue', play: 'Sorry-we-missed-you hangers where a visit or attempt already happened, plus breakdown-emergency pieces.', channels: ['Door hangers'], audience: 'Homeowners', status: 'PLAYBOOK READY — NOT LAUNCHED' },
    { id: 'seasonal', name: 'Seasonal', play: 'Calendar-timed pushes: holiday oven + ice maker before guests arrive, summer refrigerator strain, hurricane-season readiness.', channels: ['Flyers', 'Door hangers'], audience: 'Homeowners', status: 'PLAYBOOK READY — NOT LAUNCHED' },
    { id: 'referral', name: 'Referral', play: 'Members refer members: tracked referral cards and flyers on the live referral program (friend $25 off; referrer $25/$35/$50, $100 at 10, $250 at 25, 12-month expiry).', channels: ['Cards', 'Flyers', 'Coupons'], audience: 'Existing customers', status: 'PLAYBOOK READY — referral program LIVE in Book OS' },
    { id: 'reactivate', name: 'Reactivate', play: 'Past customers whose appliances are due for a check — a reminder from their own service history, never a cold blast.', channels: ['Mail', 'Flyers'], audience: 'Past customers', status: 'PLAYBOOK READY — NOT LAUNCHED' },
    { id: 'membership', name: 'Membership', play: 'Speed Home membership / care-plan invitations for households that book repeatedly.', channels: ['Flyers', 'Welcome kits', 'Mail'], audience: 'Homeowners', status: 'PLAYBOOK READY — NOT LAUNCHED' },
    { id: 'route-fill', name: 'Route Fill', play: 'Fill open slots on a technician route that already exists, with nearby homes — distribution authorized by the office and never interfering with service work.', channels: ['Door hangers', 'Flyers'], audience: 'Homeowners near live routes', status: 'PLAYBOOK READY — NOT LAUNCHED' },
    { id: 'group', name: 'Group', play: 'Group and association editions — HOAs, landlords and property managers, run through the Connect Pro door with PM facts only ($45 diagnostic / $185 flat labor).', channels: ['Flyers', 'Mail', 'Cards'], audience: 'HOAs / property managers (Connect Pro door)', status: 'PLAYBOOK READY — NOT LAUNCHED' },
    { id: 'local', name: 'Local', play: 'City-by-city editions for the 65 South Florida cities — Core 12 matcher cities first, each with its own tracked QR.', channels: ['Flyers', 'Door hangers', 'Signs'], audience: 'Homeowners by city', status: 'PLAYBOOK READY — NOT LAUNCHED' },
    { id: 'direct', name: 'Direct', play: 'Direct mail to a verified address list. Address hygiene and marketing consent are mandatory controls, not metadata.', channels: ['Mail'], audience: 'Verified households', status: 'GATED — consent + address hygiene required' },
    { id: 'protect', name: 'Protect', play: 'Protection and warranty-reminder pieces keyed to equipment already on the customer record.', channels: ['Labels', 'Mail', 'Flyers'], audience: 'Existing customers', status: 'PLAYBOOK READY — NOT LAUNCHED' },
    { id: 'smart', name: 'Smart', play: 'QR/NFC smart pieces that open Speedy with the campaign already attached, so the conversation starts where the piece left off.', channels: ['NFC tags', 'Flyers', 'Labels'], audience: 'Homeowners', status: 'QR LIVE on print files; NFC DESIGN ONLY' },
    { id: 'express', name: 'Express', play: 'Urgent-breakdown pieces: scan, book, same-week service window — honest availability only, Mon–Fri 8am–7pm.', channels: ['Door hangers', 'Flyers'], audience: 'Homeowners with a breakdown', status: 'PLAYBOOK READY — NOT LAUNCHED' },
  ],
  channels: [
    { name: 'Flyers', state: 'READY — print-ready sets exist, printing not approved' },
    { name: 'Door hangers', state: 'READY — 4.25×11 print-ready, die-line-safe layouts, printing not approved' },
    { name: 'Magnets', state: 'PLANNED' },
    { name: 'Welcome kits', state: 'PLANNED' },
    { name: 'NFC tags', state: 'DESIGN ONLY — no tags produced, no device identity yet' },
    { name: 'Labels', state: 'PLANNED — equipment labels expose a public identifier only; private records require sign-in' },
    { name: 'Cards', state: 'READY — referral / detachable card designs in the print sets' },
    { name: 'Mail', state: 'GATED — consent + address hygiene + USPS rules before any mailing' },
    { name: 'Bags', state: 'PLANNED' },
    { name: 'Coupons', state: 'READY in print sets; digital offers live on /offers and the referral program' },
    { name: 'Signs', state: 'READY — SpeedBoard 18×24 + Speed Posters print-ready; placement needs property permission' },
    { name: 'Field reps', state: 'NOT ASSIGNED — Top Connect field reps, the Owner-gated; stations live 0' },
    { name: 'Stations', state: 'DESIGN — SpeedStation / BookPOS handoff designed; 0 stations live, Square rail NOT_CONNECTED' },
    { name: 'Print', state: 'FILES READY — printing, quantity and budget are Owner approvals; spend $0' },
  ],
  creative: [
    { set: 'Speed Flyer print set (Dec 17)', pieces: 'Flyer 8.5×11 · door hanger 4.25×11 · SpeedBoard 18×24 · Speed Posters 11×17 + 18×24', where: 'workspace/speed-flyer-print/', state: 'READY — not printed' },
    { set: 'Super creative flyer set (Dec 17)', pieces: 'Fridge Down = Food Down · The $99 That Comes Back · Property Manager / HOA Edition · Guests Coming · QR-First', where: 'workspace/speed-flyers-creative-2026-12-17/', state: 'READY — not printed' },
    { set: 'Speed Hangers (Dec 17 night)', pieces: 'Sorry We Missed You (missed-you) · Move-In Welcome (move-in) · Washer AND Dryer Pair (washer-dryer-pair) — 4.25×11, die-line-safe', where: 'workspace/speed-home-apps-build/print/', state: 'READY — not printed' },
    { set: 'Speed Flyers (Dec 17 night)', pieces: 'Move-In / Welcome to the Neighborhood (move-in) · Members Refer Members (refer-members) · Speed Home Station (speed-home-station)', where: 'workspace/speed-home-apps-build/print/', state: 'READY — not printed' },
    { set: 'App flyers (Dec 17 night)', pieces: 'Appliance Connect (app-connect) · Appliance Connect Pro (app-connect-pro) · Appliance Pro (app-pro) — one per door, doors never mix', where: 'workspace/speed-home-apps-build/print/', state: 'READY — not printed' },
  ],
  tracking: {
    model: 'Every piece design carries a unique opaque campaign ID in its QR: utm_source (flyer/hanger) + utm_medium=print + utm_campaign=<piece slug>. No personal data in any code.',
    landing: 'Scan → Super Booking (/super-booking) with the campaign attached: classic form leads, Speedy below, English + Spanish. App flyers land on /app-download for the matching door only.',
    chain: 'scan → landing → booking → Book OS record with attribution (precise tracking live on the flagship since 2026-12-16). A scan is a scan and a call click is a tap — never reported as a completed call or a booking.',
    pieces: 'Per-piece serialisation (unique code per physical piece) is a launch step, not built — campaign-level QR identity is what exists today, stated plainly.',
  },
  consentRules: [
    'Property permission before any placement on private property, partner counters, HOA boards or signs — permission is a mandatory control, recorded per location.',
    'Door hangers go on doors, never inside or on a mailbox — mailbox placement is restricted to USPS-delivered mail.',
    'Local solicitation rules per city are checked per territory before a route runs.',
    'Marketing consent is captured and honoured for mail, SMS and email; opt-outs stop the channel, not just the campaign.',
    'Technician neighbourhood distribution must be authorized by the office and never interfere with service work.',
    'No invented claims, reviews, prices or urgency on any piece — locked facts only, per door.',
  ],
  gates: ['Owner approval before printing, distribution, spend, placement or field-rep activity', 'Readiness checklist (this console) must pass per campaign before launch', 'Speed Walk route execution, offline queue, stop verification, deduplication, inventory custody and incident reporting are NOT BUILT', 'Square connection (the Owner) before any station takes payment'],
};

export const IC_CATALOG = [
 {
  "group": "Experience",
  "name": "Desktop",
  "description": "Desktop: proposed experience workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Experience",
  "name": "HyperGrid",
  "description": "HyperGrid: proposed experience workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Experience",
  "name": "Launchpad",
  "description": "Launchpad: proposed experience workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Experience",
  "name": "HyperStudio",
  "description": "Dockable frontend, backend, API, data and deployment engineering workspace."
 },
 {
  "group": "Experience",
  "name": "Infrastructure Browser",
  "description": "Infrastructure Browser: proposed experience workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Experience",
  "name": "HyperPanel",
  "description": "HyperPanel: proposed experience workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Experience",
  "name": "HyperTabs",
  "description": "HyperTabs: proposed experience workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Experience",
  "name": "HyperDock",
  "description": "HyperDock: proposed experience workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Experience",
  "name": "HyperStack",
  "description": "HyperStack: proposed experience workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Experience",
  "name": "HyperTree",
  "description": "HyperTree: proposed experience workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Experience",
  "name": "HyperMap",
  "description": "HyperMap: proposed experience workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Experience",
  "name": "HyperLens",
  "description": "HyperLens: proposed experience workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Experience",
  "name": "HyperCompare",
  "description": "HyperCompare: proposed experience workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Experience",
  "name": "HyperTerminal",
  "description": "HyperTerminal: proposed experience workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Experience",
  "name": "HyperBoard",
  "description": "HyperBoard: proposed experience workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Experience",
  "name": "HyperTable",
  "description": "HyperTable: proposed experience workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Experience",
  "name": "HyperFlow",
  "description": "HyperFlow: proposed experience workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Experience",
  "name": "HyperTimeline",
  "description": "HyperTimeline: proposed experience workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Experience",
  "name": "HyperWall",
  "description": "HyperWall: proposed experience workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Experience",
  "name": "HyperSplit",
  "description": "HyperSplit: proposed experience workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Experience",
  "name": "HyperSearch",
  "description": "HyperSearch: proposed experience workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Experience",
  "name": "HyperNotebook",
  "description": "HyperNotebook: proposed experience workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Experience",
  "name": "HyperBlueprint",
  "description": "HyperBlueprint: proposed experience workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Experience",
  "name": "HyperConsole",
  "description": "HyperConsole: proposed experience workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Experience",
  "name": "HyperPortal",
  "description": "HyperPortal: proposed experience workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Engineering",
  "name": "API OS",
  "description": "API OS: proposed engineering workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Engineering",
  "name": "Backend OS",
  "description": "Backend OS: proposed engineering workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Engineering",
  "name": "Interface Forge",
  "description": "Generate reviewed administration screens from OpenAPI and UI schemas; enforce field and operation permissions."
 },
 {
  "group": "Engineering",
  "name": "Backend Factory",
  "description": "Generate service scaffolds, contracts, tests, migrations and deployment manifests."
 },
 {
  "group": "Engineering",
  "name": "Blueprint Engine",
  "description": "Blueprint Engine: proposed engineering workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Engineering",
  "name": "Interface SDK",
  "description": "Interface SDK: proposed engineering workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Engineering",
  "name": "Contract OS",
  "description": "Contract OS: proposed engineering workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Engineering",
  "name": "Testing OS",
  "description": "Testing OS: proposed engineering workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Engineering",
  "name": "Source Control",
  "description": "Source Control: proposed engineering workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Engineering",
  "name": "Developer Portal",
  "description": "Developer Portal: proposed engineering workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Engineering",
  "name": "Sandbox",
  "description": "Sandbox: proposed engineering workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Engineering",
  "name": "Infrastructure Lab",
  "description": "Infrastructure Lab: proposed engineering workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Connectivity",
  "name": "API Gateway",
  "description": "Validate identity, authorization, quotas, schemas and routing; preserve Book OS authority."
 },
 {
  "group": "Connectivity",
  "name": "Request Router",
  "description": "Request Router: proposed connectivity workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Connectivity",
  "name": "API Circuit Board",
  "description": "API Circuit Board: proposed connectivity workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Connectivity",
  "name": "Service Mesh",
  "description": "Service Mesh: proposed connectivity workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Connectivity",
  "name": "Event OS",
  "description": "Event OS: proposed connectivity workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Connectivity",
  "name": "Queue OS",
  "description": "Queue OS: proposed connectivity workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Connectivity",
  "name": "Streams",
  "description": "Streams: proposed connectivity workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Connectivity",
  "name": "Webhooks",
  "description": "Webhooks: proposed connectivity workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Connectivity",
  "name": "Connector OS",
  "description": "Connector OS: proposed connectivity workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Connectivity",
  "name": "Protocol OS",
  "description": "Protocol OS: proposed connectivity workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Connectivity",
  "name": "Integration Studio",
  "description": "Integration Studio: proposed connectivity workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Connectivity",
  "name": "Integration Canvas",
  "description": "Integration Canvas: proposed connectivity workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Connectivity",
  "name": "Data Federation",
  "description": "Governed read access, lineage, masking and ownership; no cross-domain direct writes."
 },
 {
  "group": "Connectivity",
  "name": "Backend Virtualization",
  "description": "Backend Virtualization: proposed connectivity workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Data",
  "name": "Data OS",
  "description": "Data OS: proposed data workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Data",
  "name": "Database Universe",
  "description": "Database Universe: proposed data workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Data",
  "name": "Schema Workbench",
  "description": "Schema Workbench: proposed data workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Data",
  "name": "DataFlow",
  "description": "DataFlow: proposed data workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Data",
  "name": "DataGraph",
  "description": "DataGraph: proposed data workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Data",
  "name": "Storage",
  "description": "Storage: proposed data workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Data",
  "name": "Cache",
  "description": "Cache: proposed data workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Data",
  "name": "Search Index",
  "description": "Search Index: proposed data workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Data",
  "name": "Data Passport",
  "description": "Data Passport: proposed data workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Data",
  "name": "Lineage",
  "description": "Lineage: proposed data workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Intelligence",
  "name": "SuperGraph",
  "description": "Index resource dependencies and support impact analysis."
 },
 {
  "group": "Intelligence",
  "name": "Infrastructure Genome",
  "description": "Versioned declarative platform manifest with capabilities, dependencies and policies."
 },
 {
  "group": "Intelligence",
  "name": "Agent OS",
  "description": "Scoped AI tools, approvals, audit and execution budgets."
 },
 {
  "group": "Intelligence",
  "name": "AI Engineering Workstation",
  "description": "AI Engineering Workstation: proposed intelligence workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Intelligence",
  "name": "Chronos",
  "description": "Compare versioned configuration and deployment history."
 },
 {
  "group": "Intelligence",
  "name": "Matrix",
  "description": "Matrix: proposed intelligence workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Intelligence",
  "name": "Universe",
  "description": "Universe: proposed intelligence workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Intelligence",
  "name": "Capacity Simulator",
  "description": "Capacity Simulator: proposed intelligence workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Intelligence",
  "name": "InfraMind",
  "description": "InfraMind: proposed intelligence workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Intelligence",
  "name": "ContractMind",
  "description": "ContractMind: proposed intelligence workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Intelligence",
  "name": "FlowMind",
  "description": "FlowMind: proposed intelligence workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Intelligence",
  "name": "TraceMind",
  "description": "TraceMind: proposed intelligence workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Intelligence",
  "name": "CostMind",
  "description": "CostMind: proposed intelligence workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Intelligence",
  "name": "SchemaMind",
  "description": "SchemaMind: proposed intelligence workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Intelligence",
  "name": "DeployMind",
  "description": "DeployMind: proposed intelligence workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Intelligence",
  "name": "SecureMind",
  "description": "SecureMind: proposed intelligence workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Intelligence",
  "name": "CapacityMind",
  "description": "CapacityMind: proposed intelligence workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Intelligence",
  "name": "ConnectMind",
  "description": "ConnectMind: proposed intelligence workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Intelligence",
  "name": "RecoveryMind",
  "description": "RecoveryMind: proposed intelligence workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Intelligence",
  "name": "CodeMind",
  "description": "CodeMind: proposed intelligence workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Operations",
  "name": "Telemetry OS",
  "description": "Telemetry OS: proposed operations workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Operations",
  "name": "Performance Observatory",
  "description": "Performance Observatory: proposed operations workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Operations",
  "name": "Transaction Explorer",
  "description": "Transaction Explorer: proposed operations workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Operations",
  "name": "Event Intelligence",
  "description": "Event Intelligence: proposed operations workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Operations",
  "name": "Deployment Flight Deck",
  "description": "Deployment Flight Deck: proposed operations workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Operations",
  "name": "Recovery OS",
  "description": "Recovery OS: proposed operations workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Operations",
  "name": "Cloud OS",
  "description": "Cloud OS: proposed operations workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Operations",
  "name": "Container OS",
  "description": "Container OS: proposed operations workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Operations",
  "name": "Runtime OS",
  "description": "Runtime OS: proposed operations workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Operations",
  "name": "Economics OS",
  "description": "Economics OS: proposed operations workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Operations",
  "name": "Control Rooms",
  "description": "Control Rooms: proposed operations workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Operations",
  "name": "Device Gateway",
  "description": "Enroll devices, authenticate, queue offline actions and synchronize idempotently."
 },
 {
  "group": "Operations",
  "name": "Edge OS",
  "description": "Edge OS: proposed operations workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Governance",
  "name": "Identity OS",
  "description": "Identity OS: proposed governance workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Governance",
  "name": "Policy Engine",
  "description": "Policy Engine: proposed governance workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Governance",
  "name": "Passport Center",
  "description": "Passport Center: proposed governance workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Governance",
  "name": "Security OS",
  "description": "Security OS: proposed governance workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Governance",
  "name": "Secrets OS",
  "description": "Secrets OS: proposed governance workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Governance",
  "name": "Audit Center",
  "description": "Audit Center: proposed governance workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Governance",
  "name": "Permission Matrix",
  "description": "Permission Matrix: proposed governance workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Governance",
  "name": "Registry OS",
  "description": "Registry OS: proposed governance workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Governance",
  "name": "Configuration OS",
  "description": "Configuration OS: proposed governance workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Ecosystem",
  "name": "Capability Cloud",
  "description": "Capability Cloud: proposed ecosystem workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Ecosystem",
  "name": "Integration Exchange",
  "description": "Publish approved reusable components with versioned contracts and access controls."
 },
 {
  "group": "Ecosystem",
  "name": "API Exchange",
  "description": "API Exchange: proposed ecosystem workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Ecosystem",
  "name": "Partner Portal",
  "description": "Partner Portal: proposed ecosystem workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Ecosystem",
  "name": "Partner OS",
  "description": "Partner OS: proposed ecosystem workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Ecosystem",
  "name": "Assembly Engine",
  "description": "Assembly Engine: proposed ecosystem workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Ecosystem",
  "name": "Booking Cloud",
  "description": "Booking Cloud: proposed ecosystem workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Ecosystem",
  "name": "Customer Cloud",
  "description": "Customer Cloud: proposed ecosystem workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Ecosystem",
  "name": "Service Cloud",
  "description": "Service Cloud: proposed ecosystem workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Ecosystem",
  "name": "Dispatch Cloud",
  "description": "Dispatch Cloud: proposed ecosystem workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Ecosystem",
  "name": "Advertising Cloud",
  "description": "Advertising Cloud: proposed ecosystem workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Ecosystem",
  "name": "Commerce Cloud",
  "description": "Commerce Cloud: proposed ecosystem workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Ecosystem",
  "name": "Payment Cloud",
  "description": "Payment Cloud: proposed ecosystem workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Ecosystem",
  "name": "Communication Cloud",
  "description": "Communication Cloud: proposed ecosystem workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Ecosystem",
  "name": "Location Cloud",
  "description": "Location Cloud: proposed ecosystem workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Ecosystem",
  "name": "Intelligence Cloud",
  "description": "Intelligence Cloud: proposed ecosystem workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Ecosystem",
  "name": "Partner Cloud",
  "description": "Partner Cloud: proposed ecosystem workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Ecosystem",
  "name": "Inventory Cloud",
  "description": "Inventory Cloud: proposed ecosystem workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Ecosystem",
  "name": "Referral Cloud",
  "description": "Referral Cloud: proposed ecosystem workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Ecosystem",
  "name": "Identity Cloud",
  "description": "Identity Cloud: proposed ecosystem workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Ecosystem",
  "name": "Analytics Cloud",
  "description": "Analytics Cloud: proposed ecosystem workspace with resource inspection, permissions, configuration, documentation and activity history."
 },
 {
  "group": "Ecosystem",
  "name": "Device Cloud",
  "description": "Device Cloud: proposed ecosystem workspace with resource inspection, permissions, configuration, documentation and activity history."
 }
];

export const IC_ROADMAP = [
  { phase: 'P0', name: 'Registry, shell, identity, Book OS contract inventory', state: 'DONE in Service OS form — this console (registry + crosswalk + contract inventory) and the Area 146 shell are live; identity is the Service OS role system (Rule Zero tiers), not a new identity store' },
  { phase: 'P1', name: 'API gateway, event engine, telemetry', state: 'PARTIAL — shared Pepper/API gateway live; Event Contract v1 adopted as the standard with P-179 eventKey dedupe as first implementation; durable outbox/DLQ/replay fabric NOT BUILT; telemetry = health endpoints + OPS sweeps, no unified plane' },
  { phase: 'P2', name: 'Interface Forge, Backend Factory, partner onboarding and SDK', state: 'NOT BUILT — Publisher SDK gate spec adopted (P-179); Partner Passport spec adopted, enforcement not built; partners 0, no onboarding' },
  { phase: 'P3', name: 'Device gateway, marketplace, digital twin', state: 'NOT BUILT — device identity/lifecycle is a named gate; Digital Twin stays PLANNED until Equipment Passport + event history are real' },
  { phase: 'P4', name: 'Scoped AI and automation', state: 'PARTIAL — Speedy (customer) + Pepper (staff) run scoped today under the AI authority redlines; no autonomous production changes' },
];

export const IC_CATALOG_NOTE = 'The InterConnect architecture catalog (the Owner, 2026-12-17) names 125 proposed workspaces across 9 groups. They are roadmap vocabulary — PROPOSED, not live systems. The verified truth about what exists is the 19-system crosswalk and the 12-node registry above: where a catalog name resembles a live system, the crosswalk status governs. Resource addresses follow ic://top-speed/production/<owner>/<resource>/v1; the architecture ICP envelope (eventId, eventType, source, destination, tenantId, correlationId, schemaVersion, timestamp, payload) maps onto Event Contract v1 as adopted in this console.';

export const IC_REDLINES = [
  'Single authority: InterConnect never stores its own customers, bookings, jobs, orders, referrals or notifications. Every record lives in its owning Service OS system.',
  'SuperExchange redline: advertising capacity may be displayed and human-managed; job demand may be listed and sorted; automated matching, eligibility suppression, assignment or dispatch is forbidden. Dispatch ranking is sort-only.',
  'Doors stay separated: Appliance Connect = customers; Connect Pro = homeowners/property managers (business login); Appliance Pro = commercial only; ApplianceReferral = rewards; providers in the Tech App only. Signed-out workstations show only the customer front door.',
  'Rule Zero: the Owner alone is Master / COMPANY_OWNER. No InterConnect system may override, outrank or lock out the Master account.',
  'AI authority: no AI releases payments, approves contracts, discloses records, certifies safety, overrides technician credentials, or assigns dispatch.',
  'Consent: property permission, solicitation rules, mailbox restrictions and marketing consent are mandatory controls for all physical distribution.',
  'Equipment privacy: equipment QR labels expose only a public identifier; private records require authentication.',
  'Honesty: blueprint pilot targets and illustrative economics are proposals, never results. Partners 0, locations 0, spend 0 wherever true — stated, never rounded up.',
  'External targets named in the blueprint (Shopify, WooCommerce, WordPress, Housecall Pro, ServiceTitan, manufacturer APIs) are UNCONFIRMED until a live verified connection exists.',
  'Separate ecosystems (SalonExpress, FreshRoute/CocoCane, Book AI, Appliance Plus Air, Jade Group, GreaterZone, Top Connect) are not InterConnect nodes unless the Owner directs it. Pepper Lists is an independent partner, reached by promotional link/page only.',
];

export const IC_GATES = [
  'SUPER_ADS_DATABASE_URL persistence (event dedupe + drafts in memory until set)',
  'Square connection: account, banking, Appointments plan, hardware/iPad, credentials, location, live tests (the Owner)',
  'Stripe state: verify before relying (conflicting Nov/Dec notes on file)',
  'Partner Passport + Consent Gate enforcement build (spec adopted here; partners 0, no outreach)',
  'Durable event fabric build (outbox / DLQ / replay) — Event Contract v1 is the standard, fabric is not built',
  'Device identity + lifecycle build before any physical device fleet',
  'Speed Home: readiness checklist must pass + Owner approval before printing, distribution, spend or placement',
  'GreaterZone DNS fix at Name.com (the Owner login) before GreaterZone counts as a grid neighbour',
  'Digital Twin stays PLANNED until Equipment Passport + event history are real',
  'IC_TOKEN activation for the exact InterConnect package API — the Owner sets it on the API project; the gated /interconnect/ic routes answer the package own 401 until then',
  'Production API promotion stall: the API project still serves a pre-stall build for the newest Dec 17 routes (Speed Print routes 404; Appliance Intelligence mount restored on main; Circle Flyers area correction pending promotion) until a current deployment promotes — remedy is the API project deployment log in Vercel (the Owner)',
];

export const IC_HONEST_STATE = 'InterConnect OS 5.0 live as the registry + governance layer inside Service OS (Area 146): 19 named systems crosswalked with honest statuses (1 LIVE scope-limited, 16 PARTIAL, 1 PLANNED, 1 CONFLICT-GOVERNED), the canonical 12-node registry, Event Contract v1 adopted as the standard, Partner Passport + Consent Gate spec adopted, the SuperExchange redline written into the registry, and the Speed Home readiness checklist published. Speed Home console live at /speed-home (2026-12-17 night): campaign taxonomy, channels, creative inventory, QR tracking model and consent controls as an operating surface — printed 0, distributed 0, stations 0. No parallel store, no new database, no spend, no printing, no partners (0), no locations (0). The exact InterConnect package surface is also live (the Owner 2026-12-17 22:04 EST): the package console page at /interconnect-os and its API ported 1:1 at /api/v1/interconnect/ic/* (package tests 4/4, contract proof 19/19) — gated routes answer 401 until the Owner sets IC_TOKEN, and the store is in-memory (serverless) in place of the package SQLite file. The os5 layer above remains the registry + governance record.';
