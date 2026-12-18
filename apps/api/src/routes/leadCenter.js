// ─── Lead Center routes (PT-314) ───────────────────────────────────────────
// Staff-gated. GET the board in the Owner's six pipeline stages (+ Lost);
// POST a stage move for the four setter-storable stages. BOOKED and
// CONVERTED are derived from the linked booking and are refused here
// with the reason — they happen by booking, never by dragging a card.
// Stage moves write through the CRM's own mechanism (the connection's
// pipelineStage + persistConnection + CRM_PIPELINE_STAGE_SET event), so
// the CRM board and the Lead Center can never disagree.
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { store, appendEvent } from '../data/store.js';
import { persistConnection } from '../db/connectionsRepo.js';
import { leadTypeOf } from '../services/leadBookings.js';
import { pipelineRow, leadConnectionReferenceOf } from '../services/crmPipeline.js';
import { leadCenterBoard, storableStage, LEAD_STAGES } from '../services/leadCenter.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

// GET /lead-center/board — columns in the Owner's stages + speed-to-lead.
router.get('/lead-center/board', ...staffGate, (req, res) => {
  res.json({ data: leadCenterBoard() });
});

// POST /lead-center/:connectionId/stage { stage: QUALIFIED|CONFIRMED|ESTIMATE_SENT|REVIEWING|LOST }
router.post('/lead-center/:connectionId/stage', ...staffGate, async (req, res) => {
  const connection = (store.connections || []).find((c) => c.id === req.params.connectionId);
  if (!connection || !leadTypeOf(connection.type)) {
    return res.status(404).json({ error: 'Lead not found' });
  }
  const wanted = req.body?.stage;
  if (wanted === 'BOOKED' || wanted === 'CONVERTED') {
    return res.status(400).json({
      error: 'That stage is earned, not set: a lead becomes Booked when its booking moves forward, and Converted when the service appointment is set.',
    });
  }
  const stored = storableStage(wanted);
  if (!stored) {
    return res.status(400).json({
      error: 'Invalid stage',
      stages: LEAD_STAGES.filter((s) => s.stored).map((s) => s.id),
    });
  }
  connection.pipelineStage = stored;
  await persistConnection(connection);
  await appendEvent('CRM_PIPELINE_STAGE_SET', {
    actor: req.user?.email || 'staff',
    entityType: 'CONNECTION',
    entityId: connection.id,
    referenceCode: connection.reference,
    details: { stage: stored, via: 'lead-center' },
  });
  const booking =
    [...store.bookings.values()].find((b) => leadConnectionReferenceOf(b) === connection.reference) || null;
  return res.json({ data: { lead: pipelineRow(connection, booking) } });
});

export default router;
