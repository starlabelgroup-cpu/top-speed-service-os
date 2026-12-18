// ─── PulseStreet Partnership Playbook layer (PT-439, 2026-12-10) ────
// the Owner's PulseStreet Partnership Playbook PDF + Codex ZIP integrated
// additively into the live PulseStreet system (PT-423 base +
// Enterprise). The PDF and the ZIP's plan.md carry the same playbook;
// the ZIP's Python/SQLite pilot was read as reference, never run.
//
// Honesty gates (the playbook's own framing, kept):
//  - "Planning proposals, not confirmed partnerships or verified
//    market prices." Every rate, split, budget and projection below
//    is PROPOSED — the Owner has not adopted any of it. The locked
//    repair price book and the approved Everywhere/Ad Share rate
//    card are unchanged and govern where they apply.
//  - No partner is invented, contacted or enrolled from here.
//    Prospect records are staff-entered CRM records only; named
//    prospects from earlier discussion stay UNVERIFIED until staff
//    confirm address/phone/decision-maker/permission independently.
//  - Payments stay NOT_CONNECTED: commission/revenue figures are
//    records and examples, never charges or payouts. The ZIP
//    pilot's fixed 1500-cent ledger credit is NOT adopted — splits
//    are supplied per record (PulseRevenue rule) or shown as the
//    playbook's PROPOSED ranges.
//  - Partner protection is enforced before publication (the
//    playbook's rule): a campaign category on a partner's blocked
//    list is refused, and tightening protection flags existing
//    campaigns for review (the ZIP pilot's delete-on-protect,
//    softened to flag-for-review so nothing is silently destroyed).
//  - Bookings still belong to Book OS; a partnership referral is an
//    attribution record, never a parallel booking. Consent is
//    required before any customer contact record is accepted.

import { randomUUID } from 'node:crypto';

export const PARTNERSHIP_STATUS = 'PROPOSED';
export const PARTNERSHIP_NOTES = {
  proposed: 'Partnership Playbook content is PROPOSED planning material — not confirmed partnerships, not verified market prices, and not adopted rates. The Owner has not adopted these splits or prices.',
  payments: 'Payments are NOT_CONNECTED. Commission and revenue figures are records/examples only — no charge, payout or settlement executes from PulseStreet.',
  outreach: 'No outreach is sent from here. Prospect records are staff-entered; verify address, phone, decision maker and permission independently before any contact.',
  protection: 'Partner category exclusions are enforced before publication: a blocked category is refused, and tightening protection flags existing campaigns for staff review.',
  consent: 'A customer contact record requires explicit consent (ZIP pilot rule). Bookings themselves are created only in Book OS.',
  example: 'Revenue and recruitment figures are worked examples assuming full sell-through / no churn — not forecasts.',
};

// §1 Partner categories and placement surfaces.
export const PARTNER_CATEGORIES = [
  { category: 'Laundromats', placements: ['screens', 'WiFi', 'BookPOS'], decisionMaker: 'Owner' },
  { category: 'Appliance stores', placements: ['counter', 'booking', 'installation', 'overflow repair'], decisionMaker: 'Owner' },
  { category: 'Parts distributors', placements: ['screens', 'receipts', 'technician recruitment', 'SpeedStock Pro'], decisionMaker: 'Branch manager' },
  { category: 'Apartments', placements: ['QR/NFC'], decisionMaker: 'Property manager' },
  { category: 'Property managers', placements: ['booking', 'maintenance accounts'], decisionMaker: 'Property manager / operations director' },
  { category: 'Furniture and home improvement stores', placements: ['counter', 'print'], decisionMaker: 'Owner / store manager' },
  { category: 'Storage', placements: ['screens', 'moving referrals'], decisionMaker: 'Owner / facility manager' },
  { category: 'Supermarkets', placements: ['screens', 'receipts'], decisionMaker: 'Marketing manager' },
  { category: 'Malls', placements: ['kiosks'], decisionMaker: 'Specialty leasing / media manager' },
  { category: 'Convenience stores and gas stations', placements: ['quick QR', 'receipt promotions'], decisionMaker: 'Owner' },
  { category: 'Car washes, salons and barbers', placements: ['waiting-room media'], decisionMaker: 'Owner' },
  { category: 'Check-cashing stores', placements: ['print', 'screens'], decisionMaker: 'Owner / manager' },
  { category: 'Real estate offices', placements: ['booking', 'invoices'], decisionMaker: 'Broker / office manager' },
  { category: 'Movers', placements: ['invoices', 'receipts'], decisionMaker: 'Owner' },
  { category: 'Hotels', placements: ['guest services', 'commercial repair'], decisionMaker: 'General manager / chief engineer' },
  { category: 'Plazas / shopping centers', placements: ['screens', 'kiosks', 'tenant media'], decisionMaker: 'Plaza commercial manager' },
  { category: 'National retailers', placements: ['counter', 'screens', 'referrals'], decisionMaker: 'Strategic partnerships' },
  { category: 'Manufacturers', placements: ['service network', 'warranty referrals'], decisionMaker: 'Service network manager' },
];

// §2 Acquisition order — 81-prospect first wave, owner-operated first.
export const ACQUISITION_ORDER = [
  { category: 'Appliance stores', prospects: 5 }, { category: 'Laundromats', prospects: 5 },
  { category: 'Parts stores', prospects: 3 }, { category: 'Property managers', prospects: 5 },
  { category: 'Apartments', prospects: 10 }, { category: 'Furniture/mattress stores', prospects: 5 },
  { category: 'Salons', prospects: 10 }, { category: 'Convenience stores', prospects: 10 },
  { category: 'Storage', prospects: 5 }, { category: 'Supermarkets', prospects: 10 },
  { category: 'Plazas', prospects: 5 }, { category: 'Malls', prospects: 2 },
  { category: 'National retailers', prospects: 3 }, { category: 'Manufacturers', prospects: 3 },
];

// §3 Physical distribution + the ten Share commercial models.
export const DISTRIBUTION = [
  { surface: 'PulseScreen', hardware: 'Existing partner TVs' },
  { surface: 'PulseCounter', hardware: 'Counter tablets' },
  { surface: 'PulseScan / PulseTap', hardware: 'QR / NFC points' },
  { surface: 'Service Hub', hardware: 'Kiosks + BookPOS' },
  { surface: 'PulseReceipt', hardware: 'Printed / digital receipts' },
];
export const SHARE_MODELS = [
  { model: 'AdShare', meaning: 'Reciprocal ads (the adopted Everywhere Ad Share program — this playbook rides it, does not replace it)' },
  { model: 'RevenueShare', meaning: 'Share of attributable advertising proceeds (PROPOSED 20–30%)' },
  { model: 'BookShare', meaning: 'Completed-booking commission (PROPOSED $10–25 per eligible completed job)' },
  { model: 'ScreenShare', meaning: 'Partner TV inventory shared into the network' },
  { model: 'SpaceShare', meaning: 'Physical placement space (counter, wall, window)' },
  { model: 'ServiceShare', meaning: 'Overflow repair work routed to/from partners' },
  { model: 'CustomerShare', meaning: 'Consent-based customer promotions only' },
  { model: 'RetailShare', meaning: 'Replacement referrals returned to the retailer' },
  { model: 'SupplyShare', meaning: 'Preferred parts supply integration' },
  { model: 'NetworkShare', meaning: 'Approved introductions between partners' },
];

// §4 Partner protection rules (enforced pre-publication, see check).
export const PROTECTION_RULES = [
  { category: 'Laundromats', rule: 'Promote wash-and-fold; restrict competing ads' },
  { category: 'Retailers', rule: 'Replacement referrals returned to the retailer' },
  { category: 'Repair firms', rule: 'White-label overflow only' },
  { category: 'Distributors', rule: 'Preferred supplier integration' },
  { category: 'Property managers', rule: 'Approve tenant repairs before dispatch' },
  { category: 'Malls', rule: 'Tenant / category exclusions honoured' },
];

// §5 Network flow + initial 100-location mix + worked example.
export const NETWORK_FLOW = 'Exchange > Screen/Counter/Print/WiFi/Receipt/Tap > BookPOS/Book OS > Service OS CRM/dispatch/technicians > completed services, commissions, ad revenue and intelligence';
export const INITIAL_MIX_100 = [
  { category: 'Laundromats', locations: 20 }, { category: 'Apartments', locations: 20 },
  { category: 'Appliance stores', locations: 15 }, { category: 'Convenience stores', locations: 10 },
  { category: 'Salons', locations: 10 }, { category: 'Property offices', locations: 10 },
  { category: 'Distributors', locations: 5 }, { category: 'Furniture stores', locations: 5 },
  { category: 'Shopping centers', locations: 5 },
];
export function revenueExample({ locations = 100, placementsPerLocation = 5, placementCents = 2500, jobsPerLocation = 5, contributionCents = 6000 } = {}) {
  const adCents = locations * placementsPerLocation * placementCents;
  const jobCents = locations * jobsPerLocation * contributionCents;
  return {
    status: PARTNERSHIP_STATUS, locations, placementsPerLocation, placementCents, jobsPerLocation, contributionCents,
    adRevenueCents: adCents, jobContributionCents: jobCents, combinedCents: adCents + jobCents,
    note: 'Worked example before publisher commissions, overhead, taxes and remaining costs. Assumes full sell-through — not a forecast.',
  };
}

// §6 Pilot budgets (PROPOSED spend plans — nothing is purchased here).
export const PILOT_BUDGETS = [
  { name: 'Pilot — $525', totalCents: 52500, lines: [
    { item: '10 partner TVs (existing)', cents: 0 }, { item: '50 NFC tags', cents: 5000 },
    { item: '50 QR displays', cents: 7500 }, { item: '5 signage devices', cents: 20000 },
    { item: '2 tablets', cents: 15000 }, { item: 'Hosting', cents: 5000 }] },
  { name: 'Lean pilot — $100', totalCents: 10000, lines: [
    { item: '20 QR displays', cents: 3000 }, { item: 'Proposals', cents: 1500 },
    { item: 'Cards', cents: 1500 }, { item: 'NFC tags', cents: 1000 },
    { item: 'Transport', cents: 3000 }, { item: 'Existing phone/site', cents: 0 }] },
];

// §7 Founding partner offer (PROPOSED, subject to written terms).
export const FOUNDING_OFFER = {
  status: PARTNERSHIP_STATUS,
  terms: '30-day pilot, $0 upfront, no long-term commitment; free Speed Local profile, QR display, cross-promotions, tracked referrals, approved advertising opportunities, booking page, competitor restrictions and monthly report. Subject to written terms.',
  pitch: 'Top Speed Service OS is establishing PulseStreet to help local businesses attract customers through cross-advertising and referral opportunities. Your business controls approved advertising categories. May I speak with the owner?',
};

// §8 Preparation, minimum launch, prospect CRM fields, sales process.
export const PREPARATION = ['partner website', 'registration', 'publisher dashboard', 'BookPOS', 'unique IDs and QR links', 'signage player', 'agreement', 'protection rules', 'commission reporting', 'ad approval'];
export const MINIMUM_LAUNCH = ['registration', 'QR', 'booking', 'agreement', 'reporting'];
export const PROSPECT_FIELDS = ['name', 'address', 'owner', 'contact', 'trafficEstimate', 'tvs', 'counterSpace', 'inventory', 'status'];
export const SALES_PROCESS = ['prepare demo kit (phone/tablet, cards, one-page proposal, sample QR)', 'walk in', 'demonstrate scan, screen rotation, assisted booking and earnings', 'negotiate', 'sign', 'register', 'install', 'launch', 'track', 'compensate', 'renew'];

// §9 Terms (PROPOSED ranges) + identifier scheme.
export const PROPOSED_TERMS = [
  { model: 'Reciprocal advertising', terms: 'Ads exchanged, no cash' },
  { model: 'BookShare', terms: '$10–25 per eligible completed job (PROPOSED)' },
  { model: 'RevenueShare', terms: '20–30% of attributable advertising revenue (PROPOSED)' },
  { model: 'Fixed placement', terms: 'Negotiated per placement' },
  { model: 'Retail reciprocal', terms: 'Replacement referrals returned to retailer' },
  { model: 'Strategic', terms: 'Custom written terms' },
];
export const AGREEMENT_CHECKLIST = ['permissions', 'payment schedule', 'exclusions', 'equipment ownership', 'privacy', 'cancellation', 'liability', 'service responsibilities', 'verify BTR (business tax receipt)', 'verify insurance', 'verify signage permission', 'paid-referral disclosures'];
export const ID_SCHEME = [
  { kind: 'partner', format: 'PS-P000001' }, { kind: 'location', format: 'PS-FL-BRW-0001' },
  { kind: 'screen', format: 'PS-SCR-000001' }, { kind: 'placement', format: 'PS-QR-000001' },
  { kind: 'terminal', format: 'PS-POS-000001' }, { kind: 'referral', format: 'PS-REF-000001' },
];
const ID_PREFIX = { partner: 'PS-P', screen: 'PS-SCR-', placement: 'PS-QR-', terminal: 'PS-POS-', referral: 'PS-REF-' };
export function partnershipId(kind, seq, territory = 'BRW') {
  if (!Number.isInteger(seq) || seq < 1) throw Object.assign(new Error('seq must be a positive integer'), { status: 400, code: 'INVALID_SEQ' });
  if (kind === 'location') return `PS-FL-${territory}-${String(seq).padStart(4, '0')}`;
  const prefix = ID_PREFIX[kind];
  if (!prefix) throw Object.assign(new Error(`unknown id kind: ${kind}`), { status: 400, code: 'INVALID_ID_KIND' });
  return prefix + String(seq).padStart(6, '0');
}

// §10 Territory targets, 90-day schedule, daily rhythm, resources.
export const CITY_TARGETS_100 = [
  { city: 'Lauderhill', locations: 20 }, { city: 'Lauderdale Lakes', locations: 15 },
  { city: 'Sunrise', locations: 15 }, { city: 'Tamarac', locations: 10 },
  { city: 'North Lauderdale', locations: 10 }, { city: 'Plantation', locations: 10 },
  { city: 'Oakland Park', locations: 10 }, { city: 'Fort Lauderdale', locations: 10 },
];
export const SCHEDULE_90 = [
  { days: '1–7', goal: 'Preparation + 50 prospects identified' },
  { days: '8–14', goal: '5 signed partners' },
  { days: '15–30', goal: '10 active locations' },
  { days: '31–60', goal: '30 active locations' },
  { days: '61–90', goal: '50 active locations + paying advertisers' },
];
export const DAILY_RHYTHM = [
  { time: '08:00', block: 'Research' }, { time: '09:00', block: 'Calls' },
  { time: '10:00–12:00', block: 'Appliance / distributor visits' }, { time: '12:00', block: 'Follow-ups' },
  { time: '13:00–15:00', block: 'Laundromat / retail visits' }, { time: '15:00', block: 'Property appointments' },
  { time: '16:00', block: 'Installs' }, { time: '17:00', block: 'CRM updates' },
];
export const LOCAL_RESOURCES = [
  { name: 'Broward economic development', note: 'Verify current contact before use' },
  { name: 'Florida SBDC at FAU', note: 'Verify current contact before use' },
  { name: 'Greater Sunrise Chamber', note: 'Verify current contact before use' },
];
export function acquisitionExample({ visitsPerDay = 10, days = 22, conversionRate = 0.1, activationCents = 1500, months = 3 } = {}) {
  const partnersPerMonth = visitsPerDay * days * conversionRate;
  return {
    status: PARTNERSHIP_STATUS, visitsPerDay, days, conversionRate,
    partnersPerMonth, activationRevenueCents: Math.round(partnersPerMonth * activationCents),
    partnersOverPeriod: partnersPerMonth * months,
    note: 'Worked example (10 visits × 22 days × 10% = 22 partners/month; $15 activation = $330; 66 over 90 days) excluding churn — not a forecast.',
  };
}

// §11 Acquisition department + launch checklist.
export const ACQUISITION_DEPARTMENT = ['Acquisition', 'Advertiser sales', 'Location development', 'Installation', 'Onboarding', 'Account management', 'Commissions', 'Compliance'];
export const LAUNCH_CHECKLIST = ['offer', 'proposal', 'agreement', 'QR demo', 'registration', 'CRM', 'print 20 displays', 'identify 25 prospects', 'visit 10', 'sign first partner', 'activate first location', 'track first completed referral', 'first five appliance stores and five laundromats personally', 'publisher, advertiser and service-provider networks develop together'];

// §12 Gateway partnerships + anchor order.
export const GATEWAY_PARTNERS = ['Commercial property managers', 'Multi-location laundromats', 'Apartment managers', 'Appliance distributors', 'Franchise operators', 'Convenience distributors', 'POS providers', 'ATM operators', 'Vending operators', 'Signage companies', 'Commercial internet providers', 'Associations', 'Cleaners', 'Commercial refrigeration companies'];
export const ANCHOR_ORDER = ['Multi-location appliance retailer', 'Laundromat operator', 'Parts distributor', 'Property manager', 'Plaza manager'];

// §13 Partner levels (PROPOSED price bands) + product family.
export const PARTNER_LEVELS = [
  { level: 'Access', surface: 'QR/NFC', proposedBand: '$5–25' },
  { level: 'Media', surface: 'Existing TVs', proposedBand: '$0–75' },
  { level: 'Booking', surface: 'Terminals (BookPOS)', proposedBand: '$75–300' },
  { level: 'Destination', surface: 'Kiosks', proposedBand: '$500–3,000+' },
  { level: 'Enterprise', surface: 'Custom', proposedBand: 'Custom' },
];
export const PRODUCT_FAMILY = ['PulseATM', 'PulseVend', 'PulsePOS', 'PulseKiosk', 'PulseScreen', 'PulseMenu', 'PulseWiFi', 'PulseReceipt', 'PulseFuel', 'PulseLift', 'PulseLocker', 'PulseCharge', 'PulseWait', 'PulseVoice', 'PulseWeb', 'PulseApp', 'PulseFleet', 'PulseCart', 'PulseWindow', 'PulseDirectory']
  .map((name) => ({ name, status: 'PROPOSED — equipment owner and vendor permission required before any deployment' }));

// §14 Audience dwell (illustrative) + 8-criterion prospect scoring.
export const DWELL_MINUTES = [
  { venue: 'Laundry', min: 45, max: 90 }, { venue: 'Auto repair', min: 30, max: 90 },
  { venue: 'Barber', min: 20, max: 60 }, { venue: 'Medical', min: 15, max: 60 },
  { venue: 'Restaurant', min: 20, max: 45 }, { venue: 'Appliance / supermarket', min: 15, max: 40 },
  { venue: 'Convenience', min: 2, max: 10 }, { venue: 'Fuel', min: 3, max: 8 },
];
export const SCORE_CRITERIA = ['traffic', 'relevance', 'ownerAccessibility', 'equipment', 'booking', 'advertising', 'expansion', 'lowConflict'];
export function scoreProspect(scores) {
  const errors = [];
  let total = 0;
  for (const key of SCORE_CRITERIA) {
    const v = scores?.[key];
    if (!Number.isInteger(v) || v < 0 || v > 10) errors.push(`${key} must be an integer 0..10`);
    else total += v;
  }
  if (errors.length) throw Object.assign(new Error('Invalid prospect scores'), { status: 400, code: 'INVALID_SCORES', validation: { valid: false, errors } });
  const grade = total >= 64 ? 'A' : total >= 48 ? 'B' : total >= 32 ? 'C' : 'D';
  return { total, max: 80, grade, criteria: SCORE_CRITERIA, note: 'Long dwell favours video; short dwell favours QR. Example from the playbook: 8+9+8+7+9+8+6+8 = 63/80 (grade B).' };
}

// §15 Industry programs + circular economy.
export const INDUSTRY_PROGRAMS = ['Laundry', 'Appliance', 'Residential', 'Property', 'Retail', 'Supply', 'Auto', 'Hospitality', 'Commercial', 'Mall', 'Franchise', 'Community', 'Office', 'Marketplace']
  .map((name) => ({ name, status: 'PROPOSED — separate landing page and terms per program' }));
export const CIRCULAR_ECONOMY = 'Retailer refers repair; technician buys parts; replacement goes back to the retailer; laundry provides temporary service. No forced referrals.';

// §16 Business passport + recruitment math (one-time rewards only).
export const BUSINESS_PASSPORT = ['PulseID', 'Profile', 'Locations', 'Inventory', 'Wallet (ledger)', 'Bookings', 'Rewards', 'Connect', 'Analytics', 'Contract', 'Verify', 'Support', 'Exchange', 'Protect'];
export function recruitmentExample({ founding = 10, introductionsEach = 3, conversionRate = 0.3, rounds = 4 } = {}) {
  const r = introductionsEach * conversionRate;
  let total = 0;
  for (let i = 0; i <= rounds; i += 1) total += founding * (r ** i);
  return {
    status: PARTNERSHIP_STATUS, founding, introductionsEach, conversionRate, rounds,
    cumulativePartners: Math.round(total),
    formula: 'N × sum((introductions × conversion)^i)',
    note: 'Worked example: 10 founding, 3 introductions each, 30% conversion ≈ 41 partners after four rounds. Unique introductions, no churn assumed. One-time activation rewards only — no multi-level compensation.',
  };
}

// §17 Territory codes BRW-01..08.
export const TERRITORIES = [
  { code: 'BRW-01', cities: ['Lauderhill', 'Lauderdale Lakes', 'Sunrise'] },
  { code: 'BRW-02', cities: ['Tamarac', 'Coral Springs', 'Parkland'] },
  { code: 'BRW-03', cities: ['Margate', 'Coconut Creek', 'North Lauderdale'] },
  { code: 'BRW-04', cities: ['Pompano Beach', 'Deerfield Beach', 'Lighthouse Point'] },
  { code: 'BRW-05', cities: ['Fort Lauderdale', 'Oakland Park', 'Wilton Manors'] },
  { code: 'BRW-06', cities: ['Weston', 'Davie', 'Cooper City'] },
  { code: 'BRW-07', cities: ['Plantation', 'Hollywood', 'Dania Beach'] },
  { code: 'BRW-08', cities: ['Pembroke Pines', 'Miramar', 'Hallandale Beach'] },
];
export const TERRITORY_ROLES = ['Territory manager', 'Acquisition', 'Ad sales', 'Installation', 'Providers'];

// §18 Monthly test pricing (PROPOSED) + growth milestones + metrics.
export const TEST_PRICING = [
  { item: 'Single location', proposed: '$25–99/mo' }, { item: 'Multi-location', proposed: '$149–499/mo' },
  { item: 'City', proposed: '$299–999/mo' }, { item: 'QR placement', proposed: '$15–49/mo' },
  { item: 'Receipts', proposed: '$49–199/mo' }, { item: 'Speed Local', proposed: '$19–49/mo' },
  { item: 'BookPOS', proposed: '$29–99/mo' }, { item: 'Signage', proposed: '$19–79/screen/mo' },
  { item: 'Enterprise', proposed: 'Custom' }, { item: 'Referrals', proposed: 'Negotiated' },
  { item: 'Video', proposed: 'Campaign-based' }, { item: 'Flyers', proposed: 'Volume-based' },
];
export const MILESTONES = [
  { month: 1, locations: 10 }, { month: 3, locations: 50 }, { month: 6, locations: 150 },
  { month: 9, locations: 300 }, { month: 12, locations: 500 }, { month: 18, locations: 1000 },
];
export const TRACKED_METRICS = ['active placements', 'leads', 'completed jobs', 'occupancy', 'retention', 'acquisition cost', 'net contribution'];

// §19 Software modules, departments, divisions, connected systems.
export const SOFTWARE_MODULES = ['Prospect', 'CRM', 'Outreach', 'Pitch', 'Proposal', 'Contract', 'Onboard', 'Install', 'Device OS', 'Publisher OS', 'Exchange', 'BookPOS', 'Attribution', 'Settlement', 'Intelligence', 'Territory OS', 'Protect', 'Audit'];
export const DEPARTMENTS = ['Partners', 'Advertisers', 'Enterprise', 'Territories', 'Installations', 'Account Services'];
export const DIVISIONS = ['Technologies', 'Exchange', 'Partners', 'Intelligence', 'Manufacturing (future)', 'Local', 'Enterprise', 'Capital (proposed financing)', 'Commerce', 'Services', 'Media', 'Connect'];
export const CROSS_LINKS = [
  { system: 'FLY', path: '/fly', relation: 'Owned-network ad serving — PulseStreet screens are FLY placement inventory by reference' },
  { system: 'Everywhere / Ad Share', path: '/everywhere', relation: 'Adopted rate card + credit schedule govern partner advertising; playbook splits stay PROPOSED' },
  { system: 'BookPOS', path: '/bookpos', relation: 'Counter booking terminal for partner locations; payments NOT_CONNECTED there too' },
  { system: 'Book OS', path: '/book', relation: 'Single booking authority — partnership referrals attribute into Book OS, never a parallel booking' },
  { system: 'Speed Local / Laundry Pro / Appliance Connect / Appliance Pro', path: '/navigator', relation: 'Connected via approved interfaces only (playbook §19)' },
];

// §20 Prior named prospects — UNVERIFIED, no outreach completed.
export const UNVERIFIED_PROSPECTS = [
  { name: 'Soaphia Laundromat', status: 'UNVERIFIED — confirm address, phone, decision maker and permission independently' },
  { name: 'South Florida Appliance', status: 'UNVERIFIED — confirm address, phone, decision maker and permission independently' },
  { name: 'Swap Shop', status: 'UNVERIFIED — confirm address, phone, decision maker and permission independently' },
];

// ─── Prospect workflow (ZIP pilot semantics, Service OS rails) ──────
// ZIP pilot: partners prospect → active; booking requires active
// partner + consent; completion credits a ledger once (idempotent);
// campaign requires operator approval + category not blocked;
// protect() replaces blocked list and removes existing campaigns.
// Here: records ride PulseEntRecord kinds; completion credit is a
// records-only entry at a staff-supplied amount (never the pilot's
// fixed 1500¢, never paid); protect flags campaigns for review.

export const PROSPECT_STATUSES = ['prospect', 'contacted', 'negotiating', 'signed', 'installing', 'active', 'paused', 'declined'];
const TRANSITIONS = {
  prospect: ['contacted', 'declined'], contacted: ['negotiating', 'declined'],
  negotiating: ['signed', 'declined'], signed: ['installing', 'declined'],
  installing: ['active', 'paused'], active: ['paused'], paused: ['active', 'declined'], declined: [],
};
export function validateProspectInput(input) {
  const errors = [];
  if (typeof input?.name !== 'string' || !input.name.trim() || input.name.length > 200) errors.push('name is required (1..200 chars)');
  if (typeof input?.category !== 'string' || !input.category.trim() || input.category.length > 120) errors.push('category is required');
  if (input?.territory != null && !TERRITORIES.some((t) => t.code === input.territory)) errors.push(`territory must be one of: ${TERRITORIES.map((t) => t.code).join(', ')}`);
  if (input?.blocked != null && (!Array.isArray(input.blocked) || !input.blocked.every((b) => typeof b === 'string' && b.length <= 120))) errors.push('blocked must be an array of category strings');
  if (input?.scores != null) { try { scoreProspect(input.scores); } catch (e) { errors.push(...(e.validation?.errors || [e.message])); } }
  return { valid: errors.length === 0, errors };
}

export function protectionCheck({ blocked = [], category, approved } = {}) {
  const list = (blocked || []).map((b) => String(b).trim().toLowerCase());
  if (approved !== true) return { permitted: false, reason: 'Operator approval is required before publication (playbook §4/§8).' };
  if (category && list.includes(String(category).trim().toLowerCase())) {
    return { permitted: false, reason: `Category "${category}" is on the partner's blocked list — refused before publication.` };
  }
  return { permitted: true, reason: 'Approved and category not blocked.' };
}

const KIND_PROSPECT = 'partnership-prospects';
const KIND_ACTIVITY = 'partnership-activity';
const KIND_REFERRAL = 'partnership-referrals';

export async function createProspect(repo, input, actorId = null) {
  const validation = validateProspectInput(input);
  if (!validation.valid) throw Object.assign(new Error('Invalid prospect'), { status: 400, code: 'INVALID_PROSPECT', validation });
  const existing = await repo.listEntRecords(KIND_PROSPECT);
  const record = {
    id: randomUUID(),
    partnerRef: partnershipId('partner', existing.length + 1),
    name: input.name.trim(), category: input.category.trim(),
    address: input.address ?? null, owner: input.owner ?? null, contact: input.contact ?? null,
    trafficEstimate: input.trafficEstimate ?? null, tvs: input.tvs ?? null,
    counterSpace: input.counterSpace ?? null, inventory: input.inventory ?? null,
    territory: input.territory ?? null, blocked: input.blocked ?? [],
    score: input.scores ? scoreProspect(input.scores) : null,
    status: 'prospect', verified: false,
    note: 'Staff-entered prospect record. Not a confirmed partner; verify independently before outreach. No outreach is sent from PulseStreet.',
    createdById: actorId, createdAt: new Date().toISOString(),
  };
  await repo.createEntRecord(KIND_PROSPECT, record);
  return { prospect: record };
}

export async function listProspects(repo) {
  const [prospects, activity] = await Promise.all([repo.listEntRecords(KIND_PROSPECT), repo.listEntRecords(KIND_ACTIVITY)]);
  const latest = new Map();
  for (const a of activity) if (a.type === 'status') latest.set(a.prospectId, a);
  return {
    prospects: prospects.map((p) => ({ ...p, status: latest.get(p.id)?.to || p.status })),
    activity,
  };
}

export async function transitionProspect(repo, prospectId, to, actorId = null) {
  const { prospects } = await listProspects(repo);
  const prospect = prospects.find((p) => p.id === prospectId);
  if (!prospect) throw Object.assign(new Error('Prospect not found'), { status: 404, code: 'PROSPECT_NOT_FOUND' });
  if (!PROSPECT_STATUSES.includes(to) || !(TRANSITIONS[prospect.status] || []).includes(to)) {
    throw Object.assign(new Error(`Cannot move ${prospect.status} → ${to}`), { status: 409, code: 'INVALID_TRANSITION' });
  }
  const entry = { id: randomUUID(), type: 'status', prospectId, from: prospect.status, to, actorId, createdAt: new Date().toISOString() };
  await repo.createEntRecord(KIND_ACTIVITY, entry);
  return { prospect: { ...prospect, status: to }, activity: entry };
}

export async function setProspectProtection(repo, prospectId, blocked, campaigns = []) {
  const { prospects } = await listProspects(repo);
  const prospect = prospects.find((p) => p.id === prospectId);
  if (!prospect) throw Object.assign(new Error('Prospect not found'), { status: 404, code: 'PROSPECT_NOT_FOUND' });
  if (!Array.isArray(blocked) || !blocked.every((b) => typeof b === 'string')) {
    throw Object.assign(new Error('blocked must be an array of category strings'), { status: 400, code: 'INVALID_PROTECTION' });
  }
  const entry = { id: randomUUID(), type: 'protect', prospectId, blocked, createdAt: new Date().toISOString() };
  await repo.createEntRecord(KIND_ACTIVITY, entry);
  const flagged = campaigns.filter((c) => c.category && blocked.map((b) => b.toLowerCase()).includes(String(c.category).toLowerCase()))
    .map((c) => ({ id: c.id, headline: c.headline, category: c.category, action: 'FLAGGED_FOR_REVIEW — not deleted; staff decide (ZIP pilot deleted; Service OS flags)' }));
  return { prospectId, blocked, flaggedCampaigns: flagged, note: PARTNERSHIP_NOTES.protection };
}

/** Referral attribution record — consent-gated, Book OS books. */
export async function createReferral(repo, input) {
  const { prospects } = await listProspects(repo);
  const prospect = prospects.find((p) => p.id === input?.prospectId);
  if (!prospect) throw Object.assign(new Error('Prospect not found'), { status: 404, code: 'PROSPECT_NOT_FOUND' });
  if (prospect.status !== 'active') throw Object.assign(new Error('Referrals require an active partner (ZIP pilot rule)'), { status: 409, code: 'PARTNER_NOT_ACTIVE' });
  if (input?.consent !== true || !String(input?.contact || '').trim() || !String(input?.service || '').trim()) {
    throw Object.assign(new Error('Contact, service and explicit consent are required'), { status: 400, code: 'CONSENT_REQUIRED' });
  }
  const existing = await repo.listEntRecords(KIND_REFERRAL);
  const record = {
    id: randomUUID(), referralRef: partnershipId('referral', existing.length + 1),
    prospectId: prospect.id, partnerRef: prospect.partnerRef,
    contact: String(input.contact).trim(), service: String(input.service).trim(), consent: true,
    status: 'requested', bookingReference: null,
    note: 'Attribution record only — the booking itself is created in Book OS; link its reference here when it exists. No message is sent from PulseStreet.',
    createdAt: new Date().toISOString(),
  };
  await repo.createEntRecord(KIND_REFERRAL, record);
  return { referral: record };
}

/** Completion credit — records-only, staff-supplied, idempotent. */
export async function completeReferral(repo, referralId, { cents, bookingReference } = {}) {
  const referrals = await repo.listEntRecords(KIND_REFERRAL);
  const referral = referrals.find((r) => r.id === referralId);
  if (!referral) throw Object.assign(new Error('Referral not found'), { status: 404, code: 'REFERRAL_NOT_FOUND' });
  const activity = await repo.listEntRecords(KIND_ACTIVITY);
  const prior = activity.find((a) => a.type === 'completion-credit' && a.referralId === referralId);
  if (prior) return { referral, credit: prior, duplicate: true, note: 'Already credited — completion is idempotent, no second entry.' };
  if (!Number.isSafeInteger(cents) || cents < 0) {
    throw Object.assign(new Error('cents must be a staff-supplied non-negative integer — no default split exists'), { status: 400, code: 'INVALID_MONEY' });
  }
  const credit = {
    id: randomUUID(), type: 'completion-credit', referralId, prospectId: referral.prospectId,
    cents, status: 'UNPAID', rail: 'NOT_CONNECTED', bookingReference: bookingReference ?? null,
    note: 'Records-only credit on the NOT_CONNECTED rail. PROPOSED BookShare range is $10–25 per eligible completed job — not adopted, not paid.',
    createdAt: new Date().toISOString(),
  };
  await repo.createEntRecord(KIND_ACTIVITY, credit);
  return { referral: { ...referral, status: 'completed' }, credit, duplicate: false };
}

export async function partnershipConsole(repo) {
  const [{ prospects, activity }, referrals] = await Promise.all([listProspects(repo), repo.listEntRecords(KIND_REFERRAL)]);
  return {
    generatedAt: new Date().toISOString(),
    status: PARTNERSHIP_STATUS,
    notes: PARTNERSHIP_NOTES,
    partnerCategories: PARTNER_CATEGORIES,
    acquisitionOrder: ACQUISITION_ORDER,
    acquisitionTotal: ACQUISITION_ORDER.reduce((s, r) => s + r.prospects, 0),
    distribution: DISTRIBUTION, shareModels: SHARE_MODELS, protectionRules: PROTECTION_RULES,
    networkFlow: NETWORK_FLOW, initialMix100: INITIAL_MIX_100, revenueExample: revenueExample(),
    pilotBudgets: PILOT_BUDGETS, foundingOffer: FOUNDING_OFFER,
    preparation: PREPARATION, minimumLaunch: MINIMUM_LAUNCH, prospectFields: PROSPECT_FIELDS, salesProcess: SALES_PROCESS,
    proposedTerms: PROPOSED_TERMS, agreementChecklist: AGREEMENT_CHECKLIST, idScheme: ID_SCHEME,
    cityTargets100: CITY_TARGETS_100, schedule90: SCHEDULE_90, dailyRhythm: DAILY_RHYTHM,
    localResources: LOCAL_RESOURCES, acquisitionExample: acquisitionExample(),
    acquisitionDepartment: ACQUISITION_DEPARTMENT, launchChecklist: LAUNCH_CHECKLIST,
    gatewayPartners: GATEWAY_PARTNERS, anchorOrder: ANCHOR_ORDER,
    partnerLevels: PARTNER_LEVELS, productFamily: PRODUCT_FAMILY,
    dwellMinutes: DWELL_MINUTES, scoreCriteria: SCORE_CRITERIA,
    industryPrograms: INDUSTRY_PROGRAMS, circularEconomy: CIRCULAR_ECONOMY,
    businessPassport: BUSINESS_PASSPORT, recruitmentExample: recruitmentExample(),
    territories: TERRITORIES, territoryRoles: TERRITORY_ROLES,
    testPricing: TEST_PRICING, milestones: MILESTONES, trackedMetrics: TRACKED_METRICS,
    softwareModules: SOFTWARE_MODULES, departments: DEPARTMENTS, divisions: DIVISIONS,
    crossLinks: CROSS_LINKS, unverifiedProspects: UNVERIFIED_PROSPECTS,
    prospectStatuses: PROSPECT_STATUSES,
    prospects, referrals,
    credits: activity.filter((a) => a.type === 'completion-credit'),
    counts: {
      prospects: prospects.length,
      activePartners: prospects.filter((p) => p.status === 'active').length,
      referrals: referrals.length,
      unpaidCreditCents: activity.filter((a) => a.type === 'completion-credit').reduce((s, a) => s + a.cents, 0),
    },
  };
}
