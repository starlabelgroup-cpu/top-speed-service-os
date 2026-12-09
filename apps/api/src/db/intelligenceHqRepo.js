import { randomUUID } from 'node:crypto';
import { DATABASE_ENABLED, db } from './client.js';

/**
 * Intelligence HQ repository (PT-401, 2026-12-08). Same dual-mode
 * discipline as publishingRepo: Prisma when DATABASE_URL is set, an
 * in-memory fallback with identical shapes when it is not.
 *
 * Invariants enforced here:
 *  - an event id is the deduplication key: inserting an existing id
 *    is a no-op that reports false (the starter's INSERT OR IGNORE);
 *  - consent withdrawal deletes ONLY the session's anonymous events
 *    (customerId null) — events a server producer attached to a
 *    customer record survive (the starter's rule);
 *  - rows are returned in the console's plain shape (ISO dates)
 *    regardless of mode.
 */

function iso(value) {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString() : value;
}

function propertyFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    origin: row.origin,
    createdById: row.createdById ?? null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function eventFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    property: row.propertyId,
    session: row.session,
    type: row.type,
    city: row.city ?? null,
    appliance: row.appliance ?? null,
    channel: row.channel ?? null,
    amount: row.amountCents ?? 0,
    customer: row.customerId ?? null,
    ts: iso(row.createdAt),
  };
}

function customerFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    label: row.label,
    createdById: row.createdById ?? null,
    createdAt: iso(row.createdAt),
  };
}

// ── In-memory fallback ─────────────────────────────────────────────
const mem = {
  properties: new Map(),
  events: new Map(),
  consent: new Map(), // `${propertyId}\n${session}` -> { allowed, updated }
  customers: new Map(),
};

function memEventRow(e) {
  return { ...e };
}

function memSince(events, sinceIso) {
  return events.filter((e) => e.ts >= sinceIso);
}

function memCounts(events, key) {
  const out = new Map();
  for (const e of events) {
    const k = e[key];
    if (k == null) continue;
    out.set(k, (out.get(k) || 0) + 1);
  }
  return [...out.entries()]
    .map(([value, n]) => ({ [key === 'property' ? 'property' : key]: value, n }))
    .sort((a, b) => b.n - a.n);
}

// ── Repository ─────────────────────────────────────────────────────
export const intelligenceHqRepo = {
  async createProperty({ id, name, origin, createdById }) {
    if (DATABASE_ENABLED) {
      const row = await db().intelligenceProperty.create({
        data: { id, name, origin, createdById: createdById ?? null },
      });
      return propertyFromDb(row);
    }
    const row = {
      id,
      name,
      origin,
      createdById: createdById ?? null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mem.properties.set(id, row);
    return { ...row };
  },

  async getProperty(id) {
    if (DATABASE_ENABLED) {
      return propertyFromDb(await db().intelligenceProperty.findUnique({ where: { id } }));
    }
    const row = mem.properties.get(id);
    return row ? { ...row } : null;
  },

  async findPropertyByOrigin(origin) {
    if (DATABASE_ENABLED) {
      return propertyFromDb(
        await db().intelligenceProperty.findFirst({ where: { origin } }),
      );
    }
    for (const row of mem.properties.values()) {
      if (row.origin === origin) return { ...row };
    }
    return null;
  },

  async listProperties() {
    if (DATABASE_ENABLED) {
      const rows = await db().intelligenceProperty.findMany({ orderBy: { createdAt: 'asc' } });
      return rows.map(propertyFromDb);
    }
    return [...mem.properties.values()].map((r) => ({ ...r }));
  },

  async upsertConsent(propertyId, session, allowed) {
    if (DATABASE_ENABLED) {
      await db().intelligenceConsent.upsert({
        where: { propertyId_session: { propertyId, session } },
        create: { propertyId, session, allowed },
        update: { allowed },
      });
      return;
    }
    mem.consent.set(`${propertyId}\n${session}`, { allowed, updated: new Date().toISOString() });
  },

  async getConsent(propertyId, session) {
    if (DATABASE_ENABLED) {
      const row = await db().intelligenceConsent.findUnique({
        where: { propertyId_session: { propertyId, session } },
      });
      return row ? { allowed: row.allowed === true } : null;
    }
    const row = mem.consent.get(`${propertyId}\n${session}`);
    return row ? { allowed: row.allowed === true } : null;
  },

  // Deletes the session's ANONYMOUS events only (customer null).
  async deleteAnonymousEvents(propertyId, session) {
    if (DATABASE_ENABLED) {
      const result = await db().intelligenceEvent.deleteMany({
        where: { propertyId, session, customerId: null },
      });
      return result.count;
    }
    let count = 0;
    for (const [id, e] of mem.events) {
      if (e.property === propertyId && e.session === session && e.customer == null) {
        mem.events.delete(id);
        count += 1;
      }
    }
    return count;
  },

  // Insert-or-ignore on the event id. Returns true when the event
  // was stored, false when it was a duplicate.
  async insertEventIgnore(event) {
    if (DATABASE_ENABLED) {
      try {
        await db().intelligenceEvent.create({
          data: {
            id: event.id,
            propertyId: event.property,
            session: event.session,
            type: event.type,
            city: event.city ?? null,
            appliance: event.appliance ?? null,
            channel: event.channel ?? null,
            amountCents: event.amount ?? 0,
            customerId: event.customer ?? null,
          },
        });
        return true;
      } catch (error) {
        if (error?.code === 'P2002') return false;
        throw error;
      }
    }
    if (mem.events.has(event.id)) return false;
    mem.events.set(event.id, {
      id: event.id,
      property: event.property,
      session: event.session,
      type: event.type,
      city: event.city ?? null,
      appliance: event.appliance ?? null,
      channel: event.channel ?? null,
      amount: event.amount ?? 0,
      customer: event.customer ?? null,
      ts: new Date().toISOString(),
    });
    return true;
  },

  async createCustomer({ label, createdById }) {
    if (DATABASE_ENABLED) {
      const row = await db().intelligenceCustomer.create({
        data: { label, createdById: createdById ?? null },
      });
      return customerFromDb(row);
    }
    const row = {
      id: randomUUID(),
      label,
      createdById: createdById ?? null,
      createdAt: new Date().toISOString(),
    };
    mem.customers.set(row.id, row);
    return { ...row };
  },

  async getCustomer(id) {
    if (DATABASE_ENABLED) {
      return customerFromDb(await db().intelligenceCustomer.findUnique({ where: { id } }));
    }
    const row = mem.customers.get(id);
    return row ? { ...row } : null;
  },

  async listCustomers(limit) {
    if (DATABASE_ENABLED) {
      const rows = await db().intelligenceCustomer.findMany({
        orderBy: { createdAt: 'desc' },
        take: limit,
      });
      return rows.map(customerFromDb);
    }
    return [...mem.customers.values()].slice(0, limit).map((r) => ({ ...r }));
  },

  async recentEvents({ q, limit }) {
    if (DATABASE_ENABLED) {
      const where = q
        ? {
            OR: [
              { type: { contains: q, mode: 'insensitive' } },
              { city: { contains: q, mode: 'insensitive' } },
              { appliance: { contains: q, mode: 'insensitive' } },
              { channel: { contains: q, mode: 'insensitive' } },
              { propertyId: { contains: q, mode: 'insensitive' } },
            ],
          }
        : {};
      const rows = await db().intelligenceEvent.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
      });
      return rows.map(eventFromDb);
    }
    let rows = [...mem.events.values()].sort((a, b) => (a.ts < b.ts ? 1 : -1));
    if (q) {
      const needle = q.toLowerCase();
      rows = rows.filter((e) =>
        [e.type, e.city, e.appliance, e.channel, e.property].some(
          (v) => typeof v === 'string' && v.toLowerCase().includes(needle),
        ),
      );
    }
    return rows.slice(0, limit).map(memEventRow);
  },

  async journey(customerId, limit) {
    if (DATABASE_ENABLED) {
      const rows = await db().intelligenceEvent.findMany({
        where: { customerId },
        orderBy: { createdAt: 'asc' },
        take: limit,
      });
      return rows.map(eventFromDb);
    }
    return [...mem.events.values()]
      .filter((e) => e.customer === customerId)
      .sort((a, b) => (a.ts < b.ts ? -1 : 1))
      .slice(0, limit)
      .map(memEventRow);
  },

  // The starter's overview: per-type counts + amount sums, counts by
  // property / city / channel, and the distinct (property, session)
  // count, all inside the window.
  async overview(sinceIso) {
    const since = new Date(sinceIso);
    if (DATABASE_ENABLED) {
      const client = db();
      const where = { createdAt: { gte: since } };
      const [byType, byProperty, byCity, byChannel, sessionRows] = await Promise.all([
        client.intelligenceEvent.groupBy({
          by: ['type'],
          where,
          _count: { _all: true },
          _sum: { amountCents: true },
        }),
        client.intelligenceEvent.groupBy({ by: ['propertyId'], where, _count: { _all: true } }),
        client.intelligenceEvent.groupBy({ by: ['city'], where, _count: { _all: true } }),
        client.intelligenceEvent.groupBy({ by: ['channel'], where, _count: { _all: true } }),
        client.intelligenceEvent.findMany({
          where,
          distinct: ['propertyId', 'session'],
          select: { propertyId: true, session: true },
        }),
      ]);
      const sortDesc = (rows) => rows.sort((a, b) => b.n - a.n);
      return {
        rows: byType
          .map((r) => ({ type: r.type, n: r._count._all, amount: r._sum.amountCents ?? 0 }))
          .sort((a, b) => a.type.localeCompare(b.type)),
        properties: sortDesc(byProperty.map((r) => ({ property: r.propertyId, n: r._count._all }))),
        cities: sortDesc(
          byCity.filter((r) => r.city != null).map((r) => ({ city: r.city, n: r._count._all })),
        ),
        channels: byChannel
          .filter((r) => r.channel != null)
          .map((r) => ({ channel: r.channel, n: r._count._all })),
        sessions: sessionRows.length,
      };
    }
    const events = memSince([...mem.events.values()], sinceIso);
    const typeMap = new Map();
    for (const e of events) {
      const row = typeMap.get(e.type) || { type: e.type, n: 0, amount: 0 };
      row.n += 1;
      row.amount += e.amount || 0;
      typeMap.set(e.type, row);
    }
    const sessions = new Set(events.map((e) => `${e.property}\n${e.session}`)).size;
    return {
      rows: [...typeMap.values()].sort((a, b) => a.type.localeCompare(b.type)),
      properties: memCounts(events, 'property'),
      cities: memCounts(events, 'city'),
      channels: memCounts(events, 'channel'),
      sessions,
    };
  },

  // Booking-error counts by property inside the window (the
  // starter's alerts read).
  async bookingErrorsByProperty(sinceIso) {
    if (DATABASE_ENABLED) {
      const rows = await db().intelligenceEvent.groupBy({
        by: ['propertyId'],
        where: { type: 'booking.error', createdAt: { gte: new Date(sinceIso) } },
        _count: { _all: true },
      });
      return rows
        .map((r) => ({ property: r.propertyId, n: r._count._all }))
        .sort((a, b) => b.n - a.n);
    }
    const events = memSince([...mem.events.values()], sinceIso).filter(
      (e) => e.type === 'booking.error',
    );
    return memCounts(events, 'property');
  },
};
