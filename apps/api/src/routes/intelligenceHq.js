// ─── Top Speed Intelligence 360 / Intelligence HQ routes (PT-401) ───
// The Codex 56 consent-first intelligence layer: two public
// ingestion paths (browser consent + events, origin-checked and
// rate-limited), one trusted server-event path (staff session or
// the INTELLIGENCE_HQ_SERVER_KEY service key), the SDK file, and
// staff-gated dashboard reads. Per-route gate arrays ONLY — this
// router mounts at the shared /api/v1 prefix, so an unscoped
// router.use auth would wall every router mounted after it (house
// rule).
import { timingSafeEqual } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { intelligenceHqRepo } from '../db/intelligenceHqRepo.js';
import { INTELLIGENCE_SDK_JS } from '../data/intelligenceSdk.js';
import {
  bookingErrorAlerts,
  createCustomer,
  customerJourney,
  ingestBrowserEvent,
  ingestServerEvent,
  intelligenceHqConsole,
  listCustomers,
  listProperties,
  overview,
  recentEvents,
  recordConsent,
  registerProperty,
} from '../services/intelligenceHq.js';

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

function actorIdOf(req) {
  const id = req.user?.id;
  return id && UUID_RE.test(id) ? id : null;
}

// ── Server-event gate ──────────────────────────────────────────────
// A trusted server producer forwards events (financial events
// included) with the service key; staff sessions are equally
// accepted. The key is compared in constant time and is never
// logged; when no key is configured, only staff sessions pass.
function serviceKeyOk(req) {
  const expected = process.env.INTELLIGENCE_HQ_SERVER_KEY || '';
  if (!expected) return false;
  const given = req.get('x-intelligence-key') || '';
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function serverGate(req, res, next) {
  if (serviceKeyOk(req)) return next();
  return authenticate(req, res, (err) =>
    err
      ? next(err)
      : requireCompany(req, res, (err2) =>
          err2 ? next(err2) : requireRole(...STAFF_ROLES)(req, res, next),
        ),
  );
}

// ── Public ingestion CORS ──────────────────────────────────────────
// Mirrors the starter: when the request Origin is a registered
// property origin, echo it so the property's own pages can read the
// response. The origin CHECK itself is enforced in the service on
// every public post (403 ORIGIN_DENIED) regardless of CORS.
async function intelligenceCors(req, res, next) {
  try {
    const origin = req.headers.origin;
    if (origin && (await intelligenceHqRepo.findPropertyByOrigin(origin))) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    }
    if (req.method === 'OPTIONS') return res.status(204).end();
    return next();
  } catch (error) {
    return next(error);
  }
}

// The starter caps public bodies at 32 KB.
function publicBodyGuard(req, res, next) {
  const length = Number(req.headers['content-length'] || 0);
  if (length > 32768) {
    return res.status(413).json({ error: 'Too large', code: 'BODY_TOO_LARGE' });
  }
  return next();
}

const clientIp = (req) => req.ip || req.socket?.remoteAddress || 'unknown';

// ── The SDK (public file) ──────────────────────────────────────────
router.get('/intelligence-hq/sdk.js', (req, res) => {
  res
    .type('application/javascript')
    .setHeader('Cache-Control', 'public, max-age=300')
    .send(INTELLIGENCE_SDK_JS);
});

// ── Public ingestion (browser path) ────────────────────────────────
router.post('/intelligence-hq/consent', intelligenceCors, publicBodyGuard, async (req, res, next) => {
  try {
    res.json({ data: await recordConsent(req.body || {}, { origin: req.headers.origin, ip: clientIp(req) }) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/intelligence-hq/events', intelligenceCors, publicBodyGuard, async (req, res, next) => {
  try {
    res.json({ data: await ingestBrowserEvent(req.body || {}, { origin: req.headers.origin, ip: clientIp(req) }) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ── Server events (trusted producers only) ─────────────────────────
router.post('/intelligence-hq/server-events', serverGate, async (req, res, next) => {
  try {
    res.json({ data: await ingestServerEvent(req.body || {}) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ── Staff dashboard ────────────────────────────────────────────────
router.get('/intelligence-hq/console', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await intelligenceHqConsole() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/intelligence-hq/overview', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await overview(Number(req.query.days)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/intelligence-hq/alerts', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await bookingErrorAlerts() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/intelligence-hq/properties', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await listProperties() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

const propertySchema = z.object({
  id: z.string().trim().min(1).max(100),
  name: z.string().trim().min(1).max(200),
  origin: z.string().trim().min(1).max(300),
});

router.post('/intelligence-hq/properties', ...staffGate, async (req, res, next) => {
  try {
    const parsed = propertySchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid property', code: 'INVALID_PROPERTY' });
    }
    res.status(201).json({ data: await registerProperty(parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/intelligence-hq/events', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await recentEvents(req.query.q) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/intelligence-hq/customers', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await listCustomers() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

const customerSchema = z.object({
  label: z.string().trim().min(1).max(100),
});

router.post('/intelligence-hq/customers', ...staffGate, async (req, res, next) => {
  try {
    const parsed = customerSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid label', code: 'INVALID_LABEL' });
    }
    res.status(201).json({ data: await createCustomer(parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/intelligence-hq/journey', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await customerJourney(req.query.customer) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

export default router;
