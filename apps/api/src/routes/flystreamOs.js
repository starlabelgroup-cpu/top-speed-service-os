// FlyStream OS full package (Ramone 2026-12-16) — Master Specification
// 15 sections + Appendix A/B + Codex core ported exact. Text-only;
// PulseStream is display/video. Additive: /fly-stream page untouched.
// Mounted at shared /api/v1 — per-route gates only, NO unscoped auth.
// Browser events are measurement approximations, never billing proof.
import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { FLY_SECTIONS, FLY_CATALOG, FLY_MODULES } from '../data/flystreamOs.js';
const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];
const persistent = !!process.env.FLYSTREAM_DATABASE_URL;
const store = Object.fromEntries(FLY_MODULES.map((m) => [m, []]));
const find = (k, id) => store[k].find((x) => x.id === id);
const audit = (action, entity) => store.audit.unshift({ id: randomUUID(), action, entity, created: Date.now() });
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
  const d = { id: randomUUID(), campaign: a.id, placement: placementId, created: now, viewed: 0, clicked: 0 };
  store.deliveries.unshift(d); return { token: d.id, title: a.title, body: a.body, category: a.category, sponsored: true };
}
export function view(token, now = Date.now()) {
  const d = find('deliveries', token); if (!d || d.viewed || now - d.created > 300000) return false;
  const c = find('campaigns', d.campaign), p = find('placements', d.placement);
  const pub = p && find('publishers', p.publisher);
  if (!c || !pub || c.status !== 'active' || c.end <= now || (c.spent || 0) + c.cpm > c.budget) return false;
  d.viewed = 1; c.spent = (c.spent || 0) + c.cpm;
  store.ledger.unshift({ id: randomUUID(), publisher: pub.id, campaign: c.id, amount: Math.floor(c.cpm * (pub.share ?? 50) / 100), created: now });
  return true;
}
const health = () => ({ name: 'FlyStream OS by AdStream — Text Ads', area: 143, version: '1.0.0',
  console: '/flystream-os', player: '/flystream-os/player.js', sections: FLY_SECTIONS.length, persistent,
  modules: FLY_MODULES, counts: Object.fromEntries(FLY_MODULES.map((m) => [m, store[m].length])),
  lockedFacts: '$99 diagnostic credited / $210 flat labor / 90-day parts+labor / Mon-Fri 8am-7pm / (844) 460-7038',
  note: 'Text-only rotating clickable ads. PulseStream handles display/video. Proposed prices/partnerships not deployed or verified. No demo partners/revenue. Records session-scoped until FLYSTREAM_DATABASE_URL.',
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
  const ad = req.query.placement ? choose(String(req.query.placement)) : null;
  res.json({ data: { ad, note: ad ? 'Sponsored text ad' : 'No eligible advertisement — no approved publisher/campaign serving yet.' } }); });
router.post('/flystream-os/events/view', (req, res) => { const ok = view(String(req.body?.token || ''));
  res.json({ data: { counted: ok, note: 'Visibility approximation, not independently verified traffic or billing proof.' } }); });
router.get('/flystream-os/click/:token', (req, res) => { const d = find('deliveries', req.params.token);
  const c = d && find('campaigns', d.campaign);
  if (!c) return res.status(404).json({ error: 'delivery not found' });
  if (!d.clicked) { d.clicked = 1; audit('click', c.id); }
  try { return res.redirect(302, destination(c.url)); } catch { return res.status(400).json({ error: 'invalid destination' }); } });
router.get('/flystream-os/console', ...staffGate, (req, res) => res.json({ data: health() }));
router.get('/flystream-os/reports', ...staffGate, (req, res) => { res.set('Cache-Control', 'no-store');
  res.json({ data: { ...health(), ledgerMicrodollars: store.ledger.reduce((a, x) => a + (x.amount || 0), 0),
    views: store.deliveries.filter((d) => d.viewed).length, clicks: store.deliveries.filter((d) => d.clicked).length } }); });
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
