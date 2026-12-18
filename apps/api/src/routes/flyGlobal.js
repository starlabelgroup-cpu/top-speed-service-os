// ─── FLY Global / TeleFly routes (PT-376) ────────────────────────────────
// Staff-gated extension of the PT-375 FLY module. Per-route gate arrays
// ONLY — this router mounts at the shared /api/v1 prefix, so an
// unscoped router.use auth would wall every router mounted after it
// (house rule). Every route here is staff-only: there is NO public
// endpoint in this slice (a public FlyTransmitter surface is the Owner's
// decision, PT-376 flag F6). Messages created here are SIMULATED
// records — the service contains no provider call and nothing is sent.
import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import {
  createFlyRecord,
  createFlySignal,
  flyFrequency,
  flyGlobalOverview,
  flyGlobalRateCard,
  flyGlobalRegistry,
  latestFlyConsent,
  listFlyConsent,
  listFlyMessages,
  listFlyRecords,
  listFlySignals,
  recordFlyConsent,
  simulateFlyMessage,
} from '../services/flyGlobal.js';
import { FLY_ZONES, TELEFLY_CHANNELS } from '../data/flyFrequency.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function handleServiceError(error, res, next) {
  if (error?.status) {
    return res.status(error.status).json({
      error: error.message,
      ...(error.code ? { code: error.code } : {}),
      ...(error.validation ? { validation: error.validation } : {}),
    });
  }
  return next(error);
}

function fail(status, code, message) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

function actorIdOf(req) {
  const id = req.user?.id;
  return id && UUID_RE.test(id) ? id : null;
}

const signalCreateSchema = z.object({
  title: z.string().trim().min(1).max(200),
  category: z.string().trim().min(1).max(60),
  channelId: z.number().int().positive().optional().nullable(),
  market: z.string().trim().min(1).max(100),
  zone: z.enum(FLY_ZONES).optional(),
  detail: z.string().trim().max(4000).optional().nullable(),
  expiresAt: z.string().trim().max(40).optional().nullable(),
});

const consentCreateSchema = z.object({
  contact: z.string().trim().min(1).max(200),
  channel: z.enum(TELEFLY_CHANNELS),
  allowed: z.boolean(),
  purpose: z.enum(['service', 'promotional']).optional().nullable(),
  source: z.string().trim().max(200).optional().nullable(),
});

const messageCreateSchema = z.object({
  contact: z.string().trim().min(1).max(200),
  channel: z.enum(TELEFLY_CHANNELS),
  body: z.string().min(1).max(2000),
});

const recordCreateSchema = z.object({
  kind: z.enum(['LEAD', 'PUBLISHER', 'BOOKING']),
  name: z.string().trim().min(1).max(200),
  detail: z.string().trim().max(4000).optional().nullable(),
  market: z.string().trim().max(100).optional().nullable(),
});

// ─── Overview ───────────────────────────────────────────────────────

router.get('/fly/global-overview', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await flyGlobalOverview() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Signals ────────────────────────────────────────────────────────

router.get('/fly/signals', ...staffGate, async (req, res, next) => {
  try {
    const filters = {};
    if (typeof req.query.market === 'string' && req.query.market) filters.market = req.query.market;
    if (req.query.channelId != null && req.query.channelId !== '') {
      const parsed = Number.parseInt(req.query.channelId, 10);
      if (Number.isInteger(parsed)) filters.channelId = parsed;
    }
    res.json({ data: await listFlySignals(filters) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/fly/signals', ...staffGate, async (req, res, next) => {
  try {
    const parsed = signalCreateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_SIGNAL', 'Invalid FLY signal');
    const result = await createFlySignal(parsed.data, actorIdOf(req));
    return res.status(201).json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Consent evidence ───────────────────────────────────────────────

router.get('/fly/consent', ...staffGate, async (req, res, next) => {
  try {
    const filters = {};
    if (typeof req.query.contact === 'string' && req.query.contact) filters.contact = req.query.contact;
    if (typeof req.query.channel === 'string' && req.query.channel) filters.channel = req.query.channel;
    res.json({ data: await listFlyConsent(filters) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/fly/consent', ...staffGate, async (req, res, next) => {
  try {
    const parsed = consentCreateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_CONSENT', 'Invalid consent record');
    const result = await recordFlyConsent(parsed.data, actorIdOf(req));
    return res.status(201).json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/fly/consent/latest', ...staffGate, async (req, res, next) => {
  try {
    const contact = typeof req.query.contact === 'string' ? req.query.contact : '';
    const channel = typeof req.query.channel === 'string' ? req.query.channel : '';
    if (!contact || !TELEFLY_CHANNELS.includes(channel)) {
      throw fail(400, 'INVALID_CONSENT_QUERY', 'contact and a valid channel are required');
    }
    res.json({ data: await latestFlyConsent(contact, channel) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Simulated messages (sandbox — nothing is sent) ─────────────────

router.get('/fly/messages', ...staffGate, async (req, res, next) => {
  try {
    const filters = {};
    if (typeof req.query.contact === 'string' && req.query.contact) filters.contact = req.query.contact;
    if (typeof req.query.channel === 'string' && req.query.channel) filters.channel = req.query.channel;
    res.json({ data: await listFlyMessages(filters) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/fly/messages', ...staffGate, async (req, res, next) => {
  try {
    const parsed = messageCreateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_MESSAGE', 'Invalid message');
    const result = await simulateFlyMessage(parsed.data, actorIdOf(req));
    return res.status(201).json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Network records ────────────────────────────────────────────────

router.get('/fly/records', ...staffGate, async (req, res, next) => {
  try {
    const filters = {};
    if (['LEAD', 'PUBLISHER', 'BOOKING'].includes(req.query.kind)) filters.kind = req.query.kind;
    res.json({ data: await listFlyRecords(filters) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/fly/records', ...staffGate, async (req, res, next) => {
  try {
    const parsed = recordCreateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_RECORD', 'Invalid FLY network record');
    const result = await createFlyRecord(parsed.data, actorIdOf(req));
    return res.status(201).json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Global data ────────────────────────────────────────────────────

router.get('/fly/frequency', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: flyFrequency() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/fly/global-registry', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: flyGlobalRegistry() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/fly/global-rate-card', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: flyGlobalRateCard() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

export default router;
