// ─── Ad Network routes (PT-371) ──────────────────────────────────────────
// Staff-gated paid network-campaign module. Per-route gate arrays ONLY —
// this router mounts at the shared /api/v1 prefix, so an unscoped
// router.use auth would wall every router mounted after it (house rule).
// Approval is OWNER only and the approver identity comes from the
// SESSION (req.user.id), never the request body (adoption R2).
import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { ROLES, STAFF_ROLES } from '../config/security.js';
import {
  AD_NETWORK_CHANNELS,
  AD_NETWORK_EVENT_TYPES,
  adNetworkConsole,
  createAdNetworkCampaign,
  decideApproval,
  getAdNetworkCampaign,
  ingestConversionEvent,
  performanceFor,
  publishCampaign,
  submitForApproval,
  validateAdNetworkCampaignById,
} from '../services/adNetwork.js';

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
  return handleServiceError(error, res, next);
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
  name: z.string().trim().min(3).max(120),
  advertiser: z.string().trim().min(1).max(120).default('top_speed_appliance'),
  objective: z.string().trim().min(1).max(120).default('BOOKINGS'),
  currency: z.string().trim().min(3).max(3).default('USD'),
  totalBudgetCents: z.number().int().positive().default(100000),
  reserveCents: z.number().int().nonnegative().default(5000),
  durationDays: z.number().int().min(1).max(90).default(30),
  serviceAreaSource: z.string().trim().min(1).max(120).default('service_os'),
  serviceZipCodes: z.array(z.string().regex(/^[0-9]{5}$/)).default([]),
  landingPage: z.string().trim().min(1).max(500).default('/appliance-repair'),
  primaryEvent: z.string().trim().min(1).max(120).default('BOOKING_CONFIRMED'),
  channelBudgets: z.array(z.object({
    channel: z.enum(AD_NETWORK_CHANNELS),
    budgetCents: z.number().int().nonnegative(),
    enabled: z.boolean().default(true),
  })).min(1),
});

const approvalDecisionSchema = z.object({
  decision: z.enum(['approve', 'reject']),
  note: z.string().trim().max(1000).optional(),
});

const eventSchema = z.object({
  campaignId: z.string().min(1),
  eventType: z.enum(AD_NETWORK_EVENT_TYPES),
  eventKey: z.string().min(8).max(160),
  channel: z.string().optional(),
  clickId: z.string().optional(),
  leadId: z.string().optional(),
  bookingId: z.string().optional(),
  serviceJobId: z.string().optional(),
  bookingReference: z.string().optional(),
  occurredAt: z.string().datetime().optional(),
  consentGranted: z.boolean(),
  metadata: z.record(z.unknown()).optional(),
});

router.get('/ad-network/console', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await adNetworkConsole() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/ad-network/campaigns', ...staffGate, async (req, res, next) => {
  try {
    const parsed = campaignCreateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_CAMPAIGN', 'Invalid Ad Network campaign');
    const { campaign, validation } = await createAdNetworkCampaign(parsed.data, actorIdOf(req));
    return res.status(201).json({ data: { campaign, validation } });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/ad-network/campaigns/:id', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await getAdNetworkCampaign(req.params.id) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/ad-network/campaigns/:id/validate', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await validateAdNetworkCampaignById(req.params.id) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/ad-network/campaigns/:id/submit-approval', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await submitForApproval(req.params.id) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/ad-network/campaigns/:id/approve', ...ownerGate, async (req, res, next) => {
  try {
    const parsed = approvalDecisionSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_APPROVAL', 'Invalid approval decision');
    // Approver identity comes from the authenticated session — never the body.
    const approverId = req.user?.id ? String(req.user.id) : null;
    const result = await decideApproval(req.params.id, {
      decision: parsed.data.decision,
      approverId,
      note: parsed.data.note ?? null,
    });
    return res.json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/ad-network/campaigns/:id/publish', ...staffGate, async (req, res, next) => {
  try {
    const result = await publishCampaign(req.params.id);
    return res.status(202).json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/ad-network/events', ...staffGate, async (req, res, next) => {
  try {
    const parsed = eventSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_EVENT', 'Invalid conversion event');
    const result = await ingestConversionEvent(parsed.data);
    return res.status(result.duplicate ? 200 : 201).json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/ad-network/campaigns/:id/performance', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await performanceFor(req.params.id) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

export default router;
