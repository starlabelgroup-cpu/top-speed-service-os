import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { flywheelAds, addFlywheelAd, removeFlywheelAd } from '../data/flywheelOverlay.js';
import { recordEvent as recordAdGpsEvent } from './adGps.js';

/**
 * Flywheel Bridge (Flywheel integration, APR-20261222 — Owner:
 * "Integrate it — wire Flywheel into the live Service OS").
 *
 * The bridge between the Flywheel AI Advertising Platform
 * (Ad Central / AdShare / AdStream / AdField — Ramone's platform,
 * built 2026-12-22) and the live Service OS:
 *
 *   GET    /flywheel/health              — public descriptor +
 *                                          bridge state (overlay
 *                                          count, event count,
 *                                          hosted-API gate).
 *   GET    /flywheel/playlist            — public: the published
 *                                          Flywheel ads, in stream
 *                                          playlist shape. The
 *                                          same ads are merged
 *                                          into GET /stream/playlist
 *                                          by routes/stream.js.
 *   POST   /flywheel/events              — public ingest for
 *                                          Flywheel platform events
 *                                          (campaign / distribution /
 *                                          field / inventory kinds).
 *                                          Engagement kinds
 *                                          (impression/click/call/
 *                                          booking) are forwarded
 *                                          into Ad GPS under the
 *                                          mapped stream.
 *   POST   /flywheel/distribution/publish — STAFF: publish one
 *                                          APPROVED Flywheel
 *                                          distribution job into
 *                                          the live stream rotation.
 *   DELETE /flywheel/distribution/:id     — STAFF: pull a published
 *                                          Flywheel ad back out.
 *   GET    /flywheel/summary              — STAFF: overlay ads,
 *                                          recent bridge events,
 *                                          gate state.
 *
 * Honesty rules: the overlay and the event ring are session-scoped
 * until FLYWHEEL_DATABASE_URL is configured; the standalone
 * Flywheel API is reached at FLYWHEEL_API_URL once Ramone hosts
 * it (NOT_CONFIGURED until then — the bridge works without it,
 * because publishing flows through this staff gate). No ad is
 * published without a Flywheel AdID and an https destination.
 * Mounted at the shared /api/v1 prefix; per-route gates only, NO
 * unscoped auth gate.
 */
const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

const EVENT_KINDS = [
  'campaign.created', 'campaign.status_changed',
  'distribution.job_created', 'distribution.published',
  'field.task_created', 'field.evidence_submitted',
  'inventory.created', 'inventory.status_changed',
  'impression', 'click', 'call', 'booking',
];
const ENGAGEMENT = ['impression', 'click', 'call', 'booking'];
const CHANNEL_STREAM = {
  FIELD: 'fly-stream', PRINT: 'fly-stream',
  WEB: 'ad-visuals', SOCIAL: 'ad-visuals', VIDEO: 'ad-visuals',
  CTV: 'ad-visuals', AUDIO: 'ad-visuals', DOOH: 'ad-visuals', RETAIL: 'ad-visuals',
};

const bridgeEvents = [];
const MAX_BRIDGE_EVENTS = 1000;
const persistent = !!process.env.FLYWHEEL_DATABASE_URL;
const hostedApi = process.env.FLYWHEEL_API_URL || null;

const catalog = {
  name: 'Flywheel Bridge',
  version: '1.0.0',
  console: '/flywheel',
  platform: 'Flywheel AI Advertising Platform (Ad Central / AdShare / AdStream / AdField)',
  endpoints: {
    health: 'GET /api/v1/flywheel/health',
    playlist: 'GET /api/v1/flywheel/playlist',
    events: 'POST /api/v1/flywheel/events',
    publish: 'POST /api/v1/flywheel/distribution/publish (staff)',
    unpublish: 'DELETE /api/v1/flywheel/distribution/:id (staff)',
    summary: 'GET /api/v1/flywheel/summary (staff)',
  },
  mergedInto: {
    streamPlaylist: 'GET /api/v1/stream/playlist',
    adGps: 'POST /api/v1/ad-gps/events (engagement kinds forwarded)',
  },
  note: 'Published Flywheel ads join the live stream rotation additively; the base rotation is never modified. Overlay and bridge events are session-scoped until FLYWHEEL_DATABASE_URL is configured. The standalone Flywheel API answers at FLYWHEEL_API_URL once hosted. No demo data.',
};

function state() {
  return {
    ...catalog,
    persistent,
    hostedApi: hostedApi || 'NOT_CONFIGURED',
    overlay: { count: flywheelAds.length, ads: flywheelAds },
    bridgeEvents: bridgeEvents.length,
  };
}

router.get('/flywheel/health', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ data: state() });
});

router.get('/flywheel/playlist', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ data: { source: 'flywheel', count: flywheelAds.length, ads: flywheelAds } });
});

router.post('/flywheel/events', (req, res) => {
  const b = req.body || {};
  const kind = String(b.kind || '');
  if (!EVENT_KINDS.includes(kind)) {
    return res.status(400).json({ error: 'kind invalid', code: 'FLYWHEEL_EVENT_INVALID' });
  }
  const evt = {
    kind,
    tenantId: String(b.tenantId || '').slice(0, 80),
    adId: String(b.adId || '').slice(0, 80),
    campaignId: String(b.campaignId || '').slice(0, 80),
    channel: String(b.channel || '').slice(0, 24),
    link: String(b.link || '').slice(0, 500),
    surface: String(b.surface || 'flywheel-platform').slice(0, 200),
    at: Math.floor(Date.now() / 1000),
  };
  bridgeEvents.push(evt);
  if (bridgeEvents.length > MAX_BRIDGE_EVENTS) bridgeEvents.shift();
  let forwarded = false;
  if (ENGAGEMENT.includes(kind)) {
    const r = recordAdGpsEvent({
      stream: CHANNEL_STREAM[evt.channel] || 'ad-visuals',
      type: kind,
      adId: evt.adId,
      link: evt.link,
      surface: evt.surface,
      placement: 'flywheel-bridge',
    });
    forwarded = r.result === 'recorded';
  }
  return res.status(202).json({ data: { recorded: true, forwardedToAdGps: forwarded } });
});

router.post('/flywheel/distribution/publish', ...staffGate, (req, res) => {
  const b = req.body || {};
  const adId = String(b.adId || '').trim();
  const payload = (b.payload && typeof b.payload === 'object') ? b.payload : {};
  const link = String(payload.link || b.link || '').trim();
  const name = String(payload.title || payload.name || b.name || '').trim();
  if (!adId || !adId.startsWith('AD-')) {
    return res.status(400).json({ error: 'A Flywheel AdID (AD-…) is required', code: 'FLYWHEEL_ADID_REQUIRED' });
  }
  if (!/^https:\/\//i.test(link)) {
    return res.status(400).json({ error: 'An https destination link is required', code: 'FLYWHEEL_LINK_REQUIRED' });
  }
  if (!name) {
    return res.status(400).json({ error: 'An ad title is required', code: 'FLYWHEEL_TITLE_REQUIRED' });
  }
  const ad = addFlywheelAd({
    id: 'FW-' + adId.replace(/^AD-/, ''),
    name: name.slice(0, 120),
    link: link.slice(0, 500),
    cta: String(payload.cta || 'Learn More').slice(0, 80),
    callLink: 'tel:+18444607038',
    callCta: 'Call (844) 460-7038',
    artUrl: String(payload.artUrl || '').startsWith('https://') ? String(payload.artUrl).slice(0, 500) : '/api/v1/stream/art/RA-02',
    source: 'flywheel',
    flywheelAdId: adId,
    campaignId: String(b.campaignId || '').slice(0, 80),
    channel: String(b.channel || '').slice(0, 24),
  });
  bridgeEvents.push({ kind: 'distribution.published', tenantId: String(b.tenantId || '').slice(0, 80), adId, campaignId: ad.campaignId, channel: ad.channel, link: ad.link, surface: 'service-os-bridge', at: Math.floor(Date.now() / 1000) });
  return res.status(201).json({ data: { published: true, ad } });
});

router.delete('/flywheel/distribution/:id', ...staffGate, (req, res) => {
  const removed = removeFlywheelAd(String(req.params.id || ''));
  if (!removed) return res.status(404).json({ error: 'Published ad not found', code: 'FLYWHEEL_AD_NOT_FOUND' });
  return res.json({ data: { removed: true, id: String(req.params.id) } });
});

router.get('/flywheel/summary', ...staffGate, (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ data: { ...state(), recentEvents: bridgeEvents.slice(-100).reverse() } });
});

export default router;
