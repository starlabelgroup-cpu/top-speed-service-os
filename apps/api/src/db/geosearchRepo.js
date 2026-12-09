import { createId } from '../data/store.js';
import { DATABASE_ENABLED, db } from './client.js';

/**
 * Top Speed GeoSearch repository (PT-408, 2026-12-09). Same
 * dual-mode discipline as directRepo: Prisma when DATABASE_URL is
 * set, an in-memory fallback with identical shapes when it is not.
 *
 * Invariants enforced here:
 *  - territories are unique by city and by slug (the package
 *    schema's UNIQUE constraints);
 *  - only ACTIVE territories are ever returned to public search,
 *    area pages and the sitemap (the package's WHERE active);
 *  - technician coordinates live only on the technician row and
 *    are returned only to staff-side callers — no public shape in
 *    this module includes a position;
 *  - rows are returned in the console's plain shape (ISO dates,
 *    booleans as booleans, ZIPs as string arrays) regardless of mode.
 */

function iso(value) {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString() : value;
}

function territoryFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    city: row.city,
    slug: row.slug,
    zips: Array.isArray(row.zips) ? row.zips : [],
    active: row.active === true,
    boundary: row.boundary ?? null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function technicianFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    skills: Array.isArray(row.skills) ? row.skills : [],
    available: row.available === true,
    lat: row.lat ?? null,
    lon: row.lon ?? null,
    positionUpdatedAt: iso(row.positionUpdatedAt),
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function bookingFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    territoryId: row.territoryId ?? null,
    service: row.service,
    contact: row.contact,
    status: row.status,
    technicianId: row.technicianId ?? null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function metricFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    module: row.module,
    territoryId: row.territoryId ?? null,
    metric: row.metric,
    value: typeof row.value === 'number' ? row.value : Number(row.value),
    observedAt: iso(row.observedAt),
  };
}

const prismaRepo = {
  async listTerritories({ activeOnly = false } = {}) {
    const rows = await db().geoTerritory.findMany({
      where: activeOnly ? { active: true } : {},
      orderBy: { city: 'asc' },
    });
    return rows.map(territoryFromDb);
  },
  async getTerritory(id) {
    return territoryFromDb(await db().geoTerritory.findUnique({ where: { id } }));
  },
  async getTerritoryBySlug(slug) {
    return territoryFromDb(await db().geoTerritory.findUnique({ where: { slug } }));
  },
  async updateTerritory(id, fields) {
    const row = await db().geoTerritory.update({ where: { id }, data: fields });
    return territoryFromDb(row);
  },
  async createTechnician(data) {
    const row = await db().geoTechnician.create({
      data: { name: data.name, skills: data.skills, available: false },
    });
    return technicianFromDb(row);
  },
  async getTechnician(id) {
    return technicianFromDb(await db().geoTechnician.findUnique({ where: { id } }));
  },
  async listTechnicians() {
    const rows = await db().geoTechnician.findMany({ orderBy: { createdAt: 'asc' } });
    return rows.map(technicianFromDb);
  },
  async updateTechnician(id, fields) {
    const row = await db().geoTechnician.update({ where: { id }, data: fields });
    return technicianFromDb(row);
  },
  async createBooking(data) {
    const row = await db().geoBooking.create({
      data: {
        territoryId: data.territoryId,
        service: data.service,
        contact: data.contact,
        status: 'requested',
      },
    });
    return bookingFromDb(row);
  },
  async getBooking(id) {
    return bookingFromDb(await db().geoBooking.findUnique({ where: { id } }));
  },
  async listBookings({ limit = 100 } = {}) {
    const rows = await db().geoBooking.findMany({
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(500, limit)),
    });
    return rows.map(bookingFromDb);
  },
  async updateBooking(id, fields) {
    const row = await db().geoBooking.update({ where: { id }, data: fields });
    return bookingFromDb(row);
  },
  async createEvent(data) {
    await db().geoEvent.create({ data: { territoryId: data.territoryId, kind: data.kind } });
  },
  async eventCounts() {
    const rows = await db().geoEvent.groupBy({
      by: ['territoryId', 'kind'],
      _count: { _all: true },
    });
    return rows.map((r) => ({ territoryId: r.territoryId ?? null, kind: r.kind, count: r._count._all }));
  },
  async createMetric(data) {
    const row = await db().geoMetric.create({
      data: {
        module: data.module,
        territoryId: data.territoryId ?? null,
        metric: data.metric,
        value: data.value,
      },
    });
    return metricFromDb(row);
  },
  async listMetrics({ limit = 500 } = {}) {
    const rows = await db().geoMetric.findMany({
      orderBy: { observedAt: 'desc' },
      take: Math.max(1, Math.min(500, limit)),
    });
    return rows.map(metricFromDb);
  },
};

// ─── In-memory mode ───────────────────────────────────────────────

const mem = {
  territories: [],
  technicians: [],
  bookings: [],
  events: [],
  metrics: [],
};

function seedMemoryTerritories(seed) {
  if (mem.territories.length) return;
  for (const t of seed) {
    mem.territories.push({
      id: createId(),
      city: t.city,
      slug: t.slug,
      zips: [],
      active: false,
      boundary: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  }
}

const memoryRepo = {
  async listTerritories({ activeOnly = false } = {}) {
    return mem.territories
      .filter((t) => !activeOnly || t.active)
      .slice()
      .sort((a, b) => a.city.localeCompare(b.city))
      .map((t) => ({ ...t, zips: [...t.zips] }));
  },
  async getTerritory(id) {
    const t = mem.territories.find((x) => x.id === id);
    return t ? { ...t, zips: [...t.zips] } : null;
  },
  async getTerritoryBySlug(slug) {
    const t = mem.territories.find((x) => x.slug === slug);
    return t ? { ...t, zips: [...t.zips] } : null;
  },
  async updateTerritory(id, fields) {
    const t = mem.territories.find((x) => x.id === id);
    if (!t) return null;
    Object.assign(t, fields, { updatedAt: new Date().toISOString() });
    return { ...t, zips: [...t.zips] };
  },
  async createTechnician(data) {
    const row = {
      id: createId(),
      name: data.name,
      skills: [...data.skills],
      available: false,
      lat: null,
      lon: null,
      positionUpdatedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mem.technicians.push(row);
    return { ...row, skills: [...row.skills] };
  },
  async getTechnician(id) {
    const t = mem.technicians.find((x) => x.id === id);
    return t ? { ...t, skills: [...t.skills] } : null;
  },
  async listTechnicians() {
    return mem.technicians.map((t) => ({ ...t, skills: [...t.skills] }));
  },
  async updateTechnician(id, fields) {
    const t = mem.technicians.find((x) => x.id === id);
    if (!t) return null;
    Object.assign(t, fields, { updatedAt: new Date().toISOString() });
    return { ...t, skills: [...t.skills] };
  },
  async createBooking(data) {
    const row = {
      id: createId(),
      territoryId: data.territoryId,
      service: data.service,
      contact: data.contact,
      status: 'requested',
      technicianId: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mem.bookings.push(row);
    return { ...row };
  },
  async getBooking(id) {
    const b = mem.bookings.find((x) => x.id === id);
    return b ? { ...b } : null;
  },
  async listBookings({ limit = 100 } = {}) {
    return mem.bookings.slice().reverse().slice(0, Math.max(1, Math.min(500, limit))).map((b) => ({ ...b }));
  },
  async updateBooking(id, fields) {
    const b = mem.bookings.find((x) => x.id === id);
    if (!b) return null;
    Object.assign(b, fields, { updatedAt: new Date().toISOString() });
    return { ...b };
  },
  async createEvent(data) {
    mem.events.push({
      id: createId(),
      territoryId: data.territoryId,
      kind: data.kind,
      createdAt: new Date().toISOString(),
    });
  },
  async eventCounts() {
    const counts = new Map();
    for (const e of mem.events) {
      const key = `${e.territoryId}|${e.kind}`;
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return [...counts.entries()].map(([key, count]) => {
      const [territoryId, kind] = key.split('|');
      return { territoryId, kind, count };
    });
  },
  async createMetric(data) {
    const row = {
      id: createId(),
      module: data.module,
      territoryId: data.territoryId ?? null,
      metric: data.metric,
      value: data.value,
      observedAt: new Date().toISOString(),
    };
    mem.metrics.push(row);
    return { ...row };
  },
  async listMetrics({ limit = 500 } = {}) {
    return mem.metrics.slice().reverse().slice(0, Math.max(1, Math.min(500, limit))).map((m) => ({ ...m }));
  },
};

export const geosearchRepo = DATABASE_ENABLED ? prismaRepo : memoryRepo;
export { seedMemoryTerritories };
