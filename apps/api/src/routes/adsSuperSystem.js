// ─── Ads Super System routes (the Owner's sketch, 2026-12-04) ─────────────────
// Staff-gated read of the multi-brand Google system registry.
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { superSystemRegistry } from '../services/adsSuperSystem.js';
import { superSystemConnectors } from '../services/superSystemConnectors.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

router.get('/ads-super-system/registry', ...staffGate, (req, res) => {
  res.json({ data: superSystemRegistry() });
});

router.get('/ads-super-system/connectors', ...staffGate, (req, res) => {
  res.json({ data: superSystemConnectors() });
});

export default router;
