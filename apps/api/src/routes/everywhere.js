// ─── Top Speed Everywhere routes (PT-395) ──────────────────────────
// Staff-gated network workspace (partners, moderated records, points
// ledger, channels, simulator) plus the three public Pulse reads:
// discovery (published public kinds only), PulseReserve (real open
// windows only) and the PulseStreet source redirect. Per-route gate
// arrays ONLY — this router mounts at the shared /api/v1 prefix, so
// an unscoped router.use auth would wall every router mounted after
// it (house rule).
import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import {
  awardPoints,
  campaignSimulator,
  cancelRecord,
  createPartner,
  createRecord,
  discover,
  eventSummary,
  everywhereChannels,
  everywhereConsole,
  listPartners,
  listRecords,
  pointsBalance,
  pulseReserveAvailability,
  pulseStreetTarget,
  recordEvent,
  recordStreetClick,
  reviewPartner,
  reviewRecord,
} from '../services/everywhere.js';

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

const partnerCreateSchema = z.object({
  name: z.string().trim().min(1).max(200),
  type: z.string().trim().min(1).max(40),
  contactEmail: z.string().trim().max(200).optional().nullable(),
  city: z.string().trim().max(200).optional().nullable(),
  destinationPath: z.string().trim().max(500).optional(),
  isDemo: z.boolean().optional(),
});

const partnerReviewSchema = z.object({
  status: z.string().trim().min(1).max(40),
  note: z.string().trim().max(1000).optional(),
});

const recordCreateSchema = z.object({
  kind: z.string().trim().min(1).max(60),
  partnerId: z.string().trim().min(1).max(64),
  city: z.string().trim().min(1).max(200),
  category: z.string().trim().min(1).max(200),
  title: z.string().trim().min(1).max(200),
  data: z.record(z.string(), z.unknown()).optional(),
});

const recordReviewSchema = z.object({
  state: z.string().trim().min(1).max(40),
  note: z.string().trim().max(1000).optional(),
});

const pointsAwardSchema = z.object({
  partnerId: z.string().trim().min(1).max(64),
  points: z.number().int(),
  reference: z.string().trim().min(1).max(200),
  reason: z.string().trim().max(500).optional(),
});

const eventSchema = z.object({
  kind: z.string().trim().min(1).max(40),
  source: z.string().trim().min(1).max(200),
  recordId: z.string().trim().max(64).optional().nullable(),
});

const simulatorSchema = z.object({
  budget: z.number().min(0).max(1000000).optional(),
  cpm: z.number().min(0).max(1000).optional(),
  ctrPct: z.number().min(0).max(100).optional(),
  conversionPct: z.number().min(0).max(100).optional(),
});

// ─── Console ───────────────────────────────────────────────────────

router.get('/everywhere/console', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await everywhereConsole() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Partners ──────────────────────────────────────────────────────

router.get('/everywhere/partners', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await listPartners() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/everywhere/partners', ...staffGate, async (req, res, next) => {
  try {
    const parsed = partnerCreateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_PARTNER', 'Invalid partner');
    return res.status(201).json({ data: await createPartner(parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/everywhere/partners/:id/review', ...staffGate, async (req, res, next) => {
  try {
    const parsed = partnerReviewSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_REVIEW', 'Invalid partner review');
    res.json({ data: await reviewPartner(req.params.id, parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Records ───────────────────────────────────────────────────────

router.get('/everywhere/records', ...staffGate, async (req, res, next) => {
  try {
    const filters = {
      kind: typeof req.query.kind === 'string' ? req.query.kind : null,
      state: typeof req.query.state === 'string' ? req.query.state : null,
      partnerId: typeof req.query.partnerId === 'string' ? req.query.partnerId : null,
    };
    res.json({ data: await listRecords(filters) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/everywhere/records', ...staffGate, async (req, res, next) => {
  try {
    const parsed = recordCreateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_RECORD', 'Invalid record');
    return res.status(201).json({ data: await createRecord(parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/everywhere/records/:id/review', ...staffGate, async (req, res, next) => {
  try {
    const parsed = recordReviewSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_REVIEW', 'Invalid record review');
    res.json({ data: await reviewRecord(req.params.id, parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/everywhere/records/:id/cancel', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await cancelRecord(req.params.id, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Points ledger ─────────────────────────────────────────────────

router.post('/everywhere/points/award', ...staffGate, async (req, res, next) => {
  try {
    const parsed = pointsAwardSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_AWARD', 'Invalid points award');
    res.json({ data: await awardPoints(parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/everywhere/points/:partnerId', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await pointsBalance(req.params.partnerId) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Events ────────────────────────────────────────────────────────

router.get('/everywhere/events/summary', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await eventSummary() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// Public beacon (app.py's /api/events): visit / click / served counts
// by source code. Counts only — no personal data is accepted or kept.
router.post('/everywhere/events', async (req, res, next) => {
  try {
    const parsed = eventSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_EVENT', 'Invalid event');
    return res.status(201).json({ data: await recordEvent(parsed.data) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Channels + simulator ──────────────────────────────────────────

router.get('/everywhere/channels', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await everywhereChannels() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/everywhere/simulator', ...staffGate, async (req, res, next) => {
  try {
    const parsed = simulatorSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_SIMULATOR', 'Invalid simulator inputs');
    res.json({ data: campaignSimulator(parsed.data) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Public Pulse reads ────────────────────────────────────────────

// PulseMap discovery: published PUBLIC kinds only (the starter's
// /api/network/discover), labelled when the kind is advertising.
router.get('/everywhere/discover', async (req, res, next) => {
  try {
    res.json({
      data: await discover({
        kind: typeof req.query.kind === 'string' ? req.query.kind : 'offer',
        city: typeof req.query.city === 'string' ? req.query.city : '',
        category: typeof req.query.category === 'string' ? req.query.category : '',
      }),
    });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// PulseReserve: real open Book OS windows only, and only while a
// PulseReserve placement is published.
router.get('/everywhere/reserve', async (req, res, next) => {
  try {
    res.json({ data: await pulseReserveAvailability() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// PulseStreet: QR / share-link destination for a partner source
// code. Unknown or unapproved codes 404 — a printed code must never
// resolve for a partner the business has not approved.
router.get('/everywhere/go/:code', async (req, res, next) => {
  try {
    const resolved = await pulseStreetTarget(req.params.code);
    if (!resolved) return res.status(404).json({ error: 'Unknown source code' });
    await recordStreetClick(req.params.code);
    return res.redirect(302, resolved.target);
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

export default router;
