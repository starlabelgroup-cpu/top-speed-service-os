// PT-314 Lead Center — deploy nudge 2026-12-04 (comment only).
// ─── Lead Center (PT-314) + Speedy.io lead engine (adopted 2026-12-04) ────
// the Owner's pipeline, in his words (full wave, 2026-12-03):
//   Qualified → Service need confirmed → Estimate sent →
//   Customer reviewing quote → Booked → Converted to service appointment
//
// Built on the SAME lead records as the CRM pipeline (lead-type
// Connections + their linked bookings — services/crmPipeline.js). No
// parallel lead store. The display stage is a projection:
//  - The first four stages are the setter-stored pipeline stage
//    (NEW / CONTACTED / ESTIMATE / REVIEWING on the connection).
//  - BOOKED and CONVERTED are DERIVED from the linked booking, never
//    stored — a lead is Booked when its booking has moved past the
//    intake queue, and Converted when the service appointment is SET
//    (or the job completed / invoice paid, the CRM's WON derivation).
//  - LOST is setter-stored.
//
// Speed-to-lead (the Speedy.io dialer's core metric): minutes from the
// lead's arrival (connection.createdAt) to the first recorded staff
// touch — the earliest CRM_PIPELINE_STAGE_SET event moving the lead to
// CONTACTED or beyond. It is computed ONLY over leads where both
// timestamps exist; leads without a recorded touch are counted as
// unmeasured, never estimated.
import { store } from '../data/store.js';
import { pipelineBoard, leadConnectionReferenceOf } from './crmPipeline.js';

export const LEAD_STAGES = [
  { id: 'QUALIFIED', label: 'Qualified', stored: 'NEW' },
  { id: 'CONFIRMED', label: 'Service need confirmed', stored: 'CONTACTED' },
  { id: 'ESTIMATE_SENT', label: 'Estimate sent', stored: 'ESTIMATE' },
  { id: 'REVIEWING', label: 'Customer reviewing quote', stored: 'REVIEWING' },
  { id: 'BOOKED', label: 'Booked', stored: null },
  { id: 'CONVERTED', label: 'Converted to service appointment', stored: null },
  { id: 'LOST', label: 'Lost', stored: 'LOST' },
];

const STORABLE = new Map(LEAD_STAGES.filter((s) => s.stored).map((s) => [s.id, s.stored]));
export function storableStage(leadStageId) {
  return STORABLE.get(leadStageId) || null;
}

function bookingFor(connection) {
  for (const booking of store.bookings.values()) {
    if (leadConnectionReferenceOf(booking) === connection.reference) return booking;
  }
  return null;
}

function displayStage(row, booking) {
  if (booking?.appointment?.status === 'SET') return 'CONVERTED';
  if (row.stage === 'WON') return 'CONVERTED';
  if (row.stage === 'LOST') return 'LOST';
  if (row.stage === 'REVIEWING') return 'REVIEWING';
  if (row.stage === 'ESTIMATE') return 'ESTIMATE_SENT';
  if (booking && booking.status && booking.status !== 'PENDING_DISPATCH') return 'BOOKED';
  if (row.stage === 'CONTACTED') return 'CONFIRMED';
  return 'QUALIFIED';
}

const TOUCH_STAGES = new Set(['CONTACTED', 'ESTIMATE', 'REVIEWING', 'WON']);

function firstTouchAt(connectionId) {
  let best = null;
  for (const ev of store.events || []) {
    if (ev.type !== 'CRM_PIPELINE_STAGE_SET' || ev.entityId !== connectionId) continue;
    if (!TOUCH_STAGES.has(ev.details?.stage)) continue;
    if (!best || ev.at < best) best = ev.at;
  }
  return best;
}

export function leadCenterBoard() {
  const board = pipelineBoard();
  const connections = new Map(
    [...store.connections].filter((c) => c && c.id).map((c) => [c.id, c]),
  );
  const columns = LEAD_STAGES.map((s) => ({ stage: s.id, label: s.label, count: 0, valueCents: null, leads: [] }));
  const columnOf = new Map(columns.map((c) => [c.stage, c]));
  const speeds = [];
  let measured = 0;
  let total = 0;

  for (const col of board.columns) {
    for (const row of col.leads) {
      total += 1;
      const connection = connections.get(row.id);
      const booking = connection ? bookingFor(connection) : null;
      const stage = displayStage(row, booking);
      const touchAt = connection ? firstTouchAt(connection.id) : null;
      let speedMinutes = null;
      if (touchAt && row.createdAt) {
        const diff = (new Date(touchAt).getTime() - new Date(row.createdAt).getTime()) / 60000;
        if (Number.isFinite(diff) && diff >= 0) {
          speedMinutes = Math.round(diff);
          speeds.push(speedMinutes);
          measured += 1;
        }
      }
      const target = columnOf.get(stage);
      target.leads.push({ ...row, leadStage: stage, speedToLeadMinutes: speedMinutes, firstTouchAt: touchAt });
      target.count += 1;
      if (row.valueCents != null) target.valueCents = (target.valueCents || 0) + row.valueCents;
    }
  }

  speeds.sort((a, b) => a - b);
  const median = speeds.length
    ? speeds[Math.floor((speeds.length - 1) / 2)]
    : null;

  return {
    stages: LEAD_STAGES,
    columns,
    totalLeads: total,
    speedToLead: { measured, unmeasured: total - measured, medianMinutes: median },
    telephony: 'DISABLED', // Speedy.io dialer: honest until Twilio ISV + legal gates clear (the Owner's steps)
  };
}
