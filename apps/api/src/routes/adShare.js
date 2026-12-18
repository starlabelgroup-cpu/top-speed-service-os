// Ad Share Enterprise door (the Owner 2026-12-16: "Build Ad Share full", OPS-14
// exact Master + Codex). Mounted at shared /api/v1 — per-route gates only,
// NO unscoped router.use(auth) (2026-11-17 trap).
// Core per Codex: selection, agreements, format separation (FlyStream text
// only, PulseStream display/video), opaque-token click, impression dedup,
// budget accounting. Writes are staff-gated (Service OS session), not a
// shared admin key. Store is session-scoped until ADSHARE_DATABASE_URL is
// configured — never bill on client impression events.
import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { AD_SHARE } from '../data/adShare.js';
import { newStore, selectAd, validateCampaign, recordImpression, recordClick } from '../data/adShareCore.js';
import { recordAdEvent, adTrackingReport, cleanAdRef } from '../services/adTracking.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];
const store = newStore(AD_SHARE.foundingPlacements);
const persistent = !!process.env.ADSHARE_DATABASE_URL;
const now = () => Math.floor(Date.now() / 1000);
const counts = () => ({
  publishers: store.publishers.size, placements: store.placements.size,
  agreements: store.agreements.size, campaigns: store.campaigns.size,
  deliveries: store.deliveries.size, events: store.events.size,
  impressions: [...store.events.values()].filter((e) => e.kind === 'impression').length,
  clicks: [...store.events.values()].filter((e) => e.kind === 'click').length,
});

router.get('/ad-share/health', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ data: { name: AD_SHARE.name, version: AD_SHARE.version, area: AD_SHARE.area, console: '/ad-share', player: '/ad-share/player.js', persistent, counts: counts(), note: 'FlyStream text-only; PulseStream display/video. Playback is not proof of audience impressions.' } });
});
router.get('/ad-share/catalog', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ data: AD_SHARE });
});
router.get('/ad-share/console', ...staffGate, (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ data: { ...AD_SHARE, persistent, counts: counts(),
    publishers: [...store.publishers.values()], placements: [...store.placements.values()],
    agreements: [...store.agreements.values()],
    campaigns: [...store.campaigns.values()].map(({ destination, ...c }) => c) } });
});
router.get('/ad-share/reports', ...staffGate, async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const tracking = await adTrackingReport();
  res.json({ data: { counts: counts(), tracking, billingGrade: false, note: 'Precise per-ad tracking below (attribution tokens through Book OS/Super Booking/call click). Client impression events are not billing-grade without verified viewability.' } });
});

// Precise tracking (the Owner 2026-12-16): issue a token per ad delivery
// (impression), record book/call clicks against it, and carry it into
// Super Booking so the Book OS booking records the exact ad.
router.post('/ad-share/track', async (req, res) => {
  const token = await recordAdEvent('impression', req.body || {});
  if (!token) return res.status(400).json({ error: 'service and adId required' });
  res.json({ data: { token } });
});
router.post('/ad-share/track/event', async (req, res) => {
  const kind = ['book_click', 'call_click', 'click'].includes(req.body?.kind) ? req.body.kind : null;
  if (!kind) return res.status(400).json({ error: 'kind must be book_click, call_click or click' });
  const token = await recordAdEvent(kind, req.body || {});
  if (!token) return res.status(400).json({ error: 'service and adId required' });
  res.json({ data: { recorded: true, token } });
});
router.get('/ad-share/track/click/:token', async (req, res) => {
  const ref = cleanAdRef({ service: req.query.service, adId: req.query.ad_id, token: req.params.token, placement: req.query.placement });
  if (!ref.service || !ref.adId) return res.status(400).json({ error: 'service and ad_id required' });
  await recordAdEvent('book_click', ref);
  const q = new URLSearchParams({ utm_source: ref.service, utm_medium: ref.placement || 'ad', utm_campaign: ref.adId, ad_service: ref.service, ad_id: ref.adId, ad_token: ref.token });
  res.redirect(302, 'https://topspeedserviceos.com/super-booking?' + q.toString());
});

// Public ad request (Codex /v1/ads/request): eligible campaign or honest null.
router.post('/ad-share/ads/request', (req, res) => {
  const placement = String(req.body?.placement || '');
  const a = selectAd(store, placement, now());
  if (!a) return res.json({ data: { ad: null, placement, note: 'No eligible advertisement — agreement, format, schedule, budget and category rules applied.' } });
  const token = randomBytes(24).toString('base64url');
  store.deliveries.set(token, { token, campaign: a.id, placement, created: now(), expires: now() + 3600 });
  recordAdEvent('impression', { service: placement === 'top-text' ? 'flystream' : 'pulsestream', adId: a.id, token, placement, host: req.body?.host });
  res.json({ data: { ad: { format: a.format, headline: a.headline, body: a.body, media: a.media }, token, click: '/api/v1/ad-share/click/' + token } });
});
router.post('/ad-share/events/impression', (req, res) => {
  const r = recordImpression(store, String(req.body?.token || ''), now());
  if (r.error) return res.status(r.status).json({ error: r.error });
  res.json({ data: { recorded: r.recorded } });
});
router.get('/ad-share/click/:token', (req, res) => {
  const dest = recordClick(store, req.params.token, now());
  if (!dest) return res.status(404).json({ error: 'invalid token' });
  res.redirect(302, dest);
});

// Staff writes (Codex admin POSTs, Service OS staff session instead of key).
const specs = {
  '/ad-share/publishers': ['publishers', ['id', 'name']],
  '/ad-share/placements': ['placements', ['id', 'publisher', 'format', 'blocked', 'active']],
  '/ad-share/agreements': ['agreements', ['publisher', 'advertiser', 'active']],
  '/ad-share/campaigns': ['campaigns', ['id', 'advertiser', 'format', 'headline', 'body', 'media', 'destination', 'category', 'publisher_target', 'start', 'end', 'budget', 'cost', 'active']],
};
for (const [path, [table, fields]] of Object.entries(specs)) {
  router.post(path, ...staffGate, (req, res) => {
    const x = req.body || {};
    for (const f of fields) if (x[f] === undefined) return res.status(400).json({ error: 'missing ' + f });
    if (table === 'campaigns') { const e = validateCampaign(x); if (e) return res.status(400).json({ error: e }); }
    if (table === 'placements' && !['text', 'display', 'video'].includes(x.format)) return res.status(400).json({ error: 'format must be text, display or video' });
    const row = Object.fromEntries(fields.map((f) => [f, x[f]]));
    if (table === 'campaigns') row.spent = 0;
    const key = table === 'agreements' ? row.publisher + '|' + row.advertiser : row.id;
    if (store[table].has(key)) return res.status(409).json({ error: 'already exists' });
    store[table].set(key, row);
    res.status(201).json({ data: { created: true, persistent, note: persistent ? '' : 'Session store until ADSHARE_DATABASE_URL is configured.' } });
  });
}
export default router;
