// ─── Call Center routes (PT-322 slice: the Speedy.io dialer home) ─────────
// Staff-gated. Status + the dialer TRACKING board (added 2026-12-04 at
// the Owner's direction from the dialer.io board): every lead with its
// arrival time, attempt state and next-attempt time. Attempts are logged
// by staff today (the office calls from its own phones); there is
// deliberately NO dial endpoint while telephony is DISABLED — a call
// action appears here only when the Twilio ISV + legal gates have
// cleared and the Owner activates it. When it does, the dialer writes the
// same DIALER_ATTEMPT events this board reads.
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { store, appendEvent } from '../data/store.js';
import { leadTypeOf } from '../services/leadBookings.js';
import { callCenterStatus } from '../services/callCenter.js';
import { dialerTrackingBoard, recordAttempt, ATTEMPT_OUTCOMES } from '../services/dialerTracking.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

// GET /call-center/status — telephony state + the activation gates.
router.get('/call-center/status', ...staffGate, (req, res) => {
  res.json({ data: callCenterStatus() });
});

// GET /call-center/tracking — Lead · Arrived · Status · Next attempt.
router.get('/call-center/tracking', ...staffGate, (req, res) => {
  res.json({ data: dialerTrackingBoard() });
});

// POST /call-center/:connectionId/attempt { outcome, note? } — log an attempt.
router.post('/call-center/:connectionId/attempt', ...staffGate, async (req, res) => {
  const connection = (store.connections || []).find((c) => c.id === req.params.connectionId);
  if (!connection || !leadTypeOf(connection.type)) {
    return res.status(404).json({ error: 'Lead not found' });
  }
  const outcome = req.body?.outcome;
  if (!ATTEMPT_OUTCOMES.includes(outcome)) {
    return res.status(400).json({ error: 'Invalid outcome', outcomes: ATTEMPT_OUTCOMES });
  }
  const note = typeof req.body?.note === 'string' ? req.body.note.slice(0, 500) : null;
  const record = recordAttempt(connection, { outcome, note }, req.user?.email || 'staff');
  await appendEvent('DIALER_ATTEMPT', {
    actor: record.actor,
    entityType: 'CONNECTION',
    entityId: connection.id,
    referenceCode: connection.reference,
    details: { attempt: record.attempt, outcome, note, nextAttemptAt: record.nextAttemptAt },
  });
  return res.json({ data: record });
});

export default router;
