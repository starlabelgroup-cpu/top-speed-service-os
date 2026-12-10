import { randomUUID } from 'node:crypto';
import { DATABASE_ENABLED, db } from './client.js';

/**
 * Top Speed Laundromat — Commercial Division repository (PT-426,
 * 2026-12-09). Same dual-mode discipline as pulseStreetRepo /
 * care360Repo: Prisma when DATABASE_URL is set, an in-memory fallback
 * with identical shapes when it is not.
 *
 * Invariants enforced here:
 *  - a laundry order and its opening 'booked' event are written in the
 *    SAME flow (a Prisma transaction in database mode), exactly as the
 *    Doorman source server wrote them;
 *  - every order status change appends a LaundryOrderEvent row;
 *  - every Laundry Pro record create/update writes its audit row in
 *    the same flow, exactly as the Laundry Pro source server did;
 *  - public station reads filter on permission = true at the repo
 *    level — a station without recorded permission can never be
 *    published by accident.
 */

function iso(value) {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString() : value;
}

function locationFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    address: row.address,
    partner: row.partner,
    isDemo: row.isDemo ?? false,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function staffFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    locationId: row.locationId,
    name: row.name,
    role: row.role,
    isDemo: row.isDemo ?? false,
    createdAt: iso(row.createdAt),
  };
}

function stationFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    locationId: row.locationId,
    name: row.name,
    address: row.address,
    starts: iso(row.starts),
    ends: iso(row.ends),
    van: row.van,
    permission: row.permission ?? false,
    isDemo: row.isDemo ?? false,
    createdAt: iso(row.createdAt),
  };
}

function orderFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    locationId: row.locationId,
    customer: row.customer,
    phone: row.phone,
    address: row.address,
    mode: row.mode,
    pounds: row.pounds,
    rush: row.rush ?? false,
    notes: row.notes ?? '',
    total: row.total,
    status: row.status,
    assignedId: row.assignedId ?? null,
    paid: row.paid ?? false,
    isDemo: row.isDemo ?? false,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function eventFromDb(row) {
  if (!row) return null;
  return { id: row.id, orderId: row.orderId, status: row.status, createdAt: iso(row.createdAt) };
}

function expenseFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    locationId: row.locationId,
    category: row.category,
    cents: row.cents,
    isDemo: row.isDemo ?? false,
    createdAt: iso(row.createdAt),
  };
}

function proRecordFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    kind: row.kind,
    ...(row.data && typeof row.data === 'object' ? row.data : {}),
    isDemo: row.isDemo ?? false,
    created: iso(row.createdAt),
    updated: iso(row.updatedAt),
  };
}

function proAuditFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    recordId: row.recordId ?? null,
    kind: row.kind,
    action: row.action,
    actorId: row.actorId ?? null,
    createdAt: iso(row.createdAt),
  };
}

// ─── Prisma mode ────────────────────────────────────────────────────

const prismaRepo = {
  async createLocation(data) {
    const row = await db().laundryLocation.create({ data });
    return locationFromDb(row);
  },
  async listLocations() {
    const rows = await db().laundryLocation.findMany({ orderBy: { createdAt: 'asc' } });
    return rows.map(locationFromDb);
  },
  async getLocation(id) {
    return locationFromDb(await db().laundryLocation.findUnique({ where: { id } }));
  },

  async createStaff(data) {
    const row = await db().laundryStaff.create({ data });
    return staffFromDb(row);
  },
  async listStaff() {
    const rows = await db().laundryStaff.findMany({ orderBy: { createdAt: 'asc' } });
    return rows.map(staffFromDb);
  },
  async getStaff(id) {
    return staffFromDb(await db().laundryStaff.findUnique({ where: { id } }));
  },

  async createStation(data) {
    const row = await db().laundryStation.create({ data });
    return stationFromDb(row);
  },
  async listStations() {
    const rows = await db().laundryStation.findMany({ orderBy: { createdAt: 'asc' } });
    return rows.map(stationFromDb);
  },
  async listPermittedStations() {
    const rows = await db().laundryStation.findMany({
      where: { permission: true },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(stationFromDb);
  },

  async createOrder(data) {
    const row = await db().$transaction(async (tx) => {
      const created = await tx.laundryOrder.create({ data });
      await tx.laundryOrderEvent.create({
        data: { orderId: created.id, status: created.status },
      });
      return created;
    });
    return orderFromDb(row);
  },
  async getOrder(id) {
    return orderFromDb(await db().laundryOrder.findUnique({ where: { id } }));
  },
  async listOrders() {
    const rows = await db().laundryOrder.findMany({ orderBy: { createdAt: 'desc' } });
    return rows.map(orderFromDb);
  },
  async listOrderEvents(orderId) {
    const rows = await db().laundryOrderEvent.findMany({
      where: { orderId },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(eventFromDb);
  },
  async updateOrder(id, patch, eventStatus = null) {
    const row = await db().$transaction(async (tx) => {
      const updated = await tx.laundryOrder.update({ where: { id }, data: patch });
      if (eventStatus) {
        await tx.laundryOrderEvent.create({ data: { orderId: id, status: eventStatus } });
      }
      return updated;
    });
    return orderFromDb(row);
  },

  async createExpense(data) {
    const row = await db().laundryExpense.create({ data });
    return expenseFromDb(row);
  },
  async listExpenses() {
    const rows = await db().laundryExpense.findMany({ orderBy: { createdAt: 'asc' } });
    return rows.map(expenseFromDb);
  },

  // ── Laundry Pro records ──
  async createProRecord(kind, data, actorId = null) {
    const { record } = await db().$transaction(async (tx) => {
      const created = await tx.laundryProRecord.create({ data: { kind, data } });
      await tx.laundryProAudit.create({
        data: { recordId: created.id, kind, action: `create:${kind}`, actorId },
      });
      return { record: created };
    });
    return proRecordFromDb(record);
  },
  async createProRecordWithAlert(kind, data, alertData, actorId = null) {
    const { record, alert } = await db().$transaction(async (tx) => {
      const created = await tx.laundryProRecord.create({ data: { kind, data } });
      await tx.laundryProAudit.create({
        data: { recordId: created.id, kind, action: `create:${kind}`, actorId },
      });
      const alertRow = await tx.laundryProRecord.create({ data: { kind: 'alerts', data: alertData } });
      await tx.laundryProAudit.create({
        data: { recordId: alertRow.id, kind: 'alerts', action: 'create:alerts', actorId },
      });
      return { record: created, alert: alertRow };
    });
    return { record: proRecordFromDb(record), alert: proRecordFromDb(alert) };
  },
  async updateProRecord(id, kind, data, actorId = null) {
    const row = await db().$transaction(async (tx) => {
      const updated = await tx.laundryProRecord.update({ where: { id }, data: { data } });
      await tx.laundryProAudit.create({
        data: { recordId: id, kind, action: `update:${kind}`, actorId },
      });
      return updated;
    });
    return proRecordFromDb(row);
  },
  async getProRecord(id) {
    const row = await db().laundryProRecord.findUnique({ where: { id } });
    return row ? { ...proRecordFromDb(row), kind: row.kind } : null;
  },
  async listProRecords(kind) {
    const rows = await db().laundryProRecord.findMany({
      where: kind ? { kind } : {},
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(proRecordFromDb);
  },
  async listProAudit(limit = 200) {
    const rows = await db().laundryProAudit.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return rows.map(proAuditFromDb);
  },
};

// ─── In-memory mode ─────────────────────────────────────────────────

function memStore() {
  return {
    locations: [],
    staff: [],
    stations: [],
    orders: [],
    events: [],
    expenses: [],
    proRecords: [],
    proAudit: [],
  };
}

const mem = memStore();

function stampNew(row) {
  const now = new Date().toISOString();
  return { ...row, id: row.id || randomUUID(), createdAt: now, updatedAt: now };
}

const memoryRepo = {
  async createLocation(data) {
    const row = stampNew({ isDemo: false, ...data });
    mem.locations.push(row);
    return locationFromDb(row);
  },
  async listLocations() {
    return mem.locations.map(locationFromDb);
  },
  async getLocation(id) {
    return locationFromDb(mem.locations.find((r) => r.id === id) || null);
  },

  async createStaff(data) {
    const row = stampNew({ isDemo: false, ...data });
    mem.staff.push(row);
    return staffFromDb(row);
  },
  async listStaff() {
    return mem.staff.map(staffFromDb);
  },
  async getStaff(id) {
    return staffFromDb(mem.staff.find((r) => r.id === id) || null);
  },

  async createStation(data) {
    const row = stampNew({ isDemo: false, ...data });
    mem.stations.push(row);
    return stationFromDb(row);
  },
  async listStations() {
    return mem.stations.map(stationFromDb);
  },
  async listPermittedStations() {
    return mem.stations.filter((r) => r.permission === true).map(stationFromDb);
  },

  async createOrder(data) {
    const row = stampNew({ isDemo: false, ...data });
    mem.orders.push(row);
    mem.events.push({
      id: randomUUID(),
      orderId: row.id,
      status: row.status,
      createdAt: new Date().toISOString(),
    });
    return orderFromDb(row);
  },
  async getOrder(id) {
    return orderFromDb(mem.orders.find((r) => r.id === id) || null);
  },
  async listOrders() {
    return [...mem.orders].reverse().map(orderFromDb);
  },
  async listOrderEvents(orderId) {
    return mem.events.filter((e) => e.orderId === orderId).map(eventFromDb);
  },
  async updateOrder(id, patch, eventStatus = null) {
    const row = mem.orders.find((r) => r.id === id);
    if (!row) return null;
    Object.assign(row, patch, { updatedAt: new Date().toISOString() });
    if (eventStatus) {
      mem.events.push({
        id: randomUUID(),
        orderId: id,
        status: eventStatus,
        createdAt: new Date().toISOString(),
      });
    }
    return orderFromDb(row);
  },

  async createExpense(data) {
    const row = stampNew({ isDemo: false, ...data });
    mem.expenses.push(row);
    return expenseFromDb(row);
  },
  async listExpenses() {
    return mem.expenses.map(expenseFromDb);
  },

  async createProRecord(kind, data, actorId = null) {
    const row = stampNew({ kind, data, isDemo: false });
    mem.proRecords.push(row);
    mem.proAudit.push({
      id: randomUUID(),
      recordId: row.id,
      kind,
      action: `create:${kind}`,
      actorId,
      createdAt: new Date().toISOString(),
    });
    return proRecordFromDb(row);
  },
  async createProRecordWithAlert(kind, data, alertData, actorId = null) {
    const record = await this.createProRecord(kind, data, actorId);
    const alert = await this.createProRecord('alerts', alertData, actorId);
    return { record, alert };
  },
  async updateProRecord(id, kind, data, actorId = null) {
    const row = mem.proRecords.find((r) => r.id === id);
    if (!row) return null;
    row.data = data;
    row.updatedAt = new Date().toISOString();
    mem.proAudit.push({
      id: randomUUID(),
      recordId: id,
      kind,
      action: `update:${kind}`,
      actorId,
      createdAt: new Date().toISOString(),
    });
    return proRecordFromDb(row);
  },
  async getProRecord(id) {
    const row = mem.proRecords.find((r) => r.id === id);
    return row ? { ...proRecordFromDb(row), kind: row.kind } : null;
  },
  async listProRecords(kind) {
    const rows = kind ? mem.proRecords.filter((r) => r.kind === kind) : mem.proRecords;
    return [...rows].reverse().map(proRecordFromDb);
  },
  async listProAudit(limit = 200) {
    return [...mem.proAudit].reverse().slice(0, limit).map(proAuditFromDb);
  },
};

export const laundryRepo = DATABASE_ENABLED ? prismaRepo : memoryRepo;
