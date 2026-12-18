// FlyStream OS full package (the Owner 2026-12-16) — Master Specification
// 15 sections + Appendix A/B + Codex core ported exact. Text-only;
// PulseStream is display/video. Additive: /fly-stream page untouched.
// Mounted at shared /api/v1 — per-route gates only, NO unscoped auth.
// Browser events are measurement approximations, never billing proof.
import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { FLY_SECTIONS, FLY_CATALOG, FLY_MODULES } from '../data/flystreamOs.js';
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
const health = () => ({ name: 'FlyStream OS by AdStream — Text Ads', area: 143, version: '1.1.0',
  console: '/flystream-os', player: '/flystream-os/player.js', sections: FLY_SECTIONS.length, persistent,
  modules: FLY_MODULES, counts: Object.fromEntries(FLY_MODULES.map((m) => [m, store[m].length])),
  lockedFacts: '$99 diagnostic credited / $210 flat labor / 90-day parts+labor / Mon-Fri 8am-7pm / (844) 460-7038',
  partnerNetwork: { embed: '<script src="https://topspeedserviceos.com/flystream-os/player.js" data-placement="YOUR_PLACEMENT" async></script>', clickable: true, tracking: ['impression', 'click', 'book_click', 'call_click', 'booking'], houseFill: true },
  note: 'Partner website network: clickable text ads with click-token impression/click/call/booking tracking; house ads fill until a signed partner campaign serves. Text-only rotating clickable ads. PulseStream handles display/video. Proposed prices/partnerships not deployed or verified. No demo partners/revenue. Records session-scoped until FLYSTREAM_DATABASE_URL.',
  gates: ['FLYSTREAM_DATABASE_URL persistence', 'signed publisher agreement + verified origin before external serving',
    'authenticated multi-tenant accounts/RBAC + signed device credentials', 'verified viewability/fraud before billing',
    'Stripe/settlement before paid campaigns/payouts/credits', 'physical proof-of-play is not audience impressions'] });
router.get('/flystream-os/health', (req, res) => { res.set('Cache-Control', 'no-store'); res.json({ data: health() }); });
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
