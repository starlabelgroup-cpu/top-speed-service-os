// ─── SpeedStock Pro routes (PT-382, 2026-12-08) ───────────────────
// The standalone console API for SpeedStock Pro Parts, the house
// parts division of Parts Supply OS (surface approved by the Owner
// 2026-12-08 as PT-381 flag F1).
//
// READ-ONLY by construction: SpeedStock Pro is a consumer of the
// one Plus Select published price book. There are no write routes
// here — staging, chosen-source changes and publishing live in
// Plus Select (routes/plusSelect.js), so the one-book law holds.
// Per-route gate arrays ONLY — this router mounts at the shared
// /api/v1 prefix, so an unscoped router.use auth would wall every
// router mounted after it (house rule). Every route is staff-gated;
// there is no public endpoint.
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { speedStockProCatalog, speedStockProConsole } from '../services/speedStockPro.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

function handleServiceError(error, res, next) {
  if (error?.status) {
    return res.status(error.status).json({
      error: error.message,
      ...(error.code ? { code: error.code } : {}),
    });
  }
  return next(error);
}

router.get('/speedstock-pro/console', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await speedStockProConsole() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/speedstock-pro/catalog', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await speedStockProCatalog() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

export default router;
