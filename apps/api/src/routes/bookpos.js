// ─── BookPOS routes (PT-427) ────────────────────────────────────────
// One router for the integrated BookPOS system: the Mobile request
// pipeline, the Kiosk/Merchant layer and the partner/device baseline.
// Per-route gate arrays ONLY — this router mounts at the shared
// /api/v1 prefix, so an unscoped router.use auth would wall every
// router mounted after it (house rule).
//
// Staff surfaces run on the Service OS's existing session auth (the
// packages' token maps are NOT implemented). The kiosk DEVICE API
// keeps the packages' device-token auth: the token is shown once at
// provisioning and only its SHA-256 hash is stored; a revoked
// (inactive) device fails auth immediately.
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import {
  BOOKPOS_ADMIN_FLEET_ROLES,
  BOOKPOS_FLEET_ROLES,
  ackBookposOutbox,
  authenticateBookposDevice,
  bookposActorOf,
  bookposCheckoutUnavailable,
  bookposConsole,
  bookposDeviceReport,
  createBookposAd,
  createBookposKioskBooking,
  createBookposPartner,
  createBookposRequest,
  createBookposSlot,
  getBookposReceipt,
  listBookposAds,
  listBookposAudit,
  listBookposDeviceAds,
  listBookposDeviceSlots,
  listBookposDevices,
  listBookposKioskBookings,
  listBookposOutbox,
  listBookposPartners,
  listBookposRequests,
  listBookposSlots,
  listBookposTerminals,
  provisionBookposDevice,
  recordBookposAdEvent,
  revokeBookposDevice,
  setBookposRequestBookOsRef,
  transitionBookposKioskBooking,
  transitionBookposRequest,
  upsertBookposTerminal,
} from '../services/bookpos.js';
import { bookposUserDirectory } from '../services/bookpos.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...BOOKPOS_FLEET_ROLES)];
const adminGate = [authenticate, requireCompany, requireRole(...BOOKPOS_ADMIN_FLEET_ROLES)];

function handleServiceError(error, res, next) {
  if (error?.status) {
    return res.status(error.status).json({
      error: error.message,
      ...(error.code ? { code: error.code } : {}),
    });
  }
  return next(error);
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

function actor(req) {
  return bookposActorOf(req.user);
}

// ─── Staff: console + Mobile pipeline ───────────────────────────────

router.get('/bookpos/console', staffGate, wrap(async (req) => bookposConsole(actor(req))));

router.get('/bookpos/me', staffGate, wrap(async (req) => actor(req)));

router.get(
  '/bookpos/requests',
  staffGate,
  wrap(async (req) => listBookposRequests(actor(req))),
);

router.post(
  '/bookpos/requests',
  staffGate,
  wrap(async (req, res) => {
    const { request, created } = await createBookposRequest(actor(req), req.body ?? {});
    return res.status(created ? 201 : 200).json({ data: request });
  }),
);

router.post(
  '/bookpos/requests/:id/transition',
  staffGate,
  wrap(async (req) =>
    transitionBookposRequest(actor(req), req.params.id, req.body ?? {}, bookposUserDirectory),
  ),
);

router.post(
  '/bookpos/requests/:id/bookos-ref',
  staffGate,
  wrap(async (req) => setBookposRequestBookOsRef(actor(req), req.params.id, req.body ?? {})),
);

router.get(
  '/bookpos/technicians',
  staffGate,
  wrap(async () => bookposUserDirectory.listTechs()),
);

router.get('/bookpos/audit', adminGate, wrap(async () => listBookposAudit()));

router.get('/bookpos/terminals', adminGate, wrap(async () => listBookposTerminals()));

router.post(
  '/bookpos/terminals',
  adminGate,
  wrap(async (req) => upsertBookposTerminal(req.body ?? {})),
);

// ─── Staff: partner registry ────────────────────────────────────────

router.get('/bookpos/partners', staffGate, wrap(async () => listBookposPartners()));

router.post(
  '/bookpos/partners',
  adminGate,
  wrap(async (req, res) => {
    const partner = await createBookposPartner(req.body ?? {});
    return res.status(201).json({ data: partner });
  }),
);

// ─── Staff: kiosk devices, slots, ads, bookings, report, outbox ────

router.get('/bookpos/kiosk/devices', staffGate, wrap(async () => listBookposDevices()));

router.post(
  '/bookpos/kiosk/devices',
  adminGate,
  wrap(async (req, res) => {
    const provisioned = await provisionBookposDevice(req.body ?? {});
    return res.status(201).json({ data: provisioned });
  }),
);

router.post(
  '/bookpos/kiosk/devices/:id/revoke',
  adminGate,
  wrap(async (req) => revokeBookposDevice(req.params.id)),
);

router.get('/bookpos/kiosk/slots', staffGate, wrap(async () => listBookposSlots()));

router.post(
  '/bookpos/kiosk/slots',
  adminGate,
  wrap(async (req, res) => {
    const slot = await createBookposSlot(req.body ?? {});
    return res.status(201).json({ data: slot });
  }),
);

router.get('/bookpos/kiosk/ads', staffGate, wrap(async () => listBookposAds()));

router.post(
  '/bookpos/kiosk/ads',
  adminGate,
  wrap(async (req, res) => {
    const ad = await createBookposAd(req.body ?? {});
    return res.status(201).json({ data: ad });
  }),
);

router.get('/bookpos/kiosk/bookings', staffGate, wrap(async () => listBookposKioskBookings()));

router.post(
  '/bookpos/kiosk/bookings/:id/status',
  staffGate,
  wrap(async (req) => transitionBookposKioskBooking(actor(req), req.params.id, req.body ?? {})),
);

router.get('/bookpos/kiosk/report', staffGate, wrap(async () => bookposDeviceReport()));

router.get('/bookpos/outbox', staffGate, wrap(async () => listBookposOutbox()));

router.post(
  '/bookpos/outbox/:id/ack',
  staffGate,
  wrap(async (req) => ackBookposOutbox(req.params.id)),
);

// ─── Kiosk device API (device-token auth) ───────────────────────────

async function deviceGate(req, res, next) {
  try {
    const token = (req.headers.authorization || '').replace(/^Bearer /, '');
    const device = await authenticateBookposDevice(token);
    if (!device) return res.status(401).json({ error: 'Unauthorized' });
    req.bookposDevice = device;
    return next();
  } catch (error) {
    return next(error);
  }
}

router.post(
  '/bookpos/device/heartbeat',
  deviceGate,
  wrap(async () => ({ ok: true })),
);

router.get(
  '/bookpos/device/ads',
  deviceGate,
  wrap(async (req) => listBookposDeviceAds(req.bookposDevice)),
);

router.post(
  '/bookpos/device/events',
  deviceGate,
  wrap(async (req, res) => {
    await recordBookposAdEvent(req.bookposDevice, req.body ?? {});
    return res.status(201).json({ data: { ok: true } });
  }),
);

router.get(
  '/bookpos/device/slots',
  deviceGate,
  wrap(async (req) => listBookposDeviceSlots(req.bookposDevice, req.query ?? {})),
);

router.post(
  '/bookpos/device/bookings',
  deviceGate,
  wrap(async (req, res) => {
    const { booking, created } = await createBookposKioskBooking(
      req.bookposDevice,
      req.body ?? {},
    );
    return res.status(created ? 201 : 200).json({
      data: { ...booking, deposit_required: false, depositStatus: booking.depositStatus },
    });
  }),
);

router.get(
  '/bookpos/device/receipt',
  deviceGate,
  wrap(async (req) => getBookposReceipt(req.bookposDevice, req.query?.id)),
);

router.post(
  '/bookpos/device/bookings/:id/payment',
  deviceGate,
  wrap(async () => bookposCheckoutUnavailable()),
);

export default router;
