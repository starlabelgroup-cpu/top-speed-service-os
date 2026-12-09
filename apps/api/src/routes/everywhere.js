// ─── Top Speed Everywhere routes (PT-395) ──────────────────────────
// Staff-gated network workspace (partners, moderated records, points
// ledger, channels, simulator) plus the three public Pulse reads:
// discovery (published public kinds only), PulseReserve (real open
// windows only) and the PulseStreet source redirect. Per-route gate
// arrays ONLY — this router mounts at the shared /api/v1 prefix, so
// an unscoped router.use auth would wall every router mounted after
// it (house rule).
// PT-396 adds Ad Share Part 2: staff campaign / partner-placement
// routes, the staff embed-kit + per-partner results reads, and the
// two public embed endpoints (the embed document and its click
// redirect). Same per-route gating discipline.
import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import {
  awardPoints,
  awardScheduledCredits,
  campaignSimulator,
  cancelRecord,
  checkVerification,
  closeSettlement,
  createAgreement,
  createCampaign,
  createPartner,
  createPlacement,
  createRecord,
  createReferral,
  createVerification,
  deliveryClickTarget,
  discover,
  embedCampaignForPartner,
  embedClickTarget,
  eventSummary,
  everywhereChannels,
  everywhereConsole,
  listAgreements,
  listCampaigns,
  listPartners,
  listPlacements,
  listRecords,
  listReferrals,
  listSettlements,
  listVerifications,
  partnerBySourceCode,
  partnerEmbedKit,
  partnerQrSvg,
  partnerResults,
  partnerStatement,
  placementQrSvg,
  pointsBalance,
  pulseReserveAvailability,
  pulseStreetTarget,
  recordDeliveryEvent,
  recordEmbedClick,
  recordEmbedServed,
  recordEvent,
  recordStreetClick,
  redeemCredits,
  reviewPartner,
  reviewRecord,
  serveEmbedForPartner,
  transitionAgreement,
  transitionCampaign,
  transitionPlacement,
  transitionReferral,
  verifyImpressionToken,
} from '../services/everywhere.js';
import { everywhereRepo } from '../db/everywhereRepo.js';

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
  vertical: z.string().trim().max(10).optional(),
  program: z.string().trim().max(100).optional(),
  referredByPartnerId: z.string().trim().max(64).optional().nullable(),
  excludedCategories: z.object({
    categories: z.array(z.string().trim().max(100)).max(50).optional(),
    partnerIds: z.array(z.string().trim().max(64)).max(50).optional(),
  }).optional(),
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

const campaignCreateSchema = z.object({
  title: z.string().trim().min(1).max(200),
  headline: z.string().trim().min(1).max(200),
  bodyText: z.string().trim().min(1).max(1000),
  ctaText: z.string().trim().min(1).max(60).optional(),
  ctaPath: z.string().trim().max(500).optional(),
  city: z.string().trim().min(1).max(200),
  category: z.string().trim().min(1).max(200),
  isDemo: z.boolean().optional(),
  premium: z.boolean().optional(),
});

const campaignStateSchema = z.object({
  state: z.string().trim().min(1).max(40),
  note: z.string().trim().max(1000).optional(),
});

const placementCreateSchema = z.object({
  campaignId: z.string().trim().min(1).max(64),
  partnerId: z.string().trim().min(1).max(64),
  surfaceType: z.string().trim().min(1).max(40).optional(),
  destinationUrl: z.string().trim().max(500).optional().nullable(),
});

const placementStateSchema = z.object({
  state: z.string().trim().min(1).max(40),
});

const agreementCreateSchema = z.object({
  proposerPartnerId: z.string().trim().min(1).max(64),
  counterpartyPartnerId: z.string().trim().min(1).max(64),
  model: z.string().trim().min(1).max(40),
  terms: z.string().trim().min(1).max(2000),
});

const agreementStateSchema = z.object({
  state: z.string().trim().min(1).max(40),
  note: z.string().trim().max(1000).optional(),
});

const creditAwardSchema = z.object({
  partnerId: z.string().trim().min(1).max(64),
  event: z.string().trim().min(1).max(60),
  reference: z.string().trim().min(1).max(200),
  reason: z.string().trim().max(500).optional(),
});

const creditRedeemSchema = z.object({
  partnerId: z.string().trim().min(1).max(64),
  impressions: z.number().int(),
  reference: z.string().trim().min(1).max(200),
});

const verificationCreateSchema = z.object({
  partnerId: z.string().trim().min(1).max(64),
  method: z.string().trim().min(1).max(40),
  domain: z.string().trim().min(3).max(253),
});

const referralCreateSchema = z.object({
  sourcePartnerId: z.string().trim().min(1).max(64),
  customerLabel: z.string().trim().max(200).optional().nullable(),
});

const referralStateSchema = z.object({
  state: z.string().trim().min(1).max(40),
  bookingRef: z.string().trim().max(60).optional(),
  compensationAmount: z.number().int().optional(),
});

const settlementCloseSchema = z.object({
  partnerId: z.string().trim().min(1).max(64),
  periodLabel: z.string().trim().min(1).max(100),
});

const deliveryEventSchema = z.object({
  token: z.string().trim().min(1).max(2000),
  kind: z.string().trim().min(1).max(10),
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

// ─── Ad Share Part 2: outbound campaigns (staff) ───────────────────

router.get('/everywhere/campaigns', ...staffGate, async (req, res, next) => {
  try {
    const filters = { state: typeof req.query.state === 'string' ? req.query.state : null };
    res.json({ data: await listCampaigns(filters) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/everywhere/campaigns', ...staffGate, async (req, res, next) => {
  try {
    const parsed = campaignCreateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_CAMPAIGN', 'Invalid campaign');
    return res.status(201).json({ data: await createCampaign(parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/everywhere/campaigns/:id/state', ...staffGate, async (req, res, next) => {
  try {
    const parsed = campaignStateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_STATE_CHANGE', 'Invalid campaign state change');
    res.json({ data: await transitionCampaign(req.params.id, parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Ad Share Part 2: partner placements (staff) ───────────────────

router.get('/everywhere/placements', ...staffGate, async (req, res, next) => {
  try {
    const filters = {
      partnerId: typeof req.query.partnerId === 'string' ? req.query.partnerId : null,
      campaignId: typeof req.query.campaignId === 'string' ? req.query.campaignId : null,
      state: typeof req.query.state === 'string' ? req.query.state : null,
    };
    res.json({ data: await listPlacements(filters) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/everywhere/placements', ...staffGate, async (req, res, next) => {
  try {
    const parsed = placementCreateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_PLACEMENT', 'Invalid placement');
    return res.status(201).json({ data: await createPlacement(parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/everywhere/placements/:id/state', ...staffGate, async (req, res, next) => {
  try {
    const parsed = placementStateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_STATE_CHANGE', 'Invalid placement state change');
    res.json({ data: await transitionPlacement(req.params.id, parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Ad Share Part 2: embed kit + per-partner results (staff) ──────

router.get('/everywhere/partners/:id/embed-kit', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await partnerEmbedKit(req.params.id) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/everywhere/partners/:id/results', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await partnerResults(req.params.id) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/everywhere/partners/:id/statement', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await partnerStatement(req.params.id) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Ad Share: credits on the PROPOSED schedule (staff) ────────────

router.post('/everywhere/credits/award-scheduled', ...staffGate, async (req, res, next) => {
  try {
    const parsed = creditAwardSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_CREDIT_AWARD', 'Invalid credit award');
    res.json({ data: await awardScheduledCredits(parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/everywhere/credits/redeem', ...staffGate, async (req, res, next) => {
  try {
    const parsed = creditRedeemSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_REDEMPTION', 'Invalid redemption');
    res.json({ data: await redeemCredits(parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Ad Share Exchange: agreements (staff) ─────────────────────────

router.get('/everywhere/agreements', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await listAgreements({ partnerId: req.query.partnerId, state: req.query.state }) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/everywhere/agreements', ...staffGate, async (req, res, next) => {
  try {
    const parsed = agreementCreateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_AGREEMENT', 'Invalid agreement');
    res.json({ data: await createAgreement(parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/everywhere/agreements/:id/state', ...staffGate, async (req, res, next) => {
  try {
    const parsed = agreementStateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_STATE_CHANGE', 'Invalid agreement state change');
    res.json({ data: await transitionAgreement(req.params.id, parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Ad Share: partner verification (staff) ────────────────────────

router.get('/everywhere/verifications', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await listVerifications({ partnerId: req.query.partnerId }) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/everywhere/verifications', ...staffGate, async (req, res, next) => {
  try {
    const parsed = verificationCreateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_VERIFICATION', 'Invalid verification');
    res.json({ data: await createVerification(parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/everywhere/verifications/:id/check', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await checkVerification(req.params.id, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Ad Share: referral chain + settlements (staff) ───────────────

router.get('/everywhere/referrals', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await listReferrals({ partnerId: req.query.partnerId, state: req.query.state }) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/everywhere/referrals', ...staffGate, async (req, res, next) => {
  try {
    const parsed = referralCreateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_REFERRAL', 'Invalid referral');
    res.json({ data: await createReferral(parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/everywhere/referrals/:id/state', ...staffGate, async (req, res, next) => {
  try {
    const parsed = referralStateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_STATE_CHANGE', 'Invalid referral state change');
    res.json({ data: await transitionReferral(req.params.id, parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/everywhere/settlements', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await listSettlements({ partnerId: req.query.partnerId }) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/everywhere/settlements/close', ...staffGate, async (req, res, next) => {
  try {
    const parsed = settlementCloseSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_SETTLEMENT', 'Invalid settlement');
    res.json({ data: await closeSettlement(parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Ad Share: QR codes (staff downloads) ──────────────────────────

router.get('/everywhere/qr/placement/:id', ...staffGate, async (req, res, next) => {
  try {
    const svg = await placementQrSvg(req.params.id);
    if (req.query.download) res.setHeader('Content-Disposition', `attachment; filename="adshare-placement-${req.params.id}.svg"`);
    res.type('image/svg+xml').send(svg);
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/everywhere/qr/:code', ...staffGate, async (req, res, next) => {
  try {
    const partner = await partnerBySourceCode(req.params.code);
    if (!partner) return res.status(404).json({ error: 'Unknown source code' });
    if (req.query.download) res.setHeader('Content-Disposition', `attachment; filename="adshare-qr-${req.params.code}.svg"`);
    res.type('image/svg+xml').send(partnerQrSvg(req.params.code));
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Ad Share Part 2: the public embed ─────────────────────────────

function escHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const EMBED_PUBLIC_BASE = 'https://top-speed-service-os.vercel.app/api/v1';

// The per-viewer cookie behind the frequency cap. The value is
// only ever stored hashed (the service hashes it); it carries no
// identity.
function viewerKeyOf(req, res) {
  const cookies = String(req.headers.cookie || '');
  const match = /(?:^|;\s*)adshare_vid=([A-Za-z0-9-]{8,64})/.exec(cookies);
  if (match) return match[1];
  const fresh = `v${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
  res.setHeader('Set-Cookie', `adshare_vid=${fresh}; Path=/api/v1/everywhere; Max-Age=31536000; SameSite=None; Secure`);
  return fresh;
}

function emptyStateHtml(res) {
  res.type('html').send(`<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Top Speed Appliance</title>
<style>body{margin:0;background:#0B1B33;color:#F5F7FB;font:14px/1.5 Inter,system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;text-align:center;padding:16px;box-sizing:border-box}.box{max-width:320px}.tag{color:#9DB4D0;font-size:11px;letter-spacing:.08em;text-transform:uppercase}</style></head>
<body><div class="box"><div class="tag">Ad Share</div><p>No Top Speed offer is live here right now.</p><p style="color:#9DB4D0">Check back soon — or book appliance repair any time at topspeedserviceos.com/book.</p></div></body></html>`);
}

// The embed as data (the §6 API/plugin connection form): the same
// serving rule as the HTML document. { serving: false } is the
// honest empty state — never filler.
router.get('/everywhere/embed/:code.json', async (req, res, next) => {
  try {
    const code = String(req.params.code || '');
    const partner = await partnerBySourceCode(code);
    if (!partner) return res.status(404).json({ error: 'Unknown source code' });
    const serving = await serveEmbedForPartner(code, viewerKeyOf(req, res));
    if (!serving) return res.json({ data: { serving: false, sponsored: true, label: 'Sponsored · Ad Share' } });
    if (serving.kind === 'exchange') {
      return res.json({
        data: {
          serving: true, kind: 'exchange', sponsored: true, label: 'Sponsored · Ad Share Exchange',
          title: serving.record.title,
          text: typeof serving.record.data?.text === 'string' ? serving.record.data.text : '',
          ctaText: 'Visit',
          clickUrl: `${EMBED_PUBLIC_BASE}/everywhere/embed/${encodeURIComponent(code)}/click${serving.token ? `?t=${encodeURIComponent(serving.token)}` : ''}`,
          token: serving.token,
          via: partner.name,
        },
      });
    }
    const { campaign } = serving;
    return res.json({
      data: {
        serving: true, kind: 'house', sponsored: true, label: 'Sponsored · Ad Share',
        headline: campaign.headline, bodyText: campaign.bodyText, ctaText: campaign.ctaText,
        city: campaign.city, category: campaign.category, isDemo: campaign.isDemo === true || partner.isDemo === true,
        clickUrl: `${EMBED_PUBLIC_BASE}/everywhere/embed/${encodeURIComponent(code)}/click${serving.token ? `?t=${encodeURIComponent(serving.token)}` : ''}`,
        token: serving.token,
        via: partner.name,
        footer: 'Top Speed Appliance · $99 diagnostic credited toward your repair · Mon–Fri 8am–7pm',
      },
    });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// The hosted embed document for a partner's source code — the
// FlyCast pattern. It serves ONLY an approved live Ad Share
// campaign for that partner, or an Exchange delivery under an
// active agreement (the service's serving rules); a known partner
// with nothing live gets an honest empty state, never filler, and
// an unknown code 404s like the go-route. Every serve issues a
// signed impression delivery (frequency-capped per viewer) and
// the document beacons its view back on the token. Every rendered
// unit carries the Sponsored label.
router.get('/everywhere/embed/:code', async (req, res, next) => {
  try {
    const code = String(req.params.code || '');
    const partner = await partnerBySourceCode(code);
    if (!partner) return res.status(404).json({ error: 'Unknown source code' });
    const serving = await serveEmbedForPartner(code, viewerKeyOf(req, res));
    if (!serving) return emptyStateHtml(res);
    const clickUrl = `${EMBED_PUBLIC_BASE}/everywhere/embed/${encodeURIComponent(code)}/click${serving.token ? `?t=${encodeURIComponent(serving.token)}` : ''}`;
    const beacon = serving.token
      ? `<script>try{fetch('${EMBED_PUBLIC_BASE}/everywhere/embed/event',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:${JSON.stringify(serving.token)},kind:'view'})}).catch(function(){});}catch(e){}</script>`
      : '';
    if (serving.kind === 'exchange') {
      const text = typeof serving.record.data?.text === 'string' ? serving.record.data.text : '';
      res.type('html').send(`<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${escHtml(serving.record.title)}</title>
<style>body{margin:0;background:#060D1D;color:#F5F7FB;font:14px/1.5 Inter,system-ui,sans-serif}.card{max-width:340px;margin:0 auto;padding:16px}.tag{display:inline-block;border:1px solid #1D3A5F;border-radius:999px;padding:1px 8px;font-size:11px;font-weight:700;color:#F5B942}h1{font-size:19px;margin:10px 0 6px}p{color:#C9D6E8;margin:0 0 12px}.cta{display:inline-block;background:#E94E5C;color:#fff;text-decoration:none;font-weight:700;border-radius:10px;padding:10px 16px}.foot{color:#9DB4D0;font-size:12px;margin-top:12px}</style></head>
<body><div class="card"><span class="tag">Sponsored · Ad Share Exchange</span>
<h1>${escHtml(serving.record.title)}</h1>
<p>${escHtml(text)}</p>
<a class="cta" href="${escHtml(clickUrl)}" target="_top" rel="noopener">Visit</a>
<p class="foot">From ${escHtml(serving.owner.name)} · shown by ${escHtml(partner.name)} · Ad Share Exchange</p>
</div>${beacon}</body></html>`);
      return;
    }
    const { campaign } = serving;
    const demo = campaign.isDemo || partner.isDemo;
    res.type('html').send(`<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${escHtml(campaign.headline)} — Top Speed Appliance</title>
<style>body{margin:0;background:#060D1D;color:#F5F7FB;font:14px/1.5 Inter,system-ui,sans-serif}.card{max-width:340px;margin:0 auto;padding:16px}.tag{display:inline-block;border:1px solid #1D3A5F;border-radius:999px;padding:1px 8px;font-size:11px;font-weight:700;color:#F5B942}h1{font-size:19px;margin:10px 0 6px}p{color:#C9D6E8;margin:0 0 12px}.cta{display:inline-block;background:#E94E5C;color:#fff;text-decoration:none;font-weight:700;border-radius:10px;padding:10px 16px}.foot{color:#9DB4D0;font-size:12px;margin-top:12px}</style></head>
<body><div class="card"><span class="tag">Sponsored · Ad Share</span>${demo ? ' <span class="tag">DEMO</span>' : ''}
<h1>${escHtml(campaign.headline)}</h1>
<p>${escHtml(campaign.bodyText)}</p>
<a class="cta" href="${escHtml(clickUrl)}" target="_top" rel="noopener">${escHtml(campaign.ctaText)}</a>
<p class="foot">Top Speed Appliance · via ${escHtml(partner.name)} · $99 diagnostic credited toward your repair · Mon–Fri 8am–7pm</p>
</div>${beacon}</body></html>`);
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// The view/click beacon for signed impression tokens (§17 trust):
// validates the token, then sets the deduplicated flag.
router.post('/everywhere/embed/event', async (req, res, next) => {
  try {
    const parsed = deliveryEventSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_DELIVERY_EVENT', 'Invalid delivery event');
    res.json({ data: await recordDeliveryEvent(parsed.data.token, parsed.data.kind) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// The embed click: with a token, the click is validated against
// its signed delivery (an invalid token is refused, never
// redirected) and deduplicated; without one, the legacy rule
// applies (the partner must be serving a live campaign). Either
// way the customer lands on the destination carrying ?source=
// plus the standard utm set (the booking attribution contract).
router.get('/everywhere/embed/:code/click', async (req, res, next) => {
  try {
    const token = typeof req.query.t === 'string' && req.query.t ? req.query.t : null;
    if (token) {
      const payload = verifyImpressionToken(token);
      if (!payload) return res.status(400).json({ error: 'Invalid impression token' });
      const delivery = await everywhereRepo.getDeliveryByToken(token);
      if (!delivery) return res.status(404).json({ error: 'Delivery not found' });
      const target = await deliveryClickTarget(delivery);
      if (!target) return res.status(404).json({ error: 'No destination for this delivery' });
      await recordDeliveryEvent(token, 'click').catch(() => {});
      return res.redirect(302, target);
    }
    const resolved = await embedClickTarget(req.params.code);
    if (!resolved) return res.status(404).json({ error: 'No live Ad Share campaign for this source code' });
    await recordEmbedClick(req.params.code);
    return res.redirect(302, resolved.target);
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Ad Share Connect: the external widget (Codex 54 §6) ──────────
// The package's script form, served from the platform's REAL
// domain (the package's cdn.adshare.example URL was a
// placeholder). A partner pastes one script tag carrying
// data-publisher (their source code), data-placement and
// data-category; the widget renders only what the embed JSON
// serves for that publisher — approved live campaigns, tracked
// end to end — and renders nothing when nothing serves.
const WIDGET_JS = `(function () {
  var script = document.currentScript;
  if (!script) return;
  var publisher = script.getAttribute('data-publisher') || '';
  if (!publisher) return;
  var api = 'https://top-speed-service-os.vercel.app/api/v1/everywhere/embed/' + encodeURIComponent(publisher) + '.json';
  var box = document.createElement('div');
  box.setAttribute('data-adshare-widget', publisher);
  script.parentNode.insertBefore(box, script.nextSibling);
  function esc(value) {
    return String(value == null ? '' : value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  fetch(api, { credentials: 'include' }).then(function (res) { return res.json(); }).then(function (payload) {
    var d = payload && payload.data;
    if (!d || !d.serving) return;
    var title = d.headline || d.title || '';
    var text = d.bodyText || d.text || '';
    var cta = d.ctaText || 'Book service';
    box.innerHTML = '<div style="max-width:340px;border:1px solid #1D3A5F;border-radius:12px;padding:14px;background:#060D1D;color:#F5F7FB;font:14px/1.5 Inter,system-ui,sans-serif">'
      + '<span style="display:inline-block;border:1px solid #1D3A5F;border-radius:999px;padding:1px 8px;font-size:11px;font-weight:700;color:#F5B942">' + esc(d.label || 'Sponsored · Ad Share') + '</span>'
      + (d.isDemo ? ' <span style="display:inline-block;border:1px solid #1D3A5F;border-radius:999px;padding:1px 8px;font-size:11px;font-weight:700;color:#F5B942">DEMO</span>' : '')
      + '<div style="font-size:17px;font-weight:700;margin:8px 0 4px">' + esc(title) + '</div>'
      + '<p style="color:#C9D6E8;margin:0 0 10px">' + esc(text) + '</p>'
      + '<a href="' + esc(d.clickUrl) + '" target="_top" rel="noopener" style="display:inline-block;background:#E94E5C;color:#fff;text-decoration:none;font-weight:700;border-radius:10px;padding:9px 14px">' + esc(cta) + '</a>'
      + (d.footer ? '<p style="color:#9DB4D0;font-size:12px;margin:10px 0 0">' + esc(d.footer) + '</p>' : '')
      + '</div>';
    if (d.token) {
      try {
        fetch('https://top-speed-service-os.vercel.app/api/v1/everywhere/embed/event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: d.token, kind: 'view' }) }).catch(function () {});
      } catch (e) {}
    }
  }).catch(function () {});
})();
`;

router.get('/everywhere/widget.js', async (req, res) => {
  res.type('application/javascript').setHeader('Cache-Control', 'public, max-age=300').send(WIDGET_JS);
});

export default router;
