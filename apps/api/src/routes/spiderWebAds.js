/**
 * Spider Web Ad Networks — connector layer routes (PT-893, Ramone's
 * direct order 2026-12-30 02:48 EST; named by Ramone 2026-12-30 02:49
 * EST; coverage confirmed 02:50 EST: all ad systems and all platforms,
 * including Flywheel AI advertising and Advertising Services).
 *
 *   GET  /spider-web/health                     public — descriptor +
 *                                               honest counts.
 *   GET  /spider-web/registry                   STAFF — every system,
 *                                               every connector with
 *                                               its true state + gate,
 *                                               every platform, every
 *                                               named gap.
 *   GET  /spider-web/systems/:key/connectors    STAFF — one system.
 *   POST /spider-web/:system/events             CONNECTOR KEY —
 *                                               provider/partner event
 *                                               intake for ONE system.
 *   POST /spider-web/:system/intake             CONNECTOR KEY —
 *                                               creative/campaign
 *                                               intake for ONE system;
 *                                               recorded for staff
 *                                               review, never served.
 *   POST /spider-web-hooks/:system              SIGNED WEBHOOK —
 *                                               HMAC-SHA256 hex over
 *                                               the raw body in
 *                                               x-spider-web-signature
 *                                               (the PT-829 estate
 *                                               pattern); server.js
 *                                               parses the raw body
 *                                               for this prefix ahead
 *                                               of the global parser.
 *
 * Fail-closed rules (estate standard):
 *  - A system's connector key / webhook secret lives only in the API
 *    environment (SPIDER_WEB_<SYSTEM>_CONNECTOR_KEY /
 *    SPIDER_WEB_<SYSTEM>_WEBHOOK_SECRET). Unset or too short -> 503
 *    CONNECTOR_NOT_CONFIGURED / WEBHOOK_NOT_CONFIGURED. Wrong
 *    credential -> 401. Nothing is ever faked configured.
 *  - Ingestion is idempotent: event ids dedupe per system.
 *  - NO MIXING (Ramone, 2026-12-30 02:47 EST): every route is scoped
 *    to exactly one system; an event for one system can never land in
 *    another system's stream, feed, or records.
 *  - Intake records for staff review only. It never publishes a
 *    creative, launches a campaign, or spends — those stay with the
 *    owning system's own gates and Ramone's word.
 *
 * Mounted at the shared /api/v1 prefix; every route is path-scoped
 * under /spider-web or /spider-web-hooks and this router applies NO
 * unscoped auth gate.
 */
import { Router } from 'express';
import crypto from 'node:crypto';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { appendEvent } from '../data/store.js';
import {
  findSpiderWebSystem,
  spiderWebRegistry,
  spiderWebSummary,
  systemConnectorLayer,
  connectorState,
} from '../data/spiderWebAds.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

const MIN_SECRET_LENGTH = 24;
const MAX_SEEN = 5000;
const seenBySystem = new Map();

function seenSet(systemKey) {
  if (!seenBySystem.has(systemKey)) seenBySystem.set(systemKey, new Set());
  return seenBySystem.get(systemKey);
}

function alreadySeen(systemKey, eventId) {
  const set = seenSet(systemKey);
  if (set.has(eventId)) return true;
  set.add(eventId);
  if (set.size > MAX_SEEN) {
    // Drop the oldest half; dedupe is a safety net, not an archive.
    const keep = [...set].slice(-Math.floor(MAX_SEEN / 2));
    seenBySystem.set(systemKey, new Set(keep));
  }
  return false;
}

function boundedPayload(payload) {
  if (payload == null || typeof payload !== 'object') return {};
  try {
    const text = JSON.stringify(payload);
    if (text.length > 8000) return { truncated: true, bytes: text.length };
    return payload;
  } catch {
    return { unserializable: true };
  }
}

function systemOr404(req, res) {
  const system = findSpiderWebSystem(req.params.system || req.params.key);
  if (!system) {
    res.status(404).json({ ok: false, error: 'SYSTEM_NOT_FOUND', code: 'SPIDER_WEB_SYSTEM_NOT_FOUND' });
    return null;
  }
  return system;
}

/** Scoped connector-key gate (PulseStream pattern): fails closed. */
function connectorKeyGate(req, res, system) {
  const expected = process.env[system.connectorKeyEnv] || '';
  if (expected.length < MIN_SECRET_LENGTH) {
    res.status(503).json({
      ok: false, error: 'CONNECTOR_NOT_CONFIGURED', code: 'SPIDER_WEB_CONNECTOR_NOT_CONFIGURED',
      system: system.key, missing_env: [system.connectorKeyEnv],
      note: `The ${system.name} connector credential is not set in the API environment, so its intake stays closed. Setting it is an environment step; no intake is accepted or faked meanwhile.`,
    });
    return false;
  }
  const a = Buffer.from(String(req.headers.authorization || ''));
  const b = Buffer.from('Bearer ' + expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    res.status(401).json({ ok: false, error: 'UNAUTHORIZED', code: 'SPIDER_WEB_UNAUTHORIZED' });
    return false;
  }
  return true;
}

router.get('/spider-web/health', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({
    ok: true,
    service: 'spider-web-ad-networks',
    name: 'Spider Web Ad Networks',
    task: 'PT-893',
    ...spiderWebSummary(),
    rule: 'Never mix ads systems unless authorized — each connector serves its own system only.',
    note: 'Connector states are read honestly from the environment and the kept registry; NOT_CONFIGURED names its exact gate in the staff registry. Intake never publishes, launches, or spends.',
  });
});

router.get('/spider-web/registry', ...staffGate, (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ data: spiderWebRegistry() });
});

router.get('/spider-web/systems/:key/connectors', ...staffGate, (req, res) => {
  const system = systemOr404(req, res);
  if (!system) return;
  res.set('Cache-Control', 'no-store');
  res.json({
    data: {
      key: system.key,
      name: system.name,
      owner: system.owner,
      osSurface: system.osSurface,
      ownPlatform: system.ownPlatform,
      connectorLayer: systemConnectorLayer(system),
      connectors: system.connectors.map((c) => ({
        key: c.key, name: c.name, kind: c.kind, auth: c.auth,
        ...connectorState(c),
        gate: c.gate,
      })),
    },
  });
});

router.post('/spider-web/:system/events', async (req, res) => {
  const system = systemOr404(req, res);
  if (!system) return;
  if (!connectorKeyGate(req, res, system)) return;
  const b = req.body || {};
  const eventId = String(b.eventId || b.id || '').trim();
  const type = String(b.type || '').trim();
  if (!eventId || !type) {
    return res.status(400).json({ ok: false, error: 'EVENT_ID_AND_TYPE_REQUIRED', code: 'SPIDER_WEB_EVENT_INVALID' });
  }
  if (alreadySeen(system.key, 'event:' + eventId)) {
    return res.status(200).json({ ok: true, data: { duplicate: true, system: system.key, eventId } });
  }
  try {
    await appendEvent(`spider-web.${system.key}.event`, {
      source: 'spider-web',
      actor: String(b.partnerId || b.providerKey || 'connector').slice(0, 80),
      entityType: 'spider-web-event',
      entityId: eventId,
      referenceCode: type.slice(0, 80),
      details: {
        system: system.key,
        type: type.slice(0, 80),
        campaignId: String(b.campaignId || '').slice(0, 80) || null,
        creativeId: String(b.creativeId || '').slice(0, 80) || null,
        payload: boundedPayload(b.payload),
      },
    });
  } catch {
    return res.status(500).json({ ok: false, error: 'FEED_WRITE_FAILED', code: 'SPIDER_WEB_WRITE_FAILED' });
  }
  return res.status(202).json({ ok: true, data: { received: true, system: system.key, eventId } });
});

router.post('/spider-web/:system/intake', async (req, res) => {
  const system = systemOr404(req, res);
  if (!system) return;
  if (!connectorKeyGate(req, res, system)) return;
  const b = req.body || {};
  const kind = String(b.kind || '').trim();
  const externalId = String(b.externalId || b.eventId || b.id || '').trim();
  if (!['creative', 'campaign'].includes(kind) || !externalId) {
    return res.status(400).json({ ok: false, error: 'KIND_AND_EXTERNAL_ID_REQUIRED', code: 'SPIDER_WEB_INTAKE_INVALID', note: 'kind must be creative or campaign and an externalId is required for idempotent ingestion.' });
  }
  if (alreadySeen(system.key, 'intake:' + externalId)) {
    return res.status(200).json({ ok: true, data: { duplicate: true, system: system.key, externalId } });
  }
  try {
    await appendEvent(`spider-web.${system.key}.intake`, {
      source: 'spider-web',
      actor: String(b.partnerId || b.providerKey || 'connector').slice(0, 80),
      entityType: 'spider-web-intake',
      entityId: externalId,
      referenceCode: kind,
      details: {
        system: system.key,
        kind,
        title: String(b.title || b.name || '').slice(0, 200) || null,
        payload: boundedPayload(b.payload),
        state: 'RECEIVED_FOR_REVIEW',
      },
    });
  } catch {
    return res.status(500).json({ ok: false, error: 'FEED_WRITE_FAILED', code: 'SPIDER_WEB_WRITE_FAILED' });
  }
  return res.status(202).json({
    ok: true,
    data: {
      received: true, system: system.key, externalId, kind,
      state: 'RECEIVED_FOR_REVIEW', serves: false,
      note: 'Intake is recorded for staff review in the owning system only. It never publishes a creative, launches a campaign, or spends.',
    },
  });
});

router.post('/spider-web-hooks/:system', async (req, res) => {
  const system = systemOr404(req, res);
  if (!system) return;
  const secret = process.env[system.webhookSecretEnv] || '';
  if (secret.length < MIN_SECRET_LENGTH) {
    return res.status(503).json({
      ok: false, error: 'WEBHOOK_NOT_CONFIGURED', code: 'SPIDER_WEB_WEBHOOK_NOT_CONFIGURED',
      system: system.key, missing_env: [system.webhookSecretEnv],
      note: `The ${system.name} webhook secret is not set in the API environment, so its webhook stays closed. No event is accepted or faked meanwhile.`,
    });
  }
  const raw = Buffer.isBuffer(req.body)
    ? req.body.toString('utf8')
    : (typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {}));
  const signature = String(req.get('x-spider-web-signature') || '');
  const expected = crypto.createHmac('sha256', secret).update(raw).digest('hex');
  if (signature.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
    return res.status(401).json({ ok: false, error: 'INVALID_SIGNATURE', code: 'SPIDER_WEB_INVALID_SIGNATURE' });
  }
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return res.status(400).json({ ok: false, error: 'INVALID_JSON', code: 'SPIDER_WEB_INVALID_JSON' });
  }
  const eventId = String(req.get('x-spider-web-event-id') || body.eventId || body.id || '').trim();
  if (!eventId) {
    return res.status(400).json({ ok: false, error: 'EVENT_ID_REQUIRED', code: 'SPIDER_WEB_EVENT_ID_REQUIRED' });
  }
  if (alreadySeen(system.key, 'webhook:' + eventId)) {
    return res.status(200).json({ ok: true, data: { duplicate: true, system: system.key, eventId } });
  }
  try {
    await appendEvent(`spider-web.${system.key}.webhook`, {
      source: 'spider-web',
      actor: String(body.partnerId || body.providerKey || 'webhook').slice(0, 80),
      entityType: 'spider-web-webhook-event',
      entityId: eventId,
      referenceCode: String(body.type || body.event || '').slice(0, 80) || null,
      details: { system: system.key, payload: boundedPayload(body.payload || body) },
    });
  } catch {
    return res.status(500).json({ ok: false, error: 'FEED_WRITE_FAILED', code: 'SPIDER_WEB_WRITE_FAILED' });
  }
  return res.status(202).json({ ok: true, data: { received: true, system: system.key, eventId } });
});

export default router;
