// ─── Campaigns console routes (PT-316) ─────────────────────────────────────
// Staff-gated read of the campaigns console: the campaign engine's organic
// batches plus the verified paid-campaign registry.
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { campaignsConsole } from '../services/campaignsConsole.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

router.get('/campaigns/console', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await campaignsConsole() });
  } catch (error) {
    return next(error);
  }
});

export default router;
