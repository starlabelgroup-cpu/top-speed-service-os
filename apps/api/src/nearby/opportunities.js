import { randomUUID } from 'node:crypto';
import { nearbyStore } from './store.js';
import { emitEvent, newCorrelationId } from './events.js';
import { getSource } from './sources.js';
import { classifyText } from './classify.js';
import { matchTerritory, geographicFactor } from './geo.js';
import { scoreSignal } from './scoring.js';
import { textHash, findDuplicateSignal, findExistingCrmContact } from './dedupe.js';
import { createAlert } from './alerts.js';
import { store as platformStore } from '../data/store.js';

/**
 * NEARBY — the signal pipeline (Speedy AI orchestration point) and
 * the unified opportunity record (SPEC §6).
 *
 * Pipeline, per the Owner's architecture and the SPEC §7 workflow:
 *   signal intake (Scout AI) → nearby.signal.detected
 *   → duplicate check (Duplicate AI) → classify (Appliance /
 *     Intent / Social / Forum / Web AI) → territory match (Geo AI)
 *   → score (Score AI) → unified opportunity record
 *   → qualification (score ≥ 50 AND a service-seeking or
 *     symptom-reporting intent — informational and closed signals
 *     never qualify) → nearby.opportunity.qualified
 *   → alert rules (Alert AI) → nearby.alert.created
 *   → staff review → CRM handoff (CRM AI, nearby/handoff.js)
 *
 * Intake discipline: a signal can only enter through an ACTIVE
 * source. Today that is staff-observed manual intake — a staff
 * member who lawfully observed a public post records it with its
 * true source attribution (intakeMethod STAFF_OBSERVED). A
 * NOT_CONFIGURED source refuses automated ingestion outright:
 * Nearby never fabricates a monitoring feed it does not have.
 */

export const QUALIFICATION_MIN_SCORE = 50;
const QUALIFYING_INTENTS = ['SERVICE_INQUIRY', 'SYMPTOM_REPORT'];

function segmentFor({ classification, source }) {
  if (source?.id === 'property-managers') return 'PROPERTY_MANAGER';
  if (classification.applianceCategory === 'commercial') return 'COMMERCIAL';
  return 'HOMEOWNER';
}

function alertTypeFor({ opportunity, source }) {
  if (opportunity.segment === 'COMMERCIAL') return 'commercial';
  if (opportunity.segment === 'PROPERTY_MANAGER') return 'property';
  if (opportunity.applianceCategory === 'dishwasher') return 'dishwasher';
  if (source?.channel === 'referral') return 'partner';
  if (source?.channel === 'websites') return 'website';
  if (source?.channel === 'directories') return 'directory';
  return 'territory';
}

export async function ingestSignal(input, actor = 'staff') {
  const source = getSource(input.sourceId);
  if (!source) return { ok: false, status: 400, error: 'UNKNOWN_SOURCE', detail: `No source registered as ${input.sourceId}.` };
  const intakeMethod = input.intakeMethod || (source.id === 'manual-staff-intake' ? 'STAFF_OBSERVED' : 'AUTOMATED');
  if (source.status !== 'ACTIVE' && intakeMethod !== 'STAFF_OBSERVED') {
    return { ok: false, status: 409, error: 'SOURCE_NOT_CONFIGURED', detail: source.gate || 'This source is not configured.', sourceId: source.id };
  }
  const text = String(input.text || '').trim();
  if (!text) return { ok: false, status: 400, error: 'SIGNAL_TEXT_REQUIRED' };

  const correlationId = newCorrelationId();
  const signal = {
    id: randomUUID(),
    sourceId: source.id,
    sourceLabel: source.name,
    channel: source.channel,
    intakeMethod,
    text,
    url: input.url || null,
    authorLabel: input.authorLabel || null,
    phone: input.phone || null,
    detectedAt: new Date().toISOString(),
    textHash: textHash(text),
    status: 'DETECTED',
    correlationId,
  };
  nearbyStore.signals.set(signal.id, signal);

  await emitEvent('nearby.signal.detected', {
    source: `nearby.sources.${source.channel}`,
    correlationId,
    actor,
    payload: {
      signalId: signal.id,
      sourceId: source.id,
      channel: source.channel,
      intakeMethod,
      applianceHint: null,
      text,
    },
  });

  // Duplicate AI — same source, same normalized text, inside 7 days.
  const duplicateOf = findDuplicateSignal({ sourceId: source.id, hash: signal.textHash });
  if (duplicateOf && duplicateOf.id !== signal.id) {
    signal.status = 'DUPLICATE';
    signal.duplicateOf = duplicateOf.id;
    return { ok: true, signal, opportunity: null, alert: null, suppressed: 'DUPLICATE_SIGNAL' };
  }

  const classification = classifyText(text);
  const geo = matchTerritory({ text, city: input.city || null, zip: input.zip || null });
  const scored = scoreSignal({ classification, geoFactor: geographicFactor(geo), source, detectedAt: signal.detectedAt });
  const existingCrm = findExistingCrmContact({ phone: signal.phone }, platformStore.connections);

  // The unified opportunity record (SPEC §6 fields).
  const opportunity = {
    id: randomUUID(),
    signalId: signal.id,
    correlationId,
    sourceId: source.id,
    sourceLabel: source.name,
    channel: source.channel,
    signalText: text,
    intentClass: classification.intentClass,
    seekingProvider: classification.seekingProvider,
    applianceCategory: classification.applianceCategory,
    applianceLabel: classification.applianceLabel,
    symptoms: classification.symptoms,
    brand: classification.brand,
    urgency: classification.urgency,
    requestedTiming: classification.requestedTiming,
    territoryId: geo.territory?.id || null,
    territoryCity: geo.territory?.city || null,
    locationConfidence: geo.locationConfidence,
    locationMatchedBy: geo.matchedBy,
    providedLocation: geo.providedLocation,
    segment: segmentFor({ classification, source }),
    score: scored.score,
    scoreFactors: scored.factors,
    priority: scored.band.label,
    existingCrmContactId: existingCrm?.id || null,
    status: 'AWAITING_REVIEW',
    leadConnectionId: null,
    leadReference: null,
    assignedTo: null,
    attribution: { downstream: [] },
    detectedAt: signal.detectedAt,
    createdAt: new Date().toISOString(),
  };
  nearbyStore.opportunities.set(opportunity.id, opportunity);
  signal.opportunityId = opportunity.id;

  if (classification.intentClass === 'CLOSED') {
    opportunity.status = 'CLOSED';
    return { ok: true, signal, opportunity, alert: null, suppressed: 'CLOSED_SIGNAL' };
  }
  if (classification.intentClass === 'INFORMATIONAL') {
    opportunity.status = 'NOT_AN_OPPORTUNITY';
    return { ok: true, signal, opportunity, alert: null, suppressed: 'INFORMATIONAL_ONLY' };
  }

  const qualifies = scored.score >= QUALIFICATION_MIN_SCORE && QUALIFYING_INTENTS.includes(classification.intentClass);
  if (!qualifies) {
    opportunity.status = scored.score < 25 ? 'ARCHIVED' : 'MONITORING';
    return { ok: true, signal, opportunity, alert: null, suppressed: null };
  }

  opportunity.status = 'QUALIFIED';
  await emitEvent('nearby.opportunity.qualified', {
    source: 'nearby.opportunities',
    correlationId,
    actor,
    payload: {
      opportunityId: opportunity.id,
      signalId: signal.id,
      score: opportunity.score,
      priority: opportunity.priority,
      territoryCity: opportunity.territoryCity,
      applianceCategory: opportunity.applianceCategory,
      intentClass: opportunity.intentClass,
    },
  });

  // Alert rules: R2 (property-manager request) takes precedence for
  // PM-segment opportunities; R1 fires for a qualified opportunity
  // in an active territory. Both notify internal staff only.
  let alertResult = null;
  if (opportunity.segment === 'PROPERTY_MANAGER') {
    alertResult = await createAlert({
      opportunity,
      type: 'property',
      ruleId: 'R2',
      title: 'Property manager maintenance request',
      body: `"${text}" — ${opportunity.applianceLabel || 'appliance service'} in ${opportunity.territoryCity || 'an unrecorded location'}. Score ${opportunity.score}. Awaiting staff review before any contact.`,
      recipients: ['ASSIGNED_ACCOUNT_MANAGER'],
      correlationId,
      actor,
    });
  } else if (geo.territory) {
    alertResult = await createAlert({
      opportunity,
      type: alertTypeFor({ opportunity, source }),
      ruleId: 'R1',
      title: `${opportunity.applianceLabel || 'Appliance service'} opportunity — ${geo.territory.city}`,
      body: `"${text}" — score ${opportunity.score} (${opportunity.priority}). Awaiting staff review before any contact.`,
      recipients: ['NEARBY_REVIEW_TEAM'],
      correlationId,
      actor,
    });
  }

  return { ok: true, signal, opportunity, alert: alertResult?.alert || null, alertSuppressed: alertResult?.suppressed || false };
}

/** Campaign AI — a staff-recorded recommendation (emits campaign.recommended). */
export async function recordCampaignRecommendation({ territoryId = null, opportunityId = null, note }, actor = 'staff') {
  const opportunity = opportunityId ? nearbyStore.opportunities.get(opportunityId) : null;
  const correlationId = opportunity?.correlationId || newCorrelationId();
  const envelope = await emitEvent('campaign.recommended', {
    source: 'nearby.campaign',
    correlationId,
    actor,
    payload: { territoryId, opportunityId, note: String(note || ''), recommendedBy: actor },
  });
  return { ok: true, envelope };
}

export function listSignals({ limit = 200 } = {}) {
  const cap = Math.min(Math.max(Number(limit) || 200, 1), 1000);
  return [...nearbyStore.signals.values()].sort((a, b) => String(b.detectedAt).localeCompare(String(a.detectedAt))).slice(0, cap);
}

export function listOpportunities({ status = null, limit = 200 } = {}) {
  const cap = Math.min(Math.max(Number(limit) || 200, 1), 1000);
  return [...nearbyStore.opportunities.values()]
    .filter((o) => !status || o.status === status)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    .slice(0, cap);
}

export function dismissOpportunity(opportunityId, actor = 'staff') {
  const opportunity = nearbyStore.opportunities.get(opportunityId);
  if (!opportunity) return { ok: false, status: 404, error: 'OPPORTUNITY_NOT_FOUND' };
  if (opportunity.status === 'LEAD_CREATED') return { ok: false, status: 409, error: 'ALREADY_CONVERTED' };
  opportunity.status = 'DISMISSED';
  opportunity.dismissedBy = actor;
  opportunity.dismissedAt = new Date().toISOString();
  return { ok: true, opportunity };
}
