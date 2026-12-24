import { enginesRepo } from '../db/pepperListsEnginesRepo.js';

/**
 * Pepper Lists inventory engine (PT-105, 2026-12-24 — Ramone's
 * approved order of 2026-11-27; One Post blueprint Phase 1).
 *
 * Stock counts stay honest across channels: a buyer reserves stock
 * for a bounded window (default 15 minutes); an expired reservation
 * restores the stock automatically; a cancelled reservation restores
 * it immediately; a completed sale consumes it. The repository does
 * the concurrency work (row lock in Prisma mode, synchronous
 * check-and-set in memory mode) — this service owns the lifecycle
 * rules and the opportunistic expiry sweep, which runs on reads and
 * before every new reservation so no scheduler is required.
 */

export const RESERVATION_TTL_MS = 15 * 60 * 1000;

function serviceError(status, code, message) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
}

/** Release every ACTIVE reservation whose window has closed. */
export async function sweepExpiredReservations(now = new Date()) {
  const expired = await enginesRepo.listExpiredActive(now);
  let swept = 0;
  for (const reservation of expired) {
    const result = await enginesRepo.settleReservation(reservation.id, 'EXPIRED');
    if (result.ok) swept += 1;
  }
  return swept;
}

export async function getInventory(connectionId) {
  await sweepExpiredReservations();
  return enginesRepo.getInventoryByConnection(connectionId);
}

export async function setInventory({ connectionId, listingReference, sellerUserId, quantityTotal }) {
  if (!Number.isInteger(quantityTotal) || quantityTotal < 0) {
    throw serviceError(422, 'invalid_quantity', 'quantityTotal must be a whole number of 0 or more');
  }
  const { inventory, conflict } = await enginesRepo.upsertInventory({
    connectionId, listingReference, sellerUserId, quantityTotal,
  });
  if (conflict) {
    throw serviceError(409, 'inventory_conflict', 'This listing inventory belongs to another seller, or the new total is below the quantity already reserved');
  }
  return inventory;
}

export async function reserveStock({ connectionId, buyerUserId, quantity = 1, cartGroupId = null }) {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw serviceError(422, 'invalid_quantity', 'quantity must be a whole number of 1 or more');
  }
  await sweepExpiredReservations();
  const existing = await enginesRepo.getInventoryByConnection(connectionId);
  if (!existing) {
    throw serviceError(404, 'no_inventory', 'This listing has no inventory record — the seller has not set a quantity yet');
  }
  if (existing.sellerUserId === buyerUserId) {
    throw serviceError(400, 'own_listing', 'A seller cannot reserve their own listing');
  }
  const expiresAt = new Date(Date.now() + RESERVATION_TTL_MS);
  const result = await enginesRepo.tryReserve({ connectionId, buyerUserId, quantity, cartGroupId, expiresAt });
  if (!result.ok) {
    if (result.reason === 'insufficient') {
      throw serviceError(409, 'insufficient_stock', 'Not enough unreserved stock left on this listing');
    }
    throw serviceError(404, 'no_inventory', 'This listing has no inventory record');
  }
  return result;
}

/** Cancel a reservation — the stock goes back immediately. */
export async function releaseReservation(id) {
  const result = await enginesRepo.settleReservation(id, 'RELEASED');
  if (!result.ok) {
    if (result.reason === 'not_found') throw serviceError(404, 'not_found', 'Reservation not found');
    throw serviceError(409, 'not_active', 'This reservation is no longer active');
  }
  return result;
}

/** The sale completed — the reserved stock leaves for good. */
export async function consumeReservation(id, { orderId } = {}) {
  const result = await enginesRepo.settleReservation(id, 'CONSUMED', { orderId });
  if (!result.ok) {
    if (result.reason === 'not_found') throw serviceError(404, 'not_found', 'Reservation not found');
    throw serviceError(409, 'not_active', 'This reservation is no longer active');
  }
  return result;
}

export async function getReservation(id) {
  await sweepExpiredReservations();
  return enginesRepo.getReservation(id);
}
