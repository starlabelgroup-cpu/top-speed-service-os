// ─── Top Speed Intelligence routes (PT-320) ────────────────────────────────
// Staff-gated read of the intelligence layer: the six scoped assistants and
// their true engine states.
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { intelligenceStatus } from '../services/intelligence.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

router.get('/intelligence/status', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await intelligenceStatus() });
  } catch (error) {
    return next(error);
  }
});

export default router;
