import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { ROLES } from '../config/security.js';
import {
  PEPPER_OPS_UPDATED,
  RULEBOOK,
  COMPLIANCE_LOG,
  COMPLIANCE_WATCH,
  PEPPER_TASKS,
} from '../data/pepperOps.js';
import { maskOwnerName } from '../services/displayName.js';

/**
 * Pepper Ops — the ApplianceMan / Pepper Rule Book, the Rule Compliance
 * Log, and Pepper Tasks, for the Master's workstation (created
 * 2026-11-28 by the Owner's directive).
 *
 * Read-only and staff-gated per route (the facebookOs pattern): the
 * Rule Book is the law of the operation, Pepper Tasks is the single
 * task ledger, and the compliance log records every rule KEPT, BROKEN,
 * or FLAGGED. Pepper maintains the data module (data/pepperOps.js);
 * nothing here writes.
 */

const router = Router();

const pepperOpsStaff = [
  authenticate,
  requireCompany,
  requireRole(
    ROLES.MARKETING_MANAGER,
    ROLES.AD_SPECIALIST,
    ROLES.COMPANY_ADMIN,
    ROLES.COMPANY_OWNER,
    ROLES.PLATFORM_ADMIN,
  ),
];

router.get('/pepper-ops/rulebook', ...pepperOpsStaff, async (req, res) => {
  return res.json({
    data: {
      updated: PEPPER_OPS_UPDATED,
      families: maskOwnerName(RULEBOOK),
      ruleCount: RULEBOOK.reduce((n, f) => n + f.rules.length, 0),
    },
  });
});

router.get('/pepper-ops/compliance', ...pepperOpsStaff, async (req, res) => {
  return res.json({
    data: {
      updated: PEPPER_OPS_UPDATED,
      log: maskOwnerName(COMPLIANCE_LOG),
      watch: maskOwnerName(COMPLIANCE_WATCH),
    },
  });
});

router.get('/pepper-ops/tasks', ...pepperOpsStaff, async (req, res) => {
  const counts = {
    openPepper: PEPPER_TASKS.openPepper.length,
    waitingRamone: PEPPER_TASKS.waitingRamone.length,
    peopleWaiting: PEPPER_TASKS.peopleWaiting.length,
    done: PEPPER_TASKS.done.length,
  };
  return res.json({
    data: {
      updated: PEPPER_OPS_UPDATED,
      counts,
      ...maskOwnerName(PEPPER_TASKS),
    },
  });
});

export default router;
