// ─── FLY Network routes (PT-375) ─────────────────────────────────────────
// Staff-gated owned-network serving layer. Per-route gate arrays ONLY —
// this router mounts at the shared /api/v1 prefix, so an unscoped
// router.use auth would wall every router mounted after it (house rule).
// Approval/rejection and real-placement activation are OWNER only, and
// the decider identity comes from the SESSION (req.user.id), never the
// request body. The serve / impression / click endpoints are PUBLIC by
// design: they are keyed by the placement key and the HMAC-signed serve
// token, and every event they record is billable: false.
import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { ROLES, STAFF_ROLES } from '../config/security.js';
import {
  activateFlyCampaign,
  activateFlyPlacement,
  createFlyCampaign,
  createFlyPlacement,
  decideFlyCampaign,
  flyConsole,
  flyRateCard,
  flyRegistry,
  getFlyCampaign,
  listFlyLedger,
  listFlyPlacements,
  pauseFlyCampaign,
  pauseFlyPlacement,
  recordFlyClick,
  recordFlyImpression,
  reconcileFlyCampaign,
  resumeFlyCampaign,
  serveFly,
  submitFlyCampaign,
} from '../services/fly.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];
const ownerGate = [authenticate, requireCompany, requireRole(ROLES.COMPANY_OWNER, ROLES.PLATFORM_ADMIN)];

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

const campaignCreateSchema = z.object({
  title: z.string().trim().min(1).max(200),
  market: z.string().trim().min(1).max(100),
  target: z.number().int().min(1).max(1000000),
  budgetCents: z.number().int().min(1).max(10000000),
  cpmCents: z.number().int().positive().max(1000000).default(500),
  durationDays: z.number().int().min(1).max(365).default(7),
  creative: z.record(z.unknown()).optional().nullable(),
  notes: z.string().trim().max(4000).optional().nullable(),
});

const placementCreateSchema = z.object({
  name: z.string().trim().min(1).max(200),
  surface: z.string().trim().min(1).max(300),
  format: z.string().trim().min(1).max(60).default('card'),
});

const decisionSchema = z.object({
  note: z.string().trim().max(1000).optional(),
});

const serveSchema = z.object({
  placementKey: z.string().min(1).max(200),
  market: z.string().trim().min(1).max(100),
});

const eventSchema = z.object({
  campaignId: z.string().min(1).max(120),
  nonce: z.string().min(1).max(120),
  token: z.string().min(1).max(200),
});

// ─── Console ────────────────────────────────────────────────────────

router.get('/fly/console', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await flyConsole() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Campaigns ──────────────────────────────────────────────────────

router.post('/fly/campaigns', ...staffGate, async (req, res, next) => {
  try {
    const parsed = campaignCreateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_CAMPAIGN', 'Invalid FLY campaign');
    const { campaign, validation } = await createFlyCampaign(parsed.data, actorIdOf(req));
    return res.status(201).json({ data: { campaign, validation } });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/fly/campaigns/:id', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await getFlyCampaign(req.params.id) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/fly/campaigns/:id/submit', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await submitFlyCampaign(req.params.id) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/fly/campaigns/:id/approve', ...ownerGate, async (req, res, next) => {
  try {
    const parsed = decisionSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_DECISION', 'Invalid approval decision');
    // Decider identity comes from the authenticated session — never the body.
    const result = await decideFlyCampaign(req.params.id, {
      decision: 'approve',
      decidedById: actorIdOf(req),
    });
    return res.json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/fly/campaigns/:id/reject', ...ownerGate, async (req, res, next) => {
  try {
    const parsed = decisionSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_DECISION', 'Invalid approval decision');
    const result = await decideFlyCampaign(req.params.id, {
      decision: 'reject',
      decidedById: actorIdOf(req),
    });
    return res.json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/fly/campaigns/:id/activate', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await activateFlyCampaign(req.params.id) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/fly/campaigns/:id/pause', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await pauseFlyCampaign(req.params.id) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/fly/campaigns/:id/resume', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await resumeFlyCampaign(req.params.id) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/fly/campaigns/:id/reconcile', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await reconcileFlyCampaign(req.params.id) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/fly/campaigns/:id/ledger', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await listFlyLedger(req.params.id) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Placements ─────────────────────────────────────────────────────

router.get('/fly/placements', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await listFlyPlacements() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/fly/placements', ...staffGate, async (req, res, next) => {
  try {
    const parsed = placementCreateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_PLACEMENT', 'Invalid FLY placement');
    const result = await createFlyPlacement(parsed.data);
    return res.status(201).json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/fly/placements/:id/activate', ...ownerGate, async (req, res, next) => {
  try {
    res.json({ data: await activateFlyPlacement(req.params.id) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/fly/placements/:id/pause', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await pauseFlyPlacement(req.params.id) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Registry + rate card ───────────────────────────────────────────

router.get('/fly/registry', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: flyRegistry() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/fly/rate-card', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: flyRateCard() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Public serve + measure (placement-keyed, token-signed) ─────────

router.post('/fly/serve', async (req, res, next) => {
  try {
    const parsed = serveSchema.safeParse(req.body || {});
    if (!parsed.success) return res.json({ data: { empty: true } });
    return res.json({ data: await serveFly(parsed.data) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/fly/impression', async (req, res, next) => {
  try {
    const parsed = eventSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_EVENT', 'Invalid impression event');
    return res.json({ data: await recordFlyImpression(parsed.data) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/fly/click', async (req, res, next) => {
  try {
    const parsed = eventSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_EVENT', 'Invalid click event');
    return res.json({ data: await recordFlyClick(parsed.data) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

export default router;
