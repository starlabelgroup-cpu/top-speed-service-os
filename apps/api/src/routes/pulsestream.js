import { Router } from 'express';
import crypto from 'node:crypto';
import { TU_PULSESTREAM_REGISTRY, tuActivePromos, tuPublic } from '../data/topsUpdates.js';

// PulseStream 5.0 — the Owner approved "Build PulseStream full" 2026-12-15.
// Blueprint/code reference only. Florida-only publisher distribution of
// the 139-flyer FlyOS rotation. Prospects only: no agreements, none
// serving, no impressions/revenue invented. Scoped paths only.
const router = Router();
const PROSPECTS = ['Fix It or Replace','DevicePitfalls','Appliance Repair Forums','RunsAgain','HomeTips','House Repair Talk','Hometalk','Tamarac Talk','Coral Springs Talk','Coconut Creek Talk','Margate Talk','Parkland Talk','BrowardFocus News','South Florida on the Cheap','PompanoBeach.News','Broward-Palm Beach New Times'];
const CHANNELS = ['appliance','refrigerator','laundry','kitchen','commercial','local','offers','flyers','video','shopping','live','booking','partners','exchange'];
const PROGRAMMING = [['12am-6am','Overnight education'],['6am-9am','Morning ignition'],['9am-12pm','Service rush'],['12pm-3pm','Marketplace'],['3pm-6pm','Afternoon service'],['6pm-9pm','Homeowner prime time'],['9pm-12am','Next-day booking']];
const FORMATS = ['text','banner','sidebar','native','article','ticker','carousel','video','mini-player','end-card','spotlight','checkout','booking','shopping','availability','search','confirmation','product'];
const GATES = [
  { id: 'database', env: ['PULSESTREAM_DATABASE_URL'], note: 'Publisher/placement/campaign/delivery/event/conversion records' },
  { id: 'admin-auth', env: ['PULSESTREAM_ADMIN_KEY'], note: '24+ char staff key, never exposed to publishers' },
  { id: 'stream-provider', env: ['FLYSTREAM_PROVIDER_KEY'], note: 'Video/broadcast; text rotation works without it, no broadcast claimed' },
  { id: 'publisher-consent', env: [], note: 'Written consent + domain verification per publisher before serving' },
  { id: 'payments', env: ['STRIPE_SECRET_KEY'], note: 'No paid inventory until consent/viewability/fraud/reconciliation pass' },
];
const missing = (names) => names.filter((n) => !process.env[n]);
function adminGate(req, res) {
  const key = process.env.PULSESTREAM_ADMIN_KEY || '';
  if (key.length < 24) { res.status(503).json({ ok: false, error: 'not_configured', gate: 'admin-auth', missing_env: ['PULSESTREAM_ADMIN_KEY'] }); return false; }
  const a = Buffer.from(String(req.headers.authorization || ''));
  const b = Buffer.from('Bearer ' + key);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) { res.status(401).json({ ok: false, error: 'unauthorized' }); return false; }
  return true;
}
router.get('/pulsestream/health', (req, res) => res.json({ ok: true, service: 'pulsestream', version: '5.0.0', mode: 'real', territory: 'Florida only', gates: GATES.map((g) => ({ id: g.id, status: missing(g.env).length ? 'not_configured' : 'credentials_present_unverified', missing_env: missing(g.env), note: g.note })) }));
router.get('/pulsestream/connect', (req, res) => res.json({ ok: true, service: 'pulsestream', parent: 'PulseStreet', channels: CHANNELS, programming_et: PROGRAMMING.map((p) => ({ block: p[0], name: p[1] })), formats: FORMATS, prospects: PROSPECTS.length, prospect_status: 'prospect_no_agreement', rotation: { source: 'https://speed-flyers-flyos.vercel.app/api/rotation', total: 139, seconds: 180 }, booking: 'https://topspeedserviceos.com/book', prices: '$99 diagnostic credited toward $210 labor, 90-day parts+labor, Mon-Fri 8am-7pm, (844) 460-7038' }));
router.get('/pulsestream/catalog', (req, res) => res.json({ ok: true, publishers: PROSPECTS.map((name) => ({ name, status: 'prospect', agreement: false, placement_serving: false })), channels: CHANNELS, formats: FORMATS, note: 'Prospects only. No publisher connected, no impressions or revenue claimed.' }));
router.get('/pulsestream/rotation', async (req, res) => {
  try {
    const r = await fetch('https://speed-flyers-flyos.vercel.app/api/rotation');
    const d = await r.json();
    res.status(r.ok ? 200 : 502).json({ ok: r.ok, source: 'flyos-rotation', total: d.total, rotation_seconds: d.rotation_seconds, current: d.current || null });
  } catch { res.status(502).json({ ok: false, error: 'rotation_upstream_unavailable' }); }
});
router.get('/pulsestream/docs', (req, res) => { res.type('html').send('<h1>PulseStream API</h1><p>GET /api/v1/pulsestream/health connect catalog rotation. Admin writes require PULSESTREAM_ADMIN_KEY + PULSESTREAM_DATABASE_URL; gated 503 until configured. No paid inventory until publisher consent, domain verification, viewability, fraud and reconciliation pass.</p>'); });
router.get('/pulsestream/dashboard', (req, res) => { if (!adminGate(req, res)) return; res.json({ ok: true, metrics: { impressions: null, clicks: null, conversions: null, revenue_cents: null }, note: 'Null until real recorded events exist. Scheduled slots are never impressions.' }); });
// --- Advertiser-grade inventory (the Owner 2026-12-18 00:24 EST: "pulse
// stream video and display ads built for advertisers like Amazon").
// The PulseStream display + video placements are REGISTERED here and
// in the Flywheel Advertiser Platform product list (Area 145) so the
// existing advertiser systems can sell them — no second advertiser
// system. Today PulseStream serves Top Speed HOUSE promos through
// these slots via Tops Updates (Area 153). Advertisers 0, spend 0.
router.get('/pulsestream/advertiser-placements', (req, res) => res.json({ ok: true, registry: TU_PULSESTREAM_REGISTRY, advertisers: 0, spend: 0, sellVia: ['Flywheel Advertiser Platform (Area 145)', 'Ad Partnerships (Area 149)'], note: 'House promos serve today; advertiser serving waits on signed agreement + office approval in those systems.' }));
router.get('/pulsestream/house/display', (req, res) => {
  const layout = String(req.query.layout || '');
  const set = tuActivePromos({ placement: 'pulsestream-display', layout: layout || undefined });
  res.json({ ok: true, kind: 'house', label: 'HOUSE PROMO — TOPS UPDATES', count: set.length, promos: set.map((p) => tuPublic(p, { placement: 'pulsestream-display' })) });
});
router.get('/pulsestream/house/video', (req, res) => {
  const set = tuActivePromos({ placement: 'pulsestream-video', layout: 'video' }).filter((p) => p.video && p.video.url);
  res.json({ ok: true, kind: 'house', label: 'HOUSE PROMO — TOPS UPDATES', count: set.length, promos: set.map((p) => tuPublic(p, { placement: 'pulsestream-video' })), note: set.length ? undefined : 'No house video spot yet — the slot renders nothing rather than fake footage. Staff add a real Top Speed video in Tops Updates (Area 153).' });
});
for (const name of ['publishers', 'placements', 'campaigns', 'events', 'conversions']) {
  router.get('/pulsestream/' + name, (req, res) => res.json({ ok: true, records: [], note: 'Empty until database gate is configured; nothing invented.' }));
  router.post('/pulsestream/' + name, (req, res) => {
    if (!adminGate(req, res)) return;
    res.status(503).json({ ok: false, error: 'not_configured', gate: 'database', missing_env: missing(['PULSESTREAM_DATABASE_URL']), note: 'Records are not faked in memory. Provision Postgres, set env, redeploy.' });
  });
}
export default router;
