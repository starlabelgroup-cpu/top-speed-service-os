import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';

/**
 * Ad GPS (Owner directive 2026-12-22: "Create ad tracking system
 * called Ad GPS for ad update, ad visuals, ad fly stream by ad
 * stream and integrate ad spend system").
 *
 * One tracking intake + reporting layer for every Top Speed ad
 * stream:
 *   ad-updates — Ad Updates (Tops Updates house promos + published
 *                ad posts, tops-updates-embed.js)
 *   ad-visuals — Ad Visuals streaming playlist (Racing Ads + photo
 *                masters, shared/stream-embed.js)
 *   fly-stream — Ad Fly Stream (FlyStream/AdStream rotation player,
 *                rotation-embed.js, DF series)
 *
 *   POST /ad-gps/events  — public ingest (impression/click/call/
 *                          booking) with optional dedup token.
 *   GET  /ad-gps/health  — public descriptor + live counts.
 *   GET  /ad-gps/summary — staff only: per-stream totals with CTR,
 *                          per-ad and per-surface breakdowns, and
 *                          the Ad Spend integration pointers the
 *                          console merges in (Ad Spend AI overview
 *                          + Fly campaign ledger).
 *
 * Honesty rules, same as AdStream OS: events are session-scoped
 * until AD_GPS_DATABASE_URL is configured; client events are not
 * billing-grade; no impressions, clicks or revenue are invented.
 * Mounted at the shared /api/v1 prefix; per-route gates only, NO
 * unscoped auth gate.
 */
const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

const STREAMS = {
  'ad-updates': 'Ad Updates — house promos + published ad posts (Tops Updates)',
  'ad-visuals': 'Ad Visuals — streaming playlist (Racing Ads + photo masters)',
  'fly-stream': 'Ad Fly Stream — RETIRED 2026-12-22, replaced by Super Fly Stream (historical DF-series events)',
  'super-fly-stream': 'Super Fly Stream — AdStream Technologies sponsored player + Google Ads destinations (PT-779)',
  'low-fly-stream': 'Low Fly Stream — low-visibility partner websites: local news outlets + local websites, per-partner + per-placement tracking (PT-786)',
};
const TYPES = ['impression', 'click', 'call', 'booking'];
const persistent = !!process.env.AD_GPS_DATABASE_URL;

const events = [];
const seen = new Set();
const MAX_EVENTS = 10000;

function summarize() {
  const byStream = {};
  for (const key of Object.keys(STREAMS)) {
    byStream[key] = { name: STREAMS[key], impressions: 0, clicks: 0, calls: 0, bookings: 0, ctr: 0 };
  }
  const byAd = {};
  const bySurface = {};
  for (const e of events) {
    const s = byStream[e.stream];
    if (s) {
      if (e.type === 'impression') s.impressions++;
      if (e.type === 'click') s.clicks++;
      if (e.type === 'call') s.calls++;
      if (e.type === 'booking') s.bookings++;
    }
    const adKey = e.stream + ':' + (e.adId || '(unknown)');
    if (!byAd[adKey]) byAd[adKey] = { stream: e.stream, adId: e.adId || '', link: e.link || '', impressions: 0, clicks: 0, calls: 0, bookings: 0, ctr: 0 };
    const a = byAd[adKey];
    if (e.link && !a.link) a.link = e.link;
    if (e.type === 'impression') a.impressions++;
    if (e.type === 'click') a.clicks++;
    if (e.type === 'call') a.calls++;
    if (e.type === 'booking') a.bookings++;
    if (e.surface) bySurface[e.surface] = (bySurface[e.surface] || 0) + 1;
  }
  for (const k of Object.keys(byStream)) {
    const s = byStream[k];
    s.ctr = s.impressions ? Math.round((s.clicks / s.impressions) * 10000) / 100 : 0;
  }
  const ads = Object.values(byAd);
  for (const a of ads) a.ctr = a.impressions ? Math.round((a.clicks / a.impressions) * 10000) / 100 : 0;
  ads.sort((x, y) => (y.clicks - x.clicks) || (y.impressions - x.impressions));
  const surfaces = Object.entries(bySurface).map(([surface, count]) => ({ surface, events: count }));
  surfaces.sort((x, y) => y.events - x.events);
  return { total: events.length, byStream, ads: ads.slice(0, 100), surfaces: surfaces.slice(0, 50) };
}

const catalog = {
  name: 'Ad GPS',
  version: '1.0.0',
  console: '/ad-gps',
  streams: STREAMS,
  types: TYPES,
  spendIntegration: {
    adSpendAi: '/api/v1/ad-spend-ai/overview',
    flyLedger: '/api/v1/fly/console',
    adstreamReports: '/api/v1/adstream-os/reports',
    note: 'Ad GPS tracks delivery and engagement per stream; spend lives in Ad Spend AI and the Fly campaign ledger — the Ad GPS console merges them, it does not move money or invent spend.',
  },
  note: 'Playback/client events are not proof of audience impressions or revenue. Events are session-scoped until AD_GPS_DATABASE_URL is configured. No demo data.',
};

router.get('/ad-gps/health', (req, res) => {
  res.set('Cache-Control', 'no-store');
  const s = summarize();
  res.json({ data: { ...catalog, persistent, counts: { total: s.total, byStream: s.byStream } } });
});

/**
 * Shared intake (Flywheel Bridge, APR-20261222): the POST route
 * below and the Flywheel Bridge's engagement forwarding both record
 * through this one function, so dedup and counting stay identical.
 * Returns { result: 'recorded' | 'deduped' | 'invalid', token }.
 */
export function recordEvent(input) {
  const b = input || {};
  const stream = String(b.stream || '');
  const type = String(b.type || '');
  if (!STREAMS[stream] || !TYPES.includes(type)) return { result: 'invalid', token: '' };
  const token = String(b.token || randomBytes(16).toString('base64url')).slice(0, 128);
  const key = token + ':' + type;
  if (b.token && seen.has(key)) return { result: 'deduped', token };
  seen.add(key);
  events.push({
    stream,
    type,
    adId: String(b.adId || '').slice(0, 80),
    link: String(b.link || '').slice(0, 500),
    surface: String(b.surface || '').slice(0, 200),
    placement: String(b.placement || '').slice(0, 80),
    at: Math.floor(Date.now() / 1000),
  });
  if (events.length > MAX_EVENTS) events.shift();
  return { result: 'recorded', token };
}

router.post('/ad-gps/events', (req, res) => {
  const r = recordEvent(req.body || {});
  if (r.result === 'invalid') {
    return res.status(400).json({ error: 'stream/type invalid', code: 'AD_GPS_EVENT_INVALID' });
  }
  if (r.result === 'deduped') return res.json({ data: { recorded: false, deduped: true, token: r.token } });
  return res.status(202).json({ data: { recorded: true, token: r.token } });
});

router.get('/ad-gps/summary', ...staffGate, (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ data: { ...catalog, persistent, summary: summarize(), recent: events.slice(-100).reverse() } });
});

export default router;

