// FlyStream OS full package (the Owner 2026-12-16) — Master Specification
// 15 sections + Appendix A/B + Codex core ported exact. Text-only;
// PulseStream is display/video. Additive: /fly-stream page untouched.
// Mounted at shared /api/v1 — per-route gates only, NO unscoped auth.
// Browser events are measurement approximations, never billing proof.
// FlyStream — Digital Ad Network (the Owner 2026-12-18): FlyStream is
// updated from a flyers system to a DIGITAL AD NETWORK. This route stays
// the network's publisher/campaign engine (player.js serve + tracking);
// the network layer below reads the live Tops Updates registry (Area 153
// placement/layout engine), the All Access Network placements and the
// FlyOS public rotation, and presents them as one network. Print flyers
// are NOT this network: Fly Book (147), Speed Print (151) and Circle
// Flyers / FieldOS (152) keep their own homes, untouched.
import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { FLY_SECTIONS, FLY_CATALOG, FLY_MODULES } from '../data/flystreamOs.js';
import { TU_PLACEMENTS, TU_LAYOUTS, TU_PULSESTREAM_REGISTRY, tuDb } from '../data/topsUpdates.js';
import { recordAdEvent, adTrackingReport } from '../services/adTracking.js';
const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];
const persistent = !!process.env.FLYSTREAM_DATABASE_URL;
const store = Object.fromEntries(FLY_MODULES.map((m) => [m, []]));
const find = (k, id) => store[k].find((x) => x.id === id);
const audit = (action, entity) => store.audit.unshift({ id: randomUUID(), action, entity, created: Date.now() });
// Partner website network (the Owner 2026-12-16): public serve/event/click
// endpoints are cross-origin by design so any partner site can embed
// player.js. Scoped to /flystream-os only (shared-prefix trap); staff
// routes still require the bearer session, no credentials are allowed.
router.use('/flystream-os', (req, res, next) => {
  res.set({ 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization', 'Cross-Origin-Resource-Policy': 'cross-origin' });
  if (req.method === 'OPTIONS') return res.status(204).end();
  next();
});
// House text ads: Top Speed's own ads fill the network until a signed
// partner campaign is eligible — always clickable, always trackable,
// never presented as a partner campaign. Locked facts only.
export const HOUSE_ADS = [
  ['HOUSE-FLY-01', 'Refrigerator Repair in Fort Lauderdale', 'Fridge not cooling? $99 diagnostic credited toward repair / $210 flat labor / 90-day parts+labor.'],
  ['HOUSE-FLY-02', 'Washer & Dryer Repair in Lauderhill', 'Mon-Fri 8am-7pm. Book online or call (844) 460-7038. $99 diagnostic credited.'],
  ['HOUSE-FLY-03', 'Oven & Range Repair in Coral Springs', '$210 flat labor, parts separate, written quote before work. 90-day parts+labor.'],
  ['HOUSE-FLY-04', 'Dishwasher Repair in Sunrise', 'Schedule professional appliance repair today. $99 diagnostic credited / $210 flat labor.'],
  ['HOUSE-FLY-05', 'Ice Maker & Freezer Repair in Pompano Beach', 'Mon-Fri 8am-7pm across Broward, Palm Beach and Miami-Dade. Call (844) 460-7038.'],
  ['HOUSE-FLY-06', 'Appliance Repair Near You in South Florida', '65 cities served. $99 diagnostic credited / $210 flat labor / 90-day parts+labor.'],
].map(([id, title, body]) => ({ id, title, body, category: 'house', url: 'https://topspeedserviceos.com/super-booking' }));
const cleanRef = (v, max = 80) => { const t = String(v || '').trim().slice(0, max); return /^[A-Za-z0-9._:\/-]+$/.test(t) ? t : null; };
let houseIx = 0;
export function serveHouse(placement, host) {
  const a = HOUSE_ADS[houseIx++ % HOUSE_ADS.length];
  const d = { id: randomUUID(), campaign: a.id, placement: placement || 'partner-network', host: host || null,
    house: true, created: Date.now(), viewed: 0, clicked: 0, bookClicked: 0, callClicked: 0 };
  store.deliveries.unshift(d);
  return { token: d.id, adId: a.id, title: a.title, body: a.body, category: 'house', house: true, sponsored: true };
}
const adOf = (d) => HOUSE_ADS.find((a) => a.id === d.campaign) || find('campaigns', d.campaign);
const track = (kind, d) => recordAdEvent(kind, { service: 'flystream', adId: d.campaign, token: d.id, placement: d.placement, host: d.host });
export function destination(s) { const u = new URL(s); if (u.protocol !== 'https:' || u.username || u.password) throw Error('HTTPS destination required'); return u.href; }
export function choose(placementId, now = Date.now()) {
  const p = find('placements', placementId); if (!p) return null;
  const pub = find('publishers', p.publisher); if (!pub || !pub.approved) return null;
  const blocked = Array.isArray(pub.blocked) ? pub.blocked : [];
  const ads = store.campaigns.filter((a) => a.status === 'active' && a.start <= now && a.end > now
    && (a.spent || 0) + a.cpm <= a.budget && (a.channel === p.channel || a.channel === 'All')
    && (a.city === p.city || a.city === 'All') && !blocked.includes(a.category));
  if (!ads.length) return null;
  const a = ads[Math.floor(Math.random() * ads.length)];
  const d = { id: randomUUID(), campaign: a.id, placement: placementId, house: false, created: now, viewed: 0, clicked: 0, bookClicked: 0, callClicked: 0 };
  store.deliveries.unshift(d); return { token: d.id, adId: a.id, title: a.title, body: a.body, category: a.category, house: false, sponsored: true };
}
export function view(token, now = Date.now()) {
  const d = find('deliveries', token); if (!d || d.viewed || now - d.created > 1800000) return false;
  if (d.house) { d.viewed = 1; track('impression', d); return true; }
  const c = find('campaigns', d.campaign), p = find('placements', d.placement);
  const pub = p && find('publishers', p.publisher);
  if (!c || !pub || c.status !== 'active' || c.end <= now || (c.spent || 0) + c.cpm > c.budget) return false;
  d.viewed = 1; track('impression', d); c.spent = (c.spent || 0) + c.cpm;
  store.ledger.unshift({ id: randomUUID(), publisher: pub.id, campaign: c.id, amount: Math.floor(c.cpm * (pub.share ?? 50) / 100), created: now });
  return true;
}
// ---------------------------------------------------------------------
// FlyStream — Digital Ad Network layer (the Owner 2026-12-18).
// FlyStream is the network brand/layer over the existing systems:
//   inventory  = Tops Updates (Area 153) layouts + placements, incl. the
//                All Access Network unique placements, plus the FlyOS
//                public rotation and this route's clickable text player;
//   delivery   = AdStream OS (Area 139) + the embeds streaming rotating
//                digital ads on owned sites, satellites, apps and
//                partner sites (70/30 partner revenue share);
//   campaigns  = digital campaigns — the Tops Updates campaign matrix
//                (458) + Flywheel (Area 145) drafts via the Two-Way
//                Marketing (Area 154) advertiser pipeline.
// Every count below is read live from the serving stores/registries in
// this process; partners / advertisers / spend stay honest zeros until
// signed agreements and real delivery data exist.
const FLYOS_ROTATION = { entries: 139, rotateSeconds: 180,
  source: 'speed-flyers-flyos.vercel.app/api/rotation — total verified live 2026-12-18', state: 'serving' };
const NETWORK_SURFACES = [
  { id: 'flagship', name: 'Top Speed Service OS flagship (topspeedserviceos.com)', kind: 'owned-site', state: 'serving',
    note: 'Tops Updates fleet footer + placements on every page class; FlyStream player + text serve live; 131 pages / 65 published city pages.' },
  { id: 'satellites', name: 'Satellite websites', kind: 'owned-site', state: 'serving',
    note: 'FlyStream rotation embed + Tops Updates embed verified live across the satellite fleet (PT-637 per-domain proof).' },
  { id: 'apps', name: 'Top Speed apps (Expo)', kind: 'app', state: 'in-code',
    note: 'Tops Updates placement slots in all 12 Expo codebases, door-correct (customer / PM / commercial); they reach phones on the app rebuild run.' },
  { id: 'partner-sites', name: 'Partner websites', kind: 'partner', state: 'open — partners 0',
    note: 'One-script player.js embed with click-token tracking at 70/30 partner revenue share. Partners live: 0 until a signed agreement + verified origin.' },
  { id: 'facebook-page', name: 'Facebook Page — Top Speed Appliance Repair and Installation', kind: 'social-stream', state: 'NOT_CONFIGURED',
    note: 'FlyStream streaming destination registered 2026-12-19 (Page 1437372132795817). Streams nothing until a Facebook Live stream key exists — see the streaming destinations on this network. Ad Updates placements on the Page are posted separately; this surface is the live-stream destination.' },
];
// Streaming destinations (the Owner 2026-12-19: "Flystream streaming on
// Facebook"). Facebook is wired as a FlyStream live-streaming
// destination next to the ad surfaces above. The destination record
// exists from tonight; its state stays NOT_CONFIGURED until a real
// Facebook Live stream key for the Page exists (created in Facebook
// Live Producer, supplied as FACEBOOK_LIVE_STREAM_KEY) — no key is
// ever invented here, and no connected or live state is presented
// before a real broadcast verifies it. The key value itself is never
// stored in code and never served; only its presence is read.
export const STREAM_DESTINATIONS = [
  { id: 'facebook-page', platform: 'facebook', kind: 'live-stream',
    name: 'Facebook — Top Speed Appliance Repair and Installation',
    pageId: '1437372132795817',
    pageUrl: 'https://www.facebook.com/profile.php?id=1437372132795817',
    ingest: 'rtmps://live-api-s.facebook.com:443/rtmp/',
    streamKeyEnv: 'FACEBOOK_LIVE_STREAM_KEY', streamKey: null,
    state: process.env.FACEBOOK_LIVE_STREAM_KEY ? 'key_present_unverified' : 'NOT_CONFIGURED',
    note: 'Registered 2026-12-19. Remaining step before any broadcast: create the Page\u2019s persistent stream key in Facebook Live Producer and set FACEBOOK_LIVE_STREAM_KEY on the API deployment; the destination then reads key_present_unverified until a first real broadcast verifies it. No broadcast has been started and none is claimed. Display/video rendering stays PulseStream\u2019s layer (Area 133); this record is the FlyStream destination the stream is addressed to.' },
];
const streamingState = () => ({ destinations: STREAM_DESTINATIONS,
  configured: STREAM_DESTINATIONS.filter((d) => d.state !== 'NOT_CONFIGURED').length, live: 0,
  note: 'Streaming destinations registered with FlyStream. A destination broadcasts nothing while NOT_CONFIGURED; stream keys are created on the platform (Facebook Live Producer) and supplied by env, never generated or faked here.' });
const network = () => {
  const placements = TU_PLACEMENTS.map((p) => ({ id: p.id, name: p.name,
    unique: p.status !== undefined, status: p.status || 'live', layouts: p.layouts }));
  const campaigns = (tuDb && tuDb.campaigns && tuDb.campaigns.counts) || { total: 0, ready: 0, draft: 0, byDoor: {} };
  const inventory = (tuDb && tuDb.inventory && tuDb.inventory.counts) || { total: 0, house: 0, partner: 0 };
  const partnerDeliveries = store.deliveries.filter((d) => !d.house);
  return {
    name: 'FlyStream — Digital Ad Network', area: 143,
    tagline: 'Top Speed\u2019s streaming digital ad network — live digital ads across Top Speed websites, apps and partner sites.',
    console: '/flystream-os', hub: '/flystream-ads',
    layer: { brand: 'FlyStream (this network)', placementsAndLayouts: 'Tops Updates (Area 153)',
      delivery: 'AdStream OS (Area 139)', advertiserPipeline: 'Two-Way Marketing (Area 154) + Flywheel Advertiser Platform (Area 145)',
      displayVideo: 'PulseStream (Area 133)' },
    inventory: {
      layouts: TU_LAYOUTS.map((l) => ({ id: l.id, name: l.name })), layoutCount: TU_LAYOUTS.length,
      placements, placementCount: placements.length,
      livePlacements: placements.filter((p) => p.status === 'live').length,
      registeredPlacements: placements.filter((p) => p.status !== 'live').length,
      allAccessPlacements: placements.filter((p) => p.unique).length,
      pulsestream: TU_PULSESTREAM_REGISTRY.map((p) => ({ id: p.id, name: p.name, kind: p.kind, advertisers: p.advertisers, spend: p.spend })),
      adMatrix: { total: inventory.total, house: inventory.house, partner: inventory.partner,
        note: 'Generated digital ad matrix served by Tops Updates through the network; partner-format ads are stock only — partners 0, nothing external launched.' },
      textPlayer: { houseAds: HOUSE_ADS.length, serve: '/api/v1/flystream-os/ads/serve', embed: 'https://topspeedserviceos.com/flystream-os/player.js',
        note: 'Clickable, trackable text ads; house ads fill until a signed partner campaign is eligible.' },
      flyosRotation: FLYOS_ROTATION,
    },
    campaigns: { digitalMatrix: { total: campaigns.total, ready: campaigns.ready, draftPartner: campaigns.draft, byDoor: campaigns.byDoor || {},
        note: 'House campaigns READY in the always-on rotation; partner campaigns DRAFT — partners 0, nothing external launched.' },
      flywheel: 'Advertiser drafts are created in the Flywheel Advertiser Platform (Area 145) and approved by the office before anything serves; no self-serve launch, no spend.' },
    surfaces: NETWORK_SURFACES,
    streaming: streamingState(),
    rotation: { state: 'serving',
      topsUpdates: { rotateSeconds: 12, feed: '/api/v1/adstream-os/tops-updates/feed' },
      flyos: { entries: FLYOS_ROTATION.entries, rotateSeconds: FLYOS_ROTATION.rotateSeconds },
      textPlayer: { houseAds: HOUSE_ADS.length, slotSeconds: [15, 30, 60, 120] },
      note: 'Rotation behaviour is unchanged by the network conversion — the same embeds keep serving the same rotating digital ads.' },
    delivery: { servedThisInstance: store.deliveries.length,
      viewed: store.deliveries.filter((d) => d.viewed).length,
      clicked: store.deliveries.filter((d) => d.clicked).length,
      bookClicked: store.deliveries.filter((d) => d.bookClicked).length,
      callClicked: store.deliveries.filter((d) => d.callClicked).length,
      partnerServed: partnerDeliveries.filter((d) => d.viewed).length,
      note: 'FlyStream player deliveries recorded by this API instance (in-memory, instance-life). Client events are measurement approximations, never billing proof.' },
    partners: { live: store.publishers.filter((p) => p.approved).length, share: '70/30',
      shareNote: 'FlyStream partner revenue share: 70% to the partner, 30% to Top Speed. Terms unchanged by the network conversion.',
      advertisers: 0, spend: 0 },
    notPrint: 'Print flyers are not part of this network: Fly Book (Area 147) is the print playbook, Speed Print (Area 151) print production, Circle Flyers / FieldOS (Area 152) field distribution — each keeps its own home.',
    gates: health().gates,
  };
};
const health = () => ({ name: 'FlyStream — Digital Ad Network (FlyStream OS by AdStream)', area: 143, version: '1.3.0',
  network: { endpoint: '/flystream-os/network', placements: TU_PLACEMENTS.length, layouts: TU_LAYOUTS.length,
    partnerShare: '70/30', partnersLive: 0, advertisers: 0, spend: 0 },
  console: '/flystream-os', player: '/flystream-os/player.js', sections: FLY_SECTIONS.length, persistent,
  streaming: { destinations: STREAM_DESTINATIONS.length, configured: STREAM_DESTINATIONS.filter((d) => d.state !== 'NOT_CONFIGURED').length, endpoint: '/flystream-os/streaming' },
  modules: FLY_MODULES, counts: Object.fromEntries(FLY_MODULES.map((m) => [m, store[m].length])),
  lockedFacts: '$99 diagnostic credited / $210 flat labor / 90-day parts+labor / Mon-Fri 8am-7pm / (844) 460-7038',
  partnerNetwork: { embed: '<script src="https://topspeedserviceos.com/flystream-os/player.js" data-placement="YOUR_PLACEMENT" async></script>', clickable: true, tracking: ['impression', 'click', 'book_click', 'call_click', 'booking'], houseFill: true },
  note: 'FlyStream — Digital Ad Network (the Owner 2026-12-18, updated from a flyers system): the network layer over Tops Updates placements/layouts, the All Access Network unique placements, the FlyOS public rotation and this text player; delivery by AdStream OS; partner websites embed player.js for clickable ads with click-token impression/click/call/booking tracking at 70/30 partner share; house ads fill until a signed partner campaign serves. PulseStream handles display/video. Print flyers live in Fly Book / Speed Print / Circle Flyers, not here. Proposed prices/partnerships not deployed or verified. No demo partners/revenue. Records session-scoped until FLYSTREAM_DATABASE_URL.',
  gates: ['FLYSTREAM_DATABASE_URL persistence', 'signed publisher agreement + verified origin before external serving',
    'authenticated multi-tenant accounts/RBAC + signed device credentials', 'verified viewability/fraud before billing',
    'Stripe/settlement before paid campaigns/payouts/credits', 'physical proof-of-play is not audience impressions',
    'Facebook Live stream key (created in Live Producer for the Page, set as FACEBOOK_LIVE_STREAM_KEY) before the Facebook streaming destination can broadcast'] });
router.get('/flystream-os/health', (req, res) => { res.set('Cache-Control', 'no-store'); res.json({ data: health() }); });
router.get('/flystream-os/network', (req, res) => { res.set('Cache-Control', 'no-store'); res.json({ data: network() }); });
router.get('/flystream-os/streaming', (req, res) => { res.set('Cache-Control', 'no-store'); res.json({ data: streamingState() }); });
router.get('/flystream-os/catalog', (req, res) => { res.set('Cache-Control', 'no-store');
  res.json({ data: { ...health(), catalog: FLY_CATALOG, sectionTitles: FLY_SECTIONS.map((s) => s.title) } }); });
router.get('/flystream-os/sections', (req, res) => { res.set('Cache-Control', 'no-store');
  res.json({ data: { total: FLY_SECTIONS.length, sections: FLY_SECTIONS } }); });
router.get('/flystream-os/sections/:n', (req, res) => { const s = FLY_SECTIONS.find((x) => x.n === Number(req.params.n));
  if (!s) return res.status(404).json({ error: 'section not found' }); res.json({ data: s }); });
router.post('/flystream-os/economics', (req, res) => { const v = req.body || {};
  const publishers = +v.publishers || 100, daily = +v.dailyImpressions || 1000, fill = +v.fillRate ?? 1, cpm = +v.cpm || 3;
  const gross = publishers * daily * 30 * (fill > 1 ? fill / 100 : fill) * cpm / 1000;
  const share = (+v.publisherShare || 60) / 100;
  res.json({ data: { grossMonthly: +gross.toFixed(2), publisherPayout: +(gross * share).toFixed(2),
    retained: +(gross * (1 - share)).toFixed(2), illustrative: true, note: 'Example math only, not a forecast; excludes fixed costs and taxes.' } }); });
router.post('/flystream-os/profitability', (req, res) => { const v = req.body || {};
  const spend = +v.spend || 500, cpc = +v.cpc || 0.5, bookRate = (+v.bookingRate || 5) / 100,
    jobRate = (+v.jobRate || 70) / 100, contribution = +v.contribution || 100;
  const clicks = spend / cpc, bookings = clicks * bookRate, jobs = bookings * jobRate;
  res.json({ data: { clicks, bookings, jobs, profit: +(jobs * contribution - spend).toFixed(2),
    costPerJob: jobs ? +(spend / jobs).toFixed(2) : null, illustrative: true } }); });
// Public serve: honest empty until an approved publisher + active campaign exist.
router.get('/flystream-os/ads/serve', (req, res) => { res.set('Cache-Control', 'no-store');
  const placement = cleanRef(req.query.placement) || 'partner-network';
  const host = cleanRef(req.query.host, 200);
  let ad = choose(placement);
  if (ad) { const d = find('deliveries', ad.token); if (d) d.host = host; }
  else ad = serveHouse(placement, host);
  const api = 'https://top-speed-service-os.vercel.app/api/v1/flystream-os';
  ad = { ...ad, placement, clickUrl: api + '/click/' + ad.token, bookUrl: api + '/click/' + ad.token + '?action=book',
    callUrl: 'tel:+18444607038', callDisplay: '(844) 460-7038' };
  res.json({ data: { ad, note: ad.house ? 'Sponsored house text ad — clickable and trackable; partner campaigns replace house fill when signed and eligible.' : 'Sponsored text ad' } }); });
router.post('/flystream-os/events/view', (req, res) => { const ok = view(String(req.body?.token || ''));
  res.json({ data: { counted: ok, note: 'Visibility approximation, not independently verified traffic or billing proof.' } }); });
router.post('/flystream-os/events/event', async (req, res) => {
  const kind = ['click', 'book_click', 'call_click'].includes(req.body?.kind) ? req.body.kind : null;
  const d = find('deliveries', String(req.body?.token || ''));
  if (!kind || !d) return res.status(400).json({ error: 'kind (click|book_click|call_click) and valid token required' });
  const flag = kind === 'call_click' ? 'callClicked' : kind === 'book_click' ? 'bookClicked' : 'clicked';
  if (!d[flag]) { d[flag] = 1; audit(kind, d.campaign); await track(kind, d); }
  res.json({ data: { recorded: true, kind, note: kind === 'call_click' ? 'Call tap recorded, not a completed call.' : 'Recorded against the click token.' } }); });
router.get('/flystream-os/click/:token', async (req, res) => { const d = find('deliveries', req.params.token);
  const c = d && adOf(d);
  if (!c) return res.status(404).json({ error: 'delivery not found' });
  const book = req.query.action === 'book';
  const flag = book ? 'bookClicked' : 'clicked';
  if (!d[flag]) { d[flag] = 1; audit(book ? 'book_click' : 'click', c.id); await track(book ? 'book_click' : 'click', d); }
  try { const u = new URL(destination(c.url));
    // Carry attribution into Super Booking -> Book OS, so the booking
    // itself records service/ad/token (booking conversion tracking).
    u.searchParams.set('utm_source', 'flystream'); u.searchParams.set('utm_medium', d.placement || 'partner-network');
    u.searchParams.set('utm_campaign', c.id); u.searchParams.set('utm_content', d.id);
    u.searchParams.set('ad_service', 'flystream'); u.searchParams.set('ad_id', c.id); u.searchParams.set('ad_token', d.id);
    return res.redirect(302, u.href); } catch { return res.status(400).json({ error: 'invalid destination' }); } });
router.get('/flystream-os/console', ...staffGate, (req, res) => res.json({ data: health() }));
router.get('/flystream-os/reports', ...staffGate, async (req, res) => { res.set('Cache-Control', 'no-store');
  const tracking = await adTrackingReport();
  res.json({ data: { ...health(), ledgerMicrodollars: store.ledger.reduce((a, x) => a + (x.amount || 0), 0),
    views: store.deliveries.filter((d) => d.viewed).length, clicks: store.deliveries.filter((d) => d.clicked).length,
    bookClicks: store.deliveries.filter((d) => d.bookClicked).length, callClicks: store.deliveries.filter((d) => d.callClicked).length,
    tracking: { ...tracking, rows: tracking.rows.filter((r) => r.service === 'flystream') },
    note: 'Impression/click/book/call counts per ad from click tokens; bookings are Book OS records carrying the token. Call clicks are taps, not completed calls. Client events are not billing-grade.' } }); });
router.get('/flystream-os/records/:kind', ...staffGate, (req, res) => {
  if (!FLY_MODULES.includes(req.params.kind)) return res.status(404).json({ error: 'unknown module' });
  res.json({ data: store[req.params.kind] }); });
router.post('/flystream-os/records/:kind', ...staffGate, (req, res) => { const kind = req.params.kind;
  if (!FLY_MODULES.includes(kind)) return res.status(404).json({ error: 'unknown module' });
  const v = req.body || {}; if (!v || Array.isArray(v) || typeof v !== 'object') return res.status(400).json({ error: 'Object required' });
  try {
    if (kind === 'placements' && !find('publishers', v.publisher)) throw Error('Publisher required');
    if (kind === 'campaigns') { destination(v.url);
      if (!Number.isInteger(v.budget) || !Number.isInteger(v.cpm) || v.budget < 0 || v.cpm < 0) throw Error('Integer microdollar budget/cpm required'); }
    if (kind === 'conversions') { if (!v.eventId || !find('deliveries', v.delivery)) throw Error('eventId + delivery required');
      if (store.conversions.some((x) => x.id === v.eventId)) return res.status(409).json({ error: 'Duplicate conversion' }); }
    const rec = { ...v, id: kind === 'conversions' ? v.eventId : randomUUID(), created: Date.now(),
      ...(kind === 'campaigns' ? { spent: 0, status: v.status || 'pending' } : {}) };
    store[kind].unshift(rec); audit('create:' + kind, rec.id); res.status(201).json({ data: rec });
  } catch (e) { res.status(400).json({ error: e.message }); } });
router.patch('/flystream-os/records/:kind/:id', ...staffGate, (req, res) => { const kind = req.params.kind;
  if (!FLY_MODULES.includes(kind)) return res.status(404).json({ error: 'unknown module' });
  const old = find(kind, req.params.id); if (!old) return res.status(404).json({ error: 'record not found' });
  if (!['publishers', 'campaigns'].includes(kind)) return res.status(405).json({ error: 'patch not allowed for this module' });
  const allowed = kind === 'publishers' ? ['approved', 'blocked', 'share'] : ['status'];
  Object.assign(old, Object.fromEntries(Object.entries(req.body || {}).filter(([k]) => allowed.includes(k))));
  audit('patch:' + kind, old.id); res.json({ data: old }); });
export default router;
