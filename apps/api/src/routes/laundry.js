// ─── Top Speed Laundromat — Commercial Division routes (PT-426) ───
// Doorman Laundry (public service line + staff operations) and
// Laundry Pro (staff-only commercial operations backbone), one
// router. Per-route gate arrays ONLY — this router mounts at the
// shared /api/v1 prefix, so an unscoped router.use auth would wall
// every router mounted after it (house rule).
//
// Public by design: the locations list, the PERMITTED stations list
// (permission recorded — the repo filters), the booking endpoint and
// the tracking endpoint (id / status / total / paid / mode only — no
// personal information, the codex rule). The booking endpoint runs
// the fleet intake shield exactly like /connections (P-98 pattern):
// a tripped honeypot or a discarded shield verdict returns a fake
// 201 and records NOTHING. Everything else is staff-gated.
import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { evaluateFormShield, honeypotTripped } from '../services/intakeShield.js';
import {
  bookLaundryOrder,
  createLaundryExpense,
  createLaundryLocation,
  createLaundryStaff,
  createLaundryStation,
  getLaundryOrderDetail,
  laundryCanMove,
  laundryConsole,
  laundryQuote,
  laundryReport,
  listLaundryOrders,
  listPublicLaundryLocations,
  listPublicLaundryStations,
  trackLaundryOrder,
  updateLaundryOrder,
} from '../services/laundry.js';
import {
  createLaundryProRecord,
  getLaundryProRecord,
  laundryProCatalog,
  laundryProDashboard,
  listLaundryProAudit,
  listLaundryProRecords,
  updateLaundryProRecord,
} from '../services/laundryPro.js';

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

function wrap(handler) {
  return async (req, res, next) => {
    try {
      const data = await handler(req, res);
      if (!res.headersSent) return res.json({ data });
      return undefined;
    } catch (error) {
      return handleServiceError(error, res, next);
    }
  };
}

// ─── Public Doorman surface ─────────────────────────────────────────

router.get(
  '/laundry/public/locations',
  wrap(async () => listPublicLaundryLocations()),
);

router.get(
  '/laundry/public/stations',
  wrap(async () => listPublicLaundryStations()),
);

const bookSchema = z.object({
  location: z.string().min(1).max(500),
  customer: z.string().min(1).max(500),
  phone: z.string().min(1).max(500),
  address: z.string().max(500).optional(),
  mode: z.string().min(1).max(40),
  pounds: z.coerce.number(),
  rush: z.coerce.boolean().optional(),
  notes: z.string().max(1000).optional(),
  // Intake shield fields (merged by shared/intake-form-shield.js).
  companyWebsite: z.string().max(500).optional(),
  formToken: z.string().max(500).optional(),
});

router.post(
  '/laundry/book',
  wrap(async (req, res) => {
    const parsed = bookSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      throw fail(400, 'VALIDATION', 'Invalid booking');
    }
    // Validate the quote BEFORE the shield, mirroring /connections:
    // a genuinely invalid service/weight is a real 400, never masked.
    let total;
    try {
      total = laundryQuote(parsed.data.mode, parsed.data.pounds, !!parsed.data.rush);
    } catch {
      throw fail(400, 'INVALID_SERVICE_OR_WEIGHT', 'Invalid service or weight');
    }
    const shieldVerdict = await evaluateFormShield(req.body, {
      names: [parsed.data.customer],
      email: null,
      ip: req.ip,
      door: 'laundry-book',
      enforceTurnstile: false,
    });
    if (honeypotTripped(req.body) || shieldVerdict.discard) {
      // Fake success, no record — the fleet intake-shield contract.
      return res.status(201).json({ data: { id: randomUUID(), total, status: 'booked' } });
    }
    const order = await bookLaundryOrder(parsed.data);
    return res.status(201).json({ data: order });
  }),
);

router.get(
  '/laundry/track/:id',
  wrap(async (req) => {
    if (!UUID_RE.test(req.params.id)) throw fail(404, 'NOT_FOUND', 'Not found');
    return trackLaundryOrder(req.params.id);
  }),
);

// ─── Staff: Doorman operations ──────────────────────────────────────

router.get('/laundry/console', staffGate, wrap(async () => laundryConsole()));

router.get('/laundry/report', staffGate, wrap(async () => laundryReport()));

const locationSchema = z.object({
  name: z.string().min(1).max(500),
  address: z.string().min(1).max(500),
  partner: z.string().min(1).max(500),
});

router.get(
  '/laundry/locations',
  staffGate,
  wrap(async () => listPublicLaundryLocations()),
);

router.post(
  '/laundry/locations',
  staffGate,
  wrap(async (req, res) => {
    const parsed = locationSchema.safeParse(req.body ?? {});
    if (!parsed.success) throw fail(400, 'VALIDATION', 'Invalid location');
    const created = await createLaundryLocation(parsed.data);
    return res.status(201).json({ data: created });
  }),
);

const staffSchema = z.object({
  location: z.string().min(1).max(500),
  name: z.string().min(1).max(500),
  role: z.string().min(1).max(40),
});

router.post(
  '/laundry/staff',
  staffGate,
  wrap(async (req, res) => {
    const parsed = staffSchema.safeParse(req.body ?? {});
    if (!parsed.success) throw fail(400, 'VALIDATION', 'Invalid staff record');
    const created = await createLaundryStaff(parsed.data);
    return res.status(201).json({ data: created });
  }),
);

const stationSchema = z.object({
  location: z.string().min(1).max(500),
  name: z.string().min(1).max(500),
  address: z.string().min(1).max(500),
  starts: z.string().min(1).max(80),
  ends: z.string().min(1).max(80),
  van: z.string().min(1).max(500),
  permission: z.coerce.boolean().optional(),
});

router.post(
  '/laundry/stations',
  staffGate,
  wrap(async (req, res) => {
    const parsed = stationSchema.safeParse(req.body ?? {});
    if (!parsed.success) throw fail(400, 'VALIDATION', 'Invalid station');
    const created = await createLaundryStation(parsed.data);
    return res.status(201).json({ data: created });
  }),
);

const expenseSchema = z.object({
  location: z.string().min(1).max(500),
  category: z.string().min(1).max(500),
  cents: z.number().int(),
});

router.post(
  '/laundry/expenses',
  staffGate,
  wrap(async (req, res) => {
    const parsed = expenseSchema.safeParse(req.body ?? {});
    if (!parsed.success) throw fail(400, 'VALIDATION', 'Invalid expense');
    const created = await createLaundryExpense(parsed.data);
    return res.status(201).json({ data: created });
  }),
);

router.get('/laundry/orders', staffGate, wrap(async () => listLaundryOrders()));

router.get(
  '/laundry/orders/:id',
  staffGate,
  wrap(async (req) => {
    if (!UUID_RE.test(req.params.id)) throw fail(404, 'NOT_FOUND', 'Order missing');
    return getLaundryOrderDetail(req.params.id);
  }),
);

const orderUpdateSchema = z.object({
  status: z.string().min(1).max(40).optional(),
  assigned: z.string().max(120).optional(),
  paid: z.boolean().optional(),
});

router.post(
  '/laundry/orders/:id/update',
  staffGate,
  wrap(async (req) => {
    if (!UUID_RE.test(req.params.id)) throw fail(404, 'NOT_FOUND', 'Order missing');
    const parsed = orderUpdateSchema.safeParse(req.body ?? {});
    if (!parsed.success) throw fail(400, 'VALIDATION', 'Invalid update');
    return updateLaundryOrder(req.params.id, parsed.data);
  }),
);

// ─── Staff: Laundry Pro operations backbone ─────────────────────────

router.get('/laundry/pro/catalog', staffGate, wrap(async () => laundryProCatalog()));

router.get('/laundry/pro/dashboard', staffGate, wrap(async () => laundryProDashboard()));

router.get('/laundry/pro/audit', staffGate, wrap(async () => listLaundryProAudit()));

router.get(
  '/laundry/pro/records/:kind',
  staffGate,
  wrap(async (req) => listLaundryProRecords(req.params.kind)),
);

router.get(
  '/laundry/pro/records/:kind/:id',
  staffGate,
  wrap(async (req) => {
    if (!UUID_RE.test(req.params.id)) throw fail(404, 'NOT_FOUND', 'Not found');
    return getLaundryProRecord(req.params.kind, req.params.id);
  }),
);

router.post(
  '/laundry/pro/records/:kind',
  staffGate,
  wrap(async (req, res) => {
    const record = await createLaundryProRecord(req.params.kind, req.body ?? {}, actorIdOf(req));
    return res.status(201).json({ data: record });
  }),
);

router.patch(
  '/laundry/pro/records/:kind/:id',
  staffGate,
  wrap(async (req) => {
    if (!UUID_RE.test(req.params.id)) throw fail(404, 'NOT_FOUND', 'Not found');
    return updateLaundryProRecord(req.params.kind, req.params.id, req.body ?? {}, actorIdOf(req));
  }),
);

// Re-exported for the local drill script (pure domain functions).
export { laundryCanMove };

export default router;
