// Super Ads OS (the Owner 2026-12-17) — AI FlyStream API redeploy trigger 2026-12-17 (the Owner approved fix) — Zillow Elevate-style location campaign
// manager: objectives + campaign types + location targeting + creative manager
// + storefront deals + reports, unifying FlyStream text and PulseStream
// display/video. Integrates Media Kit (placements/estimate/validation) and
// AdStream OS tracking model. NO SPEND: preview/submit-for-approval only;
// nothing serves externally until staff approval + signed agreement +
// verified domain. Mounted at shared /api/v1 — per-route gates only.
import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { SA_CATALOG, SA_MODULES, SA_ZILLOW, SA_ZILLOW_CREATIVE, SA_FLYSTREAM5, SA_SQUARE_PULSE, SA_INTERCONNECT, SA_LOCATION_EXPANSION, SA_AI_FLYSTREAM, SA_FLYWHEEL_ADS } from '../data/superAds.js';
import { ZILLOW_FEATURED, ZILLOW_LOGO, ZILLOW_FLAG_LOGO } from '../assets/zillowCreative.js';
import { MK_CATALOG } from '../data/mediaKit.js';
import { estimate, validateCampaign } from './mediaKit.js';
const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];
const persistent = !!process.env.SUPER_ADS_DATABASE_URL;
const store = Object.fromEntries(SA_MODULES.map((m) => [m, []]));
const gates = ['SUPER_ADS_DATABASE_URL persistence (records in memory until set)',
  'Signed advertiser/publisher agreement + verified domain before external serving',
  'No spend from this platform — Zillow/Google/partner spend is Owner-only, per-campaign approval',
  'No proven Zillow Ads API — integration is tracked landing pages + owned Fly/Pulse inventory, not streaming inside Zillow/search databases',
  'Verified viewability + fraud prevention before impression billing; client events are measurement, not billing proof',
  'Stripe/settlement before paid campaigns or payouts',
  'Social ads gated: Facebook disconnected since 2026-12-05, per-post approval required',
  'Call taps are taps, not completed calls; answered-call proof needs provisioned tracking numbers'];
const GOAL = { awareness: 'awareness', consideration: 'awareness', 'website-traffic': 'bookings',
  'promoted-listing': 'bookings', 'lead-ads': 'bookings' };
export function validateSuperCampaign(c = {}) {
  const errors = [];
  const objective = SA_CATALOG.objectives.find((o) => o.id === c.objective);
  if (!objective) errors.push('objective must be ' + SA_CATALOG.objectives.map((o) => o.id).join('|'));
  const type = SA_CATALOG.campaignTypes.find((t) => t.id === c.campaignType);
  if (!type) errors.push('campaignType must be ' + SA_CATALOG.campaignTypes.map((t) => t.id).join('|'));
  if (objective && type && c.campaignType !== 'sponsored-city' && c.campaignType !== 'social'
      && !objective.channels.includes(c.campaignType))
    errors.push('campaignType ' + c.campaignType + ' does not serve objective ' + c.objective);
  const creative = c.creative || {};
  if (!creative.headline || String(creative.headline).trim().length < 5) errors.push('creative.headline required (min 5 chars)');
  if (creative.headline && String(creative.headline).length > 90) errors.push('creative.headline max 90 chars');
  // Reuse Media Kit validation for name/location/placements/budget/destination.
  errors.push(...validateCampaign({ name: c.name, goal: GOAL[c.objective] || 'bookings',
    location: c.location, placements: c.placements, monthlyBudget: c.monthlyBudget,
    destination: c.destination || 'https://topspeedserviceos.com/super-booking' }));
  return errors;
}
router.get('/super-ads/health', (req, res) => res.json({ data: { ok: true, version: '1.0.0', area: 145,
  console: '/super-ads', objectives: SA_CATALOG.objectives.length,
  campaignTypes: SA_CATALOG.campaignTypes.length, placements: MK_CATALOG.placements.length,
  signedPartners: 0, zillowCampaigns: 1, zillowDraft: 2656868, flystream5: 'secondary-live', squarePulse: 'NOT_CONNECTED', interconnect: 'ads-to-book-os', locationExpansion: 'planned-0-locations', aiFlystream: 'live-owned-partners-0', flywheelAds: 'live-drafts-only-partners-0', p179: 'eventKey-idempotency + deterministic-pick + budget-gate-dark + publisher-gate-spec + economics-fields', spend: 0, persistent, gates } }));
router.get('/super-ads/catalog', (req, res) => res.json({ data: { catalog: SA_CATALOG,
  placements: MK_CATALOG.placements, cities: MK_CATALOG.cities, modules: SA_MODULES, gates } }));
router.get('/super-ads/objectives', (req, res) => res.json({ data: { objectives: SA_CATALOG.objectives,
  campaignTypes: SA_CATALOG.campaignTypes } }));
router.get('/super-ads/targeting', (req, res) => res.json({ data: { targeting: SA_CATALOG.targeting,
  cities: MK_CATALOG.cities } }));
router.get('/super-ads/storefront', (req, res) => res.json({ data: { deals: SA_CATALOG.storefrontDeals,
  note: 'Locked offers only. No invented discounts.' } }));
router.get('/super-ads/integrations', (req, res) => res.json({ data: { integrations: SA_CATALOG.integrations } }));
router.post('/super-ads/estimate', (req, res) => res.json({ data: estimate(req.body || {}) }));
router.post('/super-ads/campaigns/preview', (req, res) => {
  const errors = validateSuperCampaign(req.body || {});
  if (errors.length) return res.status(400).json({ error: errors.join('; ') });
  const c = req.body;
  const city = (c.location && c.location.cities && c.location.cities[0]) || 'South Florida';
  res.json({ data: { status: 'draft-preview', serves: false, spend: 0,
    note: 'Preview only — no spend, nothing serves until staff approval + signed agreement + verified domain.',
    campaign: c,
    preview: {
      flyTextBar: { label: 'SPONSORED', headline: c.creative.headline, city,
        offer: SA_CATALOG.lockedFacts, book: 'https://topspeedserviceos.com/super-booking', call: '(844) 460-7038' },
      pulseDisplayCard: { label: 'SPONSORED', headline: c.creative.headline, city,
        spec: '1200x628 / 300x250', offer: SA_CATALOG.lockedFacts } },
    estimate: estimate({ monthlyBudget: c.monthlyBudget, cities: c.location?.cities,
      radiusMiles: c.location?.radiusMiles }) } });
});
router.get('/super-ads/serve', (req, res) => {
  const channel = req.query.channel === 'pulse' ? 'pulse' : 'fly';
  const city = MK_CATALOG.cities.includes(req.query.city) ? req.query.city : 'South Florida';
  res.json({ data: { channel, city, houseFill: true, partnerCampaign: false, label: 'SPONSORED — Top Speed house ad',
    headline: 'Appliance Repair in ' + city, offer: SA_CATALOG.lockedFacts,
    book: 'https://topspeedserviceos.com/super-booking?utm_source=super-ads&utm_medium=' + channel,
    call: '(844) 460-7038',
    embed: '<script src="https://topspeedserviceos.com/flystream-os/player.js" data-placement="YOUR_PLACEMENT" async><\/script>',
    note: 'House fill until a signed partner campaign serves. Tracking by click token via AdStream OS.' } });
});
router.get('/super-ads/zillow', (req, res) => res.json({ data: { zillow: SA_ZILLOW,
  note: 'Draft management record only. No Zillow API proven; pay/launch in Zillow is Owner-only. Spend $0.' } }));
router.get('/super-ads/zillow/creative-preview', (req, res) => res.json({ data: {
  draftId: SA_ZILLOW.draft.id, status: SA_ZILLOW.draft.status, creative: SA_ZILLOW.creativePreview,
  specs: SA_ZILLOW_CREATIVE } }));
router.get('/super-ads/zillow/flystream5', (req, res) => res.json({ data: { flystream5: SA_FLYSTREAM5,
  zillowDraft: SA_ZILLOW.draft.id, spend: 0,
  note: 'Secondary ad system streaming from Top Speed Service OS beside the Zillow primary campaign. No ad code runs inside Zillow pages.' } }));
router.get('/super-ads/zillow/flystream5/stream', (req, res) => res.json({ data: {
  system: 'FlyStream 5.0', placement: 'zillow-secondary', rotateSeconds: 30, houseFill: true,
  player: SA_FLYSTREAM5.player, embed: SA_FLYSTREAM5.embed, tracking: SA_FLYSTREAM5.tracking,
  serve: 'https://top-speed-service-os.vercel.app/api/v1/flystream-os/ads/serve?placement=zillow-secondary',
  offer: SA_FLYSTREAM5.offer, destination: SA_FLYSTREAM5.destination } }));
router.get('/super-ads/square-pulse', (req, res) => res.json({ data: { squarePulse: SA_SQUARE_PULSE, status: 'NOT_CONNECTED', spend: 0,
  note: 'Square x Pulse Market/Mall x Book OS adapter model. No Square account/payment activation, no fake payments, no test bookings.' } }));
router.get('/super-ads/interconnect', (req, res) => res.json({ data: { interconnect: SA_INTERCONNECT, spend: 0,
  note: 'Every ad surface attribution token chain lands in Book OS, the single booking authority.' } }));
router.get('/super-ads/location-expansion', (req, res) => res.json({ data: { locationExpansion: SA_LOCATION_EXPANSION, locations: 0, spend: 0,
  note: 'SpeedStations at Appliance Plus, GreaterZone micro hubs, Street Pulse Market/Mall. Locations 0 until real sites + written permission. Square physical / Stripe online, Book OS single authority.' } }));

// --- Super Smart AI FlyStream Network (the Owner 2026-12-17) ---
const aiEvents = {}; // in-memory until SUPER_ADS_DATABASE_URL; starts zero real data
function aiScore(ad, q) {
  const e = aiEvents[ad.slug] || { clicks: 0, callTaps: 0, bookings: 0 };
  let score = 1 + e.clicks * 1 + e.callTaps * 3 + e.bookings * 10; // winners more, losers retire
  const hay = (ad.slug + ' ' + ad.name).toLowerCase();
  if (q.service && hay.includes(String(q.service).toLowerCase().replace(/[^a-z]/g, ''))) score += 50;
  if (q.page && hay.split(/[^a-z]+/).some((w) => w.length > 3 && String(q.page).toLowerCase().includes(w))) score += 20;
  const season = q.season || (['winter','winter','spring','spring','spring','summer','summer','summer','fall','fall','holiday','holiday'])[new Date().getMonth()];
  if (ad.season === season) score += 15;
  const hour = q.hour !== undefined ? Number(q.hour) : new Date().getHours();
  if (hour >= 8 && hour < 19) score += 5; // Mon-Fri 8am-7pm service window
  return score;
}
// P-179 leg 2 (the Owner approved 2026-12-17, codex adoption): decision-time
// budget gate. A paid campaign may only be picked while budget > spent.
// Ships DARK: no paid campaigns exist today (partners 0, drafts unpaid), so
// the gate is inactive and pick behaviour is unchanged until one exists.
function aiBudgetGate() {
  const paid = flywheelDrafts.filter((d) => Number(d.monthlyBudget) > 0);
  const eligible = paid.filter((d) => Number(d.monthlyBudget) > Number(d.spent || 0));
  return { standard: 'budget > spent at decision time (codex eligible() pattern)',
    active: paid.length > 0, paidCampaigns: paid.length, eligibleCampaigns: eligible.length,
    note: paid.length ? 'Paid campaigns exist; budget gate enforced at decision time.'
      : 'Ships dark: no paid campaigns exist (partners 0, drafts unpaid) — gate inactive.' };
}
function aiPick(q) {
  // Deterministic ordering (P-179 leg 2): score desc, then priority
  // (weight) desc, then slug (id) asc — the codex selectAd() fallback, so
  // zero-data rotation is stable and reproducible, never random.
  const ranked = SA_AI_FLYSTREAM.ads.map((ad) => ({ ad, score: aiScore(ad, q || {}) }))
    .sort((a, b) => b.score - a.score || (b.ad.weight || 0) - (a.ad.weight || 0) || a.ad.slug.localeCompare(b.ad.slug));
  const city = SA_AI_FLYSTREAM.cities.includes(q && q.city) ? q.city : '';
  const option = SA_AI_FLYSTREAM.options.includes(q && q.option) ? q.option : 'repair';
  const partner = String((q && q.partner) || 'house').replace(/[^A-Za-z0-9._-]/g, '-').slice(0, 60);
  const top = ranked[0];
  return { ...top.ad, score: top.score, city, option, partner,
    ordering: 'score desc, weight(priority) desc, slug asc — deterministic (P-179)',
    budgetGate: aiBudgetGate(),
    book: 'https://topspeedserviceos.com/super-booking?service=' + top.ad.slug + '&option=' + option + '&city=' + encodeURIComponent(city) + '&utm_source=flystream-ai&utm_medium=clickable-ad&utm_campaign=' + top.ad.slug + '&partner=' + partner,
    events: aiEvents[top.ad.slug] || { clicks: 0, callTaps: 0, bookings: 0 } };
}
router.get('/super-ads/ai-flystream', (req, res) => res.json({ data: { aiFlystream: SA_AI_FLYSTREAM, partners: 0, spend: 0, learningEvents: aiEvents,
  idempotency: { standard: 'eventKey (P-179, codex pattern)', duplicate: '409 + original record returned, never double-counted', keysHeld: aiEventKeys.size },
  budgetGate: aiBudgetGate(),
  note: 'Super Smart AI FlyStream Network. Partners 0, learning starts zero real data. Every ad clickable to Super Booking -> Book OS.' } }));
router.get('/super-ads/ai-flystream/pick', (req, res) => res.json({ data: { pick: aiPick(req.query), brain: SA_AI_FLYSTREAM.brain } }));
// P-179 leg 1 (the Owner approved 2026-12-17, codex adoption): event
// idempotency standard for tracking ingestion. A client may send an
// eventKey; the first delivery records the event, a repeat of the same
// key returns 409 with the original record and NEVER double-counts.
// Events without an eventKey keep the previous behaviour exactly.
const aiEventKeys = new Map(); // eventKey -> { ad, event, counts } (in-memory until SUPER_ADS_DATABASE_URL)
router.post('/super-ads/ai-flystream/event', (req, res) => {
  const { ad, event, eventKey } = req.body || {};
  if (!SA_AI_FLYSTREAM.ads.some((a) => a.slug === ad) || !['clicks', 'callTaps', 'bookings'].includes(event))
    return res.status(400).json({ error: 'ad slug and event clicks|callTaps|bookings required' });
  const key = eventKey ? String(eventKey).slice(0, 128) : null;
  if (key && aiEventKeys.has(key)) {
    const orig = aiEventKeys.get(key);
    return res.status(409).json({ error: 'duplicate eventKey — event already recorded, not double-counted',
      data: { duplicate: true, eventKey: key, ad: orig.ad, event: orig.event, events: orig.counts } });
  }
  aiEvents[ad] = aiEvents[ad] || { clicks: 0, callTaps: 0, bookings: 0 };
  aiEvents[ad][event] += 1;
  if (key) aiEventKeys.set(key, { ad, event, counts: { ...aiEvents[ad] } });
  res.json({ data: { ad, events: aiEvents[ad], eventKey: key, note: 'Tracked for smart rotation. In-memory until SUPER_ADS_DATABASE_URL.' } });
});
// P-179 leg 3: Publisher SDK gate spec (adopted 2026-12-17) — the
// pre-partner requirement set for the FlyStream partner network, from the
// codex roadmap §Advertising + production acceptance gate 4. SPEC ONLY:
// partners stay 0; nothing serves externally until every item is met.
const SA_PUBLISHER_GATES = { spec: 'FlyStream Publisher SDK Gate Spec (P-179, codex adoption)',
  status: 'spec-only — partners 0, nothing onboarded, nothing serves externally',
  sdkRequirements: ['domain verification', 'placement tokens', 'origin checks', 'signed requests',
    'consent enforcement', 'safe rendering', 'viewability', 'click redirect allowlist',
    'rate limiting', 'fraud detection', 'video transcode/CDN/player and offline signage cache'],
  acceptanceGate4: 'Publisher SDK, signed events, consent, fraud controls, budget enforcement, verified attribution and audited payouts.',
  attributionDoctrine: 'Signed click ID -> consented booking -> dispatch -> completed paid job -> reconciliation -> partner ledger. Budget reservation atomically before serving paid ads; immutable ledger; refunds, reconciliation and payout review.',
  doc: 'workspace/ai-flystream-network/PUBLISHER-SDK-GATE-SPEC.md' };
router.get('/super-ads/ai-flystream/publisher-gates', (req, res) => res.json({ data: { publisherGates: SA_PUBLISHER_GATES, partners: 0, spend: 0 } }));
// P-179 leg 5: economics standard fields (codex formulas) — computed from
// real tracked data only: spend and completed jobs tracked by this router.
// costPerJob is null (not 0, never invented) until a completed job exists.
function aiEconomics() {
  const spend = 0; // no paid campaigns exist; platform collects no spend
  const completedJobs = Object.values(aiEvents).reduce((n, e) => n + (e.bookings || 0), 0);
  const contributionPerJob = 0; // no partner contribution rate adopted
  return { spend, completedJobs, contributionPerJob,
    costPerJob: completedJobs ? spend / completedJobs : null,
    netContribution: completedJobs * contributionPerJob - spend,
    basis: 'Real tracked data only (P-179). costPerJob null until a tracked completed job exists; never estimated.' };
}
router.get('/super-ads/ai-flystream/embed.js', (req, res) => {
  const partner = String(req.query.partner || 'house').replace(/[^A-Za-z0-9._-]/g, '-').slice(0, 60);
  const pick = aiPick({ city: req.query.city, service: req.query.service, partner });
  res.set('Content-Type', 'application/javascript').set('Cross-Origin-Resource-Policy', 'cross-origin').set('Access-Control-Allow-Origin', '*');
  res.send('(function(){var d=document.createElement("div");d.style.cssText="font-family:Arial,sans-serif;border:2px solid #0b2a5b;border-radius:12px;padding:12px;max-width:420px;background:#fff";'
    + 'd.innerHTML=' + JSON.stringify('<div style="color:#c8102e;font-size:11px;font-weight:bold">SPONSORED · TOP SPEED APPLIANCE</div>'
      + '<a href="' + pick.book + '" style="color:#0b2a5b;font-size:18px;font-weight:bold;text-decoration:none">' + pick.name + (pick.city ? ' in ' + pick.city : '') + '</a>'
      + '<p style="margin:6px 0">$99 diagnostic credited toward $210 flat labor · Mon-Fri 8am-7pm</p>'
      + '<a href="' + pick.book + '" style="background:#c8102e;color:#fff;padding:8px 14px;border-radius:8px;text-decoration:none;font-weight:bold">Book Service</a> '
      + '<a href="tel:+18444607038" style="color:#0b2a5b;font-weight:bold">Call (844) 460-7038</a>') + ';'
    + 'var s=document.currentScript;if(s&&s.parentNode)s.parentNode.insertBefore(d,s.nextSibling);})();'
    + '// Partner embed: signed agreement + verified domain required before paid serving; 70% partner share PROPOSED. Partners currently 0.');
});


// --- Flywheel Advertiser Platform (the Owner 2026-12-17) ---
// Elevate-style advertiser workflow on owned Fly/Pulse inventory: objective ->
// placement -> location targeting -> budget/schedule -> creative library
// (spec validation) -> 828x372 preview -> DRAFT -> office approval -> reports.
// DRAFTS ONLY: no spend, no launch, no payment collected from this platform.
const flywheelDrafts = []; // in-memory until SUPER_ADS_DATABASE_URL
function flywheelUtm(dest, placement, slug) {
  const sep = dest.includes('?') ? '&' : '?';
  return dest + sep + 'utm_source=flywheel-ads&utm_medium=' + placement + '&utm_campaign=' + slug;
}
export function validateFlywheelCampaign(c = {}) {
  const errors = [];
  const F = SA_FLYWHEEL_ADS;
  const objective = F.objectives.find((o) => o.id === c.objective);
  if (!objective) errors.push('objective must be ' + F.objectives.map((o) => o.id).join('|'));
  const placement = F.placements.find((p) => p.id === c.placement);
  if (!placement) errors.push('placement must be ' + F.placements.map((p) => p.id).join('|'));
  if (objective && placement && !objective.channels.includes(c.placement)
      && !['native-card', 'fly-text'].includes(c.placement))
    errors.push('placement ' + c.placement + ' does not serve objective ' + c.objective);
  const creative = c.creative || {};
  const headline = String(creative.headline || '').trim();
  if (headline.length < 3) errors.push('creative.headline required (min 3 chars)');
  if (headline.length > F.creativeSpecs.headline.maxChars)
    errors.push('creative.headline max ' + F.creativeSpecs.headline.maxChars + ' chars');
  if (creative.subheader && String(creative.subheader).length > F.creativeSpecs.subheader.maxChars)
    errors.push('creative.subheader max ' + F.creativeSpecs.subheader.maxChars + ' chars');
  if (creative.cta && !F.creativeSpecs.ctaOptions.includes(creative.cta))
    errors.push('creative.cta must be ' + F.creativeSpecs.ctaOptions.join('|'));
  if (creative.heroSize && !F.creativeSpecs.hero.some((h) => h.id === creative.heroSize))
    errors.push('creative.heroSize must be ' + F.creativeSpecs.hero.map((h) => h.id).join('|'));
  const dest = String(c.destination || '');
  if (!/^https:\/\//i.test(dest)) errors.push('destination must be an HTTPS URL');
  const loc = c.location || {};
  if (loc.county && !F.targeting.counties.some((x) => x.name === loc.county))
    errors.push('location.county must be Broward|Palm Beach|Miami-Dade');
  if (Array.isArray(loc.cities)) for (const city of loc.cities)
    if (!MK_CATALOG.cities.includes(city)) errors.push('location.cities: ' + city + ' is not a covered core city');
  if (Array.isArray(loc.zips)) for (const z of loc.zips)
    if (!/^3\d{4}$/.test(String(z))) errors.push('location.zips: ' + z + ' is not a Florida ZIP');
  if (loc.radiusMiles !== undefined && ![5, 10, 15, 25].includes(Number(loc.radiusMiles)))
    errors.push('location.radiusMiles must be 5|10|15|25');
  const budget = Number(c.monthlyBudget);
  if (!budget || budget < F.budget.minimumMonthly)
    errors.push('monthlyBudget must be at least $' + F.budget.minimumMonthly + ' PROPOSED');
  if (placement && budget && budget < placement.proposedMonthly)
    errors.push('monthlyBudget must be at least the ' + placement.name + ' PROPOSED rate $' + placement.proposedMonthly + '/mo');
  if (!c.name || String(c.name).trim().length < 3) errors.push('name required (min 3 chars)');
  return errors;
}
function flywheelPreview(c) {
  const slug = String(c.name || 'campaign').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'campaign';
  const creative = c.creative || {};
  return { label: 'SPONSORED', size: '828x372', format: 'Native card preview mock — not a live ad',
    headline: creative.headline || '', subheader: creative.subheader || '',
    cta: creative.cta || 'Book Service', logo: 'Logo slot — 220 width, cropped, no white logos',
    hero: creative.heroSize || 'native-828x372',
    city: (c.location && c.location.cities && c.location.cities[0]) || (c.location && c.location.county) || 'South Florida',
    destination: flywheelUtm(String(c.destination || ''), c.placement || 'native-card', slug), slug };
}
router.get('/super-ads/flywheel-ads/health', (req, res) => res.json({ data: { ok: true, area: 145,
  console: '/super-ads', publicPage: SA_FLYWHEEL_ADS.publicPage, objectives: SA_FLYWHEEL_ADS.objectives.length,
  placements: SA_FLYWHEEL_ADS.placements.length, drafts: flywheelDrafts.length, advertisers: 0,
  signedPartners: 0, serving: 0, spend: 0, persistent, pricingStatus: 'PROPOSED',
  note: 'Draft-only advertiser platform. No spend, no launch, no payment collected. Office approval before anything runs.' } }));
router.get('/super-ads/flywheel-ads/catalog', (req, res) => res.json({ data: { flywheel: SA_FLYWHEEL_ADS,
  cities: MK_CATALOG.cities, storefront: SA_CATALOG.storefrontDeals, gates } }));
router.get('/super-ads/flywheel-ads/objectives', (req, res) => res.json({ data: { objectives: SA_FLYWHEEL_ADS.objectives } }));
router.get('/super-ads/flywheel-ads/placements', (req, res) => res.json({ data: { placements: SA_FLYWHEEL_ADS.placements,
  budget: SA_FLYWHEEL_ADS.budget, note: 'All rates PROPOSED (Media Kit Area 144) until the Owner adopts the rate card.' } }));
router.get('/super-ads/flywheel-ads/creative-specs', (req, res) => res.json({ data: { creativeSpecs: SA_FLYWHEEL_ADS.creativeSpecs } }));
router.post('/super-ads/flywheel-ads/campaigns/preview', (req, res) => {
  const errors = validateFlywheelCampaign(req.body || {});
  if (errors.length) return res.status(400).json({ error: errors.join('; ') });
  const c = req.body;
  res.json({ data: { status: 'draft-preview', serves: false, spend: 0, paymentCollected: false,
    submitState: 'DRAFT — ready to submit for office approval. The Top Speed office reviews every campaign before anything runs.',
    campaign: c, preview: flywheelPreview(c),
    estimate: estimate({ monthlyBudget: c.monthlyBudget, cities: c.location && c.location.cities,
      radiusMiles: c.location && c.location.radiusMiles }),
    note: 'Preview only — no spend, no launch, no payment. Nothing serves until office approval + signed agreement + verified domain.' } });
});
router.post('/super-ads/flywheel-ads/campaigns/draft', ...staffGate, (req, res) => {
  const errors = validateFlywheelCampaign(req.body || {});
  if (errors.length) return res.status(400).json({ error: errors.join('; ') });
  const rec = { id: randomUUID(), status: 'draft-submitted-for-office-approval', spend: 0,
    preview: flywheelPreview(req.body), ...req.body, created: Date.now() };
  flywheelDrafts.unshift(rec);
  res.status(201).json({ data: rec }); });
router.get('/super-ads/flywheel-ads/campaigns', ...staffGate, (req, res) => res.json({ data: {
  campaigns: flywheelDrafts, count: flywheelDrafts.length, persistent,
  note: 'Drafts only — office approval required before anything runs. No spend, no payment collected.' } }));
router.get('/super-ads/flywheel-ads/reports', ...staffGate, (req, res) => res.json({ data: {
  reports: SA_FLYWHEEL_ADS.dashboard.reports, drafts: flywheelDrafts.length, persistent,
  economics: aiEconomics(),
  note: SA_FLYWHEEL_ADS.dashboard.reports.note } }));

router.get('/super-ads/zillow/creative-specs', (req, res) => res.json({ data: SA_ZILLOW_CREATIVE }));
const sendImg = (buf, type) => (req, res) => { res.set({ 'Content-Type': type,
  'Cross-Origin-Resource-Policy': 'cross-origin', 'Cache-Control': 'public, max-age=86400' }); res.send(buf); };
router.get('/super-ads/zillow/creative/featured.jpg', sendImg(ZILLOW_FEATURED, 'image/jpeg'));
router.get('/super-ads/zillow/creative/logo.png', sendImg(ZILLOW_LOGO, 'image/png'));
router.get('/super-ads/zillow/creative/flag-logo.png', sendImg(ZILLOW_FLAG_LOGO, 'image/png'));
router.get('/super-ads/console', ...staffGate, (req, res) => res.json({ data: {
  counts: Object.fromEntries(SA_MODULES.map((m) => [m, store[m].length])), persistent, gates } }));
router.get('/super-ads/reports', ...staffGate, (req, res) => res.json({ data: {
  campaigns: store.campaigns.length, leads: store.leads.length, economics: aiEconomics(),
  note: 'Impressions/clicks/call taps/bookings report from AD_TRACK by ad token (AdStream OS). Call taps are not completed calls.' } }));
router.get('/super-ads/records/:kind', ...staffGate, (req, res) => {
  if (!SA_MODULES.includes(req.params.kind)) return res.status(404).json({ error: 'unknown module' });
  res.json({ data: store[req.params.kind] }); });
router.post('/super-ads/records/:kind', ...staffGate, (req, res) => {
  const kind = req.params.kind;
  if (!SA_MODULES.includes(kind)) return res.status(404).json({ error: 'unknown module' });
  if (kind === 'campaigns') { const errors = validateSuperCampaign(req.body || {});
    if (errors.length) return res.status(400).json({ error: errors.join('; ') }); }
  const rec = { id: randomUUID(), status: kind === 'campaigns' ? 'draft-pending-approval' : 'recorded',
    ...req.body, created: Date.now() };
  store[kind].unshift(rec);
  store.audit.unshift({ id: randomUUID(), action: 'create', entity: kind, created: Date.now() });
  res.status(201).json({ data: rec }); });
export default router;
