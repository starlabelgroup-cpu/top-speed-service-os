/**
 * Consent Registry — routes (PT-837 Service OS upgrade slice; see
 * services/consentRegistry.js for provenance). Mounts at the shared
 * /api/v1 prefix, so auth is PER-ROUTE only, never router-wide (the
 * shared-prefix rule). Every route lives under /consent/*.
 *
 * Public: POST /consent/grant   — evidence required, 422 without it
 *         POST /consent/revoke  — a subject may always revoke their own
 * Staff:  GET  /consent/status?subject=&type=
 *         GET  /consent/subject/:subject
 *         GET  /consent/summary
 * Every grant/revoke also lands on the durable platform event feed
 * (appendEvent) so the evidence trail survives instance turnover.
 */
import { Router } from 'express';
import { validateGrant, grantConsent, revokeConsent, consentStatus, listForSubject, consentSummary, CONSENT_TYPES } from '../services/consentRegistry.js';
import { appendEvent } from '../data/store.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { ROLES } from '../config/security.js';

const router = Router();
const STAFF_ROLES = [ROLES.PLATFORM_ADMIN, ROLES.COMPANY_OWNER, ROLES.COMPANY_ADMIN];
const staffOnly = [authenticate, requireRole(STAFF_ROLES)];

router.post('/consent/grant', async (req, res) => {
  const problems = validateGrant(req.body || {});
  if (problems.length) return res.status(422).json({ error: 'CONSENT_EVIDENCE_REQUIRED', problems });
  const record = grantConsent(req.body);
  await appendEvent('consent.granted', { source: 'consent-registry', actor: 'public', entityType: 'consent', entityId: record.subject, details: { type: record.type, channel: record.channel, evidenceSource: record.evidence.source } });
  res.status(201).json({ recorded: true, status: record.status, type: record.type, grantedAt: record.grantedAt });
});

router.post('/consent/revoke', async (req, res) => {
  const { subject, type, evidence } = req.body || {};
  if (!subject || !CONSENT_TYPES.includes(String(type || '').toUpperCase())) return res.status(422).json({ error: 'SUBJECT_AND_VALID_TYPE_REQUIRED', types: CONSENT_TYPES });
  const record = revokeConsent(subject, type, evidence || {});
  if (!record) return res.status(404).json({ error: 'NO_CONSENT_RECORD', note: 'Nothing to revoke: no record exists for this subject and type.' });
  await appendEvent('consent.revoked', { source: 'consent-registry', actor: 'public', entityType: 'consent', entityId: record.subject, details: { type: record.type } });
  res.json({ recorded: true, status: record.status, revokedAt: record.revokedAt });
});

router.get('/consent/status', staffOnly, (req, res) => {
  const { subject, type } = req.query || {};
  if (!subject || !type) return res.status(422).json({ error: 'SUBJECT_AND_TYPE_REQUIRED' });
  res.json(consentStatus(subject, type));
});

router.get('/consent/subject/:subject', staffOnly, (req, res) => {
  res.json({ subject: req.params.subject, records: listForSubject(req.params.subject) });
});

router.get('/consent/summary', staffOnly, (req, res) => {
  res.json(consentSummary());
});

export default router;
