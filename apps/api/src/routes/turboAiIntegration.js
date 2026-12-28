/**
 * Turbo AI + CIRCUITS integration — routes (PT-834, Owner directive
 * 2026-12-27: "integrate that with the existing Turbo AI platform — that's
 * the whole purpose"; build order 2026-12-27 18:18 EST; Pepper-authored from
 * the Owner's TURBO AI + CIRCUITS package, which was read as specification
 * only and never executed).
 *
 * This router mounts at the shared /api/v1 prefix, so auth is applied
 * PER-ROUTE only, never router-wide (the shared-prefix rule). Every route
 * lives under /turbo-ai/*.
 *
 * Public:  GET  /turbo-ai/connectors        — connector hub, true states
 *          POST /turbo-ai/search            — demo provider, labelled DEMO
 *                                             until an authorized connector
 *                                             passes its gates
 *          POST /turbo-ai/answer            — delegates to the EXISTING
 *                                             turboAsk engine (one
 *                                             intelligence core, not two)
 *          POST /turbo-ai/circuits/decision — labelled sponsored candidates
 *          POST /turbo-ai/leads             — consent-aware intake; Service
 *                                             OS owns CRM/booking/dispatch
 * Staff:   POST /turbo-ai/partners          — TURBO Everywhere onboarding
 *          GET  /turbo-ai/partners/:tenantId
 *          POST /turbo-ai/circuits/campaigns (+ list / transition /
 *                events / kill-switch)
 *          GET  /turbo-ai/audit
 */
import { Router } from 'express';
import crypto from 'node:crypto';
import { turboAsk } from '../services/turboSearch.js';
import { grantConsent } from '../services/consentRegistry.js';
import { appendEvent } from '../data/store.js';
import { createStore, createCampaign, transition, killSwitch, decide, recordEvent } from '../services/turboAi/circuitsCore.js';
import { listConnectors } from '../services/turboAi/connectorsCatalog.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { ROLES } from '../config/security.js';

const router = Router();

const STAFF_ROLES = [ROLES.PLATFORM_ADMIN, ROLES.COMPANY_OWNER, ROLES.COMPANY_ADMIN];
const staffOnly = [authenticate, requireRole(STAFF_ROLES)];

const MODES = ['universal', 'local', 'national', 'research', 'products', 'services', 'news', 'deals', 'visual', 'voice'];

const store = createStore();
const partners = new Map();
const leads = [];

function hashKey(key) {
  return crypto.createHash('sha256').update(String(key)).digest('hex');
}

// --- Connector hub -----------------------------------------------------------
router.get('/turbo-ai/connectors', (req, res) => {
  res.json({ ok: true, connectors: listConnectors() });
});

// --- Search (demo provider until an authorized connector is configured) ------
router.post('/turbo-ai/search', (req, res) => {
  const q = String((req.body && req.body.query) || '').trim();
  if (!q) return res.status(400).json({ ok: false, error: 'query required' });
  const mode = MODES.includes(req.body.mode) ? req.body.mode : 'universal';
  const sponsored = req.body.sponsored !== false;
  const decision = sponsored
    ? decide(store, { tenantId: String(req.body.tenantId || 'default'), placement: 'super-search' })
    : { candidates: [] };
  recordEvent(store, {
    type: 'search.completed',
    idempotencyKey: 'search-' + crypto.randomUUID(),
    tenantId: String(req.body.tenantId || 'default'),
    data: { mode },
  });
  return res.json({
    ok: true,
    provider: 'DEMO',
    providerNote: 'Demo provider. Production search requires an authorized connector (see /turbo-ai/connectors) — none is configured yet.',
    query: q,
    mode,
    results: [],
    sponsored: decision.candidates,
  });
});

// --- Answer: the EXISTING Turbo AI engine ------------------------------------
router.post('/turbo-ai/answer', async (req, res) => {
  const question = String((req.body && req.body.question) || '').trim();
  if (!question) return res.status(400).json({ ok: false, error: 'question is required' });
  try {
    const out = await turboAsk(question, { audience: String(req.body.audience || 'residential') });
    return res.json({ ok: true, engine: 'turbo-search (existing platform)', ...out });
  } catch (err) {
    return res.status(502).json({ ok: false, error: 'answer engine failed' });
  }
});

// --- Partners (TURBO Everywhere) — staff onboarding ---------------------------
router.post('/turbo-ai/partners', ...staffOnly, (req, res) => {
  const name = String((req.body && req.body.name) || '').trim();
  const domain = String((req.body && req.body.domain) || '').trim().toLowerCase();
  if (!name || !domain) return res.status(400).json({ ok: false, error: 'name and domain required' });
  const tenantId = 'tnt_' + crypto.randomUUID().slice(0, 8);
  const rawKey = 'turbo_' + crypto.randomBytes(24).toString('hex');
  partners.set(tenantId, {
    tenantId, name, domain, keyHash: hashKey(rawKey),
    status: 'PENDING_DOMAIN_VERIFICATION', quotaDaily: 1000, usedToday: 0,
    createdAt: new Date().toISOString(),
  });
  // The raw key is returned exactly once, at creation; only its hash is kept.
  return res.status(201).json({ ok: true, tenantId, apiKey: rawKey, status: 'PENDING_DOMAIN_VERIFICATION' });
});

router.get('/turbo-ai/partners/:tenantId', ...staffOnly, (req, res) => {
  const p = partners.get(String(req.params.tenantId));
  if (!p) return res.status(404).json({ ok: false, error: 'partner not found' });
  const { keyHash, ...safe } = p;
  return res.json({ ok: true, partner: safe });
});

// --- CIRCUITS ------------------------------------------------------------------
router.post('/turbo-ai/circuits/campaigns', ...staffOnly, (req, res) => {
  const out = createCampaign(store, req.body || {});
  if (!out.ok) return res.status(422).json({ ok: false, errors: out.errors });
  return res.status(201).json({ ok: true, campaign: out.campaign });
});

router.get('/turbo-ai/circuits/campaigns', ...staffOnly, (req, res) => {
  const tenantId = String(req.query.tenantId || 'default');
  const list = [...store.campaigns.values()].filter((c) => c.tenantId === tenantId);
  return res.json({ ok: true, campaigns: list });
});

router.post('/turbo-ai/circuits/campaigns/:id/transition', ...staffOnly, (req, res) => {
  const out = transition(store, String(req.params.id), String((req.body && req.body.toStatus) || ''), req.body && req.body.actor);
  if (!out.ok) return res.status(422).json({ ok: false, errors: out.errors });
  return res.json({ ok: true, campaign: out.campaign });
});

router.post('/turbo-ai/circuits/decision', (req, res) => {
  return res.json(decide(store, req.body || {}));
});

router.post('/turbo-ai/circuits/events', ...staffOnly, (req, res) => {
  const out = recordEvent(store, req.body || {});
  if (!out.ok) return res.status(422).json({ ok: false, errors: out.errors });
  return res.json({ ok: true, duplicate: !!out.duplicate, event: out.event || null });
});

router.post('/turbo-ai/circuits/kill-switch', ...staffOnly, (req, res) => {
  const tenantId = String((req.body && req.body.tenantId) || 'default');
  return res.json(killSwitch(store, tenantId, req.body && req.body.actor));
});

// --- Leads: consent-aware intake → Service OS owns the record ------------------
router.post('/turbo-ai/leads', (req, res) => {
  const b = req.body || {};
  if (b.consent !== true) {
    return res.status(422).json({ ok: false, error: 'CONSENT_REQUIRED', note: 'No lead is created or contacted without explicit consent.' });
  }
  const name = String(b.name || '').trim();
  const phone = String(b.phone || '').trim();
  if (!name || !phone) return res.status(400).json({ ok: false, error: 'name and phone required' });
  const lead = {
    id: 'lead_' + crypto.randomUUID().slice(0, 8),
    tenantId: String(b.tenantId || 'default'),
    name, phone,
    service: String(b.service || '').trim(),
    source: String(b.source || 'turbo-ai'),
    consent: true,
    handoff: 'SERVICE_OS',
    handoffState: 'QUEUED_FOR_SERVICE_OS',
    createdAt: new Date().toISOString(),
  };
  leads.push(lead);
  // PT-837 follow-on: the consent this lead was REQUIRED to give is now
  // also recorded in the Consent Registry with its evidence, and lands
  // on the durable platform event feed.
  const consentRec = grantConsent({ subject: phone, type: 'SERVICE_MESSAGES', channel: 'WEB_FORM', evidence: { source: 'turbo-ai-leads', statement: String(b.consentStatement || 'Consent given with lead submission (consent=true)') } });
  appendEvent('consent.granted', { source: 'consent-registry', actor: 'turbo-ai-leads', entityType: 'consent', entityId: consentRec.subject, details: { type: consentRec.type, channel: consentRec.channel, leadId: lead.id } });
  recordEvent(store, { type: 'lead.created', idempotencyKey: 'lead-' + lead.id, tenantId: lead.tenantId, data: { leadId: lead.id, source: lead.source } });
  return res.status(201).json({ ok: true, lead });
});

router.get('/turbo-ai/audit', ...staffOnly, (req, res) => res.json({ ok: true, audit: store.audit }));

export default router;
