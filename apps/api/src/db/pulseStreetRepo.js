import { randomBytes } from 'node:crypto';
import { createId } from '../data/store.js';
import { DATABASE_ENABLED, db } from './client.js';

/**
 * PulseStreet repository (PT-423, 2026-12-09). Same dual-mode
 * discipline as flyRepo: Prisma when DATABASE_URL is set, an
 * in-memory fallback with identical shapes when it is not.
 *
 * Invariants enforced here:
 *  - pulseRef values are generated here ('PSC-' campaigns, 'PSD-'
 *    devices, 'PSL-' links, 'PSR-' ledger entries, + 6 uppercase
 *    alphanumerics) and are unique;
 *  - device secrets are stored ONLY as SHA-256 hashes (secretHash) —
 *    the plaintext secret exists once, in the create/rotate response;
 *  - play/conversion events dedupe on their caller-supplied id: a
 *    second write with the same id returns { duplicate: true }
 *    instead of throwing (the prototype's INSERT OR IGNORE);
 *  - Enterprise reservations check capacity transactionally: the sum
 *    of 'reserved' units plus the new units must not exceed the
 *    inventory record's capacity.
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

function pick(obj, fields) {
  const out = {};
  for (const f of fields) if (obj && obj[f] !== undefined) out[f] = obj[f];
  return out;
}

const CAMPAIGN_EDITABLE = ['headline', 'body', 'destination', 'mediaUrl', 'mediaType', 'channels', 'city', 'weather', 'hours', 'priority', 'category', 'previousId', 'status', 'isDemo'];
const DEVICE_EDITABLE = ['name', 'channel', 'city', 'timezone', 'weather', 'blocked', 'secretHash', 'status', 'isDemo'];

function campaignFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    pulseRef: row.pulseRef,
    headline: row.headline,
    body: row.body ?? null,
    destination: row.destination,
    mediaUrl: row.mediaUrl ?? null,
    mediaType: row.mediaType ?? null,
    channels: row.channels ?? [],
    city: row.city ?? null,
    weather: row.weather ?? null,
    hours: row.hours ?? [],
    priority: row.priority ?? 0,
    category: row.category ?? null,
    previousId: row.previousId ?? null,
    status: row.status,
    isDemo: row.isDemo ?? false,
    createdById: row.createdById ?? null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function deviceFromDb(row, { withHash = false } = {}) {
  if (!row) return null;
  const out = {
    id: row.id,
    pulseRef: row.pulseRef,
    name: row.name ?? null,
    channel: row.channel,
    city: row.city ?? null,
    timezone: row.timezone,
    weather: row.weather ?? null,
    blocked: row.blocked ?? [],
    status: row.status,
    isDemo: row.isDemo ?? false,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
  if (withHash) out.secretHash = row.secretHash;
  return out;
}

function linkFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    pulseRef: row.pulseRef,
    channel: row.channel,
    destination: row.destination,
    campaignId: row.campaignId ?? null,
    deviceId: row.deviceId ?? null,
    isDemo: row.isDemo ?? false,
    createdAt: iso(row.createdAt),
  };
}

function ledgerFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    pulseRef: row.pulseRef,
    cents: row.cents,
    bps: row.bps,
    publisherCents: row.publisherCents,
    platformCents: row.platformCents,
    status: row.status,
    rail: row.rail,
    note: row.note ?? null,
    campaignId: row.campaignId ?? null,
    createdAt: iso(row.createdAt),
  };
}

function orderFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    inventoryId: row.inventoryId,
    accountId: row.accountId,
    units: row.units,
    totalCents: row.totalCents,
    total: row.totalCents,
    status: row.status,
    createdAt: iso(row.createdAt),
  };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Prisma @db.Uuid columns throw on malformed ids instead of missing;
// the getters below answer null for a non-UUID id without querying, so
// a bogus id is a clean not-found in both storage modes.
const isUuid = (id) => typeof id === 'string' && UUID_RE.test(id);

function insufficientError() {
  const err = new Error('Insufficient inventory');
  err.status = 409;
  err.code = 'INSUFFICIENT_INVENTORY';
  return err;
}

// ─── Prisma mode ────────────────────────────────────────────────────

const prismaRepo = {
  // Campaigns
  async createCampaign(data) {
    const row = await db().pulseCampaign.create({
      data: { pulseRef: makeRef('PSC-'), ...pick(data, CAMPAIGN_EDITABLE), createdById: data.createdById ?? null },
    });
    return campaignFromDb(row);
  },
  async getCampaign(id) {
    if (!isUuid(id)) return null;
    return campaignFromDb(await db().pulseCampaign.findUnique({ where: { id } }));
  },
  async listCampaigns() {
    const rows = await db().pulseCampaign.findMany({ orderBy: { createdAt: 'asc' } });
    return rows.map(campaignFromDb);
  },
  async updateCampaign(id, fields) {
    const row = await db().pulseCampaign.update({ where: { id }, data: pick(fields, CAMPAIGN_EDITABLE) });
    return campaignFromDb(row);
  },
  async deleteCampaign(id) {
    await db().pulseCampaign.delete({ where: { id } });
    return { deleted: true };
  },

  // Devices
  async createDevice(data) {
    const row = await db().pulseDevice.create({
      data: { pulseRef: makeRef('PSD-'), ...pick(data, DEVICE_EDITABLE) },
    });
    return deviceFromDb(row, { withHash: true });
  },
  async getDevice(id) {
    if (!isUuid(id)) return null;
    return deviceFromDb(await db().pulseDevice.findUnique({ where: { id } }));
  },
  async listDevices() {
    const rows = await db().pulseDevice.findMany({ orderBy: { createdAt: 'asc' } });
    return rows.map((r) => deviceFromDb(r));
  },
  async updateDevice(id, fields) {
    const row = await db().pulseDevice.update({ where: { id }, data: pick(fields, DEVICE_EDITABLE) });
    return deviceFromDb(row);
  },
  async deleteDevice(id) {
    await db().pulseDevice.delete({ where: { id } });
    return { deleted: true };
  },
  async findDeviceBySecretHash(secretHash) {
    const row = await db().pulseDevice.findFirst({ where: { secretHash } });
    return deviceFromDb(row, { withHash: true });
  },

  // Links
  async createLink(data) {
    const row = await db().pulseLink.create({
      data: {
        pulseRef: makeRef('PSL-'),
        channel: data.channel,
        destination: data.destination,
        campaignId: data.campaignId ?? null,
        deviceId: data.deviceId ?? null,
        isDemo: data.isDemo ?? false,
      },
    });
    return linkFromDb(row);
  },
  async getLink(id) {
    if (!isUuid(id)) return null;
    return linkFromDb(await db().pulseLink.findUnique({ where: { id } }));
  },
  async listLinks() {
    const rows = await db().pulseLink.findMany({ orderBy: { createdAt: 'asc' } });
    return rows.map(linkFromDb);
  },
  async deleteLink(id) {
    await db().pulseLink.delete({ where: { id } });
    return { deleted: true };
  },

  // Events
  async createEventIgnore(data) {
    try {
      const row = await db().pulseEvent.create({
        data: {
          id: data.id,
          deviceId: data.deviceId ?? null,
          campaignId: data.campaignId ?? null,
          type: data.type,
          source: data.source ?? 'device',
        },
      });
      return { duplicate: false, event: { id: row.id, type: row.type, campaignId: row.campaignId, deviceId: row.deviceId, createdAt: iso(row.createdAt) } };
    } catch (error) {
      if (error?.code === 'P2002') return { duplicate: true };
      throw error;
    }
  },
  async countEvents({ campaignId, type } = {}) {
    const where = {};
    if (campaignId) where.campaignId = campaignId;
    if (type) where.type = type;
    return db().pulseEvent.count({ where });
  },
  async distinctPlayedCampaignIds(deviceId) {
    const rows = await db().pulseEvent.findMany({
      where: { deviceId, type: 'play', campaignId: { not: null } },
      select: { campaignId: true },
      distinct: ['campaignId'],
    });
    return rows.map((r) => r.campaignId);
  },
  async marketCounts() {
    const grouped = await db().pulseEvent.groupBy({
      by: ['campaignId', 'type'],
      _count: { _all: true },
    });
    return grouped.map((g) => ({ campaign: g.campaignId, type: g.type, count: g._count._all }));
  },

  // Ledger
  async createLedgerEntry(data) {
    const row = await db().pulseLedgerEntry.create({
      data: {
        pulseRef: makeRef('PSR-'),
        cents: data.cents,
        bps: data.bps,
        publisherCents: data.publisherCents,
        platformCents: data.platformCents,
        status: 'UNPAID',
        rail: 'NOT_CONNECTED',
        note: data.note ?? null,
        campaignId: data.campaignId ?? null,
      },
    });
    return ledgerFromDb(row);
  },
  async listLedger() {
    const rows = await db().pulseLedgerEntry.findMany({ orderBy: { createdAt: 'asc' } });
    return rows.map(ledgerFromDb);
  },

  // Enterprise records / orders / events
  async createEntRecord(kind, record) {
    const row = await db().pulseEntRecord.create({ data: { id: record.id, kind, data: record } });
    return { ...row.data };
  },
  async listEntRecords(kind) {
    const rows = await db().pulseEntRecord.findMany({ where: { kind }, orderBy: { createdAt: 'asc' } });
    return rows.map((r) => ({ ...r.data }));
  },
  async getEntRecord(kind, id) {
    if (!isUuid(id)) return null;
    const row = await db().pulseEntRecord.findUnique({ where: { id } });
    if (!row || row.kind !== kind) return null;
    return { ...row.data };
  },
  async reserveEntOrder({ inventory, accountId, units }) {
    return db().$transaction(async (tx) => {
      const agg = await tx.pulseEntOrder.aggregate({
        where: { inventoryId: inventory.id, status: 'reserved' },
        _sum: { units: true },
      });
      const used = agg._sum.units ?? 0;
      if (used + units > inventory.capacity) throw insufficientError();
      const total = inventory.priceCents * units;
      if (!Number.isSafeInteger(total)) {
        const err = new Error('Invalid total');
        err.status = 400;
        err.code = 'INVALID_TOTAL';
        throw err;
      }
      const row = await tx.pulseEntOrder.create({
        data: { inventoryId: inventory.id, accountId, units, totalCents: total, status: 'reserved' },
      });
      return orderFromDb(row);
    });
  },
  async listEntOrders() {
    const rows = await db().pulseEntOrder.findMany({ orderBy: { createdAt: 'asc' } });
    return rows.map(orderFromDb);
  },
  async createEntEventIgnore(data) {
    try {
      await db().pulseEntEvent.create({ data: { id: data.id, campaignId: data.campaignId, type: data.type } });
      return { duplicate: false };
    } catch (error) {
      if (error?.code === 'P2002') return { duplicate: true };
      throw error;
    }
  },
  async countEntEvents(campaignId, type) {
    return db().pulseEntEvent.count({ where: { campaignId, type } });
  },
};

// ─── In-memory mode ─────────────────────────────────────────────────

const memoryCampaigns = [];
const memoryDevices = [];
const memoryLinks = [];
const memoryEvents = [];
const memoryLedger = [];
const memoryEntRecords = [];
const memoryEntOrders = [];
const memoryEntEvents = [];

const memoryRepo = {
  async createCampaign(data) {
    const now = new Date().toISOString();
    const row = {
      id: createId(),
      pulseRef: makeRef('PSC-'),
      headline: data.headline,
      body: data.body ?? null,
      destination: data.destination,
      mediaUrl: data.mediaUrl ?? null,
      mediaType: data.mediaType ?? null,
      channels: data.channels ?? [],
      city: data.city ?? null,
      weather: data.weather ?? null,
      hours: data.hours ?? [],
      priority: data.priority ?? 0,
      category: data.category ?? null,
      previousId: data.previousId ?? null,
      status: data.status ?? 'DRAFT',
      isDemo: data.isDemo ?? false,
      createdById: data.createdById ?? null,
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
  async deleteCampaign(id) {
    const idx = memoryCampaigns.findIndex((c) => c.id === id);
    if (idx >= 0) memoryCampaigns.splice(idx, 1);
    for (let i = memoryEvents.length - 1; i >= 0; i -= 1) {
      if (memoryEvents[i].campaignId === id) memoryEvents.splice(i, 1);
    }
    return { deleted: true };
  },

  async createDevice(data) {
    const now = new Date().toISOString();
    const row = {
      id: createId(),
      pulseRef: makeRef('PSD-'),
      name: data.name ?? null,
      channel: data.channel,
      city: data.city ?? null,
      timezone: data.timezone ?? 'America/New_York',
      weather: data.weather ?? null,
      blocked: data.blocked ?? [],
      secretHash: data.secretHash,
      status: data.status ?? 'ACTIVE',
      isDemo: data.isDemo ?? false,
      createdAt: now,
      updatedAt: now,
    };
    memoryDevices.push(row);
    return { ...row };
  },
  async getDevice(id) {
    const row = memoryDevices.find((d) => d.id === id);
    return row ? deviceFromDb(row) : null;
  },
  async listDevices() {
    return memoryDevices.map((d) => deviceFromDb(d));
  },
  async updateDevice(id, fields) {
    const row = memoryDevices.find((d) => d.id === id);
    if (!row) return null;
    Object.assign(row, pick(fields, DEVICE_EDITABLE), { updatedAt: new Date().toISOString() });
    return deviceFromDb(row);
  },
  async deleteDevice(id) {
    const idx = memoryDevices.findIndex((d) => d.id === id);
    if (idx >= 0) memoryDevices.splice(idx, 1);
    return { deleted: true };
  },
  async findDeviceBySecretHash(secretHash) {
    const row = memoryDevices.find((d) => d.secretHash === secretHash);
    return row ? { ...row } : null;
  },

  async createLink(data) {
    const row = {
      id: createId(),
      pulseRef: makeRef('PSL-'),
      channel: data.channel,
      destination: data.destination,
      campaignId: data.campaignId ?? null,
      deviceId: data.deviceId ?? null,
      isDemo: data.isDemo ?? false,
      createdAt: new Date().toISOString(),
    };
    memoryLinks.push(row);
    return { ...row };
  },
  async getLink(id) {
    const row = memoryLinks.find((l) => l.id === id);
    return row ? { ...row } : null;
  },
  async listLinks() {
    return memoryLinks.map((l) => ({ ...l }));
  },
  async deleteLink(id) {
    const idx = memoryLinks.findIndex((l) => l.id === id);
    if (idx >= 0) memoryLinks.splice(idx, 1);
    return { deleted: true };
  },

  async createEventIgnore(data) {
    if (memoryEvents.some((e) => e.id === data.id)) return { duplicate: true };
    const event = {
      id: data.id,
      deviceId: data.deviceId ?? null,
      campaignId: data.campaignId ?? null,
      type: data.type,
      source: data.source ?? 'device',
      createdAt: new Date().toISOString(),
    };
    memoryEvents.push(event);
    return { duplicate: false, event };
  },
  async countEvents({ campaignId, type } = {}) {
    return memoryEvents.filter((e) => (!campaignId || e.campaignId === campaignId) && (!type || e.type === type)).length;
  },
  async distinctPlayedCampaignIds(deviceId) {
    return [...new Set(memoryEvents.filter((e) => e.deviceId === deviceId && e.type === 'play' && e.campaignId).map((e) => e.campaignId))];
  },
  async marketCounts() {
    const map = new Map();
    for (const e of memoryEvents) {
      const key = `${e.campaignId ?? ''}|${e.type}`;
      map.set(key, (map.get(key) || 0) + 1);
    }
    return [...map.entries()].map(([key, count]) => {
      const [campaign, type] = key.split('|');
      return { campaign: campaign || null, type, count };
    });
  },

  async createLedgerEntry(data) {
    const row = {
      id: createId(),
      pulseRef: makeRef('PSR-'),
      cents: data.cents,
      bps: data.bps,
      publisherCents: data.publisherCents,
      platformCents: data.platformCents,
      status: 'UNPAID',
      rail: 'NOT_CONNECTED',
      note: data.note ?? null,
      campaignId: data.campaignId ?? null,
      createdAt: new Date().toISOString(),
    };
    memoryLedger.push(row);
    return { ...row };
  },
  async listLedger() {
    return memoryLedger.map((l) => ({ ...l }));
  },

  async createEntRecord(kind, record) {
    memoryEntRecords.push({ kind, record: { ...record } });
    return { ...record };
  },
  async listEntRecords(kind) {
    return memoryEntRecords.filter((r) => r.kind === kind).map((r) => ({ ...r.record }));
  },
  async getEntRecord(kind, id) {
    const row = memoryEntRecords.find((r) => r.kind === kind && r.record.id === id);
    return row ? { ...row.record } : null;
  },
  async reserveEntOrder({ inventory, accountId, units }) {
    const used = memoryEntOrders
      .filter((o) => o.inventoryId === inventory.id && o.status === 'reserved')
      .reduce((sum, o) => sum + o.units, 0);
    if (used + units > inventory.capacity) throw insufficientError();
    const total = inventory.priceCents * units;
    if (!Number.isSafeInteger(total)) {
      const err = new Error('Invalid total');
      err.status = 400;
      err.code = 'INVALID_TOTAL';
      throw err;
    }
    const row = {
      id: createId(),
      inventoryId: inventory.id,
      accountId,
      units,
      totalCents: total,
      total,
      status: 'reserved',
      createdAt: new Date().toISOString(),
    };
    memoryEntOrders.push(row);
    return { ...row };
  },
  async listEntOrders() {
    return memoryEntOrders.map((o) => ({ ...o }));
  },
  async createEntEventIgnore(data) {
    if (memoryEntEvents.some((e) => e.id === data.id)) return { duplicate: true };
    memoryEntEvents.push({ id: data.id, campaignId: data.campaignId, type: data.type, createdAt: new Date().toISOString() });
    return { duplicate: false };
  },
  async countEntEvents(campaignId, type) {
    return memoryEntEvents.filter((e) => e.campaignId === campaignId && e.type === type).length;
  },
};

export const pulseStreetRepo = DATABASE_ENABLED ? prismaRepo : memoryRepo;
