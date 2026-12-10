// ─── Top Speed 360 Care routes (PT-424) ─────────────────────────────
// Base scaffold + Enterprise v2 layer, one router. Per-route gate
// arrays ONLY — this router mounts at the shared /api/v1 prefix, so
// an unscoped router.use auth would wall every router mounted after
// it (house rule). Every route is staff-gated: 360 Care has no public
// surface. Booking-record transitions are staff (operator) actions on
// care RECORDS — Book OS remains the single authority for real
// bookings.
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import {
  approveCare360MarketplaceQuote,
  care360AssetHealth,
  care360Catalog,
  care360Console,
  care360CreditAccount,
  care360Intelligence,
  care360Memberships,
  care360RepairDecision,
  createCare360Record,
  grantCare360Credit,
  listCare360Records,
  redeemCare360Credit,
  revokeCare360HouseholdPermission,
  transitionCare360Booking,
} from '../services/care360.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

function handleServiceError(error, res, next) {
  if (error?.status) {
    return res.status(error.status).json({
      error: error.message,
      ...(error.code ? { code: error.code } : {}),
      ...(error.validation ? { validation: error.validation } : {}),
    });
  }
  return next(error);
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function actorIdOf(req) {
  const id = req.user?.id;
  return id && UUID_RE.test(id) ? id : null;
}

// ─── Console + catalog ──────────────────────────────────────────────

router.get('/care360/console', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await care360Console() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/care360/catalog', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await care360Catalog() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Records (25 modules, account-isolated, audited) ────────────────

router.get('/care360/records/:kind', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await listCare360Records(req.params.kind, req.query.accountId) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/care360/records/:kind', ...staffGate, async (req, res, next) => {
  try {
    const result = await createCare360Record(req.params.kind, req.body || {}, actorIdOf(req));
    return res.status(201).json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── SpeedCare memberships + health ─────────────────────────────────

router.get('/care360/memberships', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await care360Memberships(req.query.accountId || null) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/care360/health/:assetId', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await care360AssetHealth(req.params.assetId) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Enterprise: catalog, repair screening, transitions ─────────────

router.get('/care360/enterprise/catalog', ...staffGate, async (req, res, next) => {
  try {
    const catalog = await care360Catalog();
    res.json({ data: catalog.enterprise });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/care360/enterprise/decision', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: care360RepairDecision(req.body?.repairCents, req.body?.replacementCents) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// Operator/staff-only, account-scoped, concurrency-safe (optimistic
// status check in the repo), one audit entry per transition.
router.patch('/care360/bookings/:id/status', ...staffGate, async (req, res, next) => {
  try {
    const result = await transitionCare360Booking(req.params.id, req.body?.status, actorIdOf(req));
    return res.json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Enterprise: promotional credit ledger ──────────────────────────

router.post('/care360/credits/grant', ...staffGate, async (req, res, next) => {
  try {
    const result = await grantCare360Credit(req.body || {}, actorIdOf(req));
    return res.status(result.duplicate ? 200 : 201).json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/care360/credits/redeem', ...staffGate, async (req, res, next) => {
  try {
    const result = await redeemCare360Credit(req.body || {}, actorIdOf(req));
    return res.status(result.duplicate ? 200 : 201).json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/care360/credits/:accountId', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await care360CreditAccount(req.params.accountId) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Enterprise: marketplace quote approval + family revocation ─────

router.post('/care360/marketplace/approve-quote', ...staffGate, async (req, res, next) => {
  try {
    const result = await approveCare360MarketplaceQuote(req.body?.estimateId, actorIdOf(req));
    return res.json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/care360/family/revoke', ...staffGate, async (req, res, next) => {
  try {
    const result = await revokeCare360HouseholdPermission(req.body?.recordId, actorIdOf(req));
    return res.json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Enterprise: industry intelligence (sample-gated aggregates) ────

router.get('/care360/enterprise/intelligence', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await care360Intelligence() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

export default router;
