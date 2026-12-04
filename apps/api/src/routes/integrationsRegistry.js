// ─── Integrations registry routes (PT-324) ────────────────────────────────
// Staff-gated read of the integrations registry — every external system,
// its true state, and the exact gate on anything not connected. (Named
// Registry because routes/integrations.js is the older intake router.)
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { integrationsStatus } from '../services/integrations.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

// GET /integrations/registry — the whole registry.
router.get('/integrations/registry', ...staffGate, (req, res) => {
  res.json({ data: integrationsStatus() });
});

export default router;
