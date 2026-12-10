// ─── Wave Ops routes (PT-308 operations remainder) ─────────────────────
// Staff-gated, read-only views over the ONE Service OS record set:
// PT-308 dispatch board + Business Dashboard, PT-309 unified intake,
// PT-310 work-order record, PT-311 estimates/billing summary.
// Auth is applied per-route (path-scoped to /wave-ops/*) — this router
// is mounted at the shared /api/v1 prefix and must never wall it.
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { dispatchBoard, intakeView, workOrder, dashboard, estimatesSummary } from '../services/waveOps.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

// GET /wave-ops/dispatch-board — today + upcoming, emergency lane,
// tech availability/workload, sort-only match ranking.
router.get('/wave-ops/dispatch-board', ...staffGate, (req, res) => {
  res.json({ data: dispatchBoard(req) });
});

// GET /wave-ops/intake — PT-309 unified intake across existing sources.
router.get('/wave-ops/intake', ...staffGate, (req, res) => {
  res.json({ data: intakeView(req) });
});

// GET /wave-ops/work-orders/:reference — PT-310 work-order record.
router.get('/wave-ops/work-orders/:reference', ...staffGate, (req, res) => {
  const record = workOrder(req, req.params.reference);
  if (!record) return res.status(404).json({ error: 'Work order not found' });
  return res.json({ data: record });
});

// GET /wave-ops/dashboard — PT-308 Business Dashboard tiles (real data).
router.get('/wave-ops/dashboard', ...staffGate, async (req, res) => {
  res.json({ data: await dashboard(req) });
});

// GET /wave-ops/estimates-summary — PT-311 estimates by status + price book.
router.get('/wave-ops/estimates-summary', ...staffGate, (req, res) => {
  res.json({ data: estimatesSummary(req) });
});

export default router;
