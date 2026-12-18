/**
 * Circle Flyers — Field Marketing & Flyer Distribution Division
 * (Area 152, the Owner 2026-12-17: "Build Circle Flyers from the blueprint — full package")
 *
 * Operator: Top Connect Services Marketing. Flagship campaign client:
 * Top Speed Appliance. Source of truth for this register: the Circle Flyers
 * Full Product Blueprint, Field Equipment Catalog & Codex Starter
 * (Version 0.1, prepared December 17, 2026) + its file manifest.
 *
 * This module is a register and operating model, not a records store:
 * bookings and leads attribute in Book OS / Service OS, the single
 * authority; print production belongs to Speed Print; the print pieces
 * themselves are registered in the Fly Book (Area 147).
 *
 * Honest state at build: representatives assigned 0, territories approved 0,
 * campaigns live 0, pieces distributed 0, equipment issued 0, partners 0,
 * spend $0. Nothing has been hired, printed by this division, distributed
 * or launched. Blueprint planning figures (pilot staffing scenario, pilot
 * budget estimate) are carried labelled as the blueprint's own planning
 * text — never as operating results.
 */
export const CIRCLE_FLYERS = {
  meta: {
    name: 'Circle Flyers',
    title: 'Circle Flyers — Field Marketing & Flyer Distribution',
    operator: 'Top Connect Services Marketing',
    division: 'Field distribution and customer-acquisition network',
    flagshipClient: 'Top Speed Appliance',
    blueprint: 'Circle Flyers Full Product Blueprint, Field Equipment Catalog & Codex Starter — Version 0.1, December 17, 2026',
    area: 152,
    url: '/circle-flyers',
    status: 'BUILT — NOT OPERATING. The system, catalog, operating model and registers are live; no representative is assigned, no territory is approved, no campaign is live and nothing has been distributed.',
    counts: {
      representativesAssigned: 0,
      supervisorsAssigned: 0,
      campaignManagersAssigned: 0,
      territoriesApproved: 0,
      campaignsLive: 0,
      campaignsRegisteredNotLaunched: 14,
      assignmentsOpen: 0,
      piecesDistributed: 0,
      equipmentUnitsIssued: 0,
      partners: 0,
      spend: 0,
    },
    summary:
      'Circle Flyers is the field marketing and flyer distribution division operated by Top Connect Services Marketing — a technology-enabled field workforce rather than a traditional flyer crew. The operation combines representatives, supervisors, campaign managers, approved distribution territories, field equipment, mobile software, print production, inventory logistics, QR attribution, and campaign analytics. Top Speed Appliance is the flagship campaign client; each campaign receives its own approved creative, QR identifier, destination, and reporting definition.',
  },

  /* Blueprint §2 — Organizational Structure */
  organization: {
    parent: 'Top Connect Services Marketing — parent marketing operation and campaign owner.',
    division: 'Circle Flyers — field distribution and customer-acquisition network.',
    fieldManagement: ['Operations manager', 'Campaign coordinator', 'Supervisors / team leads', 'Representatives'],
    supportingDepartments: [
      { name: 'Speed Print', role: 'Production — print requests, jobs, batches, quality control and production records.' },
      { name: 'SpeedStock', role: 'Inventory — flyer, brochure, QR label, uniform and equipment inventory.' },
      { name: 'Equipment management', role: 'Field equipment registry, issue and return.' },
      { name: 'Partner onboarding', role: 'Participating business and placement partner intake.' },
      { name: 'Analytics', role: 'Campaign and field performance reporting (FlyerAnalytics).' },
      { name: 'Customer lead routing', role: 'Attributed inquiries and bookings route into Top Speed Service OS / Book OS.' },
    ],
    pilotPlanningScenario:
      'Blueprint planning example only — not a staffing level and not a hiring plan: one manager, a small number of team leads, approximately five field representatives, and campaign coordination. Representatives assigned today: 0. No hiring has been directed or done.',
  },

  /* Manifest packages/shared role model + blueprint §2/§13 — RBAC.
   * Production identity is the Service OS staff identity; the starter's
   * development identity middleware is local-demo only per blueprint §18. */
  roles: [
    { role: 'operations_manager', label: 'Operations Manager', can: ['Manage workforce, territories and equipment', 'Approve campaigns and territory activation', 'Review exceptions, incidents and analytics'] },
    { role: 'campaign_coordinator', label: 'Campaign Coordinator', can: ['Build campaign briefs and creative versions', 'Coordinate print batches with Speed Print', 'Schedule campaigns and assignments'] },
    { role: 'supervisor', label: 'Supervisor / Team Lead', can: ['Assign campaigns to representatives in approved territories', 'Review placements and FieldProof evidence', 'Reconcile shift counts and equipment'] },
    { role: 'representative', label: 'Field Representative', can: ['View own assignments (assignments/mine)', 'Check in, record distribution counts and incidents', 'Close out shifts with reconciliation'] },
    { role: 'analyst', label: 'Analytics (read)', can: ['Read campaign and field performance reporting', 'Export attribution summaries'] },
  ],
  identityNote:
    'Blueprint §18: the starter development identity middleware is explicitly for local demo only and must be replaced with OIDC/JWT verification before production. On the flagship, Circle Flyers reads are the public operating register; every staff action runs under the existing Service OS staff identity and role gates — no second identity store is created.',

  /* Blueprint §3 — Campaign and Platform Coverage */
  coverage: [
    { platform: 'Top Speed Appliance', purpose: 'Appliance repair, installation, booking and service inquiry campaigns.' },
    { platform: 'Appliance Connect', purpose: 'Customer app awareness, account creation and booking QR journeys.' },
    { platform: 'Appliance Pro', purpose: 'Professional, commercial and installation service awareness.' },
    { platform: 'Appliance Referral', purpose: 'Referral program awareness and approved partner referrals.' },
    { platform: 'Top Speed Service OS', purpose: 'Service network, business platform and partner onboarding.' },
    { platform: 'Top Speed Local', purpose: 'Local directory and neighborhood service discovery.' },
    { platform: 'Top Speed 360', purpose: 'Media, video and digital content awareness.' },
    { platform: 'Top Speed Ads', purpose: 'Advertising and partnership campaigns.' },
  ],

  /* Blueprint §4 — Field Representative Equipment (the catalog, as data) */
  equipmentCatalog: {
    fieldKit: [
      { item: 'Rep smartphone', spec: 'Secure app, GPS check-in, QR scanning, photos where approved, assignment details, communication and offline sync.' },
      { item: 'CirclePack 360 / CircleBox Pro', spec: 'Modular backpack with removable campaign cartridges, tablet sleeve, flyer pockets, water storage and charging compartments.' },
      { item: 'SpeedCarry', spec: 'Crossbody flyer and brochure organizer.' },
      { item: 'FlyerMover / SpeedCart', spec: 'Folding cart for bulk materials at approved commercial/event locations.' },
      { item: 'CanvasTab', spec: 'Supervisor tablet for territory maps, approvals, inspections and reports.' },
      { item: 'Power kit', spec: 'USB-C power bank, cables and vehicle charging.' },
      { item: 'Uniform and ID', spec: 'Branded shirt, cap, visible identification and role designation.' },
      { item: 'Clipboard kit', spec: 'Campaign instructions, backup tally sheets and emergency contacts.' },
      { item: 'Florida field safety kit', spec: 'Water, sunscreen, cooling towel, rain layer, first-aid supplies and visibility gear.' },
    ],
    /* Blueprint §5 — Specialized Distribution and Measurement Tools */
    tools: [
      { item: 'SpeedDrop / SpeedDrop Pro', spec: 'Mechanical one-at-a-time flyer dispenser; later versions may add digital counter and removable cartridges.' },
      { item: 'SpeedClick / FlyerCount Pro', spec: 'Digital tally counter synchronized to assignment and inventory records.' },
      { item: 'QRPrint Mobile / SpeedLabel', spec: 'Portable label printer for campaign and batch QR labels.' },
      { item: 'SpeedScan', spec: 'Phone camera or Bluetooth scanner for campaign and batch identification.' },
      { item: 'FlyerScale', spec: 'Optional weighing scale for bulk inventory estimates; not an exact piece counter without calibration.' },
      { item: 'FieldProof', spec: 'Quality checklist and approved evidence records.' },
      { item: 'CanvasVision / SpeedScan AI', spec: 'Optional camera-based campaign recognition and print quality checks, with human review.' },
    ],
    /* Blueprint §6 — Wearables, Partner and Event Equipment */
    wearablesPartnerEvent: [
      { item: 'SpeedVest 360', spec: 'Modular vest with removable pockets.' },
      { item: 'RepMount / SpeedClip Pro', spec: 'Phone and document holder.' },
      { item: 'SpeedTalk / CircleAudio', spec: 'Hands-free headset for dispatch and assistant use.' },
      { item: 'CircleWatch', spec: 'Optional assignment notifications and emergency shortcut.' },
      { item: 'SpeedShield', spec: 'Weather and visibility accessories.' },
      { item: 'CircleStand', spec: 'Countertop QR display for participating businesses.' },
      { item: 'SpeedCard', spec: 'NFC/QR promotional card.' },
      { item: 'FlyerRack Pro', spec: 'Brochure rack.' },
      { item: 'CircleKiosk', spec: 'Tablet station for voluntary customer registration at approved events.' },
      { item: 'SpeedBanner and CircleSound', spec: 'Event signage and portable speaker for permitted events.' },
      { item: 'CircleCase, SpeedLocker and CircleHub', spec: 'Secure transport, storage and shared supply station.' },
    ],
    /* Blueprint §7 — Proprietary Product Concepts */
    proprietaryConcepts: [
      { item: 'CircleBox Pro', spec: 'Custom modular backpack with removable campaign cartridges and organized supply zones.' },
      { item: 'SpeedDrop Dispenser', spec: 'Wearable or handheld flyer dispenser with feed mechanism and optional count sensor.' },
      { item: 'FieldCanvas Navigator', spec: 'Dedicated mapping and assignment experience for approved zones, boundaries and completion status.' },
      { item: 'FlyerCount Pro', spec: 'Digital count and inventory reconciliation tool.' },
      { item: 'FieldProof', spec: 'Privacy-conscious evidence and quality verification workflow.' },
      { item: 'CircleDock', spec: 'Charging and storage dock for field equipment.' },
      { item: 'SpeedTray', spec: 'Removable supply tray for flyer batches.' },
      { item: 'CirclePod / CircleHub', spec: 'Portable team supply station.' },
      { item: 'CircleRunner', spec: 'Mobile replenishment and campaign supply vehicle.' },
      { item: 'SpeedPrint Mobile', spec: 'Mobile print and material preparation configuration.' },
    ],
    registryNote:
      'Equipment registry state: 0 units issued, 0 units assigned. The catalog above is the blueprint field equipment catalog implemented as data; no equipment has been purchased — purchasing is the Owner\u2019s call and any spend needs his approval.',
  },

  /* Blueprint §8 — Software Platform modules */
  softwareModules: [
    { module: 'Circle Flyers Rep App', purpose: 'Daily tasks, campaign brief, check-in, count, inventory, incident report and shift closeout.' },
    { module: 'Supervisor App / Circle Flyers HQ', purpose: 'Team oversight, approvals, assignments, equipment, inventory, exceptions and analytics.' },
    { module: 'FieldCanvas', purpose: 'Territory grids, boundaries, assignment maps, status, history and offline work.' },
    { module: 'SpeedRoute', purpose: 'Route suggestions within approved areas and safety constraints.' },
    { module: 'Campaign Center', purpose: 'Briefs, budgets, dates, clients, approvals and creative versions.' },
    { module: 'FlyerVault / CampaignVault', purpose: 'Approved print-ready files, QR links, brand rules, expiry dates and instructions.' },
    { module: 'SpeedPrint', purpose: 'Print requests, jobs, batches, quality control and production records.' },
    { module: 'SpeedStock', purpose: 'Flyer, brochure, QR label, uniform and equipment inventory.' },
    { module: 'QR Connect', purpose: 'Opaque QR tokens, redirects, campaign scans and attribution.' },
    { module: 'FieldProof', purpose: 'Evidence review, quality checks and supervisor decisions.' },
    { module: 'Circle Academy / SpeedAcademy', purpose: 'Onboarding, training, campaign-specific instruction and assessments.' },
    { module: 'RepWallet', purpose: 'Compensation statements and approved payment records; legal payroll handled by compliant payroll system.' },
    { module: 'CircleChat', purpose: 'Team communication and supervisor escalation.' },
    { module: 'FlyerAnalytics', purpose: 'Campaign and field performance reporting.' },
  ],

  /* Blueprint §9 — AI Agent System (permission-bounded by the blueprint itself) */
  aiAgents: [
    { agent: 'Speedy Field AI', role: 'Explains assignments, campaign materials, and operational instructions.' },
    { agent: 'Canvas AI', role: 'Recommends territory allocation and workload balancing.' },
    { agent: 'Flyer AI', role: 'Supports print materials, versions, campaign inventory and asset retrieval.' },
    { agent: 'Rep AI', role: 'Onboarding, training and field support.' },
    { agent: 'Supply AI', role: 'Replenishment and equipment availability recommendations.' },
    { agent: 'Campaign AI', role: 'Attribution and campaign performance summaries.' },
    { agent: 'Dispatch AI', role: 'Team coordination and exception handling.' },
  ],
  aiBounds:
    'Blueprint §9, verbatim rule: AI actions must be permission-bounded. Agents may explain, summarize, recommend and draft. They must not approve property access, fabricate evidence, change pay, override campaign restrictions, or make legal determinations.',

  /* Campaigns — blueprint §1/§3/§11 model. Each campaign receives its own
   * approved creative, QR identifier, destination, and reporting definition.
   * Registered creative = the 14 Fly Book pieces (Area 147), ready-not-launched.
   * Campaigns live: 0. */
  campaigns: {
    model: 'Campaign = client platform + approved creative version + QR identifier + destination + reporting definition + approved territory + planned quantity. A campaign goes live only after brief + creative approval, print batch, territory approval and assignment — none of which has happened.',
    live: 0,
    registeredNotLaunched: 14,
    registerNote:
      'The 14 registered campaign creatives are the Fly Book pieces (FB-01..FB-14, Area 147): 8 Speed Flyers, 3 Speed Hangers, 3 app flyers across the residential, property-manager and commercial doors — doors never mixed. Full register, QR destinations and print files: /fly-book and GET /api/v1/fly-book.',
    clients: ['Top Speed Appliance (flagship)', 'Appliance Connect', 'Appliance Pro', 'Appliance Referral', 'Top Speed Local', 'Top Speed 360', 'Top Speed Ads', 'Top Speed Service OS'],
  },

  /* Territories — blueprint §8 FieldCanvas + §12/§13 permission rules.
   * Approved territories: none yet (data state, honestly zero). */
  territories: {
    approved: [],
    approvedCount: 0,
    model: 'FieldCanvas territory grids: approved zones, boundaries, assignment maps, status, history and offline work. A territory becomes approved only with the permissions blueprint §13 requires (written permission for private properties, gated communities, business displays and event booths; no-solicitation and community rules honored).',
    operatingAreaReference:
      'Top Speed\u2019s service coverage is 65 tri-county cities (Broward 31 / Palm Beach 16 / Miami-Dade 18) — that is the service area reference for future territory planning, NOT a list of approved distribution territories. Approved distribution territories today: 0.',
  },

  /* Assignments — manifest route model: GET /assignments/mine, POST /assignments.
   * Open assignments: 0 (no workforce assigned). */
  assignments: {
    open: 0,
    list: [],
    model: 'Assign (blueprint §11): manager assigns campaign, representative, approved territory, date and planned quantity. Assignment records carry planned quantity, issued quantity, self-reported count, returned quantity and supervisor-reviewed placements as separate metrics (blueprint §12).',
    mineNote: 'The starter contract\u2019s GET /api/assignments/mine returns the signed-in representative\u2019s assignments. Representatives assigned: 0, so every representative\u2019s list is empty.',
  },

  /* Distribution — blueprint §10 channels, §11 workflow, §12 SOP */
  distributionChannels: [
    'Approved residential door-hanger and flyer distribution.',
    'Authorized community events and promotional booths.',
    'Participating business brochure and countertop display placements.',
    'Property manager-approved leasing office and common-area placements.',
    'Partner website, app and physical-location campaign coordination.',
    'Mobile field supply and replenishment using CircleRunner.',
  ],
  channelRule: 'All channels require applicable permissions and must honor posted restrictions and opt-outs (blueprint §10).',
  workflow: [
    { step: 'Design', detail: 'Create and approve the campaign brief and creative.' },
    { step: 'Print', detail: 'Speed Print creates approved materials and versioned batches.' },
    { step: 'Pack', detail: 'SpeedPack assembles representative kits and records issued inventory.' },
    { step: 'Assign', detail: 'Manager assigns campaign, representative, approved territory, date and planned quantity.' },
    { step: 'Distribute', detail: 'Rep follows permissions and records activity.' },
    { step: 'Track', detail: 'Reconcile material counts, record approved placement checks and monitor QR engagement.' },
    { step: 'Optimize', detail: 'Review qualified leads, bookings, complaints, material accuracy and campaign cost.' },
  ],
  sop: {
    beforeShift: 'Sign in, review brief and territory, inspect equipment, record issued quantities and review safety.',
    duringShift: 'Work only in assigned approved areas, honor restrictions, avoid unsafe conditions, record minimal necessary evidence.',
    endOfShift: 'Reconcile issued, distributed, damaged and returned materials; submit notes; return equipment; report incidents.',
    verificationRules: [
      'GPS check-in is not proof of delivery.',
      'A counter is a workflow aid, not independent proof.',
      'QR scans are engagement, not proof that a specific representative delivered a particular flyer.',
    ],
    metricsSeparation:
      'Planned quantity, issued quantity, self-reported count, returned quantity, supervisor-reviewed placements, QR scans, leads and attributed bookings are kept as separate metrics — never merged into one number.',
    eventsRecorded: 0,
  },

  /* Blueprint §13 — Field Safety, Privacy and Compliance */
  compliance: [
    'Never place advertising inside USPS mailboxes.',
    'Respect no-solicitation notices, opt-out requests, private property, community rules and local distribution requirements.',
    'Obtain written permission for private properties, gated communities, business displays and event booths.',
    'Do not leave materials where they create litter, obstruction or safety hazards.',
    'Disclose location and photo evidence practices; collect only what is necessary for legitimate work.',
    'Avoid photographing residents, private interiors, mail or license plates unnecessarily.',
    'Limit location collection to disclosed, assigned work periods; avoid always-on tracking.',
    'Review worker classification, pay, hours, breaks, overtime, expenses, insurance and local regulations with qualified professionals.',
  ],

  /* Blueprint §14 — Print and Supply Logistics + integrations */
  printLogistics: {
    rules: [
      'Campaign creative receives version, approval status, expiry date and destination URL.',
      'Print job creates one or more traceable batches.',
      'Inventory records material receipts, kit issue, distribution, damage and returns.',
      'SpeedPrint produces materials; SpeedStock manages supplies; Circle Flyers coordinates field deployment.',
      'CircleRunner replenishes field teams and transports secured supplies.',
    ],
    distributionInventory:
      'Circle Flyers\u2019 distribution inventory is the Fly Book (Area 147): 14 print-ready pieces, byte-exact files served at /api/v1/fly-book/files/:name, every piece READY TO PRINT — NOT PRINTED. Printed 0, distributed 0.',
    speedPrint:
      'Production reference: Speed Print (internal branding & print production system, built from the Owner\u2019s supplied Speed Print codex + specification) is the production department for Circle Flyers materials — print requests, jobs, batches and quality control live there; Circle Flyers does not duplicate production records.',
    pulseStreet:
      'Street-level campaign entries for the same 14 pieces are registered in PulseStreet Marketing (Area 141) — station displays, field-rep routes, market/mall placements. Circle Flyers is the field workforce that would execute those street plays; placements live 0, partners 0.',
    speedHome:
      'Campaign plays come from Speed Home / the Fly Book playbook (Rescue, Direct, Group, Seasonal, Local, Move-In, Referral, Repeat, Cluster, Membership); Circle Flyers executes the physical distribution leg of those plays.',
  },

  /* Blueprint §15 — Pilot Budget and Starting Model.
   * Carried as the blueprint's own illustrative planning estimate —
   * NOT approved spend, NOT a Top Speed price. */
  pilotBudget: {
    label: 'Blueprint §15 illustrative starter estimate — planning text only. No budget is approved and nothing has been purchased or spent.',
    range: 'Approximately $1,255–$2,125 for an earlier five-representative starter estimate, assuming some equipment purchases and excluding software development, printing volume, wages, insurance, taxes, vehicle costs, and recurring subscriptions.',
    lineItems: [
      'Smartphones at roughly $500–$900',
      'Backpacks $150–$250',
      'Uniforms/IDs $125–$200',
      'Clipboards/supply kits $75–$125',
      'Power banks $100–$150',
      'One portable printer $80–$150',
      'Supervisor tablet $150–$250',
      'Safety supplies $75–$100',
    ],
    caveat: 'Actual vendor quotes and device reuse can materially change the budget.',
    lowestCostValidation:
      'Lowest-cost validation approach (blueprint §15): use existing smartphones, standard backpacks, simple tally/counter app, campaign QR codes, printed campaign sheets, manual inventory ledger, and a basic supervisor dashboard. Validate workflow before custom hardware investment.',
  },

  /* Blueprint §17 — KPI Framework (definitions verbatim; all values 0) */
  kpis: [
    { metric: 'Material issued', definition: 'Quantity transferred from inventory to representative.', value: 0 },
    { metric: 'Self-reported distribution', definition: 'Representative-entered count; not independently verified.', value: 0 },
    { metric: 'Material returned', definition: 'Count reconciled back into stock.', value: 0 },
    { metric: 'Approved placements', definition: 'Placement records reviewed under campaign rules.', value: 0 },
    { metric: 'QR engagement', definition: 'Campaign-specific scans; not equivalent to a lead.', value: 0 },
    { metric: 'Qualified leads', definition: 'Inquiries meeting defined qualification criteria.', value: 0 },
    { metric: 'Attributed bookings', definition: 'Bookings connected through campaign attribution rules.', value: 0 },
    { metric: 'Cost per qualified lead', definition: 'Eligible campaign cost divided by qualified leads.', value: 0 },
    { metric: 'Material reconciliation rate', definition: 'Reconciled quantities divided by issued quantities.', value: 0 },
    { metric: 'Safety and complaint rate', definition: 'Reported incidents and complaints per defined activity unit.', value: 0 },
  ],

  /* Blueprint §16 — Pilot and Development Roadmap */
  roadmap: [
    { phase: '0 — Preparation', detail: 'Confirm legal and operational requirements, brand materials, campaign approvals, insurance, privacy notice and property permissions.' },
    { phase: '1 — Pilot', detail: 'Basic rep kit, QR-coded flyers, a small approved territory, mobile web app, manual print and inventory process.' },
    { phase: '2 — Digital operations', detail: 'FieldCanvas, assignments, offline sync, equipment registry, inventory ledger, QR redirect, analytics and Speed Print integration.' },
    { phase: '3 — Hardware prototypes', detail: 'CirclePack, mechanical SpeedDrop, CircleStand, CircleCase and CircleHub; test comfort, durability, safety and count accuracy.' },
    { phase: '4 — Scale', detail: 'Speedy Field AI, territory rotation, partner network, CircleRunner, multi-client billing and potential platform licensing.' },
  ],
  closingRecommendation:
    'Blueprint closing recommendation: build the software workflow and low-cost pilot first. Prioritize Circle Flyers Rep App, FieldCanvas, QR Connect, basic SpeedStock/SpeedPrint integration, CirclePack prototype and a mechanical SpeedDrop counter. Use pilot evidence to decide which custom hardware deserves investment. Keep privacy, permissions, worker safety and truthful measurement at the center of the operating model.',

  /* Blueprint §18/§19 + manifest — technical architecture.
   * The starter files themselves were NOT in the upload (manifest + blueprint
   * only); the architecture below is implemented on the flagship stack as a
   * mechanical translation and is listed as such. */
  architecture: {
    starterStack: 'Blueprint §18 Codex starter: React + Vite frontend, Node.js + Express API, TypeScript, Prisma ORM and PostgreSQL, monorepo (apps/web, apps/api, prisma, packages/shared, infra/docker-compose.yml, docs).',
    prismaModel:
      'Blueprint §18 Prisma schema — relational schema for users, campaigns, territories, assignments, equipment, inventory, distribution events, print jobs, partners, incidents and audit logs. Implemented here as the register\u2019s data shape (Prisma-shaped model); the flagship keeps operational records in Service OS / Book OS, the single authority.',
    apiContract: [
      'GET /api/health',
      'GET and POST /api/campaigns',
      'GET /api/assignments/mine and POST /api/assignments',
      'GET and POST /api/equipment; POST /api/equipment/:id/assign',
      'POST and GET /api/distribution/events',
      'GET /api/analytics/overview',
    ],
    flagshipRoutes: [
      'GET /api/v1/circle-flyers/health',
      'GET /api/v1/circle-flyers',
      'GET /api/v1/circle-flyers/campaigns',
      'GET /api/v1/circle-flyers/assignments',
      'GET /api/v1/circle-flyers/equipment',
      'GET /api/v1/circle-flyers/distribution',
      'GET /api/v1/circle-flyers/analytics',
      'GET /api/v1/circle-flyers/territories',
      'GET /api/v1/circle-flyers/workforce',
    ],
    productionHardening:
      'Blueprint §19, before production: add pagination, tenant scoping, request idempotency, rate limits, robust validation, audit events, secure file uploads, integration tests and verified identity. Blueprint §18: the included dashboard is a starter shell; dedicated module screens, full CRUD, upload handling, background jobs, audit hooks, integrations, production migrations, and automated tests remain implementation work.',
    mechanicalTranslations: [
      'TypeScript/Express starter routes → flagship Express (JavaScript ESM) router at the shared /api/v1 prefix, path-scoped routes only, no unscoped gate (2026-11-17 incident rule).',
      'Prisma/PostgreSQL starter schema → register data shape on the flagship; no parallel database or second records authority is created.',
      'Starter development identity middleware (local demo only, blueprint §18) → Service OS staff identity for any staff action; public register reads stay public like the other playbook surfaces.',
      'React + Vite starter web app → flagship static console page at /circle-flyers in the house pattern, rendering the live register from the API.',
    ],
  },
};
