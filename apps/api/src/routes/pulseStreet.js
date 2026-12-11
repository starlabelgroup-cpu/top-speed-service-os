// ─── PulseStreet routes (PT-423) ────────────────────────────────────
// Base delivery network + Enterprise v2 layer, one router. Per-route
// gate arrays ONLY — this router mounts at the shared /api/v1 prefix,
// so an unscoped router.use auth would wall every router mounted
// after it (house rule). Staff endpoints use the staff gate; the
// device feed / play-event endpoints authenticate by PulsePassport
// device secret; the /go scan-link redirect is public by design (it
// records a click and redirects — clicks are never verified bookings).
import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import {
  PULSE_CHANNELS,
  createPulseCampaign,
  createPulseDevice,
  createPulseLink,
  createPulseRevenue,
  deletePulseCampaign,
  deletePulseDevice,
  deletePulseLink,
  deviceForSecret,
  getPulseCampaign,
  listPulseCampaigns,
  listPulseDevices,
  pulseConsole,
  pulseFeed,
  pulseMarket,
  pulseStudio,
  recordPulseConversion,
  recordPulsePlay,
  resolvePulseLink,
  rotatePulseDeviceSecret,
  setPulseCampaignStatus,
  updatePulseCampaign,
  updatePulseDevice,
} from '../services/pulseStreet.js';
import {
  createEntRecord,
  entConsole,
  entDashboard,
  listEntRecords,
  recordEntEvent,
  reserveEntInventory,
} from '../services/pulseStreetEnterprise.js';
import { pulseStreetRepo } from '../db/pulseStreetRepo.js';
import {
  completeReferral,
  createProspect,
  createReferral,
  listProspects,
  partnershipConsole,
  protectionCheck,
  scoreProspect,
  setProspectProtection,
  transitionProspect,
} from '../services/pulseStreetPartnership.js';
import { capacityDecision, deploymentPlan, equipmentSimulator, revenueSimulator, superConsole, workedExample } from '../services/pulseStreetSuper.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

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

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function actorIdOf(req) {
  const id = req.user?.id;
  return id && UUID_RE.test(id) ? id : null;
}

const campaignSchema = z.object({
  headline: z.string().min(1).max(200),
  body: z.string().max(2000).optional().nullable(),
  destination: z.string().min(1).max(2000),
  mediaUrl: z.string().max(2000).optional().nullable(),
  mediaType: z.string().max(40).optional().nullable(),
  channels: z.array(z.string().max(40)).min(1).max(14),
  city: z.string().max(200).optional().nullable(),
  weather: z.string().max(60).optional().nullable(),
  hours: z.array(z.number().int().min(0).max(23)).max(24).optional().nullable(),
  priority: z.number().int().min(0).max(1000000).optional(),
  category: z.string().max(120).optional().nullable(),
  previousId: z.string().max(120).optional().nullable(),
  status: z.enum(['DRAFT', 'ACTIVE', 'PAUSED']).optional(),
});

const campaignPatchSchema = campaignSchema.partial();

const deviceSchema = z.object({
  name: z.string().max(200).optional().nullable(),
  channel: z.string().max(40),
  city: z.string().max(200).optional().nullable(),
  timezone: z.string().max(80).optional().nullable(),
  weather: z.string().max(60).optional().nullable(),
  blocked: z.array(z.string().max(120)).max(50).optional(),
});

const devicePatchSchema = z.object({
  name: z.string().max(200).optional().nullable(),
  channel: z.string().max(40).optional(),
  city: z.string().max(200).optional().nullable(),
  timezone: z.string().max(80).optional().nullable(),
  weather: z.string().max(60).optional().nullable(),
  blocked: z.array(z.string().max(120)).max(50).optional(),
  status: z.enum(['ACTIVE', 'PAUSED']).optional(),
});

const linkSchema = z.object({
  channel: z.string().max(40),
  destination: z.string().min(1).max(2000),
  campaignId: z.string().max(120).optional().nullable(),
  deviceId: z.string().max(120).optional().nullable(),
});

const statusSchema = z.object({ status: z.enum(['DRAFT', 'ACTIVE', 'PAUSED']) });

const studioSchema = z.object({
  business: z.string().min(1).max(200),
  offer: z.string().min(1).max(2000),
});

const revenueSchema = z.object({
  cents: z.number().int(),
  bps: z.number().int(),
  campaignId: z.string().max(120).optional().nullable(),
  note: z.string().max(1000).optional().nullable(),
});

const conversionSchema = z.object({
  id: z.string().min(1).max(128),
  campaign: z.string().min(1).max(120),
});

const playSchema = z.object({
  id: z.string().min(1).max(128),
  campaign: z.string().min(1).max(120),
  type: z.literal('play'),
});

// ─── Console + channels ─────────────────────────────────────────────

router.get('/pulsestreet/console', ...staffGate, async (req, res, next) => {
  try {
    const [base, enterprise] = await Promise.all([pulseConsole(), entConsole()]);
    res.json({ data: { base, enterprise } });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/pulsestreet/channels', ...staffGate, async (req, res) => {
  res.json({ data: { channels: PULSE_CHANNELS } });
});

// ─── Campaigns ──────────────────────────────────────────────────────

router.get('/pulsestreet/campaigns', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await listPulseCampaigns() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/pulsestreet/campaigns', ...staffGate, async (req, res, next) => {
  try {
    const parsed = campaignSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_CAMPAIGN', 'Invalid PulseStreet campaign');
    const result = await createPulseCampaign(parsed.data, actorIdOf(req));
    return res.status(201).json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/pulsestreet/campaigns/:id', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await getPulseCampaign(req.params.id) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.patch('/pulsestreet/campaigns/:id', ...staffGate, async (req, res, next) => {
  try {
    const parsed = campaignPatchSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_CAMPAIGN', 'Invalid PulseStreet campaign');
    const result = await updatePulseCampaign(req.params.id, parsed.data);
    return res.json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/pulsestreet/campaigns/:id/status', ...staffGate, async (req, res, next) => {
  try {
    const parsed = statusSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_STATUS', 'Invalid campaign status');
    const result = await setPulseCampaignStatus(req.params.id, parsed.data.status);
    return res.json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.delete('/pulsestreet/campaigns/:id', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await deletePulseCampaign(req.params.id) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Devices (PulsePassport) ────────────────────────────────────────

router.get('/pulsestreet/devices', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await listPulseDevices() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/pulsestreet/devices', ...staffGate, async (req, res, next) => {
  try {
    const parsed = deviceSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_DEVICE', 'Invalid PulseStreet device');
    const result = await createPulseDevice(parsed.data);
    return res.status(201).json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.patch('/pulsestreet/devices/:id', ...staffGate, async (req, res, next) => {
  try {
    const parsed = devicePatchSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_DEVICE', 'Invalid PulseStreet device');
    const result = await updatePulseDevice(req.params.id, parsed.data);
    return res.json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/pulsestreet/devices/:id/rotate-secret', ...staffGate, async (req, res, next) => {
  try {
    const result = await rotatePulseDeviceSecret(req.params.id);
    return res.json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.delete('/pulsestreet/devices/:id', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await deletePulseDevice(req.params.id) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Scan links ─────────────────────────────────────────────────────

router.post('/pulsestreet/links', ...staffGate, async (req, res, next) => {
  try {
    const parsed = linkSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_LINK', 'Invalid PulseStreet link');
    const result = await createPulseLink(parsed.data);
    return res.status(201).json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.delete('/pulsestreet/links/:id', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await deletePulseLink(req.params.id) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Studio / Revenue / Conversions / Market ────────────────────────

router.post('/pulsestreet/studio', ...staffGate, async (req, res, next) => {
  try {
    const parsed = studioSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_STUDIO', 'Invalid studio request');
    return res.json({ data: pulseStudio(parsed.data.business, parsed.data.offer) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/pulsestreet/revenue', ...staffGate, async (req, res, next) => {
  try {
    const parsed = revenueSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_MONEY', 'Invalid money');
    const result = await createPulseRevenue(parsed.data);
    return res.status(201).json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/pulsestreet/conversions', ...staffGate, async (req, res, next) => {
  try {
    const parsed = conversionSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_CONVERSION', 'Invalid conversion');
    const result = await recordPulseConversion(parsed.data);
    return res.json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/pulsestreet/market', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await pulseMarket() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Enterprise v2 layer ────────────────────────────────────────────

router.get('/pulsestreet/ent/schema', ...staffGate, async (req, res, next) => {
  try {
    const data = await entConsole();
    return res.json({ data: { schemas: data.schemas, divisions: data.divisions, notes: data.notes } });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/pulsestreet/ent/dashboard', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await entConsole() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/pulsestreet/ent/records/:kind', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await listEntRecords(req.params.kind) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/pulsestreet/ent/records/:kind', ...staffGate, async (req, res, next) => {
  try {
    const result = await createEntRecord(req.params.kind, req.body || {});
    return res.status(201).json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/pulsestreet/ent/reserve', ...staffGate, async (req, res, next) => {
  try {
    const result = await reserveEntInventory(req.body || {});
    return res.status(201).json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/pulsestreet/ent/event', ...staffGate, async (req, res, next) => {
  try {
    const result = await recordEntEvent(req.body || {});
    return res.json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/pulsestreet/ent/analytics', ...staffGate, async (req, res, next) => {
  try {
    const dashboard = await entDashboard();
    return res.json({ data: { analytics: dashboard.analytics, scoreNote: dashboard.notes.score } });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});


// ─── Partnership Playbook layer (PT-439) ────────────────────────────
// PROPOSED planning material; staff-gated; no outreach, no payments
// (NOT_CONNECTED), bookings stay in Book OS.

const prospectSchema = z.object({
  name: z.string().min(1).max(200),
  category: z.string().min(1).max(120),
  address: z.string().max(400).optional().nullable(),
  owner: z.string().max(200).optional().nullable(),
  contact: z.string().max(200).optional().nullable(),
  trafficEstimate: z.string().max(120).optional().nullable(),
  tvs: z.number().int().min(0).max(10000).optional().nullable(),
  counterSpace: z.string().max(200).optional().nullable(),
  inventory: z.string().max(400).optional().nullable(),
  territory: z.string().max(20).optional().nullable(),
  blocked: z.array(z.string().max(120)).max(50).optional(),
  scores: z.record(z.string(), z.number().int().min(0).max(10)).optional().nullable(),
});

router.get('/pulsestreet/partnership', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await partnershipConsole(pulseStreetRepo) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/pulsestreet/partnership/prospects', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await listProspects(pulseStreetRepo) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/pulsestreet/partnership/prospects', ...staffGate, async (req, res, next) => {
  try {
    const parsed = prospectSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_PROSPECT', 'Invalid prospect');
    const result = await createProspect(pulseStreetRepo, parsed.data, actorIdOf(req));
    return res.status(201).json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/pulsestreet/partnership/prospects/:id/status', ...staffGate, async (req, res, next) => {
  try {
    const to = String(req.body?.to || '');
    res.json({ data: await transitionProspect(pulseStreetRepo, req.params.id, to, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/pulsestreet/partnership/prospects/:id/protect', ...staffGate, async (req, res, next) => {
  try {
    const campaigns = await pulseStreetRepo.listCampaigns();
    res.json({ data: await setProspectProtection(pulseStreetRepo, req.params.id, req.body?.blocked, campaigns) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/pulsestreet/partnership/protection-check', ...staffGate, async (req, res) => {
  res.json({ data: protectionCheck(req.body || {}) });
});

router.post('/pulsestreet/partnership/score', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: scoreProspect(req.body?.scores || req.body || {}) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/pulsestreet/partnership/referrals', ...staffGate, async (req, res, next) => {
  try {
    const result = await createReferral(pulseStreetRepo, req.body || {});
    return res.status(201).json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/pulsestreet/partnership/referrals/:id/complete', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await completeReferral(pulseStreetRepo, req.params.id, req.body || {}) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Device feed + play events (PulsePassport secret) ───────────────

async function deviceGate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const secret = header.replace(/^Bearer\s+/i, '');
    const device = await deviceForSecret(secret);
    if (!device) return res.status(401).json({ error: 'Device authorization required' });
    req.pulseDevice = device;
    return next();
  } catch (error) {
    return next(error);
  }
}

// ─── Enterprise SUPER PLATFORM (PT-446) ─────────────────────────────
router.get('/pulsestreet/super', ...staffGate, async (req, res) => { res.json({ data: { ...superConsole(), workedExample: workedExample() } }); });
router.post('/pulsestreet/super/capacity', ...staffGate, async (req, res, next) => { try { res.json({ data: capacityDecision(req.body || {}) }); } catch (e) { handleServiceError(e, res, next); } });
router.post('/pulsestreet/super/revenue-simulator', ...staffGate, async (req, res, next) => { try { res.json({ data: revenueSimulator(req.body || {}) }); } catch (e) { handleServiceError(e, res, next); } });
router.post('/pulsestreet/super/equipment-simulator', ...staffGate, async (req, res, next) => { try { res.json({ data: equipmentSimulator(req.body || {}) }); } catch (e) { handleServiceError(e, res, next); } });
router.post('/pulsestreet/super/deployment-plan', ...staffGate, async (req, res, next) => { try { res.json({ data: deploymentPlan(req.body || {}) }); } catch (e) { handleServiceError(e, res, next); } });

router.get('/pulsestreet/feed', deviceGate, async (req, res, next) => {
  try {
    res.json(await pulseFeed(req.pulseDevice));
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/pulsestreet/event', deviceGate, async (req, res, next) => {
  try {
    const parsed = playSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_EVENT', 'Invalid event');
    const result = await recordPulsePlay(req.pulseDevice, parsed.data);
    return res.json(result);
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Public scan-link redirect ──────────────────────────────────────

router.get('/pulsestreet/go/:id', async (req, res, next) => {
  try {
    const resolved = await resolvePulseLink(req.params.id);
    if (!resolved) return res.status(404).json({ error: 'Link not found' });
    return res.redirect(302, resolved.location);
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

export default router;
