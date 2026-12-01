/**
 * Pro Tech workforce registry routes (PT-259 slice 1, 2026-12-01).
 * Staff-gated, scoped to /workforce (AGENTS.md shared-prefix rule: the
 * gate applies ONLY to this router's own subpath).
 */

import { Router } from 'express';
import { STAFF_ROLES } from '../config/security.js';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { db, DATABASE_ENABLED } from '../db/client.js';
import { backfillWorkforceRegistry, DIVISIONS } from '../services/fieldNumbers.js';

const router = Router();
const staffOnly = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];
router.use('/workforce', ...staffOnly);

// The registry: every provider with its division, field number,
// territory, level and endorsements, plus headcounts per division.
router.get('/workforce/registry', async (req, res) => {
  if (!DATABASE_ENABLED) return res.status(503).json({ error: 'database-not-enabled' });
  const prisma = db();
  const providers = await prisma.provider.findMany({
    select: {
      id: true, businessName: true, type: true, companyCrew: true, active: true,
      division: true, fieldNumber: true, territory: true, level: true, endorsements: true,
    },
    orderBy: { businessName: 'asc' },
  });
  const byDivision = Object.fromEntries(DIVISIONS.map((d) => [d, 0]));
  for (const p of providers) if (p.division && byDivision[p.division] !== undefined) byDivision[p.division] += 1;
  res.json({ data: { providers, byDivision, total: providers.length } });
});

// Idempotent backfill: derive divisions and issue field numbers for
// every record that lacks them. Safe to run again — it only fills gaps.
router.post('/workforce/backfill', async (req, res) => {
  const result = await backfillWorkforceRegistry();
  res.json({ data: result });
});

export default router;
