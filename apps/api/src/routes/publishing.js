// ─── Ad Share Publishing OS routes (PT-399) ────────────────────────
// Staff-gated syndication workspace (channels, items under review,
// per-channel permissions, balance ledger, event log) plus the one
// public read: the channel feed the owned surfaces consume.
// Per-route gate arrays ONLY — this router mounts at the shared
// /api/v1 prefix, so an unscoped router.use auth would wall every
// router mounted after it (house rule).
import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import {
  channelFeed,
  createChannel,
  createItem,
  editItem,
  listBalances,
  listChannels,
  listItems,
  listItemVersions,
  listPermissions,
  listPublishingEvents,
  permitPermission,
  publishingConsole,
  recordBalance,
  requestPermission,
  reviewItem,
  setChannelPolicy,
  submitItem,
  updateChannel,
  withdrawItem,
} from '../services/publishing.js';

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

const blockedListSchema = z.array(z.string().max(200)).max(50).optional();

const channelCreateSchema = z.object({
  partnerId: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1).max(200),
  category: z.string().trim().min(1).max(200),
  blocked: blockedListSchema,
});

const channelUpdateSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  category: z.string().trim().min(1).max(200).optional(),
  active: z.boolean().optional(),
});

const channelPolicySchema = z.object({
  blocked: z.array(z.string().max(200)).max(50),
});

const itemCreateSchema = z.object({
  partnerId: z.string().trim().min(1).max(64),
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(20000),
  category: z.string().trim().min(1).max(200),
  sponsored: z.boolean().optional(),
  releaseAt: z.union([z.string().max(40), z.number()]).optional(),
  expiryAt: z.union([z.string().max(40), z.number()]).optional(),
});

const itemEditSchema = z.object({
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(20000),
});

const reviewSchema = z.object({
  note: z.string().trim().max(1000).optional(),
});

const requestSchema = z.object({
  channelId: z.string().trim().min(1).max(64),
});

const permitSchema = z.object({
  itemId: z.string().trim().min(1).max(64),
  approved: z.boolean().optional(),
});

const balanceSchema = z.object({
  channelId: z.string().trim().min(1).max(64),
  benefits: z.number().int().min(0),
  loss: z.number().int().min(0),
  costs: z.number().int().min(0),
  note: z.string().trim().max(200).optional(),
});

// ─── Console ───────────────────────────────────────────────────────

router.get('/publishing/console', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await publishingConsole() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/publishing/events', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await listPublishingEvents(100) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Channels ──────────────────────────────────────────────────────

router.get('/publishing/channels', ...staffGate, async (req, res, next) => {
  try {
    const filters = { partnerId: typeof req.query.partnerId === 'string' ? req.query.partnerId : null };
    res.json({ data: await listChannels(filters) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/publishing/channels', ...staffGate, async (req, res, next) => {
  try {
    const parsed = channelCreateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_CHANNEL', 'Invalid channel');
    return res.status(201).json({ data: await createChannel(parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/publishing/channels/:id/update', ...staffGate, async (req, res, next) => {
  try {
    const parsed = channelUpdateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_CHANNEL', 'Invalid channel update');
    res.json({ data: await updateChannel(req.params.id, parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/publishing/channels/:id/policy', ...staffGate, async (req, res, next) => {
  try {
    const parsed = channelPolicySchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_POLICY', 'Invalid channel policy');
    res.json({ data: await setChannelPolicy(req.params.id, parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// The channel owner permits or denies an item that requested the
// channel (the starter's permit op).
router.post('/publishing/channels/:id/permit', ...staffGate, async (req, res, next) => {
  try {
    const parsed = permitSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_PERMIT', 'Invalid permit');
    res.json({ data: await permitPermission(req.params.id, parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Items ─────────────────────────────────────────────────────────

router.get('/publishing/items', ...staffGate, async (req, res, next) => {
  try {
    const filters = {
      partnerId: typeof req.query.partnerId === 'string' ? req.query.partnerId : null,
      state: typeof req.query.state === 'string' ? req.query.state : null,
    };
    res.json({ data: await listItems(filters) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/publishing/items', ...staffGate, async (req, res, next) => {
  try {
    const parsed = itemCreateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_ITEM', 'Invalid item');
    return res.status(201).json({ data: await createItem(parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/publishing/items/:id/edit', ...staffGate, async (req, res, next) => {
  try {
    const parsed = itemEditSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_ITEM', 'Invalid item edit');
    res.json({ data: await editItem(req.params.id, parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/publishing/items/:id/submit', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await submitItem(req.params.id, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/publishing/items/:id/withdraw', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await withdrawItem(req.params.id, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// Admin review — the only approval path (the starter's review op).
router.post('/publishing/items/:id/review', ...staffGate, async (req, res, next) => {
  try {
    const parsed = reviewSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_REVIEW', 'Invalid review');
    res.json({ data: await reviewItem(req.params.id, parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/publishing/items/:id/versions', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await listItemVersions(req.params.id) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// The item owner asks a channel to carry the item.
router.post('/publishing/items/:id/request', ...staffGate, async (req, res, next) => {
  try {
    const parsed = requestSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_REQUEST', 'Invalid permission request');
    res.json({ data: await requestPermission(req.params.id, parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/publishing/permissions', ...staffGate, async (req, res, next) => {
  try {
    const filters = {
      itemId: typeof req.query.itemId === 'string' ? req.query.itemId : null,
      channelId: typeof req.query.channelId === 'string' ? req.query.channelId : null,
    };
    res.json({ data: await listPermissions(filters) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Balance ledger ────────────────────────────────────────────────

router.get('/publishing/balances', ...staffGate, async (req, res, next) => {
  try {
    const filters = {
      partnerId: typeof req.query.partnerId === 'string' ? req.query.partnerId : null,
      channelId: typeof req.query.channelId === 'string' ? req.query.channelId : null,
    };
    res.json({ data: await listBalances(filters) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/publishing/balance', ...staffGate, async (req, res, next) => {
  try {
    const parsed = balanceSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_BALANCE', 'Invalid balance record');
    return res.status(201).json({ data: await recordBalance(parsed.data, actorIdOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── The public channel feed ───────────────────────────────────────
// The one public read: the feed the owned surfaces (FlyPages /
// Publishing placements) consume. A missing channel parameter is a
// 400 (the starter's answer); an unknown or inactive channel
// serves an empty feed — never filler, never an unapproved or
// unpermitted item.
router.get('/publishing/feed', async (req, res, next) => {
  try {
    const channel = typeof req.query.channel === 'string' ? req.query.channel : '';
    if (!channel) return res.status(400).json({ error: 'channel required' });
    res.json({ data: await channelFeed(channel) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

export default router;
