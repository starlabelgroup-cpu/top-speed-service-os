// ─── Pepper Lists — API Connector Setup (staff) ───────────────────────────
// Ramone directive 2026-12-03: API connector setup for each category, for
// future integration with providers. Staff-gated oversight surface: the
// registry, per-category mapping, and computed true statuses. Read-only —
// connecting a provider is a separate, owner-approved step per provider.
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { connectorsByCategory, allConnectors } from '../services/plConnectors.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

// GET /pepper-lists/connectors — every connector in the registry with its
// computed status and the categories it serves.
router.get('/pepper-lists/connectors', ...staffGate, (req, res) => {
  const connectors = allConnectors();
  res.json({
    connectors,
    summary: {
      total: connectors.length,
      connected: connectors.filter((c) => c.status === 'CONNECTED').length,
      configured: connectors.filter((c) => c.status === 'CONFIGURED').length,
      notConnected: connectors.filter((c) => c.status === 'NOT_CONNECTED').length,
      applicationRequired: connectors.filter((c) => c.status === 'APPLICATION_REQUIRED').length,
      manual: connectors.filter((c) => c.status === 'MANUAL').length,
      setupOnly: connectors.filter((c) => c.status === 'SETUP_ONLY').length,
    },
  });
});

// GET /pepper-lists/connectors/categories — the setup per category.
router.get('/pepper-lists/connectors/categories', ...staffGate, (req, res) => {
  res.json({ categories: connectorsByCategory() });
});

export default router;
