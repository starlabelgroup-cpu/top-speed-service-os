// Management Verification Log — staff door (APR-20261219-002 / PT-671,
// the Owner 2026-12-19: "create a database log where we can verify as
// management of all Pepper's and Speedy work").
//
//   POST /management-log  staff-authenticated write of one record
//   GET  /management-log  staff-only filtered read
//                         (?system=&category=&surface=&eventType=
//                          &status=&from=&to=&limit=&offset=)
//
// Records cover the two super systems: PEPPER_TASK (professional side)
// and SPEEDY_TASK (customer side). Storage + validation live in
// services/managementLog.js (agents/crons write through that helper).
//
// Per-route staff gate only — the router is mounted at the shared
// /api/v1 prefix and NEVER applies an unscoped router.use(authenticate)
// wall (AGENTS.md 2026-11-17 trap: an unscoped gate walls every router
// mounted after it). Signed-out requests answer 401 with no record data.
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import {
  MANAGEMENT_LOG_SYSTEMS,
  MANAGEMENT_LOG_EVENT_TYPES,
  MANAGEMENT_LOG_STATUSES,
  MANAGEMENT_LOG_CATEGORIES,
  writeManagementLog,
  listManagementLogs,
} from '../services/managementLog.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

router.post('/management-log', ...staffGate, async (req, res, next) => {
  try {
    const result = await writeManagementLog(req.body || {});
    if (!result.recorded) {
      return res.status(503).json({ error: 'Management log storage is not connected', reason: result.reason });
    }
    res.set('Cache-Control', 'no-store');
    return res.status(201).json({ data: { record: result.record } });
  } catch (error) {
    if (String(error.message || '').startsWith('managementLog:')) {
      return res.status(400).json({ error: error.message.replace('managementLog: ', '') });
    }
    return next(error);
  }
});

router.get('/management-log', ...staffGate, async (req, res, next) => {
  try {
    const { system, category, surface, eventType, status, from, to, limit, offset } = req.query;
    if (system && !MANAGEMENT_LOG_SYSTEMS.includes(system)) {
      return res.status(400).json({ error: `system must be one of: ${MANAGEMENT_LOG_SYSTEMS.join(', ')}` });
    }
    if (eventType && !MANAGEMENT_LOG_EVENT_TYPES.includes(eventType)) {
      return res.status(400).json({ error: `eventType must be one of: ${MANAGEMENT_LOG_EVENT_TYPES.join(', ')}` });
    }
    if (status && !MANAGEMENT_LOG_STATUSES.includes(status)) {
      return res.status(400).json({ error: `status must be one of: ${MANAGEMENT_LOG_STATUSES.join(', ')}` });
    }
    const result = await listManagementLogs({ system, category, surface, eventType, status, from, to, limit, offset });
    res.set('Cache-Control', 'no-store');
    return res.json({
      data: result,
      meta: {
        systems: MANAGEMENT_LOG_SYSTEMS,
        categories: MANAGEMENT_LOG_CATEGORIES,
        eventTypes: MANAGEMENT_LOG_EVENT_TYPES,
        statuses: MANAGEMENT_LOG_STATUSES,
      },
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
