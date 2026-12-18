// PDF Full Package (the Owner 2026-12-16): full package for everything with
// PDF received. Additive only — existing platforms untouched, nothing
// removed. Catalog public; blueprint section bodies + records staff-gated.
// Mounted at shared /api/v1 — per-route gates only, NO unscoped auth.
import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { PDF_CATALOG, PDF_SECTIONS, PDF_MODULES } from '../data/pdfFullPackage.js';
const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];
const persistent = !!process.env.PDF_FULL_PACKAGE_DATABASE_URL;
const store = Object.fromEntries(PDF_MODULES.map((m) => [m, []]));
const totalSections = PDF_CATALOG.reduce((a, c) => a + c.sections, 0);
const catalog = { name: 'PDF Full Package — Everything With PDF', pdfs: PDF_CATALOG.length,
  sections: totalSections, persistent, modules: PDF_MODULES,
  lockedFacts: '$99 diagnostic credited / $210 flat labor / 90-day parts+labor / Mon-Fri 8am-7pm / (844) 460-7038',
  note: 'Every uploaded PDF listed; duplicates and non-platform docs flagged, not built as platforms. Proposed prices in PDFs stay PROPOSED. Records session-scoped until PDF_FULL_PACKAGE_DATABASE_URL.' };
router.get('/pdf-full-package/health', (req, res) => { res.set('Cache-Control', 'no-store');
  res.json({ data: { ...catalog, counts: Object.fromEntries(PDF_MODULES.map((m) => [m, store[m].length])) } }); });
router.get('/pdf-full-package/catalog', (req, res) => { res.set('Cache-Control', 'no-store');
  res.json({ data: { ...catalog, items: PDF_CATALOG } }); });
router.get('/pdf-full-package/catalog/:slug', (req, res) => { res.set('Cache-Control', 'no-store');
  const item = PDF_CATALOG.find((c) => c.slug === req.params.slug);
  if (!item) return res.status(404).json({ error: 'pdf not found' }); res.json({ data: item }); });
// Section titles public (table of contents); bodies staff only.
router.get('/pdf-full-package/sections/:slug', (req, res) => { res.set('Cache-Control', 'no-store');
  const secs = PDF_SECTIONS[req.params.slug];
  if (!secs) return res.status(404).json({ error: 'pdf not found' });
  res.json({ data: { slug: req.params.slug, total: secs.length,
    sections: secs.map((s) => ({ n: s.n, title: s.title })) } }); });
router.get('/pdf-full-package/sections/:slug/:n', ...staffGate, (req, res) => { res.set('Cache-Control', 'no-store');
  const secs = PDF_SECTIONS[req.params.slug] || [];
  const s = secs.find((x) => x.n === Number(req.params.n));
  if (!s) return res.status(404).json({ error: 'section not found' }); res.json({ data: s }); });
router.get('/pdf-full-package/console', ...staffGate, (req, res) => { res.set('Cache-Control', 'no-store');
  res.json({ data: { ...catalog, items: PDF_CATALOG } }); });
router.get('/pdf-full-package/reports', ...staffGate, (req, res) => { res.set('Cache-Control', 'no-store');
  const byStatus = {}; for (const c of PDF_CATALOG) byStatus[c.status] = (byStatus[c.status] || 0) + 1;
  res.json({ data: { pdfs: PDF_CATALOG.length, sections: totalSections, byStatus } }); });
router.get('/pdf-full-package/records/:kind', ...staffGate, (req, res) => {
  if (!PDF_MODULES.includes(req.params.kind)) return res.status(404).json({ error: 'unknown module' });
  res.json({ data: store[req.params.kind] }); });
router.post('/pdf-full-package/records/:kind', ...staffGate, (req, res) => {
  if (!PDF_MODULES.includes(req.params.kind)) return res.status(404).json({ error: 'unknown module' });
  const v = req.body || {}; if (!v || Array.isArray(v) || typeof v !== 'object')
    return res.status(400).json({ error: 'Object required' });
  const rec = { ...v, id: randomUUID(), at: new Date().toISOString() };
  store[req.params.kind].unshift(rec); res.status(201).json({ data: rec }); });
export default router;
