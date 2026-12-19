// Top Speed Media Kit platform (the Owner 2026-12-17) — Slickdeals/Allrecipes-style
// placements + audience + seasonal + partner directory, Zillow Elevate-style
// campaign manager with location targeting. Honest analytics only.
// Mounted at shared /api/v1 — per-route gates only, NO unscoped auth.
import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { MK_CATALOG, MK_MODULES } from '../data/mediaKit.js';
import { MEDIA_KIT_PDF } from '../assets/mediaKitPdf.js';
const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];
const persistent = !!process.env.MEDIA_KIT_DATABASE_URL;
const store = Object.fromEntries(MK_MODULES.map((m) => [m, []]));
const gates = ['MEDIA_KIT_DATABASE_URL persistence (records in memory until set)',
  'Signed partner/advertiser agreement + verified domain before external serving',
  'GA/Search Console/Bing analytics unreadable until the Owner sign-in — no audience numbers claimed',
  'Verified viewability + fraud prevention before impression billing',
  'Stripe/settlement before paid campaigns or payouts',
  'Push/email/social placements consent + per-post approval gated; Facebook reconnect required',
  'Location radius estimates are illustrative planning math, not guaranteed reach or bookings'];
export function estimate(input = {}) {
  const budget = Math.max(0, Number(input.monthlyBudget) || 0);
  const cpm = Math.max(0.5, Number(input.cpm) || 5);
  const ctr = Math.min(10, Math.max(0, Number(input.ctrPercent) || 0.8));
  const cities = Array.isArray(input.cities) ? input.cities.filter((c) => MK_CATALOG.cities.includes(c)) : [];
  const radius = [5, 10, 15, 25].includes(Number(input.radiusMiles)) ? Number(input.radiusMiles) : 10;
  const impressions = Math.floor((budget / cpm) * 1000);
  const clicks = Math.floor(impressions * ctr / 100);
  return { monthlyBudget: budget, cpm, ctrPercent: ctr, cities, cityCount: cities.length, radiusMiles: radius,
    estimatedImpressions: impressions, estimatedClicks: clicks,
    note: 'Illustrative planning estimate only — not a forecast, guarantee, or verified reach. Booking proof requires a tracked test (call taps + Book OS bookings by ad token).' };
}
export function validateCampaign(c = {}) {
  const errors = [];
  if (!c.name || String(c.name).trim().length < 3) errors.push('name required');
  if (!['calls', 'bookings', 'awareness'].includes(c.goal)) errors.push('goal must be calls|bookings|awareness');
  const loc = c.location || {};
  if (!loc.county && !(Array.isArray(loc.cities) && loc.cities.length) && !(Array.isArray(loc.zips) && loc.zips.length))
    errors.push('location targeting required: county, cities, or zips');
  if (Array.isArray(loc.cities)) for (const city of loc.cities)
    if (!MK_CATALOG.cities.includes(city)) errors.push('city not in Florida coverage: ' + city);
  if (Array.isArray(loc.zips)) for (const z of loc.zips)
    if (!/^3[0-9]{4}$/.test(String(z))) errors.push('ZIP must be a Florida 3xxxx ZIP: ' + z);
  if (loc.radiusMiles && ![5, 10, 15, 25].includes(Number(loc.radiusMiles))) errors.push('radiusMiles must be 5|10|15|25');
  if (!Array.isArray(c.placements) || !c.placements.length) errors.push('at least one placement required');
  else for (const p of c.placements)
    if (!MK_CATALOG.placements.some((x) => x.id === p)) errors.push('unknown placement: ' + p);
  if (!(Number(c.monthlyBudget) > 0)) errors.push('monthlyBudget must be > 0');
  if (c.destination && !String(c.destination).startsWith('https://')) errors.push('destination must be HTTPS');
  return errors;
}
router.get('/media-kit/health', (req, res) => res.json({ data: { ok: true, version: '1.0.0', area: 144,
  placements: MK_CATALOG.placements.length, partners: MK_CATALOG.partners.length,
  signedPartners: 0, persistent, gates } }));
router.get('/media-kit/catalog', (req, res) => res.json({ data: { catalog: MK_CATALOG, modules: MK_MODULES, gates } }));
router.get('/media-kit/placements', (req, res) => res.json({ data: { placements: MK_CATALOG.placements,
  note: 'Proposed monthly pricing, illustrative — confirm in writing before payment. No guaranteed results.' } }));
router.get('/media-kit/partners', (req, res) => res.json({ data: { partners: MK_CATALOG.partners, directory: MK_CATALOG.directory,
  note: 'Prospects with publisher-published prices/analytics claims. None are signed partners; no outreach has been made from this platform.' } }));
router.get('/media-kit/analytics', (req, res) => res.json({ data: MK_CATALOG.analytics }));
router.get('/media-kit/kit', (req, res) => {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="Flywheel-Media-Kit.pdf"');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.send(MEDIA_KIT_PDF);
});
router.post('/media-kit/estimate', (req, res) => res.json({ data: estimate(req.body || {}) }));
router.post('/media-kit/campaigns/preview', (req, res) => {
  const errors = validateCampaign(req.body || {});
  if (errors.length) return res.status(400).json({ error: errors.join('; ') });
  const c = req.body;
  res.json({ data: { status: 'draft-preview', serves: false,
    note: 'Preview only — nothing serves until staff approval + signed agreement + verified domain.',
    campaign: c, estimate: estimate({ monthlyBudget: c.monthlyBudget, cities: c.location?.cities, radiusMiles: c.location?.radiusMiles }) } });
});
router.get('/media-kit/console', ...staffGate, (req, res) => res.json({ data: {
  counts: Object.fromEntries(MK_MODULES.map((m) => [m, store[m].length])), persistent, gates } }));
router.get('/media-kit/reports', ...staffGate, (req, res) => res.json({ data: {
  campaigns: store.campaigns.length, leads: store.leads.length,
  note: 'Impressions/clicks/call taps/bookings report from AD_TRACK by ad token once a signed test runs. Call taps are not completed calls.' } }));
router.get('/media-kit/records/:kind', ...staffGate, (req, res) => {
  if (!MK_MODULES.includes(req.params.kind)) return res.status(404).json({ error: 'unknown module' });
  res.json({ data: store[req.params.kind] }); });
router.post('/media-kit/records/:kind', ...staffGate, (req, res) => {
  const kind = req.params.kind;
  if (!MK_MODULES.includes(kind)) return res.status(404).json({ error: 'unknown module' });
  if (kind === 'campaigns') { const errors = validateCampaign(req.body || {});
    if (errors.length) return res.status(400).json({ error: errors.join('; ') }); }
  const rec = { id: randomUUID(), status: kind === 'campaigns' ? 'draft-pending-approval' : 'recorded',
    ...req.body, created: Date.now() };
  store[kind].unshift(rec); store.audit.unshift({ id: randomUUID(), action: 'create', entity: kind, created: Date.now() });
  res.status(201).json({ data: rec }); });
export default router;
