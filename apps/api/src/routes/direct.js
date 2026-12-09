// ─── Top Speed Direct routes (PT-400) ──────────────────────────────
// Staff-gated simulation-only direct-marketing workspace: contacts
// with channel-specific consent + evidence, campaigns moving
// create → approve → queue → simulate, suppression, and the
// partner / appliance / publication / booking / event records.
// There are NO public routes and NO send route — simulation is the
// only delivery mode (providers NOT_CONNECTED for Direct).
// Per-route gate arrays ONLY — this router mounts at the shared
// /api/v1 prefix, so an unscoped router.use auth would wall every
// router mounted after it (house rule).
import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import {
  approveCampaign,
  createAppliance,
  createBooking,
  createCampaign,
  createContact,
  createEvent,
  createPartner,
  createPublication,
  directConsole,
  listAppliances,
  listAudit,
  listBookings,
  listCampaigns,
  listContacts,
  listEvents,
  listMessages,
  listPartners,
  listPublications,
  listSuppressions,
  queueCampaign,
  simulateMessages,
  suppressContact,
} from '../services/direct.js';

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

const contactCreateSchema = z.object({
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().max(200).optional(),
  sms: z.string().trim().max(32).optional(),
  city: z.string().trim().max(200).optional(),
  emailConsent: z.boolean().optional(),
  smsConsent: z.boolean().optional(),
  evidence: z.string().trim().max(1000).optional(),
});

const suppressSchema = z.object({
  reason: z.string().trim().max(1000).optional(),
});

const campaignCreateSchema = z.object({
  name: z.string().trim().min(1).max(200),
  channel: z.enum(['email', 'sms']),
  subject: z.string().trim().max(200).optional(),
  content: z.string().trim().min(1).max(20000),
  city: z.string().trim().max(200).optional(),
});

const simulateSchema = z.object({
  campaignId: z.string().trim().min(1).max(64).optional(),
});

const partnerCreateSchema = z.object({
  name: z.string().trim().min(1).max(200),
  category: z.string().trim().max(200).optional(),
  restrictions: z.string().trim().max(2000).optional(),
});

const applianceCreateSchema = z.object({
  contactId: z.string().trim().min(1).max(64),
  type: z.string().trim().min(1).max(200),
  brand: z.string().trim().max(200).optional(),
  model: z.string().trim().max(200).optional(),
});

const publicationCreateSchema = z.object({
  title: z.string().trim().min(1).max(200),
  content: z.string().trim().min(1).max(20000),
});

const bookingCreateSchema = z.object({
  contactId: z.string().trim().min(1).max(64),
  service: z.string().trim().min(1).max(200),
});

const eventCreateSchema = z.object({
  type: z.string().trim().min(1).max(200),
  contactId: z.string().trim().max(64).optional(),
  payload: z.record(z.any()).optional(),
});

// ─── Console ───────────────────────────────────────────────────────

router.get('/direct/console', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await directConsole() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/direct/audit', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await listAudit() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/direct/suppressions', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await listSuppressions() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Contacts ──────────────────────────────────────────────────────

router.get('/direct/contacts', ...staffGate, async (req, res, next) => {
  try {
    const filters = { city: typeof req.query.city === 'string' ? req.query.city : null };
    res.json({ data: await listContacts(filters) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/direct/contacts', ...staffGate, async (req, res, next) => {
  try {
    const parsed = contactCreateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_CONTACT', 'Invalid contact');
    return res.status(201).json({ data: await createContact(parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/direct/contacts/:id/suppress', ...staffGate, async (req, res, next) => {
  try {
    const parsed = suppressSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_SUPPRESSION', 'Invalid suppression');
    res.json({ data: await suppressContact(req.params.id, parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Campaigns ─────────────────────────────────────────────────────

router.get('/direct/campaigns', ...staffGate, async (req, res, next) => {
  try {
    const filters = {
      channel: typeof req.query.channel === 'string' ? req.query.channel : null,
      status: typeof req.query.status === 'string' ? req.query.status : null,
    };
    res.json({ data: await listCampaigns(filters) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/direct/campaigns', ...staffGate, async (req, res, next) => {
  try {
    const parsed = campaignCreateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_CAMPAIGN', 'Invalid campaign');
    return res.status(201).json({ data: await createCampaign(parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/direct/campaigns/:id/approve', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await approveCampaign(req.params.id, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/direct/campaigns/:id/queue', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await queueCampaign(req.params.id, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/direct/campaigns/:id/simulate', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await simulateMessages({ campaignId: req.params.id }, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// The starter's global simulate: drain every queued message.
router.post('/direct/simulate', ...staffGate, async (req, res, next) => {
  try {
    const parsed = simulateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_SIMULATE', 'Invalid simulate');
    res.json({ data: await simulateMessages(parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/direct/messages', ...staffGate, async (req, res, next) => {
  try {
    const filters = {
      campaignId: typeof req.query.campaignId === 'string' ? req.query.campaignId : null,
      contactId: typeof req.query.contactId === 'string' ? req.query.contactId : null,
      status: typeof req.query.status === 'string' ? req.query.status : null,
    };
    res.json({ data: await listMessages(filters) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Simple records (partner / appliance / publication / booking / event) ──

router.get('/direct/partners', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await listPartners() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/direct/partners', ...staffGate, async (req, res, next) => {
  try {
    const parsed = partnerCreateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_PARTNER', 'Invalid partner');
    return res.status(201).json({ data: await createPartner(parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/direct/appliances', ...staffGate, async (req, res, next) => {
  try {
    const filters = { contactId: typeof req.query.contactId === 'string' ? req.query.contactId : null };
    res.json({ data: await listAppliances(filters) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/direct/appliances', ...staffGate, async (req, res, next) => {
  try {
    const parsed = applianceCreateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_APPLIANCE', 'Invalid appliance');
    return res.status(201).json({ data: await createAppliance(parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/direct/publications', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await listPublications() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/direct/publications', ...staffGate, async (req, res, next) => {
  try {
    const parsed = publicationCreateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_PUBLICATION', 'Invalid publication');
    return res.status(201).json({ data: await createPublication(parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/direct/bookings', ...staffGate, async (req, res, next) => {
  try {
    const filters = { contactId: typeof req.query.contactId === 'string' ? req.query.contactId : null };
    res.json({ data: await listBookings(filters) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/direct/bookings', ...staffGate, async (req, res, next) => {
  try {
    const parsed = bookingCreateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_BOOKING', 'Invalid booking');
    return res.status(201).json({ data: await createBooking(parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/direct/events', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await listEvents() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/direct/events', ...staffGate, async (req, res, next) => {
  try {
    const parsed = eventCreateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_EVENT', 'Invalid event');
    return res.status(201).json({ data: await createEvent(parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

export default router;
