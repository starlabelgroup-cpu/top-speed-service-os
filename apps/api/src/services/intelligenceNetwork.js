/**
 * Intelligence Network — Top Speed Intelligence Network (PT-848) + the
 * Dispatcher Board (PT-856).
 *
 * Production merge of the PT-848 package (Pepper-authored 2026-12-28 from
 * Ramone's Intelligence Network blueprints) into the Service OS API, under
 * APR-20261228-025 (PT-848 approved) and APR-20261228-018/019/024 (deploy
 * everywhere). Additive only: this service + its router
 * (routes/intelligenceNetwork.js) + one import and one mount in server.js
 * + System Map Area 175.
 *
 * What changed from the standalone package, and why:
 * - Persistence: the package's Postgres INFODEX becomes the OS pattern
 *   (Consent Registry / PT-855 pattern) — the starter knowledge index
 *   (manufacturers, brands, devices, models, parts, compatibility,
 *   manuals, catalog, services — the package's own seed facts) lives in
 *   this module as the working store, and every governed action
 *   (tool runs, drafts, searches) writes through to the durable
 *   platform event feed via appendEvent.
 * - Identity: the package's role headers are REPLACED by the OS session.
 *   Tool tiers map from OS roles: COMPANY_OWNER -> MASTER,
 *   COMPANY_ADMIN / PLATFORM_ADMIN -> MANAGER, DISPATCHER -> STAFF.
 * - Service OS bridge: the package probed the OS from outside; inside
 *   the OS the bridge is same-process. The Dispatcher Board (PT-856)
 *   reads the live booking store directly. Business data that has no
 *   readable source (QuickBooks finance — built dark) is still reported
 *   UNAVAILABLE, never zero, exactly as the package's evidence rules
 *   require.
 * - Providers stay honest: Marcone, PartsTown, maps and payments are
 *   NOT_CONFIGURED; OpenAI presence is reported by env-key presence
 *   only (the value is never read into any output).
 *
 * Evidence rules (from the package, enforced in code): facts, estimates
 * and unknowns stay separate; a number may appear in facts only if it
 * traces to the context snapshot or the locked-facts list; unavailable
 * data is UNAVAILABLE, never zero; consequential tools require an
 * explicit authorization flag plus a sufficient role tier; every engine
 * call is audit-logged to the event feed.
 */
import { randomUUID } from 'node:crypto';
import { appendEvent, store as osStore } from '../data/store.js';
import { stripeConfigured, webhookConfigured } from './stripe.js';

const id = (p) => p + '-' + randomUUID().slice(0, 8);
const LOCKED_FACT_NUMBERS = [99, 210, 45, 185, 90, 65];

// ------------------------------------------------- starter knowledge index
// The PT-848 package seed facts, verbatim in substance: manufacturers and
// brands are public facts; Top Speed services are FIRST_PARTY VERIFIED
// locked facts; compatibility starters are PENDING by design.
const MANUFACTURERS = ['Samsung', 'LG', 'Whirlpool', 'GE Appliances', 'Electrolux', 'BSH (Bosch)', 'Haier'];
const APPLIANCE_BRANDS = ['Samsung', 'LG', 'Whirlpool', 'Maytag', 'Amana', 'KitchenAid', 'GE', 'Frigidaire', 'Bosch', 'Kenmore'];
const DEVICES = ['Refrigerator', 'Washing Machine', 'Dryer', 'Oven / Range', 'Dishwasher', 'Freezer', 'Microwave'];
const DEVICE_MODELS = [
  { model: 'RF28R7351SR', brand: 'Samsung', device: 'Refrigerator', family: 'Samsung French-door refrigerator family' },
  { model: 'LFXS26973S', brand: 'LG', device: 'Refrigerator', family: 'LG French-door refrigerator family' },
  { model: 'WTW5000DW', brand: 'Whirlpool', device: 'Washing Machine', family: 'Whirlpool top-load washer family' },
  { model: 'WED4815EW', brand: 'Whirlpool', device: 'Dryer', family: 'Whirlpool electric dryer family' },
  { model: 'JB645RKSS', brand: 'GE', device: 'Oven / Range', family: 'GE freestanding electric range family' },
  { model: 'FFID2426TS', brand: 'Frigidaire', device: 'Dishwasher', family: 'Frigidaire dishwasher family' }
];
const PARTS = ['Refrigerator water filter', 'Dryer heating element', 'Washer drain pump', 'Oven igniter', 'Dishwasher water inlet valve'];
const COMPATIBILITY = [
  { model: 'RF28R7351SR', target: 'Refrigerator water filter', fit: 'SUPPLY' },
  { model: 'LFXS26973S', target: 'Refrigerator water filter', fit: 'SUPPLY' },
  { model: 'WED4815EW', target: 'Dryer heating element', fit: 'OEM' },
  { model: 'WTW5000DW', target: 'Washer drain pump', fit: 'OEM' },
  { model: 'FFID2426TS', target: 'Dishwasher water inlet valve', fit: 'OEM' },
  { model: 'WTW5000DW', target: 'Stainless braided washer hose set', fit: 'ACCESSORY' }
].map(r => ({ ...r, verificationStatus: 'PENDING' }));
const MANUALS = [
  { title: 'Refrigerator water filter replacement guide', model: 'RF28R7351SR' },
  { title: 'Dryer heating element diagnosis guide', model: 'WED4815EW' },
  { title: 'Washer drain pump diagnosis guide', model: 'WTW5000DW' }
];
const SERVICES = [
  { name: 'Appliance diagnostic visit', priceNote: '$99 diagnostic, credited toward the repair' },
  { name: 'Flat-rate appliance repair labor', priceNote: '$210 flat labor + parts; 90-day parts & labor warranty' },
  { name: 'Property manager service', priceNote: '$45 diagnostic / $185 labor for property managers' }
];
const catalog = [
  { id: 'cat-diag', kind: 'SERVICE', title: 'Appliance Repair Diagnostic — Top Speed Appliance', sourceType: 'FIRST_PARTY', verificationStatus: 'VERIFIED', sponsored: false, payload: { price: '$99 credited', hours: 'Mon-Fri 8am-7pm', phone: '(844) 460-7038', area: '65 South Florida cities' } },
  { id: 'cat-labor', kind: 'SERVICE', title: 'Flat-Rate Appliance Repair — Top Speed Appliance', sourceType: 'FIRST_PARTY', verificationStatus: 'VERIFIED', sponsored: false, payload: { price: '$210 flat labor + parts', warranty: '90-day parts & labor' } },
  { id: 'cat-guide-filter', kind: 'GUIDE', title: 'How to replace a refrigerator water filter', sourceType: 'FIRST_PARTY', verificationStatus: 'VERIFIED', sponsored: false, payload: { topic: 'water filter' } },
  { id: 'cat-guide-heat', kind: 'GUIDE', title: 'Dryer not heating: what to check first', sourceType: 'FIRST_PARTY', verificationStatus: 'VERIFIED', sponsored: false, payload: { topic: 'heating element' } },
  { id: 'surf-nearby-local', kind: 'SURFACE', title: 'Nearby Local', sourceType: 'FIRST_PARTY', verificationStatus: 'VERIFIED', sponsored: false, payload: { url: 'https://topspeedserviceos.com/nearby-local', role: 'Local discovery — businesses, services and events around South Florida, on the flagship.' } },
  { id: 'surf-turbo-ai-search', kind: 'SURFACE', title: 'Turbo AI Powered Search', sourceType: 'FIRST_PARTY', verificationStatus: 'VERIFIED', sponsored: false, payload: { url: 'https://topspeedserviceos.com/turbofind', role: 'AI-powered search and discovery across Top Speed services, service areas and platform features.' } },
  { id: 'surf-ask-speedy', kind: 'SURFACE', title: 'Ask Speedy', sourceType: 'FIRST_PARTY', verificationStatus: 'VERIFIED', sponsored: false, payload: { url: 'https://topspeedserviceos.com', role: 'Ask Speedy — the Speedy AI assistant on the flagship; questions about services, prices and booking.' } },
  { id: 'surf-tell-speedy', kind: 'SURFACE', title: 'Tell Speedy', sourceType: 'FIRST_PARTY', verificationStatus: 'VERIFIED', sponsored: false, payload: { url: 'https://topspeedserviceos.com/book', role: 'Tell Speedy — describe the appliance problem to Speedy and it becomes a booking request.' } },
  { id: 'surf-appliance-connect', kind: 'SURFACE', title: 'Appliance Connect', sourceType: 'FIRST_PARTY', verificationStatus: 'VERIFIED', sponsored: false, payload: { url: 'https://topspeedserviceos.com/app', role: 'The customer app — book, track, manage appliances and service history.' } },
  { id: 'surf-appliance-pro', kind: 'SURFACE', title: 'Appliance Pro', sourceType: 'FIRST_PARTY', verificationStatus: 'VERIFIED', sponsored: false, payload: { url: 'https://www.appliancepro.net', role: 'Commercial-only appliance service — app and portal; priced by written quote.' } },
  { id: 'surf-appliance-connect-pro', kind: 'SURFACE', title: 'Appliance Connect Pro', sourceType: 'FIRST_PARTY', verificationStatus: 'VERIFIED', sponsored: false, payload: { url: 'https://applianceconnectpro.com', role: 'The door for homeowners and property managers.' } },
  { id: 'surf-appliance-x', kind: 'SURFACE', title: 'Appliance X', sourceType: 'FIRST_PARTY', verificationStatus: 'VERIFIED', sponsored: false, payload: { url: null, role: 'Appliance X — a Top Speed ecosystem app surface (no public web page).' } },
  { id: 'surf-appliance-man', kind: 'SURFACE', title: 'Appliance Man', sourceType: 'FIRST_PARTY', verificationStatus: 'VERIFIED', sponsored: false, payload: { url: null, role: 'Appliance Man — the staff and technician app surface of the Service OS (staff only).' } },
  { id: 'surf-pepperlists', kind: 'SURFACE', title: 'Pepper Lists', sourceType: 'FIRST_PARTY', verificationStatus: 'VERIFIED', sponsored: false, payload: { url: 'https://pepperlists.com', role: 'Pepper Lists — the independent marketplace partner: buy, sell and book locally (its own platform; listed here as a directory surface).' } },
  { id: 'surf-doorman', kind: 'SURFACE', title: 'Doorman', sourceType: 'FIRST_PARTY', verificationStatus: 'VERIFIED', sponsored: false, payload: { url: null, role: 'Doorman — a Top Speed ecosystem app surface (no public web page).' } },
  { id: 'surf-laundry-pro', kind: 'SURFACE', title: 'Laundry Pro', sourceType: 'FIRST_PARTY', verificationStatus: 'VERIFIED', sponsored: false, payload: { url: null, role: 'Laundry Pro — the laundry service line surface of the Top Speed ecosystem.' } },
  { id: 'surf-speedy-video-network', kind: 'SURFACE', title: 'Speedy Video Network', sourceType: 'FIRST_PARTY', verificationStatus: 'VERIFIED', sponsored: false, payload: { url: 'https://topspeedserviceos.com', role: 'The Speedy Video Network — Super Fly Video / Fly TV One, the 24/7 linear video player on the flagship.' } },
  { id: 'surf-pulse-stream', kind: 'SURFACE', title: 'Pulse Stream', sourceType: 'FIRST_PARTY', verificationStatus: 'VERIFIED', sponsored: false, payload: { url: null, role: 'Pulse Stream (PulseStream X) — the display/video advertising engine inside the Media OS on the Service OS (staff surface, no public page).' } },
  { id: 'surf-super-fly-stream', kind: 'SURFACE', title: 'Super Fly Stream', sourceType: 'FIRST_PARTY', verificationStatus: 'VERIFIED', sponsored: false, payload: { url: 'https://topspeedserviceos.com/adstream', role: 'Super Fly Stream — the Top Speed advertising stream surface on the flagship.' } },
  { id: 'surf-tsos-home', kind: 'SURFACE', title: 'Top Speed Service OS Homepage', sourceType: 'FIRST_PARTY', verificationStatus: 'VERIFIED', sponsored: false, payload: { url: 'https://topspeedserviceos.com', role: 'The flagship homepage — the front door of the Top Speed Service OS.' } },
  { id: 'surf-tsa-net-home', kind: 'SURFACE', title: 'Top Speed Appliance.net Homepage', sourceType: 'FIRST_PARTY', verificationStatus: 'VERIFIED', sponsored: false, payload: { url: 'https://www.topspeedappliance.net', role: 'The residential repair homepage at topspeedappliance.net.' } }
];
const searches = [];       // { q, at } — recorded by the search route
const bookingDrafts = [];  // agent drafts — Service OS confirms, never this layer

// ------------------------------------------------------- connection registry
export const CONNECTIONS = [
  { key: 'service-os', name: 'Top Speed Service OS', state: 'CONNECTED', note: 'Same process — this network runs inside the Service OS API.' },
  { key: 'infodex', name: 'INFODEX knowledge index', state: 'CONNECTED', note: 'Starter index in this module; grows via governed catalog drafts.' },
  { key: 'ai-gateway', name: 'AI Gateway (PT-855)', state: 'CONNECTED', note: 'Same OS; governed engines + approvals.' },
  { key: 'super-fly-stream', name: 'Super Fly Stream / Fly TV', state: 'CONNECTED', note: 'Same OS routes (/super-fly, /super-fly-tv).' },
  { key: 'nearby-local', name: 'Nearby Local', state: 'BRIDGE_RECEIVER_LIVE', note: 'Flagship receiver answers BRIDGE_NOT_CONFIGURED until the owner sets the shared secret.' },
  { key: 'media-os', name: 'Top Speed Media OS (PT-861)', state: 'CONNECTED', note: 'Deployed on the Service OS 2026-12-28 (APR-20261228-028) at /api/v1/media-os-complete/* — beside the Phase 1 /media-os API.' },
  { key: 'top-connect-os', name: 'Top Connect OS (PT-849)', state: 'STANDALONE', note: 'Built + drilled locally; deploys later in the PT-776 queue.' },
  { key: 'ecosystem-v4', name: 'Top Speed Ecosystem V4 (PT-850)', state: 'STANDALONE', note: 'Built + drilled locally; deploys later in the PT-776 queue.' },
  { key: 'super-network-os', name: 'Top Connect Super Network OS (PT-851)', state: 'STANDALONE', note: 'Built + drilled locally; deploys later in the PT-776 queue.' },
  { key: 'spectrum-ai', name: 'Spectrum AI (PT-842)', state: 'STANDALONE', note: 'Built + drilled locally; deploys later in the PT-776 queue.' },
  { key: 'super-fly-network-os', name: 'Super Fly Network OS (PT-835)', state: 'STANDALONE', note: 'Built + drilled locally; deploys later in the PT-776 queue.' },
  { key: 'appendix-one', name: 'Appendix One (PT-833)', state: 'LOCAL_BY_OWNER_ORDER', note: 'Stays on Pepper\u2019s local system per APR-20261228-014; never joins the OS.' }
];
export const PROVIDERS = [
  { key: 'marcone', name: 'Marcone (parts supplier)', state: 'NOT_CONFIGURED' },
  { key: 'partstown', name: 'PartsTown (parts supplier)', state: 'NOT_CONFIGURED' },
  { key: 'mapbox', name: 'Mapbox (maps, geocoding, directions)', state: 'DYNAMIC', note: 'State is read live by providerStates(): CONFIGURED when the server env carries the Mapbox token (Ramone order 2026-12-28: maps to Mapbox). The token is used server-side only and never appears in any output.' },
  { key: 'stripe', name: 'Stripe (Service OS payments)', state: 'DYNAMIC', note: 'State is read live from the OS Stripe service (Ramone order 2026-12-28: payments to Stripe). Charges and refunds execute only through the OS payments routes and the governed approval flow — this layer never executes payments directly.' },
  { key: 'openai', name: 'OpenAI (reasoning engine)', state: process.env.OPENAI_API_KEY ? 'CONFIGURED' : 'NOT_CONFIGURED', note: 'Reported by env-key presence only; the value is never read into output.' }
];


// ---------------------------------------------------------- provider states
// Read live at request time, never cached from boot: Stripe from the OS
// payments service itself, Mapbox from the server env token presence.
export function providerStates() {
  return PROVIDERS.map(p => {
    if (p.key === 'mapbox') {
      return { key: p.key, name: p.name, state: process.env.MAPBOX_ACCESS_TOKEN ? 'CONFIGURED' : 'NOT_CONFIGURED', note: p.note };
    }
    if (p.key === 'stripe') {
      let configured = false, webhook = false;
      try { configured = !!stripeConfigured(); webhook = !!webhookConfigured(); } catch { /* read failure reports dark, never fake-lit */ }
      return { key: p.key, name: p.name, state: configured ? 'CONNECTED' : 'NOT_CONFIGURED', webhookConfigured: webhook, note: p.note };
    }
    return { key: p.key, name: p.name, state: p.state, note: p.note || null };
  });
}

// ---------------------------------------------------------------- Mapbox
// Server-side Mapbox calls (geocoding + driving directions). The token
// travels in the Mapbox access_token query parameter per Mapbox's own
// API; it is never written to any response, log or event from this layer.
export async function mapGeocode(q) {
  const token = process.env.MAPBOX_ACCESS_TOKEN;
  if (!token) return { status: 503, body: { error: 'MAPBOX_NOT_CONFIGURED' } };
  const url = 'https://api.mapbox.com/geocoding/v5/mapbox.places/' + encodeURIComponent(String(q)) + '.json?limit=5&country=US&access_token=' + token;
  const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!r.ok) return { status: 502, body: { error: 'MAPBOX_UPSTREAM_' + r.status } };
  const j = await r.json();
  return { status: 200, body: { results: (j.features || []).map(f => ({ place: f.place_name, center: f.center, relevance: f.relevance })) } };
}
export async function mapDirections(from, to) {
  const token = process.env.MAPBOX_ACCESS_TOKEN;
  if (!token) return { status: 503, body: { error: 'MAPBOX_NOT_CONFIGURED' } };
  const coords = from.join(',') + ';' + to.join(',');
  const url = 'https://api.mapbox.com/directions/v5/mapbox/driving/' + coords + '?overview=false&access_token=' + token;
  const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!r.ok) return { status: 502, body: { error: 'MAPBOX_UPSTREAM_' + r.status } };
  const j = await r.json();
  const route = (j.routes || [])[0];
  if (!route) return { status: 404, body: { error: 'NO_ROUTE' } };
  return { status: 200, body: { distanceMeters: route.distance, durationSeconds: route.duration, summary: route.legs?.[0]?.summary || null } };
}

// ------------------------------------------------------------------- tools
export const TOOLS = [
  { name: 'infodex.search', tier: 'READ', description: 'Search the INFODEX knowledge graph' },
  { name: 'infodex.identify', tier: 'READ', description: 'Run the device-to-product identification chain' },
  { name: 'business.snapshot', tier: 'READ', description: 'Read the authorized business context snapshot' },
  { name: 'catalog.create_draft', tier: 'ACTION', description: 'Create a DRAFT catalog record (PENDING verification)' },
  { name: 'booking.create_draft', tier: 'ACTION', description: 'Create a booking DRAFT (never confirms; Service OS confirms)' },
  { name: 'campaign.launch', tier: 'OWNER', description: 'Launch or fund an advertising campaign' },
  { name: 'payments.refund', tier: 'OWNER', description: 'Issue a payment refund' }
];
export const TIER_BY_OS_ROLE = { COMPANY_OWNER: 'MASTER', COMPANY_ADMIN: 'MANAGER', PLATFORM_ADMIN: 'MANAGER', DISPATCHER: 'STAFF' };
const ROLE_TIERS = { MASTER: ['READ', 'ACTION', 'OWNER'], MANAGER: ['READ', 'ACTION'], STAFF: ['READ'], PUBLIC: [] };
export function tierForRoles(roles = []) {
  for (const r of roles) if (TIER_BY_OS_ROLE[r]) return TIER_BY_OS_ROLE[r];
  return 'PUBLIC';
}

async function audit(actor, action, entityId, details) {
  try { await appendEvent('intelligence.' + action, { source: 'intelligence-network', actor: actor || null, entityType: 'intelligence', entityId: entityId || null, details: details || {} }); } catch { /* feed write must never break the engine */ }
}

// ------------------------------------------------------------- OS data reads
function bookingSnapshot() {
  try {
    const map = osStore && osStore.bookings;
    if (!map || typeof map.values !== 'function') return { available: false };
    const all = [...map.values()];
    const byStatus = {};
    let assigned = 0;
    for (const b of all) {
      const s = String(b.status || 'UNKNOWN'); byStatus[s] = (byStatus[s] || 0) + 1;
      if (b.assignedTechId || b.assignedTo || b.techId || b.providerId) assigned += 1;
    }
    return { available: true, total: all.length, byStatus, assigned };
  } catch { return { available: false }; }
}

export function dispatcherBoard() {
  const snap = bookingSnapshot();
  if (!snap.available) {
    return { available: false, state: 'UNAVAILABLE', note: 'The OS booking store is not readable from this layer — reported UNAVAILABLE, never zero.' };
  }
  const all = [...osStore.bookings.values()];
  const today = new Date().toISOString().slice(0, 10);
  const rows = all.slice(0, 200).map(b => ({
    ref: b.referenceCode || b.id || null,
    status: b.status || null,
    service: b.serviceType || b.appliance || b.service || null,
    city: b.city || null,
    when: b.scheduledDate || b.date || b.appointmentDate || null,
    time: b.scheduledTime || b.timeWindow || null,
    assignee: b.assignedTechId || b.assignedTo || b.techId || b.providerId || null,
    isToday: String(b.scheduledDate || b.date || '') === today
  }));
  return {
    available: true, source: 'OS booking store (same process, live)',
    generatedAt: new Date().toISOString(),
    totals: { bookings: snap.total, assigned: snap.assigned, unassigned: snap.total - snap.assigned },
    byStatus: snap.byStatus,
    todayCount: rows.filter(r => r.isToday).length,
    board: rows
  };
}

// ------------------------------------------------------------------ context
export function buildContext() {
  const snap = bookingSnapshot();
  const verified = catalog.filter(c => c.verificationStatus === 'VERIFIED').length;
  return {
    generatedAt: new Date().toISOString(),
    infodex: {
      catalogRecords: catalog.length, verifiedRecords: verified,
      deviceModels: DEVICE_MODELS.length,
      compatibilityRecords: COMPATIBILITY.length,
      compatibilityPending: COMPATIBILITY.filter(c => c.verificationStatus === 'PENDING').length
    },
    demand: {
      searchesAllTime: searches.length,
      searches7d: searches.filter(s => Date.now() - Date.parse(s.at) < 7 * 864e5).length,
      bookingDrafts: bookingDrafts.length
    },
    serviceOs: { state: 'CONNECTED', via: 'same-process OS store' },
    serviceOsBusinessData: snap.available ? { bookingsTotal: snap.total, bookingsByStatus: snap.byStatus, assignedBookings: snap.assigned, source: 'OS booking store (same process)' } : 'UNAVAILABLE',
    financeData: 'UNAVAILABLE', // QuickBooks is built dark in the OS; never zero-filled
    openAi: process.env.OPENAI_API_KEY ? 'CONFIGURED' : 'NOT_CONFIGURED'
  };
}

function validateOutput(out, ctx) {
  const ctxNumbers = new Set();
  const walk = (v) => { if (typeof v === 'number') ctxNumbers.add(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
  walk(ctx);
  const problems = [];
  for (const f of out.facts || []) {
    const nums = String(f).match(/\d[\d,]*/g) || [];
    for (const n of nums) { const v = parseInt(n.replace(/,/g, ''), 10); if (!ctxNumbers.has(v) && !LOCKED_FACT_NUMBERS.includes(v)) problems.push(`fact number ${v} does not trace to context: "${f}"`); }
  }
  return problems;
}
const card = (name, finding, evidence, freshness, why, next, impact, confidence, approval) =>
  ({ name, finding, evidence, sourceFreshness: freshness, whyItMatters: why, recommendedNextStep: next, expectedImpact: impact, confidence, approvalRequired: approval });

export async function insights(actor) {
  const ctx = buildContext();
  const unavailable = 'Live figure UNAVAILABLE from this layer — reported as unavailable, never as zero.';
  const biz = ctx.serviceOsBusinessData;
  const cards = [
    card('Business Insight', `INFODEX holds ${ctx.infodex.catalogRecords} catalog records, ${ctx.infodex.verifiedRecords} verified.`, ['INFODEX catalog count', 'verification breakdown'], 'live (this request)', 'The knowledge core is the layer every engine reads from.', 'Grow verified records via supplier feeds when connected.', 'Compounding — every verified record improves search and guide answers.', 'HIGH', 'No'),
    card('Revenue Intelligence', 'Revenue figures are UNAVAILABLE in this layer today.', [unavailable], 'n/a', 'Revenue decisions need real figures, never invented ones.', 'Read revenue in the OS finance surfaces / QuickBooks when connected.', 'UNKNOWN until data connects.', 'UNKNOWN', 'Yes — owner connects the data source'),
    card('Customer Intelligence', `${ctx.demand.bookingDrafts} booking drafts exist as drafts only.`, ['booking drafts count'], 'live (this request)', 'Drafts are intent signals; confirmation happens only in Service OS.', 'Route drafts to Service OS booking for confirmation.', 'Converts intent into dispatched jobs.', 'MEDIUM', 'No'),
    card('Sales Intelligence', `${ctx.demand.searches7d} searches in the last 7 days against the starter index.`, ['search log 7d count'], 'live (this request)', 'Search demand shows what customers look for before they book.', 'Feed top unmet queries into INFODEX record creation.', 'Better coverage of real demand.', 'MEDIUM', 'No'),
    card('Marketing Intelligence', 'Sponsored results are labelled in every search response (integrity rule).', ['search sponsored labelling'], 'live (this request)', 'Labelled sponsorship keeps the network trustworthy.', 'Keep the label rule in every new surface.', 'Trust — the asset the whole network trades on.', 'HIGH', 'No'),
    card('SEO Intelligence', 'First-party traffic summary is staff-gated (PT-702); figures are UNAVAILABLE to this engine.', ['traffic summary requires staff session'], 'n/a', 'SEO decisions need the South-Florida-only numbers, not raw global counts.', 'Read the Insights console with a staff sign-in for the current figures.', 'UNKNOWN until read with staff access.', 'UNKNOWN', 'Yes — staff sign-in'),
    card('Dispatch Intelligence', biz !== 'UNAVAILABLE' ? `${biz.bookingsTotal} bookings in the OS store, ${biz.assignedBookings} with an assignee recorded.` : 'Dispatch data is UNAVAILABLE in this layer today.', biz !== 'UNAVAILABLE' ? ['OS booking store (same process)'] : [unavailable], 'live (this request)', 'Dispatch state drives booking promises.', 'Work the Dispatcher Board (PT-856) for the live queue.', 'UNKNOWN until data connects.', biz !== 'UNAVAILABLE' ? 'HIGH' : 'UNKNOWN', 'No'),
    card('Technician Intelligence', biz !== 'UNAVAILABLE' ? `${biz.assignedBookings} of ${biz.bookingsTotal} bookings carry an assignee.` : 'Technician data is UNAVAILABLE in this layer today.', biz !== 'UNAVAILABLE' ? ['OS booking store (same process)'] : [unavailable], 'live (this request)', 'Technician capacity drives booking promises.', 'Keep assignments recorded on the booking so this card stays factual.', 'UNKNOWN until data connects.', biz !== 'UNAVAILABLE' ? 'MEDIUM' : 'UNKNOWN', 'No'),
    card('Inventory Intelligence', `${ctx.infodex.compatibilityPending} of ${ctx.infodex.compatibilityRecords} compatibility records are PENDING verification.`, ['compatibility verification breakdown'], 'live (this request)', 'Unverified fitment must never be presented as fact to a customer.', 'Verify records as supplier feeds (Marcone, PartsTown) connect.', 'Fewer wrong-part orders and returns.', 'HIGH', 'No'),
    card('Financial Intelligence', 'Financial figures are UNAVAILABLE in this layer today.', [unavailable], 'n/a', 'Financial guidance without source data would be invention.', 'Connect the QuickBooks/Service OS finance read to light this card up.', 'UNKNOWN until data connects.', 'UNKNOWN', 'Yes — owner connects the data source'),
    card('Competitor Intelligence', 'No competitor dataset is connected; no claims are made.', ['no source connected'], 'n/a', 'Competitor claims without a dataset would be invention.', 'Connect a research source before this card reports findings.', 'UNKNOWN until data connects.', 'UNKNOWN', 'Yes — owner approves the source'),
    card('Knowledge Intelligence', `${ctx.infodex.deviceModels} device model families are indexed across the brands Top Speed services.`, ['device model count'], 'live (this request)', 'Model coverage decides whether identification can answer at all.', 'Expand model families per brand as real data arrives.', 'Higher identification hit-rate.', 'MEDIUM', 'No'),
    card('Executive Intelligence', `Service OS bridge: ${ctx.serviceOs.state}. OpenAI engine: ${ctx.openAi}.`, ['same-process bridge state', 'env key presence (value never read)'], 'live (this request)', 'The executive picture is connection state plus verified counts — nothing invented.', 'Keep providers honest: NOT_CONFIGURED until wired and verified.', 'Reasoning quality step-change when connected.', 'HIGH', 'Yes — owner provides the API key')
  ];
  const out = { facts: [`${ctx.infodex.catalogRecords} catalog records`, `${ctx.infodex.deviceModels} device model families`, `Service OS bridge ${ctx.serviceOs.state}`], estimates: [], unknowns: ['Revenue and financial figures — sources not connected'], cards };
  const problems = validateOutput(out, ctx);
  await audit(actor, 'INSIGHTS', null, { cards: cards.length, problems: problems.length });
  return { ...out, validationProblems: problems, context: ctx };
}

export async function recommendations(actor) {
  const ctx = buildContext();
  const recs = [];
  if (ctx.infodex.compatibilityPending > 0) recs.push({ priority: 1, title: 'Verify pending compatibility records', evidence: `${ctx.infodex.compatibilityPending} compatibility records at PENDING`, impact: 'Fitment answers become citable facts', approvalRequired: 'No' });
  if (ctx.openAi === 'NOT_CONFIGURED') recs.push({ priority: 2, title: 'Connect the OpenAI key for the reasoning engine', evidence: 'Executive Insight card: OpenAI NOT_CONFIGURED', impact: 'Guide upgrades from local graph answers to the Responses engine', approvalRequired: 'Yes — owner provides the key' });
  if (ctx.demand.searches7d === 0) recs.push({ priority: 3, title: 'Evidence missing: no searches in the last 7 days', evidence: 'search log 7d count is 0 on the starter index', impact: 'Demand-led record creation has nothing to work from yet', approvalRequired: 'No' });
  await audit(actor, 'RECOMMENDATIONS', null, { count: recs.length });
  return { recommendations: recs.slice(0, 5), rule: 'Small prioritized list; every item links to evidence or states that evidence is missing.' };
}

export async function predict(actor) {
  const byDay = {};
  for (const s of searches) { const d = String(s.at).slice(0, 10); byDay[d] = (byDay[d] || 0) + 1; }
  const series = Object.entries(byDay).sort().map(([day, n]) => ({ day, searches: n }));
  if (series.length < 2) {
    await audit(actor, 'PREDICT', null, { outcome: 'UNKNOWN' });
    return { forecast: null, label: 'UNKNOWN', reason: 'Fewer than 2 days of recorded searches — a forecast would be invention.', series };
  }
  const avg = series.reduce((a, b) => a + b.searches, 0) / series.length;
  await audit(actor, 'PREDICT', null, { outcome: 'ESTIMATE', avg });
  return { forecast: { nextDaySearches: Math.round(avg) }, label: 'ESTIMATE', method: 'Mean of recorded daily searches; a scenario, not a guarantee.', series };
}

export function searchIndex(q, actor) {
  const needle = String(q || '').toLowerCase();
  searches.push({ q: String(q || ''), at: new Date().toISOString() });
  const hits = [];
  for (const c of catalog) if ((c.title + ' ' + c.kind).toLowerCase().includes(needle)) hits.push({ type: 'catalog', title: c.title, verificationStatus: c.verificationStatus, sponsored: c.sponsored, sponsoredLabel: c.sponsored ? 'SPONSORED' : null });
  for (const m of DEVICE_MODELS) if ((m.model + ' ' + m.brand + ' ' + m.family).toLowerCase().includes(needle)) hits.push({ type: 'model', title: `${m.brand} ${m.model} — ${m.family}`, sponsored: false, sponsoredLabel: null });
  for (const mn of MANUALS) if (mn.title.toLowerCase().includes(needle)) hits.push({ type: 'manual', title: mn.title, model: mn.model, sponsored: false, sponsoredLabel: null });
  return { q, results: hits, recorded: true };
}

export async function runTool({ tool, params = {}, tier, authorized }, actor) {
  const t = TOOLS.find(x => x.name === tool);
  if (!t) return { status: 404, body: { error: 'TOOL_NOT_FOUND' } };
  const allowed = ROLE_TIERS[tier] || [];
  if (!allowed.includes(t.tier)) { await audit(actor, 'TOOL_DENIED', tool, { reason: 'ROLE', tier: t.tier }); return { status: 403, body: { error: 'PERMISSION_DENIED', tool, tier: t.tier } }; }
  if (t.tier !== 'READ' && authorized !== true) { await audit(actor, 'TOOL_DENIED', tool, { reason: 'APPROVAL_REQUIRED', tier: t.tier }); return { status: 403, body: { error: 'APPROVAL_REQUIRED', tool, tier: t.tier, note: 'Consequential actions require explicit authorization.' } }; }
  let result;
  if (tool === 'business.snapshot') result = buildContext();
  else if (tool === 'catalog.create_draft') {
    const rec = { id: id('cat'), kind: String(params.kind || 'GUIDE').toUpperCase(), title: String(params.title || 'Untitled draft'), sourceType: 'FIRST_PARTY', verificationStatus: 'PENDING', sponsored: false, payload: params.payload || {} };
    catalog.push(rec);
    result = { id: rec.id, status: 'DRAFT', verification: 'PENDING' };
    await audit(actor, 'DRAFT_CREATED', rec.id, { tool });
  } else if (tool === 'booking.create_draft') {
    const draft = { id: id('bkd'), name: params.name || null, phone: params.phone || null, service: params.service || null, city: params.city || null, note: 'Agent draft — Service OS confirms.', at: new Date().toISOString() };
    bookingDrafts.push(draft);
    result = { id: draft.id, status: 'DRAFT', confirmAt: 'https://topspeedserviceos.com/book' };
    await audit(actor, 'DRAFT_CREATED', draft.id, { tool });
  } else if (tool === 'infodex.search' || tool === 'infodex.identify') {
    result = { note: 'Use POST /intelligence/search — read tools execute on that route.', executed: false };
  } else {
    return { status: 501, body: { error: 'CONNECTOR_NOT_CONFIGURED', tool, note: 'OWNER-tier connectors are not wired; the action was not executed.' } };
  }
  await audit(actor, 'TOOL_EXECUTED', tool, { tier: t.tier });
  return { status: 200, body: { tool, tier: t.tier, result } };
}

export function summary() {
  const ctx = buildContext();
  return {
    connections: { total: CONNECTIONS.length, connected: CONNECTIONS.filter(c => c.state === 'CONNECTED').length },
    providers: providerStates(),
    catalog: { records: catalog.length, verified: catalog.filter(c => c.verificationStatus === 'VERIFIED').length },
    demand: ctx.demand,
    dispatcherBoard: dispatcherBoard().available ? 'READABLE' : 'UNAVAILABLE'
  };
}

export function catalogList() { return catalog; }
export function knowledgeIndex() {
  return { manufacturers: MANUFACTURERS, brands: APPLIANCE_BRANDS, devices: DEVICES, models: DEVICE_MODELS, parts: PARTS, compatibility: COMPATIBILITY, manuals: MANUALS, services: SERVICES };
}
