import { createId } from '../data/store.js';
import { PL_DB_AVAILABLE, plDb } from './plClient.js';

/**
 * Pepper Lists engines repository (PT-105, 2026-12-24 — Ramone's
 * approved order of 2026-11-27: inventory engine → fulfillment
 * engine → Phase 1B approval layer → connected back end).
 * Blueprint: Pepperlists One Post, Section 4A + Phase 1.
 *
 * Same dual-mode discipline as pepperListsCrossPostsRepo: Prisma
 * (the Pepper Lists database, via plDb) when a database is
 * available, an in-memory fallback with identical shapes when not.
 *
 * Concurrency discipline (the concurrent-purchase rule):
 *  - Prisma mode: reserve/release/consume run inside a transaction
 *    that takes SELECT … FOR UPDATE on the ListingInventory row, so
 *    two buyers racing the last unit serialize on the row — the
 *    second one re-reads quantityReserved AFTER the first commits
 *    and is refused. The version column is bumped on every write as
 *    a second, visible guard.
 *  - Memory mode: the check-and-set runs synchronously with no
 *    await between the availability check and the write, which is
 *    atomic on Node's single-threaded event loop.
 *
 * Reservation lifecycle: ACTIVE → EXPIRED (past expiresAt, swept
 * opportunistically on reads and before every reserve), ACTIVE →
 * RELEASED (buyer/seller/staff cancel — stock restored), ACTIVE →
 * CONSUMED (the sale completed — stock leaves: total and reserved
 * both drop). quantityReserved always equals the sum of ACTIVE
 * reservation quantities for the listing.
 */

function iso(value) {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

function toInventory(row) {
  if (!row) return null;
  return {
    id: row.id,
    connectionId: row.connectionId,
    listingReference: row.listingReference,
    sellerUserId: row.sellerUserId,
    quantityTotal: row.quantityTotal,
    quantityReserved: row.quantityReserved,
    quantityAvailable: Math.max(0, row.quantityTotal - row.quantityReserved),
    version: row.version,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function toReservation(row) {
  if (!row) return null;
  return {
    id: row.id,
    inventoryId: row.inventoryId,
    connectionId: row.connectionId,
    buyerUserId: row.buyerUserId ?? null,
    quantity: row.quantity,
    cartGroupId: row.cartGroupId ?? null,
    status: row.status,
    expiresAt: iso(row.expiresAt),
    orderId: row.orderId ?? null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function toJob(row) {
  if (!row) return null;
  return {
    id: row.id,
    orderId: row.orderId,
    connectionId: row.connectionId,
    listingReference: row.listingReference,
    sellerUserId: row.sellerUserId,
    buyerUserId: row.buyerUserId ?? null,
    cartGroupId: row.cartGroupId ?? null,
    status: row.status,
    steps: Array.isArray(row.steps) ? row.steps : [],
    trackingRef: row.trackingRef ?? null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

const prismaRepo = {
  async getInventoryByConnection(connectionId) {
    const row = await plDb().listingInventory.findUnique({ where: { connectionId } });
    return toInventory(row);
  },

  async upsertInventory({ connectionId, listingReference, sellerUserId, quantityTotal }) {
    const existing = await plDb().listingInventory.findUnique({ where: { connectionId } });
    if (!existing) {
      const row = await plDb().listingInventory.create({
        data: { connectionId, listingReference, sellerUserId, quantityTotal },
      });
      return { inventory: toInventory(row), conflict: false };
    }
    if (existing.sellerUserId !== sellerUserId) return { inventory: toInventory(existing), conflict: true };
    if (quantityTotal < existing.quantityReserved) return { inventory: toInventory(existing), conflict: true };
    const row = await plDb().listingInventory.update({
      where: { connectionId },
      data: { quantityTotal, listingReference, version: { increment: 1 } },
    });
    return { inventory: toInventory(row), conflict: false };
  },

  async tryReserve({ connectionId, buyerUserId, quantity, cartGroupId, expiresAt }) {
    return plDb().$transaction(async (tx) => {
      const rows = await tx.$queryRaw`
        SELECT * FROM "ListingInventory" WHERE "connectionId" = ${connectionId} FOR UPDATE`;
      const inv = rows[0];
      if (!inv) return { ok: false, reason: 'no_inventory' };
      if (inv.quantityTotal - inv.quantityReserved < quantity) {
        return { ok: false, reason: 'insufficient', inventory: toInventory(inv) };
      }
      const reservation = await tx.inventoryReservation.create({
        data: { inventoryId: inv.id, connectionId, buyerUserId: buyerUserId ?? null, quantity, cartGroupId: cartGroupId ?? null, expiresAt },
      });
      const updated = await tx.listingInventory.update({
        where: { id: inv.id },
        data: { quantityReserved: { increment: quantity }, version: { increment: 1 } },
      });
      return { ok: true, reservation: toReservation(reservation), inventory: toInventory(updated) };
    });
  },

  async settleReservation(id, toStatus, { orderId } = {}) {
    return plDb().$transaction(async (tx) => {
      const reservation = await tx.inventoryReservation.findUnique({ where: { id } });
      if (!reservation) return { ok: false, reason: 'not_found' };
      if (reservation.status !== 'ACTIVE') return { ok: false, reason: 'not_active', reservation: toReservation(reservation) };
      const rows = await tx.$queryRaw`
        SELECT * FROM "ListingInventory" WHERE "id" = ${reservation.inventoryId}::uuid FOR UPDATE`;
      const inv = rows[0];
      const data = { quantityReserved: { decrement: reservation.quantity }, version: { increment: 1 } };
      if (toStatus === 'CONSUMED') data.quantityTotal = { decrement: reservation.quantity };
      const updatedInv = await tx.listingInventory.update({ where: { id: inv.id }, data });
      const updated = await tx.inventoryReservation.update({
        where: { id },
        data: { status: toStatus, ...(orderId ? { orderId } : {}) },
      });
      return { ok: true, reservation: toReservation(updated), inventory: toInventory(updatedInv) };
    });
  },

  async listExpiredActive(now) {
    const rows = await plDb().inventoryReservation.findMany({
      where: { status: 'ACTIVE', expiresAt: { lt: now } },
      orderBy: { expiresAt: 'asc' },
      take: 200,
    });
    return rows.map(toReservation);
  },

  async getReservation(id) {
    const row = await plDb().inventoryReservation.findUnique({ where: { id } });
    return toReservation(row);
  },

  async createFulfillmentJob(data) {
    const existing = await plDb().fulfillmentJob.findUnique({ where: { orderId: data.orderId } });
    if (existing) return { job: toJob(existing), duplicate: true };
    const row = await plDb().fulfillmentJob.create({ data });
    return { job: toJob(row), duplicate: false };
  },

  async getFulfillmentJob(id) {
    const row = await plDb().fulfillmentJob.findUnique({ where: { id } });
    return toJob(row);
  },

  async updateFulfillmentJob(id, data) {
    const row = await plDb().fulfillmentJob.update({ where: { id }, data });
    return toJob(row);
  },

  async listFulfillmentJobsByGroup(cartGroupId) {
    const rows = await plDb().fulfillmentJob.findMany({
      where: { cartGroupId },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(toJob);
  },
};

const memoryInventories = [];
const memoryReservations = [];
const memoryJobs = [];

const memoryRepo = {
  async getInventoryByConnection(connectionId) {
    return toInventory(memoryInventories.find((r) => r.connectionId === connectionId) || null);
  },

  async upsertInventory({ connectionId, listingReference, sellerUserId, quantityTotal }) {
    const existing = memoryInventories.find((r) => r.connectionId === connectionId);
    if (!existing) {
      const now = new Date().toISOString();
      const row = {
        id: createId(), connectionId, listingReference, sellerUserId,
        quantityTotal, quantityReserved: 0, version: 0, createdAt: now, updatedAt: now,
      };
      memoryInventories.push(row);
      return { inventory: toInventory(row), conflict: false };
    }
    if (existing.sellerUserId !== sellerUserId) return { inventory: toInventory(existing), conflict: true };
    if (quantityTotal < existing.quantityReserved) return { inventory: toInventory(existing), conflict: true };
    existing.quantityTotal = quantityTotal;
    existing.listingReference = listingReference;
    existing.version += 1;
    existing.updatedAt = new Date().toISOString();
    return { inventory: toInventory(existing), conflict: false };
  },

  // Synchronous check-and-set: no await between the availability
  // check and the write, so a second caller cannot interleave.
  async tryReserve({ connectionId, buyerUserId, quantity, cartGroupId, expiresAt }) {
    const inv = memoryInventories.find((r) => r.connectionId === connectionId);
    if (!inv) return { ok: false, reason: 'no_inventory' };
    if (inv.quantityTotal - inv.quantityReserved < quantity) {
      return { ok: false, reason: 'insufficient', inventory: toInventory(inv) };
    }
    const now = new Date().toISOString();
    const reservation = {
      id: createId(), inventoryId: inv.id, connectionId,
      buyerUserId: buyerUserId ?? null, quantity, cartGroupId: cartGroupId ?? null,
      status: 'ACTIVE', expiresAt: expiresAt instanceof Date ? expiresAt.toISOString() : String(expiresAt),
      orderId: null, createdAt: now, updatedAt: now,
    };
    memoryReservations.push(reservation);
    inv.quantityReserved += quantity;
    inv.version += 1;
    inv.updatedAt = now;
    return { ok: true, reservation: toReservation(reservation), inventory: toInventory(inv) };
  },

  async settleReservation(id, toStatus, { orderId } = {}) {
    const reservation = memoryReservations.find((r) => r.id === id);
    if (!reservation) return { ok: false, reason: 'not_found' };
    if (reservation.status !== 'ACTIVE') return { ok: false, reason: 'not_active', reservation: toReservation(reservation) };
    const inv = memoryInventories.find((r) => r.id === reservation.inventoryId);
    if (inv) {
      inv.quantityReserved -= reservation.quantity;
      if (toStatus === 'CONSUMED') inv.quantityTotal -= reservation.quantity;
      inv.version += 1;
      inv.updatedAt = new Date().toISOString();
    }
    reservation.status = toStatus;
    if (orderId) reservation.orderId = orderId;
    reservation.updatedAt = new Date().toISOString();
    return { ok: true, reservation: toReservation(reservation), inventory: inv ? toInventory(inv) : null };
  },

  async listExpiredActive(now) {
    const cutoff = now instanceof Date ? now.toISOString() : String(now);
    return memoryReservations
      .filter((r) => r.status === 'ACTIVE' && String(r.expiresAt) < cutoff)
      .sort((a, b) => String(a.expiresAt).localeCompare(String(b.expiresAt)))
      .slice(0, 200)
      .map(toReservation);
  },

  async getReservation(id) {
    return toReservation(memoryReservations.find((r) => r.id === id) || null);
  },

  async createFulfillmentJob(data) {
    const existing = memoryJobs.find((r) => r.orderId === data.orderId);
    if (existing) return { job: toJob(existing), duplicate: true };
    const now = new Date().toISOString();
    const row = {
      id: createId(), steps: [], trackingRef: null, status: 'QUEUED',
      cartGroupId: null, buyerUserId: null, ...data, createdAt: now, updatedAt: now,
    };
    memoryJobs.push(row);
    return { job: toJob(row), duplicate: false };
  },

  async getFulfillmentJob(id) {
    return toJob(memoryJobs.find((r) => r.id === id) || null);
  },

  async updateFulfillmentJob(id, data) {
    const row = memoryJobs.find((r) => r.id === id);
    if (!row) return null;
    Object.assign(row, data);
    row.updatedAt = new Date().toISOString();
    return toJob(row);
  },

  async listFulfillmentJobsByGroup(cartGroupId) {
    return memoryJobs.filter((r) => r.cartGroupId === cartGroupId).map(toJob);
  },
};

/**
 * Honest degradation until the operator migration runs: the PL
 * engines tables are created by `prisma migrate deploy --schema
 * prisma-pl/schema.prisma` against the production database — an
 * operator step that is deliberately NOT part of the deploy build
 * (see the prisma-pl schema header). Until it has run, Prisma
 * answers P2021/P2022 (missing table/column) or the generated
 * client lacks the models; both become a plain 503 with the exact
 * reason instead of a 500, so the surface never lies about being
 * live before it is.
 */
function enginesDbPending(error) {
  const missing = error && (
    error.code === 'P2021' || error.code === 'P2022'
    || (error instanceof TypeError && /is not a function|Cannot read propert/.test(error.message))
  );
  if (!missing) return error;
  const wrapped = new Error('Pepper Lists engines are built and deployed; their database tables are created by the operator migration step (db:migrate:pl), which has not run on this database yet');
  wrapped.status = 503;
  wrapped.code = 'engines_db_pending';
  return wrapped;
}

function withDbPendingGuard(repo) {
  return new Proxy(repo, {
    get(target, prop) {
      const value = target[prop];
      if (typeof value !== 'function') return value;
      return async (...args) => {
        try {
          return await value.apply(target, args);
        } catch (error) {
          throw enginesDbPending(error);
        }
      };
    },
  });
}

export const enginesRepo = PL_DB_AVAILABLE ? withDbPendingGuard(prismaRepo) : memoryRepo;
