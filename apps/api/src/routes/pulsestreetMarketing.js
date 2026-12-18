// PulseStreet Marketing OS / Top Connect Services (the Owner 2026-12-16).
// Blueprint v1.0-5.0 (84 sections) + Codex core ported exact. Mounted at
// shared /api/v1 — per-route gates only, NO unscoped auth middleware.
// Records are session-scoped until PULSESTREET_MARKETING_DATABASE_URL is
// configured; no demo data, no invented partners/leads/revenue. Campaign
// budgets are eligibility flags only, not charged or paced.
import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { MODULES, SECTIONS, CATALOG, MODELS, eligible, score, scoreBand, economics } from '../data/pulsestreetMarketing.js';
const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];
const persistent = !!process.env.PULSESTREET_MARKETING_DATABASE_URL;
const store = Object.fromEntries(MODULES.map((m) => [m, []]));
const audit = [];
const counts = () => Object.fromEntries(MODULES.map((m) => [m, store[m].length]));
const total = () => MODULES.reduce((a, m) => a + store[m].length, 0);
const find = (kind, id) => store[kind].find((x) => x.id === id);
function save(kind, value, id = randomUUID()) {
  const data = { ...value, id };
  const i = store[kind].findIndex((x) => x.id === id);
  if (i >= 0) store[kind][i] = data; else store[kind].unshift(data);
  audit.unshift({ action: kind, recordId: id, at: new Date().toISOString() });
  if (audit.length > 1000) audit.pop();
  return data;
}
const catalog = { ...CATALOG, sections: SECTIONS.length, modules: MODULES, models: Object.keys(MODELS) };

router.get('/pulsestreet-marketing/health', (req, res) => { res.set('Cache-Control', 'no-store');
  res.json({ data: { ...catalog, persistent, counts: counts(), totalRecords: total(),
    partners: store.partners.length, locations: store.locations.length, campaigns: store.campaigns.length } }); });
router.get('/pulsestreet-marketing/catalog', (req, res) => { res.set('Cache-Control', 'no-store'); res.json({ data: catalog }); });
router.get('/pulsestreet-marketing/sections', (req, res) => { res.set('Cache-Control', 'no-store');
  res.json({ data: { total: SECTIONS.length, sections: SECTIONS } }); });
router.get('/pulsestreet-marketing/sections/:n', (req, res) => { res.set('Cache-Control', 'no-store');
  const s = SECTIONS.find((x) => x.n === Number(req.params.n));
  if (!s) return res.status(404).json({ error: 'section not found' }); res.json({ data: s }); });
// Codex calculators, exact math (section 75 score, section 76 economics).
router.post('/pulsestreet-marketing/score', (req, res) => {
  const b = req.body || {}; const v = {};
  for (const k of ['traffic','relevance','conversion','affordability','reliability']) {
    v[k] = Number(b[k]); if (!Number.isFinite(v[k]) || v[k] < 0 || v[k] > 100) return res.status(400).json({ error: k + ' must be 0-100' }); }
  const s = score(v); res.json({ data: { score: s, band: scoreBand(s), weights: '15% traffic + 30% relevance + 25% conversion + 20% affordability + 10% reliability' } }); });
router.post('/pulsestreet-marketing/economics', (req, res) => {
  try { const b = req.body || {};
    res.json({ data: economics({ budget: Number(b.budget), cpl: Number(b.cpl), close: Number(b.close), ticket: Number(b.ticket), margin: Number(b.margin) }) });
  } catch (e) { res.status(400).json({ error: e.message }); } });
router.get('/pulsestreet-marketing/models', (req, res) => { res.set('Cache-Control', 'no-store');
  res.json({ data: Object.fromEntries(Object.entries(MODELS).map(([k, f]) => [k, f()])) }); });
router.get('/pulsestreet-marketing/models/:name', (req, res) => { res.set('Cache-Control', 'no-store');
  const f = MODELS[req.params.name]; if (!f) return res.status(404).json({ error: 'model not found' });
  res.json({ data: { name: req.params.name, ...f() } }); });
// Eligibility serve check over staff-entered records only (codex ads/serve).
// Honest empty when no approved location / active campaign exists.
router.get('/pulsestreet-marketing/ads/serve', (req, res) => { res.set('Cache-Control', 'no-store');
  const l = find('locations', String(req.query.location || ''));
  if (!l) return res.json({ data: { eligible: [], note: 'No such staff-entered location record. Nothing serving.' } });
  const list = store.campaigns.filter((c) => eligible(c, l, String(req.query.format || '')));
  res.json({ data: { eligible: list, note: list.length ? 'Eligibility flags only; budgets not charged or paced.' : 'No eligible campaign. Nothing serving.' } }); });

// Staff console / reports / analytics (sign-in gated, 401 signed-out).
router.get('/pulsestreet-marketing/console', ...staffGate, (req, res) => { res.set('Cache-Control', 'no-store');
  res.json({ data: { ...catalog, persistent, counts: counts(), totalRecords: total(), audit: audit.slice(0, 100) } }); });
router.get('/pulsestreet-marketing/reports', ...staffGate, (req, res) => { res.set('Cache-Control', 'no-store');
  res.json({ data: { counts: counts(), totalRecords: total(), billingGrade: false, note: CATALOG.note } }); });
router.get('/pulsestreet-marketing/analytics', ...staffGate, (req, res) => { res.set('Cache-Control', 'no-store');
  res.json({ data: counts() }); });
// 27 operational domains, codex validation exact.
router.get('/pulsestreet-marketing/records/:kind', ...staffGate, (req, res) => { res.set('Cache-Control', 'no-store');
  if (!MODULES.includes(req.params.kind)) return res.status(404).json({ error: 'unknown module' });
  res.json({ data: store[req.params.kind] }); });
router.get('/pulsestreet-marketing/records/:kind/:id', ...staffGate, (req, res) => { res.set('Cache-Control', 'no-store');
  if (!MODULES.includes(req.params.kind)) return res.status(404).json({ error: 'unknown module' });
  const r = find(req.params.kind, req.params.id);
  if (!r) return res.status(404).json({ error: 'record not found' }); res.json({ data: r }); });
router.post('/pulsestreet-marketing/records/:kind', ...staffGate, (req, res) => {
  const kind = req.params.kind; if (!MODULES.includes(kind)) return res.status(404).json({ error: 'unknown module' });
  const v = req.body || {};
  if (!v || Array.isArray(v) || typeof v !== 'object') return res.status(400).json({ error: 'Object required' });
  try {
    if (kind === 'leads') {
      const c = find('consents', v.consentId);
      if (!c || c.granted !== true || c.contact !== v.contact) throw Error('Matching consent required');
      if (!v.contact || !v.campaignId || !v.need || !find('campaigns', v.campaignId)) throw Error('Lead fields required');
      if (store.leads.some((x) => x.contact === v.contact && x.campaignId === v.campaignId))
        return res.status(409).json({ error: 'Duplicate lead' });
    }
    if (kind === 'bookings' && !find('leads', v.leadId)) throw Error('Lead required');
    if (kind === 'conversions' && !find('bookings', v.bookingId)) throw Error('Booking required');
    if (kind === 'campaigns' && (!['text','video','display','human','print'].includes(v.format) || !Number.isInteger(v.budgetCents) || v.budgetCents < 0))
      throw Error('Invalid campaign');
    res.status(201).json({ data: save(kind, v) });
  } catch (e) { res.status(400).json({ error: e.message }); } });
router.patch('/pulsestreet-marketing/records/:kind/:id', ...staffGate, (req, res) => {
  const kind = req.params.kind; if (!MODULES.includes(kind)) return res.status(404).json({ error: 'unknown module' });
  const old = find(kind, req.params.id); if (!old) return res.status(404).json({ error: 'record not found' });
  if (!['locations','campaigns','shifts','missions'].includes(kind)) return res.status(405).json({ error: 'patch not allowed for this module' });
  const allowed = kind === 'locations' ? ['approved','restrictedCategories'] : ['status'];
  const patch = Object.fromEntries(Object.entries(req.body || {}).filter(([k]) => allowed.includes(k)));
  res.json({ data: save(kind, { ...old, ...patch }, req.params.id) }); });
export default router;
