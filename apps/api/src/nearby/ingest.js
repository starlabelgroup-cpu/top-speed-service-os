import { nearbyStore } from './store.js';
import { emitEvent } from './events.js';
import { createAlert } from './alerts.js';

/**
 * NEARBY — DOWNSTREAM ATTRIBUTION INGEST.
 *
 * The booking / dispatch / job / payment / referral event types in
 * the Owner's spine are emitted by the Service OS systems that own
 * them (Book OS, dispatch, the tech apps, payments, referrals) —
 * Nearby never forges another system's events. What Nearby does is
 * LISTEN: when a platform event traces back to a Nearby-converted
 * lead, the event is re-expressed on the spine under the ORIGINAL
 * opportunity's correlationId and recorded against the
 * opportunity's attribution (alert rule R5: job completed → update
 * Nearby attribution analytics). An event that cannot be traced to
 * a Nearby lead is ignored, with the reason returned.
 *
 * Traceability: a platform event traces when its details carry the
 * Nearby opportunity id or the CRM connection id the conversion
 * produced. Platform event type names below are the ones verified
 * in routes/bookings.js on current main (BOOKING_CREATED,
 * DISPATCH_MATCHED, DISPATCH_APPROVED, JOB_COMPLETED). The platform
 * type names for booking confirmation, payment completion and
 * referral conversion were not verified in this pass — those rows
 * are marked PENDING and ingest refuses them honestly until the
 * Owner's code files (or a verified read) supply the names.
 */

export const PLATFORM_TYPE_MAP = [
  { platformType: 'BOOKING_CREATED', envelopeType: 'booking.requested', verified: true },
  { platformType: 'DISPATCH_MATCHED', envelopeType: 'dispatch.job.created', verified: true },
  { platformType: 'DISPATCH_APPROVED', envelopeType: 'technician.assigned', verified: true },
  { platformType: 'JOB_COMPLETED', envelopeType: 'job.completed', verified: true },
  { platformType: null, envelopeType: 'booking.confirmed', verified: false, pending: 'Platform event type name not verified in this pass.' },
  { platformType: null, envelopeType: 'payment.completed', verified: false, pending: 'Platform event type name not verified in this pass.' },
  { platformType: null, envelopeType: 'referral.converted', verified: false, pending: 'Platform event type name not verified in this pass.' },
];

function findOpportunity(details = {}) {
  if (details.nearbyOpportunityId) return nearbyStore.opportunities.get(details.nearbyOpportunityId) || null;
  const connectionId = details.connectionId || details.leadConnectionId || null;
  if (connectionId) {
    for (const o of nearbyStore.opportunities.values()) {
      if (o.leadConnectionId === connectionId) return o;
    }
  }
  return null;
}

export async function ingestPlatformEvent({ type, details = {} } = {}, actor = 'service-os') {
  const row = PLATFORM_TYPE_MAP.find((r) => r.platformType && r.platformType === type);
  if (!row) {
    return { ok: false, ignored: true, reason: `No verified translation for platform event type ${type}.` };
  }
  const opportunity = findOpportunity(details);
  if (!opportunity) {
    return { ok: false, ignored: true, reason: 'Event does not trace to a Nearby-converted lead; attribution unchanged.' };
  }
  const envelope = await emitEvent(row.envelopeType, {
    source: 'service-os.ingest',
    correlationId: opportunity.correlationId,
    actor,
    payload: { opportunityId: opportunity.id, platformEventType: type, connectionId: opportunity.leadConnectionId },
  });
  opportunity.attribution.downstream.push({ envelopeType: row.envelopeType, platformEventType: type, at: envelope.occurredAt, envelopeId: envelope.id });

  if (row.envelopeType === 'booking.confirmed') {
    // Alert rule R4 — notify Service OS. The envelope above is the
    // notification (webhook channel); recorded here for the trail.
    opportunity.attribution.serviceOsNotifiedAt = envelope.occurredAt;
  }
  return { ok: true, envelope, opportunityId: opportunity.id };
}

/** Alert rule R6 — a source that stops working alerts the system administrator. */
export async function reportSourceDown(source, actor = 'staff') {
  return createAlert({
    opportunity: null,
    type: 'source-health',
    ruleId: 'R6',
    title: `Source stopped working: ${source.name}`,
    body: `Source ${source.id} (${source.channel}) was reported down by ${actor}. Its gate: ${source.gate || 'n/a'}.`,
    recipients: ['SYSTEM_ADMINISTRATOR'],
    correlationId: null,
    actor,
  });
}
