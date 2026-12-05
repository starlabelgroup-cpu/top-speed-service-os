// ─── Communications routes (PT-313) ────────────────────────────────────────
// Staff-gated read of the communications registry: templates, channels and
// the automated event map, all read from the platform's own records.
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { communicationsRegistry } from '../services/communications.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

router.get('/communications/registry', ...staffGate, (req, res) => {
  res.json({ data: communicationsRegistry() });
});

export default router;
