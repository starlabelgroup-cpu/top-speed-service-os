import { randomUUID } from 'node:crypto';
import { appendEvent, PLATFORM_COMPANY_ID } from '../data/store.js';
import { nearbyStore } from './store.js';

/**
 * NEARBY — EVENT SPINE (the Owner's supplied architecture, verbatim,
 * 2026-12-18 22:31 EST).
 *
 *   type TopSpeedEvent =
 *     | "nearby.signal.detected" | "nearby.opportunity.qualified"
 *     | "nearby.alert.created" | "crm.lead.created"
 *     | "crm.lead.assigned" | "booking.requested"
 *     | "booking.confirmed" | "dispatch.job.created"
 *     | "technician.assigned" | "job.completed"
 *     | "payment.completed" | "referral.converted"
 *     | "campaign.recommended";
 *
 *   interface EventEnvelope<T> {
 *     id: string; tenantId: string; eventType: TopSpeedEvent;
 *     occurredAt: string; source: string; correlationId: string;
 *     version: number; payload: T;
 *   }
 *
 * Nearby EMITS the first five event types from its own pipeline
 * (signal → opportunity → alert → CRM lead) and the campaign type
 * from Campaign AI. The booking / dispatch / job / payment /
 * referral types are emitted by the Service OS systems that own
 * them; Nearby INGESTS those (nearby/ingest.js) under the original
 * opportunity's correlationId for attribution — it never forges
 * another system's events.
 *
 * Every envelope is kept in Nearby's event log (the console's Event
 * Log reads it, searchable by correlationId) and mirrored into the
 * durable platform event feed through appendEvent — the feed's
 * single write point — with the envelope carried in details (the
 * feed scrubs contact-shaped keys and caps payload size, so the
 * durable copy is an operational summary; the full envelope lives
 * in Nearby's own log).
 */

export const NEARBY_AREA = 158;
export const EVENT_VERSION = 1;

export const EVENT_TYPES = [
  'nearby.signal.detected',
  'nearby.opportunity.qualified',
  'nearby.alert.created',
  'crm.lead.created',
  'crm.lead.assigned',
  'booking.requested',
  'booking.confirmed',
  'dispatch.job.created',
  'technician.assigned',
  'job.completed',
  'payment.completed',
  'referral.converted',
  'campaign.recommended',
];

/** Event types Nearby itself emits from its own pipeline. */
export const NEARBY_EMITTED_TYPES = [
  'nearby.signal.detected',
  'nearby.opportunity.qualified',
  'nearby.alert.created',
  'crm.lead.created',
  'crm.lead.assigned',
  'campaign.recommended',
];

/** Event types owned by other Service OS systems; Nearby ingests them for attribution. */
export const INGESTED_TYPES = EVENT_TYPES.filter((t) => !NEARBY_EMITTED_TYPES.includes(t));

export function isEventType(value) {
  return EVENT_TYPES.includes(value);
}

export function newCorrelationId() {
  return `NB-${randomUUID().slice(0, 8).toUpperCase()}`;
}

/**
 * Emit one envelope onto the spine. Validates the type against the
 * Owner's union — an unknown type is a programming error and throws.
 * The durable mirror is fail-soft (appendEvent never rejects), so
 * emitting can never fail the flow that produced the event.
 */
export async function emitEvent(eventType, { tenantId = null, source = 'nearby', correlationId = null, payload = {}, actor = 'nearby' } = {}) {
  if (!isEventType(eventType)) {
    throw new Error(`NEARBY_UNKNOWN_EVENT_TYPE: ${eventType}`);
  }
  const envelope = {
    id: randomUUID(),
    tenantId: tenantId || PLATFORM_COMPANY_ID,
    eventType,
    occurredAt: new Date().toISOString(),
    source,
    correlationId: correlationId || newCorrelationId(),
    version: EVENT_VERSION,
    payload,
  };
  nearbyStore.eventLog.push(envelope);
  if (nearbyStore.eventLog.length > 2000) {
    nearbyStore.eventLog.splice(0, nearbyStore.eventLog.length - 2000);
  }
  await appendEvent(eventType, {
    source: 'nearby',
    actor,
    entityType: 'NEARBY_EVENT',
    entityId: envelope.id,
    referenceCode: envelope.correlationId,
    details: {
      nearby: true,
      envelopeId: envelope.id,
      correlationId: envelope.correlationId,
      version: envelope.version,
      payload,
    },
  });
  return envelope;
}

/** The event log, newest first, optionally filtered by correlationId and/or type. */
export function listEvents({ correlationId = null, eventType = null, limit = 200 } = {}) {
  const cap = Math.min(Math.max(Number(limit) || 200, 1), 1000);
  return nearbyStore.eventLog
    .filter((e) => (!correlationId || e.correlationId === correlationId) && (!eventType || e.eventType === eventType))
    .slice()
    .sort((a, b) => String(b.occurredAt).localeCompare(String(a.occurredAt)))
    .slice(0, cap);
}
