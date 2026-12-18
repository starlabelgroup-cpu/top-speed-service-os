// CSP Report-Only collector (P-140 / D-121 residual, the Owner approved
// 2026-12-13 14:55 EST, APR-20261213-005). Report-Only only — no
// enforcement. Browsers POST violation reports here; sanitized,
// truncated copies are kept in a small in-memory ring buffer and
// readable staff-only. Per-route gate only (shared /api/v1 prefix).
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];
const reports = [];
const MAX = 200;
const clip = (v) => (typeof v === 'string' ? v.slice(0, 500) : undefined);

router.post('/csp-report', (req, res) => {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const r = body['csp-report'] || body.body || body;
  const entry = {
    at: new Date().toISOString(),
    documentUri: clip(r['document-uri'] || r.documentURL),
    violatedDirective: clip(r['violated-directive'] || r.effectiveDirective),
    blockedUri: clip(r['blocked-uri'] || r.blockedURL),
    disposition: clip(r.disposition) || 'report',
  };
  reports.push(entry);
  if (reports.length > MAX) reports.splice(0, reports.length - MAX);
  console.log('[csp-report]', JSON.stringify(entry));
  res.status(204).end();
});

router.get('/csp-report', ...staffGate, (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ data: { count: reports.length, reports: [...reports].reverse() } });
});

export default router;
