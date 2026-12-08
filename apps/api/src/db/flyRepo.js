import { randomBytes } from 'node:crypto';
import { createId } from '../data/store.js';
import { DATABASE_ENABLED, db } from './client.js';

/**
 * FLY Network repository (PT-375, 2026-12-08). Same dual-mode discipline
 * as adNetworkRepo: Prisma when DATABASE_URL is set, an in-memory
 * fallback with identical shapes when it is not.
 *
 * Invariants enforced here:
 *  - flyRef values are generated here ('CMP-' + 6 uppercase alnum for
 *    campaigns, 'PLC-' + 6 for placements) and are unique;
 *  - placementKey is a random hex token unless one is supplied (the
 *    seeded console demo placement uses the fixed key 'flywall-demo');
 *  - delivery events dedupe on nonce + type — a second write with the
 *    same pair returns { duplicate: true } instead of throwing, so one
 *    nonce can carry one IMPRESSION and one CLICK;
 *  - serve requests store createdAt as epoch SECONDS (Int), matching
 *    the starter's requests table.
 */

function iso(value) {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString() : value;
}

const REF_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
function makeRef(prefix) {
  const bytes = randomBytes(6);
  let out = prefix;
  for (let i = 0; i < 6; i += 1) out += REF_ALPHABET[bytes[i] % REF_ALPHABET.length];
  return out;
}

function campaignFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    flyRef: row.flyRef,
    title: row.title,
    market: row.market,
    target: row.target,
    budgetCents: row.budgetCents,
    cpmCents: row.cpmCents,
    durationDays: row.durationDays,
    creative: row.creative ?? null,
    notes: row.notes ?? null,
    status: row.status,
    delivered: row.delivered,
    clicks: row.clicks,
    lastReconciledDelivered: row.lastReconciledDelivered,
    createdById: row.createdById ?? null,
    decidedById: row.decidedById ?? null,
    decidedAt: iso(row.decidedAt),
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function placementFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    flyRef: row.flyRef,
    name: row.name,
    surface: row.surface,
    format: row.format,
    placementKey: row.placementKey,
    status: row.status,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function serveRequestFromDb(row) {
  if (!row) return null;
  return {
    nonce: row.nonce,
    campaignId: row.campaignId,
    placementId: row.placementId,
    createdAt: row.createdAt,
  };
}

function eventFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    nonce: row.nonce,
    campaignId: row.campaignId,
    placementId: row.placementId,
    type: row.type,
    billable: row.billable,
    createdAt: iso(row.createdAt),
  };
}

function ledgerFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    campaignId: row.campaignId,
    type: row.type,
    amountCents: row.amountCents,
    deliveredCount: row.deliveredCount,
    publisherShareCents: row.publisherShareCents ?? null,
    networkShareCents: row.networkShareCents ?? null,
    note: row.note ?? null,
    createdAt: iso(row.createdAt),
  };
}

// ─── FLY Global (PT-376) mappers ────────────────────────────────────

function signalFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    flyRef: row.flyRef,
    title: row.title,
    category: row.category,
    channelId: row.channelId ?? null,
    market: row.market,
    zone: row.zone,
    detail: row.detail ?? null,
    status: row.status,
    expiresAt: iso(row.expiresAt),
    createdById: row.createdById ?? null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function consentFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    contact: row.contact,
    channel: row.channel,
    allowed: row.allowed,
    purpose: row.purpose ?? null,
    source: row.source ?? null,
    createdById: row.createdById ?? null,
    createdAt: iso(row.createdAt),
  };
}

function messageFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    contact: row.contact,
    channel: row.channel,
    body: row.body,
    status: row.status,
    consentRecordId: row.consentRecordId ?? null,
    createdById: row.createdById ?? null,
    createdAt: iso(row.createdAt),
  };
}

function recordFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    flyRef: row.flyRef,
    kind: row.kind,
    name: row.name,
    detail: row.detail ?? null,
    market: row.market ?? null,
    createdById: row.createdById ?? null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

const CAMPAIGN_EDITABLE = [
  'title', 'market', 'target', 'budgetCents', 'cpmCents', 'durationDays',
  'creative', 'notes', 'status', 'delivered', 'clicks',
  'lastReconciledDelivered', 'decidedById', 'decidedAt',
];
const PLACEMENT_EDITABLE = ['name', 'surface', 'format', 'status'];

function pick(source, fields) {
  const out = {};
  for (const field of fields) {
    if (source[field] !== undefined) out[field] = source[field];
  }
  return out;
}

function campaignData(data) {
  return {
    title: data.title,
    market: data.market,
    target: data.target,
    budgetCents: data.budgetCents,
    cpmCents: data.cpmCents ?? 500,
    durationDays: data.durationDays ?? 7,
    creative: data.creative ?? null,
    notes: data.notes ?? null,
    status: data.status ?? 'DRAFT',
    delivered: data.delivered ?? 0,
    clicks: data.clicks ?? 0,
    lastReconciledDelivered: data.lastReconciledDelivered ?? 0,
    createdById: data.createdById ?? null,
    decidedById: data.decidedById ?? null,
    decidedAt: data.decidedAt ?? null,
  };
}

// ─── Prisma mode ──────────────────────────────────────────────────

const prismaRepo = {
  async createCampaign(data) {
    const row = await db().flyCampaign.create({
      data: { flyRef: makeRef('CMP-'), ...campaignData(data) },
    });
    return campaignFromDb(row);
  },
  async getCampaign(id) {
    return campaignFromDb(await db().flyCampaign.findUnique({ where: { id } }));
  },
  async listCampaigns() {
    const rows = await db().flyCampaign.findMany({ orderBy: { createdAt: 'asc' } });
    return rows.map(campaignFromDb);
  },
  async updateCampaign(id, fields) {
    const data = pick(fields, CAMPAIGN_EDITABLE);
    if (data.decidedAt != null && !(data.decidedAt instanceof Date)) data.decidedAt = new Date(data.decidedAt);
    const row = await db().flyCampaign.update({ where: { id }, data });
    return campaignFromDb(row);
  },
  async createPlacement(data) {
    const row = await db().flyPlacement.create({
      data: {
        flyRef: makeRef('PLC-'),
        name: data.name,
        surface: data.surface,
        format: data.format ?? 'card',
        placementKey: data.placementKey ?? randomBytes(16).toString('hex'),
        status: data.status ?? 'DRAFT',
      },
    });
    return placementFromDb(row);
  },
  async getPlacement(id) {
    return placementFromDb(await db().flyPlacement.findUnique({ where: { id } }));
  },
  async getPlacementByKey(placementKey) {
    return placementFromDb(await db().flyPlacement.findUnique({ where: { placementKey } }));
  },
  async listPlacements() {
    const rows = await db().flyPlacement.findMany({ orderBy: { createdAt: 'asc' } });
    return rows.map(placementFromDb);
  },
  async updatePlacement(id, fields) {
    const row = await db().flyPlacement.update({ where: { id }, data: pick(fields, PLACEMENT_EDITABLE) });
    return placementFromDb(row);
  },
  async createServeRequest(data) {
    const row = await db().flyServeRequest.create({
      data: { nonce: data.nonce, campaignId: data.campaignId, placementId: data.placementId, createdAt: data.createdAt },
    });
    return serveRequestFromDb(row);
  },
  async getServeRequest(nonce) {
    return serveRequestFromDb(await db().flyServeRequest.findUnique({ where: { nonce } }));
  },
  async createEvent(data) {
    try {
      const row = await db().flyDeliveryEvent.create({
        data: {
          nonce: data.nonce,
          campaignId: data.campaignId,
          placementId: data.placementId,
          type: data.type,
          billable: data.billable === true,
        },
      });
      return { event: eventFromDb(row), duplicate: false };
    } catch (error) {
      if (error?.code === 'P2002') {
        const existing = await db().flyDeliveryEvent.findUnique({
          where: { nonce_type: { nonce: data.nonce, type: data.type } },
        });
        return { event: eventFromDb(existing), duplicate: true };
      }
      throw error;
    }
  },
  async getEvent(nonce, type) {
    return eventFromDb(await db().flyDeliveryEvent.findUnique({
      where: { nonce_type: { nonce, type } },
    }));
  },
  async createLedgerEntry(data) {
    const row = await db().flyLedgerEntry.create({
      data: {
        campaignId: data.campaignId,
        type: data.type,
        amountCents: data.amountCents,
        deliveredCount: data.deliveredCount ?? 0,
        publisherShareCents: data.publisherShareCents ?? null,
        networkShareCents: data.networkShareCents ?? null,
        note: data.note ?? null,
      },
    });
    return ledgerFromDb(row);
  },
  async listLedger(campaignId) {
    const rows = await db().flyLedgerEntry.findMany({
      where: { campaignId },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(ledgerFromDb);
  },
  // ─── FLY Global (PT-376) ───
  async createSignal(data) {
    const row = await db().flySignal.create({
      data: {
        flyRef: makeRef('SIG-'),
        title: data.title,
        category: data.category,
        channelId: data.channelId ?? null,
        market: data.market,
        zone: data.zone ?? 'city',
        detail: data.detail ?? null,
        status: 'RECORDED',
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
        createdById: data.createdById ?? null,
      },
    });
    return signalFromDb(row);
  },
  async listSignals({ market, channelId } = {}) {
    const where = {};
    if (market) where.market = market;
    if (channelId != null) where.channelId = channelId;
    const rows = await db().flySignal.findMany({ where, orderBy: { createdAt: 'desc' }, take: 200 });
    return rows.map(signalFromDb);
  },
  async createConsentRecord(data) {
    const row = await db().flyConsentRecord.create({
      data: {
        contact: data.contact,
        channel: data.channel,
        allowed: data.allowed === true,
        purpose: data.purpose ?? null,
        source: data.source ?? null,
        createdById: data.createdById ?? null,
      },
    });
    return consentFromDb(row);
  },
  async listConsentRecords({ contact, channel } = {}) {
    const where = {};
    if (contact) where.contact = contact;
    if (channel) where.channel = channel;
    const rows = await db().flyConsentRecord.findMany({ where, orderBy: { createdAt: 'desc' }, take: 200 });
    return rows.map(consentFromDb);
  },
  async latestConsent(contact, channel) {
    const row = await db().flyConsentRecord.findFirst({
      where: { contact, channel },
      orderBy: { createdAt: 'desc' },
    });
    return consentFromDb(row);
  },
  async createMessage(data) {
    const row = await db().flyMessage.create({
      data: {
        contact: data.contact,
        channel: data.channel,
        body: data.body,
        status: 'SIMULATED',
        consentRecordId: data.consentRecordId ?? null,
        createdById: data.createdById ?? null,
      },
    });
    return messageFromDb(row);
  },
  async listMessages({ contact, channel } = {}) {
    const where = {};
    if (contact) where.contact = contact;
    if (channel) where.channel = channel;
    const rows = await db().flyMessage.findMany({ where, orderBy: { createdAt: 'desc' }, take: 200 });
    return rows.map(messageFromDb);
  },
  async createRecord(data) {
    const row = await db().flyRecord.create({
      data: {
        flyRef: makeRef('REC-'),
        kind: data.kind,
        name: data.name,
        detail: data.detail ?? null,
        market: data.market ?? null,
        createdById: data.createdById ?? null,
      },
    });
    return recordFromDb(row);
  },
  async listRecords({ kind } = {}) {
    const where = {};
    if (kind) where.kind = kind;
    const rows = await db().flyRecord.findMany({ where, orderBy: { createdAt: 'desc' }, take: 200 });
    return rows.map(recordFromDb);
  },
};

// ─── In-memory mode ───────────────────────────────────────────────

const memoryCampaigns = [];
const memoryPlacements = [];
const memoryServeRequests = [];
const memoryEvents = [];
const memoryLedger = [];
const memorySignals = [];
const memoryConsent = [];
const memoryMessages = [];
const memoryRecords = [];

const memoryRepo = {
  async createCampaign(data) {
    const now = new Date().toISOString();
    const row = {
      id: createId(),
      flyRef: makeRef('CMP-'),
      ...campaignData(data),
      createdAt: now,
      updatedAt: now,
    };
    memoryCampaigns.push(row);
    return { ...row };
  },
  async getCampaign(id) {
    const row = memoryCampaigns.find((c) => c.id === id);
    return row ? { ...row } : null;
  },
  async listCampaigns() {
    return memoryCampaigns.map((c) => ({ ...c }));
  },
  async updateCampaign(id, fields) {
    const row = memoryCampaigns.find((c) => c.id === id);
    if (!row) return null;
    Object.assign(row, pick(fields, CAMPAIGN_EDITABLE), { updatedAt: new Date().toISOString() });
    return { ...row };
  },
  async createPlacement(data) {
    const now = new Date().toISOString();
    const row = {
      id: createId(),
      flyRef: makeRef('PLC-'),
      name: data.name,
      surface: data.surface,
      format: data.format ?? 'card',
      placementKey: data.placementKey ?? randomBytes(16).toString('hex'),
      status: data.status ?? 'DRAFT',
      createdAt: now,
      updatedAt: now,
    };
    memoryPlacements.push(row);
    return { ...row };
  },
  async getPlacement(id) {
    const row = memoryPlacements.find((p) => p.id === id);
    return row ? { ...row } : null;
  },
  async getPlacementByKey(placementKey) {
    const row = memoryPlacements.find((p) => p.placementKey === placementKey);
    return row ? { ...row } : null;
  },
  async listPlacements() {
    return memoryPlacements.map((p) => ({ ...p }));
  },
  async updatePlacement(id, fields) {
    const row = memoryPlacements.find((p) => p.id === id);
    if (!row) return null;
    Object.assign(row, pick(fields, PLACEMENT_EDITABLE), { updatedAt: new Date().toISOString() });
    return { ...row };
  },
  async createServeRequest(data) {
    const row = {
      nonce: data.nonce,
      campaignId: data.campaignId,
      placementId: data.placementId,
      createdAt: data.createdAt,
    };
    memoryServeRequests.push(row);
    return { ...row };
  },
  async getServeRequest(nonce) {
    const row = memoryServeRequests.find((r) => r.nonce === nonce);
    return row ? { ...row } : null;
  },
  async createEvent(data) {
    const existing = memoryEvents.find((e) => e.nonce === data.nonce && e.type === data.type);
    if (existing) return { event: { ...existing }, duplicate: true };
    const row = {
      id: createId(),
      nonce: data.nonce,
      campaignId: data.campaignId,
      placementId: data.placementId,
      type: data.type,
      billable: data.billable === true,
      createdAt: new Date().toISOString(),
    };
    memoryEvents.push(row);
    return { event: { ...row }, duplicate: false };
  },
  async getEvent(nonce, type) {
    const row = memoryEvents.find((e) => e.nonce === nonce && e.type === type);
    return row ? { ...row } : null;
  },
  async createLedgerEntry(data) {
    const row = {
      id: createId(),
      campaignId: data.campaignId,
      type: data.type,
      amountCents: data.amountCents,
      deliveredCount: data.deliveredCount ?? 0,
      publisherShareCents: data.publisherShareCents ?? null,
      networkShareCents: data.networkShareCents ?? null,
      note: data.note ?? null,
      createdAt: new Date().toISOString(),
    };
    memoryLedger.push(row);
    return { ...row };
  },
  async listLedger(campaignId) {
    return memoryLedger.filter((e) => e.campaignId === campaignId).map((e) => ({ ...e }));
  },
  // ─── FLY Global (PT-376) ───
  async createSignal(data) {
    const now = new Date().toISOString();
    const row = {
      id: createId(),
      flyRef: makeRef('SIG-'),
      title: data.title,
      category: data.category,
      channelId: data.channelId ?? null,
      market: data.market,
      zone: data.zone ?? 'city',
      detail: data.detail ?? null,
      status: 'RECORDED',
      expiresAt: data.expiresAt ?? null,
      createdById: data.createdById ?? null,
      createdAt: now,
      updatedAt: now,
    };
    memorySignals.push(row);
    return { ...row };
  },
  async listSignals({ market, channelId } = {}) {
    return memorySignals
      .filter((s) => (!market || s.market === market) && (channelId == null || s.channelId === channelId))
      .slice(-200).reverse().map((s) => ({ ...s }));
  },
  async createConsentRecord(data) {
    const row = {
      id: createId(),
      contact: data.contact,
      channel: data.channel,
      allowed: data.allowed === true,
      purpose: data.purpose ?? null,
      source: data.source ?? null,
      createdById: data.createdById ?? null,
      createdAt: new Date().toISOString(),
    };
    memoryConsent.push(row);
    return { ...row };
  },
  async listConsentRecords({ contact, channel } = {}) {
    return memoryConsent
      .filter((r) => (!contact || r.contact === contact) && (!channel || r.channel === channel))
      .slice(-200).reverse().map((r) => ({ ...r }));
  },
  async latestConsent(contact, channel) {
    // Latest record governs (the Global starter's ORDER BY id DESC
    // LIMIT 1): scan the append-only log backwards.
    for (let i = memoryConsent.length - 1; i >= 0; i -= 1) {
      const row = memoryConsent[i];
      if (row.contact === contact && row.channel === channel) return { ...row };
    }
    return null;
  },
  async createMessage(data) {
    const row = {
      id: createId(),
      contact: data.contact,
      channel: data.channel,
      body: data.body,
      status: 'SIMULATED',
      consentRecordId: data.consentRecordId ?? null,
      createdById: data.createdById ?? null,
      createdAt: new Date().toISOString(),
    };
    memoryMessages.push(row);
    return { ...row };
  },
  async listMessages({ contact, channel } = {}) {
    return memoryMessages
      .filter((m) => (!contact || m.contact === contact) && (!channel || m.channel === channel))
      .slice(-200).reverse().map((m) => ({ ...m }));
  },
  async createRecord(data) {
    const now = new Date().toISOString();
    const row = {
      id: createId(),
      flyRef: makeRef('REC-'),
      kind: data.kind,
      name: data.name,
      detail: data.detail ?? null,
      market: data.market ?? null,
      createdById: data.createdById ?? null,
      createdAt: now,
      updatedAt: now,
    };
    memoryRecords.push(row);
    return { ...row };
  },
  async listRecords({ kind } = {}) {
    return memoryRecords
      .filter((r) => !kind || r.kind === kind)
      .slice(-200).reverse().map((r) => ({ ...r }));
  },
};

export const flyRepo = DATABASE_ENABLED ? prismaRepo : memoryRepo;
