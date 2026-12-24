import { createId } from '../data/store.js';
import { PL_DB_AVAILABLE, plDb } from './plClient.js';

/**
 * Pepper Lists — Phase 1B approval layer repository (PT-105,
 * 2026-12-24; Ramone's directive 2026-11-27, Pepperlists One Post
 * blueprint Section 4A).
 *
 * ONE queue for everything that needs a decision inside the
 * marketplace — listings, customer ads, channel posts, seller
 * payouts — replacing the disconnected side queues. Invariants:
 *  - a decided item never changes again (decide refuses a non-
 *    PENDING item with a conflict, like the cross-post outcomes);
 *  - every enqueue and every decision writes an audit row in the
 *    same operation, so the queue and its audit log cannot drift.
 *
 * Dual-mode like the other Pepper Lists repositories: Prisma via
 * plDb when a database is available, in-memory fallback otherwise.
 */

function iso(value) {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

function toItem(row) {
  if (!row) return null;
  return {
    id: row.id,
    kind: row.kind,
    subjectRef: row.subjectRef,
    connectionId: row.connectionId ?? null,
    sellerUserId: row.sellerUserId ?? null,
    summary: row.summary,
    payload: row.payload && typeof row.payload === 'object' ? row.payload : {},
    status: row.status,
    decidedById: row.decidedById ?? null,
    decisionNote: row.decisionNote ?? null,
    decidedAt: iso(row.decidedAt),
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function toAudit(row) {
  if (!row) return null;
  return {
    id: row.id,
    itemId: row.itemId,
    actorId: row.actorId ?? null,
    action: row.action,
    detail: row.detail ?? null,
    createdAt: iso(row.createdAt),
  };
}

const prismaRepo = {
  async createItem(data, actorId) {
    return plDb().$transaction(async (tx) => {
      const item = await tx.pepperApprovalItem.create({ data });
      await tx.pepperApprovalAudit.create({
        data: { itemId: item.id, actorId: actorId ?? null, action: 'ENQUEUED', detail: data.summary },
      });
      return toItem(item);
    });
  },
  async getItem(id) {
    const row = await plDb().pepperApprovalItem.findUnique({ where: { id } });
    return toItem(row);
  },
  async listItems({ status, kind, sellerUserId, limit = 100 } = {}) {
    const where = {
      ...(status ? { status } : {}),
      ...(kind ? { kind } : {}),
      ...(sellerUserId ? { sellerUserId } : {}),
    };
    const rows = await plDb().pepperApprovalItem.findMany({
      where, orderBy: { createdAt: 'desc' }, take: Math.min(limit, 200),
    });
    return rows.map(toItem);
  },
  async decide(id, { status, decidedById, decisionNote }) {
    return plDb().$transaction(async (tx) => {
      const existing = await tx.pepperApprovalItem.findUnique({ where: { id } });
      if (!existing) return { item: null, conflict: false };
      if (existing.status !== 'PENDING') return { item: toItem(existing), conflict: true };
      const item = await tx.pepperApprovalItem.update({
        where: { id },
        data: { status, decidedById, decisionNote: decisionNote ?? null, decidedAt: new Date() },
      });
      await tx.pepperApprovalAudit.create({
        data: { itemId: id, actorId: decidedById, action: status, detail: decisionNote ?? null },
      });
      return { item: toItem(item), conflict: false };
    });
  },
  async listAudit(itemId) {
    const rows = await plDb().pepperApprovalAudit.findMany({
      where: { itemId }, orderBy: { createdAt: 'asc' },
    });
    return rows.map(toAudit);
  },
};

const memoryItems = [];
const memoryAudit = [];

const memoryRepo = {
  async createItem(data, actorId) {
    const now = new Date().toISOString();
    const item = {
      id: createId(), payload: {}, connectionId: null, sellerUserId: null,
      status: 'PENDING', decidedById: null, decisionNote: null, decidedAt: null,
      ...data, createdAt: now, updatedAt: now,
    };
    memoryItems.push(item);
    memoryAudit.push({
      id: createId(), itemId: item.id, actorId: actorId ?? null,
      action: 'ENQUEUED', detail: data.summary, createdAt: now,
    });
    return toItem(item);
  },
  async getItem(id) {
    return toItem(memoryItems.find((r) => r.id === id) || null);
  },
  async listItems({ status, kind, sellerUserId, limit = 100 } = {}) {
    return memoryItems
      .filter((r) => (!status || r.status === status) && (!kind || r.kind === kind) && (!sellerUserId || r.sellerUserId === sellerUserId))
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
      .slice(0, Math.min(limit, 200))
      .map(toItem);
  },
  async decide(id, { status, decidedById, decisionNote }) {
    const item = memoryItems.find((r) => r.id === id);
    if (!item) return { item: null, conflict: false };
    if (item.status !== 'PENDING') return { item: toItem(item), conflict: true };
    item.status = status;
    item.decidedById = decidedById;
    item.decisionNote = decisionNote ?? null;
    item.decidedAt = new Date().toISOString();
    item.updatedAt = item.decidedAt;
    memoryAudit.push({
      id: createId(), itemId: id, actorId: decidedById,
      action: status, detail: decisionNote ?? null, createdAt: item.decidedAt,
    });
    return { item: toItem(item), conflict: false };
  },
  async listAudit(itemId) {
    return memoryAudit.filter((r) => r.itemId === itemId).map(toAudit);
  },
};

/**
 * Same honest degradation as the engines repository: until the
 * operator migration (db:migrate:pl) creates the approval tables
 * on this database, calls answer a plain 503 naming the pending
 * step instead of a 500.
 */
function approvalsDbPending(error) {
  const missing = error && (
    error.code === 'P2021' || error.code === 'P2022'
    || (error instanceof TypeError && /is not a function|Cannot read propert/.test(error.message))
  );
  if (!missing) return error;
  const wrapped = new Error('The Pepper approval queue is built and deployed; its database tables are created by the operator migration step (db:migrate:pl), which has not run on this database yet');
  wrapped.status = 503;
  wrapped.code = 'approvals_db_pending';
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
          throw approvalsDbPending(error);
        }
      };
    },
  });
}

export const approvalsRepo = PL_DB_AVAILABLE ? withDbPendingGuard(prismaRepo) : memoryRepo;
