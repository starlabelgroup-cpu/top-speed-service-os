// ─── Discovery OS routes (PT-384) ───────────────────────────────────
// Staff-gated port of the Top Speed 360 Codex 1 MVP's implemented
// core (catalog search, module navigator, consent-gated demo request,
// economics) into the Service OS. Per-route gate arrays ONLY — this
// router mounts at the shared /api/v1 prefix, so an unscoped
// router.use auth would wall every router mounted after it (house
// rule). Every route here is staff-only: there is NO public endpoint
// in this slice — the package itself says "Do not expose publicly",
// and the demo request intake is a staff console tool (PT-384 F5).
import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import {
  discoveryConsole,
  discoveryEconomics,
  discoveryRegistryData,
  listDiscoveryModules,
  listDiscoveryRequests,
  searchCatalog,
  submitDiscoveryRequest,
} from '../services/discovery.js';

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

// The contact field is validated by the qualification rule and then
// discarded by the service — it is never stored (see services/
// discovery.js). It is accepted here only so the ported rule runs
// field-for-field as the prototype runs it.
const requestCreateSchema = z.object({
  serviceId: z.string().trim().min(1).max(20),
  zip: z.string().trim().max(10),
  contact: z.string().max(200),
  consent: z.boolean(),
});

const economicsSchema = z.object({
  jobs: z.number().min(0).max(1000000),
  revenue: z.number().min(0).max(10000000),
  labor: z.number().min(0).max(10000000),
  parts: z.number().min(0).max(10000000),
  other: z.number().min(0).max(10000000),
  cac: z.number().min(0).max(10000000),
  fixed: z.number().min(0).max(100000000),
});

// ─── Console overview ───────────────────────────────────────────────

router.get('/discovery/console', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await discoveryConsole() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Catalog search (the prototype's GET /api/search) ───────────────

router.get('/discovery/catalog', ...staffGate, async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    res.json({ data: searchCatalog(q) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Module navigator (the prototype's GET /api/modules) ────────────

router.get('/discovery/modules', ...staffGate, async (req, res, next) => {
  try {
    const filter = typeof req.query.filter === 'string' ? req.query.filter : '';
    res.json({ data: listDiscoveryModules(filter) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Demo requests (the prototype's POST /api/requests) ─────────────

router.post('/discovery/requests', ...staffGate, async (req, res, next) => {
  try {
    const parsed = requestCreateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_REQUEST', 'Invalid discovery request');
    const result = await submitDiscoveryRequest(parsed.data, actorIdOf(req));
    return res.status(201).json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/discovery/requests', ...staffGate, async (req, res, next) => {
  try {
    const limitRaw = Number.parseInt(req.query.limit, 10);
    const limit = Number.isInteger(limitRaw) ? limitRaw : 50;
    res.json({ data: await listDiscoveryRequests(limit) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Economics calculator (the prototype's economics()) ─────────────

router.post('/discovery/economics', ...staffGate, async (req, res, next) => {
  try {
    const parsed = economicsSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_ECONOMICS', 'Invalid economics inputs');
    const d = parsed.data;
    return res.json({
      data: {
        result: discoveryEconomics(d),
        perJobContribution: d.revenue - d.labor - d.parts - d.other - d.cac,
        inputs: d,
        label: 'Calculator over staff-entered inputs. The manual’s worked example is illustrative package data — not Top Speed pricing or results.',
      },
    });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Registry data ──────────────────────────────────────────────────

router.get('/discovery/registry', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: discoveryRegistryData() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

export default router;
