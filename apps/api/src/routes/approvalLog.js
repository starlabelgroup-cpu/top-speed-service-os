// Pepper Approval Log — staff door (P-132 / D-107, the Owner approved
// 2026-12-12 19:06 EST, APR-20261212-012).
//
//   GET /approval-log/entries -> { data: { entries } }  (staff only)
//
// Entries used to be embedded in the public /approval-log HTML, where
// anyone fetching the URL could read the Owner's approval record without
// sign-in (the PT-244 front door hid them visually only). They now
// live server-side in data/approvalLog.js and are served only behind
// the same staff gate as Jobs OS. Per-route gate only — shared
// /api/v1 prefix, never an unscoped router.use auth wall
// (AGENTS.md 2026-11-17 trap). Signed-out fetch answers 401 with no
// entry data.
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { APPROVAL_LOG_ENTRIES } from '../data/approvalLog.js';
import { maskOwnerName } from '../services/displayName.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

router.get('/approval-log/entries', ...staffGate, (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ data: { entries: maskOwnerName(APPROVAL_LOG_ENTRIES) } });
});

export default router;
