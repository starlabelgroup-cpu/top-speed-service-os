import { nearbyStore } from './store.js';
import { emitEvent } from './events.js';
import { createAlert } from './alerts.js';
import { createConnectionRecord } from '../db/connectionsRepo.js';

/**
 * NEARBY — CRM AI: the approved-lead handoff.
 *
 * The boundary is the Owner's (SPEC §9): "Nearby discovers
 * potential demand. The CRM manages qualified leads." Conversion
 * happens ONLY on a staff member's explicit approval action in the
 * console — SPEC §13: "A human should approve outreach before a
 * prospect is contacted" — and it writes through the CRM's own
 * intake, createConnectionRecord, which creates the CRM connection
 * AND its lead booking in one step (the platform's connections-are-
 * leads model). Nearby keeps no second lead store; it records the
 * linkage (connection id + reference) against the opportunity and
 * emits crm.lead.created on the spine.
 *
 * A public-post signal usually carries no contact details. The
 * staff member supplies the name/phone they lawfully obtained
 * through the permitted channel (SPEC §7 steps 7–8) as part of the
 * approval action; without them the conversion refuses — Nearby
 * never invents contact details for a person.
 */

const LEAD_TYPE_BY_SEGMENT = {
  PROPERTY_MANAGER: 'PM_SERVICE_REQUEST',
  COMMERCIAL: 'COMMERCIAL_WORK_ORDER',
  HOMEOWNER: 'SERVICE_REQUEST',
};

export async function convertToLead(opportunityId, { name, phone, email = null, assignedTo = null } = {}, actor = 'staff') {
  const opportunity = nearbyStore.opportunities.get(opportunityId);
  if (!opportunity) return { ok: false, status: 404, error: 'OPPORTUNITY_NOT_FOUND' };
  if (opportunity.status === 'LEAD_CREATED') {
    return { ok: false, status: 409, error: 'ALREADY_CONVERTED', leadConnectionId: opportunity.leadConnectionId, leadReference: opportunity.leadReference };
  }
  if (opportunity.status !== 'QUALIFIED') {
    return { ok: false, status: 409, error: 'NOT_QUALIFIED', detail: `Opportunity status is ${opportunity.status}; only a QUALIFIED opportunity converts.` };
  }
  if (!name || !phone) {
    return { ok: false, status: 400, error: 'CONTACT_REQUIRED', detail: 'Conversion needs the prospect\'s name and phone as lawfully obtained through the permitted channel (SPEC §7 steps 7–8). Nearby never invents contact details.' };
  }

  const type = LEAD_TYPE_BY_SEGMENT[opportunity.segment] || 'SERVICE_REQUEST';
  const message = [
    `Nearby opportunity ${opportunity.id} (score ${opportunity.score}, ${opportunity.priority}).`,
    opportunity.applianceLabel ? `Appliance: ${opportunity.applianceLabel}.` : null,
    opportunity.symptoms?.length ? `Reported: ${opportunity.symptoms.join(', ')}.` : null,
    opportunity.territoryCity ? `Territory: ${opportunity.territoryCity}.` : null,
    `Original signal: "${opportunity.signalText}"`,
    `Source: ${opportunity.sourceLabel} (attribution correlation ${opportunity.correlationId}).`,
  ].filter(Boolean).join(' ');

  const record = await createConnectionRecord({
    name,
    phone,
    email,
    type,
    source: 'NEARBY',
    message,
    attribution: null,
  });

  opportunity.status = 'LEAD_CREATED';
  opportunity.leadConnectionId = record?.id || null;
  opportunity.leadReference = record?.leadBooking?.reference || record?.reference || null;
  opportunity.convertedBy = actor;
  opportunity.convertedAt = new Date().toISOString();

  const envelope = await emitEvent('crm.lead.created', {
    source: 'nearby.crm',
    correlationId: opportunity.correlationId,
    actor,
    payload: {
      opportunityId: opportunity.id,
      connectionId: opportunity.leadConnectionId,
      leadReference: opportunity.leadReference,
      leadType: type,
      segment: opportunity.segment,
    },
  });

  // Alert rule R3: notify the appointment-setting team.
  await createAlert({
    opportunity,
    type: 'lead-converted',
    ruleId: 'R3',
    title: 'Approved opportunity converted to a CRM lead',
    body: `Opportunity ${opportunity.id} became CRM lead ${opportunity.leadReference || opportunity.leadConnectionId || ''} (${type}). The appointment-setting team owns the next step in the CRM.`,
    recipients: ['APPOINTMENT_SETTING_TEAM'],
    correlationId: opportunity.correlationId,
    actor,
  });

  if (assignedTo) {
    await assignLead(opportunityId, assignedTo, actor);
  }
  return { ok: true, opportunity, envelope };
}

export async function assignLead(opportunityId, assignedTo, actor = 'staff') {
  const opportunity = nearbyStore.opportunities.get(opportunityId);
  if (!opportunity) return { ok: false, status: 404, error: 'OPPORTUNITY_NOT_FOUND' };
  opportunity.assignedTo = assignedTo;
  const envelope = await emitEvent('crm.lead.assigned', {
    source: 'nearby.crm',
    correlationId: opportunity.correlationId,
    actor,
    payload: { opportunityId: opportunity.id, connectionId: opportunity.leadConnectionId || null, assignedTo },
  });
  return { ok: true, opportunity, envelope };
}
