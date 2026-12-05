// ─── Customer Recovery routes (PT-319) ─────────────────────────────────────
// Staff-gated. The board is a projection over the live CRM + booking
// records; consent and suppression writes land as platform events (the
// audit trail), with suppressed contacts stored only as hashes.
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { store } from '../data/store.js';
import { recoveryBoard, recordConsent, addSuppression, checkEligibility } from '../services/recovery.js';
import { recoveryConnections } from '../services/recoveryConnections.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

router.get('/recovery/connections', ...staffGate, (req, res) => {
  res.json({ data: recoveryConnections() });
});

router.get('/recovery/board', ...staffGate, (req, res) => {
  res.json({ data: recoveryBoard() });
});

router.post('/recovery/consents', ...staffGate, async (req, res) => {
  const { connectionId, channel, status, purpose, source, evidenceRef, expiresAt } = req.body || {};
  if (!connectionId || !channel || !status) return res.status(400).json({ error: 'connectionId, channel and status are required' });
  const row = await recordConsent({ connectionId, channel, status, purpose, source, evidenceRef, expiresAt }, req.user && req.user.id);
  if (!row) return res.status(404).json({ error: 'Customer not found' });
  return res.status(201).json({ data: row });
});

router.post('/recovery/suppressions', ...staffGate, async (req, res) => {
  const { channel, value, reason } = req.body || {};
  if (!value) return res.status(400).json({ error: 'value is required' });
  const row = await addSuppression({ channel, value, reason }, req.user && req.user.id);
  return res.status(201).json({ data: row });
});

router.post('/recovery/eligibility', ...staffGate, (req, res) => {
  const { connectionId, channel, destination } = req.body || {};
  const connection = (store.connections || []).find((c) => c.id === connectionId);
  if (!connection) return res.status(404).json({ error: 'Customer not found' });
  return res.json({ data: checkEligibility(connection, channel || 'VOICE', destination || connection.phone || connection.email || '') });
});

export default router;
