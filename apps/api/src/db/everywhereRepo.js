import { randomBytes } from 'node:crypto';
import { createId } from '../data/store.js';
import { DATABASE_ENABLED, db } from './client.js';

/**
 * Top Speed Everywhere repository (PT-395, 2026-12-08). Same
 * dual-mode discipline as discoveryRepo / flyRepo: Prisma when
 * DATABASE_URL is set, an in-memory fallback with identical shapes
 * when it is not.
 *
 * Invariants enforced here:
 *  - a partner's sourceCode is generated here and unique — it is the
 *    PulseStreet tracking identity and is never caller-chosen;
 *  - a points entry's reference is unique in BOTH modes: the Prisma
 *    mode leans on the column's unique index, the memory mode checks
 *    before insert; either way a repeated award credits nothing
 *    twice (the starter's ledger rule);
 *  - rows are returned in the console's plain shape (ISO dates,
 *    booleans as booleans) regardless of mode.
 */

function iso(value) {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString() : value;
}

const CODE_ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';
function makeSourceCode(type) {
  const prefix = type === 'AMBASSADOR' ? 'amb' : type === 'PUBLISHER' ? 'pub' : type === 'MERCHANT' ? 'mer' : 'adv';
  const bytes = randomBytes(8);
  let out = `${prefix}-`;
  for (let i = 0; i < 8; i += 1) out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  return out;
}

function partnerFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    contactEmail: row.contactEmail ?? null,
    city: row.city ?? null,
    status: row.status,
    sourceCode: row.sourceCode,
    destinationPath: row.destinationPath,
    isDemo: row.isDemo === true,
    createdById: row.createdById ?? null,
    reviewedById: row.reviewedById ?? null,
    reviewNote: row.reviewNote ?? null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function recordFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    kind: row.kind,
    partnerId: row.partnerId,
    city: row.city,
    category: row.category,
    title: row.title,
    data: row.data && typeof row.data === 'object' ? row.data : {},
    state: row.state,
    createdById: row.createdById ?? null,
    reviewedById: row.reviewedById ?? null,
    reviewNote: row.reviewNote ?? null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function pointsFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    partnerId: row.partnerId,
    points: row.points,
    reference: row.reference,
    reason: row.reason ?? null,
    awardedById: row.awardedById ?? null,
    createdAt: iso(row.createdAt),
  };
}

function eventFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    kind: row.kind,
    sourceCode: row.sourceCode,
    recordId: row.recordId ?? null,
    createdAt: iso(row.createdAt),
  };
}

// ─── Prisma mode ──────────────────────────────────────────────────

const prismaRepo = {
  async createPartner(data) {
    const row = await db().everywherePartner.create({
      data: {
        name: data.name,
        type: data.type,
        contactEmail: data.contactEmail ?? null,
        city: data.city ?? null,
        status: 'PENDING',
        sourceCode: makeSourceCode(data.type),
        destinationPath: data.destinationPath || '/book',
        isDemo: data.isDemo === true,
        createdById: data.createdById ?? null,
      },
    });
    return partnerFromDb(row);
  },
  async getPartner(id) {
    return partnerFromDb(await db().everywherePartner.findUnique({ where: { id } }));
  },
  async getPartnerBySourceCode(sourceCode) {
    return partnerFromDb(await db().everywherePartner.findUnique({ where: { sourceCode } }));
  },
  async listPartners(limit = 100) {
    const rows = await db().everywherePartner.findMany({
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(200, limit)),
    });
    return rows.map(partnerFromDb);
  },
  async updatePartner(id, fields) {
    const row = await db().everywherePartner.update({ where: { id }, data: fields });
    return partnerFromDb(row);
  },
  async createRecord(data) {
    const row = await db().everywhereRecord.create({
      data: {
        kind: data.kind,
        partnerId: data.partnerId,
        city: data.city,
        category: data.category,
        title: data.title,
        data: data.data ?? {},
        state: 'submitted',
        createdById: data.createdById ?? null,
      },
    });
    return recordFromDb(row);
  },
  async getRecord(id) {
    return recordFromDb(await db().everywhereRecord.findUnique({ where: { id } }));
  },
  async listRecords({ kind = null, state = null, partnerId = null, limit = 100 } = {}) {
    const where = {};
    if (kind) where.kind = kind;
    if (state) where.state = state;
    if (partnerId) where.partnerId = partnerId;
    const rows = await db().everywhereRecord.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(200, limit)),
    });
    return rows.map(recordFromDb);
  },
  async updateRecord(id, fields) {
    const row = await db().everywhereRecord.update({ where: { id }, data: fields });
    return recordFromDb(row);
  },
  // Returns the created entry, or null when the reference already
  // exists (the idempotency contract — the caller reports the
  // duplicate instead of crediting twice).
  async createPointsEntry(data) {
    const existing = await db().everywherePointsEntry.findUnique({ where: { reference: data.reference } });
    if (existing) return null;
    try {
      const row = await db().everywherePointsEntry.create({
        data: {
          partnerId: data.partnerId,
          points: data.points,
          reference: data.reference,
          reason: data.reason ?? null,
          awardedById: data.awardedById ?? null,
        },
      });
      return pointsFromDb(row);
    } catch (error) {
      // Unique-index race: a concurrent award with the same reference
      // landed first — that is still exactly one credit.
      if (error && error.code === 'P2002') return null;
      throw error;
    }
  },
  async pointsBalance(partnerId) {
    const agg = await db().everywherePointsEntry.aggregate({
      where: { partnerId },
      _sum: { points: true },
    });
    return agg._sum.points ?? 0;
  },
  async listPoints(partnerId, limit = 50) {
    const rows = await db().everywherePointsEntry.findMany({
      where: partnerId ? { partnerId } : {},
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(200, limit)),
    });
    return rows.map(pointsFromDb);
  },
  async createEvent(data) {
    const row = await db().everywhereEvent.create({
      data: {
        kind: data.kind,
        sourceCode: data.sourceCode,
        recordId: data.recordId ?? null,
      },
    });
    return eventFromDb(row);
  },
  async eventSummary() {
    const grouped = await db().everywhereEvent.groupBy({
      by: ['kind', 'sourceCode'],
      _count: { _all: true },
    });
    return grouped.map((g) => ({ kind: g.kind, source: g.sourceCode, total: g._count._all }));
  },
  async countEvents() {
    return db().everywhereEvent.count();
  },
  async createAudit(data) {
    await db().everywhereAudit.create({
      data: {
        actorId: data.actorId ?? null,
        action: data.action,
        targetType: data.targetType,
        targetId: String(data.targetId),
      },
    });
  },
};

// ─── In-memory mode ─────────────────────────────────────────────────

const memory = {
  partners: [],
  records: [],
  points: [],
  events: [],
  audit: [],
};

const memoryRepo = {
  async createPartner(data) {
    const now = new Date().toISOString();
    const partner = {
      id: createId(),
      name: data.name,
      type: data.type,
      contactEmail: data.contactEmail ?? null,
      city: data.city ?? null,
      status: 'PENDING',
      sourceCode: makeSourceCode(data.type),
      destinationPath: data.destinationPath || '/book',
      isDemo: data.isDemo === true,
      createdById: data.createdById ?? null,
      reviewedById: null,
      reviewNote: null,
      createdAt: now,
      updatedAt: now,
    };
    memory.partners.push(partner);
    return { ...partner };
  },
  async getPartner(id) {
    const p = memory.partners.find((x) => x.id === id);
    return p ? { ...p } : null;
  },
  async getPartnerBySourceCode(sourceCode) {
    const p = memory.partners.find((x) => x.sourceCode === sourceCode);
    return p ? { ...p } : null;
  },
  async listPartners(limit = 100) {
    return memory.partners
      .slice()
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .slice(0, Math.max(1, Math.min(200, limit)))
      .map((p) => ({ ...p }));
  },
  async updatePartner(id, fields) {
    const p = memory.partners.find((x) => x.id === id);
    if (!p) return null;
    Object.assign(p, fields, { updatedAt: new Date().toISOString() });
    return { ...p };
  },
  async createRecord(data) {
    const now = new Date().toISOString();
    const record = {
      id: createId(),
      kind: data.kind,
      partnerId: data.partnerId,
      city: data.city,
      category: data.category,
      title: data.title,
      data: data.data ?? {},
      state: 'submitted',
      createdById: data.createdById ?? null,
      reviewedById: null,
      reviewNote: null,
      createdAt: now,
      updatedAt: now,
    };
    memory.records.push(record);
    return { ...record };
  },
  async getRecord(id) {
    const r = memory.records.find((x) => x.id === id);
    return r ? { ...r } : null;
  },
  async listRecords({ kind = null, state = null, partnerId = null, limit = 100 } = {}) {
    return memory.records
      .filter((r) => (!kind || r.kind === kind) && (!state || r.state === state) && (!partnerId || r.partnerId === partnerId))
      .slice()
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .slice(0, Math.max(1, Math.min(200, limit)))
      .map((r) => ({ ...r }));
  },
  async updateRecord(id, fields) {
    const r = memory.records.find((x) => x.id === id);
    if (!r) return null;
    Object.assign(r, fields, { updatedAt: new Date().toISOString() });
    return { ...r };
  },
  async createPointsEntry(data) {
    if (memory.points.some((p) => p.reference === data.reference)) return null;
    const entry = {
      id: createId(),
      partnerId: data.partnerId,
      points: data.points,
      reference: data.reference,
      reason: data.reason ?? null,
      awardedById: data.awardedById ?? null,
      createdAt: new Date().toISOString(),
    };
    memory.points.push(entry);
    return { ...entry };
  },
  async pointsBalance(partnerId) {
    return memory.points.filter((p) => p.partnerId === partnerId).reduce((sum, p) => sum + p.points, 0);
  },
  async listPoints(partnerId, limit = 50) {
    return memory.points
      .filter((p) => !partnerId || p.partnerId === partnerId)
      .slice()
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .slice(0, Math.max(1, Math.min(200, limit)))
      .map((p) => ({ ...p }));
  },
  async createEvent(data) {
    const event = {
      id: createId(),
      kind: data.kind,
      sourceCode: data.sourceCode,
      recordId: data.recordId ?? null,
      createdAt: new Date().toISOString(),
    };
    memory.events.push(event);
    return { ...event };
  },
  async eventSummary() {
    const byKey = new Map();
    for (const e of memory.events) {
      const key = `${e.kind}|${e.sourceCode}`;
      byKey.set(key, (byKey.get(key) || 0) + 1);
    }
    return [...byKey.entries()].map(([key, total]) => {
      const [kind, source] = key.split('|');
      return { kind, source, total };
    });
  },
  async countEvents() {
    return memory.events.length;
  },
  async createAudit(data) {
    memory.audit.push({
      id: createId(),
      actorId: data.actorId ?? null,
      action: data.action,
      targetType: data.targetType,
      targetId: String(data.targetId),
      createdAt: new Date().toISOString(),
    });
  },
};

export const everywhereRepo = DATABASE_ENABLED ? prismaRepo : memoryRepo;
