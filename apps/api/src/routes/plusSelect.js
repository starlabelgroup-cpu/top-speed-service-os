// ─── Plus Select routes (PT-381, 2026-12-08) ──────────────────────
// The parts price-book & inventory update system: distributor
// updates (file import or manual entry) are staged with a computed
// diff, validated, reviewed, and published only on owner-level
// approval; published runs roll back to the exact prior values.
// Per-route gate arrays ONLY — this router mounts at the shared
// /api/v1 prefix, so an unscoped router.use auth would wall every
// router mounted after it (house rule). Every console route is
// staff-gated; approve/publish, reject and rollback are owner-level
// because prices are the owner's policy domain — the system stages,
// humans publish. There is NO public endpoint and NO distributor
// sync: distributor access is manual (see data/plusSelect.js).
//
// The ONE machine door is the partner feed at the bottom of this
// file (PT-381 flag F2): the Appliance Plus Parts Supply storefront
// reads the published book through a dedicated partner key (the
// adsOsSummary service-key idiom) — never a staff session, never
// unauthenticated, and it carries no distributor costs. Every
// successful read records the sync the console's CONNECTED state
// derives from (services/plusSelectPartnerFeed.js).
import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { ROLES, STAFF_ROLES } from '../config/security.js';
import {
  getPlusSelectRun,
  listPlusSelectRuns,
  plusSelectConsole,
  plusSelectInventory,
  plusSelectPriceBook,
  publishPlusSelectRun,
  rejectPlusSelectRun,
  rollbackPlusSelectRun,
  setPlusSelectChosenSource,
  stagePlusSelectRun,
} from '../services/plusSelect.js';
import { PLUS_SELECT_DISTRIBUTORS, PLUS_SELECT_IMPORT_FORMAT } from '../data/plusSelect.js';
import {
  PARTNER_CONSUMER_HEADER,
  PARTNER_KEY_HEADER,
  consumePartnerFeed,
  partnerFeedConfigured,
  partnerKeyMatches,
} from '../services/plusSelectPartnerFeed.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];
const ownerGate = [
  authenticate,
  requireCompany,
  requireRole(ROLES.COMPANY_OWNER, ROLES.PLATFORM_ADMIN),
];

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

function actorOf(req) {
  return {
    id: req.user?.id && UUID_RE.test(req.user.id) ? req.user.id : null,
    email: req.user?.email || null,
  };
}

const rowSchema = z.object({
  sku: z.string().trim().max(60).optional(),
  costCents: z.number().int().min(-100000000).max(100000000).optional().nullable(),
  costDollars: z.number().min(-1000000).max(1000000).optional().nullable(),
  cost: z.union([z.number(), z.string()]).optional().nullable(),
  stockState: z.string().trim().max(30).optional().nullable(),
  stock_state: z.string().trim().max(30).optional().nullable(),
  stockQty: z.number().int().min(-1000000).max(100000000).optional().nullable(),
  stock_qty: z.number().int().min(-1000000).max(100000000).optional().nullable(),
  distributorPartNumber: z.string().trim().max(80).optional().nullable(),
  distributor_part_number: z.string().trim().max(80).optional().nullable(),
  name: z.string().trim().max(160).optional().nullable(),
  brand: z.string().trim().max(80).optional().nullable(),
  category: z.string().trim().max(80).optional().nullable(),
  discontinued: z.union([z.boolean(), z.string(), z.number()]).optional().nullable(),
}).passthrough();

const stageSchema = z.object({
  distributorKey: z.string().trim().min(1).max(60),
  sourceType: z.enum(['FILE_IMPORT', 'MANUAL_ENTRY']).optional(),
  sourceLabel: z.string().trim().max(300).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
  rows: z.array(rowSchema).max(5000).optional(),
  csv: z.string().max(4000000).optional(),
});

// ─── Console overview + registry ────────────────────────────────────

router.get('/plus-select/console', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await plusSelectConsole() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/plus-select/distributors', ...staffGate, async (req, res) => {
  return res.json({ data: { distributors: PLUS_SELECT_DISTRIBUTORS, importFormat: PLUS_SELECT_IMPORT_FORMAT } });
});

// ─── Update runs ────────────────────────────────────────────────────

router.get('/plus-select/runs', ...staffGate, async (req, res, next) => {
  try {
    const limitRaw = Number.parseInt(req.query.limit, 10);
    const limit = Number.isInteger(limitRaw) ? limitRaw : 50;
    res.json({ data: await listPlusSelectRuns(limit) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/plus-select/runs', ...staffGate, async (req, res, next) => {
  try {
    const parsed = stageSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_RUN', 'Invalid update run');
    const run = await stagePlusSelectRun(parsed.data, actorOf(req));
    return res.status(201).json({ data: run });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/plus-select/runs/:id', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await getPlusSelectRun(req.params.id) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/plus-select/runs/:id/publish', ...ownerGate, async (req, res, next) => {
  try {
    const result = await publishPlusSelectRun(req.params.id, actorOf(req));
    return res.json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/plus-select/runs/:id/reject', ...ownerGate, async (req, res, next) => {
  try {
    const run = await rejectPlusSelectRun(req.params.id, actorOf(req));
    return res.json({ data: run });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/plus-select/runs/:id/rollback', ...ownerGate, async (req, res, next) => {
  try {
    const result = await rollbackPlusSelectRun(req.params.id, actorOf(req));
    return res.json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Published views + chosen source ────────────────────────────────

router.get('/plus-select/price-book', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await plusSelectPriceBook() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/plus-select/inventory', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await plusSelectInventory() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

const chosenSchema = z.object({ distributorKey: z.string().trim().min(1).max(60) });

// ─── Partner feed (F2) ──────────────────────────────────────────────
// The Appliance Plus Parts Supply storefront's door to the
// published book. NOT staff-gated — its credential is the dedicated
// partner key in the x-plus-select-partner-key header, checked in
// constant time against the PLUS_SELECT_PARTNER_KEY environment
// variable. The answer shapes mirror the Ads OS service door: 503
// while the key is unset in the environment ("not configured"),
// 401 when the presented key is absent or wrong — one refusal, no
// oracle. A successful read records the sync (book version +
// consumer label) the console's CONNECTED state derives from.

router.get('/plus-select/partner-feed', async (req, res, next) => {
  try {
    const presented = req.get(PARTNER_KEY_HEADER);
    if (!partnerFeedConfigured()) {
      return res.status(503).json({
        error: 'Plus Select partner feed is not configured (the partner key environment variable is not set)',
        code: 'PARTNER_FEED_NOT_CONFIGURED',
      });
    }
    if (!partnerKeyMatches(presented)) {
      return res.status(401).json({ error: 'Invalid partner key', code: 'PARTNER_FEED_UNAUTHORIZED' });
    }
    const { feed, sync } = await consumePartnerFeed({
      consumer: req.get(PARTNER_CONSUMER_HEADER),
      userAgent: req.get('user-agent'),
    });
    return res.json({ data: { ...feed, sync: { id: sync.id, recordedAt: sync.createdAt } } });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/plus-select/parts/:partId/chosen-source', ...staffGate, async (req, res, next) => {
  try {
    const parsed = chosenSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_CHOSEN_SOURCE', 'Invalid chosen source');
    const result = await setPlusSelectChosenSource(req.params.partId, parsed.data.distributorKey, actorOf(req));
    return res.json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

export default router;
