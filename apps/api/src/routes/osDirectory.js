// ─── Network OS Directory routes (Master Blueprint, 2026-12-05) ────────────
// Staff-gated read of the full operating-systems directory: the 8
// foundational platforms + every blueprint OS in its organized column.
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { osDirectory } from '../services/osDirectory.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

router.get('/os-directory', ...staffGate, (req, res) => {
  res.json({ data: osDirectory() });
});

export default router;
