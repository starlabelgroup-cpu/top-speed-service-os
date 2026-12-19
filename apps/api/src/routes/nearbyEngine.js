import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import {
  engineConfig,
  engineApiConfigured,
  engineHealth,
  engineFetch,
  verifyEngineSecret,
  receiveEngineHandoff,
  listHandoffs,
} from '../nearby/engine.js';

/**
 * NEARBY 5.0 ENGINE (Area 158) — staff API + handoff receiver.
 * PT-707 / PT-708 (2026-12-19).
 *
 * The Owner's Nearby 5.0 Codex package runs as its own service;
 * this router is the Service OS side of the connection:
 *
 *   POST /nearby/handoff        — public, shared-secret gated in
 *                                 the handler (the engine is a
 *                                 machine caller, not a staff
 *                                 session). 503 until
 *                                 NEARBY_WEBHOOK_SECRET is set,
 *                                 401 on a wrong secret.
 *   GET  /nearby/engine/health  — public liveness + config state
 *                                 (booleans only, never values).
 *   everything else             — staff-gated console proxy to
 *                                 the engine API; the engine key
 *                                 stays server-side.
 *
 * Discipline: the staff gate is path-scoped inside THIS router
 * (the shared /api/v1 prefix rule) — only the two routes named
 * above are public, and both are safe by construction.
 */

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];
const actorOf = (req) => req.user?.email || req.user?.phone || req.user?.id || 'staff';

const NOT_CONFIGURED_DETAIL =
  'The Nearby 5.0 engine link is not configured on this Service OS instance. Set NEARBY_API_URL and NEARBY_API_KEY (console) and NEARBY_WEBHOOK_SECRET (handoff) in the API environment, and point the engine\'s TOP_SPEED_SERVICE_OS_WEBHOOK_URL at /api/v1/nearby/handoff with the matching secret.';

router.get('/nearby/engine/health', (req, res) => {
  const c = engineConfig();
  res.json({
    ok: true,
    system: 'nearby-engine',
    area: 158,
    console: '/nearby',
    handoff: { configured: c.webhookSecretConfigured, endpoint: '/api/v1/nearby/handoff', received: listHandoffs().length },
    engineApi: { configured: engineApiConfigured() },
  });
});

router.post('/nearby/handoff', async (req, res) => {
  const c = engineConfig();
  if (!c.webhookSecretConfigured) {
    return res.status(503).json({ ok: false, error: 'NOT_CONFIGURED', detail: NOT_CONFIGURED_DETAIL });
  }
  if (!verifyEngineSecret(req.get('x-nearby-secret'))) {
    return res.status(401).json({ ok: false, error: 'BAD_SECRET' });
  }
  try {
    const result = await receiveEngineHandoff(req.body || {}, 'nearby-engine');
    if (!result.ok) return res.status(result.status || 400).json(result);
    // The engine records a delivery attempt per response: 200 for
    // a deduplicated repeat, 201 for a newly recorded handoff.
    return res.status(result.duplicate ? 200 : 201).json({
      ok: true,
      duplicate: Boolean(result.duplicate),
      eventId: result.eventId,
      signalId: result.signalId,
      opportunityId: result.opportunityId,
      correlationId: result.correlationId,
    });
  } catch (error) {
    return res.status(500).json({ ok: false, error: 'HANDOFF_FAILED', detail: String(error?.message || error) });
  }
});

router.get('/nearby/engine/status', staffGate, async (req, res) => {
  const c = engineConfig();
  const health = await engineHealth();
  res.json({
    ok: true,
    configured: {
      apiUrlSet: Boolean(c.apiUrl),
      apiKeySet: c.apiKeyConfigured,
      webhookSecretSet: c.webhookSecretConfigured,
      engineApiReady: engineApiConfigured(),
    },
    engine: health,
    handoffs: listHandoffs(),
    detail: engineApiConfigured() ? null : NOT_CONFIGURED_DETAIL,
  });
});

async function proxy(res, path, opts) {
  if (!engineApiConfigured()) {
    return res.status(503).json({ ok: false, error: 'NOT_CONFIGURED', detail: NOT_CONFIGURED_DETAIL });
  }
  try {
    const { status, ok, data } = await engineFetch(path, opts);
    return res.status(ok ? 200 : status).json(data ?? { ok: false, error: 'ENGINE_EMPTY_RESPONSE' });
  } catch (error) {
    return res.status(502).json({ ok: false, error: 'ENGINE_UNREACHABLE', detail: String(error?.message || error) });
  }
}

router.get('/nearby/engine/dashboard', staffGate, (req, res) => proxy(res, '/api/v1/dashboard'));
router.get('/nearby/engine/sources', staffGate, (req, res) => proxy(res, '/api/v1/sources'));
router.get('/nearby/engine/signals', staffGate, (req, res) => {
  const status = typeof req.query.status === 'string' && req.query.status ? `?status=${encodeURIComponent(req.query.status)}` : '';
  return proxy(res, `/api/v1/signals${status}`);
});
router.get('/nearby/engine/alerts', staffGate, (req, res) => proxy(res, '/api/v1/alerts'));
router.get('/nearby/engine/audit', staffGate, (req, res) => proxy(res, '/api/v1/audit'));
router.post('/nearby/engine/signals/:id/review', staffGate, async (req, res) => {
  const decision = req.body?.decision === 'approve' ? 'approve' : req.body?.decision === 'reject' ? 'reject' : null;
  if (!decision) return res.status(400).json({ ok: false, error: 'DECISION_REQUIRED', detail: 'Body must carry decision: "approve" | "reject".' });
  return proxy(res, `/api/v1/signals/${encodeURIComponent(req.params.id)}/review`, {
    method: 'POST',
    body: { decision, note: typeof req.body?.note === 'string' ? req.body.note : undefined, actor: actorOf(req) },
  });
});

export default router;
