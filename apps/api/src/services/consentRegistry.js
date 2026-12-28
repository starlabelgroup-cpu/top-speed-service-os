/**
 * Consent Registry — Service OS upgrade slice (PT-837, Owner approval
 * APR-20261228-001 "Finish all queues approve all by me", 2026-12-28;
 * Pepper-authored from the Owner's TOP SPEED SERVICE OS Codex package,
 * read as specification only and never executed — the package's consent
 * models, evidence and revocation handling, implemented additively into
 * the EXISTING Service OS; no parallel platform, no duplicate CRM).
 *
 * One consent record per (subject, type): granting again replaces the
 * current grant (the full history rides the platform event feed via
 * appendEvent, written by the route). Revocation flips the current
 * record to REVOKED with its own evidence — consent is never deleted,
 * so the evidence trail survives the revocation, as the spec requires.
 */
export const CONSENT_TYPES = ['MARKETING_SMS', 'MARKETING_EMAIL', 'DATA_SHARING', 'RECORDING', 'PHOTO_USE', 'SERVICE_MESSAGES'];
export const CONSENT_CHANNELS = ['WEB_FORM', 'SPEEDY_CHAT', 'PHONE', 'PAPER', 'IN_PERSON', 'BOOKING'];

const records = new Map(); // key: subject.toLowerCase() + '|' + type
const keyOf = (subject, type) => String(subject || '').trim().toLowerCase() + '|' + String(type || '').trim().toUpperCase();

export function validateGrant(input = {}) {
  const problems = [];
  const subject = String(input.subject || '').trim();
  const type = String(input.type || '').trim().toUpperCase();
  const channel = String(input.channel || '').trim().toUpperCase();
  const evidence = input.evidence || {};
  if (subject.length < 3) problems.push('subject (phone or email) is required');
  if (!CONSENT_TYPES.includes(type)) problems.push('type must be one of ' + CONSENT_TYPES.join(', '));
  if (!CONSENT_CHANNELS.includes(channel)) problems.push('channel must be one of ' + CONSENT_CHANNELS.join(', '));
  if (!String(evidence.source || '').trim()) problems.push('evidence.source is required (where the consent was captured)');
  if (!String(evidence.statement || '').trim() && !String(evidence.reference || '').trim()) problems.push('evidence.statement or evidence.reference is required (what the person agreed to)');
  return problems;
}

export function grantConsent(input, at = new Date().toISOString()) {
  const type = String(input.type).trim().toUpperCase();
  const record = {
    subject: String(input.subject).trim(),
    type,
    channel: String(input.channel).trim().toUpperCase(),
    status: 'GRANTED',
    evidence: { source: String(input.evidence.source).trim(), statement: String(input.evidence.statement || '').trim(), reference: String(input.evidence.reference || '').trim() },
    grantedAt: at,
    revokedAt: null,
    revokeEvidence: null,
  };
  records.set(keyOf(record.subject, type), record);
  return record;
}

export function revokeConsent(subject, type, evidence = {}, at = new Date().toISOString()) {
  const rec = records.get(keyOf(subject, type));
  if (!rec) return null;
  rec.status = 'REVOKED';
  rec.revokedAt = at;
  rec.revokeEvidence = { source: String(evidence.source || 'subject request'), reference: String(evidence.reference || '') };
  return rec;
}

export function consentStatus(subject, type) {
  const rec = records.get(keyOf(subject, type));
  if (!rec) return { subject: String(subject || '').trim(), type: String(type || '').trim().toUpperCase(), status: 'NONE', note: 'No consent record exists. Absence of a record is never treated as consent.' };
  return rec;
}

export function listForSubject(subject) {
  const s = String(subject || '').trim().toLowerCase();
  return [...records.values()].filter((r) => r.subject.toLowerCase() === s);
}

export function consentSummary() {
  const byType = {}; const byStatus = { GRANTED: 0, REVOKED: 0 };
  for (const r of records.values()) {
    byType[r.type] = (byType[r.type] || 0) + 1;
    byStatus[r.status] = (byStatus[r.status] || 0) + 1;
  }
  return { total: records.size, byType, byStatus, types: CONSENT_TYPES, channels: CONSENT_CHANNELS };
}

export function hasConsent(subject, type) {
  const rec = records.get(keyOf(subject, type));
  return Boolean(rec && rec.status === 'GRANTED');
}
