// Top Speed Service OS — SYSTEM MAP (2026-11-17).
//
// The single source of truth for WHERE everything lives and HOW the
// back office works. Three consumers read this one file, so they can
// never drift apart:
//   1. The System Navigator (services/navigator.js) — the staff-only
//      AI guide that answers "where is X?" and "how do I do Y?" from
//      the entries built below.
//   2. The Navigator page directory (GET /navigator/map) — the same
//      areas and how-tos, rendered as a browsable staff directory.
//   3. The Training Academy course "System Navigator: Know Your
//      Platform" (modules 30–38) — buildNavigatorLessonRecords()
//      generates the course's Media OS seed records from these same
//      areas and how-tos (seeded create-only by slug through
//      data/mediaOsSeed.js, exactly like modules 1–29).
//
// Rules for editors: locations and steps must match the LIVE system —
// never invent a route, a button, or a step. Access strings name the
// role tiers from config/security.js. No customer data, no credentials,
// nothing that is not already visible to signed-in staff.
//
// accessLabel/accessRoles (2026-11-18, customer-lockout audit): on the
// areas for badged staff consoles these mirror CONSOLE_ACCESS in
// apps/web/shared/access-badge.js EXACTLY (single-direction copy from
// the audited route gates); apps/api/test/access-badges.test.mjs fails
// if the two ever drift. Consoles with no system-map area (Notifications,
// Track Console) and the Academy (trainee gate — no label fits) carry
// no fields here.

export const SYSTEM_MAP_GROUPS = [
  'Command & Consoles',
  'Bookings, Dispatch & Customers',
  'Accounts & Access',
  'Money',
  'Marketing, Media & Ads',
  'Training',
  'Pepper Lists',
  'Parts',
  'Network & Referrals',
  'Customer Surfaces',
  'External Dashboards',
  'Marketing & Growth',
  'People & Hiring',
];

export const SYSTEM_MAP_AREAS = [
  /* ------------------------- Command & Consoles ------------------------- */
  {
    id: 'applianceman',
    name: 'Appliance Manager',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/applianceman',
    url: '/applianceman',
    purpose: 'The owner\'s command home: the live platform snapshot, links into every console, the Master controls, and the Speedy Verify panel.',
    access: 'Managers and Master (COMPANY_ADMIN, COMPANY_OWNER)',
    accessLabel: 'MANAGER ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Open every console from the sidebar', 'Issue, reset and revoke Speedy Verify codes (Speedy Verify panel)', 'Master controls and platform links'],
    related: ['turbo-boss', 'oversight', 'speedy-verify', 'navigator', 'ai-search-manager'],
    keywords: ['applianceman', 'appliance manager', 'owner console', 'command center', 'master controls', 'hub', 'main console'],
  },
  {
    id: 'ai-search-manager',
    name: 'AI Search Database Manager',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/ai-search-manager',
    url: '/ai-search-manager',
    purpose: 'The workstation console for every AI search in the Service OS (the Owner, 2026-12-03): the Turbo AI Powered Search corpus and provider roster with true statuses, the Super Speedy AI knowledge base and task tools, the Pepper Lists catalog and connector registry, upload connectors that push database records (products, services, businesses, places, people, things, parts) into the live searches, and the activity feed every surface flows back into. Connected from the Appliance Manager dashboard.',
    access: 'Staff (workstation roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'DISPATCHER'],
    actions: ['Browse the Turbo Search corpus by type', 'Test Turbo Search, Turbo Ask and Speedy chat live', 'Upload database records into the search corpus or the Pepper Lists catalog', 'Watch the AI activity feed from every surface'],
    related: ['applianceman', 'navigator'],
    keywords: ['ai search', 'turbo search', 'speedy', 'database manager', 'corpus', 'upload connectors', 'search engine'],
  },
  {
    id: 'ai-calendar',
    name: 'Super Speedy AI Calendar',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/ai-calendar',
    url: '/ai-calendar',
    purpose: 'The Super Speedy AI Calendar (PT-307, the Owner 2026-12-03, built 2026-12-04): the AI scheduling brain of the Service OS on the same live booking records — the five arrival windows with their real appointed jobs, the live availability engine verdict per window, the week view, and the awaiting-scheduling queue for the Service Setters. Google Calendar sync is PT-324 and reads NOT_CONNECTED until it is wired and proven.',
    access: 'Staff (workstation roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'DISPATCHER'],
    actions: ['See today and any day by arrival window with the real jobs in each', 'Check the week at a glance', 'Work the awaiting-scheduling queue'],
    related: ['applianceman', 'ai-search-manager', 'navigator'],
    keywords: ['calendar', 'schedule', 'arrival windows', 'appointments', 'speedy ai calendar', 'setters'],
  },
  {
    id: 'wave-platform',
    name: 'Wave Platform — Desktop Organization, Portal Parity & Companies',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/wave-platform',
    url: '/wave-platform',
    purpose: 'The PT-321 + PT-323 + PT-325 wave console (Owner wave approved 2026-12-03, built 2026-12-10): the PT-325 main-menu standard linking every function to its real surface, a Today\'s operations strip computed from live records only, the honest PT-321 Customer Portal parity register (LIVE / PARTIAL / MISSING with route evidence and gaps named), and the PT-323 Multi-Company foundation registry. Tenant isolation is FOUNDATION-ONLY: the company registry and Master oversight are live and core records carry companyId in the schema, but per-tenant branding columns, pricing / inventory / financial separation and row-level enforcement on every route are not yet wired — the console states this plainly and never claims isolation that does not exist.',
    access: 'Staff (workstation roles); companies registry is Master only (COMPANY_OWNER)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'DISPATCHER'],
    actions: ['Open every main-menu function on its real surface', 'Read the PT-321 portal parity register with evidence and gaps', 'Master only: register companies and read company-scoped summary counts'],
    related: ['applianceman', 'navigator', 'book-os', 'crm'],
    keywords: ['wave platform', 'desktop organization', 'portal parity', 'multi-company', 'companies', 'tenant', 'pt-321', 'pt-323', 'pt-325', 'main menu'],
  },
  {
    id: 'integrations',
    name: 'Integrations Hub',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/integrations',
    url: '/integrations',
    purpose: 'The integrations registry (PT-324, built 2026-12-04): every external system the Service OS touches, its true state, and the exact gate on anything not connected. Google Business Profile is a first-class entry — verified profile, the Service OS booking link with google/gbp attribution, the captured Google review link for the review platform, and the Flywheel daily/weekly/monthly update cadence — with the deep API sync honestly marked as application-gated by Google. Nothing in the registry is dressed up: a NOT_CONNECTED state always names the step that unblocks it.',
    access: 'Staff (workstation roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'DISPATCHER'],
    actions: ['See every integration and its true state', 'See the exact gate on a disconnected system', 'Open the Google Business Profile record'],
    related: ['call-center', 'lead-center', 'navigator'],
    keywords: ['integrations', 'connections', 'google business', 'gbp', 'twilio', 'stripe', 'quickbooks', 'zapier'],
  },
  {
    id: 'call-center',
    name: 'Call Center — Speedy Dialer',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/call-center',
    url: '/call-center',
    purpose: 'The call-center workspace (PT-322) and the home of the Speedy.io AI dialer (adopted 2026-12-04): the call queue is the live Lead Center board, worked fastest-first by the recorded speed-to-lead. Telephony is DISABLED and there is deliberately no dial endpoint: outbound calling waits on the Twilio ISV steps the Owner owns (master account + billing, Trust Hub Primary Profile + ISV classification, per-company A2P registration) and the TCPA/TSR legal review (consent evidence, DNC suppression, calling windows, recording and AI disclosure). The status endpoint reports the gates truthfully from the environment.',
    access: 'Staff (workstation roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'DISPATCHER'],
    actions: ['See the dialer status and its activation gates', 'Work the call queue from the live Lead Center board', 'Open a lead in the Lead Center'],
    related: ['lead-center', 'ai-calendar', 'navigator'],
    keywords: ['call center', 'dialer', 'speedy.io', 'speedy dialer', 'twilio', 'calls', 'queue'],
  },
  {
    id: 'lead-center',
    name: 'Lead Center',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/lead-center',
    url: '/lead-center',
    purpose: 'The Lead Center (PT-314, the Owner 2026-12-03, built 2026-12-04): every lead on one board in the six pipeline stages the Owner set — Qualified, Service need confirmed, Estimate sent, Customer reviewing quote, Booked, Converted to service appointment — plus Lost. It is the home of the Speedy.io lead engine: the speed-to-lead clock measures minutes from a lead\'s arrival to the first recorded staff touch, over the same live CRM connection and booking records (no parallel lead store). Booked and Converted are derived from the linked booking, never set by hand. The dialer stays DISABLED until the Twilio ISV steps and the TCPA legal review clear.',
    access: 'Staff (workstation roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'DISPATCHER'],
    actions: ['Work the pipeline board in the six stages', 'Move a lead\'s stage (stored stages only)', 'Watch the speed-to-lead median and the unmeasured count'],
    related: ['applianceman', 'ai-calendar', 'navigator'],
    keywords: ['leads', 'pipeline', 'lead center', 'speedy.io', 'speed to lead', 'crm', 'setters'],
  },
  {
    id: 'wave-ops',
    name: 'Wave Ops — Dispatch, Intake, Work Orders',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/wave-ops',
    url: '/wave-ops',
    purpose: 'The PT-308 operations wave console (approved by the Owner 2026-12-03 as the full PT-308 wave): the dispatch board (today and upcoming jobs, the P1/P2 emergency and same-day lane, technician availability and workload, match-score ranking from dispatchOps that sorts only and never blocks — Service Setters assign and override manually), the Business Dashboard tiles from real records only (recorded-payment revenue, completed and scheduled jobs, new service requests, active technicians, jobs in progress, pending estimates, outstanding invoices, and customer satisfaction only when real reviews exist), the PT-309 unified intake view over the existing universal intake records (by source, category and priority, with booking status tracking), the PT-310 work-order record by reference (property, equipment, problem, assignment, schedule, Before/During/After photos as separate fields with present/missing state, diagnosis, parts, labor, signature/approval and completion — assembled from the same booking and customer records the CRM serves, no parallel store), and the PT-311 estimates summary priced from the locked book (residential $99 diagnostic credited toward $210 flat labor, property managers $45/$185, commercial written quote only).',
    access: 'Staff (workstation roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'DISPATCHER'],
    actions: ['See today\'s dispatch board and the emergency lane', 'See technician availability and workload', 'Review unified intake by source, category and priority', 'Open a work order by booking reference', 'See estimates by status against the locked price book'],
    related: ['lead-center', 'call-center', 'ai-calendar', 'navigator'],
    keywords: ['wave ops', 'dispatch board', 'intake', 'work order', 'estimates', 'dashboard', 'pt-308', 'pt-309', 'pt-310', 'pt-311'],
  },
  {
    id: 'communications',
    name: 'Communications Center',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/communications',
    url: '/communications',
    purpose: 'The communications layer (PT-313, built 2026-12-04): every customer-facing message the platform can send — the notification templates in code, the channel readiness (email live through Resend, WhatsApp per settings, SMS honestly NOT_CONNECTED), and the automated event map (booking confirmation, reminders, estimate sends, the review-funnel ask, Track My Tech step alerts). Automated messages send only on templates the Owner has approved; SMS waits on the Twilio ISV steps and the TCPA legal review.',
    access: 'Staff (workstation roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'DISPATCHER', 'MARKETING_MANAGER'],
    actions: ['See every message template and its channel', 'See the automated event map and its true states', 'See the exact gate on SMS'],
    related: ['lead-center', 'call-center', 'integrations'],
    keywords: ['communications', 'templates', 'messages', 'sms', 'email', 'notifications', 'alerts'],
  },
  {
    id: 'campaigns',
    name: 'Campaigns Console',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/campaigns',
    url: '/campaigns',
    purpose: 'The marketing campaigns layer (PT-316, built 2026-12-04): one board over the daily organic campaign engine (batches and record counts) plus the paid-campaign registry whose states Pepper verifies in the ad accounts — the Total Home set paused awaiting the Owner’s unpause, the PepperLists Brand Defense live at $5/day, the GBP Flywheel drafting behind per-item approval. Campaigns launch only on the Owner’s approval of copy and audience; enabling, funding, budget and bid changes are always his tap.',
    access: 'Staff (workstation roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'MARKETING_MANAGER', 'AD_SPECIALIST'],
    actions: ['See the campaign engine totals and recent batches', 'See every paid campaign and its verified state', 'See what awaits the Owner’s tap'],
    related: ['integrations', 'communications', 'intelligence'],
    keywords: ['campaigns', 'marketing', 'google ads', 'batches', 'flywheel', 'registry'],
  },
  {
    id: 'direct',
    name: 'Top Speed Direct',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/direct',
    url: '/direct',
    purpose: 'The consent-first direct-marketing foundation (PT-400, built 2026-12-08, ported from the Top Speed Direct 5.0 Codex 57 starter’s implemented core — the Node tree was read as reference, never run): contacts carry channel-specific consent (email consent and SMS consent are separate) with consent evidence recorded on the contact — any consent claimed without evidence is refused, and unknown or absent consent is always ineligible (the PT-319 rule). Campaigns (email or SMS) move create → approve → queue → simulate under rolling frequency caps (at most 2 email campaigns per 7 days and 2 SMS campaigns per 30 days, all messages treated as promotional, enforced at queue time and again per contact). Suppression cancels a contact’s queued messages, clears both consents, and is re-checked at simulate time; suppressions written for outbound lists are stored only as SHA-256 hashes (the PT-319 pattern), while the Direct contact record itself is an internal staff record whose consent evidence stays visible to staff. Partner, appliance, publication, booking and event records ride along, and every operation writes the audit log. Sending is SIMULATION ONLY: Direct is wired to no provider send path — Resend (email) and Twilio (SMS) exist as separate platform pieces but read NOT_CONNECTED for Direct, no real message is ever sent from here, and the package’s production gates (STOP/HELP processing, signed unsubscribe links and a preference center, verified inbound webhooks, quiet hours and DNC with TCPA/CAN-SPAM review, durable provider queues, tenant RBAC and independent legal/security review) are recorded in the console as the go-live checklist, with live sending additionally requiring the Owner’s separate authorisation. Partner restrictions are stored, not enforced — the package README’s stated limitation, carried honestly. It sits beside the Communications Center (PT-313, templates and automated event messages) and the Campaigns Console (PT-316, organic engine and paid registry) by reference; Direct is its own console and neither surface is changed by it.',
    access: 'Staff (workstation roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'MARKETING_MANAGER', 'AD_SPECIALIST'],
    actions: ['See every Direct contact with its per-channel consent, evidence and suppression state', 'Create a contact with documented channel-specific consent (evidence required)', 'Suppress a contact — queued messages cancel and hashed suppression rows are written', 'Create a campaign (email or SMS) and move it draft → approved → queued → simulated', 'See the queued / simulated / suppressed message counts and the rolling frequency caps', 'See the provider states (NOT_CONNECTED) and the recorded go-live gate checklist', 'Create partner, appliance, publication, booking and event records', 'Read the Direct audit log'],
    related: ['communications', 'campaigns', 'recovery'],
    keywords: ['direct', 'top speed direct', 'direct marketing', 'speedmail', 'speedtext', 'email campaigns', 'sms campaigns', 'consent', 'consent evidence', 'suppression', 'frequency cap', 'simulation', 'simulated sending', 'codex 57'],
  },
  {
    id: 'geosearch',
    name: 'Top Speed GeoSearch',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/geosearch',
    url: '/geosearch',
    purpose: 'The 12-module location platform (PT-408, built 2026-12-09, ported from the Top Speed GeoSearch Codex 62 starter — the Node/PostGIS tree was read as reference, never run): GeoSearch and GeoDetect resolve coverage by city name, 5-digit ZIP or GPS point-in-polygon over ACTIVE territories; GeoPages renders an area page per active territory and GeoIndex serves its sitemap; GeoMatch ranks available, skill-matching technicians by straight-line distance (never an ETA, and scores sort only — matching never blocks); GeoDispatch is manual assignment only; GeoTrack holds staff-only technician location updates (coordinates are never public, and customer coordinates are never persisted by search); GeoPulse counts searches per territory; GeoRank, GeoAds and GeoExpand ingest metrics manually only — Search Console, Bing, Google Business Profile, Google Ads, maps/routing and reverse geocoding all read NOT_CONNECTED for GeoSearch, rankings are never fabricated, and no spend runs through this module. The 12 seeded territories are the locked original-12 matcher cities (the package seeded Coconut Creek and Deerfield Beach instead of North Lauderdale and Davie — the port follows the locked list and flags it), and ALL of them start INACTIVE with empty ZIP lists and no boundaries, exactly the package’s activation rule: coverage, ZIPs and polygons must be verified before activation, which is the Owner’s call per territory. A GeoSearch booking is a request record in the GeoSearch tables only — it never creates a Book OS job; the Service OS booking intake stays the single booking authority.',
    access: 'Public search + area pages; staff (workstation roles) for the console and every admin action',
    accessLabel: 'PUBLIC + STAFF ADMIN',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'MARKETING_MANAGER', 'AD_SPECIALIST'],
    actions: ['Search coverage by city, ZIP or GPS (public, active territories only)', 'See all 12 modules with their honest states and the NOT_CONNECTED provider list', 'See every territory with its active state, ZIP list and boundary state', 'Activate or update a territory (active flag, ZIPs, GeoJSON boundary) after coverage verification', 'Add a technician with service skills and update a technician location + availability', 'Run a match (available, skilled, fresh position, straight-line meters)', 'Manually dispatch a requested booking to an available, skill-matching technician', 'Ingest a manual metric for any of the 12 modules', 'See the GeoPulse search counts, recent bookings and the go-live gate checklist'],
    related: ['navigator', 'intelligence', 'direct'],
    keywords: ['geosearch', 'geodetect', 'geopages', 'geoindex', 'georank', 'geoads', 'geomatch', 'geodispatch', 'geotrack', 'geopulse', 'geoexpand', 'geoapi', 'territories', 'coverage', 'zip', 'gps', 'polygon', 'technician match', 'codex 62'],
  },
  {
    id: 'ad-network',
    name: 'Ad Network',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/ad-network',
    url: '/ad-network',
    purpose: 'The paid network-campaign layer (PT-371, built 2026-12-07, ported from the Codex starter’s model): campaigns carry per-channel budgets plus an optimization reserve in integer cents that must sum exactly to the lifetime cap, a ZIP launch gate (verified service ZIP codes imported from the Service OS — a campaign with no ZIPs stays VALIDATION_FAILED and cannot launch), owner-only approval with the approver taken from the signed-in session, and conversion events deduplicated by event key, consent-gated for tracking events, and reconciled against real bookings (reported counts beside the verified booking count). Publishing records workflow state only — no ad account is contacted and no money is spent; channel activation, budgets and funding in the ad accounts are the Owner’s tap.',
    access: 'Staff (workstation roles); approval is owner-only',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'MARKETING_MANAGER', 'AD_SPECIALIST'],
    actions: ['See every Ad Network campaign with its channel budgets, reserve and validation state', 'Validate a campaign and submit it for approval', 'Approve or reject a pending campaign (owner only)', 'Publish an approved campaign (records state only)', 'See the conversion event funnel with verified bookings'],
    related: ['campaigns', 'ads-super-system', 'pulsestreet'],
    keywords: ['ad network', 'ads', 'paid campaigns', 'channel budgets', 'reserve', 'zip gate', 'conversion events', 'publisher network'],
  },
  {
    id: 'fly-network',
    name: 'FLY Network (FlyOS)',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/fly',
    url: '/fly',
    purpose: 'The owned-network serving layer (PT-375, built 2026-12-08, ported from the FLY Enterprise starter): placements keyed by placement key, campaigns reserved against a synthetic capacity of 100,000 outstanding impressions, serving that picks the least-progress ACTIVE campaign in a market and returns an HMAC-signed serve token, impressions and clicks deduped by nonce inside a 300-second token window with auto-complete at target, and an integer-cent delivery ledger (reserve at activation, accrual and refund credit at reconcile). This is the serving layer behind the Ad Network’s publisher channel. Serving is demo and nonbillable — every event carries billable false; FlyPay is ledger-only with no payment rails; the publisher/network split is unset and stays null; the FLY rate card is PROPOSED blueprint data used in no computation; the 647-name brand registry is specification state, not products. Campaign approval and real-placement activation are owner-only, with the decider taken from the signed-in session. PT-376 (2026-12-08) extends the same console with the FLY Global / TeleFly layer, ported from the Fly Global sequel starter: FlySignal records on the FlyFrequency virtual channel map (111 is appliance), TeleFly consent evidence where the latest record for a contact and channel governs, consent-gated simulated messages that fail closed without recorded permission and are never sent (no messaging provider is connected; real sending stays behind the Twilio ISV and TCPA/DNC legal-review gates), FLY network records for leads, publishers and bookings (network-side records only — Lead Center, placements and Book OS stay the systems of record), a budget guard that stops serving when the next impression would exceed a campaign budget, and the Global registry and rate card as PROPOSED specification data used in no computation.',
    access: 'Staff (workstation roles); approval and placement activation are owner-only',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'MARKETING_MANAGER', 'AD_SPECIALIST'],
    actions: ['See every FLY campaign with its workflow state, delivery progress and ledger totals', 'Create a campaign and submit it for approval', 'Approve or reject a pending campaign (owner only)', 'Activate, pause, resume and reconcile a campaign', 'See placements and the demo FlyWall placement', 'Browse the 647-name brand registry and the proposed rate card', 'Record FlySignal records on the FlyFrequency channel map', 'Record TeleFly consent evidence and simulate consent-gated messages (sandbox only — nothing sends)', 'See FLY network records (leads, publishers, bookings)', 'Browse the FLY Global registry, the FlyFrequency map and the proposed Global rate card'],
    related: ['ad-network', 'campaigns', 'pulsestreet'],
    keywords: ['fly', 'flyos', 'flywall', 'placements', 'serve tokens', 'delivery ledger', 'flypay', 'brand registry', 'rate card', 'owned network', 'fly global', 'telefly', 'flysignal', 'flyfrequency', 'consent', 'simulated messages', 'network records', 'budget guard'],
  },
  {
    id: 'everywhere',
    name: 'Top Speed Everywhere',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/everywhere',
    url: '/everywhere',
    purpose: 'The owned advertising network layer (PT-395, built 2026-12-08, ported from the Top Speed Everywhere Master Codex 52 starter’s proven workspace core — the Python tree was read as reference, never run): partner accounts (advertisers, publishers, ambassadors, merchants) under a staff approval flow, owned records in the starter’s kind vocabulary under moderated publication (only the public kinds publish to discovery, and placements publish to the owned Pulse surfaces only; the payout kind is refused outright, exactly as the starter refuses it), an admin-awarded points ledger whose unique reference makes a double award a no-op (points are internal records — no payout, redemption or cash value), and source events (visit / click / served) counted by source code. The Pulse placements ride it: PulseTalk appends labelled sponsored options to Speedy chat replies only when a published placement matches (no match, no change); PulseSearch rides beside Turbo Search’s organic results in a separate sponsored array (organic ranking untouched); PulseReserve serves the real open Book OS windows for today and tomorrow while a PulseReserve placement is published — never invented slots; PulseMap is public discovery over published public records; PulseStreet resolves each approved partner’s source code (QR / share links) into the existing booking attribution contract via ?source= plus the standard utm set. Its two-part advertising model is Ad Share (named by the Owner 2026-12-08; PT-396): Part 1 — partners advertising on Top Speed platforms (the inbound network above, with a rate-card record carried on each placement); Part 2 — Top Speed advertising on partner platforms and setups: outbound campaigns (draft → approved → placed → live → ended, copy booking-first and price-book only — the package’s illustrative prices are refused in copy) placed per partner on their websites, apps, screens, portals and receipts through the partner embed kit (the package’s FlyCast pattern): partners paste the snippet themselves, the embed serves only an approved live campaign for that partner (honest empty state otherwise, never filler), screen/receipt/portal placements are records whose QR resolves through the same tracked go-route, and per-partner results (served / click / visit by source code and campaign) are tracked back here. Google Ads and Meta / Facebook are registered as DRAFT channel records wired by reference to the Ads Super System and the Ad Network (PT-371) — records only: nothing here enables, funds or spends, and campaigns stay DRAFT until the Owner enables them. FlyWall and FlyStream ride the FLY layer (PT-375/376) by reference. The network rate card (listing $19/mo through regional $999+, leads $5–40, bookings $10–50, transactions 3–10%, white label $199+) is Owner-approved advertiser/publisher pricing for advertising services (2026-12-08) — carried as the card, with no billing wired; the package’s repair-side examples ($89 fee, $79/$95 offers) and performance figures stay illustrative, the locked repair price book governs repairs, and PulseRoute is specification only (general area, never exact locations). Staff routes are gated; the only public reads are discovery, PulseReserve, the source redirect and the Ad Share embed (plus its click redirect). PT-397 (2026-12-08) reconciles Ad Share with the Owner’s authoritative Codex 54 package: Part 1 is Ad Share In (the spec’s 18 owned surfaces, each with an honest status), Part 2 is Ad Share Out (the spec’s partner setups), and the Ad Share Exchange connects them — reciprocal agreements a partner proposes with a business model from the spec vocabulary (Swap, Pay, Earn, Credit, Affiliate, Leads, Booking, Commerce, Hybrid, Sponsor, Exclusive, Subscription), the counterparty accepts, and staff activate (activation before acceptance is refused, the starter’s rule); Exchange delivery serves a partner’s published campaign through another partner’s embed under an active agreement, honouring the host’s competitor exclusions and the starter’s 1-credit serve debit. Partners carry the spec’s identity: ADS-<vertical>-##### codes (APL appliance, LND laundry, HIM home improvement, PRT parts, PMG property, SVC services, PUB publisher) and a Connect industry program; membership tiers map onto the approved rate card (Free $0, Connect $19, Local $49, Business $99, Pro $199, Publisher $299, Enterprise $999+, White Label custom); inventory prefixes are PUB- / PLT- / PLC-. PT-398 (2026-12-08) builds the package’s not-implemented list: automatic credit awards on verified events (served-impression batches, qualified referral, completed booking, approved publisher referral) on the same idempotent ledger with the package schedule ADOPTED as final by the Owner on 2026-12-08 (a separate explicit decision from that day’s rate-card approval); credits are nontransferable promotional units, never cash; server-generated QR codes for every partner and placement; the Connect widget script served from the platform’s real domain (data-publisher / data-placement / data-category) plus the embed JSON API form; partner domain verification by DNS TXT or HTTPS file token checks the system actually performs (states move only on a real check result); signed impression tokens (HMAC, 1-hour) with view/click deduplication and per-viewer frequency caps in delivery; and the referral chain (referred → qualified → interacted → booked → completed → compensated) with booking-reference deduplication closing into per-partner statements and settlements that close as PAYABLE records — cash payouts are NOT executed, Stripe is not connected, settlements sit on the NOT_CONNECTED rail honestly labelled unpaid. The package’s growth figures are simulations, its compensation ranges and five-business pilot / Founding Partners 100 are proposals and plans recorded in the registry — no partner is contacted or enrolled from here. PT-399 (2026-12-08) adds the Ad Share Publishing OS (Codex 55), the syndication layer inside this area: channels owned by approved partners carrying a blocked-category policy list and an active flag; items under admin review inside a release–expiry window (expiry must exceed release, default 7 days; every edit bumps the version, stores a snapshot of the new row, returns the item to draft and resets every channel permission on it); an item serves on a channel only when that channel’s owner permits it (the item owner requests, the channel owner permits or denies); an event log records every action; and a per-channel balance ledger records benefits − loss − costs in cents (records only — no payments). The channel feed — approved × permitted × in-window × category not blocked, newest release first, sponsored items labelled in every payload — is served from this platform to the owned surfaces (FlyPages / Publishing placements read it); there is NO live external syndication and NO external publisher SDK in this build, exactly as the package’s own README limits it. PT-431 (2026-12-10) completes the missing-types catalog in the same Everywhere area: 13 Pulse types, 8 Speed/Screen/FlySubscribe/Micro-Apps types, 21 grouped FLY names with FlyStream confirmed rather than duplicated, and 11 Ads formats, each live, mapped, partial, reference, specification or adapter-gated at its true rail with an exact gate; no duplicate system, spend, billing or fake delivery.',
    access: 'Staff (workstation roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'MARKETING_MANAGER', 'AD_SPECIALIST'],
    actions: ['See every Everywhere partner with its approval state, source code and points balance', 'Create a partner and approve, reject or suspend it', 'Create a network record and moderate it (approve, publish, close, cancel)', 'Award points with an idempotent reference and see balances', 'See Pulse placement formats and which are live, plus the PulseReserve availability preview', 'Create an Ad Share outbound campaign and move it draft → approved → placed → live → ended', 'Create a per-partner Ad Share placement (web, screen, receipt, portal) and move it to live', 'Open a partner’s Ad Share embed kit — embed URL, copy-ready snippet and tracked QR destination', 'See per-partner Ad Share results (served, clicks, visits by campaign)', 'See the Google Ads and Meta channel records (DRAFT — no spend) beside the owned channels', 'Run the campaign simulator over your own labelled assumptions', 'Browse the Advertising OS module registry and the AdGrid tiers (specification labelled)', 'Propose an Ad Share Exchange agreement (business model + terms), accept as counterparty, and activate it once accepted', 'Award scheduled credits by verified event and redeem credits for impressions (schedule ADOPTED — the Owner, 2026-12-08)', 'Start a partner domain verification (DNS TXT or file token) and run the real check', 'Walk a referral down the chain (referred → qualified → interacted → booked → completed) and close it into a settlement statement', 'Download a partner or placement QR code (SVG) for the tracked go-route', 'Copy the Connect widget snippet (data-publisher) for a partner’s own site', 'Open a Publishing OS channel for an approved partner and set its blocked-category policy', 'Create a Publishing OS item, submit it for admin review, request a channel and — as the channel owner — permit or deny it', 'Preview the public Publishing OS channel feed (approved × permitted × in-window × not blocked, sponsored labelled)', 'Record a Publishing OS channel balance row (benefits − loss − costs — records only, no payments)'],
    related: ['ad-network', 'fly-network', 'ads-super-system', 'turbo-search-site', 'navigator', 'pulsestreet'],
    keywords: ['everywhere', 'top speed everywhere', 'intentpulse', 'pulse', 'pulsetalk', 'pulsesearch', 'pulsereserve', 'pulsemap', 'pulsestreet', 'ambassador', 'publisher', 'advertiser', 'points ledger', 'source code', 'qr', 'adgrid', 'advertising os', 'codex 52', 'ad share', 'shared advertising', 'flycast', 'embed kit', 'embed', 'outbound campaigns', 'partner placements', 'reciprocal advertising', 'ad share in', 'ad share out', 'exchange', 'agreements', 'credits', 'proposed schedule', 'ads-apl', 'partner code', 'verticals', 'membership tiers', 'verification', 'dns txt', 'referral chain', 'settlements', 'payable', 'widget', 'frequency cap', 'impression token', 'codex 54', 'publishing os', 'publishing', 'syndication', 'channel feed', 'flypages', 'codex 55', 'pulsetap', 'pulsescan', 'pulsecast', 'pulsereceipt', 'pulsewifi', 'pulseaudio', 'pulseinvoice', 'pulselive', 'pulseprint', 'geopulse', 'timepulse', 'weatherpulse', 'sequencepulse', 'speedembed', 'speedtag', 'speedtext', 'speedvoice', 'speedlink', 'screennet', 'flysubscribe', 'micro-apps', 'flytransit', 'flybillboard', 'flywrap', 'flytunnel', 'flyradio', 'flypodcast', 'flycast tv', 'flygame', 'flyreserve', 'flyeverywhere', 'flyboost', 'flytrack', 'flydash', 'flygauge', 'flyflag', 'flypit', 'flygrid', 'flycircuit', 'flyticker', 'flylap', 'live ads', 'action ads', 'route ads', 'reserve ads', 'smart ads', 'rescue ads', 'community ads', 'inventory ads', 'broadcast ads', 'interactive ads', 'demand ads'],
  },
  {
    id: 'pulsestreet',
    name: 'PulseStreet',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/pulsestreet',
    url: '/pulsestreet',
    purpose: 'The PulseStreet system (PT-423, built 2026-12-09 from the Owner’s PulseStreet package — the base delivery network plus the Enterprise v2 layer, rebuilt into the Service OS on the one shared backend; not the Everywhere PulseStreet source-code surface, which is a separate feature of the Everywhere area). Base layer: PulseStreet campaigns (headline, body, HTTPS destination, media, the 14 delivery channels — Counter, Paper, Mobile, Tap, Scan, Cast, Receipt, WiFi, Audio, Book, Invoice, Live, Print, Beacon — city, weather tag, hours, priority, category and a previous-played sequence gate) with a draft / active / paused lifecycle; the targeting engine is the package engine’s exact math — active + channel + city (case-insensitive) + weather + hour in the device timezone + blocked categories excluded + sequence gate, scored priority + 100 × conversions / (plays + 100). PulsePassport devices carry a channel, city, timezone, manually supplied weather (labelled manual — there is no live weather feed) and blocked categories; each device secret is issued once and stored SHA-256 hashed. The PulseFrame player (at /pulsestreet-player) is a fixed two-zone display — media zone + copy/CTA zone, muted autoplay — that pulls the device feed and reports play events. Scan links redirect through the tracked go-route with source + utm stamping and record clicks — clicks are never verified bookings. PulseStudio generates template drafts only (not connected AI). PulseRevenue is a records-only split ledger: the split bps is supplied per record and never defaulted, and every entry sits UNPAID on the NOT_CONNECTED rail — no payment, charge or payout is possible. Conversions are recorded by staff through the trusted admin path only and are not verified bookings. PulseMarket aggregates recorded events (plays / clicks / conversions) — recorded events, not external market demand. Enterprise v2 layer (the package’s own separate records layer, kept unmerged from the base engine exactly as the source scopes it): create/read records for the 13 kinds with the source’s exact schemas and validation (integer cents as safe integers 0..100,000,000, quantity/capacity nonzero, reference fields must point at existing records; record status is a descriptive field, not an enforced lifecycle), organised in the console by division — Technologies (devices, deployments, maintenance, procurement), Exchange (inventory, reservations), Partners (partners, agreements), Intelligence (events, analytics), Manufacturing (products, components, BOM), Local (territories), Enterprise (accounts, campaigns). Exchange reservations run the source’s transactional capacity check (reserved units + new units must not exceed inventory capacity; total = priceCents × units) and are capacity holds — not payments and not time-slot bookings. Intelligence events are deduplicated by event id and scored with the smoothed score (conversions + 1) / (plays + 20) — a smoothed score, not trained AI. The dashboard carries the fixed pilot plan (the source’s exact 6 lines, planned total 52,500 cents, every line planned — a plan, never spent or committed money), procurement totals from manually entered records (estimates; no procurement is executed), the reservations list, per-campaign analytics, and the manufacturing BOM rollup (planning only). A clearly-labelled DEMO device (published demo secret), DEMO campaign, DEMO scan link and DEMO Enterprise record set are seeded so the console, player, feed, capacity check and dashboard can be verified live; there is no customer data in any seed. Staff routes are gated; the only public surfaces are the PulseFrame player page, the device feed / play-event endpoints (device-secret gated) and the scan-link redirect. PT-439 (2026-12-10) integrates the Owner\'s PulseStreet Partnership Playbook PDF + Codex ZIP (same playbook in both; ZIP pilot read as reference, never run) as a Partnership layer in this console: 18 partner categories with placement surfaces and decision makers, the 81-prospect acquisition order, distribution surfaces and the ten Share models, partner-protection rules enforced before publication (blocked category refused; tightening flags campaigns for review), network flow and 100-location mix with the worked revenue example, $525/$100 pilot budgets, founding-partner offer and pitch, preparation/minimum-launch/CRM fields/sales process, PROPOSED terms ($10–25 BookShare, 20–30% RevenueShare — not adopted) with agreement checklist and PS- identifier scheme, city targets, 90-day schedule and daily rhythm, acquisition department and launch checklist, gateway partners and anchor order, partner levels and the 20-product Pulse family (permission-gated), dwell table and 8-criterion prospect scoring (A≥64/B≥48/C≥32), 14 industry programs, business passport and recruitment math (one-time rewards only, no multi-level), BRW-01..08 territories, PROPOSED test pricing and milestones, software/department/division maps, and cross-links to FLY, Everywhere/Ad Share, BookPOS and Book OS. Staff-entered prospect CRM records (PS-P refs, prospect→active workflow), consent-gated referral attribution records (bookings stay in Book OS) and idempotent records-only completion credits on the UNPAID/NOT_CONNECTED rail at staff-supplied amounts — the ZIP pilot\'s fixed credit is not adopted. No partner invented, contacted or enrolled; named prospects stay UNVERIFIED; no outreach sent. PT-446 (2026-12-10) builds the PulseStreet Enterprise SUPER PLATFORM from the Owner\'s Enterprise PDF + Codex ZIP (reference-only, ZIP never executed): full 124-channel catalog (80 Enterprise + 44 PulseStreet 4.0 interactive/equipment/lifecycle/physical; Physical 20, Digital 39, Transactions 33, Transportation 5, Telecom 12, Proximity 1, Venues 14) plus 4.0 roadmap registries (exchange models, AI modules, targeting, measurement, industry networks, creative compiler, command departments, adapters — all gated honestly) with honest status — 14 LIVE_RAIL on the existing campaign/device/scan rails, rest ADAPTER_GATED or VENUE_CATEGORY with exact gates; 20 intelligence modules, 10 hardware types, 20 software systems, 12 exchange/partner types, 10-venue deployment matrix + 6 phases, PROPOSED economics with working revenue/equipment simulators and worked example, CapacityPulse illustrative decision endpoint, customer journey, integrations and corporate map — all in the /pulsestreet console with staff-gated /pulsestreet/super endpoints. No outreach, spend, payment or third-party delivery; pricing PROPOSED/illustrative.',
    access: 'Staff (workstation roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'MARKETING_MANAGER', 'AD_SPECIALIST'],
    actions: ['See every PulseStreet campaign with its lifecycle state, targeting fields and recorded plays, clicks and conversions', 'Create, edit, activate, pause and delete a PulseStreet campaign', 'Register a PulsePassport device and copy its one-time secret; update its manual weather, city, channel and blocked categories; rotate or delete a device', 'Open the PulseFrame player and run it with a device secret (the demo device secret is in the console)', 'Create a tracked scan link and copy its go-route URL for QR or NFC use', 'Generate a PulseStudio template draft from a business and an offer', 'Record a PulseRevenue split (records only — UNPAID, NOT_CONNECTED rail) and a staff-recorded conversion', 'See PulseMarket recorded-event aggregates by campaign and type', 'Create and read Enterprise records across the 13 kinds, organised by division (Technologies, Exchange, Partners, Intelligence, Manufacturing, Local, Enterprise)', 'Reserve Enterprise inventory against the transactional capacity check (capacity holds — not payments, not time-slot bookings)', 'Record a deduplicated Enterprise event and see per-campaign analytics with the smoothed score', 'Browse the Enterprise Super Platform: 80 channels with rail status, intelligence/hardware/software/exchange registries, deployment matrix, PROPOSED economics simulators and CapacityPulse decision', 'See the Enterprise dashboard: the fixed pilot plan (planned, never spent), procurement estimates, reservations, analytics and the manufacturing BOM rollup'],
    related: ['fly-network', 'everywhere', 'ad-network'],
    keywords: ['pulsestreet', 'pulse street', 'pulseframe', 'pulsepassport', 'pulsestudio', 'pulserevenue', 'pulsemarket', 'street advertising', 'counter screens', 'cast', 'scan links', 'qr', 'nfc', 'device feed', 'enterprise v2', 'reservations', 'capacity holds', 'pilot plan', 'bom', 'divisions', 'partnership playbook', 'partner categories', 'acquisition order', 'share models', 'bookshare', 'revenueshare', 'partner protection', 'founding partner', 'prospect scoring', 'territories', 'brw', 'gateway partners', 'industry programs', 'business passport', 'super platform', 'enterprise super', '124 channels', 'capacitypulse', 'revenue simulator', 'equipment simulator', 'deployment matrix', 'pulsebeacon', 'pulsewifi', 'pulsecast'],
  },
  {
    id: 'top-speed-360-care',
    name: 'Top Speed 360 Care',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/360-care',
    url: '/360-care',
    purpose: 'Top Speed 360 Care (PT-424, built 2026-12-09 from the Owner’s 360 Care package — the base scaffold plus the Enterprise v2 layer, rebuilt into the Service OS on the one shared backend as ONE system). Base layer: the package’s 25 record modules (appliances, memberships, bookings, inspections, maintenance, observations, warranty, savings, estimates, repairs, parts, installations, replacements, tradeins, partners, properties, equipment, consultations, alerts, invoices, referrals, service-history, technicians, campaigns, training) sharing the scaffold’s record schema (title, the 7-value status enum, notes, optional assetId, amountCents, dueDate) with account isolation keyed on the EXISTING Service OS customer account — Top Speed One is the Service OS account, and no parallel account or tenant system exists here. assetId must reference an appliances/equipment record of the same account, and every record creation writes an audit entry, exactly as the scaffold did. SpeedCare memberships carry the package’s exact plan catalog (basic 999¢/0 visits, plus 1999¢/1, 360 3999¢/2, commercial-essential 9900¢, commercial-business 24900¢, commercial-enterprise 49900¢) with EVERY price labelled PROPOSED — not adopted, not sellable: membership records, an entitlement ledger (records only), cancellation records and annual visit quotas counted from the plan; no checkout, no charges, no public sales copy, and a visible legal-review gate (Florida Chapter 634 review required before selling). Product families sit over the modules as console sections: SpeedCare; SpeedReserve/SpeedFix/SpeedRescue (bookings/estimates/repairs by REFERENCE — Book OS stays the single booking authority, these records never dispatch anyone); SpeedHealth/SpeedPredict/SpeedMonitor/SpeedLife (observations with timestamps, provenance and confidence; health = the mean of observation scores, labelled a health score, not a failure probability; no fabricated readings); SpeedPassport/SpeedTrack (appliances + warranty + service-history + parts; signed-QR links represented as records only, no live links issued); SpeedAssist/SpeedExpert (consultations with a hazard-escalation flag for electrical/gas); SpeedSave/SpeedCredit/SpeedFlex (the savings() calculator is customer-owned math — the platform holds no funds; credits are promotional records, separate from savings; financing is regulated third-party referral records only, no pooled funds); SpeedProtect/Warranty Assist (coverage document tracking + provider referral records; no claim guarantees, no underwriting); SpeedInspect/SpeedTrade/SpeedReplace/SpeedInstall/SpeedParts/SpeedRestore; SpeedFleet/Appliance Pro (equipment + properties + maintenance, commercial tiers PROPOSED); SpeedProperty (owner/tenant role fields, approval thresholds and expenses as records); SpeedConnect/Appliance Exchange (partners + referrals with disclosed-fee fields; no fake availability); and a PulseStreet cross-reference (the campaigns module links to the live /pulsestreet console). Enterprise layer (same build): the 16 systems (Care, Warranty, Repair, Predict, Retail, Property, Commercial, Parts, Exchange, Rewards, Finance, Passport, Quality, Intelligence, Partner, Lifecycle) as the dedicated-workflow layer over the 25 modules — record flows, never described as complete business workflows; the exact 10 fixed-price packages (Video consultation 1900¢ through Whole-home inspection 24900¢) served with pricingStatus proposed and labelled PROPOSED everywhere — not sellable, no checkout, and never presented as the adopted repair rate card; repair cost screening with the source’s exact math (ratio repair/replacement: under .4 Consider repair, under .65 Compare options, else Consider replacement) and its disclaimer on every result — screening only, never a quote; the booking-record state machine (requested→scheduled/cancelled, scheduled→active/cancelled, active→completed/attention, attention→scheduled/cancelled, completed/cancelled terminal) enforced server-side for staff with a concurrency-safe update and an audit entry per transition, on 360 Care booking RECORDS only; an append-only promotional credit ledger (idempotent grants/redemptions, balance never negative, expiry disclosure, audit-logged) — noncash promotional units, never money; the +20 brand catalog entries (SpeedPass, OnDemand, 365, Bank as tracking only, Rewards, Bundle, Share, Access, Now, Direct, Quote, Match, Second, Care Home, Business, Rental, Retail, Certified, Transfer, Concierge); the marketplace record flow (consented request → scoped bids → comparison → ONE quote approved transactionally with the other bids superseded in the same transaction → completion documentation → dispute record) with no fabricated ratings or availability; family accounts as household permission/revocation records on the account; white-label tiers ($49/$149/$299/$999+) labelled PROPOSED with tenant branding and domain-verification RECORDS (a recorded state, not a DNS check); industry intelligence gated on consent + anonymization + a minimum sample of 30 records + a bias disclosure (below the minimum, aggregates are withheld); guarantees as document records only under the legal-review gate; and predictive monitoring surfacing only sensor-verified observation records with timestamps, confidence, escalation and human-review flags. Integration adapters (Stripe, Resend, Twilio, Google Maps, OpenAI, manufacturer APIs) exist as NOT_CONNECTED sandbox contracts only — no invented endpoints, no credentials, no live charges. DEMO seed records (a demo appliance with two observations scoring 80/90, a demo membership, warranty, booking record and a demo promotional credit grant) are seeded so the console, health math and quotas can be verified live; no customer data is in any seed. Every route is staff-gated; signed out, the console shows only the customer front door.',
    access: 'Staff (workstation roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['DISPATCHER', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['See record counts across the 25 modules, the audit count and the recent audit trail', 'Create a care record in any module for a customer account (asset references must stay inside the same account) and browse records by module and account', 'Create a SpeedCare membership record from the PROPOSED plan catalog and see its entitlement ledger, cancellations and annual visit quota', 'See per-asset health scores (mean of observation scores — not a failure probability) with the underlying observations', 'Run the SpeedSave savings calculator (customer-owned math; no funds held)', 'Run the Enterprise repair cost screening (screening only, never a quote, disclaimer on every result)', 'Move a 360 Care booking record through the state machine (staff-only, concurrency-checked, audited)', 'Grant or redeem promotional credits on the append-only ledger (idempotent, balance never negative, expiry disclosed) and read an account balance', 'Approve exactly one marketplace quote transactionally (competing bids are superseded in the same transaction)', 'Revoke a household (family account) permission record, audited', 'Browse the 16 Enterprise systems, the 10 PROPOSED fixed-price packages, the +20 brand catalog and the PROPOSED white-label tiers', 'Read the industry-intelligence gate (consent, anonymization, minimum sample, bias disclosure)', 'See the six integration adapter contracts, all NOT_CONNECTED'],
    related: ['pulsestreet', 'sensor-network', 'everywhere', 'navigator'],
    keywords: ['360 care', 'top speed 360', 'speedcare', 'memberships', 'care plans', 'proposed plans', 'health score', 'observations', 'speedhealth', 'speedpassport', 'speedsave', 'promotional credits', 'credit ledger', 'repair screening', 'repair decision', 'booking transitions', 'state machine', 'enterprise', '16 systems', 'fixed-price packages', 'white label', 'marketplace', 'quote approval', 'family accounts', 'top speed one', 'chapter 634', 'adapter contracts'],
  },
  {
    id: 'laundromat-division',
    name: 'Top Speed Laundromat — Commercial Division',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/laundry',
    url: '/laundry',
    purpose: 'The Top Speed Laundromat — Commercial Division (PT-426, built 2026-12-09 from the Owner’s Doorman Laundry + Laundry Pro packages, rebuilt into the Service OS on the one shared backend as ONE laundry platform). A commercial division of Top Speed, in the commercial family alongside Appliance Pro and the commercial services. Doorman Laundry is the division’s operating service line: five service modes preserved exactly (self $0, assist $10 flat, dropoff wash & fold $1.75/lb with a $15 minimum, delivery full-service $2.25/lb with a $25 minimum, transport-only $10 flat; rush +$10) with the package quote() math ported exactly — and EVERY price labelled PROPOSED, the source’s own label for its test prices, never an adopted rate card; machine costs are paid separately to the partner laundromat and are never in an order total. Each mode carries its own status path from the package (self 3 steps, assist 4, dropoff 7, delivery 9, transport 5) and order updates enforce the package canMove() rule server-side — one step at a time, cancellation only from booked — with an event record per transition. Locations, staff (doorman / driver / manager; assignment must match the order’s location), stations (published on the public page ONLY when permission is recorded for them) and expenses (integer cents) are location-isolated. An order’s paid flag is a MANUAL record only — no payment is processed anywhere in the division and no card details are ever stored. The per-location report is cash collected minus entered expenses — not audited profit, the source’s own wording. The public Doorman page (topspeedserviceos.com/doorman, “Doorman Laundry by Top Speed”) lists locations and permitted stations, takes bookings through the fleet intake shield (a tripped honeypot or discarded shield verdict returns a fake success and records nothing), and tracks an order by its private tracking ID returning id / status / total / paid / mode only — never personal information; rush is labelled a request, not a guaranteed SLA. Laundry Pro is the division’s commercial operations backbone: the package’s 21 record modules (accounts, locations, equipment, workorders, contracts, parts, estimates, invoices, payments, providers, maintenance, telemetry, alerts, marketplace, training, campaigns, laundryorders, installations, financing, logistics, development) with the source’s exact field schemas and validate() semantics (integer cents ≥ 0, finite value/weightLb, strings ≤ 4000, name required) and reference integrity (accountId / locationId / equipmentId / workorderId / invoiceId must point at an existing record of the target kind); create and edit both write an audit row in the same flow. Work orders enforce the source transition map exactly (new → scheduled/cancelled; scheduled → dispatched/cancelled; dispatched → in_progress/cancelled; in_progress → waiting_parts/completed/cancelled; waiting_parts → in_progress/cancelled) and start at new. Telemetry uses the source sensorAlert() thresholds (temperature_c > 90 or vibration_mm_s > 7 auto-creates a review alert) labelled ILLUSTRATIVE — not validated safety limits; telemetry records are manually entered / simulated, never live sensor data, and there is no remote equipment control. Payments are manual payment records only, never processed transactions. The dashboard reads accounts / equipment / open jobs / invoiced cents. Roadmap scope carried as records and labels only: commercial service plans $99 / $299 / $799+ labelled PROPOSED (not adopted, not sellable); the laundryorders module references Doorman orders by ID — a reference, never a duplicate; PulseStreet and Ad Share cross-references. Stripe checkout/webhooks, Resend/Twilio, maps routing, manufacturer telemetry APIs, portals and mobile apps are NOT_CONNECTED contract notes only — no credentials, no invented endpoints. DEMO seed data (one demo location with a doorman and a driver, one permitted and one unpermitted demo station, one paid demo delivery order at 4500¢ and one demo expense, plus a small Laundry Pro record set) is seeded so the console, the permission filter and the report can be verified live; no customer data is in any seed. Staff routes are gated; signed out, the console shows only the customer front door.',
    access: 'Staff (workstation roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['DISPATCHER', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['See the division report per location — orders, collected, expenses (cash collected minus entered expenses — not audited profit)', 'Create locations, staff (doorman / driver / manager), van stations (publicly published only when permission is recorded) and expenses', 'Move a Doorman order one step at a time along its mode path (cancellation only from booked), assign location-matched staff and set the manual paid flag — every transition writes an event', 'Browse Doorman orders and their event history', 'Create and edit Laundry Pro records across the 21 modules with reference integrity and a full audit trail', 'Move a commercial work order through the enforced transition map (starts at new)', 'Enter telemetry records (manually entered / simulated) and see over-threshold readings auto-create review alerts under ILLUSTRATIVE thresholds', 'See the Laundry Pro dashboard — accounts, equipment, open jobs, invoiced cents', 'See the PROPOSED commercial service plans ($99 / $299 / $799+) and the NOT_CONNECTED integration contracts'],
    related: ['appliance-pro', 'pulsestreet', 'top-speed-360-care', 'everywhere', 'navigator'],
    keywords: ['laundromat', 'laundromat division', 'commercial division', 'doorman laundry', 'doorman', 'laundry pro', 'laundry', 'wash and fold', 'wash & fold', 'dropoff', 'transport only', 'van stations', 'partner laundromat', 'commercial laundry', 'work orders', 'telemetry', 'proposed prices', 'pt-426'],
  },
  {
    id: 'bookpos',
    name: 'BookPOS — Booking & Qualification Terminals',
    group: 'Bookings, Dispatch & Customers',
    location: 'topspeedserviceos.com/bookpos',
    url: '/bookpos',
    purpose: 'BookPOS (PT-427, built 2026-12-10 from the Owner’s three packages — BookPOS Mobile, Top Speed BookPOS Codex (kiosk layer) and the BookPOS partner/device baseline — integrated as ONE system on the Service OS backend). The Mobile layer is the field request pipeline: five BookPOS hats mapped onto the fleet’s real roles (admin ← Master/managers; connect/setter/dispatcher ← the DISPATCHER tier — the Service Setters are the DISPATCHER tier, and Top Connect field reps hold no Service OS role yet, so the connect hat rides with the intake tier until the planned Top Connect identity bridge lands; tech ← TECHNICIAN / PROVIDER_TECH / PROVIDER_OWNER), the packages’ exact transition machine (new → processing → routed/qualified → reserved → confirmed → assigned → in_progress → completed, with role-gated edges and admin able to perform any edge that EXISTS — never an invented one), optimistic version checks on every transition, an audit row per transition, exact (technician, slot) reservation conflicts blocked across reserved/confirmed/assigned/in_progress/completed (duration-overlap and territory checks are NOT implemented — documented source gaps), confirmation only with explicit customer authorization, client-ID idempotent creation, and the source visibility rule (technicians see requests they own, are assigned to, or that are new/routed). The Kiosk/Merchant layer adds the merged partner registry — one registry carrying BOTH compensation attributes from the two packages (share percent 0–100 AND flat commission cents, integer 0..8900), each recorded per partner at provisioning, NEVER defaulted, and both stamped onto each kiosk booking at creation — token-authenticated kiosk devices (token shown ONCE at provisioning, stored SHA-256 hashed only; model + vendor labels with Square Stand / Square Handheld / Square Terminal presets — labels only, no SDK or live hardware claims), revocation that fails a device’s auth immediately, capacity slots (the baseline’s exact service list and 5-digit ZIP; availability = capacity − non-cancelled bookings, remaining > 0, future only, ordered by start) with TRANSACTIONAL booking creation (slot row locked; full → 409 Slot full; past/unknown → 409 Slot unavailable) and (device, request_key) idempotency (same device + key returns the SAME booking), the baseline status machine (reserved → confirmed/cancelled; confirmed → completed/cancelled; cancelling a PAID booking is refused — Refund required before cancellation), a device-scoped RESERVATION receipt (never a payment receipt), an outbox (booking.reserved/confirmed/completed/cancelled events with unique ids; consumers — Book OS / Dispatch BY REFERENCE — must deduplicate on the event id; staff list unsent events and ack them sent; no live dispatch is fabricated), device ads (merchant-scoped or global, HTTPS-only image/link URLs, approved + in-window + in-scope serving only; impression/click counts are DEVICE-REPORTED, NOT VERIFIED audience counts; the kiosk ads are the BookPOS device surface of the PulseStreet inventory — linked by reference, PulseStreet stays the campaign authority) and the per-device admin report. Square is the chosen primary hardware direction (the Owner, 2026-12-10): Square Stand + compatible iPad for customer / partner locations, Square Appointments as the planned booking front end, Square as the planned service-call payment front end, and Square handheld/terminal devices for Top Connect field reps. The hardware capability registry remains a capability boundary: Square print/scan/tap/pay read PLANNED / NOT_CONNECTED / NOT_CERTIFIED IN BOOKPOS until the owner account, banking/payment, hardware, iPad compatibility, credential and test-transaction gates are complete; secondary SUNMI, PAX, Clover, Elo, Stripe, Telpo, NEXGO, Ingenico and Verifone capabilities read UNAVAILABLE / NOT_CERTIFIED — no vendor bridge, no invented SDK methods. HONESTY: BookPOS itself processes NO payments today and no Square card, NFC or terminal payment can be taken here yet. Deposits record 0 / NOT_REQUIRED: the Codex package’s $25 deposit is illustrative and Stripe is NOT_CONNECTED (the owner’s Stripe step is outstanding) — Stripe hosted Checkout + webhook are a documented contract only (signature-verified webhook — Stripe signature, or HMAC with a 300-second tolerance; idempotent payment_events; paid only on amount + currency + payment-status match with payment_id consistency; a payment return URL is never proof of payment). The diagnostic fee BookPOS records is the LOCKED price book’s $99 (9900¢); the baseline package’s 8900¢ pilot fee is superseded and appears nowhere. Book OS remains the single booking authority — BookPOS creates NO bookings in Book OS; a confirmed BookPOS request or kiosk booking carries an optional Book OS booking reference as a recorded link only, entered by staff. The Mobile package’s terminal registry is INFORMATIONAL, NOT ENFORCEMENT. No offline queue, no push, no SMS/voice. DEMO seed (labelled, synthetic only): a demo partner (share 20 + commission 1000 recorded as DEMO provisioning values), a demo kiosk device (plaintext demo token in the seed notes only, hashed in the database), one future demo slot, one global + one merchant-scoped demo ad, two demo pipeline requests and one demo terminal record. Staff routes are gated; signed out, the console shows only the customer front door.',
    access: 'Staff (workstation + technician/provider roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['DISPATCHER', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'TECHNICIAN', 'PROVIDER_TECH', 'PROVIDER_OWNER'],
    actions: ['Run the Mobile request pipeline — create requests (client-ID idempotent), move them through the exact role-gated transition machine with optimistic version checks, reserve future slots for real technicians (exact-slot conflicts blocked), confirm only with explicit customer authorization, and record a Book OS booking reference on confirmed requests', 'See the technician view rule at work — technicians see their own, their assigned, and new/routed requests', 'Browse the admin-only audit trail (one row per create and transition) and the informational mobile terminal registry (admin only)', 'Provision partners in the merged registry — share percent AND flat commission cents recorded per partner at provisioning, never defaulted', 'Provision kiosk devices with Square Stand / Square Handheld / Square Terminal presets or a custom label (token shown once, stored hashed; presets do not connect hardware), revoke a device (its token fails auth immediately), and create capacity slots from the fixed service list + 5-digit ZIP', 'Watch the kiosk device API work — heartbeat, merchant-scoped approved ads, availability (capacity − active bookings), transactional booking creation with (device, request key) idempotency, and the device-scoped reservation receipt', 'Move kiosk bookings through reserved → confirmed/cancelled → completed/cancelled (paid-cancellation guard armed), record a Book OS reference on confirmation, and ack outbox events sent for Book OS / Dispatch consumers (dedupe on event id)', 'See the per-device report (bookings, device-reported impressions, last seen, partner) and the hardware capability registry — Square primary but PLANNED / NOT_CONNECTED / NOT_CERTIFIED IN BOOKPOS, secondary vendors UNAVAILABLE / NOT_CERTIFIED', 'See the planned Square Stand/Appointments/payment and field-device contract plus NOT_CONNECTED secondary contracts (Stripe checkout/webhook semantics, Top Connect ingest, Service Book capacity, Field Pro / Network Pro identity mapping, Speedy AI proposals) and the PulseStreet reference link for kiosk ads'],
    related: ['book-os', 'pulsestreet', 'laundromat-division', 'navigator'],
    keywords: ['bookpos', 'book pos', 'pos terminal', 'booking terminal', 'qualification terminal', 'top connect', 'service setters', 'kiosk', 'merchant', 'partner commission', 'device token', 'capacity slots', 'outbox', 'square', 'square stand', 'square appointments', 'square handheld', 'square terminal', 'top connect field reps', 'telpo', 'sunmi', 'hardware capabilities', 'reservation receipt', 'pt-427'],
  },
  {
    id: 'booknex',
    name: 'BookNex — Architecture & Operations Layer',
    group: 'Bookings, Dispatch & Customers',
    location: 'topspeedserviceos.com/booknex',
    url: '/booknex',
    purpose: 'BookNex Super Codex (PT-430, built 2026-12-10) as a read-only architecture and operations layer over the live BookPOS and Service OS records — no parallel customer, partner, device, slot, booking or outbox database. The staff admin hub reads existing partners, devices (id, partner, vendor, model, active and last seen only; token hashes and credentials are never returned), capacity slots, exact booking counts, recorded-only paid cents, completed commission cents and pending outbox count. The Owner’s full target tree is registered honestly: terminal-web, admin-console and fleet-console map to live BookPOS/BookNex surfaces; native iOS/Android, certified self-service kiosk and merchant/partner/customer/developer portals remain planned and gated; booking and availability map to Book OS plus BookPOS, customer to the Service OS CRM, advertising to PulseStreet, intelligence to Intelligence HQ, notifications consent-gated, and payment NOT_CONNECTED. Square is the primary planned hardware direction but NOT_CONNECTED / NOT_CERTIFIED IN BOOKPOS; Stripe is a secondary NOT_CONNECTED contract; SUNMI, PAX, Telpo, Clover and Elo are unavailable/not certified. Universal SDK, hardware adapters and shared types are contracts only, not working drivers or published packages. Product families One, Go, Wall, Station, Pro, Tap, Vision and Field are planned mappings, none certified. The dispatch receiver contract requires Idempotency-Key = event.id, acknowledgement only after receiver success and consumer deduplication by event ID; no external event is sent. Book OS remains the single booking authority, the locked residential diagnostic is $99 where applicable and commercial work never uses it, and the BookNex trademark/domain are not cleared.',
    access: 'Staff (workstation + technician/provider roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['DISPATCHER', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'TECHNICIAN', 'PROVIDER_TECH', 'PROVIDER_OWNER'],
    actions: ['Read the BookPOS admin overview without secrets or customer details', 'Inspect every target app, service, integration and package with live/planned status and exact unblocks', 'Review product families and the NOT_CONNECTED dispatch receiver contract', 'Open BookPOS for operational changes'],
    related: ['bookpos', 'book-os', 'pulsestreet', 'intelligence', 'navigator'],
    keywords: ['booknex', 'super codex', 'architecture registry', 'terminal ios', 'terminal android', 'self-service kiosk', 'merchant portal', 'partner portal', 'developer portal', 'booking engine', 'availability engine', 'commission engine', 'device management', 'universal sdk', 'hardware adapters', 'square', 'dispatch outbox', 'pt-430'],
  },
  {
    id: 'sensor-network',
    name: 'Top Speed Ignition — Predict',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/sensor',
    url: '/sensor',
    purpose: 'Top Speed Ignition — Predict 11.0, the Top Speed 360 manual’s flagship sensor identity (§26, “Ignition Predict”): “The intelligence before the repair.” The appliance telemetry layer (PT-380, built 2026-12-08, ported from the Top Speed 360 Super Pack prototype’s implemented core): a sensor device registry and a readings store with the prototype’s demonstration assessment rule — unknown with no readings, offline when the newest reading is over fifteen minutes old, warning on three readings above 40 °F spanning at least two minutes inside fifteen minutes, monitoring otherwise. Telemetry is simulated and staff-entered only: no real device is paired or connected, there is no device-authentication model yet, and every route is staff-gated. The rule is a demonstration — not a diagnosis, not food-safety guidance, and not a failure prediction; the specification’s experimental score was not built as a predictor. The console also carries the sensor-systems registry (the fourteen Sensor consoles and fifteen sensor families from the specification — Sensor Live is the only live one) and the 153-entry Top Speed 360 Super Pack registry as specification state, plus the specification’s proposed sensor subscription and hardware prices under a PROPOSED banner, used in no computation — no sensor or subscription is sold or billed, and the locked price book governs real service pricing.',
    access: 'Staff (workstation roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'DISPATCHER'],
    actions: ['See every registered sensor device with its live assessment state', 'Enter a simulated temperature reading and watch the assessment update', 'Register a simulated sensor device', 'Browse the sensor-systems registry and the alert color scale', 'Browse the 153-entry Super Pack registry (specification state)'],
    related: ['navigator', 'applianceman', 'intelligence'],
    keywords: ['sensor', 'telemetry', 'ignition sensor', 'sensor live', 'temperature', 'monitoring', 'super pack', 'navigator x', 'registry', 'readings', 'top speed ignition', 'ignition predict', 'predict 11.0', 'digital twin', 'ignition x', 'enterprise cloud', 'brand studio', 'ign-fl', 'ignition universal', 'universal service engine'],
  },
  {
    id: 'discovery-os',
    name: 'Discovery OS — Top Speed 360',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/discovery-os',
    url: '/discovery-os',
    purpose: 'The Top Speed 360 Codex 1 package’s implemented core, ported into the Service OS (PT-384, built 2026-12-08): the searchable 12-service MVP catalog with its word-match search, the consent-gated demo service request (a qualified request is recorded as PENDING_REVIEW for staff — it confirms no appointment, creates no Book OS job, and the demo contact is validated and discarded, never stored), the 36-module platform registry mapped against this live map (18 modules name platforms that are live today and link to their real surfaces, 2 are mapped onto existing surfaces, 16 are Master Manual 2 specification and are labeled as such), and the unit-economics calculator ported from the package (a pure calculator over staff-entered inputs; the manual’s worked example is illustrative package data, not Top Speed pricing or results, and the locked price book governs real pricing). Also carried as labeled specification: the manual’s 13 section ranges, the TSA/TAP service-code scheme, the ServiceSphere membership prices under a PROPOSED banner (used in no computation; no membership is sold or billed), and the §§39–54 matching weights under a NOT ADOPTED banner — eligibility-first matching conflicts with the standing rule that dispatch scores only sort and never block, so it was not built. Every route is staff-gated; there is no public endpoint.',
    access: 'Staff (workstation roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'DISPATCHER'],
    actions: ['Search the 12-service Discovery catalog', 'Submit a demo service request and watch the consent-gated qualification rule', 'See recent demo requests (pending review, no contact retained)', 'Browse the 36-module registry with its live / mapped / specification states', 'Run the unit-economics calculator on staff-entered inputs', 'Read the Master Manual 2 ranges, the NOT ADOPTED matching spec and the PROPOSED membership prices'],
    related: ['navigator', 'sensor-network', 'turbo-search-site', 'applianceman'],
    keywords: ['discovery', 'discovery os', 'top speed 360', 'codex 1', 'master manual', 'catalog', 'module registry', 'apphub', 'economics', 'marketforce', 'servicenet', 'servicegrid', 'servicesphere'],
  },
  {
    id: 'intelligence',
    name: 'Top Speed Intelligence™',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/intelligence',
    url: '/intelligence',
    purpose: 'The intelligence layer (PT-320, built 2026-12-04): the scoped assistants over the one Service OS record — AI Diagnostic, Speedy the customer AI, Turbo AI Powered Search, Inventory, Revenue, Marketing, Review and the Business Analyst — each reporting its true engine state from the live services. Customer AI runs on OpenAI; staff Claude diagnostics reach full strength only when the Anthropic key lands (PT-214). An assistant shows CONNECTED only when its engine answers. Intelligence HQ (PT-401, built 2026-12-08, ported from the Top Speed Intelligence 360 Codex 56 reference) is the live data layer under this console: first-party, consent-first event collection — registered properties (ID, name, exact origin), a browser SDK that tracks only after affirmative analytics consent and deletes the session’s anonymous events on withdrawal, event deduplication by stable event IDs, origin checks and rate limiting on ingestion, server-only financial events in integer cents, customer records with journey retrieval and no automatic identity linking, and a dashboard whose counts are events (not unique leads or jobs) and whose revenue is recorded payments less recorded refunds (not accounting revenue). The Codex 56 roadmap’s ten enterprise groups are recorded as specification only — none is built or claimed.',
    access: 'Staff (workstation roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['See every assistant and its engine state', 'See the live search corpus counts', 'See the exact gate on Claude diagnostics', 'Register Intelligence HQ properties and review consent-first event collection', 'See recorded payments less recorded refunds (not accounting revenue)', 'Trace a customer journey from recorded events'],
    related: ['ai-search-manager', 'campaigns', 'communications'],
    keywords: ['intelligence', 'ai assistants', 'turbo search', 'diagnostics', 'analyst', 'speedy', 'intelligence hq', 'intelligence 360', 'codex 56', 'event collection', 'consent', 'journey', 'properties', 'first-party analytics'],
  },
  {
    id: 'recovery',
    name: 'Customer Recovery',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/recovery',
    url: '/recovery',
    purpose: 'The customer recovery layer (PT-319, adopted from the Customer Recovery OS starter at the Owner’s direction 2026-12-04): historical customers scored for recovery from the live CRM connections and booking history — explainable score parts (repeat service, lifetime value, open estimate, verified contact), every candidate flagged for human review, identities never auto-merged. Consent, suppression (SHA-256 hashed) and the eligibility gate live here: unknown consent is ineligible and a high score never overrides contact restrictions. The recovery connections panel wires the system to its sources and channels — Google Business Profile, Google Ads, Local Services Ads, lead providers, invoices, estimates, phone numbers, email, WhatsApp, Facebook and SMS — each with its true state and gate. Outreach happens only on the Owner’s approval, per lead.',
    access: 'Staff (workstation roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'DISPATCHER'],
    actions: ['Work the recovery candidate board', 'Record consent and suppressions', 'Check contact eligibility before outreach'],
    related: ['lead-center', 'communications', 'call-center'],
    keywords: ['recovery', 'winback', 'consent', 'suppression', 'eligibility', 'historical customers'],
  },
  {
    id: 'ads-super-system',
    name: 'Ads Super System',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/ads-super-system',
    url: '/ads-super-system',
    purpose: 'The multi-brand Google system from the Owner’s hand-drawn strategy (2026-12-04): every brand carries its own Gmail and Google Ads account under one manager roof, run by Pepper through the Google Ads API MCP connector and Ryze, and every brand website books into the ONE Service OS (Book OS + CRM) with full attribution, with Flywheel retargeting across accounts. The upload-connectors matrix covers every brand: Ads account, Gmail, website booking feed, product/listing feed, Facebook, Instagram, GBP and reviews — each CONNECTED only where data really flows today. Total Home is the live worked example (account 1578206186 under manager 4578560184); the flagship account sits under a different manager (PARTIAL); every other brand row is PLANNED with its creation sequence — Gmail signup, ads account, billing and verification are the Owner’s Google-side steps, and no account number is ever shown that Pepper has not verified.',
    access: 'Staff (workstation roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'MARKETING_MANAGER', 'AD_SPECIALIST'],
    actions: ['See every brand, its website, Gmail and Ads account state', 'See the one-roof manager flow into Book OS + CRM', 'See the per-brand creation sequence and its owner steps'],
    related: ['campaigns', 'integrations', 'recovery'],
    keywords: ['super system', 'google ads', 'manager account', 'multi-brand', 'gmail', 'ryze', 'mcp', 'flywheel', 'retargeting'],
  },
  {
    id: 'os-directory',
    name: 'Network OS Directory',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/os-directory',
    url: '/os-directory',
    purpose: 'The Top Speed Appliance Network master directory (Master Blueprint, adopted at the Owner’s direction 2026-12-05): all operating systems restructured into the blueprint’s organized columns — the 8 foundational platforms (Commerce, Service, Sales, ERP, CRM, Speedy.io, Top Speed Intelligence, Command Center) plus eleven columns covering commerce, service, inventory, logistics, customer/marketing, finance, workforce, AI, enterprise technology, executive and the appliance-industry extensions. Every system carries its true state — LIVE with a link to its real surface, PARTIAL where a slice lives inside another system, GATED where an owner or legal gate holds it, PLANNED where the blueprint names it and only the registry entry exists.',
    access: 'Staff (workstation roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['See every operating system in its blueprint column', 'Open any LIVE system at its real surface', 'See the true build state of the whole network'],
    related: ['navigator', 'ads-super-system', 'integrations'],
    keywords: ['os directory', 'operating systems', 'network', 'blueprint', 'columns', 'restructure', 'all systems'],
  },
  {
    id: 'turbo-boss',
    name: 'Turbo Boss',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/turbo-boss',
    url: '/turbo-boss',
    purpose: 'The manager\'s command home: the decision queue, department scorecards, team load, the money snapshot, and account creation for managers.',
    access: 'Managers and Master (COMPANY_ADMIN, COMPANY_OWNER)',
    accessLabel: 'MANAGER ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Work the decision queue', 'Read department scorecards', 'Check team load and the money snapshot'],
    related: ['oversight', 'applianceman', 'work-time'],
    keywords: ['turbo boss', 'manager dashboard', 'manager command', 'decision queue', 'scorecards', 'team load'],
  },
  {
    id: 'oversight',
    name: 'Management Oversight',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/oversight',
    url: '/oversight',
    purpose: 'Every department on one live screen: dispatch, commercial, providers, customers, finance, marketing, referrals, parts, system health, and the platform activity feed.',
    access: 'Managers and Master (COMPANY_ADMIN, COMPANY_OWNER)',
    accessLabel: 'MANAGER ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Watch every department live', 'Check system health', 'Follow the platform activity feed'],
    related: ['turbo-boss', 'applianceman'],
    keywords: ['oversight', 'management oversight', 'monitoring', 'all departments', 'system health', 'activity feed'],
  },
  {
    id: 'manager',
    name: 'Remote Manager',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/manager',
    url: '/manager',
    purpose: 'The manager portal — the day-to-day management surface for managers away from the main consoles.',
    access: 'Managers and Master (COMPANY_ADMIN, COMPANY_OWNER)',
    accessLabel: 'MANAGER ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Run the day remotely', 'Check team and job state'],
    related: ['turbo-boss', 'oversight'],
    keywords: ['remote manager', 'manager portal', 'manager page'],
  },

  /* ------------------- Bookings, Dispatch & Customers ------------------- */
  {
    id: 'book-os',
    name: 'Book OS — Service Book Pro',
    group: 'Bookings, Dispatch & Customers',
    location: 'topspeedserviceos.com/book-os',
    url: '/book-os',
    purpose: 'The Service Setters\' home: the booking queue and dispatch board, the Email Manager, and the Pepper Lists review moderation queue. Every lead lands here first — setters review and assign; nothing auto-dispatches.',
    access: 'All staff (DISPATCHER, COMPANY_ADMIN, COMPANY_OWNER, PLATFORM_ADMIN)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['DISPATCHER', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Work the setter booking queue', 'Review new-city bookings held as AREA_REVIEW', 'Read and reply to customer email (Email Manager panel)', 'Moderate Pepper Lists reviews'],
    related: ['email-manager', 'dispatch-dashboard', 'crm', 'review-moderation'],
    keywords: ['book os', 'service book', 'service book pro', 'setter queue', 'booking queue', 'bookings', 'leads queue', 'dispatch board'],
  },
  {
    id: 'email-manager',
    name: 'Email Manager',
    group: 'Bookings, Dispatch & Customers',
    location: 'Book OS → "Email Manager — Inbox" panel (topspeedserviceos.com/book-os)',
    url: '/book-os',
    purpose: 'Every email to the managed mailboxes in one console: the forwarded service@ inbox (service@topspeedappliance.net forwards a copy of everything here), service@topspeedserviceos.com, and booking@topspeedserviceos.com. Mail from a known customer files onto their CRM record automatically; anything else waits unmatched — nothing is dropped.',
    access: 'All staff',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['DISPATCHER', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Filter by mailbox (Forwarded service@ inbox / service@ / booking@)', 'Open a customer thread', 'Reply from the thread — a human always clicks send (Resend sends from the address the mail came to)'],
    related: ['book-os', 'crm'],
    keywords: ['email manager', 'inbox', 'email', 'mail', 'mailboxes', 'forwarded inbox', 'customer email', 'email thread', 'resend inbox'],
  },
  {
    id: 'link-center',
    name: 'Link Center — Send Links',
    group: 'Bookings, Dispatch & Customers',
    location: 'topspeedserviceos.com/link-center (door in the Book OS notifications strip)',
    url: '/link-center',
    purpose: 'the Owner\'s send-links system (2026-11-18): a staff member picks one of four customer links — booking (the web form, Link Center recorded as the source), payment (the real Stripe checkout for a booking\'s $99 diagnostic, found by its TS reference; never an invented URL), account (sign in / create account), review (the Pepper Lists reviews wall) — picks email or SMS, enters the recipient, and clicks Send. Sends ride the notification outbox, so every send shows its true state: SENT only when the provider accepted, FAILED with the provider error (SMS runs on the Twilio account — upgraded 2026-11-18; the consoles read its live state from Twilio), GATED when a channel is unconfigured. The recent-sends log masks recipients.',
    access: 'All staff',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['DISPATCHER', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Send a booking, payment, account or review link by email or text', 'Enter a booking reference to mint/reuse its diagnostic payment link', 'Read the recent-sends log with true delivery states'],
    related: ['book-os', 'email-manager', 'payments', 'review-moderation'],
    keywords: ['link center', 'send links', 'send a link', 'text a link', 'email a link', 'payment link', 'booking link', 'review link', 'account link', 'sms link', 'send payment link'],
  },
  {
    id: 'dispatch-dashboard',
    name: 'Dispatch Dash — Service Dispatchers',
    group: 'Bookings, Dispatch & Customers',
    location: 'topspeedserviceos.com/dispatch-dashboard',
    url: '/dispatch-dashboard',
    purpose: 'The live dispatch board: today\'s jobs, matching and assignment state — the working view for setters and dispatchers after the queue.',
    access: 'All staff',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['DISPATCHER', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Watch today\'s jobs live', 'Follow matching and assignment state', 'Work the exception queue and recovery queues', 'Check today\'s capacity ceiling', 'Set a job\'s P1–P4 priority from Job Detail'],
    related: ['book-os', 'service-setters', 'setter-exception-queue', 'setter-recovery-queues', 'dispatch-capacity'],
    keywords: ['dispatch dashboard', 'dispatch board', 'dispatch', 'assignments', 'todays jobs', 'live board'],
  },
  {
    id: 'setter-exception-queue',
    name: 'Exception Queue — Service Setters',
    group: 'Bookings, Dispatch & Customers',
    location: 'Dispatch Dashboard → "Exception queue" (topspeedserviceos.com/dispatch-dashboard)',
    url: '/dispatch-dashboard',
    purpose: 'Every open work order that needs office intervention, derived live from job state — never a hand-kept list: missed acceptance (an approved offer unaccepted after 60 minutes), late arrival (the appointment window passed with no arrival recorded), parts delay (awaiting parts over 48 hours), unresolved estimate (no customer authorization 24 hours after the estimate), and complaints (an escalated customer review with no office reply yet). Each row names the accountable owner, the next action, and when it is due.',
    access: 'All staff (DISPATCHER, COMPANY_ADMIN, COMPANY_OWNER, PLATFORM_ADMIN)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['DISPATCHER', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Work exceptions most-overdue first', 'Open the job from any row', 'Reassign or follow up from the job record'],
    related: ['dispatch-dashboard', 'book-os', 'setter-recovery-queues', 'review-moderation'],
    keywords: ['exception queue', 'exceptions', 'missed acceptance', 'late arrival', 'parts delay', 'unresolved estimate', 'complaints queue', 'intervention queue'],
  },
  {
    id: 'setter-recovery-queues',
    name: 'Recovery Queues — Service Setters',
    group: 'Bookings, Dispatch & Customers',
    location: 'Dispatch Dashboard → "Recovery queues" (topspeedserviceos.com/dispatch-dashboard)',
    url: '/dispatch-dashboard',
    purpose: 'The revenue-recovery work lists, each fed from real job state: jobs awaiting parts, estimates still pending a customer decision, jobs flagged as needing a return visit, cancelled bookings (the win-back list), and completed jobs with an unpaid balance (estimate minus recorded receipts). There is deliberately no missed-call queue — the platform keeps no call log to build one from honestly.',
    access: 'All staff (DISPATCHER, COMPANY_ADMIN, COMPANY_OWNER, PLATFORM_ADMIN)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['DISPATCHER', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Work the awaiting-parts and pending-estimate lists', 'Flag or clear a return visit from Job Detail', 'Win back cancelled bookings', 'Chase unpaid balances'],
    related: ['dispatch-dashboard', 'book-os', 'setter-exception-queue'],
    keywords: ['recovery queues', 'awaiting parts', 'pending estimates', 'return visits', 'cancellations', 'win-back', 'unpaid balances', 'revenue recovery'],
  },
  {
    id: 'dispatch-capacity',
    name: 'Dispatch Capacity — Service Setters',
    group: 'Bookings, Dispatch & Customers',
    location: 'Dispatch Dashboard → "Today\'s capacity" (topspeedserviceos.com/dispatch-dashboard)',
    url: '/dispatch-dashboard',
    purpose: 'The day\'s booking ceiling from the Operations Blueprint formula — active technicians × working hours × 60 × (1 − buffer) ÷ minutes per job including travel — with today\'s appointed jobs counted against it and the remaining room shown. The office tunes the inputs (defaults: 25% buffer, 120 minutes per job, 8 working hours). It is a planning estimate only: it informs the office and never blocks a booking.',
    access: 'All staff (DISPATCHER, COMPANY_ADMIN, COMPANY_OWNER, PLATFORM_ADMIN)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['DISPATCHER', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Check today\'s ceiling and remaining room', 'Tune the buffer, minutes-per-job and working-hours inputs'],
    related: ['dispatch-dashboard', 'book-os'],
    keywords: ['capacity', 'booking ceiling', 'capacity planning', 'how many jobs today', 'remaining capacity', 'technician minutes'],
  },
  {
    id: 'service-setters',
    name: 'Setters Dash — Service Setters',
    group: 'Bookings, Dispatch & Customers',
    location: 'topspeedserviceos.com/service-setters-dispatch',
    url: '/service-setters-dispatch',
    purpose: 'The Service Setters\' own dispatch surface for working the lead flow — the team every booking passes through before a tech is assigned.',
    access: 'All staff (the Service Setters team works here)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['DISPATCHER', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Work incoming leads', 'Assign jobs onward to providers'],
    related: ['book-os', 'dispatch-dashboard'],
    keywords: ['service setters', 'setters', 'dispatch team', 'setter dispatch'],
  },
  {
    id: 'crm',
    name: 'Top Speed CRM 360',
    group: 'Bookings, Dispatch & Customers',
    location: 'topspeedserviceos.com/crm',
    url: '/crm',
    purpose: 'Customer 360: every customer\'s record, communications log, and Speedy briefs. Customer email from the Email Manager files onto these records. Connected systems: Service Setters Book OS and the dispatch software work the same booking records; the Tech App (Speedy Pro) and the Field Pro mobile app read their assignments from the same book; Oversight, Manager and Turbo Boss read their boards and aggregates over the same customers and bookings.',
    access: 'All staff',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['DISPATCHER', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Open a customer record', 'Read the communications log', 'Read Speedy briefs on the customer', 'Open CRM 360 command center (36 modules + opportunity radar)', 'Review radar items — staff approval required'],
    related: ['book-os', 'dispatch-dashboard', 'email-manager', 'speedy-pro', 'oversight', 'manager', 'turbo-boss'],
    keywords: ['crm', 'crm 360', 'opportunity radar', 'customer 360', 'customer record', 'customers', 'customer file', 'communications log'],
  },
  {
    id: 'chats',
    name: 'Chat Insights',
    group: 'Bookings, Dispatch & Customers',
    location: 'topspeedserviceos.com/chats',
    url: '/chats',
    purpose: 'Every Speedy conversation, captured for staff analysis — find unanswered questions and watch chat quality across surfaces.',
    access: 'All staff',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['DISPATCHER', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Review captured Speedy chats', 'Find questions Speedy could not answer'],
    related: ['speedy', 'book-os'],
    keywords: ['chat insights', 'speedy chats', 'chat history', 'conversations', 'unanswered questions'],
  },
  {
    id: 'notifications',
    name: 'Notifications',
    group: 'Bookings, Dispatch & Customers',
    location: 'topspeedserviceos.com/notifications',
    url: '/notifications',
    purpose: 'The email & SMS outbox: every alert the platform sends, with truthful delivery status — a send reads as sent only when the provider accepted it.',
    access: 'All staff (DISPATCHER, COMPANY_ADMIN, COMPANY_OWNER, PLATFORM_ADMIN)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['DISPATCHER', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Review the email & SMS outbox', 'Check the delivery status on any send'],
    related: ['book-os', 'link-center'],
    keywords: ['notifications', 'outbox', 'email alerts', 'sms alerts', 'delivery status', 'alerts'],
  },
  {
    id: 'track-console',
    name: 'Track My Tech Console',
    group: 'Bookings, Dispatch & Customers',
    location: 'topspeedserviceos.com/track-console',
    url: '/track-console',
    purpose: 'The staff tracking board: every active job’s stage, technician and ETA — assign techs, advance stages, and keep the customer updated.',
    access: 'All staff (DISPATCHER, COMPANY_ADMIN, COMPANY_OWNER, PLATFORM_ADMIN)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['DISPATCHER', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Watch every active job’s stage', 'Assign techs and advance stages'],
    related: ['dispatch-dashboard', 'book-os'],
    keywords: ['track console', 'tracking console', 'track my tech staff', 'job stages', 'eta board'],
  },
  {
    id: 'pro-booking',
    name: 'Speedy Pro Booking',
    group: 'Bookings, Dispatch & Customers',
    location: 'topspeedserviceos.com/pro-booking',
    url: '/pro-booking',
    purpose: 'Staff call bookings: the Pro Booking form creates the customer in the CRM and drops the job straight into the Service Setters dispatch queue.',
    access: 'All staff (DISPATCHER, COMPANY_ADMIN, COMPANY_OWNER, PLATFORM_ADMIN)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['DISPATCHER', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Book a repair from a phone call', 'Create the CRM customer and the dispatch job in one pass'],
    related: ['book-os', 'crm'],
    keywords: ['pro booking', 'speedy pro booking', 'call booking', 'phone booking', 'staff booking form'],
  },

  /* --------------------------- Accounts & Access --------------------------- */
  {
    id: 'work-time',
    name: 'Work Time Account Access',
    group: 'Accounts & Access',
    location: 'topspeedserviceos.com/work-time-access (entry links in Appliance Manager + Turbo Boss, owner session only)',
    url: '/work-time-access',
    purpose: 'Where the Master issues accounts for every platform and app: create the account for any of the 9 surfaces, choose its password, and see the exact 2-step defaults before issuing. Employee accounts (setters, managers, providers/techs) get a permanent employee number (TS-1001, TS-1002, …) minted automatically; new staff, business, PM and advertiser accounts start unverified and wait for a Speedy Verify code, and Layer 2 is on for every new account. Flywheel AI Advertising lives here too: advertiser accounts and the agency\'s Flywheel Marketing Manager accounts are issued with the same abilities and 2-step defaults as every other surface. The page also carries the Master\'s Access Directory: 21 internal doors + 11 external dashboards.',
    access: 'Master only (COMPANY_OWNER)',
    accessLabel: 'OWNER ONLY',
    accessRoles: ['COMPANY_OWNER'],
    actions: ['Create an account for any surface (Service Setter, Manager, Provider, Business, Property Manager, Commercial/Appliance Pro, Customer, Advertiser — Flywheel AI Advertising, Flywheel Marketing Manager)', 'Choose and reset account passwords (resetting the Master\'s own also requires the current password)', 'See each account\'s employee number and 2-step status', 'Issue and revoke Speedy Verify codes', 'Toggle Layer 2 per account'],
    related: ['speedy-verify', 'layer2', 'applianceman'],
    keywords: ['work time', 'work time account access', 'account access', 'create account', 'new account', 'issue account', 'employee number', 'employee numbering', 'choose password', 'set password', 'accounts console'],
  },
  {
    id: 'speedy-verify',
    name: 'Speedy Verify — Access Codes',
    group: 'Accounts & Access',
    location: 'Appliance Manager → Speedy Verify panel (topspeedserviceos.com/applianceman#sec-verify)',
    url: '/applianceman#sec-verify',
    purpose: 'The Master\'s access-code system: an 8-digit code per account, entered after the password at sign-in. Codes are stored hashed and shown once, when issued. Revoking a code denies sign-in immediately; 5 wrong tries lock code entry for 15 minutes.',
    access: 'Master only (COMPANY_OWNER)',
    actions: ['Issue a code for an account', 'Reset a code (the old code dies)', 'Revoke a code', 'See which accounts are waiting unverified'],
    related: ['work-time', 'layer2', 'applianceman'],
    keywords: ['speedy verify', 'access code', 'verify code', 'verification code', 'issue code', 'reset code', 'revoke code', '8-digit code', 'unverified accounts'],
  },
  {
    id: 'layer2',
    name: 'Layer 2 — 2-Step Sign-In',
    group: 'Accounts & Access',
    location: 'Automatic step on every sign-in screen',
    url: '/login',
    purpose: 'The second sign-in step: after the password (and Speedy Verify, where the account requires it), a 6-digit code is emailed and entered to finish signing in. Email is the working channel; text codes wait on the Twilio upgrade and fall back to email honestly. The Master is never locked out.',
    access: 'Everyone who signs in; policy managed by the Master',
    actions: ['Enter the 6-digit email code at sign-in', 'New accounts are covered from day one; existing accounts enroll rather than being locked out'],
    related: ['speedy-verify', 'work-time'],
    keywords: ['layer 2', '2-step', 'two step', 'two-step sign-in', 'sign-in code', 'login code', 'email code', '6-digit code'],
  },
  {
    id: 'multi-account-sessions',
    name: 'Multi-Account Sessions & Handoffs',
    group: 'Accounts & Access',
    location: 'Every platform surface — the account switcher chip in the top bar; sign-in travel via /auth-handoff',
    url: '/add-account',
    purpose: 'the Owner\'s rule: an account holder can go anywhere in the platforms while staying signed in — to any account, and any number of accounts at the same time — with no security risks and no conflicts. Each browser keeps a session vault: one entry per signed-in account, entered only when a final sign-in token is issued (after the password plus every Speedy Verify and Layer 2 gate that account requires — never from a challenge token). The switcher in the top bar swaps the active account; signing out removes only that account and promotes the next. Doors to other platform hosts (Navigator directory, Work Time Access Directory) carry a one-time 60-second handoff code, so the holder lands on the far host already signed in as the same account — codes are hashed at rest, single-use, and every failed redemption looks identical. Switching never merges roles or data, and the Master account is never locked out.',
    access: 'Every account holder; per-account gates unchanged',
    actions: ['Switch the active account from the top-bar switcher', 'Add another account without signing the current one out (/add-account)', 'Sign out one account, or all accounts, from the switcher', 'Follow a door to another platform host and land already signed in'],
    related: ['speedy-verify', 'layer2', 'work-time', 'navigator'],
    keywords: ['multi-account', 'multiple accounts', 'account switcher', 'switch account', 'signed in everywhere', 'stay signed in', 'session vault', 'handoff', 'sign-in link', 'add account', 'two accounts'],
  },
  {
    id: 'navigator',
    name: 'System Navigator X',
    group: 'Accounts & Access',
    location: 'topspeedserviceos.com/navigator',
    url: '/navigator',
    purpose: 'This guide: the staff-only AI navigator and directory for the whole platform. Ask where anything lives or how anything is done; it answers from the system map and deep-links you there. It explains and links — it never performs actions.',
    access: 'All staff',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['DISPATCHER', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Ask "where is …?" and get the exact console plus a link', 'Ask "how do I …?" and get the live steps', 'Browse the full system directory'],
    related: ['academy', 'applianceman', 'pepper-console'],
    keywords: ['navigator', 'system navigator', 'navigator x', 'system navigator x', 'hypersearch', 'hypersearch x', 'guide', 'help', 'where is everything', 'system map', 'directory'],
  },
  {
    id: 'workstation-x',
    name: 'Workstation X',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/workstation-x',
    url: '/workstation-x',
    purpose: 'The executive desktop launcher: every application and console as a tile grid in the manual’s order — Navigator, Appliance Manager, Service OS, Book OS, Setters, Dispatchers, Field Pro, Network Pro, Ignition, CRM, SpeedStock and the rest — with the universal system search (Ctrl + K) answering from the same system map as the Navigator. Tiles open the live consoles; systems the manual names that have no live console yet are badged SPECIFICATION and open their System Map entry here instead.',
    access: 'All staff',
    actions: ['Open any console from the tile grid', 'Search applications, files and commands (Ctrl + K)', 'Follow SPECIFICATION tiles to their System Map entry'],
    related: ['navigator', 'applianceman', 'os-directory'],
    keywords: ['workstation x', 'workstation', 'launcher', 'desktop', 'executive desktop', 'applications', 'app grid', 'ctrl k', 'universal search'],
  },
  {
    id: 'pepper-console',
    name: 'Pepper — Systems Manager',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/pepper',
    url: '/pepper',
    purpose: 'Pepper\u2019s duty post inside the Workstation: the live systems board (payments, Speedy, the notification outbox, Insights connections, Ad Studio and Pepper Lists channel states, read from the real systems), the list of what needs the Owner, the Pepper report log staff file into, and Pepper\u2019s standing orders — the authority limits and Rule Zero. Pepper reports to the Owner.',
    access: 'All staff',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['DISPATCHER', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Read the systems board', 'Check what needs the owner', 'File and read Pepper reports', 'Review the standing orders (authority limits + Rule Zero)'],
    related: ['navigator', 'applianceman', 'oversight'],
    keywords: ['pepper', 'systems manager', 'system operations manager', 'pepper console', 'duty post', 'systems board', 'pepper reports', 'needs ramone', 'standing orders'],
  },
  {
    id: 'platform-interconnect',
    name: 'Platform Interconnect',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/interconnect',
    url: '/interconnect',
    purpose: 'The wiring map of the whole ecosystem on the one Service OS backend: every platform and surface with its real connection state — signed-in travel (which hosts run a live /auth-handoff/ receiver, and when that was last verified by an actual fetch), how each surface reaches the one API (same deployment, direct CORS, same-origin proxy, or none), the shared services it uses (Speedy, attribution, payments, the notification outbox), and its most recent event from the durable cross-platform event feed. States are verified facts, never decorations.',
    access: 'All staff',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['DISPATCHER', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Check which platforms a signed-in holder can travel between', 'See how every surface reaches the one backend', 'Read the latest real activity per surface from the event feed', 'Spot the surfaces still missing a receiver'],
    related: ['navigator', 'pepper-console'],
    keywords: ['interconnect', 'platform interconnect', 'wiring', 'handoff', 'receivers', 'event feed', 'cross-platform', 'surfaces', 'connections'],
  },
  {
    id: 'innovation-os',
    name: 'Innovation OS — Portfolio Registry',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/innovation-os',
    url: '/innovation-os',
    purpose: 'The enterprise innovation register: 900 numbered portfolio slots — 500 recovered concept names plus 400 slots filled December 2, 2026 from the Innovation package themes and new concepts, each labeled by source. Search, category and stage filters, per-slot stage and research notes, JSON export, and the job contribution calculator, all under the innovation governance pipeline.',
    access: 'All staff (DISPATCHER, COMPANY_ADMIN, COMPANY_OWNER, PLATFORM_ADMIN)',
    actions: ['Search and filter the 900-slot portfolio', 'Move a concept through the stage pipeline', 'Record research notes per slot', 'Export the registry as JSON', 'Run the job contribution calculator'],
    related: ['navigator', 'pepper-console', 'platform-interconnect'],
    keywords: ['innovation os', 'innovation', 'portfolio registry', 'concepts', 'r&d', 'research and development', '900 slots', 'contribution calculator'],
  },

  /* --------------------------------- Money --------------------------------- */
  {
    id: 'finance',
    name: 'Finance OS',
    group: 'Money',
    location: 'topspeedserviceos.com/finance',
    url: '/finance',
    purpose: 'The platform\'s money layer — finances on the Service OS with QuickBooks as the book of record.',
    access: 'Managers and Master (COMPANY_ADMIN, COMPANY_OWNER)',
    accessLabel: 'MANAGER ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Review platform finances', 'Check the money snapshot inputs'],
    related: ['payments', 'turbo-boss'],
    keywords: ['finance', 'finance os', 'money', 'quickbooks', 'bookkeeping'],
  },
  {
    id: 'payments',
    name: 'Payments — Stripe Status',
    group: 'Money',
    location: 'Live status: top-speed-service-os.vercel.app/api/v1/payments/status · Money console: Finance OS (/finance)',
    url: 'https://top-speed-service-os.vercel.app/api/v1/payments/status',
    purpose: 'Whether card payments are live: the status check returns configured, webhookConfigured, and the $99 diagnostic amount (diagnosticAmountCents 9900). Payouts and the bank account on file live in the Stripe dashboard, not on the platform.',
    access: 'Staff can read the status; the Stripe dashboard is the Master\'s',
    actions: ['Check payments are configured', 'Confirm the webhook is configured', 'Payouts: Stripe dashboard → Settings → Payouts'],
    related: ['finance'],
    keywords: ['payments', 'stripe', 'payment status', 'payments configured', 'diagnostic payment', 'webhook', 'payouts'],
  },
  {
    id: 'payments-settings',
    name: 'Payments Settings — Owner',
    group: 'Money',
    location: 'topspeedserviceos.com/payments-settings',
    url: '/payments-settings',
    purpose: 'The owner-only control for the platform payments settings (PT-104): reads and writes the marketplace Connect fee, shows the Connect activation state and the gift card denominations, through the owner settings route (GET/PATCH /api/v1/admin/payments/settings, COMPANY_OWNER / PLATFORM_ADMIN only). Setting the fee never activates Connect payments — activation is a separate owner step, and checkout refuses honestly until the fee is set and Connect is on.',
    access: 'Master only (COMPANY_OWNER, PLATFORM_ADMIN)',
    accessLabel: 'OWNER ONLY',
    accessRoles: ['COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Read the current payments settings', 'Set the marketplace Connect fee (percent / bps)'],
    related: ['payments', 'finance'],
    keywords: ['payments settings', 'connect fee', 'owner settings', 'marketplace fee', 'gift card denominations'],
  },
  {
    id: 'sales-os',
    name: 'Top Speed Sales OS',
    group: 'Money',
    location: 'topspeedserviceos.com/sales-os',
    url: '/sales-os',
    purpose: 'The FIRST Top Speed Sales OS platform — the OS platform for everything sales inside the Service OS. Its first sales vendor is Top Speed Appliances, the used-appliance shop at topspeedappliances.com: staff enter real used units (category, brand, model, condition grade LIKE_NEW/EXCELLENT/GOOD/FAIR, price, stock, photos, warranty) as DRAFTS and activate them; the public storefront catalog serves ACTIVE products only. Customers order on the spot (no account, no office approval); totals are computed server-side from the stored prices (total = subtotal, no invented tax or fees) and checkout runs through the platform Stripe pattern, saving as PENDING_PAYMENT with checkout null when Stripe is not configured. The catalog launches empty — no product, price, or stock is seeded or invented.',
    access: 'Sales staff (Company Owner, Company Admin, Platform Admin, Marketing Manager); the storefront catalog + order placement are public',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['COMPANY_OWNER', 'COMPANY_ADMIN', 'PLATFORM_ADMIN', 'MARKETING_MANAGER'],
    actions: ['Read the sales overview (product + order counts by status, vendor)', 'Create and edit catalog products (all fields, DRAFT → ACTIVE/SOLD/ARCHIVED)', 'Read storefront orders and move them through fulfillment (PAID / FULFILLING / COMPLETED / CANCELLED)', 'Record payment status and the Stripe reference on an order'],
    related: ['payments', 'finance'],
    keywords: ['sales os', 'sales', 'used appliances', 'topspeedappliances', 'storefront', 'catalog', 'shop', 'orders', 'vendor'],
  },
  {
    id: 'wave-growth',
    name: 'Wave Growth — Finance, Customer 360, Reputation and Sales',
    group: 'Money',
    location: 'topspeedserviceos.com/wave-growth',
    url: '/wave-growth',
    purpose: 'The PT-308 wave growth layer (PT-312, PT-315, PT-317, PT-318): finance summary (accounts receivable from open invoices, payment reconciliation, daily and monthly revenue from recorded payments, job profitability with honest cost notes, QuickBooks labeled connected-not-synced), the Customer 360 aggregate (invoices, estimates and approvals, warranties, media counts, communications, lifetime value, reviews, referrals, memberships), the reputation read-and-alert view (real reviews only, negative-feedback alerts for the office), and the sales view (pipeline, estimate conversion, revenue attribution from stored fields, lost-sale analysis). Commissions read NOT_CONFIGURED until the owner sets a rate.',
    access: 'All staff (DISPATCHER, COMPANY_ADMIN, COMPANY_OWNER, PLATFORM_ADMIN)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['DISPATCHER', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Read the finance summary', 'Look up a Customer 360 record by customer ID', 'Review reputation and negative-feedback alerts', 'Read the sales pipeline, conversion and attribution summary'],
    related: ['finance', 'crm', 'sales-os'],
    keywords: ['wave growth', 'finance summary', 'accounts receivable', 'job profitability', 'customer 360', 'reputation', 'negative feedback', 'sales pipeline', 'estimate conversion', 'revenue attribution'],
  },

  /* ------------------------- Marketing, Media & Ads ------------------------- */
  {
    id: 'os-updates',
    name: 'OS Systems — Updates',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/os-updates',
    url: '/os-updates',
    purpose: 'The OS Systems Updating System (2026-11-23, the Owner\'s directive): the database registry of every OS platform and the tech packs each platform runs — installed versions read from the platforms\' own package files, latest versions refreshed from the npm registry — and the 6-month update cycle that computes drift (CURRENT / MINOR_BEHIND / MAJOR_BEHIND / UNKNOWN) and generates a per-platform update plan as tasks born PENDING or PLANNED. The system prepares, tracks and verifies updates; it never rewrites production code — updates ship through the normal build, push and owner-approval flow and are then marked APPLIED / VERIFIED here. The baseline cycle (2026-11-baseline) is due 2027-05-23; the semiannual scheduler door accepts the CRON_SECRET like the campaign engine.',
    access: 'Master and managers (COMPANY_OWNER, COMPANY_ADMIN, PLATFORM_ADMIN)',
    accessLabel: 'MANAGER ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Read the registry summary (platforms, tech packs, drift counts, open cycle)', 'Refresh latest tech-pack versions from the npm registry', 'Open the next 6-month update cycle and work its task plan', 'Move update tasks through APPLIED and VERIFIED as real updates land'],
    related: ['sales-os', 'applianceman'],
    keywords: ['os updates', 'systems updating', 'tech packs', 'update cycle', 'version drift', 'platform registry', 'semiannual updates'],
  },
  {
    id: 'marketing-os',
    name: 'Marketing OS',
    group: 'Marketing, Media & Ads',
    location: 'topspeedserviceos.com/marketing-os',
    url: '/marketing-os',
    purpose: 'The in-house marketing agency hub, built on one taxonomy: 15 cities, 14 brands, 11 services, 7 symptoms. Pages, the Studio, and SEO all run from here.',
    access: 'Staff (marketing roles, managers, Master)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['MARKETING_MANAGER', 'AD_SPECIALIST', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Open the agency hub', 'Reach Page Studio and the SEO dashboard'],
    related: ['page-studio', 'seo-dashboard', 'google-accounts'],
    keywords: ['marketing os', 'marketing hub', 'agency', 'marketing agency', 'taxonomy', 'flywheel ai advertising'],
  },
  {
    id: 'local-os',
    name: 'Top Speed Local OS',
    group: 'Marketing, Media & Ads',
    location: 'topspeedserviceos.com/local',
    url: '/local',
    purpose: 'The local face of the one Local OS + Marketing OS platform: local search directories, maps presence, listings and the reviews engine. Marketing OS is the other face of the same platform — the local websites, landing pages and city pages.',
    access: 'Staff (marketing roles, managers, Master)',
    actions: ['Work local listings and directory presence', 'Run the reviews engine'],
    related: ['marketing-os', 'page-studio'],
    keywords: ['local os', 'top speed local os', 'local presence', 'directories', 'maps', 'listings', 'reviews engine'],
  },
  {
    id: 'speed-local',
    name: 'Speed Local — Merchant Lead Center',
    group: 'Marketing, Media & Ads',
    location: 'topspeedserviceos.com/speed-local',
    url: '/speed-local',
    purpose: 'The merchant-facing half of the Live Search roadmap: live lead cards (intake leads, new leads this week, requests awaiting confirmation, jobs on today\'s board), the real Setter Queue requests and intake leads \u2014 all on live Service OS records. Merchant rates are not set yet, so the workspace shows no prices.',
    access: 'All staff (DISPATCHER, COMPANY_ADMIN, COMPANY_OWNER, PLATFORM_ADMIN)',
    actions: ['Read live lead cards', 'Work the Setter Queue requests', 'Review intake leads across every surface'],
    related: ['local-os', 'marketing-os', 'book-os'],
    keywords: ['speed local', 'lead center', 'merchant workspace', 'live search', 'leads', 'merchant leads'],
  },
  {
    id: 'page-studio',
    name: 'Page Studio',
    group: 'Marketing, Media & Ads',
    location: 'topspeedserviceos.com/marketing-os/studio',
    url: '/marketing-os/studio',
    purpose: 'Where Marketing OS landing pages are built and published: pick the city, brand, service and symptom from the taxonomy, draft, review, publish, then verify the page live.',
    access: 'Staff',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['MARKETING_MANAGER', 'AD_SPECIALIST', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Draft a landing page from the taxonomy', 'Review and publish', 'Verify the published page'],
    related: ['marketing-os', 'seo-dashboard'],
    keywords: ['page studio', 'studio', 'publish a page', 'publish page', 'landing pages', 'drafts', 'create page'],
  },
  {
    id: 'seo-dashboard',
    name: 'SEO Dashboard',
    group: 'Marketing, Media & Ads',
    location: 'topspeedserviceos.com/marketing-os/seo',
    url: '/marketing-os/seo',
    purpose: 'Real search performance data for the platform\'s pages — the SEO view of the Marketing OS.',
    access: 'Staff',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['MARKETING_MANAGER', 'AD_SPECIALIST', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Read search performance', 'Spot pages gaining or losing ground'],
    related: ['marketing-os', 'page-studio'],
    keywords: ['seo', 'seo dashboard', 'search performance', 'google search', 'rankings'],
  },
  {
    id: 'google-accounts',
    name: 'Google Accounts Registry',
    group: 'Marketing, Media & Ads',
    location: 'topspeedserviceos.com/marketing-os/google-accounts',
    url: '/marketing-os/google-accounts',
    purpose: 'The registry of the platform\'s Google accounts — which account runs what (Ads, Business Profiles, services).',
    access: 'Managers and Master',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['MARKETING_MANAGER', 'AD_SPECIALIST', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Look up a Google account', 'See what each account runs'],
    related: ['marketing-os', 'ext-google'],
    keywords: ['google accounts', 'accounts registry', 'google registry', 'which google account'],
  },
  {
    id: 'ad-studio',
    name: 'Ad Studio',
    group: 'Marketing, Media & Ads',
    location: 'topspeedserviceos.com/ad-studio',
    url: '/ad-studio',
    purpose: 'The in-house ad system: campaigns are built here and move DRAFT → PENDING_APPROVAL → ACTIVE. Approving is owner-only — approving the house campaign ("Refrigerator Repair — Speedy Booking Launch") activates the Flywheel banner on the customer surfaces.',
    access: 'Staff build and submit; approval is Master (owner) only',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['MARKETING_MANAGER', 'AD_SPECIALIST', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Build a campaign', 'Submit for approval', 'Approve a pending campaign (Master only)', 'Pause or end a campaign', 'Build a streaming campaign', 'Load the Flywheel Streaming Pack (Master only)'],
    related: ['flywheel', 'advertiser-console', 'streaming-ads'],
    keywords: ['ad studio', 'ads', 'approve ads', 'approve ad', 'house campaign', 'house ad', 'campaign approval', 'pending approval', 'flywheel ads', 'flywheel ai advertising'],
  },
  {
    id: 'facebook-os',
    name: 'Top Speed Facebook OS Manager',
    group: 'Marketing, Media & Ads',
    location: 'topspeedserviceos.com/facebook-os',
    url: '/facebook-os',
    purpose: 'The official Top Speed Appliance Facebook Page (Repair & Installation) integrated with the Service OS in both directions: OUT — a database-backed daily stream queue (7 slots a week: the 3 Top Speed Posts by Pepper series posts plus City Spotlight, Quick Tip, Rewards explainer and Review Invite rotations) whose posts Pepper publishes through the owner\'s connected Facebook account behind the Owner\'s per-post approval card; IN — the Page\'s real published activity read back from the recorded-posts registry (POSTED rows carrying their real facebook.com URLs — the server holds no Facebook credential and never fabricates Page activity). Facebook Ads are built in as planning drafts with recorded-only spend plus the Ads Manager deep link: Meta has API writes DISABLED on the ad account, so nothing here can create, enable, or fund an ad. Posted posts syndicate across the fleet (homepage, city pages, customer app, Pepper Lists, satellites) with Rule 1 deep links, and the public feed serves POSTED posts only.',
    access: 'Marketing roles (Marketing Manager, Ad Specialist, Company Admin, Company Owner, Platform Admin); publishing itself is Pepper behind the Owner\'s approval card',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['MARKETING_MANAGER', 'AD_SPECIALIST', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Read the stream queue and today\'s post', 'Create a stream post draft', 'Move a post through its lifecycle (submit, schedule, record Posted with its real URL)', 'Register a Posts by Pepper week (ingest)', 'Read recorded Page activity', 'Create and update Facebook ad drafts (recorded figures only)', 'Record syndication across surfaces'],
    related: ['ad-studio', 'media-os', 'marketing-os', 'flywheel'],
    keywords: ['facebook os', 'facebook manager', 'facebook page', 'posts by pepper', 'stream queue', 'daily posts', 'facebook ads drafts', 'page activity', 'syndication'],
  },
  {
    id: 'streaming-ads',
    name: 'Streaming Ads (Flywheel AI Advertising)',
    group: 'Marketing, Media & Ads',
    location: 'topspeedserviceos.com/ad-studio',
    url: '/ad-studio',
    purpose: 'The Streaming Ads channel inside Ad Studio: Google-style text and display ads aimed at streaming TV providers (Roku, YouTube TV, Hulu, Peacock, Paramount+, Pluto TV, Samsung TV Plus). Campaigns carry the STREAMING placement with format, provider targets, headlines, descriptions and display sizes, and are reviewed as Google-style previews. The Flywheel Streaming Pack is 10 ready-made ads (5 text + 5 display) the Master loads into the approval queue from Ad Studio — loading never activates anything, and approval works exactly like every campaign. Streaming campaigns never enter the owned-surface banner feed. Provider names are target labels only: placing ads on the providers needs their own ad accounts and budget, a separate activation that has NOT happened.',
    access: 'Staff build and submit; the pack loader and all approvals are Master (owner) only',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['MARKETING_MANAGER', 'AD_SPECIALIST', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Review streaming ads as Google-style previews', 'Load the Flywheel Streaming Pack (Master only)', 'Approve a streaming campaign (Master only)'],
    related: ['ad-studio', 'flywheel'],
    keywords: ['streaming ads', 'streaming', 'roku', 'hulu', 'youtube tv', 'peacock', 'paramount', 'pluto tv', 'samsung tv plus', 'ctv', 'ott', 'google style ads', 'text ads', 'display ads', 'streaming pack', 'flywheel streaming pack'],
  },
  {
    id: 'top-speed-ads',
    name: 'Top Speed Ads',
    group: 'Marketing, Media & Ads',
    location: 'topspeedserviceos.com/ad-studio',
    url: '/ad-studio',
    purpose: 'Top Speed Ads is the name of the in-house ads system (the Ad Studio console): Flywheel AI Advertising campaigns built, approved and served on Top Speed\'s own surfaces. It adds first-touch attribution (UTM + Google/Meta/Microsoft click IDs captured on landing pages and attached to bookings), raw serve/click counters on the banner feed (clicks counted through a server redirect), a Flywheel loop view (serves → clicks → attributed bookings → completed jobs → reviews → referrals, every stage counted from the real records with the same campaign-tag attribution join as cost per won job), a "Draft with Speedy" AI copy drafter whose drafts always land in the owner approval queue, a creative picker over the house poster and scenario libraries, and an External platforms readiness board that mirrors the campaigns of record on Google Ads, Meta and Microsoft Ads with their missing steps — a read-only, dated mirror: budgets and launches happen inside each platform, and nothing in Top Speed Ads spends money.',
    access: 'Staff build and submit; approvals are Master (owner) only; the external board is read-only',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['MARKETING_MANAGER', 'AD_SPECIALIST', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Build a campaign with house creative', 'Draft ad copy with Speedy (lands in the approval queue)', 'Read the attribution view', 'Read the Flywheel loop', 'Check external campaign readiness'],
    related: ['ad-studio', 'streaming-ads', 'flywheel', 'advertiser-console', 'adstream-providers'],
    keywords: ['top speed ads', 'attribution', 'gclid', 'fbclid', 'msclkid', 'utm', 'click tracking', 'impressions', 'ctr', 'external platforms', 'readiness board', 'draft with speedy', 'creative picker', 'flywheel loop'],
  },
  {
    id: 'ads-streaming',
    name: 'Display Ads Streaming \u2014 Ads Library',
    group: 'Marketing, Media & Ads',
    location: 'Every Top Speed customer platform \u2014 the library is managed in Ads OS',
    url: '/',
    purpose: 'The Ads Library streaming system: the house display and text creatives stream into ad slots across every Top Speed customer platform \u2014 the flagship, topspeedappliance.net, topspeedrepairs.com, the satellite sites and the customer apps. Display (IMAGE) and TEXT creatives alternate in each slot, served one at a time by the slot endpoint (GET /api/v1/ads-os/slot) and counted as they serve. The library lives in Ads OS: the free-account and refer-and-earn creatives (added 2026-11-25) run in the same rotation as the house offers. Outside businesses reach the same audience through the Advertiser Console. The stream is a customer-platform surface only \u2014 it never runs inside a workstation.',
    access: 'Public stream on customer platforms; the library is managed by staff in Ads OS',
    actions: ['See the stream live on any customer platform', 'Manage the creative library in Ads OS (staff)', 'Advertise on Top Speed \u2014 Advertiser Console'],
    related: ['top-speed-ads', 'ad-studio', 'advertiser-console', 'streaming-ads'],
    keywords: ['display ads', 'ads library', 'ad streaming', 'display ads streaming', 'house ads', 'ad slot', 'creatives', 'free account ad', 'refer and earn ad', 'ads os'],
  },
  {
    id: 'adstream-providers',
    name: 'AdStream Providers (Top Speed Ads)',
    group: 'Marketing, Media & Ads',
    location: 'topspeedserviceos.com/ad-studio',
    url: '/ad-studio',
    purpose: 'The provider layer of Top Speed Ads: the external ad-serving providers the platform can serve through — Kevel (API-first ad infrastructure), AdButler (multi-format serving), Google Ad Manager (publisher display + video), SpringServe by Magnite and FreeWheel (video/CTV). Phase 1 is a connection registry inside Ad Studio (the "Ad serving" view): staff file a connection request per provider with an account reference, the office completes it once the real provider account exists, and NOTHING is connected or serving a live ad until an account and its key land (Phase 2). Kevel, AdButler and Google Ad Manager start with the owner opening the provider account; SpringServe and FreeWheel are enterprise agreements, also the owner\u2019s alone. The house surfaces (flagship, topspeedappliance.net, appliancepro.net, pepperlists.com) are served by the in-house display feed today; the providers would extend that serving layer, never replace the approval rules.',
    access: 'Ad Studio staff (Marketing Manager, Managers, Master); provider account signups and enterprise contracts are Master (owner) only',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['MARKETING_MANAGER', 'AD_SPECIALIST', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['File a provider connection request', 'Record a provider account reference', 'Disconnect a provider', 'Read the provider readiness steps on the external board'],
    related: ['ad-studio', 'top-speed-ads', 'streaming-ads'],
    keywords: ['adstream', 'ad serving', 'ad server', 'kevel', 'adbutler', 'google ad manager', 'gam', 'springserve', 'magnite', 'freewheel', 'ctv', 'ott', 'provider connections', 'publisher inventory', 'ad serving providers'],
  },
  {
    id: 'insights',
    name: 'Service OS Insights',
    group: 'Marketing, Media & Ads',
    location: 'topspeedserviceos.com/insights',
    url: '/insights',
    purpose: 'The web traffic & website activity manager: FIRST-PARTY lead and booking activity counted from the Service OS database itself (28 days by day, by source/medium/campaign, landing pages, surface tags, ad click IDs, and the lead → booking → completed funnel — records without captured attribution sit in an honest "(not captured)" bucket, never backfilled), PageSpeed Insights snapshots for the eight portfolio homepages (staff-triggered refresh; failures are stored as failures, never invented scores), the Google connections board (GA4, Search Console, Google Business Profile — real connection state only, no metrics until Google access is configured), and the property roster with each platform\'s measurement status from the 2026-11-17 audit.',
    access: 'Staff (DISPATCHER, COMPANY_ADMIN, COMPANY_OWNER, PLATFORM_ADMIN) + MARKETING_MANAGER + AD_SPECIALIST',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['DISPATCHER', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'MARKETING_MANAGER', 'AD_SPECIALIST'],
    actions: ['Read lead & booking activity', 'Refresh PageSpeed snapshots', 'Check Google connection states and the connect steps', 'Read the property measurement roster'],
    related: ['seo-dashboard', 'top-speed-ads', 'ad-studio', 'google-accounts'],
    keywords: ['insights', 'web traffic', 'website activity', 'analytics', 'ga4', 'search console', 'google business profile', 'pagespeed', 'page speed', 'site speed', 'leads by source', 'attribution', 'funnel'],
  },
  {
    id: 'flywheel',
    name: 'Flywheel AI Advertising',
    group: 'Marketing, Media & Ads',
    location: 'topspeedserviceos.com/flywheel',
    url: '/flywheel',
    purpose: 'The Flywheel AI Advertising system: the mini banner that renders approved ads across the platform\'s surfaces. Nothing renders until a campaign is approved in Ad Studio. The manager consoles (Turbo Boss, Appliance Manager, Oversight) carry the Flywheel doors — Marketing OS, Ad Studio and the Advertiser Console — and Flywheel accounts (advertisers and the agency\'s marketing managers) are issued in Work Time Account Access with the same abilities as every other account.',
    access: 'Staff',
    actions: ['Check what the banner is running', 'Follow campaign state from Ad Studio'],
    related: ['ad-studio', 'advertiser-console', 'streaming-ads'],
    keywords: ['flywheel', 'flywheel ai advertising', 'ai advertising', 'banner', 'banner ads', 'advertising system', 'mini banner'],
  },
  {
    id: 'media-os',
    name: 'Media OS',
    group: 'Marketing, Media & Ads',
    location: 'topspeedserviceos.com/media',
    url: '/media',
    purpose: 'The media library behind publishing and the Academy: content records with statuses (Draft → In review → Approved → Published). The Academy curriculum is the library records tagged "training-academy". Library admin stays admin-gated.',
    access: 'Admin: MARKETING_MANAGER, AD_SPECIALIST, COMPANY_ADMIN, COMPANY_OWNER, PLATFORM_ADMIN (the Academy read is open to trainees)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['MARKETING_MANAGER', 'AD_SPECIALIST', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Manage content records and statuses', 'Attach assets', 'Publish library content'],
    related: ['academy', 'page-studio'],
    keywords: ['media os', 'media library', 'content library', 'videos', 'library admin'],
  },
  {
    id: 'publish-center',
    name: 'Publish Center',
    group: 'Marketing, Media & Ads',
    location: 'topspeedserviceos.com/publish-center',
    url: '/publish-center',
    purpose: 'The platform\'s publishing center — where published output is coordinated and the publish feed is reviewed.',
    access: 'Staff',
    actions: ['Review the publish feed', 'Coordinate publishing'],
    related: ['media-os', 'marketing-os'],
    keywords: ['publish center', 'publishing', 'publish feed'],
  },
  {
    id: 'advertiser-console',
    name: 'Advertiser Console',
    group: 'Marketing, Media & Ads',
    location: 'topspeedserviceos.com/advertiser',
    url: '/advertiser',
    purpose: 'The advertiser-facing console where businesses run advertising on the platform — the business side of the Pepper Lists Advertise lane and Flywheel AI Advertising.',
    access: 'Advertiser accounts; staff oversee',
    actions: ['Businesses manage their ads', 'Staff oversee advertiser activity', 'Flywheel advertiser accounts are issued in Work Time Account Access'],
    related: ['ad-studio', 'pepper-lists', 'flywheel'],
    keywords: ['advertiser console', 'advertise', 'advertiser', 'business ads', 'advertise lane', 'flywheel ai advertising'],
  },
  {
    id: 'advertiser-plans',
    name: 'Advertiser Plans & Billing (Flywheel)',
    group: 'Marketing, Media & Ads',
    location: 'topspeedserviceos.com/advertiser (Plans & Billing) + topspeedserviceos.com/ad-studio (Advertiser plans)',
    url: '/advertiser',
    purpose: 'The paid-plan layer of Flywheel AI Advertising: Starter / Growth / Pro plan tiers gate advertiser features (campaign caps, the Streaming Ads channel, the AI copy drafter, attribution and loop views, the creative picker) above the grandfathered baseline every existing advertiser keeps. Advertisers subscribe through Stripe Checkout; failed payments run ACTIVE → PAST_DUE → GRACE (owner-set window, default 7 days) → SUSPENDED (read-only). Plan PRICES are owner-configured only: a plan with no price set cannot be checked out, and its Stripe Product/Price is created at the moment the owner sets the price — nothing is ever priced by default.',
    access: 'Advertisers manage their own plan in the Advertiser Console; prices, plan structure, the grace window and office grants are Master (owner) only',
    actions: ['Compare plans and subscribe (advertiser)', 'Upgrade, schedule a downgrade, or cancel at period end (advertiser)', 'Set a plan price — syncs to Stripe (Master only)', 'Edit plan features and campaign caps (Master only)', 'Grant or revoke a plan without payment (Master only, audited)', 'See every advertiser\'s plan status and the past-due list'],
    related: ['ad-studio', 'advertiser-console', 'flywheel', 'streaming-ads'],
    keywords: ['advertiser plans', 'plans', 'billing', 'subscription', 'subscribe', 'plan price', 'starter', 'growth', 'pro plan', 'past due', 'grace period', 'office grant', 'flywheel plans'],
  },
  {
    id: 'ad-specialist',
    name: 'Ad Specialist Accounts',
    group: 'Marketing, Media & Ads',
    location: 'topspeedserviceos.com/ad-specialist (apply) + Work Time Account Access (issue)',
    url: '/ad-specialist',
    purpose: 'The account class for Top Speed\'s own ad specialists — the people who RUN the advertising (Google Search, Display and retargeting ads, Facebook ads, SEO marketing, and the in-house Flywheel system), fully separate from the advertiser marketplace accounts businesses hold. Specialists work in Marketing OS / Top Speed Local OS, Top Speed Ads (Ad Studio), Page Studio, Media OS and Insights — marketing workstations only, and campaign approval stays Master-only. Accounts are issued by the Master in Work Time Account Access, or created PENDING by the public application on this page and activated when the Master issues the account\'s Speedy Verify code; sign-in runs the full pipeline (password or office temporary password → Speedy Verify code → Layer 2).',
    access: 'Public application page; accounts are Master-issued or Master-activated (pending until then)',
    actions: ['Apply for an Ad Specialist account', 'Master: issue an Ad Specialist account in Work Time Account Access', 'Master: activate a pending application by issuing its Speedy Verify code'],
    related: ['marketing-os', 'ad-studio', 'page-studio', 'work-time'],
    keywords: ['ad specialist', 'ad specialists', 'advertising specialist', 'marketing account', 'run ads', 'google ads specialist', 'facebook ads specialist', 'seo specialist', 'apply'],
  },

  /* -------------------------------- Training -------------------------------- */
  {
    id: 'academy',
    name: 'Training Academy',
    group: 'Training',
    location: 'topspeedserviceos.com/academy',
    url: '/academy',
    purpose: 'The staff university: 29 training modules in 8 role tracks, the System Navigator course (modules 30–38, generated from this same system map), Speedy Class, and an AI Specialist coach for every department. Every staff role and provider trainees enter as learners; Media OS admin stays separate.',
    access: 'All staff + provider trainees (PROVIDER_TECH, PROVIDER_OWNER, TECHNICIAN, MARKETING_MANAGER, AD_SPECIALIST)',
    actions: ['Study your role track', 'Take the System Navigator course (modules 30–38)', 'Ask Speedy Class or a department Specialist'],
    related: ['navigator', 'media-os'],
    keywords: ['academy', 'training academy', 'training', 'modules', 'courses', 'lessons', 'speedy class', 'specialists', 'coaches', 'system navigator course'],
  },

  /* ------------------------------- Pepper Lists ------------------------------ */
  {
    id: 'pepper-lists',
    name: 'Pepper Lists',
    group: 'Pepper Lists',
    location: 'pepperlists.com (also topspeedserviceos.com/pepper-lists-site)',
    url: 'https://www.pepperlists.com',
    purpose: 'Pepper Lists It by Top Speed OS — exactly three purposes (the Owner, 2026-11-17; supersedes the 2026-11-16 two-category rule). Purpose 1, Pepper Lists Sell: individuals list from a photo through Speedy chat or the camera platform; businesses use the Advertise lane. Purpose 2, Pepper Lists Post: social media + search directories through Channel Connections, plus the Reviews wall — reviews, repair photos and videos, surveys and comment threads. Purpose 3, Pepper Lists Book: booking appliance services with Speedy AI and Top Speed Service OS — the classic web form first, Speedy AI booking below it, the summary-confirm gate, Track My Tech and my bookings.',
    access: 'Public + signed-in customers; staff moderate via Book OS',
    actions: ['List an item from a photo (Sell)', 'Connect social + directory channels and post reviews (Post)', 'Book a service / Track My Tech (Book)', 'Businesses: open the Advertise lane'],
    related: ['review-moderation', 'advertiser-console'],
    keywords: ['pepper lists', 'pepperlists', 'pepper lists it', 'sell purpose', 'post purpose', 'book purpose', 'three purposes', 'listings', 'reviews wall', 'search directories'],
  },
  {
    id: 'pepper-lists-channels',
    name: 'Pepper Lists Channel Connections',
    group: 'Pepper Lists',
    location: 'pepperlists.com — signed-in seller account → Channel Connections (explained publicly at pepperlists.com/how-it-works)',
    url: 'https://www.pepperlists.com',
    purpose: 'Where Pepper Lists sellers connect the channels they sell and post on: SELL — Facebook Marketplace, Google Shopping, eBay, Etsy, Walmart; POST — TikTok, Facebook, YouTube, Instagram, X, LinkedIn, plus the search directories (Google Business Profile, Bing Places, and a general search-directories request — added 2026-11-17 with the three-purpose consolidation; the directory listings always belong to the seller, who claims/verifies them with Google/Microsoft directly). Phase 1 (2026-11-17) is the registry + request workflow: a connect files a PENDING request the office completes on the platform side (the Advertiser Console pattern), each channel shows its real prerequisite, and a row reads CONNECTED only after a real completed flow — no third-party tokens are stored. Sellers can also grant the Muse agent (Pepper) per-channel access (default off, revocable, every change in the SellerChannelAudit log). Per-channel sync/posting engines are Phase 2.',
    access: 'Signed-in Pepper Lists sellers (own connections only); office oversight is a read-only staff API view (statuses + labels, no token material)',
    actions: ['Request a channel connection from your account', 'Grant or revoke Muse-agent access per channel', 'Disconnect a channel (clears the grant too)', 'Office: read connection statuses + audit trail in the oversight view'],
    related: ['pepper-lists', 'advertiser-console'],
    keywords: ['channel connections', 'pepper lists channels', 'connect facebook', 'marketplace connection', 'seller channels', 'agent access grant', 'ebay', 'etsy', 'walmart', 'google shopping', 'tiktok', 'google business profile', 'bing places', 'search directories', 'local listings'],
  },
  {
    id: 'review-moderation',
    name: 'Review Moderation Queue',
    group: 'Pepper Lists',
    location: 'Book OS → Pepper Lists reviews panel (topspeedserviceos.com/book-os)',
    url: '/book-os',
    purpose: 'Where the office handles Pepper Lists reviews: positive reviews publish immediately, but flagged or low-rating reviews wait PENDING (and escalated ones flagged) in this queue. Staff publish, hide, or send the office reply ("Top Speed Appliance — Office"). Ratings only ever come from real reviews of real completed jobs.',
    access: 'All staff',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['DISPATCHER', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Work the PENDING / escalated queue', 'Publish or hide a review', 'Send the office reply'],
    related: ['pepper-lists', 'book-os'],
    keywords: ['review moderation', 'moderate a review', 'moderate review', 'pending reviews', 'reviews queue', 'hide review', 'publish review', 'office reply', 'escalated review'],
  },

  /* ---------------------------------- Parts ---------------------------------- */
  {
    id: 'parts',
    name: 'Parts Supply OS',
    group: 'Parts',
    location: 'topspeedserviceos.com/parts',
    url: '/parts',
    purpose: 'The platform\'s parts home: supplier partners and the featured vendor storefront — Appliance Plus Parts Supply, with deep links into its store, PLUS AI, and Pro shopping.',
    access: 'Staff; customers browse the storefront',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['DISPATCHER', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Open the featured partner storefront', 'Jump to the partner store, PLUS AI, or Pro shopping', 'Check supplier partners', 'Open Plus Select to stage and publish distributor price and inventory updates', 'Open the SpeedStock Pro house division console'],
    related: ['appliance-plus', 'plus-select', 'speedstock-pro'],
    keywords: ['parts', 'parts supply', 'parts supply os', 'order a part', 'order parts', 'suppliers', 'supplier partners'],
  },
  {
    id: 'appliance-plus',
    name: 'Appliance Plus Parts Supply (Vendor Partner)',
    group: 'Parts',
    location: 'applianceplus.vercel.app — Store ?tab=store · PLUS AI ?tab=plus-ai · Pro ?tab=pro · Service OS Connect ?tab=connect',
    url: 'https://applianceplus.vercel.app',
    purpose: 'The vendor partner\'s own platform, powered by PLUS AI: fast parts shopping with fitment help. Fitment counts as "verified" only from stored compatibility records — an AI suggestion alone is never verified. Checkout currently records demo orders; live payments wait on the partner\'s own Stripe. This is Appliance Plus Parts Supply the distributor — not Appliance Plus Air, LLC, which is a separate company.',
    access: 'Partner platform, linked from Parts Supply OS',
    actions: ['Shop the Store (?tab=store)', 'Ask PLUS AI about fitment (?tab=plus-ai)', 'Pro shopping for trade accounts (?tab=pro)', 'Service OS Connect links back to /parts, /book, /track (?tab=connect)'],
    related: ['parts'],
    keywords: ['appliance plus', 'appliance plus parts supply', 'plus ai', 'parts store', 'vendor partner', 'fitment', 'order parts fast'],
  },
  {
    id: 'plus-select',
    name: 'Plus Select — Parts Update Center',
    group: 'Parts',
    location: 'topspeedserviceos.com/plus-select',
    url: '/plus-select',
    purpose: 'The parts price-book and inventory update system (PT-381, built 2026-12-08 at the Owner\u2019s direction; Plus Select is the update system\u2019s own name, not a distributor). Distributor price and stock updates for Marcone, Encompass, Parts Town, Sears PartsDirect and the partner distributor Appliance Plus Parts Supply arrive the way they really arrive — a price-list file import or structured manual entry — because distributor access is manual: no distributor has a live API sync and none is labelled as having one (Marcone publishes no self-serve API and a rejected saved login is never retried; Encompass needs its business application; Parts Town API keys go only to approved partners; Sears PartsDirect has no public parts API). Each run is staged with a computed diff (price changes old to new, stock/availability changes, new parts, discontinued), validated (unknown SKUs, zero or negative prices, duplicates flagged; error rows never publish), reviewed, and published only on owner-level approval with the approver taken from the session; every published run can be rolled back to the exact prior values, and the full history is kept. Publishing updates the per-distributor price/availability records; the chosen source\u2019s cost flows to the part\u2019s book cost, the sell price is never changed by the system (a cost that meets the sell price is flagged SELL_PRICE_AFFECTED), and distributor availability never overwrites Top Speed\u2019s own shelf stock. One published book serves all three platforms — Parts Supply OS reads it live, and SpeedStock Pro Parts (the house division over the same catalog) and the Appliance Plus Parts Supply partner storefront are registered consumers with their publish state tracked here.',
    access: 'Staff (workstation roles); approve/publish and rollback are owner-only',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['DISPATCHER', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['See the distributor registry with honest connection states', 'Stage a price-list file import or a manual entry and read its computed diff', 'Review validation errors and sell-price flags before anything publishes', 'Approve and publish a staged run (owner only)', 'Roll a published run back to the prior values (owner only)', 'Read the published price book and the combined inventory view', 'Set a part\u2019s chosen source distributor', 'See the per-platform publish state for Parts Supply OS, SpeedStock Pro and Appliance Plus Parts Supply'],
    related: ['parts', 'appliance-plus', 'speedstock-pro'],
    keywords: ['plus select', 'parts updates', 'price book', 'price list import', 'distributor prices', 'inventory updates', 'marcone', 'encompass', 'parts town', 'sears partsdirect', 'update center', 'rollback', 'chosen source'],
  },
  {
    id: 'speedstock-pro',
    name: 'SpeedStock Pro Parts — House Division Console',
    group: 'Parts',
    location: 'topspeedserviceos.com/speedstock-pro',
    url: '/speedstock-pro',
    purpose: 'The standalone console for SpeedStock Pro Parts, the house parts division of Parts Supply OS (division directed 2026-11-27; the surface was PT-381 flag F1, approved and built as PT-382 on 2026-12-08). SpeedStock Pro brands the same 186-part genuine OEM catalog and holds no prices or stock of its own: this console is a read-only consumer of the one Plus Select published price book, showing the division\u2019s catalog with each part\u2019s chosen-source cost, book cost, owner-set sell price, and per-distributor availability, the division\u2019s publish state (book version, last run), and a low-availability view that surfaces parts whose best distributor availability — or whose chosen source — is low, out of stock, or discontinued. There is no price-editing path here by design: updates are staged and published only in Plus Select, and distributor availability never overwrites Top Speed\u2019s own shelf stock, which this console shows read-only. Before the first Plus Select run publishes, the book is honestly empty (version 0) and the console says so.',
    access: 'Staff (workstation roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['DISPATCHER', 'COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN'],
    actions: ['Read the division catalog with published chosen-source costs and book costs', 'See the division publish state — book version and last published run', 'Work the low-availability list (low, out of stock, discontinued)', 'Jump to Plus Select to stage, publish, or switch a chosen source'],
    related: ['parts', 'plus-select', 'appliance-plus'],
    keywords: ['speedstock', 'speedstock pro', 'speedstock pro parts', 'house division', 'parts division', 'division catalog', 'low availability'],
  },

  /* --------------------------- Network & Referrals --------------------------- */
  {
    id: 'referral',
    name: 'Appliance Referral',
    group: 'Network & Referrals',
    location: 'topspeedserviceos.com/refer (also appliancereferral.com)',
    url: '/refer',
    purpose: 'The referral program home: customers share their personal TS-REF link and earn a $25 credit per completed referral — $35 at 5–9, $50 at 10+, milestones $100 at 10 and $250 at 25, 12-month expiry. The referred friend gets $25 off their first repair.',
    access: 'Public + customers; staff watch referral activity in Oversight',
    actions: ['Customers share their referral link', 'Staff check referral activity in Oversight'],
    related: ['oversight', 'flagship'],
    keywords: ['referral', 'appliance referral', 'refer', 'referral credit', 'ts-ref', 'refer a friend', 'appliancereferral'],
  },
  {
    id: 'network-site',
    name: 'Provider Network Site',
    group: 'Network & Referrals',
    location: 'topspeedapplianceservice.com',
    url: 'https://topspeedapplianceservice.com',
    purpose: 'The provider network\'s public home: network businesses, independent providers, and joining the network.',
    access: 'Public; providers and network businesses',
    actions: ['Network recruiting and information', 'Route providers to Speedy Pro'],
    related: ['speedy-pro', 'provider-join'],
    keywords: ['provider network', 'network site', 'topspeedapplianceservice', 'service network', 'network businesses'],
  },
  {
    id: 'pro-tech',
    name: 'Pro Tech — Workforce Registry',
    group: 'Network & Referrals',
    location: 'topspeedserviceos.com/pro-tech',
    url: '/pro-tech',
    purpose: 'The workforce registry: every company and network technician across the four divisions (TSF company techs, NP network pros, APF Appliance Pro field, CNP commercial network pros), with field numbers, levels L1\u2013L7 and territories \u2014 plus the one-click registry backfill for staff.',
    access: 'All staff (DISPATCHER, COMPANY_ADMIN, COMPANY_OWNER, PLATFORM_ADMIN)',
    actions: ['Read the full workforce registry by division', 'Run the registry backfill (staff action)', 'Check field numbers, levels and territories'],
    related: ['speedy-pro', 'provider-join', 'navigator'],
    keywords: ['pro tech', 'workforce registry', 'technician registry', 'divisions', 'field numbers', 'tsf', 'network pro registry', 'backfill'],
  },
  {
    id: 'appliance-pro-commercial',
    name: 'Appliance Pro Commercial — Service Network Site',
    group: 'Network & Referrals',
    location: 'applianceprocommercial.com',
    url: 'https://appliancepro.net',
    purpose: 'The commercial service network\'s public home: businesses book commercial service (doors to Appliance Pro), and commercial service companies and techs apply to join the network — equipment and areas picked with the tap-to-select system, applications land in the Service OS intake.',
    access: 'Public; commercial providers and businesses',
    actions: ['Commercial network recruiting and information', 'Businesses route to commercial booking', 'Commercial pros apply to join (intake: applianceprocommercial-apply)'],
    related: ['network-site', 'appliance-pro', 'pro-tech'],
    keywords: ['appliance pro commercial', 'commercial network', 'applianceprocommercial', 'commercial providers', 'commercial service network'],
  },
  {
    id: 'speedy-pro',
    name: 'Speedy Pro — Tech App',
    group: 'Network & Referrals',
    location: 'topspeedserviceos.com/speedy-pro',
    url: '/speedy-pro',
    purpose: 'The provider/tech app: job offers, accepting work, field status, and completion. Providers work only in Speedy Pro — never in the customer or commercial doors.',
    access: 'Providers (PROVIDER_TECH, PROVIDER_OWNER); staff oversee',
    actions: ['Receive and accept job offers', 'Update job status in the field', 'Complete jobs'],
    related: ['network-site', 'dispatch-dashboard'],
    keywords: ['speedy pro', 'tech app', 'provider app', 'technician app', 'field app', 'job offers'],
  },
  {
    id: 'tech',
    name: 'Tech App — Company Tech',
    group: 'Network & Referrals',
    location: 'topspeedserviceos.com/tech',
    url: '/tech',
    purpose: 'The Company Tech door of the Tech App: office-issued accounts for Top Speed’s own technicians — their own jobs, stages and field work, feeding the one Service Setters dispatch pipeline.',
    access: 'Company technicians (office-issued accounts); staff oversee',
    actions: ['Work assigned jobs', 'Advance job stages in the field'],
    related: ['speedy-pro', 'dispatch-dashboard', 'track-console'],
    keywords: ['tech app', 'company tech', 'field pro', 'technician door', 'my jobs'],
  },
  {
    id: 'tech-network',
    name: 'Network Tech',
    group: 'Network & Referrals',
    location: 'topspeedserviceos.com/tech-network',
    url: '/tech-network',
    purpose: 'The Network Tech door of the Tech App: independent providers who applied to join work their offered and assigned jobs here — the same one Service Setters dispatch pipeline.',
    access: 'Network providers (PROVIDER_TECH, PROVIDER_OWNER); staff oversee',
    actions: ['Receive and accept job offers', 'Work assigned network jobs'],
    related: ['speedy-pro', 'provider-join', 'dispatch-dashboard'],
    keywords: ['network tech', 'tech network', 'provider door', 'independent providers'],
  },
  {
    id: 'provider-join',
    name: 'Provider Join',
    group: 'Network & Referrals',
    location: 'topspeedserviceos.com/provider-join',
    url: '/provider-join',
    purpose: 'Where new providers and network businesses join the Top Speed network.',
    access: 'Public (join); the team reviews',
    actions: ['Start a provider application', 'Route applicants into the network'],
    related: ['network-site', 'speedy-pro'],
    keywords: ['provider join', 'join the network', 'join network', 'provider signup', 'become a provider'],
  },

  /* ---------------------------- Customer Surfaces ---------------------------- */
  {
    id: 'flagship',
    name: 'Service OS Flagship',
    group: 'Customer Surfaces',
    location: 'topspeedserviceos.com',
    url: 'https://topspeedserviceos.com',
    purpose: 'The flagship platform home — every console, app, and customer surface hangs off this one domain and the shared Service OS backend.',
    access: 'Public',
    actions: ['Start anywhere: booking, tracking, Speedy, the apps'],
    related: ['book', 'customer-app', 'speedy'],
    keywords: ['flagship', 'main site', 'home page', 'topspeedserviceos', 'platform home'],
  },
  {
    id: 'book',
    name: 'Book a Repair — Web Form',
    group: 'Customer Surfaces',
    location: 'topspeedserviceos.com/book',
    url: '/book',
    purpose: 'The classic booking form — the PRIMARY booking path on every surface, because traditional customers prefer it. It is never removed, hidden, or gated behind chat; Speedy AI booking sits below it as the high-tech option. The $99 residential diagnostic is collected at booking and credited toward an approved repair.',
    access: 'Public',
    actions: ['Book a repair with the form', 'Bookings land in the Book OS setter queue'],
    related: ['book-os', 'speedy'],
    keywords: ['book', 'booking form', 'web form', 'book a repair', 'classic booking', 'booking page'],
  },
  {
    id: 'customer-app',
    name: 'Appliance Connect — Customer App',
    group: 'Customer Surfaces',
    location: 'topspeedserviceos.com/app',
    url: '/app',
    purpose: 'The customer app: book, track your tech, talk to Speedy, and manage jobs from one place.',
    access: 'Customers',
    actions: ['Book and track jobs', 'Talk to Speedy', 'Manage account and jobs', 'Appliance X — My Records: your equipment passports, estimates, invoices, payments, warranties, service history and recalls, folded live from Service OS (GET /api/v1/appliance-x/me, signed-in, own records only)', 'Get every Top Speed app at /app-download — the super-advanced Get Apps page: per-app QR codes, device-aware download buttons, door tabs and search'],
    related: ['book', 'connect-pro', 'appliance-intelligence'],
    keywords: ['appliance connect', 'customer app', 'the app', 'connect app'],
  },
  {
    id: 'appliance-connect-site',
    name: 'Appliance Connect — App Website',
    group: 'Customer Surfaces',
    location: 'applianceconnect.app (also applianceconnect.com)',
    url: '/app',
    purpose: 'The public website for the Appliance Connect app: features, the property-manager Pro mode, service areas, and the download doors (Android APK + the web app). The app itself lives at topspeedserviceos.com/app and in the Expo builds.',
    access: 'Public',
    actions: ['Download the Android app', 'Open the web app', 'Create a free account'],
    related: ['customer-app', 'connect-pro', 'appliance-intelligence'],
    keywords: ['appliance connect site', 'applianceconnect.app', 'applianceconnect.com', 'app website', 'download the app'],
  },
  {
    id: 'turbo-search-site',
    name: 'Turbo AI — turbo.ai',
    group: 'Customer Surfaces',
    location: 'turbo.ai (also turbofind.com)',
    url: 'https://turbo.ai',
    purpose: 'The standalone home of Turbo AI (renamed from Turbo AI Powered Search, Owner directive 2026-12-19, PT-718): the live Turbo AI search engine powered by OpenAI GPT-5 with the full knowledge stack (open-web answers plus local listings, the Top Speed network pinned first in near-me results and disclosed). The same embed runs on every flagship and satellite surface.',
    access: 'Public',
    actions: ['Search the web and local services', 'Open the Live Service Listings', 'Businesses join the network to be pinned'],
    related: ['flagship', 'speed-local', 'network-site'],
    keywords: ['turbo ai', 'turbo search', 'turbo.ai', 'turbofind', 'turbo find', 'ai search', 'search engine'],
  },
  {
    id: 'connect-pro',
    name: 'Appliance Connect Pro',
    group: 'Customer Surfaces',
    location: 'applianceconnectpro.com (portal on topspeedserviceos.com/connect-pro)',
    url: 'https://www.applianceconnectpro.com',
    purpose: 'Homeowners and property managers ONLY, behind a business login — a plain customer session never unlocks it. New accounts are created on the web portal first; the app is sign-in-only for existing accounts.',
    access: 'Homeowners + property managers (business login)',
    actions: ['Portal sign-up (first step for new accounts)', 'Property managers run multi-unit work', 'PM rate card $45 diagnostic / $185 flat labor on the portal (this door only)', 'Appliance X — Portfolio Records: properties, equipment passports per unit, service/warranty status and invoices across your own portfolio (GET /api/v1/appliance-x/portfolio, PM accounts only)', 'Get every Top Speed app at /app-download — the super-advanced Get Apps page: per-app QR codes, device-aware download buttons, door tabs and search'],
    related: ['customer-app', 'appliance-pro', 'appliance-intelligence'],
    keywords: ['connect pro', 'appliance connect pro', 'property managers', 'homeowners', 'business login', 'pm portal'],
  },
  {
    id: 'appliance-pro',
    name: 'Appliance Pro — Commercial Portal',
    group: 'Customer Surfaces',
    location: 'appliancepro.net',
    url: 'https://appliancepro.net',
    purpose: 'COMMERCIAL only: the business portal for companies and facilities — service requests, agreements, and multi-unit work. Commercial work is priced by custom quote; the $99 diagnostic is residential-only and never appears here.',
    access: 'Commercial accounts (business login)',
    actions: ['Submit commercial service requests', 'Manage agreements and units', 'Get every Top Speed app at /app-download — the super-advanced Get Apps page: per-app QR codes, device-aware download buttons, door tabs and search'],
    related: ['connect-pro', 'work-time', 'laundromat-division'],
    keywords: ['appliance pro', 'appliancepro', 'appliancepro.net', 'commercial portal', 'commercial accounts', 'business portal'],
  },
  {
    id: 'net-site',
    name: 'TopSpeedAppliance.net — Customer Website',
    group: 'Customer Surfaces',
    location: 'www.topspeedappliance.net',
    url: 'https://www.topspeedappliance.net',
    purpose: 'The customer website: services, service areas, and the 131 published landing pages across 65 tri-county cities, with booking and portal login. Its bookings flow into the same Service OS setter queue.',
    access: 'Public',
    actions: ['Customer information and booking', '170 landing pages across 104 cities'],
    related: ['flagship', 'book'],
    keywords: ['topspeedappliance.net', '.net', 'dot net', 'customer website', 'landing pages', 'service pages'],
  },
  {
    id: 'cleanout-vents',
    name: 'Cleanout Vents — Partner',
    group: 'Customer Surfaces',
    location: 'topspeedserviceos.com/cleanout-vents-site · cleanoutvents.com',
    url: '/cleanout-vents-site',
    purpose: 'The registered dryer-vent partner. Top Speed never books vent cleaning and never quotes a vent price: route customers to Cleanout Vents at 844-460-7038. Their standalone site\'s Book Online doors land on the Service OS partner page for instant booking through Speedy chat.',
    access: 'Public; partner',
    actions: ['Route vent-cleaning customers to 844-460-7038', 'Partner page books through Speedy chat'],
    related: ['speedy', 'book'],
    keywords: ['cleanout vents', 'cleanoutvents', 'dryer vent', 'vent cleaning', 'vent partner', 'dryer vent cleaning'],
  },
  {
    id: 'explore',
    name: 'The Four Engines — Explore',
    group: 'Customer Surfaces',
    location: 'topspeedserviceos.com/explore',
    url: '/explore',
    purpose: 'Search, Estimate, Recommend and Compare: one search over the services, honest price PREVIEWS (a preview is never a quote — amount stays null until a human quotes), recommendations that route a clogged dryer vent to Cleanout Vents first, and the company comparison table.',
    access: 'Public',
    actions: ['Search services', 'Preview a price', 'Get a recommendation', 'Compare companies'],
    related: ['book', 'cleanout-vents'],
    keywords: ['explore', 'engines', 'four engines', 'search engine', 'estimate engine', 'recommend', 'compare', 'price preview'],
  },
  {
    id: 'speedy',
    name: 'Speedy — Customer AI',
    group: 'Customer Surfaces',
    location: 'topspeedserviceos.com/speedy (and the Speedy widget on every surface)',
    url: '/speedy',
    purpose: 'The customer-facing AI — the platform\'s Assistant Manager: answers questions, reads photos for a preliminary diagnosis, and books through chat ONLY after summarizing the details and getting the customer\'s confirmation (the summary gate — nothing goes to the Service Setters without it). Status and answer mode: /api/v1/speedy/status.',
    access: 'Public',
    actions: ['Answer customer questions', 'Photo diagnosis', 'Chat booking behind the summary gate'],
    related: ['chats', 'book', 'navigator'],
    keywords: ['speedy', 'customer ai', 'speedy ai', 'chat assistant', 'photo diagnosis', 'assistant manager', 'speedy status'],
  },

  /* --------------------------- External Dashboards --------------------------- */
  {
    id: 'ext-vercel',
    name: 'Vercel Dashboard',
    group: 'External Dashboards',
    location: 'vercel.com — team "Top Speed Appliance\'s projects"',
    url: 'https://vercel.com',
    purpose: 'Deploys, domains and project settings for every site (flagship "web", the API project, .net, appliancepro, cleanoutvents, applianceplus). Outside the platform — you sign in there with the team account.',
    access: 'Master (team account)',
    actions: ['Inspect deployments', 'Manage domains', 'Promote .net previews to Production'],
    related: ['ext-github'],
    keywords: ['vercel', 'vercel dashboard', 'deploys', 'hosting', 'deployments'],
  },
  {
    id: 'ext-github',
    name: 'GitHub',
    group: 'External Dashboards',
    location: 'github.com/starlabelgroup-cpu',
    url: 'https://github.com/starlabelgroup-cpu',
    purpose: 'The code repositories for every platform — flagship Service OS, .net, appliancepro, Cleanout Vents, Appliance Plus. Outside the platform; the connector pushes are text-only, so binary files go up through the web upload.',
    access: 'Master (starlabelgroup-cpu)',
    actions: ['Browse repositories', 'Review pushes and history'],
    related: ['ext-vercel'],
    keywords: ['github', 'code', 'repositories', 'repos', 'source code'],
  },
  {
    id: 'ext-stripe',
    name: 'Stripe Dashboard',
    group: 'External Dashboards',
    location: 'dashboard.stripe.com',
    url: 'https://dashboard.stripe.com',
    purpose: 'The live Stripe account (Top Speed Appliance LLC): payments, and Settings → Payouts where the bank account is added — payouts stay disabled until that step is done. Outside the platform.',
    access: 'Master',
    actions: ['Review payments', 'Add the payout bank account (Settings → Payouts)'],
    related: ['payments'],
    keywords: ['stripe dashboard', 'stripe account', 'payout settings', 'bank account'],
  },
  {
    id: 'ext-porkbun',
    name: 'Porkbun',
    group: 'External Dashboards',
    location: 'porkbun.com — account "topspeeddomains"',
    url: 'https://porkbun.com',
    purpose: 'Registrar for topspeedserviceos.com and the newer domains; its DNS also carries the Resend email records. Outside the platform.',
    access: 'Master',
    actions: ['Manage domains', 'Edit DNS'],
    related: ['ext-nsol', 'ext-resend'],
    keywords: ['porkbun', 'domains', 'registrar', 'dns', 'domain names'],
  },
  {
    id: 'ext-nsol',
    name: 'Network Solutions',
    group: 'External Dashboards',
    location: 'networksolutions.com',
    url: 'https://www.networksolutions.com',
    purpose: 'Registrar for appliancereferral.com (the starlabelgroup account) and appliancepro.net (the service@ account). Outside the platform.',
    access: 'Master',
    actions: ['Manage those two domains', 'Renewals and DNS'],
    related: ['ext-porkbun', 'referral', 'appliance-pro'],
    keywords: ['network solutions', 'nsol', 'registrar', 'appliancereferral domain', 'appliancepro domain'],
  },
  {
    id: 'ext-resend',
    name: 'Resend',
    group: 'External Dashboards',
    location: 'resend.com',
    url: 'https://resend.com',
    purpose: 'The email service behind the Email Manager: verified sending domains, the inbound webhook that files mail into Book OS, and delivery logs. Outside the platform.',
    access: 'Master',
    actions: ['Check email delivery', 'Manage domains and webhooks'],
    related: ['email-manager'],
    keywords: ['resend', 'email service', 'email delivery', 'webhooks', 'sending domains'],
  },
  {
    id: 'ext-meta',
    name: 'Meta Business Suite',
    group: 'External Dashboards',
    location: 'business.facebook.com',
    url: 'https://business.facebook.com',
    purpose: 'Facebook Pages (Repair & Installation, Sales & Delivery, Cleanout Vents), Instagram, Meta ads and the Marketplace presence. Outside the platform.',
    access: 'Master',
    actions: ['Manage Pages and ads', 'Marketplace and catalog'],
    related: ['ad-studio', 'pepper-lists'],
    keywords: ['meta', 'meta business', 'facebook business', 'business suite', 'facebook pages', 'instagram'],
  },
  {
    id: 'ext-google',
    name: 'Google — Ads, Business, Workspace',
    group: 'External Dashboards',
    location: 'ads.google.com · business.google.com · admin.google.com',
    url: 'https://ads.google.com',
    purpose: 'The platform\'s Google presence: Ads campaigns (all per-domain campaigns stay paused until the owner funds them), Business Profiles, and Workspace admin for the service@ mailbox. Outside the platform.',
    access: 'Master',
    actions: ['Google Ads', 'Business Profiles', 'Workspace admin'],
    related: ['google-accounts', 'seo-dashboard'],
    keywords: ['google', 'google ads', 'google business', 'business profile', 'workspace', 'workspace admin', 'gmail admin'],
  },
  {
    id: 'top-speed-centers',
    name: 'Top Speed Centers — Pilot Console',
    group: 'Network & Referrals',
    location: 'topspeedserviceos.com/centers',
    url: '/centers',
    purpose: 'Top Speed Centers (P-120, Owner voice approval 2026-12-11): walk-in centers where people buy appliances, water filters and parts — physical attraction points feeding bookings. Pilot ONE center inside/beside the planned office before leasing multiples; five-zone format (parts & filter wall, BookPOS counter, Speedy/Pepper Assist kiosk, PulseStreet screens, repair intake/drop-off); 90-day foot-traffic to booking measurement before a second location. No lease, spend or inventory committed; center prices PROPOSED until the Owner adopts; locked repair pricing unchanged. Gates: office lease, city business tax receipt (county held), lawyer review. Staff console; signed out shows only the customer front door.',
    access: 'Staff (workstation roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'DISPATCHER'],
    actions: ['Review the five-zone pilot format', 'Run illustrative 90-day conversion math', 'Track opening checklist and gates'],
    related: ['partner-network', 'pulsestreet', 'bookpos', 'everywhere', 'navigator'],
    keywords: ['centers', 'top speed centers', 'walk-in', 'retail', 'water filters', 'parts wall', 'pilot center', 'p-120'],
  },
  {
    id: 'partner-network',
    name: 'PulseStreet Partner Network — Pilot Console',
    group: 'Network & Referrals',
    location: 'topspeedserviceos.com/partner-network',
    url: '/partner-network',
    purpose: 'PulseStreet Partner Network (P-121/P-122, Owner voice approval 2026-12-11): large partner network booking appliance repair services — laundromats first, appliance stores second, property managers third. 10-partner Broward pilot tracker as labelled slots; no business named, contacted or enrolled until verified and Owner-approved. Tracked QR/link per partner; scans never claimed as bookings; Ad Share credits only on completed Book OS bookings (adopted schedule, nontransferable, never cash); partner protection; aggregate reports only. Agreement pack drafted and gated on lawyer review; county BTR held, city BTR pending; no outreach/signing until lawyer review plus the Owner partner-list approval. Staff console; signed out shows only the customer front door.',
    access: 'Staff (workstation roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'DISPATCHER'],
    actions: ['Review recruitment order and partner pitch', 'Track the 10 pilot slots', 'Check agreement and compliance gates'],
    related: ['top-speed-centers', 'pulsestreet', 'everywhere', 'bookpos', 'navigator'],
    keywords: ['partner network', 'partners', 'laundromats', 'appliance stores', 'property managers', 'qr booking', 'ad share credits', 'agreement pack', 'p-121', 'p-122'],
  },
  {
    id: 'jobs',
    name: 'Jobs — Careers Platform',
    group: 'People & Hiring',
    location: 'topspeedserviceos.com/jobs',
    url: '/jobs',
    purpose: 'Jobs platform (PT-460, Owner voice 2026-12-11; apply system added 2026-12-11 on Owner screenshot directive): 27 roles across 8 departments — Service/Field Pro L1-L7, Dispatch/Book OS, Centers retail, Partner Network + flyer commission reps, Advertising/Book Media, Office/Finance/Parts, Training/Academy, Commercial/Laundry/Property accounts, distributors. Pepper System Operations Manager org chart; the Owner ground, Pepper digital. Every role card carries an Apply online link to /jobs/apply?role=<slug>&dept=<dept> plus the Call link; the full web form (name, phone, email, role, department, experience, license/docs claim, availability, city, message, consent, honeypot + form token) POSTs to /api/v1/jobs/apply and shows an on-screen confirmation with the application reference. Applications land in Top Speed Jobs OS (/jobs-os staff console). Public applicant pages, no workstation status; pay/commission PROPOSED until the Owner adopts, lawyer review for commission classification. No fee to apply, ever.',
    access: 'Public (applicants)',
    accessLabel: 'PUBLIC',
    accessRoles: [],
    actions: ['Browse roles by department', 'Apply online for a role (full form, reference on screen)', 'Call (844) 460-7038', 'Ask Speedy', 'Review commission model status'],
    related: ['jobs-os', 'top-speed-centers', 'partner-network', 'navigator'],
    keywords: ['jobs', 'careers', 'hiring', 'apply', 'job application', 'commission', 'technician jobs', 'dispatcher', 'partner rep', 'flyer rep', 'pt-460','area 118'],
  },
  {
    id: 'jobs-os',
    name: 'Jobs OS — Applications Console',
    group: 'People & Hiring',
    location: 'topspeedserviceos.com/jobs-os',
    url: '/jobs-os',
    purpose: 'Top Speed Jobs OS (Owner directive 2026-12-11): the staff console where every application submitted through the public Jobs apply form (/jobs/apply -> POST /api/v1/jobs/apply) is reviewed and worked through the hiring pipeline NEW -> REVIEWING -> CONTACTED -> INTERVIEW -> OFFER -> HIRED -> ONBOARDING (REJECTED / WITHDRAWN exits). List with status/department filters and search, applicant detail (contact, role, department, city, availability, experience, license/docs claimed, message, consent, source, received), call/email applicant, status update with note via the staff API (tsos_token). Pay/commission stay PROPOSED until the Owner adopts them; commission/contractor hires need W-9 + written agreement after lawyer review before first payout. Staff console; signed out shows only the customer front door (PT-244); staff API GET /api/v1/jobs-os/applications must 401 signed-out.',
    access: 'Staff (workstation roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'DISPATCHER'],
    actions: ['Review new job applications', 'Filter/search applicants by status, department, role, city, reference', 'Open applicant detail and call/email them', 'Move an applicant through the hiring pipeline with a note'],
    related: ['jobs', 'top-speed-centers', 'partner-network', 'navigator'],
    keywords: ['jobs os', 'applications', 'applicants', 'hiring pipeline', 'recruiting', 'candidates', 'onboarding'],
  },
  {
    id: 'traffic-truth',
    name: 'Traffic Truth — Visitor Verification',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/traffic-truth',
    url: '/traffic-truth',
    purpose: 'Traffic Truth (PT-462, Owner voice 2026-12-11 after reading 261 GA active users +38.83%): daily visitor verification — what GA active users means, bot vs real-customer signal checklist (engagement, pages/session, geography, source, device, repeat, actions, timing), Speedy interaction funnel visit to booking, daily Pepper verification routine, alert thresholds, convert-don\'t-chase rules (Speedy pops once, silent after Not now). GA NOT API-connected; no fake-live data; 261 figure is the Owner\'s GA reading. Staff console; signed out shows only the customer front door.',
    access: 'Staff (workstation roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'DISPATCHER'],
    actions: ['Score a GA reading bot vs real','Run the daily verification routine','Check Speedy funnel leaks and alert thresholds'],
    related: ['pulsestreet','everywhere','partner-network','navigator'],
    keywords: ['traffic truth','visitor verification','google analytics','active users','bots','speedy funnel','pt-462'],
  },
  {
    id: 'seo-command',
    name: 'SEO Command — PulseStreet SEO Engine',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/seo-command',
    url: '/seo-command',
    purpose: 'SEO Command (PT-466, Owner voice approval 2026-12-11, SEO only no Google Ads): master Search Console + Bing Webmaster, sitemap/IndexNow, 131 landing/65 cities Florida-only indexation, crawl health, structured data inventory, llms/AI visibility, GBP/reviews, content engine, daily task-force routine, PulseTalk/Speedy conversion. Search Console/Bing NOT API-connected; gates named, no fake-live metrics. Staff console; signed out shows only the customer front door.',
    access: 'Staff (workstation roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'DISPATCHER'],
    actions: ['Run Search Console/Bing mastery checklist','Track Florida indexation and crawl health','Check structured data and AI visibility status'],
    related: ['rank-tracker','megamap-reviews','traffic-truth','pulsestreet','everywhere','partner-network','navigator'],
    keywords: ['seo command','search console','bing webmaster','indexnow','sitemap','indexation','llms','pulsestreet seo','pt-466'],
  },
  {
    id: 'turbofind',
    name: 'Turbo AI — Florida Discovery (Area 116)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/turbofind',
    url: '/turbofind',
    purpose: 'Turbo AI Discovery (formerly TurboFind; the Owner 2026-12-11, build all: "If I search I should find what I want"): public Florida discovery layer over the one Service OS — GET /turbofind/search aggregates read-only Turbo Search corpus, live listings, city/service registry (12 covered / 65 published), Speedy knowledge base, Everywhere/PulseStreet catalogs, Pepper Lists feed, price book and referral, each source labelled with counts; no parallel store, no private data, parts detail staff-only, ads labelled AD separate from organic. 20 categories, 27 views REAL/GATED, Florida rings COVERED/PAGE-ONLY/STANDBY/STAFF-ONLY. Hands intent to Turbo Search, Ask Speedy, Tell Speedy, Pepper Book and Pepper Assist; Book via=turbofind. Staff data at GET /api/v1/turbofind/console (per-route STAFF gate). External crawl/Common Crawl/licensed APIs/CZDS/graph/billing gated as named; tier prices PROPOSED. Signed out shows only the customer discovery page.',
    access: 'Public (customers); console API staff only',
    accessLabel: 'PUBLIC',
    accessRoles: [],
    actions: ['Search Florida services, symptoms, cities, offers and knowledge','Book via Turbo AI Discovery or hand off to Pepper Book / Ask Speedy / Tell Speedy','Staff: read source counts, view statuses and gates at /api/v1/turbofind/console'],
    related: ['turbo-search-site','seo-command','traffic-truth','everywhere','pulsestreet','navigator'],
    keywords: ['turbofind','discovery','search','find','florida search','turbo find','area 116'],
  },

  {
    id: 'megamap-reviews',
    name: 'Super MegaMap Pack Reviews (Area 117)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/megamap-reviews',
    url: '/megamap-reviews',
    purpose: 'Super MegaMap Pack Reviews (PT-469, the Owner 2026-12-11 16:53 EST daily user interactions + 16:54 EST Google/Bing/Apple addendum): map-pack presence + honest review engine. Verified GBP 16 reviews, canonical PEAE review link, Lauderhill competitor seed (Appliances N Things 4.7/178, CRS 4.6/265, Mega Appliance Pro 4.2/99, screenshot 2026-12-11, stale warning) with gap math + labelled honest-pace scenarios. Platforms: Google CLAIMED name pending since Dec 4, Bing Places NOT_VERIFIED (mail PIN requested 2026-11-12), Apple Business Connect NOT_CLAIMED (the Owner Apple ID + org verification); no invented review URLs. Review asks after completed jobs: consent/opt-in gated, approved templates only, direct sending gated, $25 credit PRICE-06 any rating separate from referrals. Response drafts only, Owner approval before posting. Funnel visit-Speedy-booking-review tied to Traffic Truth, SEO Command, TurboFind; GBP flywheel 14-day rotation; daily MegaMap line in user-monitor/acquisition crons. Staff console; signed out shows only the customer front door; staff APIs GET /api/v1/megamap-reviews/console + /content 401 signed-out (shell-only page, P-142/D-122).',
    access: 'Staff (workstation roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'DISPATCHER'],
    actions: ['Track map-pack presence per engine (Google/Bing/Apple)','Run consent-gated review asks after completed jobs','Approve draft review responses before posting','Check listings consistency and competitor gap'],
    related: ['rank-tracker','traffic-truth','seo-command','turbofind','flywheel','navigator'],
    keywords: ['megamap','map pack','reviews','google business profile','bing places','apple maps','area 117','pt-469'],
  },
  {
    id: 'approval-log',
    name: 'Pepper Approval Log (Area 119)',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/approval-log',
    url: '/approval-log',
    purpose: 'Pepper Approval Log (Owner directive 2026-12-12 15:26 EST "Create a approval log system by pepper approve"; deploy approved 2026-12-12 15:58 EST APR-20261212-011): the durable record of every Owner approval Pepper acts on - APR id, date/time EST, item, exact wording or option, scope, status, evidence/commit. Searchable staff console with status filter and counts; partial stays partial with the remainder named, blocked names the exact Owner-only step, declines/supersessions logged too, original wording never rewritten (GOV-07: interpretation is never approval). Source of truth is the Pepper approval-log approvals.json, logged same turn as each approval and updated when execution lands; this page is its staff snapshot. Staff console; signed out shows only the customer front door (PT-244).',
    access: 'Staff (workstation roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'DISPATCHER'],
    actions: ['Search approvals by item, wording, APR id, commit or status','Filter by status (live / partial / blocked)','Check the exact wording and scope the Owner approved before acting','Verify execution evidence and what is still owed'],
    related: ['navigator','jobs-os'],
    keywords: ['approval log','approvals','pepper approve','ramone approval','apr','governance','area 119'],
  },
  {
    id: 'rank-tracker',
    name: 'City Rank Tracker (Area 120)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/rank-tracker',
    url: '/rank-tracker',
    purpose: 'City Rank Tracker (APR-20261213-006, the Owner approved 2026-12-13 with the Tier 1 audit): pack position + organic position per city, per query, per engine (Google/Bing/Apple), Tier 1 first (Lauderhill, Fort Lauderdale, Sunrise, then the 12 matcher cities, then 65-city coverage). Honest baseline 2026-12-13: Top Speed not in the top returned organic results for appliance repair <city> FL in any Tier 1 city, GBP unverified so not in the map pack, competitors seen Express Xpert/Berne/Oleg; Bing and Apple not yet checked at baseline. A dash means not seen in the returned results checked, never a guessed rank. Data model city/state/tier/query/engine/packPos/organicPos/status/date/source/checkedDepth/competitorsSeen/notes; source of truth data/rank-entries.json in the rank-tracker workspace, page generated from it, weekly check via scripts/rank_tracker.py due/add/validate. No SERP scraping. Staff console; signed out shows only the customer front door; baseline behind staff API GET /api/v1/rank-tracker/entries (P-142/D-122, signed-out 401, shell-only page).',
    access: 'Staff (workstation roles)',
    accessLabel: 'STAFF ONLY',
    accessRoles: ['COMPANY_ADMIN', 'COMPANY_OWNER', 'PLATFORM_ADMIN', 'DISPATCHER'],
    actions: ['Run the weekly rank check (due list, signed-out search per city/engine)', 'Record pack/organic position or honest not-found with date and source', 'Report pack top-3 and organic #1 movement city by city'],
    related: ['seo-command','megamap-reviews','traffic-truth','navigator'],
    keywords: ['rank tracker','city rank','ranking','map pack position','organic position','google bing apple','area 120','apr-20261213-006'],
  },
  {
    id: 'appliance-plus-os',
    name: 'Appliance Plus OS — Store + Parts Supply (Area 121)',
    group: 'Parts',
    location: 'appliance-plus-app.vercel.app — /commerce-os /cart /book /express /developer /admin',
    url: 'https://appliance-plus-app.vercel.app',
    purpose: 'Appliance Plus full platform (APR-20261213-010..015, built 2026-12-13, no-demo conversion APR-20261213-025): consumer Store + professional Parts Supply divisions, Commerce OS 51 industry queues, PlusCart 360, monochrome theme with futuristic plus logo. Booking and dispatch integrate into Top Speed Service OS: /book and /express post to Book OS (source APPLIANCE_PLUS, PENDING_DISPATCH, setter dispatch to Field Pro/Network Pro sort-only) and the Sales OS channels panel links Sales OS + Appliance Plus OS + Appliance Express Sales OS on one backend. Real platform, honest empty states: catalog/inventory/orders/checkout APIs answer 503 not_configured until DATABASE_URL, ADMIN_TOKEN, real stock/prices or a supplier feed, and Stripe keys are configured — no demo items, prices or fees. NOT Appliance Plus Air, LLC (separate company), and distinct from the Appliance Plus Parts Supply vendor-partner storefront area. API gateway/docs: /api/gateway, /api/docs, /api/openapi.json (APR-20261214-005/006).',
    access: 'Public storefront; staff admin locked until admin credentials are configured',
    actions: ['Open the storefront and Commerce OS queues', 'Check /book and /express bookings landing in Book OS', 'Read API gateway/docs/OpenAPI state', 'Name the exact credential gates before promising stock, prices or checkout'],
    related: ['appliance-plus', 'parts', 'sales-os', 'book-os', 'api-gateway'],
    keywords: ['appliance plus os', 'appliance plus store', 'parts supply', 'commerce os', 'pluscart', 'area 121', 'apr-20261213-010'],
  },
  {
    id: 'livesphere',
    name: 'LiveSphere — Live Commerce (Area 122)',
    group: 'Marketing & Growth',
    location: 'livesphere-bay.vercel.app — /live-shop /admin; PT-648 full package (2026-12-18): /market /live /stores /auctions /requests /cart /sellers /plans /developer /integrations, taxonomy indexes /surfaces /workflows /displays /industry /ai-agents /os-divisions, and 113 detail pages at root-level URLs (/surfaces-<slug>, /workflows-<slug>, /displays-<slug>, /industry-<slug>, /ai-agents-<slug>, /os-divisions-<slug>)',
    url: 'https://livesphere-bay.vercel.app',
    purpose: 'LiveSphere super live-commerce platform (APR-20261213-016/017/019, v3 live 2026-12-13, no-demo conversion APR-20261213-025): live sessions, seller studio, live-shop interface, universal cart with reserve-no-payment, merchant admin publishing, own repo and API. Real platform, honest empty states: no live sellers or products are claimed until real sellers list; camera is device preview only, not broadcast. Products/sellers/sessions/auth/checkout APIs answer honest 503 until DATABASE_URL, AUTH_SECRET, seller verification, Stripe Connect and LiveKit/Mux keys are configured. API gateway/docs: /api/gateway, /api/docs, /api/openapi.json (APR-20261214-005/006). PT-648 FULL PACKAGE (APR-20261218-025, live 2026-12-18): every codex category now has its own page — 26 surfaces, 21 workflows, 15 displays, 20 industry sites, 15 AI agents, 16 OS divisions (113 detail pages) — plus GET /api/shops proxying the real Appliance Express connected-shops directory; sellers/products/sessions stay honest zero until the owner gates connect.',
    access: 'Public live-shop; seller/admin functions gated on configured auth',
    actions: ['Open the live-shop and check the honest seller/product state', 'Read API gateway/docs/OpenAPI state', 'Name the exact credential gates before promising live selling or payment', 'Open /market, a taxonomy index and a detail page (e.g. /surfaces-market) and confirm they resolve', 'Check GET /api/shops returns the real connected-shops directory'],
    related: ['appliance-plus-os', 'flyos-fly-stream', 'adstream-os', 'api-gateway'],
    keywords: ['livesphere', 'live sphere', 'live commerce', 'live shop', 'live shopping', 'area 122', 'apr-20261213-016', 'pt-648', 'apr-20261218-025', 'full package'],
  },
  {
    id: 'flyos-fly-stream',
    name: 'Speed Flyers FlyOS + Fly Stream (Area 123)',
    group: 'Marketing & Growth',
    location: 'speed-flyers-flyos.vercel.app — #flystream #rotation #playbook, /api/rotation /api/connect',
    url: 'https://speed-flyers-flyos.vercel.app',
    purpose: 'Speed Flyers FlyOS + Fly Stream (APR-20261213-022/023/029, live 2026-12-13, no-demo conversion APR-20261213-025): multi-tenant flyer distribution OS — campaigns, QR tracking, GPS route optimizer, partner portal, consent leads, analytics, FlyStudio — plus the Fly Stream broadcasting layer. The 139 circulating digital flyer/ad campaigns (DF-001..139 / AD-001..139, APR-20261213-031..038) rotate every 3 minutes through the fleet LIVE STREAMING ADS player (rotation-embed.js) on every platform, app, website, landing and city page, with daily slate pushes and weekly circulation; impressions are not counted or invented until analytics storage exists. Distinct from the older FLY Network serving layer at /fly. Real platform: records/auth/webhooks answer honest 503 until DATABASE_URL, tenant, admin/session/webhook secrets and integration keys are configured; live broadcast gated on FLYSTREAM_PROVIDER_KEY. API gateway/docs: /api/gateway, /api/docs, /api/openapi.json (APR-20261214-005/006).',
    access: 'Public console and rotation feed; staff records gated on configured auth',
    actions: ['Watch the 139 rotation advance (3-minute slots) and check the daily slate', 'Open Fly Stream access and the /api/connect platform registry', 'Read API gateway/docs/OpenAPI state', 'Name the exact credential gates before promising records, broadcast or print'],
    related: ['fly-network', 'speed-flyers-playbook', 'adstream-os', 'everywhere', 'api-gateway'],
    keywords: ['flyos', 'fly stream', 'flystream', 'speed flyers', '139 flyers', '139 ads', 'rotation', 'area 123', 'apr-20261213-022'],
  },
  {
    id: 'adstream-os',
    name: 'Top Speed AdStream OS (Area 124)',
    group: 'Marketing & Growth',
    location: 'top-speed-adstream-os.vercel.app',
    url: 'https://top-speed-adstream-os.vercel.app',
    purpose: 'Top Speed AdStream OS (APR-20261213-036, live 2026-12-13): one campaign, every format, every platform — video/stream/text/display formats, publishers, placements, creatives, decisioning with honest fill:false, events with dedup, analytics, integrations and signed webhooks, own repo and API. It carries the live Fly Stream 139 rotation feed into the fleet streaming player. Real platform, no demo: database/admin/integrations answer honest not_configured until DATABASE_URL, ADSTREAM_ADMIN_KEY, webhook secret and provider/integration keys are configured; no impressions or revenue are invented and no money is collected. Distinct from the AdStream Providers connection registry inside Ad Studio. API gateway/docs: /api/gateway, /api/docs, /api/openapi.json (APR-20261214-005/006).',
    access: 'Public console; admin and provider functions gated on configured keys',
    actions: ['Check the live 139 rotation feed inside AdStream', 'Read API gateway/docs/OpenAPI and integration gate state', 'Name the exact credential gates before promising provider ads, billing or payouts'],
    related: ['advertising-center', 'adstream-providers', 'flyos-fly-stream', 'top-speed-ads', 'api-gateway'],
    keywords: ['adstream', 'adstream os', 'ad stream', 'streaming ads platform', 'area 124', 'apr-20261213-036'],
  },
  {
    id: 'ad-gps',
    name: 'Ad GPS (Ad Tracking System)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/ad-gps — API /api/v1/ad-gps',
    url: 'https://topspeedserviceos.com/ad-gps',
    purpose: 'Ad GPS (Owner directive 2026-12-22): the unified ad tracking system for the three house ad streams — Ad Updates (Tops Updates house promos + published ad posts), Ad Visuals (the streaming playlist: Racing Ads + photo masters) and Ad Fly Stream (the FlyStream/AdStream rotation player, DF series). One intake (POST /api/v1/ad-gps/events: impression/click/call/booking with ad id, exact destination link, surface and placement, dedup by token), one staff summary (GET /api/v1/ad-gps/summary: per-stream totals + CTR, per-ad and per-surface breakdowns), and the Ad Spend system integrated in the same console (Ad Spend AI overview + the Fly campaign ledger + AdStream OS reports linked and merged client-side; Ad GPS never moves money and never invents spend). Cross-system coordination rides window.__tsAdClaims so no two ad systems on a page show the same ad at the same time. Honest gates: events are session-scoped until AD_GPS_DATABASE_URL is configured; client events are not billing-grade.',
    access: 'Staff only (STAFF_ROLES); signed out shows only the customer front door',
    actions: ['Read per-stream impressions/clicks/CTR', 'Read the per-ad leaderboard with exact destination links', 'Read per-surface event counts', 'Check Ad Spend AI overview and jump to the Fly ledger from one console'],
    related: ['adstream-os', 'ad-spend-ai', 'flyos-fly-stream', 'top-speed-ads'],
    keywords: ['ad gps', 'ad tracking', 'gps', 'ad updates tracking', 'ad visuals tracking', 'fly stream tracking', 'ctr', 'impressions', 'clicks'],
  },
  {
    id: 'flywheel-bridge',
    name: 'Flywheel Bridge (Flywheel Platform Integration)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/flywheel — API /api/v1/flywheel',
    url: 'https://topspeedserviceos.com/flywheel',
    purpose: 'Flywheel Bridge (Owner directive 2026-12-22, APR-20261222: "Integrate it — wire Flywheel into the live Service OS"): the live connection between the Flywheel AI Advertising Platform (Ad Central campaigns, AdShare inventory, AdStream distribution, AdField field tasks/evidence — built as its own platform 2026-12-22) and the Service OS. Staff publish APPROVED Flywheel distribution jobs into the live stream rotation (POST /api/v1/flywheel/distribution/publish; the ads join GET /stream/playlist additively via the overlay registry — the base Racing/photo rotation is never modified, and DELETE pulls an ad back out). Flywheel platform events arrive at POST /api/v1/flywheel/events; engagement kinds (impression/click/call/booking) forward into Ad GPS through its own recordEvent intake so tracking stays in one system. Console at /flywheel merges bridge state with Ad GPS and AdStream pointers. Honest gates: overlay + bridge events are session-scoped until FLYWHEEL_DATABASE_URL is configured; the standalone Flywheel API answers at FLYWHEEL_API_URL once Ramone hosts it (NOT_CONFIGURED until then — the bridge works without it); no ad publishes without a Flywheel AdID and an https destination.',
    access: 'Staff only (STAFF_ROLES) for publish/summary; signed out shows only the customer front door',
    actions: ['Publish an approved Flywheel distribution job into the live stream', 'Pull a published Flywheel ad back out of the rotation', 'Read the Flywheel overlay + recent bridge events', 'Check the hosted-API and database gate state'],
    related: ['ad-gps', 'adstream-os', 'flyos-fly-stream', 'top-speed-ads'],
    keywords: ['flywheel', 'flywheel bridge', 'flywheel platform', 'ad central', 'adshare', 'adfield', 'distribution publish', 'stream overlay'],
  },
  {
    id: 'ad-run',
    name: 'Ad Run (Weekly Scheduling Ad Running System)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/ad-run — API /api/v1/ad-run',
    url: 'https://topspeedserviceos.com/ad-run',
    purpose: 'Ad Run (Owner directive 2026-12-22, PT-775: "Create the weekly scheduling ad running system called ad Run for all Top Speed service OS Platforms and apps, social posts for all social media, Search lists for all search engines and search directories by map" + "Run weekly ads, posts, news, offers, deals and more"): the weekly run sheet for everything Top Speed runs. Six families on one board: (1) platform/app ads — Fly Stream rotation, Ad Updates, Super Ads/AI Flystream, the Flywheel overlay, app surfaces; (2) social posts for all social media — the daily publisher rotation across Instagram @rom64220, both Facebook Pages and Threads (SA-03 stays HELD); (3) search listings for all search engines and directories BY MAP — Broward 31 / Palm Beach 16 / Miami-Dade 18 cities with a weekly rotating directory focus (Google Business Profile, Bing Places, Apple Maps, Yelp) plus the llms AI-search files; (4) the weekly news run; (5) offers — the standing /promotions offers verified and rotated; (6) deals — one approval-first deal slot per week from adopted programs only. Ad Run schedules and tracks check-offs (POST /api/v1/ad-run/runs, staff); execution rides the systems that already run each channel, so nothing double-posts or double-serves. A weekly cron delivers the run sheet to the main chat every Monday. Check-offs are session-scoped until AD_RUN_DATABASE_URL is configured.',
    access: 'Staff only (STAFF_ROLES) for the plan and check-offs; signed out shows only the customer front door',
    actions: ['Read this week\'s full run plan across all six families', 'Check off a scheduled run as done or skipped, with a note', 'See live counts from the stream, the Ad Visuals library, promotions, Ad GPS and Super Ads in one place'],
    related: ['flywheel-bridge', 'ad-gps', 'adstream-os', 'top-speed-ads'],
    keywords: ['ad run', 'weekly ads', 'ad schedule', 'run sheet', 'weekly posts', 'news offers deals', 'search listings by map', 'directory rotation'],
  },
  {
    id: 'super-fly-stream',
    name: 'Super Fly Stream (by AdStream Technologies)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/super-fly — API /api/v1/super-fly',
    url: 'https://topspeedserviceos.com/super-fly',
    purpose: 'Super Fly Stream (Owner directives 2026-12-22, PT-779: "Upgrade fly stream to super fly stream by ad stream technologies and create the Google ad system to replace fly stream on all platforms, apps, websites, landing pages and city pages. Remove fly stream from workstation consoles and apps" + "Create clickable Links for every ads in Google ads system" + the Google Search Ads system interconnected with Google Ads across Service OS platforms/apps/websites and Google Search, Maps and apps): the sponsored stream that replaces the Fly Stream rotation. Flagship-served half: GET /super-fly/playlist (public rotating catalog), /super-fly/go/<slug> (click recorded into Ad GPS, 302 to the ad landing page), /super-fly/ad/<slug> (each ad its own Google-Ads-destination landing page: Call / Book / Ask Speedy, verified rate card only), /super-fly/summary (staff). The header player is /shared/super-fly-embed.js (dark card, LIVE, countdown, next-up) mounted where the Fly Stream rotation-embed used to sit. The standalone Super Fly Stream platform (own database, campaign approval workflow, Google Ads adapter) is built and drilled locally; its public hosting rides the PT-776 gate family. Google interconnect state: NOT_CONFIGURED until the owner completes the developer-token + OAuth steps — reported honestly, never faked; campaign on/off and spend stay owner-only.',
    access: 'Staff only (STAFF_ROLES) for the summary/console; signed out shows only the customer front door. Playlist, click and landing routes are public customer surfaces.',
    actions: ['See every live ad with its own landing link and click link', 'Check the Google Ads interconnect state and the exact missing owner steps', 'Watch the header player rotate the Super Fly catalog on the flagship homepage'],
    related: ['ad-run', 'ad-gps', 'flywheel-bridge', 'adstream-os'],
    keywords: ['super fly stream', 'superfly', 'adstream technologies', 'google search ads', 'google ads system', 'fly stream replacement', 'pt-779'],
  },
  {
    id: 'super-fly-video-player',
    name: 'Super Fly Video Player (Super Fly Video Platform)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/super-fly-tv — console /super-fly-tv-console — API /api/v1/super-fly-tv',
    url: 'https://topspeedserviceos.com/super-fly-tv-console',
    purpose: 'Super Fly Video Player (Owner directives 2026-12-23/24, PT-792: build the new Super Fly video platform on the Top Speed Service OS homepage where the old Fly Stream used to be, with 24-hour programmed video streaming; the live-stream screen sits on the flagship homepage directly under the Engage Overdrive TV button/logo; the player is named Super Fly Video Player; the platform is integrated with Super Fly Stream by AdStream): the 24-hour programmed broadcast platform — linear programming only, the broadcast schedule controls what plays next, no on-demand library and no viewer-selected playback. Viewer: topspeedserviceos.com/super-fly-tv (SUPER FLY wordmark, LIVE 24/7, NOW STREAMING on the published rundown, program timeline, channel network: Fly TV One 100, Fly News 101, Fly Entertainment 102, Fly Home 103, Fly Music 104, Fly Shopping 105, Engaged Overdrive TV 106). Commercial breaks are filled by Super Fly Stream by AdStream — the break strip on the viewer rotates the /api/v1/super-fly/playlist catalog and every break click goes through /super-fly/go/<slug> into Ad GPS. Staff console /super-fly-tv-console reads /super-fly-tv/summary (staff): channels, rundown NOW/NEXT, AdStream break-fill state, hosting state. The standalone platform (own database superflytv, broadcast engine, scheduler, playout, media and ads services) is built locally; its public hosting rides the PT-776 gate family and is reported honestly — the flagship-served viewer, homepage screen and this console are the live face today.',
    access: 'Staff only (STAFF_ROLES) for the summary/console; signed out shows only the customer front door. The viewer /super-fly-tv and the homepage stream screen are public customer surfaces.',
    actions: ['Watch the live viewer and the NOW/NEXT program board', 'See the channel network and the full 24-hour rundown', 'See the AdStream break-fill catalog with every ad landing link and click link', 'Check the standalone platform hosting state and the exact owner gate'],
    related: ['super-fly-stream', 'low-fly-stream', 'ad-gps', 'ad-run'],
    keywords: ['super fly video player', 'super fly video platform', 'super fly tv', '24/7 live programming', 'fly tv one', 'video streaming', 'commercial breaks', 'pt-792'],
  },
  {
    id: 'low-fly-stream',
    name: 'Low Fly Stream (by AdStream Technologies)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/low-fly — API /api/v1/low-fly',
    url: 'https://topspeedserviceos.com/low-fly',
    purpose: 'Low Fly Stream (Owner directive 2026-12-23, PT-786: take the OLD Fly Stream setup and create a separate ad stream system for low-visibility partner websites — "we are going to call it Low Fly Stream" — featured on news outlets, news websites and local websites; console in the workstation only, for the owner and his marketers/staff; added to the partnership website and integrated with the partnership network; Low Fly Stream branding on everything, with tracking on every platform and placement): the low-visibility partner tier of the Top Speed ad network, kept fully separate from Super Fly Stream (the flagship / Google Ads tier). Flagship-served system: GET /low-fly/playlist?p=<partnerCode> (public rotation; every ad carries partner-tagged click + landing + convert links), /low-fly/go/<slug> (click recorded into Ad GPS, 302 to the ad landing page), /low-fly/ad/<slug> (each ad its own Low Fly branded landing page: Call / Book / Ask Speedy, verified rate card only), /low-fly/convert/<slug> (booking event recorded, 302 to booking with UTM partner attribution), /low-fly/summary (staff: partner registry, placements, embed snippets, tracking state). Partner websites embed one snippet (/shared/low-fly-embed.js) issued from this console with the partner code + placement from the registry — no partner code, no render, so an untracked Low Fly placement cannot exist. All events flow into Ad GPS as stream=low-fly-stream, per partner and per placement; persistence inherits the Ad GPS gate (session-scoped until AD_GPS_DATABASE_URL is configured — reported, never faked). No spend and no campaign state lives here.',
    access: 'Staff only (STAFF_ROLES) for the summary/console; signed out shows only the customer front door. Playlist, click, landing and convert routes are public partner surfaces.',
    actions: ['See every partner website in the registry with its placements', 'Copy a partner placement embed snippet with its tracking codes', 'See every Low Fly ad with its own landing link and click link', 'Check Low Fly tracking state in Ad GPS'],
    related: ['super-fly-stream', 'ad-gps', 'ad-run', 'flywheel-bridge'],
    keywords: ['low fly stream', 'lowfly', 'partner websites', 'local news', 'news outlets', 'local websites', 'partnership network', 'partner ads', 'pt-786'],
  },
  {
    id: 'ads-layout',
    name: 'Ads Layout (Super Fly Ad Layout System)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/super-fly-network — standalone system with its own database (adslayout)',
    url: 'https://topspeedserviceos.com/super-fly-network',
    purpose: 'Ads Layout (Owner directive 2026-12-24, PT-794: restore the original one-ad Super Fly display on the flagship homepage and save the new three-column Super Fly ad system in a new Ads Layout system with its own database; System Map presence PT-796/P-214, approved 2026-12-24): the layout system that holds the Super Fly Stream Network board — Super Header plus the three-column Network board — as its own platform, separate from the flagship homepage. Own Postgres database adslayout (11 tables, seeded: the network, 14 surfaces, 4 approved placements, Campaign 01 with locked-facts creatives), its own API and staff console. The board display is live at topspeedserviceos.com/super-fly-network. The standalone console and API public hosting are NOT_CONFIGURED until the PT-776 Vercel team-access gate clears — reported honestly, never faked. No spend and no campaign state changes live here; the Super Fly Stream ad system itself is unchanged (upgrades only, per the owner constraint).',
    access: 'Staff only (STAFF_ROLES) for the console and management; the board display at /super-fly-network is a public customer surface.',
    actions: ['Open the three-column Network board display', 'See the surfaces and approved placements in the layout registry', 'See Campaign 01 creatives held in the layout system', 'Check the standalone hosting state and the exact owner gate'],
    related: ['super-fly-stream', 'super-fly-video-player', 'low-fly-stream', 'ad-gps', 'ad-run'],
    keywords: ['ads layout', 'layout system', 'three column board', 'network board', 'super header', 'pt-794', 'pt-796'],
  },
  {
    id: 'retargeting',
    name: 'Top Speed Retargeting Ad OS (Rebook AI + Rebuy AI)',
    group: 'Marketing & Growth',
    location: 'Standalone platform with its own database (retargeting) - API :5000, staff console :5180; runs locally, public hosting gated (PT-776 gate family)',
    purpose: 'Top Speed Retargeting Ad OS (Owner directives 2026-12-24: PT-801 build the retargeting system for the Top Speed ad network, from the same-day retargeting research report; renamed the same day in three steps — "Call retargeting ad system REBOOK / Rebook ai / For All services", "REBUY for all Sales", "Create the Top Speed retargeting ad os"): the retargeting operating system for the Top Speed ad network, with two AI engines on one shared platform — Rebook AI for ALL SERVICES (brings customers back to book; the service engine described here) and Rebuy AI for ALL SALES (PT-804; brings buyers back to buy). The first-party retargeting engine for the Top Speed ad network (Super Fly Stream / AdStream, PulseStream X, Low Fly Stream, Ads Layout). A lightweight pixel on network sites fires page-view, service-view (per appliance), pricing-view, booking-start, booking-complete, call-click and identify events. Identity is first-party first: a server-set first-party cookie per publisher domain plus the network visitor ID carried by the tag domain, stitched across devices by SHA-256 hashed email (raw emails are never stored). The segment engine holds booking abandoners (0-7d), appliance viewers (0-14d: refrigerator, washer, dryer, oven, dishwasher), call clickers (0-14d), pricing viewers (0-30d), all visitors (0-30d) and past customers (180-540d); a booking-complete event suppresses the visitor from every prospect segment immediately. Rebuy AI (PT-804, 2026-12-24) is the sales arm on the same engine: sales surfaces (the shop topspeedappliances.com, Pepper Lists, Crown Vault, and Speed King Apparel prepared), a sales pixel vocabulary (product-view, cart-view, cart-abandon, purchase-complete), sales segments (cart abandoners 0-7d, product viewers 0-14d, sales visitors 0-30d, past buyers 180-540d) with ACTIVE campaigns, and purchase-complete suppression mirroring booking suppression — drilled 25/25 the same day, with the base drill still 30/30 and the reach drill 40/40; sales pixel tags are prepared only, NOT installed on any live site. The decision API returns the single most specific matching creative for a visitor and placement, enforcing per-visitor daily frequency caps (default 3/day per campaign) from logged impressions, and the booking platform reports conversions through an authenticated server-to-server postback with dedup keys. Built and drilled locally 2026-12-24 (30/30 end-to-end drill checks plus identity-stitch and past-customer probes); seed data is demo/drill data with locked-facts creatives only. Google Ads and Meta audience-export adapters are stubs marked NOT_CONFIGURED until the owner connects credentials - reported honestly, never faked. Nothing is publicly hosted, launched or spending; public hosting rides the PT-776 gate family.',
    access: 'Staff only (operator ADMIN / MARKETER sign-in) for the console and management APIs. The pixel, decision and postback endpoints are network plumbing, not customer surfaces; signed out shows only the customer front door.',
    actions: ['See every segment with its rule, membership window and live size', 'See campaigns, creatives and the per-visitor daily frequency caps', 'See event and conversion counts and the recent event feed', 'Check the Google Ads and Meta export adapter state (NOT_CONFIGURED until the owner connects accounts)', 'Check the standalone hosting state and the exact owner gate'],
    related: ['super-fly-stream', 'low-fly-stream', 'ads-layout', 'pulsestream', 'ad-gps'],
    keywords: ['retargeting', 'remarketing', 'pixel', 'audience segments', 'frequency cap', 'booking abandoners', 'conversion postback', 'pt-801', 'top speed retargeting ad os', 'rebook ai', 'rebuy ai', 'pt-804', 'cart abandoners', 'past buyers'],
  },
  {
    id: 'get-top-speed-intelligence',
    name: 'Get Top Speed Intelligence System',
    group: 'Marketing & Growth',
    location: 'Standalone platform with its own database (gettopspeed) - API :5100, staff console :5181; runs locally, public hosting gated (PT-776 gate family)',
    purpose: 'Get Top Speed Intelligence System (Owner approval 2026-12-24, PT-802: "Can we build them all? And fit them in and integrate them? You know like it\'s one system" — the GET TOP SPEED header sits on every Top Speed website, and what sits behind it is a broadcasting system / platform, because it is on every website): ONE integrated broadcast platform with five distinct modules sharing one shell, one database and one operator sign-in. (1) Broadcast Console: publish once and a slim broadcast bar renders under the GET TOP SPEED header on every connected site — title, message, media, CTA, schedule window, priority, targeting (all sites, specific sites or city groups) and city variants resolved from each site\'s registered city, never from visitor tracking. (2) Channel Simulcast: a broadcast can carry the Super Fly Video programmed channel (Fly TV One guide, read from the standalone platform API or the flagship /api/v1/super-fly-tv/guide and normalized) so the same film plays at the same live offset on every site. (3) Partner Broadcasting: partners such as Cleanout Vents get broadcast packages across chosen network sites in one buy, with sponsor labels and their own counts; partner campaigns/creatives are read live from the Ads Layout database (read-only) and broadcast placements are written back through the PlacementMirror export tagged SOURCE: Get Top Speed Intelligence System — the adslayout database is never written directly; direct Ads Layout API write-back is NOT_CONFIGURED until the owner provides a token. (4) Intelligence Loop: every site reports impressions, clicks, call clicks and booking clicks into one event store; the console shows per-broadcast, per-site and per-city counts and a learned ranking computed only from those events. (5) Speedy Voice Feed: GET /api/v1/gts/current?site=<siteKey> serves the current broadcast plus a Speedy-ready spoken block so Speedy on any surface carries the same offer and hours (contract in docs/SPEEDY-CONTRACT.md; Speedy production code untouched by this build). The embed loader passes the retargeting pixel\'s tsr_nid/tsr_lid identifiers and a retargeting segment creative outranks the broadcast CTA when the Retargeting decision API returns one; the hook degrades gracefully when retargeting is offline. Built and drilled locally 2026-12-24 (17/17 end-to-end drill checks, including loader rendering under a mock header, schedule expiry, city variant on/off, partner counts, FLAGSHIP_GUIDE now-playing); seed data is drill data with locked-facts copy only. Fleet embed snippets for all 12 network sites are prepared, NOT pushed; the .net embed is prepared in the .net tree and built GREEN, NOT pushed — promotion is the owner\'s step. Nothing is publicly hosted, launched or spending; public hosting rides the PT-776 gate family.',
    access: 'Staff only (operator sign-in) for the console and management APIs. The broadcast bar itself renders only on customer-facing network sites under the GET TOP SPEED header — never in workstation, staff or management controls. The embed loader, /api/v1/gts/current and /api/v1/gts/events are network plumbing, not staff surfaces.',
    actions: ['Publish a broadcast once and see it carried on every connected site', 'See per-broadcast, per-site and per-city performance and the learned ranking', 'Manage partner broadcast packages and sponsor labels', 'Check the Fly TV One channel guide state and which source served it', 'Preview what Speedy will say on any site (Speedy Voice Feed)', 'Check the Ads Layout partner-record sync and the placement mirror export'],
    related: ['super-fly-stream', 'super-fly-video-player', 'ads-layout', 'retargeting', 'low-fly-stream', 'ad-gps'],
    keywords: ['get top speed', 'intelligence system', 'broadcast', 'broadcasting', 'simulcast', 'partner broadcasting', 'speedy voice feed', 'embed', 'pt-802'],
  },
  {
    id: 'advertising-center',
    name: 'Advertising Center (Area 125)',
    group: 'Marketing & Growth',
    location: 'top-speed-adstream-os.vercel.app/advertising-center',
    url: 'https://top-speed-adstream-os.vercel.app/advertising-center',
    purpose: 'Advertising Center (APR-20261213-039, live 2026-12-13): the main center for different businesses on the AdStream video platform — provider connectors pull/push/register provider ads into our database as pending_review, live video intended for every platform once provider feeds and broadcast keys land. STAFF/BUSINESS ONLY: hidden from customer platforms (APR-20261213-040) — noindex, out of sitemap/llms, no link in the customer streaming player (Create Account sits there instead), and hidden from the public portal directory. No provider ads are streaming yet: provider accounts/keys are unconfirmed and gated on DATABASE_URL, ADSTREAM_ADMIN_KEY, provider secrets/feeds and FLYSTREAM_PROVIDER_KEY.',
    access: 'Business / staff only — never linked from customer platforms',
    actions: ['Open the center and check provider connector gate state', 'Review pending_review provider ads once feeds are configured', 'Keep it hidden from every customer surface'],
    related: ['adstream-os', 'adstream-providers', 'flyos-fly-stream'],
    keywords: ['advertising center', 'ad center', 'provider connectors', 'business advertising', 'area 125', 'apr-20261213-039'],
  },
  {
    id: 'speedstation',
    name: 'SpeedStation Super OS (Area 126)',
    group: 'Marketing & Growth',
    location: 'speedstation-os.vercel.app — /kiosk, /#locator, /#expansion',
    url: 'https://speedstation-os.vercel.app',
    purpose: 'SpeedStation Super OS 3.0.0 (APR-20261214-012, the Owner "Build full super system" 2026-12-14, live same night; supersedes APR-20261214-001 build): network architecture (Top Connect/BookPOS/Speed Flyers/PulseStreet/TurboSearch/Service OS), equipment (SpeedTent/SpeedFlag/SpeedCounter/BookPOS Mobile/QR-NFC/SpeedScreen), 8-step customer journey, 14 expansion platforms linked to 18 database modules (proposals, not deployed), public station locator /api/locator (honest empty until owner publishes stations), audit + expense analytics. Earlier scope retained:  the Owner "Build SpeedStation full" 2026-12-14, live same night): station formats (Mall/Express/Auto/Outdoor/Mini), channels, campaigns, Broward mall pilot + 90-day expansion, partnership models with PROPOSED ad products, kiosk request form (consent, not a confirmed appointment, locked $99/$210/90-day offer), staff console shell locked, own repo and API. Fleet snippet rides the streaming player promo rail plus flagship header/homepage. Real platform, honest gates: persistence answers 503 not_configured until DATABASE_URL, admin/session/webhook secrets and integration keys are configured; no station opens without written property permission, licensing and insurance. API gateway/docs: /api/gateway, /api/docs, /api/openapi.json (APR-20261214-005/006).',
    access: 'Public console and kiosk; staff console locked until admin credentials are configured',
    actions: ['Open the console, locator and kiosk request form', 'Open expansion-platform database module links (staff sign-in)', 'Check the fleet snippet in the streaming player', 'Read API gateway/docs/OpenAPI state', 'Name property/licensing/insurance and credential gates before promising a station'],
    related: ['flyos-fly-stream', 'adstream-os', 'book-os', 'api-gateway'],
    keywords: ['speedstation', 'speed station', 'speedstation super', 'locator', 'expansion platforms', 'kiosk', 'mall pilot', 'area 126', 'apr-20261214-012'],
  },
  {
    id: 'speed-flyers-playbook',
    name: 'Speed Flyers Playbook Campaigns (Area 127)',
    group: 'Marketing & Growth',
    location: 'speed-flyers-flyos.vercel.app/#playbook — /api/playbook',
    url: 'https://speed-flyers-flyos.vercel.app/#playbook',
    purpose: 'Speed Flyers Full Campaign Playbook (APR-20261214-003, the Owner "Build Speed Flyers playbook campaigns" 2026-12-14, live in FlyOS): 12 campaigns SF-01..SF-12 (Repair Before Replace, Neighborhood Service Day, Appliance/Laundry/Refrigerator Rescue, Landlord Express $45/$185, Second Opinion, Senior Savings with no unapproved percent advertised, New Homeowner, Emergency Card, Family Plan, Neighbor Referral $25 friend) with locked offer on creatives ($99 diagnostic credited / $210 labor / 90-day / Mon-Fri 8-7 / (844) 460-7038), 12 print-ready pieces + 12 QR codes, scripts, 30-day rollout, KPIs and attribution. Ready, NOT launched: nothing printed, distributed, hired or spent; playbook pay/bonus/package figures are PROPOSED illustrative inputs. Launch gates: partner list + permissions, print quantity/budget, reps/distributor, city permit check, printer CMYK proof + phone QR scan, SF-08 discount terms.',
    access: 'Public FlyOS section and API; launch actions are Owner-approved only',
    actions: ['Review the 12 playbook campaigns and print pack', 'Check /api/playbook returns SF-01..SF-12', 'Name launch gates before printing, distributing or hiring'],
    related: ['flyos-fly-stream', 'adstream-os', 'partner-network'],
    keywords: ['speed flyers playbook', 'playbook campaigns', 'sf-01', 'flyer campaigns', 'area 127', 'apr-20261214-003'],
  },
  {
    id: 'api-gateway',
    name: 'API Gateway Upgrade — All Platform APIs (Area 128)',
    group: 'Command & Consoles',
    location: 'top-speed-service-os.vercel.app/api/v1/gateway — /api/v1/docs /api/v1/openapi.json /api/v1/postman.json',
    url: 'https://top-speed-service-os.vercel.app/api/v1/docs',
    purpose: 'API upgrade (APR-20261214-005 "Upgrade all APIs" + APR-20261214-006, live 2026-12-14): all 6 platform APIs — Service OS, Appliance Plus, LiveSphere, FlyOS, AdStream, SpeedStation — carry a gateway manifest (validation, allow/deny, auth, rate-limit tiers, routing, discovery, protocol conversion, error envelope, logging/monitoring, analytics with no invented metrics, microservices, HATEOAS links, integration sync/async/webhooks/batch/polling/queue), OpenAPI 3.1, inline docs (Swagger/Redoc/DapperDox/Postman import), Postman v2.1 collection, pagination, batch echo-validate with Idempotency-Key and zero writes, X-API-Version/X-Request-Id/ETag/Cache-Control headers, API roadmap 1-10 and performance notes, SDK examples (Node/Flask/Django/Spring/FastAPI). Honest gates: GraphQL/SOAP/WebSocket not_offered, circuit breaker policy-only until wired, AWS/Kong/Azure/Apigee/Nginx gateway connectors all not_connected until the Owner accounts/keys, per-platform DB credentials still gate persistence.',
    access: 'Public docs/manifest reads; API keys and gateway accounts are owner-configured',
    actions: ['Open gateway manifest, docs, OpenAPI and Postman for each platform API', 'Verify health and bogus-login 401 after any API change', 'Name gateway/DB credential gates before promising partner access'],
    related: ['integrations', 'navigator', 'appliance-plus-os', 'livesphere', 'flyos-fly-stream', 'adstream-os', 'speedstation'],
    keywords: ['api gateway', 'api upgrade', 'openapi', 'swagger', 'postman', 'redoc', 'pagination', 'idempotency', 'area 128', 'apr-20261214-005'],
  },
  {
    id: 'customer-os',
    name: 'Top Speed Customer OS — Customer Home (Area 129)',
    group: 'Customer Surfaces',
    location: 'topspeedserviceos.com/customer-os',
    url: '/customer-os',
    purpose: 'Customer OS flagship home (APR-20261214-027, the Owner approved 2026-12-14): one grouped customer front door for account/register, booking service at the locked residential offer ($99 diagnostic credited toward $210 flat labor, 90-day warranty, Mon-Fri 8am-7pm, (844) 460-7038), my appliances, bookings history, maintenance, support, favorites, app catalog and access requests, plus Appliance Plus, LiveSphere, Fly Stream, SpeedStation and Turbo Search. Honest gates: this page shows no customer, appliance, booking or favorite data signed out and invents none — personal sections open the signed-in customer account/app (/account, /app) or booking (/book); staff records stay in staff-only CRM (/crm); store/live/station persistence, stock, sellers and station opening remain gated on their platform credentials, real inventory/sellers, and written property permission/licensing/insurance as named on those platforms.',
    access: 'Public customer home; personal account, appliance, booking, maintenance and favorite data require customer sign-in; CRM is staff-only',
    actions: ['Register or sign in, then open the customer account/app', 'Book service or call (844) 460-7038 Mon-Fri 8am-7pm', 'Open appliances, bookings history, maintenance, support and favorites from the signed-in account', 'Browse the app catalog and request access through register/portal', 'Open Appliance Plus, LiveSphere, Fly Stream, SpeedStation, Turbo Search and Appliance Referral'],
    related: ['book', 'customer-app', 'referral', 'crm', 'speedy', 'appliance-plus-os', 'livesphere', 'flyos-fly-stream', 'speedstation', 'turbo-search-site'],
    keywords: ['customer os', 'customer home', 'my appliances', 'bookings history', 'maintenance', 'favorites', 'app catalog', 'access request', 'area 129', 'apr-20261214-027'],
  },
  {
    id: 'web-apps',
    name: 'Top Speed Web Apps — Separate Installable Apps (Area 130)',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/web-apps',
    url: '/web-apps',
    purpose: 'Separate web apps launcher (APR-20261214-028, the Owner approved 2026-12-14 "Build all separate Web apps" + "Full package no demo" + "every platforms systems apps websites landing city pages full package no demo"): every flagship platform/module, external platform (Appliance Plus, LiveSphere, FlyOS, AdStream, SpeedStation, Book AI, Turbo Search, PepperLists) and satellite site (repairs, broward, totalhome, cleanout, appliancepro, US1, .net, referral) has its own installable web app entry at /apps/<slug>/ with its own web app manifest (name/short_name/start_url/scope/display=standalone/theme/background/icons), presenting the real System Map record (purpose, access, actions, location) and opening the real module URL. The /web-apps launcher lists all of them grouped and searchable. No demo or sample data anywhere; gated modules keep their real access labels and sign-in gates.',
    access: 'Public launcher; each app keeps its own module access gate',
    actions: ['Browse and search every separate web app at /web-apps', 'Install any app to the home screen from its /apps/<slug>/ page', 'Open the real module from its app page'],
    related: ['navigator', 'applianceman', 'customer-os', 'flagship', 'book'],
    keywords: ['web apps', 'separate apps', 'installable', 'pwa', 'manifest', 'launcher', 'home screen', 'area 130', 'apr-20261214-028'],
  },
  {
    id: 'speedboard',
    name: 'SpeedBoard SB-01..SB-12 (Area 131)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/speedboard + /speedboard-os console — FlyOS #speedboard, AdStream #speedboard-placement, SpeedStation #speedboard-tent',
    url: '/speedboard',
    purpose: 'SpeedBoard OS SB-01..SB-12 (APR-20261214-045, the Owner approved full 2026-12-14, Leg C integration aligned to pilot spec reference-only): every board carries 12 appliance-only catalog slots (repair, installation, parts, washer/dryer, refrigerator, range/oven, dishwasher, microwave, disposal, maintenance, customer platforms, service membership PROPOSED), each slot own QR card. FlyOS API home: GET /api/catalog, GET /api/boards/:id, admin-bearer boards/status/requests/analytics, GET /q/:slot scan-record+redirect, GET /qr/:slot.png real QR PNG, POST /api/requests consent-gated (request is NOT a confirmed appointment). Wired into FlyOS rotation/playbook, AdStream placement inventory (decision gated), PulseStreet digital board (permission-gated) and SpeedStation tent. Ready NOT launched: boards/requests/analytics/scan-recording 503 not_configured until DATABASE_URL+FLYOS_TENANT_SLUG+SPEEDBOARD_ADMIN_KEY+migration 0003; no dispatch/parts checkout/membership enrollment/payments/login/notifications/RBAC/rate-limit/audit yet; host permission per board; analytics count events not unique people. Locked offer $99/$210/90-day/Mon-Fri 8-7/(844) 460-7038.',
    access: 'Public flagship page and FlyOS/SpeedStation sections; AdStream placement inventory staff/business only',
    actions: ['Open /speedboard and review SB-01..SB-12', 'Check FlyOS /api/speedboard-integration returns 12 boards', 'Name permission/print/launch gates before placing any board or selling membership'],
    related: ['flyos-fly-stream', 'adstream-os', 'speedstation', 'speed-flyers-playbook'],
    keywords: ['speedboard', 'speed board', 'sb-01', 'boards', 'membership proposed', 'area 131', 'apr-20261214-045'],
  },
  {
    id: 'speedboard-os',
    name: 'SpeedBoard OS — Boards, QR Slots, Requests (Area 132)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/speedboard-os — Service OS API /api/v1/speedboard/*, scan door topspeedserviceos.com/q/:slot, QR cards /qr/:slot.png',
    url: '/speedboard-os',
    purpose: 'SpeedBoard OS production module (Leg D, APR-20261214-045, the Owner approved full 2026-12-14; pilot spec reference-only, no pilot code run): catalog SB-01..SB-12 exactly as the Leg A/B campaign pack (repair, installation, parts via Appliance Plus, washer/dryer, refrigerator, range/oven, dishwasher, microwave, disposal, maintenance, customer platforms, membership PROPOSED interest-only), boards with 12 slots each, /q/:slot scan-event recording + redirect to the pack landing, real QR PNG cards, consent-versioned request intake (a request is NOT a confirmed appointment; marketing opt-in separate), staff request pipeline requested-contacted-scheduled-completed/cancelled, manager board create/deactivate + request data deletion, append-only audit log without request PII, per-IP rate limits, analytics counting EVENTS not unique people with no revenue invented. Admin uses real Service OS session roles (manager/staff) — no shared admin key. GATED EXACTLY: auto-dispatch to Book OS/Field Pro, in-board parts checkout, membership enrollment/pricing, payments, customer accounts, automated notifications — each returns its named gate; host permission required per physical board; nothing printed/placed/published/spent by this module. Locked offer $99 diagnostic credited toward $210 labor, parts separate, written quote, Mon-Fri 8am-7pm, (844) 460-7038.',
    access: 'Public catalog, QR cards and request form; boards/requests/analytics staff session only, board changes/deletion/audit manager only — signed out shows no staff data',
    actions: ['Open /speedboard-os and review SB-01..SB-12 + QR cards', 'Create a board (manager, host permission on file) and print its slot QR cards', 'Work requests requested to contacted to scheduled to completed; create the real booking in Book OS', 'Read analytics as scan/request EVENTS, never people or revenue', 'Name dispatch/parts-checkout/membership/payments gates before promising any of them'],
    related: ['speedboard', 'book', 'customer-os', 'flyos-fly-stream', 'adstream-os', 'speedstation'],
    keywords: ['speedboard os', 'speedboard', 'qr board', 'sb-01', 'scan', 'board requests', 'area 132', 'apr-20261214-045'],
  },
  {
    id: 'pulsestream',
    name: 'PulseStream 5.0 — Publisher Distribution (Area 133)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/pulsestream — Service OS API /api/v1/pulsestream/*, embed /pulsestream/player.js',
    url: '/pulsestream',
    purpose: 'PulseStream 5.0 (the Owner approved Build PulseStream full 2026-12-15; blueprint/code reference only, not run blindly): Florida-only distribution of the 139-flyer 180s FlyOS rotation to consenting publishers. 14 channels, 7-block Eastern programming guide, 18 formats, 16 publisher prospects with NO agreements, none connected, none serving; no impressions/revenue claimed, scheduled slots never impressions. GATED EXACTLY: PULSESTREAM_DATABASE_URL records, PULSESTREAM_ADMIN_KEY admin writes, FLYSTREAM_PROVIDER_KEY video/broadcast, written publisher consent + domain verification per placement, Stripe/paid inventory until viewability/fraud/reconciliation pass. Locked offer $99 diagnostic credited toward $210 labor, Mon-Fri 8am-7pm, (844) 460-7038. Advertising Center stays staff-only, hidden from customers.',
    access: 'Public console/catalog/rotation; admin writes staff key gated, dashboard gated',
    actions: ['Open /pulsestream and watch live FlyOS rotation', 'Review 16 prospects and onboarding gates', 'Configure database/admin/stream keys before any placement serves'],
    related: ['flyos-fly-stream', 'adstream-os', 'speedboard', 'speedstation'],
    keywords: ['pulsestream', 'pulse stream', 'publisher network', 'area 133'],
  },
  {
    id: 'pulsestream-connect',
    name: 'PulseStream Connect + Corporate Connect 6.0 (Area 134)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/pulsestream-connect — exact codex operator console, player /pulsestream-connect/player.js, API /api/v1/pulsestream-connect/v2/* + /v3/corporate/*, corporate workspace /pulsestream-connect/corporate.html',
    url: '/pulsestream-connect',
    purpose: 'Built exactly from PulseStream Connect Master blueprint/codex (the Owner 2026-12-15: build exactly, do not build your own platform; build like what you analyze). Implemented per codex README: admin registration, manual activation after verified domain + signed agreement, exact origin check, placement/city/channel filtering, campaign rotation/expiry/pause, capacity gating, signed referrals, event dedup, service-authenticated conversion/commission, revocation, operator console, SQLite schema, Docker. Backlog per MASTER.md (not claimed): DNS verification, self-service RBAC, consent, auctions, payments/refunds, fraud, CMS plugins, federation, video provider, slot reservation. 16 prospects, zero confirmed partners, none serving, no impressions/revenue claimed. GATED: ADMIN/SERVICE/SIGNING keys + persistent DB host behind TLS before writes/dashboard; never bill on player events. Corporate Connect 6.0 upgrade (the Owner Upgrade 2026-12-15, exact codex): 129 registry prospects across 15 sectors (retail/realty/appliance/parts/moving/insurance/telecom/finance/delivery/travel/marketplace/automotive/utility/media/adtech), 12 agreement models, 20 placement types, opportunities/agreements/exports/spend/tasks/revoke operations, budget-enforced recorded spend, manual creative export only. Prospects not partners, no external calls/purchases, backlog RBAC/domain verification/Postgres/consent/webhooks/adapters not claimed.',
    access: 'Operator console staff use; API writes/dashboard key-gated 503 until configured',
    actions: ['Open /pulsestream-connect/corporate.html Corporate Connect workspace', 'Open /pulsestream-connect operator console', 'Configure three secrets + persistent DB host', 'Verify domain + signed agreement before activating any publisher'],
    related: ['pulsestream', 'flyos-fly-stream', 'adstream-os'],
    keywords: ['pulsestream connect', 'corporate connect', 'pulsestreet corporate', 'publisher', 'area 134'],
  },
  {
    id: 'pepper-tasks',
    name: 'Pepper Task System (Area 135)',
    group: 'Operations',
    location: 'topspeedserviceos.com/pepper-tasks — API /api/v1/pepper-tasks/entries staff gated',
    url: '/pepper-tasks',
    purpose: 'the Owner 2026-12-15: Create a tasks system for every tasks I give you so you can remember. Every the Owner task saved with exact wording, status, approval and evidence, seeded from PEPPER-TASKS ledger + approval log. Never dropped, never silently narrowed or marked done; only the Owner (COMPANY_OWNER) closes a task.',
    access: 'Staff only; close owner-only',
    actions: ['Open /pepper-tasks and search any task', 'Add every new the Owner task same turn', 'Update status/evidence, never delete'],
    related: ['approval-log','applianceman'],
    keywords: ['pepper tasks','task system','tasks','ledger','area 135'],
  },
  {
    id: 'speed-indexnow',
    name: 'Speed IndexNow — Super SEO Platform (Area 136)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/speed-indexnow — API /api/v1/speed-indexnow/health + /console + /submit staff gated',
    url: '/speed-indexnow',
    purpose: 'the Owner 2026-12-15: Create a super SEO platform called speed indexnow to manage all SEO. One staff console for all SEO: real IndexNow submission (owned hosts only, api.indexnow.org + Bing, acceptance reported exactly, submitted is not indexed), host/sitemap/robots/llms registry with verified counts, Google Search Console flagship validation + .net indexing state, Bing Places PIN, Apple Business Connect, GBP/LSA state, 131 landing pages / 65 Florida cities / 12 matcher cities, city rank and MegaMap links, work queue and honest gates. Florida only, SEO only until SEO mastered, real reviews only, public address hidden, locked $99/$210 facts.',
    access: 'Staff only; submit staff-gated; GBP/Bing PIN/Apple/LSA verifications Owner-only',
    actions: ['Open /speed-indexnow and pick a category from the Menu dropdown', 'Submit changed owned URLs to IndexNow same day', 'Check sitemap counts, engine states, city coverage and the work queue', 'Never claim indexed or ranking from a submission acceptance'],
    related: ['rank-tracker', 'megamap-reviews', 'seo-command', 'applianceman'],
    keywords: ['speed indexnow', 'seo', 'indexnow', 'search console', 'bing', 'sitemap', 'city pages', 'rank', 'area 136'],
  },
  {
    id: 'super-booking',
    name: 'Super Booking Platform (Area 137)',
    group: 'Bookings, Dispatch & Customers',
    location: 'topspeedserviceos.com/super-booking — classic form + Speedy post to existing Book OS endpoints; staff consoles linked, sign-in gated',
    url: '/super-booking',
    purpose: 'the Owner 2026-12-15: Build super advanced booking platform full. One full-package booking front door explicitly integrated with Book OS as the single authority (not a second booking system, no duplicate customer files): classic form first (same live zip-booking form as /book, same Book OS endpoint, intake-shield honeypot + attribution capture), Speedy AI booking below, services/pricing (locked residential $99 diagnostic credited / $210 flat labor, parts separate, 90-day warranty, Mon-Fri 8am-7pm, (844) 460-7038), Florida service areas (65 cities / 131 landing pages / 12 matcher cities honest), Track My Tech, dispatch to Field Pro / Network Pro, CRM/calendar/comms/finance console links, attribution/intake, honest work-queue gates (no public queue counts, no invented availability/reviews/prices), help/call. BookPOS remains separate. Staff data never baked public; staff consoles stay sign-in gated.',
    access: 'Public booking page; linked staff consoles sign-in gated',
    actions: ['Open /super-booking and pick a category from the Menu dropdown', 'Book via the classic form or Speedy — both land in Book OS', 'Dispatch from Book OS to Field Pro / Network Pro', 'Never treat this page as a second booking authority'],
    related: ['book-os', 'bookpos', 'applianceman'],
    keywords: ['super booking','booking platform','book service','book os','speedy booking','dispatch','field pro','network pro','area 137'],
  },
  {
    id: 'ad-share',
    name: 'Ad Share Enterprise (Area 138)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/ad-share — API /api/v1/ad-share/health + /catalog + /ads/request + /click + /console staff gated',
    url: '/ad-share',
    purpose: 'the Owner 2026-12-16: Build Ad Share full (Master + Codex, OPS-14 exact). Independent advertising technology company; AdStream Technologies owns infrastructure; FlyStream strictly text-only (37 products), PulseStream display/video (38 products, 6/15/30/60s); Top Speed Service OS + Appliance Network founding advertisers/publishers; Ad Share Turbo inbound/outbound reciprocal, Exchange sells inventory, Ad Share OS manages operations. Real core: campaign selection, publisher agreements, format separation, opaque-token click, impression dedup, budget accounting; founding placements top-text/top-display/top-video; player /ad-share/player.js. Catalog: divisions, two-way inventory/partners, AdStream Grid/protocol/AdPort, exchange/credits (nontransferable, not crypto), distribution/retail, operations/studio/apps, intelligence, data/contracts/standards, illustrative pricing (not adopted), rollout. Gates: ADSHARE_DATABASE_URL persistence, signed agreement + verified domain + origin verification before external serving, verified viewability/fraud before billing, Stripe/settlement before paid/payouts, franchise legal review, domains unverified. Playback is not proof of impressions; no demo ads, no invented partners/revenue.',
    access: 'Business catalog + player public noindex; console/reports/writes staff only; spending/contracts/communications human-authorized',
    actions: ['Open /ad-share and pick a category from the Menu dropdown','Check Live Player founding placements','Staff: create publishers, placements, agreements, campaigns via API','Never bill on client impression events or claim partners serving without signed agreement'],
    related: ['pulsestream','pulsestream-connect','flyos-fly-stream','adstream-os-by-ad-share','applianceman'],
    keywords: ['ad share','adshare','flystream','pulsestream','adstream','exchange','reciprocal','turbo','credits','area 138'],
  },
  {
    id: 'adstream-os-by-ad-share',
    name: 'AdStream OS by Ad Share (Area 139)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/adstream-os — API /api/v1/adstream-os/health + /catalog + /events + /attribution-link + /console staff gated',
    url: '/adstream-os',
    purpose: 'the Owner 2026-12-16: super advanced AdStream OS by Ad Share with super advanced tracking for Fly Stream by AdStream (text), PulseStream (display/video) and Flywheel AI Advertising. Precise per-ad attribution token, impression/viewable dedup, click, call-click and booking attribution into Super Booking/Book OS, Flywheel referral/review events, staff reports by channel/kind. Top Speed + partners; partner serving only after signed agreement + verified domain. Gates: ADSTREAM_OS_DATABASE_URL persistence, verified viewability/fraud before billing, call number provisioning for answered-call proof, Stripe/settlement. Client events not billing-grade; no demo/invented revenue.',
    access: 'Console public noindex; console/reports staff only',
    actions: ['Open /adstream-os and pick a category from the Menu dropdown','Check Live Tracking counts','Staff: read /api/v1/adstream-os/reports signed in','Never bill on client events'],
    related: ['ad-share','pulsestream','flyos-fly-stream','applianceman'],
    keywords: ['adstream os','ad share','fly stream','pulsestream','flywheel','tracking','attribution','area 139'],
  },
  {
    id: 'ad-snippet',
    name: 'Ad Snippet — Fly + Pulse (Area 140)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/ad-snippet + /fly-stream + /pulsestream schema/meta/FAQ',
    url: '/ad-snippet',
    purpose: 'the Owner 2026-12-16: super advanced customized ad snippet for Fly Stream by AdStream (text) and PulseStream (display/video) in search engines and AI answer engines. Title, meta description, canonical, robots, geo, Open Graph, Twitter card, JSON-LD Organization/WebPage/Service/Offer/FAQPage/Breadcrumb and visible FAQ matching schema, customized by channel/city/service, all coverage areas Florida only 65 cities/131 pages Broward/Palm Beach/Miami-Dade, core 12 matcher cities. Locked facts only, no invented reviews/ratings/partner claims. Search engines decide final snippet/ranking; submitted is not indexed. Sitemap includes /ad-snippet, /fly-stream, /pulsestream.',
    access: 'Public indexable',
    actions: ['Open /ad-snippet and customize channel/city/service','Copy the generated snippet','Open /fly-stream and /pulsestream','Submit via Speed IndexNow staff console'],
    related: ['adstream-os-by-ad-share','ad-share','pulsestream','speed-indexnow','applianceman'],
    keywords: ['ad snippet','fly stream','pulsestream','schema','faq','seo','area 140'],
  },
  {
    id: 'pulsestreet-marketing',
    name: 'PulseStreet Marketing OS — Top Connect (Area 141)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/pulsestreet-marketing',
    url: '/pulsestreet-marketing',
    purpose: 'the Owner 2026-12-16: PulseStreet Marketing OS / Top Connect Services built exactly from the Marketing Blueprint v1.0-5.0 (84 sections) + Codex core. Physical advertising-to-transaction network: locations, stations, divisions, workforce, campaigns, exchange, inventory, packages (PROPOSED), models/calculators, 27 operational record domains with consent-linked leads and duplicate checks, eligibility serve check. Distinct from the existing PulseStreet delivery console at /pulsestreet, which is untouched. All prices/partnerships proposed, not verified; no demo data. Gates: PULSESTREET_MARKETING_DATABASE_URL persistence, written location permission, signed agreements, Stripe/settlement. Fly Book street campaigns (the Owner 2026-12-17 night): the 14 Dec 17 print pieces are registered as PulseStreet campaign entries in the Fly Book (Area 147) with street-level distribution plays per piece (station displays, field-rep routes, market/mall placements per the Location Expansion model) — registered, not launched: placements live 0, partners 0, distributed 0, spend $0.',
    access: 'Public console; records/reports staff sign-in',
    actions: ['Open /pulsestreet-marketing and browse Menu categories','Run location score and advertiser economics calculators','Read all 84 blueprint sections','Open the Fly Book — Street Campaigns category: the 14 registered Fly Book street entries (placements live 0, partners 0, distributed 0, spend $0)','Staff: manage 27 record domains via API'],
    related: ['pulsestreet','ad-share','adstream-os-by-ad-share','applianceman','fly-book'],
    keywords: ['pulsestreet marketing','top connect','stations','workforce','exchange','area 141'],
  },
  {
    id: 'pdf-full-package',
    name: 'PDF Full Package — Everything With PDF (Area 142)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/pdf-full-package',
    url: '/pdf-full-package',
    purpose: 'the Owner 2026-12-16: full package for everything with PDF received. All 58 uploaded PDFs catalogued, 1050 blueprint sections preserved each as its own page (staff-gated bodies), live platform link, status and honest gates per PDF, staff records console. Duplicates and non-platform docs flagged not built as platforms; wrong/expired Palm Aluminum tax doc body excluded, never submit. Existing platforms untouched, nothing removed. Separate ecosystems stay separate.',
    access: 'Public catalog; section bodies and records staff sign-in',
    actions: ['Open /pdf-full-package and search all 58 PDFs','Open a PDF full package and browse its sections','Open the live platform link','Staff: read section bodies and manage records'],
    related: ['pulsestreet-marketing','ad-share','applianceman','navigator'],
    keywords: ['pdf','full package','blueprint','all pdfs','area 142'],
  },
  {
    id: 'flystream-os',
    name: 'FlyStream — Digital Ad Network (FlyStream OS by AdStream, Area 143)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/flystream-os',
    url: '/flystream-os',
    purpose: 'the Owner 2026-12-18: FlyStream is Top Speed\u2019s DIGITAL AD NETWORK — updated from a flyers system to a streaming digital ad network (his words: "update fly stream from flyers to digital ad network"). FlyStream is the network brand/layer over the existing systems: inventory = the digital placement network — Tops Updates (Area 153) layouts + placements incl. the All Access Network unique placements, the FlyOS public rotation (139 entries, serving), and the FlyStream OS clickable text-ad player; delivery = AdStream OS (Area 139) + the embeds streaming rotating digital ads across owned sites, satellites, apps and partner sites at 70/30 partner revenue share; advertisers/campaigns = digital campaigns (Tops Updates campaign matrix + Flywheel drafts via Two-Way Marketing Area 154). Network dashboard: the /flystream-os console + GET /api/v1/flystream-os/network (live counts read from the serving registries; partners 0, advertisers 0, spend $0 — honest zeros). Print flyers are NOT this network: Fly Book (Area 147) print playbook, Speed Print (Area 151) production, Circle Flyers/FieldOS (Area 152) field distribution keep their own homes. Underneath, the 2026-12-16 FlyStream OS full package (Master Specification 17 sections + Codex core: approved publishers only, blocked categories, integer-microdollar budgets, view dedup + ledger, HTTPS destinations) remains the network\u2019s publisher/campaign engine; PulseStream display/video separate. Proposed prices/partnerships not verified; no demo partners/revenue. Gates: FLYSTREAM_DATABASE_URL, signed agreement + verified origin, RBAC/signed devices, viewability/fraud, Stripe/settlement.',
    access: 'Public console + network dashboard; records/reports staff sign-in',
    actions: ['Open /flystream-os — the Digital Ad Network console + network dashboard','Open /flystream-ads — the public network hub (live digital ads)','Read all 17 specification sections','Run economics calculators','Open /fly-book — the Fly Book flyer campaigns playbook: all 14 print pieces with plays, QR tracking and print files (Area 147)','Staff: manage publishers/placements/campaigns via API'],
    related: ['fly-stream','adstream-os-by-ad-share','ad-share','pulsestream','applianceman','fly-book','tops-updates','two-way-marketing'],
    keywords: ['flystream','digital ad network','all access network','live digital ads','text ads','ticker','publisher','exchange','area 143'],
  },
  {
    id: 'media-kit',
    name: 'Top Speed Media Kit — Placements & Partner Directory (Area 144)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/media-kit',
    url: '/media-kit',
    purpose: 'the Owner 2026-12-17: media kit platform like Slickdeals/Allrecipes — frontpage above/below fold, announcement bar, featured deal, display banner, big deal tile, deal-details carousel, category promoted, mobile push/native/banner, daily/solo newsletters, shoppable/bookable units, Smart Code QR, seasonal calendar, full-service partner, partnership directory with prospect partners (publisher-published prices/analytics claims, none signed, no outreach). Zillow Elevate-style campaign manager with location targeting (county/city/ZIP/radius), placement/budget/schedule/creative, desktop+mobile preview, submit-for-approval flow. Honest analytics: owned inventory sourced (131 pages/65 cities), no invented reach/traffic/bookings, GA/GSC/Bing gates named. Proposed pricing illustrative. Gates: MEDIA_KIT_DATABASE_URL, signed agreement + verified domain, viewability/fraud, Stripe/settlement, consent/per-post approval.',
    access: 'Public media kit; records/reports staff sign-in',
    actions: ['Open /media-kit and browse placements','Run campaign manager location-targeting preview','Read honest analytics and partner directory','Staff: manage campaigns/partners via API'],
    related: ['flystream-os','adstream-os-by-ad-share','ad-share','pulsestream','applianceman'],
    keywords: ['media kit','placements','partner directory','campaign manager','location targeting','area 144'],
  },
  {
    id: 'super-ads',
    name: 'Super Ads OS — FlyStream + PulseStream (Area 145)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/super-ads',
    url: '/super-ads',
    purpose: 'the Owner 2026-12-17: super ads platform unifying FlyStream text + PulseStream display/video with a Zillow Elevate-style location campaign manager (objectives Awareness/Consideration/Website Traffic/Promoted Listing/Lead Ads; campaign types Fly text, Pulse display, Pulse video, sponsored city, lead form to Book OS, social gated), county/city/ZIP/radius targeting across 131 pages/65 Florida cities, creative manager with desktop+mobile Fly bar/Pulse card preview, storefront locked deals, reports by click token. Integrates Media Kit Area 144 placements/partners and AdStream OS Area 139 1,000 weekly campaigns/tracking; house fill until signed partners serve. Zillow external account verified 0 campaigns/prices; no spend, no proven Zillow API, nothing streams inside Zillow/search databases.',
    access: 'Public console + preview/estimate/serve house-fill; staff records/reports gated',
    actions: ['Open /super-ads and run campaign preview','Pick objective/type/location/placements/budget','Preview Fly text bar + Pulse display card','Staff: manage campaigns/creatives/leads via API'],
    related: ['media-kit','adstream-os-by-ad-share','flystream-os','pulsestream','ad-share','super-booking','applianceman','ad-partnerships'],
    keywords: ['super ads','zillow style','campaign manager','location targeting','flystream','pulsestream','area 145'],
  },
  {
    id: 'interconnect-os',
    name: 'InterConnect OS 5.0 — Shared Integration Layer (Area 146)',
    group: 'Platform & Systems',
    location: 'topspeedserviceos.com/interconnect-os',
    url: '/interconnect-os',
    purpose: 'the Owner 2026-12-17: InterConnect OS 5.0 built inside Service OS per his blueprint — Service OS stays the single business authority; InterConnect is the shared integration layer, never a parallel platform. Canonical registry of the 12 nodes (FlyStream, PulseStream, PulseStreet, Flyers, AdStream OS, Ad Share, Media Kit, Super Ads, Super Booking, BookPOS, Square Station NOT_CONNECTED, Book OS) with owner system, authoritative data, door, health route, honest status and gates per node; honest crosswalk of the 19 blueprint systems (Nexus, SuperGrid, SuperBridge, SuperRouter, SuperLink, SuperCart, SuperSearch LIVE scope-limited via Turbo Search, SuperExchange CONFLICT-GOVERNED, SuperFlow, SuperAI, SuperCloud, SuperCommand, GeoGrid, Digital Twin PLANNED, Device OS, Partner Cloud, Developer OS, Reliability OS, Speed Home) labelled LIVE/PARTIAL/PLANNED/CONFLICT-GOVERNED only; Event Contract v1 adopted as the standard (eventId, type, schemaVersion, source, org/customer ref, correlationId, timestamp, data; outbox/idempotent/retry/DLQ/replay/audit; first implementation P-179 FlyStream eventKey dedupe); Partner Passport + Consent Gate spec adopted (partners 0, no reward payable without eligibility+completion+payment+refund verification); SuperExchange redline written into the registry (advertising capacity + human-managed opportunities only — never match/assign/dispatch; dispatch stays sort-only); Speed Home readiness checklist (printed 0, distributed 0, locations 0; property permission, solicitation, mailbox and consent controls mandatory). The os5 architecture catalog of 125 PROPOSED workspaces is served at /interconnect/os5/catalog as roadmap vocabulary (the crosswalk governs live truth) + P0–P4 roadmap with honest states. Speed Home console /speed-home (the Owner 2026-12-17 night, same Area 146): 17 campaign plays (Surround…Express), 14 physical channels, creative inventory incl. Dec 17 night Speed Hangers ×3 + Speed Flyers ×3 + app flyers ×3 (doors separate), QR tracking model (scan → Super Booking → Book OS attribution), consent rules enforced in copy; API /interconnect/os5/speed-home/console. API under /interconnect/os5/* extends the existing Platform Interconnect router without touching its staff-gated /interconnect/registry. EXACT PACKAGE SURFACE (the Owner 2026-12-17 22:04 EST — supersedes the adapted console treatment of PT-604/PT-605 for this page): /interconnect-os serves the uploaded InterConnect package page itself (public/index.html + app.js + style.css, style.css byte-for-byte) and the package API ported mechanically 1:1 from server.py at /api/v1/interconnect/ic/{health, resources, catalog, audit, simulate, compose}; package tests 4/4 PASS unmodified; contract proof 19/19 checks identical to the Python original; catalog.json (125 entries) served byte-for-byte. Mechanical exceptions only: hosting path prefixes, the /api/v1 namespace, and an in-memory store in place of the package SQLite file (Vercel serverless; records persist for the life of the function instance). The package refuses to run without IC_TOKEN and forbids committing credentials, so the gated routes answer with its own 401 until the Owner sets IC_TOKEN on the API project (his value; none invented or committed). The os5 registry + governance layer described above remains live beside it. No second identity or booking path — Book OS stays the booking authority, a rule the package validation itself enforces. Separate ecosystems are not nodes unless the Owner directs.',
    access: 'Public registry/console reads; staff reports gated (signed-out API 401)',
    actions: ['Open /interconnect-os — the exact package console (enter the IC_TOKEN to connect the gated routes; the page itself grants nothing)','Staff: set IC_TOKEN on the API project to activate the exact package gated routes (the package refuses to run without it; no token is committed)','Read the os5 crosswalk + 12-node registry with owner/authority/status/gates','Read Event Contract v1 + Partner Passport spec + SuperExchange redline','Check the Speed Home readiness checklist before any launch step','Open /speed-home — the Speed Home console: 17 campaign plays, 14 channels, creative inventory, QR tracking model, consent controls (printed 0, distributed 0, stations 0)'],
    related: ['platform-interconnect','super-ads','media-kit','flystream-os','ad-share','super-booking','applianceman','fly-book'],
    keywords: ['interconnect os','interconnect 5.0','integration layer','node registry','event contract','partner passport','superexchange redline','speed home','area 146'],
  },
  {
    id: 'fly-book',
    name: 'Fly Book — Flyer Campaigns Playbook (Area 147)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/fly-book',
    url: '/fly-book',
    purpose: 'the Owner 2026-12-17: the Fly Book registers all 14 print pieces created Dec 17 (5 creative Speed Flyers, 3 Speed Home Speed Flyers, 3 Speed Hangers, 3 app flyers) as full campaign-playbook entries: piece, type, size, door/audience (residential / property-manager / commercial — never mixed), Speed Home campaign play (Rescue, Direct, Group, Seasonal, Local, Move-In, Referral, Repeat, Cluster, Membership), QR destination + per-piece utm_campaign, byte-exact print files (PDF + PNG served at /api/v1/fly-book/files/:name), per-play guidance (objective, audience, distribution, tracking into Book OS, kill/scale rule, consent/solicitation/mailbox controls) and print gates (bleed/crop per printer, CMYK proof, phone-scan test). The same 14 pieces are registered in the FlyOS playbook library as SF-13..SF-26 (ready-not-launched, NOT in the public 139 rotation) and as PulseStreet street-level campaign entries (Area 141). Print status everywhere: READY TO PRINT — NOT PRINTED. Printed 0, distributed 0, placements live 0, partners 0, spend $0; no results are claimed.',
    access: 'Public console; print files public read',
    actions: ['Open /fly-book and browse the 14 pieces by door','Open a piece print PDF or PNG preview','Read the per-play guidance and kill/scale rules','Read the PulseStreet street entries and print gates'],
    related: ['flystream-os','pulsestreet-marketing','interconnect-os','media-kit','super-booking','applianceman','circle-flyers','placemat-promotions','flybook-cardstock-flyers'],
    keywords: ['fly book','flyer campaigns playbook','speed flyers','speed hangers','app flyers','print','qr','area 147'],
  },
  {
    id: 'placemat-promotions',
    name: 'Placemat Promotions \u2014 Partnership Flyer Network (Area 171)',
    group: 'Marketing & Growth',
    location: 'Service OS direct marketing platforms \u2014 registry module apps/api/src/data/placematPromotions.js; pieces cross-registered in the Fly Book + PulseStreet',
    url: '/fly-book',
    purpose: 'the Owner 2026-12-24 22:23 EST \u201cCreate a partnership flyer network called placemat Promotions\u201d; foundation approved 22:25 EST (APR-20261224-021) and integration into the Service OS direct marketing platforms and systems directed + approved the same night (APR-20261224-022): venue partners with tables and waiting time (diners, restaurants, caf\u00e9s, laundromats, barbershops, auto-waiting rooms, markets, coffee shops \u2014 categories only, no business named, contacted or enrolled) carry the network\u2019s printed placemats and flyers; Top Speed Appliance is the anchor advertiser on every piece; partner businesses may take slots on shared placemats \u2014 the slot grid (anchor + 6) is DEFINED, NOT OFFERED and NOT PRICED: partner slot pricing is the Owner\u2019s decision and none has been set. Every venue carries a code (the Low Fly Stream tracking discipline): pieces print with that venue\u2019s own QR to Super Booking (utm_source=placemat, utm_medium=print, utm_campaign=placemat-<venue-code>) so bookings attribute to the exact venue in Book OS, the single authority; the network keeps no booking records of its own. Pieces: PP-01 Placemat Master 11x17 + PP-02 Letter Test proof + the Flybook Cardstock Flyers FC-01..FC-08 as the counter/hand-out set, all DESIGN READY \u2014 NOT PRINTED. Registered as PulseStreet street entries (Area 141) and cross-registered into the Fly Book system (Area 147); production rides Speed Print (Area 151) + in-house Epson proofs, field restocks ride Circle Flyers (Area 152). It is the physical-print counterpart of Low Fly Stream (partner websites). HONEST STATE: venues 0, advertiser partners 0, placements live 0, printed 0, distributed 0, spend $0. Gates: Owner venue list/approval, slot pricing, volume-print spend, API route + staff console (next slice, Low Fly Stream route pattern).',
    access: 'Staff registry (data module); no public page of its own yet \u2014 signed out shows only the customer front door',
    actions: ['Read the network registry \u2014 venues, advertisers, slot grid, pieces \u2014 in the Placemat Promotions data module','Open /fly-book \u2014 the Fly Book playbook the network pieces cross-register into','Open /pulsestreet-marketing \u2014 the PulseStreet street entries for the network pieces','Print an in-house proof from the Flybook Cardstock Flyers print file (Epson XP-7100, rear feed, one sheet at a time)'],
    related: ['fly-book','flybook-cardstock-flyers','pulsestreet-marketing','circle-flyers','speed-print','partner-network','low-fly-stream'],
    keywords: ['placemat promotions','placemat','partnership flyer network','venue partners','table advertising','restaurant placemats','area 171'],
  },
  {
    id: 'flybook-cardstock-flyers',
    name: 'Flybook Cardstock Flyers (Area 172)',
    group: 'Marketing & Growth',
    location: 'Marketing library print file \u2014 flybook-cardstock-flyers.html (8 pages, 8.5x11, print-ready)',
    url: '/fly-book',
    purpose: 'the Owner 2026-12-24: the ArtSkills 65 lb cardstock pack he bought for the Epson XP-7100, \u201cDesign fly book flyers with cardstock all colors\u201d, then \u201cBrand it flybook cardstock flyers\u201d, then integration into the Service OS direct marketing platforms and systems (APR-20261224-022). One master GET TOP SPEED design in all 8 pack colors (red, orange, yellow, green, blue, purple, pink in bold black ink \u2014 designed the way it actually prints on color stock; white in full brand color), FLYBOOK CARDSTOCK FLYERS imprint on every sheet, locked facts only ($99 diagnostic credited toward $210 flat labor, parts separate, written quote first, 90-day parts+labor, Mon\u2013Fri 8am\u20137pm, (844) 460-7038). Print path: Epson XP-7100 rear specialty feed, Premium Presentation Paper Matte setting, one sheet at a time, no auto duplex from the rear feed. Registered as the Placemat Promotions network pieces FC-01..FC-08 + the PulseStreet FC-SET street entry, and cross-registered into the Fly Book system (Area 147); byte-exact PDF conversion + FB piece registration is a named next slice, never faked with placeholder file paths. Status: DESIGN READY \u2014 NOT PRINTED; printed 0, distributed 0, spend $0.',
    access: 'Staff marketing library; the print file is staff-side',
    actions: ['Open the Flybook Cardstock Flyers print file \u2014 8 colorways at print-ready 8.5x11','Print a proof on the Epson XP-7100 (rear feed, one sheet at a time)','Open /fly-book \u2014 the playbook the set cross-registers into'],
    related: ['fly-book','placemat-promotions','pulsestreet-marketing','speed-print','circle-flyers'],
    keywords: ['flybook cardstock flyers','cardstock flyers','flybook','epson proof printing','area 172'],
  },
  {
    id: 'appliance-intelligence',
    name: 'Appliance Intelligence Network — Man / Fix / X (Area 148)',
    group: 'Platform & Systems',
    location: 'topspeedserviceos.com/appliance-intelligence',
    url: '/appliance-intelligence',
    purpose: 'the Owner 2026-12-17: the Appliance Intelligence Codex + Blueprint (Versions 1-5) created EXACTLY as given under his build-exactly rule. The package reference implementation is ported mechanically 1:1 (contract proof 34/34 checks identical to the Python original; package unit tests 5/5 PASS, matching its TEST_RESULTS.txt): a 21-module record system (customers, equipment, cases, evidence, missions, agents, estimates, invoices, payments, documents, warranties, maintenance, video_sessions, approvals, parts, properties, service_requests, consents, workflows, partners, sensors) with integer-cent estimate/invoice totals, an event stream, and the package console at /appliance-intelligence. The blueprint registry at /appliance-intelligence/blueprint registers all 1,052 named items across Man (agents + modes), Fix (powered by Ask Speedy) and X (record system), the 2.0 agent operating environment, 3.0 personal agents/transactions/exchange, 4.0 engineering + business agents, Fix technologies, X + Continuum, portals/research/education, and 5.0 virtual workforce, Fix Studio, X financial, events/decisions/hardware and voice/factory/retail — each tracked implemented / tested / planned / blocked exactly as the package AGENTS.md requires (95 implemented as record scaffolding, 5 tested, 33 blocked, 919 planned; the blueprint itself declares all actual AI execution, live video, payment processing, OCR, sensor ingestion, multi-tenancy and production security unimplemented). Safety locks hold by the package own code: cases are created unverified with its safety notice (AI is never a verified diagnosis; safety-critical stays human), missions are created awaiting_review (no autonomous sends, spend or record changes — Autopilot/Monitor run approval-gated only), payments are unverified_record_only (no purchase, message or payment can execute; refunds stay human). Blueprint test prices and examples are carried as blueprint text only, never adopted — the locked price book governs. Book OS / Service OS remains the single authority: this surface writes nothing to Book OS, dispatch stays sort-only, and the blueprint X CRM / X Ledger items are flagged in the registry as a conflict for the Owner rather than built as a second authority. Storage is in-memory with the package exact SQLite table semantics (Vercel serverless has no persistent local file). PRODUCTION NOTE (verified 2026-12-18): the router mount was wiped from server.js by a concurrent push after the build had verified live, and has been restored on main (import + path-scoped raw parser + mount, exactly as the build staged them); the production API answers 404 for these routes until the API project promotes a current deployment — the fleet-wide API promotion stall (remedy: the API project deployment log in Vercel).',
    access: 'Public console + blueprint registry pages; API health public; every other API route behind the operator token (API_TOKEN env, the package own variable — 401 without it, exactly as app.py)',
    actions: ['Open /appliance-intelligence — the package console (enter the operator token to connect)','Open /appliance-intelligence/blueprint — the full registry: every blueprint item with its implemented/tested/planned/blocked status','Check GET /api/v1/appliance-intelligence/health','Appliance X in the doors (the Owner 2026-12-17): signed-in customers see their X records in Appliance Connect (GET /api/v1/appliance-x/me) and property managers see portfolio X records in Connect Pro (GET /api/v1/appliance-x/portfolio) — both folded live from Service OS / Book OS records only; X stays a record view, never a second CRM','Staff: set API_TOKEN on the API project to activate the record routes (the package refuses to run without it; no token is committed)','App web portals (the Owner 2026-12-18): /appliance-man — Appliance Manager staff app portal (staff sign-in state, Pepper Agent chat door)','/appliance-fix — Appliance Fix public customer portal (working Ask Speedy chat + photo diagnosis on /speedy/chat + /speedy/diagnose, booking hand-off to /super-booking)','/appliance-x — Appliance X customer portal (signed-in records from GET /api/v1/appliance-x/me; honest signed-out state)'],
    related: ['applianceman','interconnect-os','book-os','fly-book','customer-app','connect-pro'],
    keywords: ['appliance intelligence','appliance man','appliance fix','appliance x','man fix x','agent network','blueprint registry','area 148'],
  },
  {
    id: 'top-speed-360',
    name: 'Top Speed 360 Media OS (Area 150)',
    group: 'Marketing, Media & Ads',
    location: 'topspeedserviceos.com/top-speed-360',
    url: '/top-speed-360',
    purpose: 'the Owner 2026-12-17: Top Speed 360 Media OS built EXACTLY from his supplied codex + master specification PDF (sections 1-102), full package, no exceptions — the package app.py ported mechanically 1:1 to the flagship API (36/36 side-by-side HTTP checks byte-identical: CRUD over the 15 metadata domains media/channels/programs/posts/creators/products/partners/campaigns/rights/moderation/bookings/agents/devices/subscriptions/events, nine network brands, title search with SQLite LIKE semantics, /api/spec serving spec.txt byte-for-byte, Flask error bodies and auth semantics preserved; MEDIA360_ADMIN_TOKEN gates the record routes exactly as ADMIN_TOKEN does in the package — set by the Owner, never committed). Nine flagship apps, each with its own page carrying the channels and specification sections the spec assigns it, verbatim: Engage Overdrive TV, Speedy Video, Appliance Master, Appliance Pro TV, Smart Home TV, Top Speed 360 TV, Top Speed Local TV, Overdrive Appliance TV, Appliance Marketplace TV; plus the Smart TV surface (section 43), the full specification reader (all 102 sections verbatim), and the package Operations Console at /top-speed-360/admin (the package rendered page, only the API base substituted). Shared engines as the spec defines them (identity, media, events, payments, AI, rights, search, publishing, advertising, creator, gaming) are specified in sections 21-102 and carried on the surfaces; the metadata catalog starts EMPTY — no media playback, streaming, social graph, payments, AI, rights enforcement or external integrations exist in the package and none are claimed. The specification is a development planning edition by its own words: concepts, prices (membership tiers section 36) and forecasts (sections 1-20, 54, 78, 96) are illustrative. Gates: MEDIA360_ADMIN_TOKEN activation, licensed content, streaming/broadcast providers (section 77 candidates not verified), payment provider credentials, OIDC/RBAC production hardening per the package README/AGENTS.',
    access: 'Public pages + public API reads (networks, spec, health); record CRUD gated by the package admin token (401 without it)',
    actions: ['Open /top-speed-360 and pick a flagship app','Open an app page and read its specification sections verbatim','Open /top-speed-360/spec — all 102 sections','Open /top-speed-360/tv — the Smart TV nine-tile surface','Staff: open /top-speed-360/admin and manage catalog records with the admin token'],
    related: ['interconnect-os','super-ads','media-kit','flystream-os','pulsestream','applianceman'],
    keywords: ['top speed 360','media os','engage overdrive tv','speedy video','appliance master','appliance pro tv','smart home tv','local tv','marketplace tv','streamgrid','area 150'],
  },
  {
    id: 'ad-partnerships',
    name: 'Top Speed Ad Partnerships — Service OS V5 (Area 149)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/ad-partnerships',
    url: '/ad-partnerships',
    purpose: 'the Owner 2026-12-17 "Build full super systems": the supplied Ad Partnerships codex package + Operating Guide V1–V5 built exactly as specified, as a PRIVATE staff workspace (never public; every API route staff-gated, signed-out 401). V1: find/compare prospects, onboard partners, maintain inventory, templates, approve placements, measure performance. V2: priority ranking (guide §03 fixed weights: fit×10 + traffic 30 capped at 100,000 visits + dated source 10 + contact 10, capped at 100; cost per 1,000 visits), outreach tracking with due/overdue follow-ups, campaign report CSV import (10-column, quoted fields, duplicate rule on campaign+date+direction+lowercase source, invalid rows rejected), remaining budgets. V3: Planner placement-conflict checks (Pending/Approved/Active, same slot or identically named Turbo return placement, overlapping dates+hours; back-to-back allowed, overnight windows wrap, different time zones flagged for conservative review; budget warnings at 85%/exhausted/exceeded, inactive partner flagged) and revenue-share reconciliation (earned = activity revenue × recorded rate, aggregate rounded to cents; outstanding sums positive balances only; credits never cancel another partner; booking collections alone never increase a payout; payment references distinct per partner, case-insensitive). V4: Creative Studio — six starters verbatim, channel format rules (FlyStream text only; PulseStream/Ad Share Turbo direct HTTPS media), Website/Mobile/Screen previews, design library, variations, export brief, Create campaign with an independent creative snapshot. V5: Bookings — tracking URLs (utm_source partner, utm_medium channel, utm_campaign name, utm_id campaign ID), UTM matching, case-insensitive duplicate references rejected, Booked requires an appointment not before the inquiry, collections only on Completed; outcome reporting per §10 (collections by inquiry period ÷ same-period Activity spend; ROAS dash without spend, cost-per-completed dash without completions; the two reporting systems stay separate). Workspaces: Sample data (fictional partners + the guide worked example) and Live workspace (Top Speed Appliance + Top Speed Service OS advertiser profiles, three starter templates, zero activity) save separately with revision-checked saves per the package route contract. Campaign activation records a decision in the app only — publishing, inventory buying, partner payment and all outreach happen externally; no partner contacted, no spend. The handoff site/ source subtree was not in the upload (see the build report MISSING SOURCE list); behaviour is implemented in full from the guide + uploaded files (globals.css design verbatim, route.ts persistence contract, TEST-RESULTS expectations — 13/13 equivalent tests pass).',
    access: 'Staff only — private workspace; page requires staff sign-in for all data (API 401 signed out)',
    actions: ['Open /ad-partnerships and pick Sample data or Live workspace','Research and rank Opportunities, compare prospects side by side','Onboard partners and register inventory slots','Create campaigns from templates or Creative Studio designs, approve in Approvals, activate','Import campaign reports in Activity (CSV), review Reports and Planner conflicts','Reconcile partner balances in Payouts and record external payments','Match inquiries to campaigns in Bookings and track job collections'],
    related: ['super-ads','flystream-os','media-kit','ad-share','fly-book','applianceman'],
    keywords: ['ad partnerships','partner prospects','inventory slots','planner conflicts','payouts','revenue share','creative studio','booking attribution','area 149'],
  },
  {
    id: 'circle-flyers',
    name: 'Circle Flyers — Field Marketing & Flyer Distribution (Area 152)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/circle-flyers',
    url: '/circle-flyers',
    purpose: 'the Owner 2026-12-17 "Build Circle Flyers from the blueprint — full package": Circle Flyers is the field marketing and flyer distribution division operated by Top Connect Services Marketing, with Top Speed Appliance as flagship campaign client, built from the Circle Flyers Full Product Blueprint, Field Equipment Catalog & Codex Starter v0.1 (Dec 17, 2026) + its file manifest. The full blueprint system is implemented as a live register + operating model on the flagship: organization (parent Top Connect Services Marketing; operations manager, campaign coordinator, supervisors/team leads, representatives; supporting departments Speed Print, SpeedStock, equipment management, partner onboarding, analytics, lead routing), role model/RBAC (the manifest packages/shared roles; starter dev identity is local-demo only per blueprint §18 — staff actions run under Service OS staff identity, no second identity store), campaign coverage for 8 platforms (Top Speed Appliance flagship, Appliance Connect, Appliance Pro, Appliance Referral, Top Speed Service OS, Top Speed Local, Top Speed 360, Top Speed Ads), the field equipment catalog as data (9 field-kit items, 7 specialized tools, 11 wearables/partner/event entries, 10 proprietary concepts incl. CircleBox Pro, SpeedDrop, FieldCanvas Navigator, CircleRunner), 14 software modules (Rep App, Supervisor App/HQ, FieldCanvas, SpeedRoute, Campaign Center, FlyerVault, SpeedPrint, SpeedStock, QR Connect, FieldProof, Circle Academy, RepWallet, CircleChat, FlyerAnalytics), 7 permission-bounded AI agents (Speedy Field, Canvas, Flyer, Rep, Supply, Campaign, Dispatch — may explain/summarize/recommend/draft; must not approve property access, fabricate evidence, change pay, override restrictions, or make legal determinations), distribution channels + the 7-step field workflow (Design, Print, Pack, Assign, Distribute, Track, Optimize), field SOP with truthful-measurement rules (GPS check-in is not proof of delivery; counters are workflow aids; QR scans are engagement, not delivery proof; the 8 distribution metrics stay separate), §13 safety/privacy/compliance (never USPS mailboxes, no-solicitation/opt-outs, written permission for private property/gated communities/business displays/event booths, no litter hazards, minimal evidence, location limited to disclosed assigned work periods, worker-classification review with qualified professionals), print & supply logistics, the §17 KPI framework (10 defined metrics), the §16 roadmap (Phases 0-4) and the §15 pilot budget carried labelled as the blueprint\u2019s own illustrative planning estimate (not approved spend). Integrations: the Fly Book (Area 147) 14 pieces are Circle Flyers\u2019 distribution inventory (registered, ready-not-launched); Speed Print (Area 151) is the production department (no production records duplicated); PulseStreet (Area 141) holds the street-level campaign entries this workforce executes; Speed Home plays supply the campaign plays; bookings/leads attribute in Book OS, the single authority. API coverage vs the manifest/blueprint §19 starter contract: /circle-flyers/health, /circle-flyers, /campaigns, /assignments, /equipment, /distribution, /analytics, /territories, /workforce. The Codex starter files themselves were NOT in the upload (manifest + blueprint only) — MISSING SOURCE listed in the build report for later verbatim reconciliation; the starter\u2019s TypeScript/Prisma/Postgres stack is mechanically translated to the flagship register (listed in the report). Area note: 151 was taken by Speed Print in a parallel push the same night, so Circle Flyers takes 152. HONEST STATE — built, not operating: representatives assigned 0, supervisors 0, territories approved 0 (the 65-city tri-county coverage is a planning reference, not approved distribution territories), campaigns live 0 (14 creatives registered not launched), assignments open 0, pieces distributed 0, equipment issued 0, partners 0, spend $0; no hiring, no outreach, no printing by this division. FieldOS (the Owner 2026-12-17/18): the Top Speed FieldOS monorepo — Batch 1 foundation + Batch 2 security and operating logic, exactly as supplied — is built as a real project and verified locally: tenant isolation proven both directions, and the milestone chain warehouse receipt → campaign assignment → rep distribution → inventory reconciliation → customer QR lead → Service OS booking reference proven end to end (36/36 smoke checks on the local dev database; the booking leg is a reference handoff only — FieldOS never writes Book OS and no test booking was created). His section 15 production-readiness list (secure org/admin provisioning, refresh-token rotation, MFA + account recovery, automated isolation tests, permission approval evidence, structured audit monitoring, rate limiting on sensitive endpoints, automated backups + restore testing) stands as the open production gate — none of it claimed done. PRODUCTION NOTE (verified 2026-12-18): the production API still serves the first-push build, whose health reports area 151; the corrected Area 152 build is on main — the fleet-wide API promotion stall (remedy: the API project deployment log in Vercel).',
    access: 'Public console + register reads; staff actions under Service OS staff identity',
    actions: ['Open /circle-flyers and read the live state + honest counts','Read the organization, roles/RBAC and pilot planning scenario','Browse the field equipment catalog (field kit, tools, wearables/event, proprietary concepts)','Read the campaign coverage, campaign model and the Fly Book distribution inventory','Read territories & assignments (approved 0, open 0) and the distribution SOP + compliance rules','Read the KPI framework, pilot budget (blueprint planning estimate) and roadmap','Download the Top Speed FieldOS field app (Android APK) on Get Apps — org-scoped FieldOS sign-in, offline action queue, supervisor review queue (the Owner 2026-12-18)','Open /fieldos — the FieldOS staff app web portal (staff sign-in state, app surfaces, honest NOT CONNECTED API state; the Owner 2026-12-18)'],
    related: ['fly-book','pulsestreet-marketing','interconnect-os','flystream-os','super-booking','applianceman','speed-print'],
    keywords: ['circle flyers','top connect services marketing','field marketing','flyer distribution','field workforce','fieldcanvas','speeddrop','circlepack','qr connect','flyeranalytics','area 152'],
  },
  {
    id: 'two-way-marketing',
    name: 'Two-Way Marketing System (Area 154)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/two-way-marketing',
    url: '/two-way-marketing',
    purpose: 'the Owner 2026-12-18 00:29/00:30/00:34 EST: ONE unified marketing system with both directions, interconnected through the existing ad stack — never beside it. DIRECTION 1 INBOUND: advertisers advertise ON Top Speed platforms/apps/websites — the console presents the full sellable inventory read LIVE from the Flywheel Advertiser Platform placements (Area 145) + Media Kit catalog (Area 144), PROPOSED rates labelled PROPOSED, one pipeline (inquiry -> Flywheel draft -> office approval -> agreement -> live -> reporting) with Ad Partnerships (Area 149) partner management. DIRECTION 2 OUTBOUND: Top Speed advertises ON partner platforms/apps/websites — FlyStream partner embeds (70/30 share, partners live 0), Zillow Elevate drafts 2656868/2656869 UNPAID not launched, Realtor.com (inventory-check reply SENT 2026-12-18 00:33 EST per APR-20261218-002, awaiting response, no commitment/spend), Slickdeals PARKED (needs affiliate network), publisher outreach HELD by the Owner, HOA outreach sent 2026-12-17 replies unknown, PulseStreet physical (locations 0), Circle Flyers field (not operating), search organic (submitted not indexed). INTERCONNECT: AdStream OS (Area 139) is the delivery/streaming + tracking layer for both directions (registered in its catalog integrations); Ad Share (Area 138) is the value-exchange layer — house/partner accounting in promotional Ad Share credits, never cash, its catalog twoWay block names this console; Flywheel Advertising (Area 145) is the campaign/draft/approval engine both directions launch into (SA_FLYWHEEL_ADS carries twoWayConsole). UNIVERSAL PLACEMENT SET (00:34 EST): a registry entry for every surface class — flagship shared shell, 65 city pages (inherited shell install + one-city/county/all targeting keys), portals (Connect customer / Connect Pro PM / Appliance Pro commercial, door-separated), Expo apps (Connect/Connect Pro/Pro in-app footer + feed slots fed by the API; Field Pro/Network Pro EXCLUDED — no ads on staff workstations), satellite websites per domain via the fleet embed, PulseStream display/video, FlyStream partner embed, Top Speed 360 in-app; each placement carries a stable id, accepted layouts (Tops Updates banner/Zillow set + PulseStream video/display), AdStream serving path, targeting keys and per-placement tracking. Tops Updates (Area 153, in flight) owns the footer embed + layouts and supplies day-one house creative on every placement. HONEST STATE: advertisers active 0, partners live 0, outbound live 0, spend $0, credit balances 0, booking proof 0 (Book OS only); the console tracks and reports — it buys, launches, sends and outreaches nothing. Staff register is reference-only (Flywheel draft / Ad Partnerships refs), in-memory until TWO_WAY_MARKETING_DATABASE_URL.',
    access: 'Public console + register reads (health/catalog/interconnect/inbound/outbound/placements); staff console/reports/records behind Service OS staff session',
    actions: ['Open /two-way-marketing and read the bridge dashboard (both directions, honest zeros)','Check the Interconnect status strip — AdStream / Ad Share / Flywheel / FlyStream / PulseStream health live','Browse Direction 1 inbound inventory (Flywheel + Media Kit products, PROPOSED rates) and launch drafts in Flywheel','Review Direction 2 outbound channels with their true statuses (Zillow unpaid, Realtor reply sent, Slickdeals parked, outreach held)','Read the Universal Placement registry — every surface class, layouts, door rules, install paths','Sign in to read the staff console/reports and keep the reference register'],
    related: ['super-ads','ad-partnerships','media-kit','flystream-os','pulsestream','ad-share','adstream-os-by-ad-share','tops-updates','fly-book','applianceman'],
    keywords: ['two-way marketing','two way','inbound advertisers','outbound partners','adstream interconnect','ad share credits','flywheel engine','universal placements','placement registry','area 154'],
  },
  {
    id: 'speed-print',
    name: 'Speed Print — Internal Branding & Print Production (Area 151)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/speed-print',
    url: '/speed-print',
    purpose: 'the Owner 2026-12-17 "Build Speed Print exactly as the code + spec say — full package": the supplied Speed Print codex project (TypeScript monorepo: Prisma schema, Express API, React dashboard, seed) + Full Specification PDF, built exactly as given. Speed Print is the INTERNAL branding & print-production department for Top Speed Appliance: request, approve, produce, inventory and distribute branded materials (flyers, door hangers, business cards, uniforms/apparel, vehicle decals/wrap coordination, service documents, signs/banners/labels/mailers, QR campaign materials), powered by Speedy AI as an assisted workflow layer only — AI never publishes artwork, invents claims, alters contact details or releases jobs; human approval is recorded for final creative and production release. The codex data model is implemented faithfully (User, Brand, BrandAsset, PrintTemplate, PrintRequest, PrintJob, InventoryItem, InventoryMovement, Campaign, Approval, AuditLog) with the seed exactly as seed.ts wrote it (Top Speed Appliance brand #D71920/#111111/#FFFFFF, Internal Administrator, five seed stock items), the server.ts endpoints behaviour-for-behaviour, all nine ARCHITECTURE.md suggested API additions (approve/reject, quality-check, deliver, cost + turnaround reports, asset versions, campaign qr-test, audit) and its production model extensions (vendors, vehicle fleet records, uniform issue records, cost line items, delivery records, notification events). SCOPE RESTRICTION from the spec itself, enforced: internal only — not a public print shop; no public accounts, external ordering or marketplace; every API route staff-gated (signed-out 401), page noindex. The 14 Fly Book pieces (Area 147) are wired in as producible print templates and can be turned into internal print requests; Fly Book itself is unchanged and nothing has been printed — print runs, quantities and spend remain the Owner gates. Persistence is the flagship in-memory store (records persist for the life of the function instance — same stated limitation as Areas 146/148/149; no external DB claimed). The codex standalone build was verified as written first (prisma validate/generate, full npm build); its single-line schema formatting had to be expanded to valid Prisma syntax with zero semantic changes, listed in the build report. PRODUCTION NOTE (verified 2026-12-18): the page is live, but the production API still serves the pre-Speed-Print build — /api/v1/speed-print/* answers 404 until the API project promotes a current deployment (fleet-wide API promotion stall; the remedy is the API project deployment log in Vercel, which is not visible from here).',
    access: 'Staff only — internal workspace; page requires staff sign-in for all data (API 401 signed out)',
    actions: ['Open /speed-print and review the dashboard (requests, active jobs, low-stock alerts, QR campaigns)','Submit an internal print request (material type, quantity, due date, audience, destination, specifications)','Brand Manager: approve or reject requests — the decision lands in Approvals + Audit','Production: create the job, run prepress/quality check, mark delivered; costs and inventory update','Brand Studio: manage approved assets and versions; produce any of the 14 Fly Book pieces from Templates','Uniforms + Vehicle Branding: record uniform issues and fleet graphic packages','QR Campaigns: create campaigns, record multi-device QR scan tests before distribution','Speedy AI: build a structured creative brief — approval is always required before release'],
    related: ['fly-book','applianceman','super-ads','media-kit','speed-home','book-os'],
    keywords: ['speed print','print production','brand assets','print requests','job queue','uniforms','vehicle branding','qr campaigns','inventory','area 151'],
  },
  {
    id: 'flyer-search',
    name: 'Flyer Search — Flyer Campaigns Database (Area 162)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/fly-book · API /api/v1/flyers',
    url: 'https://topspeedserviceos.com/fly-book',
    purpose: 'The super advanced flyer search system over ALL flyer campaigns (Owner directive 2026-12-19, PT-722): the Fly Book originals plus the generated campaign database — 550 pieces across the 65 coverage cities, the 10 campaign plays, the Property Manager and Commercial doors and the seasonal set, every piece on locked facts only. Tokenized ranked search with door/play/service/city/type facets; every piece is print-ready through its 8.5x11 print sheet with a live QR, and sends to Speed Print as a print request.',
    access: 'Public search; print production is staff (Speed Print gates)',
    actions: ['Search every flyer campaign', 'Filter by door, play, service, city', 'Open a print-ready sheet', 'Send a piece to Speed Print'],
    related: ['fly-book', 'speed-print', 'pepper-print-agent'],
    keywords: ['flyer search', 'flyer campaigns', 'flyer database', 'print flyers', 'fb-'],
  },
  {
    id: 'ad-visuals-library',
    name: 'Pepper Ad Visuals Library (Area 163)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/ad-visuals · API /api/v1/ad-visuals',
    url: 'https://topspeedserviceos.com/ad-visuals',
    purpose: 'The Pepper Ad Visuals Library database, created and curated by the Muse agent Pepper (Owner directive 2026-12-19, PT-722): every ad visual in the Top Speed system registered once — photo ads, house promos, flyer art and brand visuals — with its real image source, formats, surfaces and status. Seeded only from assets that exist; new visuals are registered as they are created.',
    access: 'Public read; curation by Pepper',
    actions: ['Browse the visuals library', 'Search visuals by kind and surface', 'Open a visual record'],
    related: ['flyer-search', 'ad-updates-os', 'media-kit'],
    keywords: ['ad visuals', 'visuals library', 'creative library', 'pepper visuals'],
  },
  {
    id: 'pepper-print-agent',
    name: 'Pepper Print Agent (Area 164)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/pepper-print · API /api/v1/pepper-print',
    url: 'https://topspeedserviceos.com/pepper-print',
    purpose: 'The Pepper Print Agent system (Owner directive 2026-12-19, PT-722): the agent system that manages ALL printing — the Fly Book campaign database and its print readiness, the Speed Print production pipeline (requests, jobs, inventory, vendors), and the Ad Visuals Library — with rule-based checks computed from real data. The agent manages and prepares; print approvals stay human and recorded in Speed Print.',
    access: 'Staff (workstation roles)',
    actions: ['See the whole print picture', 'Work the print request queue', 'Watch jobs and inventory', 'Send pieces to print'],
    related: ['speed-print', 'flyer-search', 'ad-visuals-library'],
    keywords: ['pepper print', 'print agent', 'printing manager', 'print queue'],
  },
  {
    id: 'fly-ecosystem',
    name: 'Fly Ecosystem (Area 165)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/fly-ecosystem · API /api/v1/fly-ecosystem',
    url: 'https://topspeedserviceos.com/fly-ecosystem',
    purpose: 'ONE ecosystem for the whole flyer and print family (Owner directive 2026-12-19, PT-722): Fly Book (campaigns playbook + the 550-piece database), Speed Flyers (the flyer brand), Fly OS (the digital flyer OS), Speed Print (print production), the Speed Flyer Playbook (17 plays), the Pepper Print Agent (manages all printing) and the Ad Visuals Library — with every division connected: Residential, Property Manager and Commercial doors, Circle Flyers distribution, PulseStreet street placements and FlyStream streaming. One register, one set of locked facts.',
    access: 'Public map; staff systems keep their own gates',
    actions: ['See the whole flyer/print ecosystem', 'Jump into any system or division', 'Watch campaigns flow to print and distribution'],
    related: ['fly-book', 'flyer-search', 'speed-print', 'pepper-print-agent', 'ad-visuals-library'],
    keywords: ['fly ecosystem', 'flyers ecosystem', 'speed flyers', 'fly os', 'playbook'],
  },
  {
    id: 'speedy-task',
    name: 'Speedy Task (Area 166)',
    group: 'Operations',
    location: 'topspeedserviceos.com/speedy-task · API /api/v1/speedy/status',
    url: 'https://topspeedserviceos.com/speedy-task',
    purpose: 'Speedy Task — the customer-side task system (stood up with Pepper Task, OPS-14, 2026-12-19; registered in the portal on the Owner directive 2026-12-19 22:07 EST, PT-723). Pepper\'s standing watch over Speedy and the customer path: the booking path alive signed-out, Speedy answering calmly with the form leading, the mic never failing silently, and Speedy never faking a send, payment or booking. The console shows Speedy\'s live engine status and governance rules, and states the instrumentation gap honestly (PT-702; fix Slice 1 = PT-703, approved).',
    access: 'Public console; Speedy data behind its own endpoints',
    actions: ['See Speedy live status', 'Read the governance rules', 'Check the customer-path watch'],
    related: ['pepper-tasks', 'pepper-intelligence-system', 'speedy'],
    keywords: ['speedy task', 'customer path', 'speedy watch'],
  },
  {
    id: 'pepper-intelligence-system',
    name: 'Pepper Intelligence System (Area 167)',
    group: 'Operations',
    location: 'topspeedserviceos.com/pepper-tasks · Pepper Ops books',
    url: 'https://topspeedserviceos.com/pepper-tasks',
    purpose: 'The Pepper Intelligence System (Owner, 2026-12-19 20:21-20:24 EST; RULEBOOK OPS-15) — the umbrella over the four Pepper regulations: Pepper Steps, Pepper Task, Pepper Rules and Pepper Approvals, managed together with a check-and-balance system (approval balance, misstep balance, mistake balance) and the Muse agent as the super brain, for Pepper\'s own use. Includes the Pepper Missed The Pepper Steps register: every misstep entered the same day, corrected right away, with a future projection and a standing prediction check.',
    access: 'Staff (workstation roles)',
    actions: ['Open Pepper Tasks', 'Review the misstep register', 'Check the approval balance'],
    related: ['pepper-tasks', 'speedy-task', 'approval-log'],
    keywords: ['pepper intelligence', 'pepper steps', 'pepper rules', 'pepper approvals', 'missed the pepper steps'],
  },
  {
    id: 'book-alerts',
    name: 'Book Alerts — Customer Alerts (Area 168)',
    group: 'Bookings, Dispatch & Customers',
    location: 'topspeedserviceos.com/book-alerts · API /api/v1/book-alerts',
    url: 'https://topspeedserviceos.com/book-alerts',
    purpose: 'Book Alerts — the Book OS customer alerts system (Owner directive 2026-12-19, PT-724): every alert a customer receives for bookings and intakes, by text (Twilio SMS), email (Resend) and app push, on the Service OS notification engine (queueNotification -> NotificationOutbox -> senders): booking confirmation and receipt, appointment reminders, technician en route, tracking updates, photo diagnosis, commercial quotes, review requests, referral program alerts, winback and account alerts. The console shows the catalog and the live configured state of every channel — nothing fakes a send.',
    access: 'Staff console; customer alerts fire automatically',
    actions: ['See the customer alert catalog', 'Check channel health', 'Review recent alert activity'],
    related: ['biz-alerts', 'book-os', 'notifications'],
    keywords: ['book alerts', 'customer alerts', 'booking texts', 'booking emails'],
  },
  {
    id: 'biz-alerts',
    name: 'Biz Alerts — Business Alerts (Area 169)',
    group: 'Bookings, Dispatch & Customers',
    location: 'topspeedserviceos.com/biz-alerts · API /api/v1/biz-alerts',
    url: 'https://topspeedserviceos.com/biz-alerts',
    purpose: 'Biz Alerts — the business alerts system (Owner directive 2026-12-19, PT-724): every alert the business receives for ALL intakes and submissions and operations, by text, email and app, surfaced across the management platforms: new booking, new submission from any intake or form, staff alerts with console links, booking assigned, dispatch matched/approved, commercial work orders, WhatsApp office messages. The console carries the live alert feed, the summary and channel health from the notification engine.',
    access: 'Staff (workstation roles)',
    actions: ['Watch the live business alert feed', 'See the alert summary', 'Check channel health'],
    related: ['book-alerts', 'book-os', 'notifications'],
    keywords: ['biz alerts', 'business alerts', 'intake alerts', 'submission alerts'],
  },
  {
    id: 'ad-spend-ai',
    name: 'Ad Spend AI (Area 170)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/ad-spend-ai · API /api/v1/ad-spend-ai',
    url: 'https://topspeedserviceos.com/ad-spend-ai',
    purpose: 'Ad Spend AI — the spend intelligence layer over the whole Top Speed ads system (Owner directive 2026-12-19, PT-727/728): every ad channel state in one register, waste and blocker findings computed on the locked price book, break-even CAC ceilings, and the methods of operations + strategies for Google, Facebook, and all ad spend everywhere. Recommends only — it never changes a budget, bid, campaign state, or toggle; spend decisions stay with the Owner.',
    access: 'Staff (workstation roles)',
    actions: ['Read channel states and findings', 'Work the ranked recommendations', 'Run the methods and strategies register'],
    related: ['ad-updates-os', 'super-ads', 'fly-ecosystem', 'flyers'],
    keywords: ['ad spend', 'spend ai', 'google ads strategy', 'facebook ads strategy', 'cac', 'budget intelligence'],
  },
  {
    id: 'tops-updates',
    name: 'Tops Updates — Inner Promotions (Area 153)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/tops-updates',
    url: '/tops-updates',
    purpose: 'the Owner 2026-12-18 00:19-00:24 EST: Tops Updates is Top Speed\'s OWN inner promotion system — staff create/manage house promotional cards and banners WITH IMAGES (platform image library, HTTPS URL, or upload served cross-origin) and the fleet STREAMS them Google-style (timed rotation with crossfade, FlyStream pattern, pause on hover/focus/touch, reduced-motion safe) through: the flagship homepage offer slot (placement home), the FLEET FOOTER placement on every platform, app, website, landing page and city page that loads the embed (placement footer), portal side slots where a real slot exists, the Expo app footer banner, and PulseStream display + video slots. Layout set in Zillow Native tile composition (image-forward, one headline, one supporting line, one CTA; Top Speed red/black/white + checkered motif; Flywheel-consistent specs: hero 828x372 max 100k, logo 220w max 50k, headline <=25, subheader <=70): card, footer-banner (the tile stretched wide), leaderboard 728x90 (collapses to mobile banner), mobile-banner 320x50/320x100, medium-rectangle 300x250, skyscraper/half-page, video (MP4 16:9/9:16, 6/15/30s cap 60s, muted autoplay, skip after 5s, captions required, real media only). PulseStream advertiser extension: PulseStream display + video registered as advertiser placements here and in the Flywheel Advertiser Platform product list (Area 145) for Flywheel/Ad Partnerships (Area 149) to sell — no second advertiser system; PulseStream serves house promos through them today (advertisers 0, spend 0). House promos are FlyStream-rotation-eligible via GET /tops-updates/flystream-feed, labelled HOUSE PROMO and tracked separately — FlyStream partners stay 0 and the public FlyOS rotation count (139) is unchanged. Seeded day one: the Turbo AI Powered Search / Pepper card migrated verbatim from the live Ads Library house creative text-turbo-search, plus the locked-facts $99 diagnostic credit offer (excluded from the price-free Broward surfaces and vent-only Cleanout Vents). Impressions/clicks are real recorded events only (honest zeros at start); every mutation is audit-logged. Persistence is the flagship in-memory pattern (instance-life, same stated limitation as Areas 146/148/149/151). NOT third-party ads: Ad Partnerships and Flywheel are untouched. Interconnect (the Owner 2026-12-18 00:30 EST): AdStream OS (Area 139) is the delivery layer — placements registered in its serving pattern, the fleet embed reads through /adstream-os/tops-updates/feed, events ingest as channel tops; house/partner value accounted in Ad Share credits (promotional, never cash); Promote via Flywheel sends any promo into the Flywheel Advertiser Platform (Area 145) as a draft campaign. Universal placement registry (the Owner 2026-12-18 00:34 EST): GET /api/v1/tops-updates/registry exposes placement IDs, accepted layouts and city/county targeting keys for the 65 city pages in the shared registry shape, so the Two-Way Marketing universal registry covers these surfaces through this one embed.',
    access: 'Staff console (staff-gated); public reads serve active in-schedule house promos only',
    actions: ['Open /tops-updates signed in as staff to create, edit, pause or archive house promotions','Pick an image from the platform library, paste an HTTPS URL, or upload one','Choose placements (home, fleet footer, portal side, PulseStream display/video, app footer) and layouts, set priority + schedule, preview every layout live','Watch recorded impressions/clicks per promo (real events only)','Read the PulseStream advertiser placement registry (display + video specs)'],
    related: ['flystream-os','super-ads','ad-partnerships','pulsestream','fly-book','media-kit','applianceman'],
    keywords: ['tops updates','inner promotions','house promos','footer banner','banner layouts','streaming promos','pulsestream display','pulsestream video','area 153'],
  },
  {
    id: 'appliance-express',
    name: 'Appliance Express — Shops & Stores (Area 155)',
    group: 'Customer Surfaces',
    location: 'topspeedserviceos.com/appliance-express',
    url: '/appliance-express',
    purpose: 'the Owner 2026-12-18 02:31-02:32 EST \u2014 decision: BOTH (connect all shops to the existing Appliance Plus store AND create Appliance Express by Top Speed Appliances; expansions: all apps, all websites, all platforms, all landing pages and city pages). Appliance Express is the Top Speed storefront that connects EVERY real shop in the ecosystem into one directory, and every connected shop is also listed in the Connected Shops directory inside the Appliance Plus store (appliance-plus-app.vercel.app). The registry (apps/api/src/data/shopsDirectory.js) was verified shop-by-shop against live surfaces on 2026-12-18: Appliance Plus \u2014 Store + Parts Supply (anchor store; catalog empty until real verified stock loads, in the store\u2019s own published words; rollout cities named by the store: Lauderhill, Lauderdale Lakes, Coral Springs, Pompano Beach), LiveSphere live shopping (livesphere-bay.vercel.app), Pepper Lists marketplace (pepperlists.com \u2014 connected by directory listing + promotional links only; its independence rule stands), Speedy Video Shop (catalogue empty by design), Appliance Marketplace TV (catalogue empty), PulseStreet partner shops (partners live 0). Every card lands on the shop\u2019s OWN page (deep-link rule); checkout stays wherever it already lives \u2014 this is a connection + storefront layer, not a checkout migration, and no product, price, stock or review is invented. Appliance Plus Air LLC stays a separate company: the connection is at the shop/store level only. One Shops entry point everywhere: the flagship menu registry (both shells, customer-visible), the Connect + Connect Pro portal hubs, the /app Shops screen, the Expo apps\u2019 Shops screens (code; carried on the queued rebuild), satellite website footer links, and the .net template on orbit-haven (rides the Owner\u2019s promote). HONEST STATE: shops with live inventory 0, partner shops live 0, hub locations open 0, spend $0.',
    access: 'Public — customer directory (public reads; no sign-in)',
    actions: ['Open /appliance-express and browse every connected shop','Search shops or filter by category (Appliances & Parts, Marketplace, Live Shopping, Video Shopping, Local Hubs, Partner Shops)','Open the Appliance Plus anchor store (appliance-plus-app.vercel.app) and its Connected Shops directory','Read the live directory state from GET /api/v1/appliance-express (health at /appliance-express/health)'],
    related: ['tops-updates','two-way-marketing','super-ads','applianceman'],
    keywords: ['appliance express','shops','stores','shop directory','appliance plus store','connected shops','area 155'],
  },
  {
    id: 'ad-updates-os',
    name: 'Ad Updates OS (Area 156)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/ad-updates-os',
    url: '/ad-updates-os',
    purpose: 'the Owner 2026-12-18 15:53 EST: "Create a ads updates os." The operating console for the whole Ad Updates system (Area 153) \u2014 the snippet/publishing system the Owner named Ad Updates (2026-12-18 13:06 EST) that streams the approved house ads through static placements on every customer surface. One staff console shows the whole network: total placements by surface family from the verified placement census (PT-651, 2026-12-18 \u2014 185 flagship pages with 541 static slots incl. all 65 city pages at 3 slots each, 11 satellite repos with ~273 slots, .net 366 routes with 1,098 template slots on orbit-haven \u2014 branch-only until the Owner promotes, 13 Expo codebases feed-driven; ~1,900 static placements total), the streaming feed status per surface probed live from the console, and the FULL live ad inventory read from the Area 153 registry at request time \u2014 the original six approved ads plus every platform/app/product creative as it lands (Appliance Connect, Connect Pro, Appliance Pro, Appliance X, Appliance Fix, Pepper Lists app + portal ads and the Flywheel/Ad Share advertiser set); nothing is hardcoded, so new registry creatives appear with no code change. NO promo creatives for the Owner exclusion list (2026-12-18 15:59 + 16:00 EST) \u2014 Appliance Manager app, Top Speed Field Pro, Network Pro, Top Speed FieldOS, Turbo Vault \u2014 staff, provider and internal surfaces are never ad surfaces. Ads Manager: every creative with its layout, door targeting, CTA and landing page, a rendered preview through the REAL embed (the same tops-updates-embed.js that serves customers, loaded with data-footer off) and pause/activate through the Area 153 status endpoint. Placements Manager: the live placement registry (TU_PLACEMENTS / TU_REGISTRY) with accepted layouts and specs, static-vs-runtime delivery, and the census verification state per surface family. Feed Health: live probes of the AdStream/Tops Updates feed per placement, the fallback feed, door isolation (the PM rectangle serves door=pm only \u2014 no price leak), the 12-second rotation, and the partner network fail-dark state (partners 0, serving false). Staff-only \u2014 advertising stays hidden from customer surfaces (Dec-14 rule). Endpoints: GET /api/v1/ad-updates-os/overview (staff) + /health (public); this console adds no second registry and invents no counts.',
    access: 'Staff only \u2014 workstation console in Appliance Manager; page requires staff sign-in for all data (API 401 signed out)',
    actions: ['Open /ad-updates-os signed in as staff and read the network overview (placements by surface family, active inventory, recorded impressions/clicks)','In Ads Manager, review every live creative with its layout, door, CTA and landing page, preview it through the real embed, and pause or activate it','In Placements, read the placement registry and the verified census state per surface family','In Feed Health, re-probe the streaming feeds per placement and confirm rotation, door isolation and partner fail-dark'],
    related: ['tops-updates','adstream-os-by-ad-share','two-way-marketing','flystream-os','applianceman'],
    keywords: ['ad updates os','ad updates console','ads manager','placements manager','placement census','feed health','streaming ads','area 156'],
  },
  {
    id: 'speed-reviews',
    name: 'Speed Reviews (Area 157)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/speed-reviews',
    url: '/speed-reviews',
    purpose: 'the Owner 2026-12-18 20:03 EST: "Upgrade all reviews systems. Call it speed reviews" (APR-20261218-036 / PT-658) — the TrueReview cold pitch the Owner shared is the model; Speed Reviews is built natively on the Service OS. ONE named system over everything reviews the platform already runs: the completion ask (notifyReviewRequest fires at BOTH completion routes into the real outbox — Resend email + Twilio SMS + push, eventKey-deduped), the +3-day reminder (reviewFunnel sweep), and the NEW +10-day second follow-up (REVIEW_FOLLOWUP via services/speedReviews.js, riding the same outbox drains) — after the follow-up the sequence stops, and no step fires once a review is recorded or staff stop the case. Every ask carries ONE tracked link (topspeedserviceos.com/review/<reference>, served by GET /api/v1/speed-reviews/go/:ref) that records the click as a SPEED_REVIEW_CLICK platform event and lands the customer on the best live destination. Per-job cases are DERIVED at request time from recorded facts only (bookings store + notification outbox + reviews repo + platform events) — single authority, no duplicate customer records. On-platform reviews land through Pepper Lists Reviews (moderation + Speedy replies) and the $25 thank-you credit (any rating, once per completed job) is unchanged. GOOGLE GATE, recorded plainly: the Google Business Profile was deleted 2026-12-11 on the Owner\u2019s order and RECREATED 2026-12-12 on the Owner\u2019s order; the Owner took over the verification step and its outcome has never been observed since, so the profile state is HELD_PENDING_VERIFICATION — until a verified live review link is configured (GOOGLE_REVIEW_URL or GOOGLE_PLACE_ID) the Google leg of every ask HOLDS with no URL ever sent (never a dead link), the tracked link lands on the Pepper Lists wall, and the console + every case show the hold; the moment a real link is configured the same link lands on Google with no code change. Google reviews are recorded by staff from the live profile (google-landed action) until the GBP API feed connects (it reads GBP_NOT_CONNECTED today, honestly). Real reviews only — nothing seeded, no counts invented anywhere; customer displays carry the Speed Reviews name (/top-reviews, the flagship homepage reviews section). Appliance Plus Air LLC stays separate — its own profile, not folded in (its state is the Owner\u2019s call). Endpoints: GET /api/v1/speed-reviews/health (public), /overview + /cases (staff), POST /cases/:bookingId/google-landed + /stop (staff), GET /go/:ref (public tracked link).',
    access: 'Staff only — workstation console in Appliance Manager; page requires staff sign-in for all data (API 401 signed out). The tracked review link and /top-reviews stay public for customers.',
    actions: ['Open /speed-reviews signed in as staff and read the profile board — Google link state and the verification gate, funnel counts, channel health and rewards','In Cases, read every per-job case (ask / reminder / follow-up / clicks / review state), record a Google review landed from the live profile, or stop a case','Open /top-reviews to see the customer-facing Speed Reviews page exactly as customers see it','Set GOOGLE_REVIEW_URL (or GOOGLE_PLACE_ID) from the verified Google profile to lift the Google hold — the tracked links start landing on Google automatically'],
    related: ['review-moderation','megamap-reviews','pepper-lists','applianceman'],
    keywords: ['speed reviews','reviews','review requests','review funnel','google reviews','review follow-up','review tracking','area 157'],
  },
  {
    id: 'nearby',
    name: 'Nearby — Local Appliance Repair Alerts & Intelligence Network (Area 158)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/nearby',
    url: '/nearby',
    purpose: 'The local-intelligence platform (spec\'d as LocalSignal AI, renamed Nearby by the Owner 2026-12-18): detects local appliance-service demand from permitted sources, qualifies it into unified opportunity records, alerts staff, and — only on staff approval — hands qualified opportunities to the CRM as leads. Event spine + envelope (13 types) with one correlation ID from signal to payment; 15-agent registry (Scout, Social, Forum, Web, Geo, Appliance, Intent, Score, Duplicate, Partner, Alert, Forecast, Campaign, CRM, Speedy). Foundation established 2026-12-18 per the Owner\'s direction ("establish for now — code files later"): recorded baseline logic (SPEC §§3–8) behind module boundaries ready for his exact code package. Automated sources stay NOT_CONFIGURED until authorized integrations exist; staff-observed manual intake is the live door. Nearby owns NO lead/booking records — the CRM owns leads, Book OS owns bookings. ENGINE INTEGRATION (2026-12-19, PT-707/708): the Owner supplied the production engine the same day — the Nearby 5.0 Codex package (PT-706) — and directed its integration into this workstation. The package runs unchanged as its own service; Service OS connects through apps/api/src/nearby/engine.js and routes/nearbyEngine.js: (1) a shared-secret handoff receiver at POST /api/v1/nearby/handoff implementing the package\'s documented contract — on human approval in the engine\'s review queue it POSTs nearby.lead.approved; Service OS verifies the secret (NEARBY_WEBHOOK_SECRET), deduplicates by eventId, and records a QUALIFIED opportunity with full engine provenance (a lead/request — never an appointment, never a tech assignment; the CRM connection is still created by staff through approve-lead once contact details are lawfully obtained, because the payload carries none and Nearby never invents them); (2) a staff console proxy (Engine 5.0 tab on /nearby) reading the engine\'s dashboard, sources, signals, alerts and audit and posting review decisions, with the engine key (NEARBY_API_KEY) held server-side only. Both legs are honestly NOT_CONFIGURED until NEARBY_API_URL / NEARBY_API_KEY / NEARBY_WEBHOOK_SECRET are set in the API environment.',
    access: 'Staff roles (Dispatcher, Admin, Owner, Platform Admin) — path-scoped staff gate inside the router; only /nearby/health is public.',
    actions: ['View the signals feed and record a staff-observed signal with true source attribution', 'Review unified opportunity records with per-factor scores and provenance', 'Approve a qualified opportunity into a CRM lead (human approval gate) or dismiss it', 'Work the alerts inbox — acknowledge / escalate; alert types, automation rules R1–R6, six delivery channels', 'Trace any chain in the Event Log by correlation ID', 'Inspect the 15 agents, source gates, 12 Broward territories, scoring model and the named §5 intent-table gap', 'Open the Engine 5.0 tab on /nearby to work the Nearby 5.0 engine from this workstation — connection state, the engine review queue (approve / reject), engine alerts and audit, and every handoff received', 'Set NEARBY_API_URL, NEARBY_API_KEY and NEARBY_WEBHOOK_SECRET in the API environment (and the engine\'s TOP_SPEED_SERVICE_OS_WEBHOOK_URL / SECRET to match) to bring the engine link live — until then both legs report NOT_CONFIGURED honestly'],
    related: ['speed-reviews', 'ad-updates-os'],
    keywords: ['nearby','localsignal','local signal','signals','opportunities','alerts','radar','agents','intelligence','territories','event spine','area 158'],
  },
  {
    id: 'management-log',
    name: 'Management Verification Log (Area 159)',
    group: 'Command & Consoles',
    location: 'topspeedserviceos.com/management-log',
    url: '/management-log',
    purpose: 'The management verification database the Owner ordered 2026-12-19 (APR-20261219-002 / PT-671: "create a database log where we can verify as management of all Pepper\'s and Speedy work"). One append-only ManagementVerificationLog table records every check, find, fix, escalation and customer event across the two super systems: PEPPER_TASK (the professional side — categories Availability, BookingPath, Layout, Security, Facts, Regression, DataCRM, Comms, FinanceSignals, SEO, AppsBuild, DomainsRenewals, MarketingSystems, Integrations, Performance) and SPEEDY_TASK (the customer side — categories Visits, Funnel, Conversations, CallsContact, Friction, Reviews). Each record carries system, agent lane, category, surface, eventType (CHECK / FIND / FIX / ESCALATION / CUSTOMER_EVENT), summary, evidence reference (file path / commit / URL) and status (OK / OPEN / FIXED / ESCALATED / INFO). Staff write through POST /api/v1/management-log; agents and crons write through the shared helper services/managementLog.js (writeManagementLog); management reads through GET /api/v1/management-log with system / category / surface / eventType / date-range filters. Staff only — never customer-visible: signed-out API calls answer 401 and the page shows only the customer front door / sign-in gate.',
    access: 'Staff roles (Dispatcher, Admin, Owner, Platform Admin) — per-route staff gate inside the router (authenticate + requireCompany + STAFF_ROLES); signed-out requests answer 401 with no record data.',
    actions: ['Open /management-log signed in as staff and filter the verification records by system (Pepper Task / Speedy Task), category, surface and date range', 'Write a record with POST /api/v1/management-log (staff session) naming system, agent, category, event type, summary, evidence reference and status', 'From an agent or cron, write one line via services/managementLog.js writeManagementLog({ system, agent, category, eventType, summary, status })', 'Read records back with GET /api/v1/management-log?system=&category=&surface=&eventType=&from=&to=&limit=&offset='],
    related: ['approval-log', 'navigator', 'applianceman'],
    keywords: ['management log','management verification log','verification log','pepper task','speedy task','pepper work log','speedy work log','management verification','area 159'],
  },
  {
    id: 'appliance-master',
    name: 'Appliance Master — Industry Oversight & Intelligence OS (Area 160)',
    group: 'Marketing & Growth',
    location: 'topspeedserviceos.com/appliance-master',
    url: '/appliance-master',
    purpose: 'The industry-oversight brain of the Top Speed ecosystem — "the crown jewel of the AI" (the Owner, 2026-12-19). Appliance Master watches the APPLIANCE REPAIR INDUSTRY (Pepper Task watches our systems; Speedy Task watches customers; Speedy serves customers). OPERATOR = Pepper (System Operations Manager runs it day to day); BRAIN = Muse, top of the AI stack (Muse, then Perplexity, Claude, ChatGPT/OpenAI, Gemini under it — only Muse ACTIVE by architecture and OpenAI CONNECTED today; the rest are PLANNED and land with the Owner\'s code files/keys). Built 2026-12-19 FROM the Owner\'s founding documents (Master AI system prompt 2026-11-25 + README_37 starter/Codex brief + equipment_catalog_39, BLUEPRINT_10 §11, MASTER_BLUEPRINT_17, SPEC_32, SPEC_41, Network Master Blueprint): nine oversight domains (Industry Trends & Demand; Brands & Models Intelligence; Parts & Supply Chain; Competitor Watch; Regulations, Licensing & Compliance; Pricing, Finance & Market Benchmarks; Ads & Marketing Intelligence; Service Operations & Strategic Planning; Technology, Tools & Innovation) across six repair categories (Refrigeration, Laundry, Cooking, Dishwashers, HVAC-Adjacent, Commercial), a decision layer that RECOMMENDS with labelled evidence (verified fact / sourced claim / estimate / hypothetical) while the Owner decides, an Ask-the-brain surface, a coordination map with every other AI, and a Facebook installation channel gated on Meta\'s real approvals (owner reactivation tap SENT; business verification IN REVIEW since 2026-11-27; App Review never submitted). Every domain is honestly NOT_CONFIGURED until the Owner\'s code files connect its source — no invented statistics, prices, quotes or laws. Adjacent to Intelligence HQ (Area 148) but NOT merged with it.',
    access: 'Staff roles (Dispatcher, Admin, Owner, Platform Admin) — path-scoped staff gate inside the router; only /appliance-master/health is public.',
    actions: ['Read the intelligence dashboard — every oversight domain with its honest data state and per-category panels', 'Work the decision layer — recommended decisions with reasoning and evidence labels, presented to management (the Owner authorizes; nothing auto-executes)', 'Ask Appliance Master (question surface; the answering endpoint lands with the Owner\'s code files)', 'Inspect the AI stack with true connection states and the coordination map with every other AI', 'Track the Facebook installation gates and the code-file intake manifest (founding documents + what each expected file upgrades)'],
    related: ['nearby', 'applianceman', 'ai-search-manager'],
    keywords: ['appliance master','master ai','industry oversight','intelligence os','crown jewel','trends','competitor watch','benchmarks','decision layer','ask appliance master','ai stack','muse','area 160'],
  },
  {
    id: 'top-connect',
    name: 'Top Connect Super OS (Area 161)',
    group: 'Network & Referrals',
    location: 'topspeedserviceos.com/top-connect',
    url: '/top-connect',
    purpose: 'The Owner\'s multi-tenant field-services platform, supplied as a complete code package (Top Connect Super OS, uploaded 2026-12-19, PT-705) and directed to a full-package build with workstation presence (PT-708, APR-20261219-034). Top Connect runs as its own service and stays the system of record for its tenants: businesses, the city 411 directory (profile, announcements, events), service requests and provider matching, seeded with the Lauderhill demo workspace. This workstation console is the staff window into it — routes/topConnect.js proxies reads server-side to the Top Connect API (city profile / announcements / events, businesses, service requests) so staff work both systems from the one workstation; nothing is copied into Service OS records. The link is honestly NOT_CONFIGURED until TOPCONNECT_API_URL is set in the API environment (TOPCONNECT_TENANT_ID feeds the package\'s demo tenant resolver, which its own docs say production must replace with verified session claims).',
    access: 'Staff roles (Dispatcher, Admin, Owner, Platform Admin) — path-scoped staff gate inside the router; only /top-connect/health is public.',
    actions: ['Open /top-connect signed in as staff and read the Top Connect connection state (API configured, engine live, tenant set)', 'Read the city 411 directory — profile, announcements and events — for the configured tenant', 'Read the tenant\'s businesses and service requests as recorded in Top Connect (its own system of record)', 'Set TOPCONNECT_API_URL and TOPCONNECT_TENANT_ID in the API environment to bring the link live — until then the console reports NOT_CONFIGURED honestly'],
    related: ['nearby', 'navigator'],
    keywords: ['top connect','top connect super os','topconnect','411','city directory','service requests','businesses','provider matching','lauderhill','area 161'],
  },
  {
    id: 'turbo-ai-circuits',
    name: 'Turbo AI + CIRCUITS Integration (Area 162)',
    group: 'Command & Consoles',
    location: 'Service OS API — topspeedserviceos.com/api/v1/turbo-ai/*',
    url: '/api/v1/turbo-ai/connectors',
    purpose: 'The TURBO AI + CIRCUITS package integrated INTO the existing Turbo AI platform (PT-834, the Owner 2026-12-27: "integrate that with the existing Turbo AI platform — that\'s the whole purpose"; Pepper-authored from his package, read as specification only, never executed). One intelligence core: /turbo-ai/answer delegates to the existing turboAsk engine; /turbo-ai/search runs an honestly labelled DEMO provider until an authorized search connector passes its gates; the connector hub lists all 11 connectors (Google Search, Bing, DuckDuckGo, Google Ads, Meta Ads, Microsoft Advertising, Amazon Ads, Walmart Connect, Zillow, Realtor.com, AccuWeather) as PLANNED / NOT_CONFIGURED with their seven gates — nothing is faked as connected. CIRCUITS carries the sponsored-discovery lifecycle (draft \u2192 pending approval \u2192 approved \u2192 active \u2192 paused/ended/rejected) with per-route staff gates, a budget kill switch, and idempotent Service OS bridge events; sponsored candidates are always labelled and organic ranking is never touched by ad spend; performance reporting stays NOT_CONFIGURED until a real connector is authorized. TURBO Everywhere partners onboard staff-side with keys shown once and stored hashed only, status PENDING_DOMAIN_VERIFICATION. Leads are consent-aware (refused without explicit consent) and hand off to Service OS, which owns CRM, booking and dispatch.',
    access: 'Public: connectors list, search, answer, sponsored decision, consent-gated lead intake. Staff roles (Platform Admin, Company Owner, Company Admin) per-route: partners, campaigns, events, kill switch, audit.',
    accessLabel: 'MIXED — PUBLIC + STAFF API',
    accessRoles: ['PLATFORM_ADMIN', 'COMPANY_OWNER', 'COMPANY_ADMIN'],
    actions: ['Read the connector hub with true NOT_CONFIGURED states and gates', 'Ask the existing Turbo AI engine through /turbo-ai/answer', 'Run CIRCUITS campaigns through approval-gated lifecycle with the kill switch', 'Onboard TURBO Everywhere partners (key shown once, hash stored)', 'Send consent-aware leads into Service OS'],
    related: ['ai-search-manager', 'applianceman', 'navigator'],
    keywords: ['turbo ai', 'circuits', 'super search', 'turbo everywhere', 'sponsored', 'connector hub', 'partners', 'leads', 'area 162', 'pt-834'],
  },
  {
    id: 'consent-registry',
    name: 'Consent Registry (Area 173)',
    group: 'Command & Consoles',
    location: 'Service OS API — topspeedserviceos.com/api/v1/consent/*',
    url: '/api/v1/consent/summary',
    purpose: 'The consent-evidence layer from the Owner Service OS Codex package, integrated additively into the existing Service OS (PT-837, approval APR-20261228-001; Pepper-authored from his package, read as specification only, never executed). One current record per person and consent type (marketing SMS/email, data sharing, recording, photo use, service messages): a grant requires evidence — where it was captured and what the person agreed to — or it is refused 422; revocation is always available to the subject, flips the record to REVOKED, and never deletes the evidence trail. Every grant and revocation also lands on the durable platform event feed. Absence of a record is never treated as consent. No parallel platform and no duplicate CRM: this is a module of the one Service OS.',
    access: 'Public: grant and revoke (evidence-gated). Staff roles (Platform Admin, Company Owner, Company Admin) per-route: status, per-subject records, summary.',
    accessLabel: 'MIXED — PUBLIC + STAFF API',
    accessRoles: ['PLATFORM_ADMIN', 'COMPANY_OWNER', 'COMPANY_ADMIN'],
    actions: ['Record a consent grant with its evidence (source + statement or reference)', 'Revoke a consent and keep the evidence trail', 'Check one person + type consent status as staff', 'Read the registry summary (counts by type and status)'],
    related: ['turbo-ai-circuits', 'navigator'],
    keywords: ['consent', 'registry', 'evidence', 'revocation', 'privacy', 'opt-in', 'opt-out', 'area 173', 'pt-837'],
  },
  {
    id: 'ai-gateway',
    name: 'AI Gateway — Service OS Intelligence Integration (Area 174)',
    group: 'Command & Consoles',
    location: 'Service OS API — topspeedserviceos.com/api/v1/ai-gateway/*',
    url: '/api/v1/ai-gateway/health',
    purpose: 'The Intelligence Integration layer (PT-855, Pepper-authored from the Owner Integration Blueprint v1, merged into the Service OS under APR-20261228-013 and deployed under APR-20261228-018/019): eight governed AI engines (Turbo, Book, Speedy Guide, Infodex, Marketing, Sales, Operations, Analytics) behind one gateway, assigned to ChatGPT/OpenAI through the Responses API with the model from OPENAI_MODEL (default gpt-4o, the Owner upgrade of 2026-12-28) and the key server-side only. The gateway is the general customer-relations manager layer: the customer-relations policy is prepended to every engine, and system updates run through the action policy — safe reversible drafts execute at once; consequential actions (booking confirm, campaign launch, ad spend, refunds, price commitments, bulk outreach, data exports, contracts, funds) become PENDING approvals that only the decider tiers may decide (Owner/Manager/Operations/Staff per APR-20261228-012, mapped from the OS session roles; customers never decide). Identity is the OS session — the standalone package header shim did not carry over. The five engine adapters (booking, CRM, dispatch, marketing, analytics) read NOT_CONFIGURED: executed actions land on the durable platform event feed as local ledger entries and are labelled external false, never presented as live integrations. Working state is the Consent Registry pattern (in-memory store + durable event-feed write-through). Without a server key the provider reports OPENAI_NOT_CONFIGURED and answers are labelled MOCK.',
    access: 'Staff roles per-route (Platform Admin, Company Owner, Company Admin, Dispatcher): engines, ask, actions, approvals, events, summary. Health summary is public (status only). No customer access.',
    accessLabel: 'STAFF API (+ PUBLIC HEALTH)',
    accessRoles: ['PLATFORM_ADMIN', 'COMPANY_OWNER', 'COMPANY_ADMIN', 'DISPATCHER'],
    actions: ['See the eight engines with their responsibilities and boundaries', 'Ask an engine through the governed chat endpoint (conversation recorded)', 'Run an AUTO action (drafts and requests) or file a consequential action as a pending approval', 'Decide a pending approval (decider tiers only) — an approved action executes and lands on the event feed', 'Ingest an integration event (idempotent by event id)', 'Read the gateway summary (conversations, approvals by status, provider and adapter states)'],
    related: ['consent-registry', 'navigator'],
    keywords: ['ai gateway', 'chatgpt', 'openai', 'intelligence integration', 'engines', 'approvals', 'governed actions', 'customer relations', 'area 174', 'pt-855'],
  },
  {
    id: 'intelligence-network',
    name: 'Intelligence Network + Dispatcher Board (Area 175)',
    group: 'Command & Consoles',
    location: 'Service OS API — topspeedserviceos.com/api/v1/intelligence/*',
    url: '/api/v1/intelligence/health',
    purpose: 'The Top Speed Intelligence Network (PT-848, Pepper-authored from the Owner Intelligence Network blueprints, merged into the Service OS under APR-20261228-025 and deployed under APR-20261228-018/019/024), with the Dispatcher Board (PT-856) riding the same merge. INFODEX knowledge core: the starter index (manufacturers, appliance brands, devices, device models, parts, compatibility records PENDING by design, manuals, the FIRST_PARTY VERIFIED service catalog with the locked price facts) as the working store, with every governed action written through to the durable platform event feed. Thirteen evidence-first intelligence cards (business, revenue, customer, sales, marketing, SEO, dispatch, technician, inventory, financial, competitor, knowledge, executive): facts, estimates and unknowns stay separate, a number may appear in facts only if it traces to the context snapshot or the locked-facts list, and anything without a readable source is reported UNAVAILABLE, never zero — revenue and financial figures stay UNAVAILABLE while QuickBooks is built dark. Governed agent tools in three tiers mapped from the OS session (Owner = MASTER, Manager = MANAGER, Dispatcher = STAFF): READ tools run, ACTION tools create drafts only (a booking draft never confirms — the Service OS confirms), OWNER-tier tools (campaign launch, refunds) never execute from this layer and answer CONNECTOR_NOT_CONFIGURED. The Dispatcher Board reads the live OS booking store in the same process: totals, counts by status, assignments and the current board. Connection registry: 12 systems with honest states (Service OS, INFODEX, AI Gateway and Super Fly connected in-process; Nearby Local bridge receiver live pending the owner secret; the standalone systems marked STANDALONE as they deploy in the PT-776 queue; Appendix One LOCAL_BY_OWNER_ORDER, never on the OS). Providers Marcone and PartsTown are NOT_CONFIGURED. Maps are Mapbox (Ramone order 2026-12-28): geocoding and driving directions run server-side with the token from the server env, and the provider state is read live. Payments are Stripe (Ramone order 2026-12-28): the provider state is read live from the OS Stripe service, and charges and refunds execute only through the OS payments routes and the governed approval flow — never directly from this layer. OpenAI presence is reported by env-key presence only.',
    access: 'Staff roles per-route (Platform Admin, Company Owner, Company Admin, Dispatcher): connections, catalog, search, insights, recommendations, predict, tools, dispatcher board, summary. Health summary is public (status only). No customer access.',
    accessLabel: 'STAFF API (+ PUBLIC HEALTH)',
    accessRoles: ['PLATFORM_ADMIN', 'COMPANY_OWNER', 'COMPANY_ADMIN', 'DISPATCHER'],
    actions: ['Read the 12-system connection registry and provider states', 'Search INFODEX (queries recorded; sponsored results labelled)', 'Read the thirteen intelligence cards with their evidence and unknowns', 'Read prioritized recommendations and the demand forecast (UNKNOWN until two days of search data exist)', 'Run a governed agent tool at your tier (drafts only; OWNER tier never executes here)', 'Open the Dispatcher Board: live booking totals, status counts, assignments and today\u2019s board'],
    related: ['ai-gateway', 'consent-registry', 'navigator'],
    keywords: ['intelligence network', 'infodex', 'dispatcher board', 'dispatch', 'agent tools', 'evidence', 'insights', 'recommendations', 'forecast', 'area 175', 'pt-848', 'pt-856'],
  },
  {
    id: 'media-os',
    name: 'Top Speed Media OS (Area 176)',
    group: 'Marketing, Media & Ads',
    location: 'Service OS API — topspeedserviceos.com/api/v1/media-os-complete/*',
    url: '/api/v1/media-os-complete/health',
    purpose: 'The Top Speed Media OS (PT-861, Pepper-authored from the Master Blueprint + Complete Blueprint; core approved APR-20261228-021, COMPLETE upgrade APR-20261228-023, deployed onto the Service OS ahead of the PT-776 queue under APR-20261228-028) running inside the Service OS under the /media-os-complete prefix — beside, never over, the Phase 1 Media OS API (2026-11-13 blueprint) that already serves /media-os/* for the /media console on the in-memory working store with appendEvent write-through. Fly Media Cloud registry: sixteen registered films (FLY-VID ids — the seven originals plus the nine PT-860 films), four channels, playlists, screens and distribution jobs, with the Rights engine enforcing takedowns (a taken-down asset leaves the stream and refuses distribution). Super Fly player config and stream descriptors. Pulse Stream ad decisioning: placement and publisher-site verification, campaign status/schedule/budget/frequency/consent gates, approved-creative requirement, house demand serving with every fill labelled Advertisement, and external demand (Google Ad Manager, External Providers A/B/C) honestly NOT_CONFIGURED. Event tracking deduplicates by event id, flags velocity abuse, and accrues spend and the publisher revenue split ONLY on verified impressions. The ad server runs advertisers, campaigns (a campaign cannot go ACTIVE without an APPROVED creative), creative review, placements, and publisher site verification by token. The COMPLETE layer adds the universal content registry (FLY-CNT ids) with the editorial lifecycle DRAFT to IN_REVIEW to APPROVED to PUBLISHED, corrections and versioning, and archive; approval enforces the five-flag checklist, NEWS separation of duties (approver differs from author), sponsored-disclosure and rights-CLEARED gates at both approval and distribution; the twelve-brand registry with distribution enabled only for the eight owned Top Speed family brands (FreshRoute, LinkAI, Nearby Local and SalonExpress stay DISABLED — no automatic distribution to unrelated brands); syndication with idempotency keys and receipts; publications (SpeedPress), creators, newsletters (Top Speed Insider), brand feeds in the section-25 card schema, KPI counts (registry facts, never estimates) and a full audit log whose actor is the OS session.',
    access: 'Staff roles per-route (Platform Admin, Company Owner, Company Admin, Dispatcher) for every registry, decisioning, ad-server and content route. Health is public (status only). No customer access.',
    accessLabel: 'STAFF API (+ PUBLIC HEALTH)',
    accessRoles: ['PLATFORM_ADMIN', 'COMPANY_OWNER', 'COMPANY_ADMIN', 'DISPATCHER'],
    actions: ['Read the media health: provider states and the registry summary', 'Register, search and take down media assets (FLY-VID registry) and manage channels, playlists and screens', 'Run a Pulse ad decision or record a tracking event (verified impressions accrue spend and publisher share)', 'Manage advertisers, campaigns, creative review and placements; verify a publisher site by its token', 'Run the content lifecycle: create, submit for review, approve against the checklist gates, publish, derive, correct and archive', 'Distribute approved content to distribution-enabled brands (idempotent, receipted) and read brand feeds, KPIs, the audit log and the platform overview'],
    related: ['intelligence-network', 'ai-gateway', 'navigator'],
    keywords: ['media os', 'super fly stream', 'fly video', 'pulse stream', 'ad server', 'fly vid', 'content registry', 'syndication', 'brands', 'speedpress', 'area 176', 'pt-861'],
  },
  {
    id: 'spider-web-ad-networks',
    name: 'Spider Web Ad Networks (Area 177)',
    group: 'Marketing, Media & Ads',
    location: 'Service OS API — topspeedserviceos.com/api/v1/spider-web/* + /api/v1/spider-web-hooks/*',
    url: '/api/v1/spider-web/health',
    purpose: 'The Spider Web Ad Networks (PT-893, Ramone directives 2026-12-30: "Now all these ads systems must have connectors for other providers and partners integrations on their platforms and on service OS" + the name Spider Web Ad Networks + "It covers all ad systems and platforms" + "Including flywheel ai advertising and advertising services"): the connector layer that ties every Top Speed ad system to other providers and partners, on each system\'s own platform and on the Service OS. Seven systems are registered — Super Fly AdStream (Google Ads system), Ad Visuals (incl. Ad Updates), PulseStream X, Low Fly Stream, Retargeting Ad OS (Rebook AI + Rebuy AI), Flywheel AI Advertising, and Advertising Services (PT-864) — each with its provider/partner connectors, its true state, and the exact gate on anything not connected (Google Ads developer token + OAuth, Zillow/Realtor/AccuWeather accounts, PulseStream keys + database, Low Fly partner agreements, Retargeting Google/Meta adapters + hosting, the Flywheel PT-803 repo, the PT-864 deployment word). The registry also registers every platform Top Speed ads run on (flagship, satellite doors, .net, partner websites, the shop, Pepper Lists, the apps, the standalone Retargeting/Flywheel/Advertising Services platforms, the PT-832 pair) and names each coverage gap with its gate instead of narrowing coverage. Per system, credentialed event + creative/campaign intake and HMAC-signed webhooks follow the estate pattern (scoped credentials that fail closed at 503 until set in the API environment, idempotent ingestion, durable event records). NO MIXING (Ramone, 2026-12-30: "Never mix ads systems unless authorized"): each connector serves its own system only; intake is recorded for staff review and never publishes, launches, or spends. Health is public (counts only); the registry and per-system connector detail are staff-only.',
    access: 'Staff roles for the registry and per-system connector detail. Health is public (status counts only). Intake and webhook endpoints answer only to that system\'s own scoped credential or signature — never to a session.',
    accessLabel: 'STAFF API (+ PUBLIC HEALTH)',
    accessRoles: ['PLATFORM_ADMIN', 'COMPANY_OWNER', 'COMPANY_ADMIN', 'DISPATCHER'],
    actions: ['Read the Spider Web health: system, connector, platform and named-gap counts', 'Read the full connector registry: every system, every provider/partner connector with its true state and exact gate', 'Read one system\'s connectors and its connector-layer credential state', 'See every platform Top Speed ads run on and the named gap on any surface not yet wired'],
    related: ['media-os', 'super-fly-stream', 'low-fly-stream', 'retargeting', 'intelligence-network'],
    keywords: ['spider web', 'ad networks', 'connectors', 'providers', 'partners', 'integrations', 'ad systems', 'area 177', 'pt-893'],
  },
];


/* ------------------------------- HOW-TO procedures -------------------------------
 * Steps match the audited live system. If a console changes, change the
 * steps here — the Navigator and Academy lesson 30–38 update together. */
export const SYSTEM_HOWTOS = [
  {
    id: 'issue-account',
    title: 'Issue a new account in Work Time Account Access',
    areaId: 'work-time',
    keywords: ['issue account', 'create account', 'new employee account', 'new staff account', 'add an employee', 'add employee', 'onboard', 'employee number', 'give someone access', 'new login'],
    steps: [
      'Sign in as the Master and open Work Time Account Access (/work-time-access) — the entry links are in Appliance Manager and Turbo Boss, visible to the owner session only.',
      'Choose "Create account" and pick the surface the person belongs to: Service Setter, Manager, Provider, Business, Property Manager, Commercial (Appliance Pro), Customer, Advertiser (Flywheel AI Advertising), or Flywheel Marketing Manager.',
      'Enter their name and email, and choose the password yourself (10+ characters) — it is stored scrypt-hashed and never shown or logged. The form shows the exact 2-step defaults that will apply before you issue.',
      'Employee accounts (Service Setters, Managers, Providers/Techs) are minted a permanent employee number (TS-1001, TS-1002, …) automatically — it is never reused. Customers, business, PM, advertiser and Flywheel marketing manager accounts do not get employee numbers.',
      'New staff, business, PM and advertiser accounts start UNVERIFIED, office-issued Flywheel Marketing Manager accounts start flagged unverified like providers (their code is issuable from the same console ahead of enforcement), and Layer 2 is on for every new account: issue their Speedy Verify code from the same console and hand it to them once — codes are shown once.',
      'Tell them the sign-in order: password → Speedy Verify code (theirs is required) → Layer 2 email code → in.',
    ],
    note: 'Only the Master can issue accounts here, and no second Master (COMPANY_OWNER) account can be created — the Master tier is single-holder by Rule Zero.',
  },
  {
    id: 'verify-code',
    title: 'Issue or reset a Speedy Verify code',
    areaId: 'speedy-verify',
    keywords: ['issue verify code', 'issue a code', 'reset verify code', 'speedy verify code', 'access code', 'new code', 'employee locked out', 'code not working', 'unverified account'],
    steps: [
      'Sign in as the Master and open Appliance Manager (/applianceman), then the Speedy Verify panel (sidebar → Speedy Verify).',
      'Find the account — new staff and business accounts waiting for a code are listed there as unverified.',
      'Choose Issue code. The 8-digit code is shown ONCE — give it to the account holder right away; it is stored hashed and cannot be viewed again.',
      'To fix a lost or shared code, choose Reset in the same panel: the old code dies and a new one is shown once.',
      'To cut access immediately, choose Revoke — sign-in is denied from that moment.',
      'The holder enters the code at sign-in after their password (before the Layer 2 email code). Five wrong tries lock code entry for 15 minutes.',
    ],
    note: 'Master only. The Master account itself can never be locked out or revoked.',
  },
  {
    id: 'booking-flow',
    title: 'How a booking flows, end to end',
    areaId: 'book-os',
    keywords: ['booking flow', 'how bookings work', 'booking end to end', 'setter queue', 'lead flow', 'dispatch a job', 'assign a job', 'new booking', 'where do bookings go'],
    steps: [
      'The customer books: the classic web form leads on every surface (/book, .net, the portals); Speedy chat is the second path and only sends after summarizing the details and getting the customer\'s tap to confirm.',
      'The booking lands in the Service Setters queue in Book OS (/book-os) as PENDING_DISPATCH. Bookings from the newer cities land as AREA_REVIEW for a setter to confirm — the matcher still auto-matches the original 12 cities.',
      'A Service Setter reviews the request in Book OS — details, area, window — and assigns it. There is no auto-dispatch: every lead goes through a setter.',
      'The job moves on the Dispatch Dashboard (/dispatch-dashboard); the assigned provider works it in Speedy Pro (offers, status, completion).',
      'The customer follows along at /track (Track My Tech) with the booking reference + their phone.',
      'Money on a residential job: $99 diagnostic collected at booking, credited toward an approved repair; repair labor is $210 flat, installation priced in the written quote, parts at written quote — no work without an approved written quote.',
    ],
    note: 'Dryer-vent cleaning is never booked as a Top Speed service — route it to Cleanout Vents at 844-460-7038.',
  },
  {
    id: 'approve-house-ad',
    title: 'Approve the house ad in Ad Studio',
    areaId: 'ad-studio',
    keywords: ['approve ad', 'approve the ad', 'approve house ad', 'approve campaign', 'house campaign', 'pending approval', 'flywheel banner not showing', 'banner is empty', 'ad approval'],
    steps: [
      'Open Ad Studio (/ad-studio) signed in as the Master — campaign approval is owner-only.',
      'Find the house campaign "Refrigerator Repair — Speedy Booking Launch" in PENDING_APPROVAL.',
      'Review the creative and copy against the rules (no invented reviews or ratings, no $99 outside residential repair, no vent prices, no phone numbers in ad text).',
      'Approve it: the campaign moves to ACTIVE.',
      'The Flywheel mini banner starts rendering on the customer surfaces — before approval the banner renders nothing, which is expected, not a bug.',
    ],
    note: 'Staff can build and submit campaigns (DRAFT → PENDING_APPROVAL); only the owner can approve (PENDING_APPROVAL → ACTIVE).',
  },
  {
    id: 'payment-status',
    title: 'Check whether payments are live (Stripe status)',
    areaId: 'payments',
    keywords: ['payment status', 'are payments live', 'stripe status', 'check payments', 'payments configured', 'diagnostic payment', 'payouts', 'webhook status'],
    steps: [
      'Fastest check: open the live status — GET https://top-speed-service-os.vercel.app/api/v1/payments/status.',
      'Read the three fields: configured (card payments live), webhookConfigured (booking payments confirm automatically), diagnosticAmountCents (9900 = the $99 diagnostic).',
      'For the money picture inside the platform, open Finance OS (/finance).',
      'Payouts are separate: they are managed in the Stripe dashboard (dashboard.stripe.com → Settings → Payouts). If no bank account is on file there, payouts stay disabled even though payments are live — adding the bank account is the owner\'s step in Stripe.',
    ],
    note: 'Payments being live and payouts being enabled are two different states — check both before telling anyone "Stripe is done."',
  },
  {
    id: 'email-thread',
    title: 'Find a customer\'s email thread in the Email Manager',
    areaId: 'email-manager',
    keywords: ['find email', 'customer email', 'email thread', 'email manager', 'search email', 'find a customer email', 'forwarded email', 'where is the email', 'inbox'],
    steps: [
      'Open Book OS (/book-os) and scroll to the "Email Manager — Inbox" panel.',
      'Pick the mailbox filter that matches where the mail was sent: Forwarded service@ inbox (everything sent to service@topspeedappliance.net), service@topspeedserviceos.com, or booking@topspeedserviceos.com.',
      'Open the thread from the inbox list. Mail from a known customer is already filed onto their CRM record — the same thread is visible from the customer\'s page in the CRM (/crm).',
      'Reply from inside the thread when you are ready: a human always clicks send — replies go out through Resend from the address the mail was sent to.',
      'Unmatched mail is never dropped: it waits in the inbox until it is filed.',
    ],
    note: 'Receiving is proven end to end (service@ Gmail forwards a copy of every email into this inbox). If expected mail is missing, check the Resend dashboard for delivery before assuming the console lost it.',
  },
  {
    id: 'publish-marketing-page',
    title: 'Publish a Marketing OS page',
    areaId: 'page-studio',
    keywords: ['publish a page', 'publish page', 'marketing os page', 'create landing page', 'page studio', 'new landing page', 'publish landing page'],
    steps: [
      'Open Page Studio (/marketing-os/studio) from the Marketing OS hub.',
      'Build the page from the taxonomy — city, brand, service, symptom. The taxonomy is fixed (15 cities, 14 brands, 11 services, 7 symptoms); pages are assembled from it, not free-typed.',
      'Save the draft, then review it like a customer: right city, right service, honest claims only (no invented reviews, no $99 outside residential repair, no vent prices).',
      'Publish from the Studio.',
      'Verify the page live in a browser, then watch it in the SEO dashboard (/marketing-os/seo) as search data comes in.',
    ],
    note: 'The published set today is 170 landing pages across 65 tri-county cities — say "170 landing pages" and "104 cities", never "131 cities".',
  },
  {
    id: 'moderate-review',
    title: 'Moderate a Pepper Lists review',
    areaId: 'review-moderation',
    keywords: ['moderate review', 'moderate a review', 'review moderation', 'pending review', 'hide a review', 'publish a review', 'office reply', 'bad review', 'low rating review'],
    steps: [
      'Open Book OS (/book-os) and find the Pepper Lists reviews moderation panel — the staff lane of the Reviews wall.',
      'Work the queue: it defaults to PENDING and escalated reviews (positive reviews publish on their own; flagged or low-rating reviews wait here).',
      'Read the review and any media, then choose: Publish (it joins the public wall), Hide (it leaves the wall), or Reply — the office reply shows to the customer as "Top Speed Appliance — Office".',
      'Speedy\'s automatic reply is already on the thread; the office reply is the human voice on top of it.',
    ],
    note: 'Provider ratings come only from real reviews of real completed jobs — never edit, seed, or invent a rating.',
  },
  {
    id: 'order-part',
    title: 'Order a part through Parts Supply OS',
    areaId: 'parts',
    keywords: ['order a part', 'order parts', 'buy a part', 'parts order', 'plus ai', 'appliance plus', 'fitment', 'find a part', 'part number'],
    steps: [
      'Open Parts Supply OS (/parts) and go to the featured partner section — Appliance Plus Parts Supply.',
      'Choose the door that fits: "Shop the Store" for the catalog, "Ask PLUS AI" for fitment help, or "Pro Shopping" for trade accounts — each opens the partner platform on the right tab.',
      'Check fitment before ordering: a part counts as "verified" fit only when it comes from the partner\'s stored compatibility records. An AI suggestion by itself is a suggestion until it is confirmed against those records.',
      'Place the order in the partner platform. Note: partner checkout currently records demo orders — live payments start when the partner\'s own Stripe is connected, so confirm any real purchase path with the office before relying on it.',
    ],
    note: 'Appliance Plus Parts Supply is the parts distributor partner. Appliance Plus Air, LLC is a different, separate company — never mix them.',
  },
  {
    id: 'speedy-fallback',
    title: 'Speedy is answering from fallback — what it means and the fix',
    areaId: 'speedy',
    keywords: ['speedy fallback', 'knowledge fallback', 'speedy down', 'speedy not working', 'speedy ai down', 'answeredby fallback', 'openai credit', 'speedy live ai', 'why is speedy'],
    steps: [
      'Confirm the state: open GET /api/v1/speedy/status — and any chat answer shows answeredBy: "knowledge-fallback" instead of "ai".',
      'Understand what still works: Speedy keeps answering from its 82-entry knowledge base (site, glossary, industry) — questions get grounded answers. What does NOT work on fallback: live AI chat quality, photo diagnosis, plate reads, and chat bookings (the summary card cannot appear, so no chat booking can be sent — point customers to the web form or 844-460-7038).',
      'Know the current cause before escalating: the API key is fresh and valid, but the OpenAI account balance is $0.00 with no payment method — OpenAI refuses calls at zero credit regardless of the key.',
      'The fix is one owner step, outside the platform: at platform.openai.com → Billing, add a payment method and buy credit.',
      'No deploy or code change is needed: once credit lands, Speedy flips to live AI on its own. Verify with a test chat — answeredBy should read "ai".',
    ],
    note: 'Never tell a customer Speedy is "broken" — on fallback it still answers; and never invent a restoration time.',
  },
  {
    id: 'weekly-rank-check',
    title: 'Run the weekly city rank check',
    areaId: 'rank-tracker',
    keywords: ['rank check','weekly rank','city ranking','pack position','organic position','rank tracker','where do we rank'],
    steps: [
      'Open the City Rank Tracker (/rank-tracker) and note which city/engine rows are not yet checked or stale.',
      'In the rank-tracker workspace run: python3 scripts/rank_tracker.py due — it lists every city/engine/query never checked or last checked over 7 days ago.',
      'For each due row, search the exact query signed out (clean profile), location set to that city. Check the map pack first, then organic results to a recorded depth (20 standard).',
      'Record only what you actually see with scripts/rank_tracker.py add: pack/organic position only when Top Speed appears, competitor names seen, and the source. Absent means record not-found — never estimate a rank.',
      'Rebuild the console (scripts/build_console.py), validate (rank_tracker.py validate), push, live-verify /rank-tracker, and report movement: pack top-3 count, organic #1 count, per city.',
    ],
    note: 'No SERP scraping — it breaks engine terms and returns bot-skewed data. GBP verification, Bing PIN and Apple claim are Owner-only gates; until they clear, pack positions stay honestly absent.',
  },
];

/* ------------------------- derived Navigator entries ------------------------- */

const AREA_BY_ID = new Map(SYSTEM_MAP_AREAS.map((area) => [area.id, area]));

export function areaAnswer(area) {
  const lines = [
    `${area.name} — ${area.purpose}`,
    `Where: ${area.location} (${area.url})`,
    `Who can use it: ${area.access}.`,
  ];
  if (area.actions?.length) lines.push(`Key actions: ${area.actions.join('; ')}.`);
  return lines.join('\n');
}

export function howtoAnswer(howto) {
  const area = AREA_BY_ID.get(howto.areaId);
  const lines = [`${howto.title}:`];
  howto.steps.forEach((step, i) => lines.push(`${i + 1}. ${step}`));
  if (howto.note) lines.push(howto.note);
  if (area) lines.push(`Where: ${area.location} (${area.url})`);
  return lines.join('\n');
}

/**
 * Knowledge entries in the exact shape the shared retrieval scorer
 * (knowledge/index.js searchEntries) ranks: { id, topic, keywords,
 * answer, link }. Areas answer "where is X?"; how-tos answer
 * "how do I Y?" — one pool, ranked together.
 */
export function navigatorEntries() {
  const areas = SYSTEM_MAP_AREAS.map((area) => ({
    id: `area-${area.id}`,
    kind: 'area',
    areaId: area.id,
    topic: area.name,
    keywords: [area.name, ...(area.keywords || [])],
    answer: areaAnswer(area),
    link: area.url,
    linkName: area.name,
  }));
  const howtos = SYSTEM_HOWTOS.map((howto) => {
    const area = AREA_BY_ID.get(howto.areaId);
    return {
      id: `howto-${howto.id}`,
      kind: 'howto',
      areaId: howto.areaId,
      topic: howto.title,
      keywords: [howto.title, ...(howto.keywords || []), ...(area ? [area.name] : [])],
      answer: howtoAnswer(howto),
      link: area ? area.url : null,
      linkName: area ? area.name : null,
    };
  });
  return [...areas, ...howtos];
}


/* Database / API records links (the Owner, 2026-12-14 "Create links to
 * databases. Module cards link to their database/API records, honest
 * gated."). Every URL below was probed live signed-out on 2026-12-14
 * and its gate label states exactly what it returned: staff endpoints
 * 401 signed out (records load in the Navigator with the staff
 * session token — never in the public Portal projection), public
 * reads 200, unconfigured platform databases 503 not_configured.
 * Areas with no records endpoint (the 8 external dashboards) carry
 * no entry — no invented records, no fake counts. */
export const AREA_RECORDS = {
  "appliance-express": [
    {
      "label": "Appliance Express directory records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/appliance-express",
      "gate": "Live \u2014 public read (200)"
    },
    {
      "label": "Appliance Express health records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/appliance-express/health",
      "gate": "Live \u2014 public read (200)"
    }
  ],
  "applianceman": [
    {
      "label": "Navigator Map records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/navigator/map",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Gateway Services records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/gateway/services",
      "gate": "Live \u2014 public read (200)"
    }
  ],
  "ai-search-manager": [
    {
      "label": "Ai Search Corpus records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/ai-search/corpus",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Ai Search Activity records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/ai-search/activity",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "ai-calendar": [
    {
      "label": "Ai Calendar Week records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/ai-calendar/week",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "wave-platform": [
    {
      "label": "Wave Platform Companies records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/wave-platform/companies",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "integrations": [
    {
      "label": "Integrations Registry records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/integrations/registry",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "call-center": [
    {
      "label": "Call Center Tracking records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/call-center/tracking",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "lead-center": [
    {
      "label": "Lead Center Board records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/lead-center/board",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "wave-ops": [
    {
      "label": "Wave Ops Dashboard records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/wave-ops/dashboard",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "communications": [
    {
      "label": "Communications Registry records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/communications/registry",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "campaigns": [
    {
      "label": "Campaign Engine Campaigns records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/campaign-engine/campaigns",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Campaign Engine Batches records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/campaign-engine/batches",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "direct": [
    {
      "label": "Direct Contacts records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/direct/contacts",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Direct Campaigns records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/direct/campaigns",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Direct Audit records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/direct/audit",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "geosearch": [
    {
      "label": "Geosearch Territories records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/geosearch/territories",
      "gate": "Live \u2014 public read (200)"
    }
  ],
  "ad-network": [
    {
      "label": "Ad Network Console records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/ad-network/console",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "fly-network": [
    {
      "label": "Fly Records records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/fly/records",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Fly Registry records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/fly/registry",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "everywhere": [
    {
      "label": "Everywhere Records records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/everywhere/records",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Everywhere Campaigns records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/everywhere/campaigns",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Everywhere Partners records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/everywhere/partners",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "pulsestreet": [
    {
      "label": "Pulsestreet Campaigns records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/pulsestreet/campaigns",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Pulsestreet Devices records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/pulsestreet/devices",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Pulsestreet Channels records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/pulsestreet/channels",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "top-speed-360-care": [
    {
      "label": "Care360 Memberships records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/care360/memberships",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Care360 Catalog records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/care360/catalog",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "laundromat-division": [
    {
      "label": "Laundry Orders records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/laundry/orders",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "bookpos": [
    {
      "label": "Bookpos Terminals records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/bookpos/terminals",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Bookpos Partners records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/bookpos/partners",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Bookpos Audit records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/bookpos/audit",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "booknex": [
    {
      "label": "Booknex Console records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/booknex/console",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "sensor-network": [
    {
      "label": "Sensor Devices records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/sensor/devices",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Sensor Readings records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/sensor/readings",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "discovery-os": [
    {
      "label": "Discovery Requests records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/discovery/requests",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Discovery Modules records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/discovery/modules",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "intelligence": [
    {
      "label": "Intelligence Hq Events records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/intelligence-hq/events",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Intelligence Hq Properties records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/intelligence-hq/properties",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "recovery": [
    {
      "label": "Recovery Board records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/recovery/board",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "ads-super-system": [
    {
      "label": "Ads Super System Registry records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/ads-super-system/registry",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Ads Super System Connectors records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/ads-super-system/connectors",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "os-directory": [
    {
      "label": "Os Directory records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/os-directory",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "turbo-boss": [
    {
      "label": "Management Reports records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/management/reports",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "oversight": [
    {
      "label": "Management Reports Summary records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/management/reports/summary",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "manager": [
    {
      "label": "Bookos Dispatch Board records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/bookos/dispatch-board",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "book-os": [
    {
      "label": "Bookings records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/bookings",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Bookos Customers records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/bookos/customers",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "email-manager": [
    {
      "label": "Bookos Inbox records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/bookos/inbox",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "link-center": [
    {
      "label": "Link Center Log records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/link-center/log",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "dispatch-dashboard": [
    {
      "label": "Bookos Dispatch Board records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/bookos/dispatch-board",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Bookos Capacity records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/bookos/capacity",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "setter-exception-queue": [
    {
      "label": "Bookos Exceptions records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/bookos/exceptions",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "setter-recovery-queues": [
    {
      "label": "Bookos Recovery Queues records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/bookos/recovery-queues",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "dispatch-capacity": [
    {
      "label": "Bookos Capacity records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/bookos/capacity",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "service-setters": [
    {
      "label": "Bookos Setter Queue records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/bookos/setter-queue",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "crm": [
    {
      "label": "Crm Customers records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/crm/customers",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Crm Pipeline records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/crm/pipeline",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "chats": [
    {
      "label": "Chats Sessions records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/chats/sessions",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "notifications": [
    {
      "label": "Notifications Summary records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/notifications/summary",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "track-console": [
    {
      "label": "Tracking Console records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/tracking/console",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "pro-booking": [
    {
      "label": "Bookings records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/bookings",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "work-time": [
    {
      "label": "Access Control Accounts records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/access-control/accounts",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "speedy-verify": [
    {
      "label": "Access Control Accounts records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/access-control/accounts",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "layer2": [
    {
      "label": "Auth Layer2 Status records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/auth/layer2/status",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "multi-account-sessions": [
    {
      "label": "Auth Sessions records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/auth/sessions",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "navigator": [
    {
      "label": "Navigator Map records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/navigator/map",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "workstation-x": [
    {
      "label": "Platform Surfaces records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/platform/surfaces",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "pepper-console": [
    {
      "label": "Pepper Console Reports records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/pepper-console/reports",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Pepper Ops Tasks records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/pepper-ops/tasks",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "platform-interconnect": [
    {
      "label": "Interconnect Registry records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/interconnect/registry",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "innovation-os": [
    {
      "label": "Os Directory records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/os-directory",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "finance": [
    {
      "label": "Finance Overview records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/finance/overview",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "payments": [
    {
      "label": "Payments Status records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/payments/status",
      "gate": "Live \u2014 public read (200)"
    }
  ],
  "sales-os": [
    {
      "label": "Sales Os Orders records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/sales-os/orders",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Sales Os Products records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/sales-os/products",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "wave-growth": [
    {
      "label": "Wave Growth Sales records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/wave-growth/sales",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "os-updates": [
    {
      "label": "Os Updates Platforms records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/os-updates/platforms",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Os Updates Cycles records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/os-updates/cycles",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "marketing-os": [
    {
      "label": "Marketing Os Admin Pages records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/marketing-os/admin/pages",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "local-os": [
    {
      "label": "Marketing Os Seo Pages records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/marketing-os/seo/pages",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "speed-local": [
    {
      "label": "Marketing Os Seo Queries records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/marketing-os/seo/queries",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "page-studio": [
    {
      "label": "Marketing Os Pages records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/marketing-os/pages",
      "gate": "Live \u2014 public read (200)"
    }
  ],
  "seo-dashboard": [
    {
      "label": "Marketing Os Seo Overview records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/marketing-os/seo/overview",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "google-accounts": [
    {
      "label": "Marketing Os Google Accounts records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/marketing-os/google-accounts",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "ad-studio": [
    {
      "label": "Ad Studio Campaigns records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/ad-studio/campaigns",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Ad Studio Creative Library records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/ad-studio/creative-library",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "facebook-os": [
    {
      "label": "Facebook Os Summary records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/facebook-os/summary",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Facebook Os Feed records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/facebook-os/feed",
      "gate": "Live \u2014 public read (200)"
    }
  ],
  "streaming-ads": [
    {
      "label": "Ads Os Stream records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/ads-os/stream",
      "gate": "Live \u2014 public read (200)"
    }
  ],
  "top-speed-ads": [
    {
      "label": "Ad Studio Campaigns records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/ad-studio/campaigns",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "ads-streaming": [
    {
      "label": "Ads Os Stream records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/ads-os/stream",
      "gate": "Live \u2014 public read (200)"
    }
  ],
  "adstream-providers": [
    {
      "label": "Ad Studio Providers records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/ad-studio/providers",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "insights": [
    {
      "label": "Insights Overview records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/insights/overview",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "flywheel": [
    {
      "label": "Flywheel Metrics records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/flywheel/metrics",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Flywheel Reviews records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/flywheel/reviews",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "media-os": [
    {
      "label": "Media Os Admin Content records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/media-os/admin/content",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Media Os Admin Assets records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/media-os/admin/assets",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "publish-center": [
    {
      "label": "Publishing Items records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/publishing/items",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Publishing Channels records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/publishing/channels",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "advertiser-console": [
    {
      "label": "Ad Studio My Campaigns records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/ad-studio/my-campaigns",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "advertiser-plans": [
    {
      "label": "Advertiser Plans records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/advertiser/plans",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "ad-specialist": [
    {
      "label": "Ad Studio My Overview records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/ad-studio/my-overview",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "academy": [
    {
      "label": "Academy Curriculum records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/academy/curriculum",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Academy Progress records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/academy/progress",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "pepper-lists": [
    {
      "label": "Pepper Lists Listings Public records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/pepper-lists/listings/public",
      "gate": "Live \u2014 public read (200)"
    },
    {
      "label": "Pepper Lists Catalog records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/pepper-lists/catalog",
      "gate": "Live \u2014 public read (200)"
    }
  ],
  "pepper-lists-channels": [
    {
      "label": "Pepper Lists Channels records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/pepper-lists/channels",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "review-moderation": [
    {
      "label": "Pepper Lists Reviews Admin records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/pepper-lists/reviews/admin",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "parts": [
    {
      "label": "Parts Parts records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/parts/parts",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Parts Suppliers records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/parts/suppliers",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Parts Purchase Orders records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/parts/purchase-orders",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "appliance-plus": [
    {
      "label": "Sales Os Products records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/sales-os/products",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "plus-select": [
    {
      "label": "Plus Select Inventory records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/plus-select/inventory",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "speedstock-pro": [
    {
      "label": "Speedstock Pro Catalog records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/speedstock-pro/catalog",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "referral": [
    {
      "label": "Referrals Admin Queue records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/referrals/admin/queue",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "network-site": [
    {
      "label": "Listings Providers records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/listings/providers",
      "gate": "Live \u2014 public read (200)"
    }
  ],
  "pro-tech": [
    {
      "label": "Workforce Registry records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/workforce/registry",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "appliance-pro-commercial": [
    {
      "label": "Commercial Work Orders records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/commercial/work-orders",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Commercial Accounts records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/commercial/accounts",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "speedy-pro": [
    {
      "label": "Provider Assignments records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/provider/assignments",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "tech": [
    {
      "label": "Provider Assignments records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/provider/assignments",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "tech-network": [
    {
      "label": "Provider Company records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/provider/company",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "provider-join": [
    {
      "label": "Listings Providers records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/listings/providers",
      "gate": "Live \u2014 public read (200)"
    }
  ],
  "flagship": [
    {
      "label": "Health records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/health",
      "gate": "Live \u2014 public read (200)"
    }
  ],
  "book": [
    {
      "label": "Bookos Slots records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/bookos/slots",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "customer-app": [
    {
      "label": "Connect Summary records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/connect/summary",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "appliance-connect-site": [
    {
      "label": "Connect Appliances records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/connect/appliances",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "turbo-search-site": [
    {
      "label": "Turbo Search Status records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/turbo-search/status",
      "gate": "Live \u2014 public read (200)"
    }
  ],
  "connect-pro": [
    {
      "label": "Pm Properties records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/pm/properties",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Pm Requests records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/pm/requests",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "appliance-pro": [
    {
      "label": "Commercial Work Orders records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/commercial/work-orders",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "net-site": [
    {
      "label": "Marketing Os Seo Pages records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/marketing-os/seo/pages",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "cleanout-vents": [
    {
      "label": "Bookings records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/bookings",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "explore": [
    {
      "label": "Geo Cities records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/geo/cities",
      "gate": "Live \u2014 public read (200)"
    }
  ],
  "speedy": [
    {
      "label": "Speedy Status records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/speedy/status",
      "gate": "Live \u2014 public read (200)"
    }
  ],
  "top-speed-centers": [
    {
      "label": "Bookpos Partners records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/bookpos/partners",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "partner-network": [
    {
      "label": "Pulsestreet Partnership Prospects records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/pulsestreet/partnership/prospects",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "jobs": [
    {
      "label": "Jobs Os Applications records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/jobs-os/applications",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "jobs-os": [
    {
      "label": "Jobs Os Applications records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/jobs-os/applications",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "traffic-truth": [
    {
      "label": "Insights Overview records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/insights/overview",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "seo-command": [
    {
      "label": "Marketing Os Seo Status records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/marketing-os/seo/status",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "turbofind": [
    {
      "label": "Turbofind Console records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/turbofind/console",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "megamap-reviews": [
    {
      "label": "Megamap Reviews Console records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/megamap-reviews/console",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    },
    {
      "label": "Megamap Reviews Content records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/megamap-reviews/content",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "approval-log": [
    {
      "label": "Approval Log Entries records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/approval-log/entries",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "rank-tracker": [
    {
      "label": "Rank Tracker Entries records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/rank-tracker/entries",
      "gate": "Staff sign-in required \u2014 401 signed out; records load with your staff session"
    }
  ],
  "api-gateway": [
    {
      "label": "Gateway records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/gateway",
      "gate": "Live \u2014 public read (200)"
    },
    {
      "label": "Openapi.Json records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/openapi.json",
      "gate": "Live \u2014 public read (200)"
    },
    {
      "label": "Docs records",
      "url": "https://top-speed-service-os.vercel.app/api/v1/docs",
      "gate": "Live \u2014 public read (200)"
    }
  ],
  "appliance-plus-os": [
    {
      "label": "Catalog records",
      "url": "https://appliance-plus-app.vercel.app/api/catalog",
      "gate": "Gated \u2014 not_configured (503) until database/auth is configured; no records yet"
    },
    {
      "label": "Inventory records",
      "url": "https://appliance-plus-app.vercel.app/api/inventory",
      "gate": "Gated \u2014 not_configured (503) until database/auth is configured; no records yet"
    },
    {
      "label": "Order records",
      "url": "https://appliance-plus-app.vercel.app/api/orders",
      "gate": "Gated \u2014 not_configured (503) until database/auth is configured; no records yet"
    },
    {
      "label": "Queue records",
      "url": "https://appliance-plus-app.vercel.app/api/queues",
      "gate": "Gated \u2014 not_configured (503) until database/auth is configured; no records yet"
    }
  ],
  "livesphere": [
    {
      "label": "Product records",
      "url": "https://livesphere-bay.vercel.app/api/products",
      "gate": "Gated \u2014 not_configured (503) until database/auth is configured; no records yet"
    },
    {
      "label": "Seller records",
      "url": "https://livesphere-bay.vercel.app/api/sellers",
      "gate": "Gated \u2014 not_configured (503) until database/auth is configured; no records yet"
    },
    {
      "label": "Live session records",
      "url": "https://livesphere-bay.vercel.app/api/sessions",
      "gate": "Gated \u2014 not_configured (503) until database/auth is configured; no records yet"
    }
  ],
  "flyos-fly-stream": [
    {
      "label": "Campaign records",
      "url": "https://speed-flyers-flyos.vercel.app/api/campaigns",
      "gate": "Gated \u2014 not_configured (503) until database/auth is configured; no records yet"
    },
    {
      "label": "Partner records",
      "url": "https://speed-flyers-flyos.vercel.app/api/partners",
      "gate": "Gated \u2014 not_configured (503) until database/auth is configured; no records yet"
    },
    {
      "label": "Agent records",
      "url": "https://speed-flyers-flyos.vercel.app/api/agents",
      "gate": "Gated \u2014 not_configured (503) until database/auth is configured; no records yet"
    },
    {
      "label": "Lead records",
      "url": "https://speed-flyers-flyos.vercel.app/api/leads",
      "gate": "Gated \u2014 not_configured (503) until database/auth is configured; no records yet"
    }
  ],
  "adstream-os": [
    {
      "label": "Campaign records",
      "url": "https://top-speed-adstream-os.vercel.app/api/campaigns",
      "gate": "Gated \u2014 not_configured (503) until database/auth is configured; no records yet"
    },
    {
      "label": "Publisher records",
      "url": "https://top-speed-adstream-os.vercel.app/api/publishers",
      "gate": "Gated \u2014 not_configured (503) until database/auth is configured; no records yet"
    },
    {
      "label": "Placement records",
      "url": "https://top-speed-adstream-os.vercel.app/api/placements",
      "gate": "Gated \u2014 not_configured (503) until database/auth is configured; no records yet"
    },
    {
      "label": "Creative records",
      "url": "https://top-speed-adstream-os.vercel.app/api/creatives",
      "gate": "Gated \u2014 not_configured (503) until database/auth is configured; no records yet"
    },
    {
      "label": "Analytics records",
      "url": "https://top-speed-adstream-os.vercel.app/api/analytics",
      "gate": "Gated \u2014 not_configured (503) until database/auth is configured; no records yet"
    }
  ],
  "advertising-center": [
    {
      "label": "Campaign records",
      "url": "https://top-speed-adstream-os.vercel.app/api/campaigns",
      "gate": "Gated \u2014 not_configured (503) until database/auth is configured; no records yet"
    },
    {
      "label": "Publisher records",
      "url": "https://top-speed-adstream-os.vercel.app/api/publishers",
      "gate": "Gated \u2014 not_configured (503) until database/auth is configured; no records yet"
    }
  ],
  "speedstation": [
    {
      "label": "Station records",
      "url": "https://speedstation-os.vercel.app/api/records?module=stations",
      "gate": "Gated \u2014 not_configured (503) until database/auth is configured; no records yet"
    },
    {
      "label": "Partner records",
      "url": "https://speedstation-os.vercel.app/api/records?module=partners",
      "gate": "Gated \u2014 not_configured (503) until database/auth is configured; no records yet"
    },
    {
      "label": "Booking records",
      "url": "https://speedstation-os.vercel.app/api/bookings",
      "gate": "Gated \u2014 not_configured (503) until database/auth is configured; no records yet"
    },
    {
      "label": "Analytics records",
      "url": "https://speedstation-os.vercel.app/api/analytics",
      "gate": "Gated \u2014 not_configured (503) until database/auth is configured; no records yet"
    }
  ],
  "speed-flyers-playbook": [
    {
      "label": "Campaign records",
      "url": "https://speed-flyers-flyos.vercel.app/api/campaigns",
      "gate": "Gated \u2014 not_configured (503) until database/auth is configured; no records yet"
    },
    {
      "label": "Playbook records",
      "url": "https://speed-flyers-flyos.vercel.app/api/playbook",
      "gate": "Live \u2014 public read (200)"
    }
  ]
};

export function areaRecords(areaId) {
  return AREA_RECORDS[areaId] || [];
}

/** The directory payload for GET /navigator/map — the same source,
 *  grouped for the page. Carries no data beyond what staff already see. */
export function systemMapPayload() {
  return {
    groups: SYSTEM_MAP_GROUPS.map((name) => ({
      name,
      areas: SYSTEM_MAP_AREAS.filter((area) => area.group === name).map((area) => ({
        id: area.id,
        name: area.name,
        location: area.location,
        url: area.url,
        purpose: area.purpose,
        access: area.access,
        actions: area.actions || [],
        keywords: area.keywords || [],
        related: area.related || [],
        records: areaRecords(area.id),
      })),
    })).filter((group) => group.areas.length),
    howtos: SYSTEM_HOWTOS.map((howto) => {
      const area = AREA_BY_ID.get(howto.areaId);
      return {
        id: howto.id,
        title: howto.title,
        keywords: howto.keywords || [],
        steps: howto.steps,
        note: howto.note || null,
        areaId: howto.areaId,
        areaName: area ? area.name : null,
        url: area ? area.url : null,
      };
    }),
    counts: { areas: SYSTEM_MAP_AREAS.length, howtos: SYSTEM_HOWTOS.length },
  };
}

/* ------------------- Service OS Portal directory -------------------
 * The PUBLIC projection behind GET /navigator/directory, rendered by
 * the Service OS Portal (/portal) as its Platform Directory. The staff
 * map above stays staff-only (it carries purposes, actions and
 * how-tos); this projection ships ONLY the public-safe fields per
 * area — name, group, location, url and an access label — derived
 * from this same file, so the Portal directory can never drift from
 * the system map. The label is the area's own accessLabel where it
 * carries one (the audited CONSOLE_ACCESS mirror); otherwise it is
 * derived from the area's own access string by the conservative rules
 * in directoryAccessLabel() — the same label vocabulary, never a
 * weaker claim than the real gate. */
/* ------------------- Menu / directory audience filter -------------------
 * the Owner, 2026-12-18 (APR-20261218-004): "customers see customer
 * platforms only, staff systems only when signed in as staff." The
 * classification below is derived from this file's own fields — the
 * audited accessLabel (which mirrors CONSOLE_ACCESS in
 * apps/web/shared/access-badge.js), accessRoles, and the access string
 * read through directoryAccessLabel() — plus STAFF_CONSOLE_URLS: areas
 * whose access string documents a public-face console of a staff-run
 * system (its records, reports, section bodies or actions are
 * staff-gated). Those consoles are workstation systems with a public
 * front; in customer-facing directories they are staff-only. The
 * flagship menu (apps/web/fullpkg-shell*.js) carries the generated
 * URL set from this same classification. */
const STAFF_MENU_LABELS = new Set(['STAFF ONLY', 'MANAGER ONLY', 'OWNER ONLY']);
const STAFF_CONSOLE_URLS = new Set([
  '/interconnect-os', '/super-ads', '/media-kit', '/flystream-os',
  '/pdf-full-package', '/pulsestreet-marketing', '/ad-snippet',
  '/fly-book', '/appliance-intelligence', '/circle-flyers',
  '/two-way-marketing', '/speedboard-os', '/ad-updates-os',
  'https://speed-flyers-flyos.vercel.app',
  'https://speed-flyers-flyos.vercel.app/#playbook',
  'https://top-speed-adstream-os.vercel.app',
  'https://speedstation-os.vercel.app',
]);

/* Customer-menu exclusions (the Owner, 2026-12-18): "Add only customer
 * platforms, apps, features, options and information in both menus" —
 * "move others to workstation console." These areas' access strings read
 * public, but their true purpose is not customer content: advertiser
 * back-offices (console, plans & billing), the ad-specialist accounts,
 * the Pepper Lists seller back-office, the provider work app, developer
 * tooling (API gateway docs), the SpeedBoard and PulseStream publisher
 * systems, the display-ads library, and the account-system entries
 * (Layer 2, multi-account sessions). In customer-facing directories they
 * are staff-side; their menu home is the workstation console (Appliance Manager
 * All Platform Links + the System Navigator staff directory above). The
 * staff map and the staff directory payload are untouched. */
const CUSTOMER_MENU_EXCLUDED_IDS = new Set([
  'layer2', 'multi-account-sessions', 'ads-streaming',
  'advertiser-console', 'advertiser-plans', 'ad-specialist',
  'pepper-lists-channels', 'api-gateway', 'speedboard',
  'pulsestream', 'speedy-pro',
]);

export function isStaffOnlyArea(area) {
  if (!area) return false;
  if (area.id && CUSTOMER_MENU_EXCLUDED_IDS.has(area.id)) return true;
  if (area.accessLabel) {
    if (/^public/i.test(area.accessLabel)) return false;
    if (STAFF_MENU_LABELS.has(area.accessLabel)) return true;
  }
  if (Array.isArray(area.accessRoles) && area.accessRoles.length) return true;
  const label = directoryAccessLabel(area);
  if (label === 'STAFF ONLY' || label === 'OWNER ONLY' || label === 'STAFF & PROVIDERS') return true;
  if (area.url && STAFF_CONSOLE_URLS.has(area.url)) return true;
  return false;
}

function directoryAccessLabel(area) {
  if (area.accessLabel) return area.accessLabel;
  const access = String(area.access || '');
  if (/master only/i.test(access) || /^master\b/i.test(access)) return 'OWNER ONLY';
  if (/public application/i.test(access)) return 'PUBLIC APPLICATION';
  if (/^signed-in pepper lists sellers/i.test(access)) return 'SELLER ACCOUNT';
  if (/^all staff \+ provider/i.test(access)) return 'STAFF & PROVIDERS';
  if (/^public/i.test(access)) return 'PUBLIC';
  if (/^customers$/i.test(access.trim())) return 'CUSTOMER ACCOUNT';
  if (/business login/i.test(access)) return 'BUSINESS LOGIN';
  if (/^advertiser/i.test(access)) return 'ADVERTISER ACCOUNT';
  if (/^every account holder/i.test(access) || /^everyone who signs in/i.test(access)) return 'ALL ACCOUNTS';
  if (/^partner/i.test(access)) return 'PARTNER';
  if (/^providers/i.test(access)) return 'PROVIDERS';
  if (/staff/i.test(access)) return 'STAFF ONLY';
  return null;
}

// Portal Directory exclusions (the Owner, 2026-11-25): the PUBLIC Portal
// directory never lists the external dashboards (Vercel, GitHub,
// Stripe, the registrars, Resend, Meta Business Suite, Google), the
// payments status area, or Finance OS. They stay on the staff map
// above \u2014 the public projection simply never carries them.
const PORTAL_DIRECTORY_HIDDEN_IDS = new Set([
  'ext-vercel', 'ext-github', 'ext-stripe', 'ext-porkbun', 'ext-nsol',
  'ext-resend', 'ext-meta', 'ext-google', 'payments', 'finance',
  'advertising-center',
]);

export function portalDirectoryPayload(options) {
  const staff = Boolean(options && options.staff);
  const visible = SYSTEM_MAP_AREAS.filter((area) =>
    !PORTAL_DIRECTORY_HIDDEN_IDS.has(area.id) && (staff || !isStaffOnlyArea(area)));
  return {
    areas: visible.map((area) => ({
      id: area.id,
      name: area.name,
      group: area.group,
      location: area.location,
      url: area.url,
      accessLabel: directoryAccessLabel(area),
    })),
    counts: { areas: visible.length },
    audience: staff ? 'staff' : 'public',
  };
}

/* --------------------- Academy course (modules 30–38) ---------------------
 * "System Navigator: Know Your Platform" — generated from the SAME map
 * and how-tos above. Each lesson becomes one Media OS content record
 * (type ARTICLE, tagged training-academy + system-navigator, status
 * PUBLISHED) seeded create-only by slug via data/mediaOsSeed.js — the
 * Academy's existing content mechanism, same as modules 1–29. */
export const NAVIGATOR_LESSONS = [
  {
    module: 30, part: 'where-things-live', title: 'Where Things Live',
    teaches: 'The platform map: every console, what it is for, who can open it — and the Navigator that answers "where is…?" from this same map.',
    areaIds: ['applianceman', 'turbo-boss', 'oversight', 'manager', 'navigator', 'book-os', 'crm'],
    howtoIds: [],
  },
  {
    module: 31, part: 'bookings-and-dispatch', title: 'Bookings & Dispatch',
    teaches: 'A booking\'s road: web form first, the setter queue, dispatch, the tech in Speedy Pro, and the customer tracking it.',
    areaIds: ['book', 'book-os', 'dispatch-dashboard', 'service-setters', 'speedy-pro'],
    howtoIds: ['booking-flow'],
  },
  {
    module: 32, part: 'accounts-and-work-time-access', title: 'Accounts & Work Time Access',
    teaches: 'Issuing accounts and passwords in Work Time Account Access, employee numbers, Speedy Verify codes, and the Layer 2 step at sign-in.',
    areaIds: ['work-time', 'speedy-verify', 'layer2'],
    howtoIds: ['issue-account', 'verify-code'],
  },
  {
    module: 33, part: 'payments', title: 'Payments',
    teaches: 'Checking Stripe status, the $99 diagnostic, Finance OS, and why payouts are a separate switch in the Stripe dashboard.',
    areaIds: ['payments', 'finance'],
    howtoIds: ['payment-status'],
  },
  {
    module: 34, part: 'marketing-os-and-ad-studio', title: 'Marketing OS & Ad Studio',
    teaches: 'Publishing pages from the taxonomy in Page Studio, reading the SEO dashboard, and approving the house ad so the Flywheel banner lights up.',
    areaIds: ['marketing-os', 'page-studio', 'seo-dashboard', 'ad-studio', 'flywheel', 'media-os', 'media-kit', 'super-ads', 'ad-partnerships', 'fly-book', 'speed-print', 'circle-flyers', 'tops-updates', 'two-way-marketing'],
    howtoIds: ['publish-marketing-page', 'approve-house-ad'],
  },
  {
    module: 35, part: 'email-manager', title: 'Email Manager',
    teaches: 'The three managed mailboxes in Book OS, finding any customer thread, and how mail files itself onto the CRM record.',
    areaIds: ['email-manager', 'book-os', 'crm'],
    howtoIds: ['email-thread'],
  },
  {
    module: 36, part: 'pepper-lists', title: 'Pepper Lists',
    teaches: 'The two categories — Sell and Post — the Advertise lane, and moderating the Reviews wall from Book OS.',
    areaIds: ['pepper-lists', 'review-moderation', 'advertiser-console'],
    howtoIds: ['moderate-review'],
  },
  {
    module: 37, part: 'parts', title: 'Parts',
    teaches: 'Ordering through Parts Supply OS and the Appliance Plus partner — and what "verified fitment" actually means.',
    areaIds: ['parts', 'appliance-plus'],
    howtoIds: ['order-part'],
  },
  {
    module: 38, part: 'speedy-and-ai-tools', title: 'Speedy & AI Tools',
    teaches: 'How Speedy answers customers, what fallback mode means, the engines on /explore, and the one owner step that turns live AI back on.',
    areaIds: ['speedy', 'explore', 'navigator', 'academy', 'interconnect-os', 'appliance-intelligence', 'top-speed-360'],
    howtoIds: ['speedy-fallback'],
  },
];


function slugify(text) {
  return String(text).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function lessonTranscript(lesson) {
  const lines = [
    `System Navigator: Know Your Platform — Lesson ${lesson.module - 29} of 9 (Academy Module ${lesson.module}).`,
    lesson.teaches,
    '',
    'THE MAP — WHERE THINGS LIVE:',
  ];
  for (const areaId of lesson.areaIds) {
    const area = AREA_BY_ID.get(areaId);
    if (!area) continue;
    lines.push('', `${area.name} — ${area.location} (${area.url})`, area.purpose, `Access: ${area.access}.`);
    if (area.actions?.length) lines.push(`Key actions: ${area.actions.join('; ')}.`);
  }
  const howtos = lesson.howtoIds
    .map((id) => SYSTEM_HOWTOS.find((h) => h.id === id))
    .filter(Boolean);
  if (howtos.length) {
    lines.push('', 'THE PROCEDURES — HOW IT IS DONE:');
    for (const howto of howtos) {
      lines.push('', howtoAnswer(howto));
    }
  }
  lines.push(
    '',
    'This lesson is generated from the platform system map — the same source the System Navigator (/navigator) answers from — so the lesson and the live guide never drift apart.',
  );
  return lines.join('\n');
}

export function buildNavigatorLessonRecords() {
  return NAVIGATOR_LESSONS.map((lesson) => ({
    slug: `training-module-${lesson.module}-system-navigator-${slugify(lesson.part)}`,
    type: 'ARTICLE',
    division: 'PUBLISHING',
    title: `Module ${lesson.module}: System Navigator — ${lesson.title}`,
    description: `System Navigator: Know Your Platform, lesson ${lesson.module - 29} of 9. ${lesson.teaches}`,
    assetUrl: null,
    thumbnailUrl: null,
    durationSec: null,
    transcript: lessonTranscript(lesson),
    destinationUrl: '/navigator',
    status: 'PUBLISHED',
    publishAt: null,
    publishedAt: '2026-11-17T06:00:00.000Z',
    tags: ['training-academy', 'system-navigator'],
  }));
}

