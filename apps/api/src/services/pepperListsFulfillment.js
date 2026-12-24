import { enginesRepo } from '../db/pepperListsEnginesRepo.js';
import { getOrderById } from '../db/paymentsRailsRepo.js';

/**
 * Pepper Lists fulfillment engine (PT-105, 2026-12-24 — Ramone's
 * approved order of 2026-11-27; One Post blueprint Phase 1).
 *
 * One fulfillment job per protected-payment order. The status flow
 * is a closed map — a job can only move along it, every move appends
 * a step record (who, when, from → to, note), and a terminal job
 * (DELIVERED / CANCELLED) never moves again. Multi-seller carts
 * segment naturally: each order carries its own seller, and the
 * cartGroupId ties the segments of one cart together for the
 * group view.
 */

export const FULFILLMENT_FLOW = {
  QUEUED: ['PICKING', 'CANCELLED'],
  PICKING: ['PACKED', 'CANCELLED'],
  PACKED: ['READY', 'SHIPPED', 'CANCELLED'],
  READY: ['DELIVERED', 'CANCELLED'],
  SHIPPED: ['OUT_FOR_DELIVERY', 'DELIVERED'],
  OUT_FOR_DELIVERY: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

function serviceError(status, code, message) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
}

export async function createFulfillmentForOrder({ orderId, cartGroupId = null }, actor) {
  const order = await getOrderById(orderId);
  if (!order) throw serviceError(404, 'order_not_found', 'Order not found');
  const isSeller = order.sellerUserId === actor.id;
  if (!isSeller && !actor.isStaff) {
    throw serviceError(403, 'not_your_order', 'Only the seller of this order (or staff) can open its fulfillment job');
  }
  const { job, duplicate } = await enginesRepo.createFulfillmentJob({
    orderId: order.id,
    connectionId: order.listingConnectionId,
    listingReference: order.listingReference,
    sellerUserId: order.sellerUserId,
    buyerUserId: order.buyerUserId ?? null,
    cartGroupId,
    steps: [{
      status: 'QUEUED', at: new Date().toISOString(), by: actor.id,
      note: 'Fulfillment job opened',
    }],
  });
  return { job, duplicate };
}

export async function advanceFulfillment(id, { status, trackingRef, note }, actor) {
  const job = await enginesRepo.getFulfillmentJob(id);
  if (!job) throw serviceError(404, 'not_found', 'Fulfillment job not found');
  const isSeller = job.sellerUserId === actor.id;
  if (!isSeller && !actor.isStaff) {
    throw serviceError(403, 'not_your_job', 'Only the seller of this job (or staff) can advance it');
  }
  const allowed = FULFILLMENT_FLOW[job.status] || [];
  if (!allowed.includes(status)) {
    throw serviceError(409, 'invalid_transition', `A job in ${job.status} cannot move to ${status}. Allowed: ${allowed.join(', ') || 'none — this job is finished'}`);
  }
  const steps = [...job.steps, {
    status, at: new Date().toISOString(), by: actor.id, note: note ?? null,
  }];
  const updated = await enginesRepo.updateFulfillmentJob(id, {
    status,
    steps,
    ...(trackingRef ? { trackingRef } : {}),
  });
  return updated;
}

export async function getFulfillment(id, actor) {
  const job = await enginesRepo.getFulfillmentJob(id);
  if (!job) return null;
  const isParty = job.sellerUserId === actor.id || job.buyerUserId === actor.id;
  if (!isParty && !actor.isStaff) {
    throw serviceError(403, 'not_your_job', 'This fulfillment job belongs to another seller and buyer');
  }
  return job;
}

/** Multi-seller segmentation view: every seller's job for one cart. */
export async function getFulfillmentGroup(cartGroupId, actor) {
  const jobs = await enginesRepo.listFulfillmentJobsByGroup(cartGroupId);
  if (actor.isStaff) return jobs;
  return jobs.filter((job) => job.sellerUserId === actor.id || job.buyerUserId === actor.id);
}
