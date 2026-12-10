import { randomBytes, randomUUID } from 'node:crypto';
import { DATABASE_ENABLED, db } from './client.js';

/**
 * Top Speed 360 Care repository (PT-424, 2026-12-09). Same dual-mode
 * discipline as pulseStreetRepo: Prisma when DATABASE_URL is set, an
 * in-memory fallback with identical shapes when it is not.
 *
 * Invariants enforced here:
 *  - careRef values are generated here ('C36-' + 6 uppercase
 *    alphanumerics) and are unique;
 *  - every record creation writes its audit row in the SAME flow
 *    (a Prisma transaction in database mode), exactly as the 360 Care
 *    scaffold's server did;
 *  - records are account-isolated: accountId is the existing Service
 *    OS customer account the record belongs to. No parallel account
 *    or tenant system exists in this module.
 */

function iso(value) {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString() : value;
}

function dateOnly(value) {
  if (value == null) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

const REF_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
function makeRef() {
  const bytes = randomBytes(6);
  let out = 'C36-';
  for (let i = 0; i < 6; i += 1) out += REF_ALPHABET[bytes[i] % REF_ALPHABET.length];
  return out;
}

function makeCreditRef() {
  const bytes = randomBytes(6);
  let out = 'CCR-';
  for (let i = 0; i < 6; i += 1) out += REF_ALPHABET[bytes[i] % REF_ALPHABET.length];
  return out;
}

function creditFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    entryRef: row.entryRef,
    accountId: row.accountId,
    type: row.type,
    amountCents: row.amountCents,
    idempotencyKey: row.idempotencyKey,
    note: row.note ?? '',
    expiresAt: iso(row.expiresAt),
    isDemo: Boolean(row.isDemo),
    createdById: row.createdById ?? null,
    createdAt: iso(row.createdAt),
  };
}

function recordFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    careRef: row.careRef,
    accountId: row.accountId,
    kind: row.kind,
    title: row.title,
    status: row.status,
    notes: row.notes ?? '',
    assetId: row.assetId ?? null,
    amountCents: row.amountCents ?? null,
    dueDate: dateOnly(row.dueDate),
    meta: row.meta ?? {},
    isDemo: Boolean(row.isDemo),
    createdById: row.createdById ?? null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function auditFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    accountId: row.accountId,
    recordId: row.recordId ?? null,
    action: row.action,
    actorId: row.actorId ?? null,
    createdAt: iso(row.createdAt),
  };
}

const prismaRepo = {
  async createRecordWithAudit(data, actorId) {
    const client = db();
    return client.$transaction(async (tx) => {
      let record = null;
      for (let attempt = 0; attempt < 5; attempt += 1) {
        try {
          record = await tx.care360Record.create({
            data: {
              careRef: makeRef(),
              accountId: data.accountId,
              kind: data.kind,
              title: data.title,
              status: data.status,
              notes: data.notes ?? '',
              assetId: data.assetId ?? null,
              amountCents: data.amountCents ?? null,
              dueDate: data.dueDate ? new Date(`${data.dueDate}T00:00:00.000Z`) : null,
              meta: data.meta ?? {},
              isDemo: Boolean(data.isDemo),
              createdById: actorId ?? null,
            },
          });
          break;
        } catch (error) {
          if (error?.code === 'P2002' && attempt < 4) continue;
          throw error;
        }
      }
      await tx.care360Audit.create({
        data: {
          accountId: data.accountId,
          recordId: record.id,
          action: 'create',
          actorId: actorId ?? null,
        },
      });
      return recordFromDb(record);
    });
  },

  async getRecord(id) {
    const row = await db().care360Record.findUnique({ where: { id } });
    return recordFromDb(row);
  },

  async listRecords(kind, accountId, limit = 200) {
    const rows = await db().care360Record.findMany({
      where: { kind, ...(accountId ? { accountId } : {}) },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return rows.map(recordFromDb);
  },

  async listRecordsByAsset(assetId, kind) {
    const rows = await db().care360Record.findMany({
      where: { assetId, ...(kind ? { kind } : {}) },
      orderBy: { createdAt: 'desc' },
      take: 500,
    });
    return rows.map(recordFromDb);
  },

  async findByCareRef(careRef) {
    const row = await db().care360Record.findUnique({ where: { careRef } });
    return recordFromDb(row);
  },

  async countByKind() {
    const rows = await db().care360Record.groupBy({ by: ['kind'], _count: { _all: true } });
    const out = {};
    for (const row of rows) out[row.kind] = row._count._all;
    return out;
  },

  async listMembershipLedger(accountId) {
    const rows = await db().care360Record.findMany({
      where: { kind: 'memberships', ...(accountId ? { accountId } : {}) },
      orderBy: { createdAt: 'desc' },
      take: 500,
    });
    return rows.map(recordFromDb);
  },

  async countVisits(membershipRef, accountId) {
    return db().care360Record.count({
      where: {
        accountId,
        kind: { in: ['bookings', 'maintenance', 'inspections'] },
        status: { in: ['scheduled', 'active', 'completed'] },
        meta: { path: ['membershipRef'], equals: membershipRef },
      },
    });
  },

  async listAudit(limit = 50) {
    const rows = await db().care360Audit.findMany({ orderBy: { createdAt: 'desc' }, take: limit });
    return rows.map(auditFromDb);
  },

  async countAudit() {
    return db().care360Audit.count();
  },

  // ─── Promotional credit ledger (append-only) ──────────────────────

  async appendCreditEntry(data, actorId) {
    const client = db();
    return client.$transaction(async (tx) => {
      const existing = await tx.care360CreditEntry.findUnique({
        where: { idempotencyKey: data.idempotencyKey },
      });
      if (existing) return { entry: creditFromDb(existing), duplicate: true, balance: null };
      const prior = await tx.care360CreditEntry.findMany({
        where: { accountId: data.accountId },
        select: { amountCents: true },
      });
      const balance = prior.reduce((sum, e) => sum + e.amountCents, 0) + data.amountCents;
      if (balance < 0) {
        const err = new Error('Credit balance can never go negative');
        err.status = 409;
        err.code = 'NEGATIVE_BALANCE';
        throw err;
      }
      let entry = null;
      for (let attempt = 0; attempt < 5; attempt += 1) {
        try {
          entry = await tx.care360CreditEntry.create({
            data: {
              entryRef: makeCreditRef(),
              accountId: data.accountId,
              type: data.type,
              amountCents: data.amountCents,
              idempotencyKey: data.idempotencyKey,
              note: data.note ?? '',
              expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
              isDemo: Boolean(data.isDemo),
              createdById: actorId ?? null,
            },
          });
          break;
        } catch (error) {
          if (error?.code === 'P2002' && attempt < 4) continue;
          throw error;
        }
      }
      await tx.care360Audit.create({
        data: {
          accountId: data.accountId,
          recordId: null,
          action: data.type === 'grant' ? 'credit-grant' : 'credit-redemption',
          actorId: actorId ?? null,
        },
      });
      return { entry: creditFromDb(entry), duplicate: false, balance };
    });
  },

  async listCreditEntries(accountId, limit = 200) {
    const rows = await db().care360CreditEntry.findMany({
      where: { accountId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return rows.map(creditFromDb);
  },

  async creditBalance(accountId) {
    const rows = await db().care360CreditEntry.findMany({
      where: { accountId },
      select: { amountCents: true },
    });
    return rows.reduce((sum, e) => sum + e.amountCents, 0);
  },

  // ─── Booking-record status transition (optimistic concurrency) ────
  // The update only lands when the row still carries the status the
  // caller read (updateMany on id + current status); a concurrent
  // change makes the count 0 and the caller gets a 409. The audit row
  // is written in the same transaction.

  async transitionRecordStatus(id, nextStatus, actorId) {
    const client = db();
    return client.$transaction(async (tx) => {
      const current = await tx.care360Record.findUnique({ where: { id } });
      if (!current) return { missing: true };
      const updated = await tx.care360Record.updateMany({
        where: { id, status: current.status },
        data: { status: nextStatus },
      });
      if (updated.count !== 1) return { conflict: true, current: recordFromDb(current) };
      await tx.care360Audit.create({
        data: {
          accountId: current.accountId,
          recordId: id,
          action: 'booking-status',
          actorId: actorId ?? null,
        },
      });
      const fresh = await tx.care360Record.findUnique({ where: { id } });
      return { record: recordFromDb(fresh), from: current.status };
    });
  },

  async setRecordStatusWithAudit(id, nextStatus, action, actorId) {
    const client = db();
    return client.$transaction(async (tx) => {
      const current = await tx.care360Record.findUnique({ where: { id } });
      if (!current) return { missing: true };
      const updated = await tx.care360Record.updateMany({
        where: { id, status: current.status },
        data: { status: nextStatus },
      });
      if (updated.count !== 1) return { conflict: true, current: recordFromDb(current) };
      await tx.care360Audit.create({
        data: { accountId: current.accountId, recordId: id, action, actorId: actorId ?? null },
      });
      const fresh = await tx.care360Record.findUnique({ where: { id } });
      return { record: recordFromDb(fresh), from: current.status };
    });
  },

  // ─── Marketplace: approve exactly one quote for a request ─────────
  // Transactional: the chosen estimate is marked quote-approved and
  // every other bid for the same request (same account + requestRef)
  // is marked superseded, in one transaction.

  async approveMarketplaceQuote(estimateId, actorId) {
    const client = db();
    return client.$transaction(async (tx) => {
      const chosen = await tx.care360Record.findUnique({ where: { id: estimateId } });
      if (!chosen || chosen.kind !== 'estimates') return { missing: true };
      const meta = chosen.meta ?? {};
      const requestRef = meta.requestRef ?? null;
      const siblings = requestRef
        ? await tx.care360Record.findMany({
          where: { accountId: chosen.accountId, kind: 'estimates' },
        })
        : [chosen];
      for (const sibling of siblings) {
        const sMeta = sibling.meta ?? {};
        if (requestRef && sMeta.requestRef !== requestRef) continue;
        const nextMeta = sibling.id === estimateId
          ? { ...sMeta, marketplaceStage: 'quote-approved', superseded: false }
          : { ...sMeta, marketplaceStage: 'comparison', superseded: true };
        await tx.care360Record.update({
          where: { id: sibling.id },
          data: sibling.id === estimateId
            ? { meta: nextMeta, status: 'active' }
            : { meta: nextMeta },
        });
      }
      await tx.care360Audit.create({
        data: {
          accountId: chosen.accountId,
          recordId: estimateId,
          action: 'marketplace-quote-approved',
          actorId: actorId ?? null,
        },
      });
      const fresh = await tx.care360Record.findUnique({ where: { id: estimateId } });
      return { record: recordFromDb(fresh) };
    });
  },
};

// ─── In-memory fallback (identical shapes, no DATABASE_URL) ─────────

const memoryRecords = [];
const memoryAudit = [];
const memoryCredits = [];

const memoryRepo = {
  async createRecordWithAudit(data, actorId) {
    const now = new Date().toISOString();
    const record = {
      id: randomUUID(),
      careRef: makeRef(),
      accountId: data.accountId,
      kind: data.kind,
      title: data.title,
      status: data.status,
      notes: data.notes ?? '',
      assetId: data.assetId ?? null,
      amountCents: data.amountCents ?? null,
      dueDate: data.dueDate ?? null,
      meta: data.meta ?? {},
      isDemo: Boolean(data.isDemo),
      createdById: actorId ?? null,
      createdAt: now,
      updatedAt: now,
    };
    memoryRecords.unshift(record);
    memoryAudit.unshift({
      id: randomUUID(),
      accountId: data.accountId,
      recordId: record.id,
      action: 'create',
      actorId: actorId ?? null,
      createdAt: now,
    });
    return { ...record };
  },

  async getRecord(id) {
    const row = memoryRecords.find((r) => r.id === id);
    return row ? { ...row } : null;
  },

  async listRecords(kind, accountId, limit = 200) {
    return memoryRecords
      .filter((r) => r.kind === kind && (!accountId || r.accountId === accountId))
      .slice(0, limit)
      .map((r) => ({ ...r }));
  },

  async listRecordsByAsset(assetId, kind) {
    return memoryRecords
      .filter((r) => r.assetId === assetId && (!kind || r.kind === kind))
      .slice(0, 500)
      .map((r) => ({ ...r }));
  },

  async findByCareRef(careRef) {
    const row = memoryRecords.find((r) => r.careRef === careRef);
    return row ? { ...row } : null;
  },

  async countByKind() {
    const out = {};
    for (const r of memoryRecords) out[r.kind] = (out[r.kind] || 0) + 1;
    return out;
  },

  async listMembershipLedger(accountId) {
    return memoryRecords
      .filter((r) => r.kind === 'memberships' && (!accountId || r.accountId === accountId))
      .slice(0, 500)
      .map((r) => ({ ...r }));
  },

  async countVisits(membershipRef, accountId) {
    return memoryRecords.filter((r) => r.accountId === accountId
      && ['bookings', 'maintenance', 'inspections'].includes(r.kind)
      && ['scheduled', 'active', 'completed'].includes(r.status)
      && r.meta?.membershipRef === membershipRef).length;
  },

  async listAudit(limit = 50) {
    return memoryAudit.slice(0, limit).map((a) => ({ ...a }));
  },

  async countAudit() {
    return memoryAudit.length;
  },

  async appendCreditEntry(data, actorId) {
    const existing = memoryCredits.find((e) => e.idempotencyKey === data.idempotencyKey);
    if (existing) return { entry: { ...existing }, duplicate: true, balance: null };
    const balance = memoryCredits
      .filter((e) => e.accountId === data.accountId)
      .reduce((sum, e) => sum + e.amountCents, 0) + data.amountCents;
    if (balance < 0) {
      const err = new Error('Credit balance can never go negative');
      err.status = 409;
      err.code = 'NEGATIVE_BALANCE';
      throw err;
    }
    const now = new Date().toISOString();
    const entry = {
      id: randomUUID(),
      entryRef: makeCreditRef(),
      accountId: data.accountId,
      type: data.type,
      amountCents: data.amountCents,
      idempotencyKey: data.idempotencyKey,
      note: data.note ?? '',
      expiresAt: data.expiresAt ?? null,
      isDemo: Boolean(data.isDemo),
      createdById: actorId ?? null,
      createdAt: now,
    };
    memoryCredits.unshift(entry);
    memoryAudit.unshift({
      id: randomUUID(),
      accountId: data.accountId,
      recordId: null,
      action: data.type === 'grant' ? 'credit-grant' : 'credit-redemption',
      actorId: actorId ?? null,
      createdAt: now,
    });
    return { entry: { ...entry }, duplicate: false, balance };
  },

  async listCreditEntries(accountId, limit = 200) {
    return memoryCredits
      .filter((e) => e.accountId === accountId)
      .slice(0, limit)
      .map((e) => ({ ...e }));
  },

  async creditBalance(accountId) {
    return memoryCredits
      .filter((e) => e.accountId === accountId)
      .reduce((sum, e) => sum + e.amountCents, 0);
  },

  async transitionRecordStatus(id, nextStatus, actorId) {
    const current = memoryRecords.find((r) => r.id === id);
    if (!current) return { missing: true };
    const from = current.status;
    current.status = nextStatus;
    current.updatedAt = new Date().toISOString();
    memoryAudit.unshift({
      id: randomUUID(),
      accountId: current.accountId,
      recordId: id,
      action: 'booking-status',
      actorId: actorId ?? null,
      createdAt: new Date().toISOString(),
    });
    return { record: { ...current }, from };
  },

  async setRecordStatusWithAudit(id, nextStatus, action, actorId) {
    const current = memoryRecords.find((r) => r.id === id);
    if (!current) return { missing: true };
    const from = current.status;
    current.status = nextStatus;
    current.updatedAt = new Date().toISOString();
    memoryAudit.unshift({
      id: randomUUID(),
      accountId: current.accountId,
      recordId: id,
      action,
      actorId: actorId ?? null,
      createdAt: new Date().toISOString(),
    });
    return { record: { ...current }, from };
  },

  async approveMarketplaceQuote(estimateId, actorId) {
    const chosen = memoryRecords.find((r) => r.id === estimateId);
    if (!chosen || chosen.kind !== 'estimates') return { missing: true };
    const requestRef = chosen.meta?.requestRef ?? null;
    for (const sibling of memoryRecords) {
      if (sibling.kind !== 'estimates' || sibling.accountId !== chosen.accountId) continue;
      if (requestRef && sibling.meta?.requestRef !== requestRef) continue;
      if (sibling.id === estimateId) {
        sibling.meta = { ...sibling.meta, marketplaceStage: 'quote-approved', superseded: false };
        sibling.status = 'active';
      } else {
        sibling.meta = { ...sibling.meta, marketplaceStage: 'comparison', superseded: true };
      }
      sibling.updatedAt = new Date().toISOString();
    }
    memoryAudit.unshift({
      id: randomUUID(),
      accountId: chosen.accountId,
      recordId: estimateId,
      action: 'marketplace-quote-approved',
      actorId: actorId ?? null,
      createdAt: new Date().toISOString(),
    });
    return { record: { ...chosen } };
  },
};

export const care360Repo = DATABASE_ENABLED ? prismaRepo : memoryRepo;
