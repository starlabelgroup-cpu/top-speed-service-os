import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { ROLES } from '../config/security.js';
import {
  consumeReservation, getInventory, getReservation, releaseReservation, reserveStock, setInventory,
} from '../services/pepperListsInventory.js';
import {
  advanceFulfillment, createFulfillmentForOrder, getFulfillment, getFulfillmentGroup,
} from '../services/pepperListsFulfillment.js';
import { approvalsRepo } from '../db/pepperApprovalsRepo.js';

/**
 * Pepper Lists engines + Phase 1B approval layer (PT-105,
 * 2026-12-24 — built in Ramone's approved order of 2026-11-27:
 * inventory engine → fulfillment engine → approval layer, on the
 * connected back end; One Post blueprint Section 4A + Phase 1/1B).
 *
 * - Inventory: a seller sets a listing's quantity; buyers reserve
 *   stock for 15 minutes; expiry and cancellation restore it; a
 *   completed sale consumes it. Concurrent reservations serialize
 *   in the repository (row lock / synchronous check-and-set), so
 *   the last unit can only ever be promised once.
 * - Fulfillment: one job per order, a closed status flow, an
 *   append-only step record, multi-seller carts segmented by
 *   seller + cartGroupId.
 * - Approvals: ONE Pepper-connected queue for listings, customer
 *   ads, channel posts and seller payouts. Staff decide; every
 *   enqueue and decision is audit-logged; decided items are final.
 *
 * Nothing here moves money: protected payments stay dark until
 * Ramone activates them (PT-104), and reservations are stock
 * promises, not charges.
 */

const router = Router();

const staffGate = [
  authenticate,
  requireCompany,
  requireRole(
    ROLES.MARKETING_MANAGER,
    ROLES.AD_SPECIALIST,
    ROLES.COMPANY_ADMIN,
    ROLES.COMPANY_OWNER,
    ROLES.PLATFORM_ADMIN,
  ),
];

const STAFF_ROLE_SET = new Set([
  ROLES.MARKETING_MANAGER, ROLES.AD_SPECIALIST, ROLES.COMPANY_ADMIN,
  ROLES.COMPANY_OWNER, ROLES.PLATFORM_ADMIN, ROLES.DISPATCHER,
]);

function actorOf(req) {
  return {
    id: req.user.id,
    isStaff: (req.user.roles || []).some((role) => STAFF_ROLE_SET.has(role)),
  };
}

function handleServiceError(error, res, next) {
  if (error?.status) {
    return res.status(error.status).json({
      error: error.message,
      ...(error.code ? { code: error.code } : {}),
    });
  }
  return next(error);
}

// ─── Inventory engine ──────────────────────────────────────────────

const inventoryBody = z.object({
  listingReference: z.string().min(1).max(120),
  quantityTotal: z.number().int().min(0).max(100000),
});

router.put('/pepper-lists/inventory/:connectionId', authenticate, async (req, res, next) => {
  try {
    const parsed = inventoryBody.safeParse(req.body);
    if (!parsed.success) return res.status(422).json({ error: 'listingReference and a whole-number quantityTotal are required' });
    const inventory = await setInventory({
      connectionId: req.params.connectionId,
      listingReference: parsed.data.listingReference,
      sellerUserId: req.user.id,
      quantityTotal: parsed.data.quantityTotal,
    });
    return res.json({ data: { inventory } });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/pepper-lists/inventory/:connectionId', async (req, res, next) => {
  try {
    const inventory = await getInventory(req.params.connectionId);
    if (!inventory) {
      return res.json({
        data: {
          inventory: null,
          quantityTotal: 0,
          quantityReserved: 0,
          quantityAvailable: 0,
          note: 'No quantity set for this listing yet — the seller has not opened inventory on it',
        },
      });
    }
    return res.json({ data: { inventory } });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

const reserveBody = z.object({
  quantity: z.number().int().min(1).max(1000).optional(),
  cartGroupId: z.string().min(1).max(120).optional(),
});

router.post('/pepper-lists/inventory/:connectionId/reserve', authenticate, async (req, res, next) => {
  try {
    const parsed = reserveBody.safeParse(req.body || {});
    if (!parsed.success) return res.status(422).json({ error: 'quantity must be a whole number of 1 or more' });
    const result = await reserveStock({
      connectionId: req.params.connectionId,
      buyerUserId: req.user.id,
      quantity: parsed.data.quantity ?? 1,
      cartGroupId: parsed.data.cartGroupId ?? null,
    });
    return res.status(201).json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/pepper-lists/reservations/:id/release', authenticate, async (req, res, next) => {
  try {
    const existing = await getReservation(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Reservation not found' });
    const actor = actorOf(req);
    const isParty = existing.buyerUserId === req.user.id || actor.isStaff;
    if (!isParty) {
      // The seller of the listing may also release a hold on their stock.
      const inventory = await getInventory(existing.connectionId);
      if (!inventory || inventory.sellerUserId !== req.user.id) {
        return res.status(403).json({ error: 'Only the buyer, the seller, or staff can release this reservation' });
      }
    }
    const result = await releaseReservation(req.params.id);
    return res.json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

const consumeBody = z.object({ orderId: z.string().uuid().optional() });

router.post('/pepper-lists/reservations/:id/consume', authenticate, async (req, res, next) => {
  try {
    const existing = await getReservation(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Reservation not found' });
    const actor = actorOf(req);
    const inventory = await getInventory(existing.connectionId);
    const isSeller = inventory && inventory.sellerUserId === req.user.id;
    if (!isSeller && !actor.isStaff) {
      return res.status(403).json({ error: 'Only the seller (or staff) can mark a reservation consumed by a sale' });
    }
    const parsed = consumeBody.safeParse(req.body || {});
    const result = await consumeReservation(req.params.id, { orderId: parsed.success ? parsed.data.orderId : undefined });
    return res.json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Fulfillment engine ────────────────────────────────────────────

const fulfillmentCreateBody = z.object({
  orderId: z.string().uuid(),
  cartGroupId: z.string().min(1).max(120).optional(),
});

router.post('/pepper-lists/fulfillment', authenticate, async (req, res, next) => {
  try {
    const parsed = fulfillmentCreateBody.safeParse(req.body);
    if (!parsed.success) return res.status(422).json({ error: 'orderId (uuid) is required' });
    const { job, duplicate } = await createFulfillmentForOrder(
      { orderId: parsed.data.orderId, cartGroupId: parsed.data.cartGroupId ?? null },
      actorOf(req),
    );
    return res.status(duplicate ? 200 : 201).json({ data: { job, duplicate } });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/pepper-lists/fulfillment/group/:cartGroupId', authenticate, async (req, res, next) => {
  try {
    const jobs = await getFulfillmentGroup(req.params.cartGroupId, actorOf(req));
    return res.json({ data: { jobs } });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/pepper-lists/fulfillment/:id', authenticate, async (req, res, next) => {
  try {
    const job = await getFulfillment(req.params.id, actorOf(req));
    if (!job) return res.status(404).json({ error: 'Fulfillment job not found' });
    return res.json({ data: { job } });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

const advanceBody = z.object({
  status: z.enum(['PICKING', 'PACKED', 'READY', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED']),
  trackingRef: z.string().max(200).optional(),
  note: z.string().max(500).optional(),
});

router.post('/pepper-lists/fulfillment/:id/advance', authenticate, async (req, res, next) => {
  try {
    const parsed = advanceBody.safeParse(req.body);
    if (!parsed.success) return res.status(422).json({ error: 'A valid target status is required' });
    const job = await advanceFulfillment(req.params.id, parsed.data, actorOf(req));
    return res.json({ data: { job } });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Phase 1B: the Pepper-connected approval layer ─────────────────

const APPROVAL_KINDS = ['LISTING', 'CUSTOMER_AD', 'CHANNEL_POST', 'SELLER_PAYOUT'];

const enqueueBody = z.object({
  kind: z.enum(APPROVAL_KINDS),
  subjectRef: z.string().min(1).max(200),
  connectionId: z.string().uuid().optional(),
  summary: z.string().min(1).max(500),
  payload: z.record(z.unknown()).optional(),
});

router.post('/pepper-lists/approvals', authenticate, async (req, res, next) => {
  try {
    const parsed = enqueueBody.safeParse(req.body);
    if (!parsed.success) return res.status(422).json({ error: 'kind, subjectRef and summary are required' });
    const actor = actorOf(req);
    // Sellers may enqueue their own LISTING items; every other kind
    // (and anyone else's listing) is a staff enqueue.
    if (!actor.isStaff && parsed.data.kind !== 'LISTING') {
      return res.status(403).json({ error: 'Sellers can submit listings for approval; other approval kinds are opened by staff' });
    }
    const item = await approvalsRepo.createItem({
      kind: parsed.data.kind,
      subjectRef: parsed.data.subjectRef,
      connectionId: parsed.data.connectionId ?? null,
      sellerUserId: actor.isStaff ? (req.body?.sellerUserId ?? null) : req.user.id,
      summary: parsed.data.summary,
      payload: parsed.data.payload ?? {},
    }, req.user.id);
    return res.status(201).json({ data: { item } });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/pepper-lists/approvals/mine', authenticate, async (req, res, next) => {
  try {
    const items = await approvalsRepo.listItems({ sellerUserId: req.user.id, limit: 100 });
    return res.json({ data: { items } });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/pepper-lists/approvals', staffGate, async (req, res, next) => {
  try {
    const status = ['PENDING', 'APPROVED', 'DENIED'].includes(req.query.status) ? req.query.status : undefined;
    const kind = APPROVAL_KINDS.includes(req.query.kind) ? req.query.kind : undefined;
    const items = await approvalsRepo.listItems({ status, kind, limit: 100 });
    return res.json({ data: { items } });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/pepper-lists/approvals/:id/audit', staffGate, async (req, res, next) => {
  try {
    const item = await approvalsRepo.getItem(req.params.id);
    if (!item) return res.status(404).json({ error: 'Approval item not found' });
    const audit = await approvalsRepo.listAudit(req.params.id);
    return res.json({ data: { item, audit } });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

const decideBody = z.object({
  decision: z.enum(['APPROVED', 'DENIED']),
  note: z.string().max(500).optional(),
});

router.post('/pepper-lists/approvals/:id/decide', staffGate, async (req, res, next) => {
  try {
    const parsed = decideBody.safeParse(req.body);
    if (!parsed.success) return res.status(422).json({ error: 'decision must be APPROVED or DENIED' });
    const { item, conflict } = await approvalsRepo.decide(req.params.id, {
      status: parsed.data.decision,
      decidedById: req.user.id,
      decisionNote: parsed.data.note,
    });
    if (!item) return res.status(404).json({ error: 'Approval item not found' });
    if (conflict) return res.status(409).json({ error: 'This item was already decided — decisions in the Pepper approval queue are final', data: { item } });
    return res.json({ data: { item } });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

export default router;
