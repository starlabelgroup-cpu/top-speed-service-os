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
    partnerCode: row.partnerCode ?? null,
    vertical: row.vertical ?? null,
    program: row.program ?? null,
    referredByPartnerId: row.referredByPartnerId ?? null,
    excludedCategories: row.excludedCategories && typeof row.excludedCategories === 'object' ? row.excludedCategories : [],
    destinationPath: row.destinationPath,
    isDemo: row.isDemo === true,
    createdById: row.createdById ?? null,
    reviewedById: row.reviewedById ?? null,
    reviewNote: row.reviewNote ?? null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function agreementFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    proposerPartnerId: row.proposerPartnerId,
    counterpartyPartnerId: row.counterpartyPartnerId,
    model: row.model,
    terms: row.terms,
    state: row.state,
    createdById: row.createdById ?? null,
    reviewedById: row.reviewedById ?? null,
    reviewNote: row.reviewNote ?? null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function verificationFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    partnerId: row.partnerId,
    method: row.method,
    domain: row.domain,
    token: row.token,
    state: row.state,
    checkNote: row.checkNote ?? null,
    checkedAt: iso(row.checkedAt),
    createdById: row.createdById ?? null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function deliveryFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    token: row.token,
    kind: row.kind,
    campaignId: row.campaignId ?? null,
    recordId: row.recordId ?? null,
    placementId: row.placementId ?? null,
    hostPartnerId: row.hostPartnerId,
    viewerKey: row.viewerKey ?? null,
    viewed: row.viewed === true,
    clicked: row.clicked === true,
    createdAt: iso(row.createdAt),
  };
}

function referralFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    reference: row.reference,
    sourcePartnerId: row.sourcePartnerId,
    customerLabel: row.customerLabel ?? null,
    state: row.state,
    bookingRef: row.bookingRef ?? null,
    compensationAmount: row.compensationAmount ?? null,
    compensationNote: row.compensationNote ?? null,
    settlementId: row.settlementId ?? null,
    createdById: row.createdById ?? null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function settlementFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    partnerId: row.partnerId,
    periodLabel: row.periodLabel,
    referralCount: row.referralCount,
    compensationTotal: row.compensationTotal,
    creditsBalance: row.creditsBalance,
    state: row.state,
    payoutRail: row.payoutRail,
    paidAt: iso(row.paidAt),
    createdById: row.createdById ?? null,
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

function campaignFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    headline: row.headline,
    bodyText: row.bodyText,
    ctaText: row.ctaText,
    ctaPath: row.ctaPath,
    city: row.city,
    category: row.category,
    state: row.state,
    isDemo: row.isDemo === true,
    premium: row.premium === true,
    createdById: row.createdById ?? null,
    reviewedById: row.reviewedById ?? null,
    reviewNote: row.reviewNote ?? null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function placementFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    campaignId: row.campaignId,
    partnerId: row.partnerId,
    surfaceType: row.surfaceType,
    destinationUrl: row.destinationUrl ?? null,
    state: row.state,
    createdById: row.createdById ?? null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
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
        partnerCode: data.partnerCode ?? null,
        vertical: data.vertical ?? null,
        program: data.program ?? null,
        referredByPartnerId: data.referredByPartnerId ?? null,
        excludedCategories: data.excludedCategories ?? [],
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
  async getPartnerByCode(partnerCode) {
    return partnerFromDb(await db().everywherePartner.findUnique({ where: { partnerCode } }));
  },
  async countPartnersByVertical(vertical) {
    return db().everywherePartner.count({ where: { vertical } });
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
  async getPointsByReference(reference) {
    return pointsFromDb(await db().everywherePointsEntry.findUnique({ where: { reference } }));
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
  async countEventsBySourceKind(sourceCode, kind, recordId = null) {
    const where = { sourceCode, kind };
    if (recordId) where.recordId = recordId;
    return db().everywhereEvent.count({ where });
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
  // ─── Ad Share Part 2: outbound campaigns + partner placements ───
  async createCampaign(data) {
    const row = await db().everywhereCampaign.create({
      data: {
        title: data.title,
        headline: data.headline,
        bodyText: data.bodyText,
        ctaText: data.ctaText || 'Book service',
        ctaPath: data.ctaPath || '/book',
        city: data.city,
        category: data.category,
        state: 'draft',
        isDemo: data.isDemo === true,
        premium: data.premium === true,
        createdById: data.createdById ?? null,
      },
    });
    return campaignFromDb(row);
  },
  async getCampaign(id) {
    return campaignFromDb(await db().everywhereCampaign.findUnique({ where: { id } }));
  },
  async listCampaigns({ state = null, limit = 100 } = {}) {
    const rows = await db().everywhereCampaign.findMany({
      where: state ? { state } : {},
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(200, limit)),
    });
    return rows.map(campaignFromDb);
  },
  async updateCampaign(id, fields) {
    const row = await db().everywhereCampaign.update({ where: { id }, data: fields });
    return campaignFromDb(row);
  },
  async createPlacement(data) {
    const row = await db().everywherePartnerPlacement.create({
      data: {
        campaignId: data.campaignId,
        partnerId: data.partnerId,
        surfaceType: data.surfaceType || 'web',
        destinationUrl: data.destinationUrl ?? null,
        state: 'draft',
        createdById: data.createdById ?? null,
      },
    });
    return placementFromDb(row);
  },
  async getPlacement(id) {
    return placementFromDb(await db().everywherePartnerPlacement.findUnique({ where: { id } }));
  },
  async listPlacements({ partnerId = null, campaignId = null, state = null, limit = 100 } = {}) {
    const where = {};
    if (partnerId) where.partnerId = partnerId;
    if (campaignId) where.campaignId = campaignId;
    if (state) where.state = state;
    const rows = await db().everywherePartnerPlacement.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(200, limit)),
    });
    return rows.map(placementFromDb);
  },
  async updatePlacement(id, fields) {
    const row = await db().everywherePartnerPlacement.update({ where: { id }, data: fields });
    return placementFromDb(row);
  },
  async listEventsBySource(sourceCode, limit = 200) {
    const rows = await db().everywhereEvent.findMany({
      where: { sourceCode },
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(500, limit)),
    });
    return rows.map(eventFromDb);
  },
  // ─── Ad Share Exchange / verification / delivery / chain ────────
  async createAgreement(data) {
    const row = await db().everywhereAgreement.create({
      data: {
        proposerPartnerId: data.proposerPartnerId,
        counterpartyPartnerId: data.counterpartyPartnerId,
        model: data.model,
        terms: data.terms,
        state: 'proposed',
        createdById: data.createdById ?? null,
      },
    });
    return agreementFromDb(row);
  },
  async getAgreement(id) {
    return agreementFromDb(await db().everywhereAgreement.findUnique({ where: { id } }));
  },
  async listAgreements({ partnerId = null, state = null, limit = 100 } = {}) {
    const where = {};
    if (state) where.state = state;
    if (partnerId) where.OR = [{ proposerPartnerId: partnerId }, { counterpartyPartnerId: partnerId }];
    const rows = await db().everywhereAgreement.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(200, limit)),
    });
    return rows.map(agreementFromDb);
  },
  async updateAgreement(id, fields) {
    const row = await db().everywhereAgreement.update({ where: { id }, data: fields });
    return agreementFromDb(row);
  },
  async createVerification(data) {
    const row = await db().everywhereVerification.create({
      data: {
        partnerId: data.partnerId,
        method: data.method,
        domain: data.domain,
        token: data.token,
        state: 'unverified',
        createdById: data.createdById ?? null,
      },
    });
    return verificationFromDb(row);
  },
  async getVerification(id) {
    return verificationFromDb(await db().everywhereVerification.findUnique({ where: { id } }));
  },
  async listVerifications({ partnerId = null, limit = 100 } = {}) {
    const rows = await db().everywhereVerification.findMany({
      where: partnerId ? { partnerId } : {},
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(200, limit)),
    });
    return rows.map(verificationFromDb);
  },
  async updateVerification(id, fields) {
    const row = await db().everywhereVerification.update({ where: { id }, data: fields });
    return verificationFromDb(row);
  },
  async createDelivery(data) {
    const row = await db().everywhereDelivery.create({
      data: {
        token: data.token,
        kind: data.kind,
        campaignId: data.campaignId ?? null,
        recordId: data.recordId ?? null,
        placementId: data.placementId ?? null,
        hostPartnerId: data.hostPartnerId,
        viewerKey: data.viewerKey ?? null,
      },
    });
    return deliveryFromDb(row);
  },
  async getDeliveryByToken(token) {
    return deliveryFromDb(await db().everywhereDelivery.findUnique({ where: { token } }));
  },
  async updateDelivery(id, fields) {
    const row = await db().everywhereDelivery.update({ where: { id }, data: fields });
    return deliveryFromDb(row);
  },
  async countDeliveriesForViewer(campaignId, viewerKey, sinceIso) {
    return db().everywhereDelivery.count({
      where: { campaignId, viewerKey, createdAt: { gte: new Date(sinceIso) } },
    });
  },
  async createReferral(data) {
    const row = await db().everywhereReferral.create({
      data: {
        reference: data.reference,
        sourcePartnerId: data.sourcePartnerId,
        customerLabel: data.customerLabel ?? null,
        state: 'referred',
        createdById: data.createdById ?? null,
      },
    });
    return referralFromDb(row);
  },
  async getReferral(id) {
    return referralFromDb(await db().everywhereReferral.findUnique({ where: { id } }));
  },
  async getReferralByReference(reference) {
    return referralFromDb(await db().everywhereReferral.findUnique({ where: { reference } }));
  },
  async getReferralByBookingRef(bookingRef) {
    return referralFromDb(await db().everywhereReferral.findUnique({ where: { bookingRef } }));
  },
  async countReferrals() {
    return db().everywhereReferral.count();
  },
  async listReferrals({ partnerId = null, state = null, settlementId = null, limit = 100 } = {}) {
    const where = {};
    if (partnerId) where.sourcePartnerId = partnerId;
    if (state) where.state = state;
    if (settlementId) where.settlementId = settlementId;
    const rows = await db().everywhereReferral.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(200, limit)),
    });
    return rows.map(referralFromDb);
  },
  async updateReferral(id, fields) {
    const row = await db().everywhereReferral.update({ where: { id }, data: fields });
    return referralFromDb(row);
  },
  async createSettlement(data) {
    const row = await db().everywhereSettlement.create({
      data: {
        partnerId: data.partnerId,
        periodLabel: data.periodLabel,
        referralCount: data.referralCount ?? 0,
        compensationTotal: data.compensationTotal ?? 0,
        creditsBalance: data.creditsBalance ?? 0,
        state: 'open',
        payoutRail: 'NOT_CONNECTED',
        createdById: data.createdById ?? null,
      },
    });
    return settlementFromDb(row);
  },
  async getSettlement(id) {
    return settlementFromDb(await db().everywhereSettlement.findUnique({ where: { id } }));
  },
  async listSettlements({ partnerId = null, limit = 100 } = {}) {
    const rows = await db().everywhereSettlement.findMany({
      where: partnerId ? { partnerId } : {},
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(200, limit)),
    });
    return rows.map(settlementFromDb);
  },
  async updateSettlement(id, fields) {
    const row = await db().everywhereSettlement.update({ where: { id }, data: fields });
    return settlementFromDb(row);
  },
};

// ─── In-memory mode ─────────────────────────────────────────────────

const memory = {
  partners: [],
  records: [],
  points: [],
  events: [],
  audit: [],
  campaigns: [],
  placements: [],
  agreements: [],
  verifications: [],
  deliveries: [],
  referrals: [],
  settlements: [],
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
      partnerCode: data.partnerCode ?? null,
      vertical: data.vertical ?? null,
      program: data.program ?? null,
      referredByPartnerId: data.referredByPartnerId ?? null,
      excludedCategories: data.excludedCategories ?? [],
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
  async getPartnerByCode(partnerCode) {
    const p = memory.partners.find((x) => x.partnerCode === partnerCode);
    return p ? { ...p } : null;
  },
  async countPartnersByVertical(vertical) {
    return memory.partners.filter((x) => x.vertical === vertical).length;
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
  async getPointsByReference(reference) {
    const entry = memory.points.find((p) => p.reference === reference);
    return entry ? { ...entry } : null;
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
  async countEventsBySourceKind(sourceCode, kind, recordId = null) {
    return memory.events.filter(
      (e) => e.sourceCode === sourceCode && e.kind === kind && (!recordId || String(e.recordId || '') === String(recordId)),
    ).length;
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
  // ─── Ad Share Part 2: outbound campaigns + partner placements ───
  async createCampaign(data) {
    const now = new Date().toISOString();
    const campaign = {
      id: createId(),
      title: data.title,
      headline: data.headline,
      bodyText: data.bodyText,
      ctaText: data.ctaText || 'Book service',
      ctaPath: data.ctaPath || '/book',
      city: data.city,
      category: data.category,
      state: 'draft',
      isDemo: data.isDemo === true,
      premium: data.premium === true,
      createdById: data.createdById ?? null,
      reviewedById: null,
      reviewNote: null,
      createdAt: now,
      updatedAt: now,
    };
    memory.campaigns.push(campaign);
    return { ...campaign };
  },
  async getCampaign(id) {
    const c = memory.campaigns.find((x) => x.id === id);
    return c ? { ...c } : null;
  },
  async listCampaigns({ state = null, limit = 100 } = {}) {
    return memory.campaigns
      .filter((c) => !state || c.state === state)
      .slice()
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .slice(0, Math.max(1, Math.min(200, limit)))
      .map((c) => ({ ...c }));
  },
  async updateCampaign(id, fields) {
    const c = memory.campaigns.find((x) => x.id === id);
    if (!c) return null;
    Object.assign(c, fields, { updatedAt: new Date().toISOString() });
    return { ...c };
  },
  async createPlacement(data) {
    const now = new Date().toISOString();
    const placement = {
      id: createId(),
      campaignId: data.campaignId,
      partnerId: data.partnerId,
      surfaceType: data.surfaceType || 'web',
      destinationUrl: data.destinationUrl ?? null,
      state: 'draft',
      createdById: data.createdById ?? null,
      createdAt: now,
      updatedAt: now,
    };
    memory.placements.push(placement);
    return { ...placement };
  },
  async getPlacement(id) {
    const p = memory.placements.find((x) => x.id === id);
    return p ? { ...p } : null;
  },
  async listPlacements({ partnerId = null, campaignId = null, state = null, limit = 100 } = {}) {
    return memory.placements
      .filter((p) => (!partnerId || p.partnerId === partnerId) && (!campaignId || p.campaignId === campaignId) && (!state || p.state === state))
      .slice()
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .slice(0, Math.max(1, Math.min(200, limit)))
      .map((p) => ({ ...p }));
  },
  async updatePlacement(id, fields) {
    const p = memory.placements.find((x) => x.id === id);
    if (!p) return null;
    Object.assign(p, fields, { updatedAt: new Date().toISOString() });
    return { ...p };
  },
  async listEventsBySource(sourceCode, limit = 200) {
    return memory.events
      .filter((e) => e.sourceCode === sourceCode)
      .slice()
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .slice(0, Math.max(1, Math.min(500, limit)))
      .map((e) => ({ ...e }));
  },
  // ─── Ad Share Exchange / verification / delivery / chain ────────
  async createAgreement(data) {
    const now = new Date().toISOString();
    const agreement = {
      id: createId(),
      proposerPartnerId: data.proposerPartnerId,
      counterpartyPartnerId: data.counterpartyPartnerId,
      model: data.model,
      terms: data.terms,
      state: 'proposed',
      createdById: data.createdById ?? null,
      reviewedById: null,
      reviewNote: null,
      createdAt: now,
      updatedAt: now,
    };
    memory.agreements.push(agreement);
    return { ...agreement };
  },
  async getAgreement(id) {
    const a = memory.agreements.find((x) => x.id === id);
    return a ? { ...a } : null;
  },
  async listAgreements({ partnerId = null, state = null, limit = 100 } = {}) {
    return memory.agreements
      .filter((a) => (!state || a.state === state)
        && (!partnerId || a.proposerPartnerId === partnerId || a.counterpartyPartnerId === partnerId))
      .slice()
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .slice(0, Math.max(1, Math.min(200, limit)))
      .map((a) => ({ ...a }));
  },
  async updateAgreement(id, fields) {
    const a = memory.agreements.find((x) => x.id === id);
    if (!a) return null;
    Object.assign(a, fields, { updatedAt: new Date().toISOString() });
    return { ...a };
  },
  async createVerification(data) {
    const now = new Date().toISOString();
    const verification = {
      id: createId(),
      partnerId: data.partnerId,
      method: data.method,
      domain: data.domain,
      token: data.token,
      state: 'unverified',
      checkNote: null,
      checkedAt: null,
      createdById: data.createdById ?? null,
      createdAt: now,
      updatedAt: now,
    };
    memory.verifications.push(verification);
    return { ...verification };
  },
  async getVerification(id) {
    const v = memory.verifications.find((x) => x.id === id);
    return v ? { ...v } : null;
  },
  async listVerifications({ partnerId = null, limit = 100 } = {}) {
    return memory.verifications
      .filter((v) => !partnerId || v.partnerId === partnerId)
      .slice()
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .slice(0, Math.max(1, Math.min(200, limit)))
      .map((v) => ({ ...v }));
  },
  async updateVerification(id, fields) {
    const v = memory.verifications.find((x) => x.id === id);
    if (!v) return null;
    Object.assign(v, fields, { updatedAt: new Date().toISOString() });
    return { ...v };
  },
  async createDelivery(data) {
    const delivery = {
      id: createId(),
      token: data.token,
      kind: data.kind,
      campaignId: data.campaignId ?? null,
      recordId: data.recordId ?? null,
      placementId: data.placementId ?? null,
      hostPartnerId: data.hostPartnerId,
      viewerKey: data.viewerKey ?? null,
      viewed: false,
      clicked: false,
      createdAt: new Date().toISOString(),
    };
    memory.deliveries.push(delivery);
    return { ...delivery };
  },
  async getDeliveryByToken(token) {
    const d = memory.deliveries.find((x) => x.token === token);
    return d ? { ...d } : null;
  },
  async updateDelivery(id, fields) {
    const d = memory.deliveries.find((x) => x.id === id);
    if (!d) return null;
    Object.assign(d, fields);
    return { ...d };
  },
  async countDeliveriesForViewer(campaignId, viewerKey, sinceIso) {
    return memory.deliveries.filter(
      (d) => d.campaignId === campaignId && d.viewerKey === viewerKey && d.createdAt >= sinceIso,
    ).length;
  },
  async createReferral(data) {
    const now = new Date().toISOString();
    const referral = {
      id: createId(),
      reference: data.reference,
      sourcePartnerId: data.sourcePartnerId,
      customerLabel: data.customerLabel ?? null,
      state: 'referred',
      bookingRef: null,
      compensationAmount: null,
      compensationNote: null,
      settlementId: null,
      createdById: data.createdById ?? null,
      createdAt: now,
      updatedAt: now,
    };
    memory.referrals.push(referral);
    return { ...referral };
  },
  async getReferral(id) {
    const r = memory.referrals.find((x) => x.id === id);
    return r ? { ...r } : null;
  },
  async getReferralByReference(reference) {
    const r = memory.referrals.find((x) => x.reference === reference);
    return r ? { ...r } : null;
  },
  async getReferralByBookingRef(bookingRef) {
    const r = memory.referrals.find((x) => x.bookingRef === bookingRef);
    return r ? { ...r } : null;
  },
  async countReferrals() {
    return memory.referrals.length;
  },
  async listReferrals({ partnerId = null, state = null, settlementId = null, limit = 100 } = {}) {
    return memory.referrals
      .filter((r) => (!partnerId || r.sourcePartnerId === partnerId)
        && (!state || r.state === state)
        && (!settlementId || r.settlementId === settlementId))
      .slice()
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .slice(0, Math.max(1, Math.min(200, limit)))
      .map((r) => ({ ...r }));
  },
  async updateReferral(id, fields) {
    const r = memory.referrals.find((x) => x.id === id);
    if (!r) return null;
    Object.assign(r, fields, { updatedAt: new Date().toISOString() });
    return { ...r };
  },
  async createSettlement(data) {
    const now = new Date().toISOString();
    const settlement = {
      id: createId(),
      partnerId: data.partnerId,
      periodLabel: data.periodLabel,
      referralCount: data.referralCount ?? 0,
      compensationTotal: data.compensationTotal ?? 0,
      creditsBalance: data.creditsBalance ?? 0,
      state: 'open',
      payoutRail: 'NOT_CONNECTED',
      paidAt: null,
      createdById: data.createdById ?? null,
      createdAt: now,
      updatedAt: now,
    };
    memory.settlements.push(settlement);
    return { ...settlement };
  },
  async getSettlement(id) {
    const s = memory.settlements.find((x) => x.id === id);
    return s ? { ...s } : null;
  },
  async listSettlements({ partnerId = null, limit = 100 } = {}) {
    return memory.settlements
      .filter((s) => !partnerId || s.partnerId === partnerId)
      .slice()
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .slice(0, Math.max(1, Math.min(200, limit)))
      .map((s) => ({ ...s }));
  },
  async updateSettlement(id, fields) {
    const s = memory.settlements.find((x) => x.id === id);
    if (!s) return null;
    Object.assign(s, fields, { updatedAt: new Date().toISOString() });
    return { ...s };
  },
};

export const everywhereRepo = DATABASE_ENABLED ? prismaRepo : memoryRepo;
