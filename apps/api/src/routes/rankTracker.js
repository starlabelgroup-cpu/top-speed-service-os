// City Rank Tracker — staff door (P-142 / D-122, the Owner approved
// 2026-12-13 17:21 EST, APR-20261213-009).
//
//   GET /rank-tracker/entries -> { data: RANK_TRACKER_DATA } (staff only)
//
// The baseline used to be baked into the public /rank-tracker HTML,
// where anyone fetching the URL could read it without sign-in (the
// front door hid it visually only). It now lives server-side in
// data/rankTracker.js, exactly like /approval-log/entries (P-132).
// Per-route gate only — shared /api/v1 prefix, never an unscoped
// router.use auth wall (AGENTS.md 2026-11-17 trap). Signed-out
// fetch answers 401 with no baseline data.
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { RANK_TRACKER_DATA } from '../data/rankTracker.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

router.get('/rank-tracker/entries', ...staffGate, (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ data: RANK_TRACKER_DATA });
});

export default router;
