// ─── Customer Recovery (PT-319) ────────────────────────────────────────────
// Adopted from the Top Speed Customer Recovery OS starter (the Owner approved
// adoption into the Service OS, 2026-12-04) — its models and logic, rebuilt
// on the ONE connected record: recovery candidates are scored from the real
// CRM connections and booking history, never a parallel customer store.
//
// The starter's rules hold exactly:
//  - matching/scoring is explainable and every candidate requires human
//    review — identities are never auto-merged;
//  - unknown consent is INELIGIBLE — consent must be recorded, current and
//    not withdrawn before any outreach is even eligible;
//  - suppressed contacts are stored only as SHA-256 hashes;
//  - a high recovery score never overrides contact restrictions.

import { createHash } from 'node:crypto';
import { store, appendEvent } from '../data/store.js';
import { pipelineRow, leadConnectionReferenceOf } from './crmPipeline.js';

export function hashContact(value) {
  return createHash('sha256').update(String(value || '').trim().toLowerCase()).digest('hex');
}

// The starter's explainable recovery score, part by part.
export function recoveryScore(signals) {
  const parts = {
    repeatService: Math.min((signals.completedWorkOrders || 0) * 5, 20),
    historicalValue: Math.min(Math.floor((signals.lifetimeValueCents || 0) / 50000) * 5, 20),
    openEstimate: signals.openEstimates > 0 ? 15 : 0,
    verifiedContact: signals.verifiedContact ? 15 : 0,
    satisfaction: signals.customerSatisfaction ? Math.min(signals.customerSatisfaction * 6, 30) : 0,
  };
  return { score: Math.min(Object.values(parts).reduce((a, b) => a + b, 0), 100), parts };
}

function consentEvents() {
  return (store.events || []).filter((e) => e.type === 'CONSENT_CHANGE');
}
function suppressionEvents() {
  return (store.events || []).filter((e) => e.type === 'SUPPRESSION_ADDED');
}

export function latestConsent(connectionId, channel) {
  const rows = consentEvents()
    .filter((e) => e.entityId === connectionId && (!channel || (e.details && e.details.channel === channel)))
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  return rows[0] || null;
}

export function isSuppressed(channel, value) {
  if (!value) return false;
  const hash = hashContact(value);
  return suppressionEvents().some((e) => e.details && e.details.valueHash === hash && (!e.details.channel || !channel || e.details.channel === channel));
}

// The starter's eligibility gate, on Service OS records.
export function checkEligibility(connection, channel, destination) {
  const reasons = [];
  if (!connection) return { eligible: false, reasons: ['Customer not found'] };
  const consentEvent = latestConsent(connection.id, channel);
  const consent = consentEvent && consentEvent.details ? consentEvent.details : null;
  if (!consent || consent.status !== 'GRANTED') reasons.push('No current affirmative channel consent');
  if (consent && consent.expiresAt && new Date(consent.expiresAt) < new Date()) reasons.push('Consent expired');
  if (consent && (consent.status === 'WITHDRAWN' || consent.withdrawnAt)) reasons.push('Consent withdrawn');
  if (isSuppressed(channel, destination)) reasons.push('Destination is suppressed');
  return { eligible: reasons.length === 0, reasons };
}

export async function recordConsent({ connectionId, channel, status, purpose, source, evidenceRef, expiresAt }, actorId) {
  const connection = (store.connections || []).find((c) => c.id === connectionId);
  if (!connection) return null;
  const details = { channel, status, purpose: purpose || null, source: source || null, evidenceRef: evidenceRef || null, expiresAt: expiresAt || null, withdrawnAt: status === 'WITHDRAWN' ? new Date().toISOString() : null };
  await appendEvent('CONSENT_CHANGE', { actor: actorId || null, entityType: 'Connection', entityId: connectionId, details });
  return { connectionId, ...details };
}

export async function addSuppression({ channel, value, reason }, actorId) {
  const valueHash = hashContact(value);
  await appendEvent('SUPPRESSION_ADDED', { actor: actorId || null, entityType: 'Suppression', entityId: valueHash, details: { channel: channel || null, valueHash, reason: reason || null } });
  return { valueHash, channel: channel || null };
}

export function recoveryBoard() {
  const completedByRef = new Map();
  for (const booking of store.bookings.values()) {
    if (booking.status !== 'COMPLETED') continue;
    const ref = leadConnectionReferenceOf(booking);
    if (ref) completedByRef.set(ref, (completedByRef.get(ref) || 0) + 1);
  }
  const candidates = [];
  for (const connection of store.connections || []) {
    let row = null;
    try { row = pipelineRow(connection); } catch { row = null; }
    const ref = connection.reference || connection.id;
    const completed = completedByRef.get(ref) || 0;
    const valueDollars = row && Number.isFinite(Number(row.value)) ? Number(row.value) : 0;
    const stage = row ? row.stage : null;
    const signals = {
      completedWorkOrders: completed,
      lifetimeValueCents: Math.round(valueDollars * 100),
      openEstimates: stage === 'ESTIMATE' || stage === 'REVIEWING' ? 1 : 0,
      verifiedContact: Boolean(connection.phone && connection.email),
      customerSatisfaction: undefined,
    };
    const { score, parts } = recoveryScore(signals);
    if (score <= 0 && completed === 0) continue;
    const eligibility = checkEligibility(connection, 'VOICE', connection.phone || connection.email || '');
    candidates.push({
      source: connection.source || (connection.attribution && connection.attribution.source) || null,
      connectionId: connection.id,
      name: connection.name || connection.customerName || 'Customer',
      score, parts, signals: { completedWorkOrders: completed, lifetimeValue: valueDollars, stage },
      eligibility,
      requiresReview: true,
    });
  }
  candidates.sort((a, b) => b.score - a.score);
  const bySource = {};
  for (const c of candidates) { const k = c.source || 'DIRECT'; bySource[k] = (bySource[k] || 0) + 1; }
  return {
    generatedAt: new Date().toISOString(),
    candidates: candidates.slice(0, 100),
    candidateCount: candidates.length,
    bySource,
    consentRecords: consentEvents().length,
    suppressionRecords: suppressionEvents().length,
    rules: 'Scores are explainable and every candidate requires human review. Unknown consent is ineligible; a high score never overrides contact restrictions. Outreach happens only on the Owner\u2019s approval, per lead.',
  };
}
