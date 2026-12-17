// Super Ads OS (Ramone 2026-12-17) — AI FlyStream API redeploy trigger 2026-12-17 (Ramone approved fix) — Zillow Elevate-style location campaign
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
import { SA_CATALOG, SA_MODULES, SA_ZILLOW, SA_ZILLOW_CREATIVE, SA_FLYSTREAM5, SA_SQUARE_PULSE, SA_INTERCONNECT, SA_LOCATION_EXPANSION, SA_AI_FLYSTREAM } from '../data/superAds.js';
import { ZILLOW_FEATURED, ZILLOW_LOGO, ZILLOW_FLAG_LOGO } from '../assets/zillowCreative.js';
import { MK_CATALOG } from '../data/mediaKit.js';
import { estimate, validateCampaign } from './mediaKit.js';
const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];
const persistent = !!process.env.SUPER_ADS_DATABASE_URL;
const store = Object.fromEntries(SA_MODULES.map((m) => [m, []]));
const gates = ['SUPER_ADS_DATABASE_URL persistence (records in memory until set)',
  'Signed advertiser/publisher agreement + verified domain before external serving',
  'No spend from this platform — Zillow/Google/partner spend is Ramone-only, per-campaign approval',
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
  signedPartners: 0, zillowCampaigns: 1, zillowDraft: 2656868, flystream5: 'secondary-live', squarePulse: 'NOT_CONNECTED', interconnect: 'ads-to-book-os', locationExpansion: 'planned-0-locations', aiFlystream: 'live-owned-partners-0', spend: 0, persistent, gates } }));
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
  note: 'Draft management record only. No Zillow API proven; pay/launch in Zillow is Ramone-only. Spend $0.' } }));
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

// --- Super Smart AI FlyStream Network (Ramone 2026-12-17) ---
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
function aiPick(q) {
  const ranked = SA_AI_FLYSTREAM.ads.map((ad) => ({ ad, score: aiScore(ad, q || {}) })).sort((a, b) => b.score - a.score);
  const city = SA_AI_FLYSTREAM.cities.includes(q && q.city) ? q.city : '';
  const option = SA_AI_FLYSTREAM.options.includes(q && q.option) ? q.option : 'repair';
  const partner = String((q && q.partner) || 'house').replace(/[^A-Za-z0-9._-]/g, '-').slice(0, 60);
  const top = ranked[0];
  return { ...top.ad, score: top.score, city, option, partner,
    book: 'https://topspeedserviceos.com/super-booking?service=' + top.ad.slug + '&option=' + option + '&city=' + encodeURIComponent(city) + '&utm_source=flystream-ai&utm_medium=clickable-ad&utm_campaign=' + top.ad.slug + '&partner=' + partner,
    events: aiEvents[top.ad.slug] || { clicks: 0, callTaps: 0, bookings: 0 } };
}
router.get('/super-ads/ai-flystream', (req, res) => res.json({ data: { aiFlystream: SA_AI_FLYSTREAM, partners: 0, spend: 0, learningEvents: aiEvents,
  note: 'Super Smart AI FlyStream Network. Partners 0, learning starts zero real data. Every ad clickable to Super Booking -> Book OS.' } }));
router.get('/super-ads/ai-flystream/pick', (req, res) => res.json({ data: { pick: aiPick(req.query), brain: SA_AI_FLYSTREAM.brain } }));
router.post('/super-ads/ai-flystream/event', (req, res) => {
  const { ad, event } = req.body || {};
  if (!SA_AI_FLYSTREAM.ads.some((a) => a.slug === ad) || !['clicks', 'callTaps', 'bookings'].includes(event))
    return res.status(400).json({ error: 'ad slug and event clicks|callTaps|bookings required' });
  aiEvents[ad] = aiEvents[ad] || { clicks: 0, callTaps: 0, bookings: 0 };
  aiEvents[ad][event] += 1;
  res.json({ data: { ad, events: aiEvents[ad], note: 'Tracked for smart rotation. In-memory until SUPER_ADS_DATABASE_URL.' } });
});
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

router.get('/super-ads/zillow/creative-specs', (req, res) => res.json({ data: SA_ZILLOW_CREATIVE }));
const sendImg = (buf, type) => (req, res) => { res.set({ 'Content-Type': type,
  'Cross-Origin-Resource-Policy': 'cross-origin', 'Cache-Control': 'public, max-age=86400' }); res.send(buf); };
router.get('/super-ads/zillow/creative/featured.jpg', sendImg(ZILLOW_FEATURED, 'image/jpeg'));
router.get('/super-ads/zillow/creative/logo.png', sendImg(ZILLOW_LOGO, 'image/png'));
router.get('/super-ads/zillow/creative/flag-logo.png', sendImg(ZILLOW_FLAG_LOGO, 'image/png'));
router.get('/super-ads/console', ...staffGate, (req, res) => res.json({ data: {
  counts: Object.fromEntries(SA_MODULES.map((m) => [m, store[m].length])), persistent, gates } }));
router.get('/super-ads/reports', ...staffGate, (req, res) => res.json({ data: {
  campaigns: store.campaigns.length, leads: store.leads.length,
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
