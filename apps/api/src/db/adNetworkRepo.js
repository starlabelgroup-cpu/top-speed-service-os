import { createId } from '../data/store.js';
import { DATABASE_ENABLED, db } from './client.js';

/**
 * Ad Network repository (PT-371, 2026-12-07). Same dual-mode discipline
 * as campaignEngineRepo: Prisma when DATABASE_URL is set, an in-memory
 * fallback with identical shapes when it is not.
 *
 * Invariants enforced here:
 *  - a campaign row always reads back with its channelBudgets (and,
 *    on the single-campaign read, its approvals) attached;
 *  - conversion events dedupe on the unique eventKey — a second write
 *    with the same key returns { duplicate: true } instead of throwing;
 *  - approval decisions land only on PENDING approval rows.
 */

function iso(value) {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString() : value;
}

function budgetFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    campaignId: row.campaignId,
    channel: row.channel,
    budgetCents: row.budgetCents,
    enabled: row.enabled,
  };
}

function approvalFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    campaignId: row.campaignId,
    status: row.status,
    approverId: row.approverId ?? null,
    note: row.note ?? null,
    createdAt: iso(row.createdAt),
    decidedAt: iso(row.decidedAt),
  };
}

function campaignFromDb(row, { withApprovals = false } = {}) {
  if (!row) return null;
  const out = {
    id: row.id,
    name: row.name,
    advertiser: row.advertiser,
    objective: row.objective,
    status: row.status,
    currency: row.currency,
    totalBudgetCents: row.totalBudgetCents,
    reserveCents: row.reserveCents,
    durationDays: row.durationDays,
    serviceAreaSource: row.serviceAreaSource,
    serviceZipCodes: row.serviceZipCodes || [],
    landingPage: row.landingPage,
    primaryEvent: row.primaryEvent,
    createdById: row.createdById ?? null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
    channelBudgets: (row.channelBudgets || []).map(budgetFromDb),
  };
  if (withApprovals) out.approvals = (row.approvals || []).map(approvalFromDb);
  return out;
}

function eventFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    campaignId: row.campaignId,
    eventType: row.eventType,
    eventKey: row.eventKey,
    channel: row.channel ?? null,
    clickId: row.clickId ?? null,
    leadId: row.leadId ?? null,
    bookingId: row.bookingId ?? null,
    serviceJobId: row.serviceJobId ?? null,
    bookingReference: row.bookingReference ?? null,
    occurredAt: iso(row.occurredAt),
    consentGranted: row.consentGranted,
    metadata: row.metadata ?? null,
  };
}

const CAMPAIGN_EDITABLE = [
  'name', 'advertiser', 'objective', 'status', 'currency', 'totalBudgetCents',
  'reserveCents', 'durationDays', 'serviceAreaSource', 'serviceZipCodes',
  'landingPage', 'primaryEvent',
];

function pick(source, fields) {
  const out = {};
  for (const field of fields) {
    if (source[field] !== undefined) out[field] = source[field];
  }
  return out;
}

function campaignData(data) {
  return {
    name: data.name,
    advertiser: data.advertiser ?? 'top_speed_appliance',
    objective: data.objective ?? 'BOOKINGS',
    status: data.status ?? 'DRAFT',
    currency: data.currency ?? 'USD',
    totalBudgetCents: data.totalBudgetCents,
    reserveCents: data.reserveCents ?? 0,
    durationDays: data.durationDays ?? 30,
    serviceAreaSource: data.serviceAreaSource ?? 'service_os',
    serviceZipCodes: data.serviceZipCodes ?? [],
    landingPage: data.landingPage ?? '/appliance-repair',
    primaryEvent: data.primaryEvent ?? 'BOOKING_CONFIRMED',
    createdById: data.createdById ?? null,
  };
}

// ─── Prisma mode ──────────────────────────────────────────────────

const prismaRepo = {
  async createCampaign(data) {
    const row = await db().adNetworkCampaign.create({
      data: {
        ...campaignData(data),
        channelBudgets: {
          create: (data.channelBudgets || []).map((b) => ({
            channel: b.channel,
            budgetCents: b.budgetCents,
            enabled: b.enabled !== false,
          })),
        },
      },
      include: { channelBudgets: true, approvals: true },
    });
    return campaignFromDb(row, { withApprovals: true });
  },
  async getCampaign(id) {
    const row = await db().adNetworkCampaign.findUnique({
      where: { id },
      include: { channelBudgets: true, approvals: { orderBy: { createdAt: 'asc' } } },
    });
    return campaignFromDb(row, { withApprovals: true });
  },
  async listCampaigns() {
    const rows = await db().adNetworkCampaign.findMany({
      orderBy: { createdAt: 'asc' },
      include: { channelBudgets: true },
    });
    return rows.map((r) => campaignFromDb(r));
  },
  async updateCampaign(id, fields) {
    const row = await db().adNetworkCampaign.update({
      where: { id },
      data: pick(fields, CAMPAIGN_EDITABLE),
      include: { channelBudgets: true, approvals: { orderBy: { createdAt: 'asc' } } },
    });
    return campaignFromDb(row, { withApprovals: true });
  },
  async createApproval(campaignId) {
    const row = await db().adNetworkApproval.create({
      data: { campaignId, status: 'PENDING' },
    });
    return approvalFromDb(row);
  },
  async decidePendingApprovals(campaignId, { status, approverId, note }) {
    const result = await db().adNetworkApproval.updateMany({
      where: { campaignId, status: 'PENDING' },
      data: {
        status,
        approverId: approverId ?? null,
        note: note ?? null,
        decidedAt: new Date(),
      },
    });
    return result.count;
  },
  async createEvent(data) {
    try {
      const row = await db().adNetworkConversionEvent.create({
        data: {
          campaignId: data.campaignId,
          eventType: data.eventType,
          eventKey: data.eventKey,
          channel: data.channel ?? null,
          clickId: data.clickId ?? null,
          leadId: data.leadId ?? null,
          bookingId: data.bookingId ?? null,
          serviceJobId: data.serviceJobId ?? null,
          bookingReference: data.bookingReference ?? null,
          occurredAt: data.occurredAt ? new Date(data.occurredAt) : undefined,
          consentGranted: data.consentGranted === true,
          metadata: data.metadata ?? undefined,
        },
      });
      return { event: eventFromDb(row), duplicate: false };
    } catch (error) {
      if (error?.code === 'P2002') {
        const existing = await db().adNetworkConversionEvent.findUnique({
          where: { eventKey: data.eventKey },
        });
        return { event: eventFromDb(existing), duplicate: true };
      }
      throw error;
    }
  },
  async listEvents(campaignId) {
    const rows = await db().adNetworkConversionEvent.findMany({
      where: { campaignId },
      orderBy: { occurredAt: 'asc' },
    });
    return rows.map(eventFromDb);
  },
  async countEventsByType(campaignId) {
    const grouped = await db().adNetworkConversionEvent.groupBy({
      by: ['eventType'],
      where: { campaignId },
      _count: { _all: true },
    });
    return Object.fromEntries(grouped.map((g) => [g.eventType, g._count._all]));
  },
};

// ─── In-memory mode ───────────────────────────────────────────────

const memoryCampaigns = [];
const memoryBudgets = [];
const memoryApprovals = [];
const memoryEvents = [];

function memoryCampaign(row, { withApprovals = false } = {}) {
  if (!row) return null;
  const out = {
    ...row,
    serviceZipCodes: [...(row.serviceZipCodes || [])],
    channelBudgets: memoryBudgets.filter((b) => b.campaignId === row.id).map((b) => ({ ...b })),
  };
  if (withApprovals) {
    out.approvals = memoryApprovals.filter((a) => a.campaignId === row.id).map((a) => ({ ...a }));
  }
  return out;
}

const memoryRepo = {
  async createCampaign(data) {
    const now = new Date().toISOString();
    const row = {
      id: createId(),
      ...campaignData(data),
      serviceZipCodes: [...(data.serviceZipCodes ?? [])],
      createdAt: now,
      updatedAt: now,
    };
    memoryCampaigns.push(row);
    for (const b of data.channelBudgets || []) {
      memoryBudgets.push({
        id: createId(),
        campaignId: row.id,
        channel: b.channel,
        budgetCents: b.budgetCents,
        enabled: b.enabled !== false,
      });
    }
    return memoryCampaign(row, { withApprovals: true });
  },
  async getCampaign(id) {
    return memoryCampaign(memoryCampaigns.find((c) => c.id === id) || null, { withApprovals: true });
  },
  async listCampaigns() {
    return memoryCampaigns.map((c) => memoryCampaign(c));
  },
  async updateCampaign(id, fields) {
    const row = memoryCampaigns.find((c) => c.id === id);
    if (!row) return null;
    Object.assign(row, pick(fields, CAMPAIGN_EDITABLE), { updatedAt: new Date().toISOString() });
    if (fields.serviceZipCodes !== undefined) row.serviceZipCodes = [...fields.serviceZipCodes];
    return memoryCampaign(row, { withApprovals: true });
  },
  async createApproval(campaignId) {
    const row = {
      id: createId(),
      campaignId,
      status: 'PENDING',
      approverId: null,
      note: null,
      createdAt: new Date().toISOString(),
      decidedAt: null,
    };
    memoryApprovals.push(row);
    return { ...row };
  },
  async decidePendingApprovals(campaignId, { status, approverId, note }) {
    let count = 0;
    for (const row of memoryApprovals) {
      if (row.campaignId === campaignId && row.status === 'PENDING') {
        row.status = status;
        row.approverId = approverId ?? null;
        row.note = note ?? null;
        row.decidedAt = new Date().toISOString();
        count += 1;
      }
    }
    return count;
  },
  async createEvent(data) {
    const existing = memoryEvents.find((e) => e.eventKey === data.eventKey);
    if (existing) return { event: { ...existing }, duplicate: true };
    const row = {
      id: createId(),
      campaignId: data.campaignId,
      eventType: data.eventType,
      eventKey: data.eventKey,
      channel: data.channel ?? null,
      clickId: data.clickId ?? null,
      leadId: data.leadId ?? null,
      bookingId: data.bookingId ?? null,
      serviceJobId: data.serviceJobId ?? null,
      bookingReference: data.bookingReference ?? null,
      occurredAt: data.occurredAt ? new Date(data.occurredAt).toISOString() : new Date().toISOString(),
      consentGranted: data.consentGranted === true,
      metadata: data.metadata ?? null,
    };
    memoryEvents.push(row);
    return { event: { ...row }, duplicate: false };
  },
  async listEvents(campaignId) {
    return memoryEvents.filter((e) => e.campaignId === campaignId).map((e) => ({ ...e }));
  },
  async countEventsByType(campaignId) {
    const counts = {};
    for (const e of memoryEvents) {
      if (e.campaignId !== campaignId) continue;
      counts[e.eventType] = (counts[e.eventType] || 0) + 1;
    }
    return counts;
  },
};

export const adNetworkRepo = DATABASE_ENABLED ? prismaRepo : memoryRepo;
