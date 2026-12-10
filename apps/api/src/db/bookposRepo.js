import { randomUUID } from 'node:crypto';
import { DATABASE_ENABLED, db } from './client.js';

/**
 * BookPOS repository (PT-427, 2026-12-10). Same dual-mode discipline
 * as laundryRepo / care360Repo: Prisma when DATABASE_URL is set, an
 * in-memory fallback with identical shapes when it is not.
 *
 * Invariants enforced here:
 *  - a Mobile request transition and its audit row are written in the
 *    SAME flow, and the optimistic version check happens inside it;
 *  - exact (tech, slot) reservation conflicts are refused across the
 *    blocking statuses (reserved / confirmed / assigned /
 *    in_progress / completed) — the source's unique-index semantics,
 *    backed in database mode by a partial unique index as well;
 *  - a kiosk booking creation is transactional: the slot row is
 *    locked, active bookings (status != cancelled) are counted, and
 *    the booking + its outbox event are written together;
 *  - (device, request_key) idempotency: a duplicate key returns the
 *    existing booking, never a second one;
 *  - a kiosk device token is stored ONLY as its SHA-256 hash; the
 *    hash never leaves this layer in list/report shapes.
 */

function fail(status, code, message) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

function iso(value) {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString() : value;
}

const BLOCKING_STATUSES = ['reserved', 'confirmed', 'assigned', 'in_progress', 'completed'];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ─── Shape mappers ──────────────────────────────────────────────────

function requestFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    data: row.data ?? {},
    status: row.status,
    owner: row.ownerId,
    ownerId: row.ownerId,
    slot: iso(row.slot),
    tech: row.techId ?? null,
    techId: row.techId ?? null,
    version: row.version,
    bookOsRef: row.bookOsRef ?? null,
    isDemo: Boolean(row.isDemo),
    created: iso(row.createdAt),
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function auditFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    request_id: row.requestId ?? null,
    requestId: row.requestId ?? null,
    actor: row.actorId ?? null,
    actorId: row.actorId ?? null,
    actorHat: row.actorHat ?? null,
    action: row.action,
    at: iso(row.createdAt),
    createdAt: iso(row.createdAt),
  };
}

function terminalFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    label: row.label,
    role: row.role,
    active: row.active ? 1 : 0,
    isDemo: Boolean(row.isDemo),
  };
}

function partnerFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    share: row.sharePercent,
    sharePercent: row.sharePercent,
    commission: row.commissionCents,
    commissionCents: row.commissionCents,
    isDemo: Boolean(row.isDemo),
    createdAt: iso(row.createdAt),
  };
}

function kioskDeviceFromDb(row, { withPartner = false } = {}) {
  if (!row) return null;
  return {
    id: row.id,
    merchant_id: row.partnerId,
    partnerId: row.partnerId,
    partnerName: withPartner ? (row.partner?.name ?? null) : undefined,
    model: row.model,
    vendor: row.vendor,
    active: row.active,
    enabled: row.active,
    last_seen: iso(row.lastSeen),
    lastSeen: iso(row.lastSeen),
    isDemo: Boolean(row.isDemo),
  };
}

function slotFromDb(row, remaining) {
  if (!row) return null;
  return {
    id: row.id,
    service: row.service,
    zip: row.zip,
    start: iso(row.startsAt),
    starts_at: iso(row.startsAt),
    startsAt: iso(row.startsAt),
    capacity: row.capacity,
    remaining: remaining == null ? undefined : remaining,
    isDemo: Boolean(row.isDemo),
  };
}

function kioskBookingFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    device: row.deviceId,
    deviceId: row.deviceId,
    slot: row.slotId,
    slotId: row.slotId,
    name: row.name,
    phone: row.phone,
    address: row.address,
    contact: row.contact ?? '',
    status: row.status,
    fee: row.feeCents,
    feeCents: row.feeCents,
    commission: row.commissionCents,
    commissionCents: row.commissionCents,
    sharePercent: row.sharePercent,
    deposit_cents: row.depositCents,
    depositCents: row.depositCents,
    depositStatus: row.depositStatus,
    payment: row.paymentStatus,
    paymentStatus: row.paymentStatus,
    payment_id: row.paymentId ?? null,
    paymentId: row.paymentId ?? null,
    paid: Boolean(row.paid),
    request_key: row.requestKey,
    requestKey: row.requestKey,
    bookOsRef: row.bookOsRef ?? null,
    isDemo: Boolean(row.isDemo),
    created: iso(row.createdAt),
    createdAt: iso(row.createdAt),
  };
}

function adFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    merchant_id: row.partnerId ?? null,
    partnerId: row.partnerId ?? null,
    headline: row.headline,
    image_url: row.imageUrl ?? null,
    imageUrl: row.imageUrl ?? null,
    link_url: row.linkUrl ?? null,
    linkUrl: row.linkUrl ?? null,
    starts_at: iso(row.startsAt),
    ends_at: iso(row.endsAt),
    approved: Boolean(row.approved),
    isDemo: Boolean(row.isDemo),
  };
}

// ─── In-memory fallback store ───────────────────────────────────────

const mem = {
  requests: new Map(),
  audit: [],
  terminals: new Map(),
  partners: new Map(),
  devices: new Map(),
  slots: new Map(),
  kioskBookings: new Map(),
  ads: new Map(),
  adEvents: [],
  outbox: new Map(),
};

const memRepo = {
  async createRequestIdempotent({ id, data, ownerId }, actor) {
    const existing = mem.requests.get(id);
    if (existing) {
      if (existing.ownerId !== ownerId || JSON.stringify(existing.data) !== JSON.stringify(data)) {
        throw fail(400, 'ID_CONFLICT', 'Request ID conflict');
      }
      return { request: existing, created: false };
    }
    const now = new Date().toISOString();
    const row = {
      id,
      data,
      status: 'new',
      owner: ownerId,
      ownerId,
      slot: null,
      tech: null,
      techId: null,
      version: 0,
      bookOsRef: null,
      isDemo: false,
      created: now,
      createdAt: now,
      updatedAt: now,
    };
    mem.requests.set(id, row);
    mem.audit.push({
      id: randomUUID(),
      request_id: id,
      requestId: id,
      actor: actor.id,
      actorId: actor.id,
      actorHat: null,
      action: 'created',
      at: now,
      createdAt: now,
    });
    return { request: row, created: true };
  },
  async listRequests() {
    return [...mem.requests.values()].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  },
  async getRequest(id) {
    return mem.requests.get(id) || null;
  },
  async applyTransition({ id, status, ownerId, slot, techId, expectedVersion }, actor) {
    const row = mem.requests.get(id);
    if (!row || row.version !== expectedVersion) {
      throw fail(400, 'STALE_VERSION', 'Stale version; refresh');
    }
    if (slot && techId) {
      for (const other of mem.requests.values()) {
        if (
          other.id !== id &&
          other.techId === techId &&
          other.slot === slot &&
          BLOCKING_STATUSES.includes(other.status)
        ) {
          throw fail(409, 'SLOT_RESERVED', 'Slot already reserved');
        }
      }
    }
    row.status = status;
    row.ownerId = ownerId;
    row.owner = ownerId;
    row.slot = slot;
    row.techId = techId;
    row.tech = techId;
    row.version += 1;
    row.updatedAt = new Date().toISOString();
    mem.audit.push({
      id: randomUUID(),
      request_id: id,
      requestId: id,
      actor: actor.id,
      actorId: actor.id,
      actorHat: actor.hat || null,
      action: status,
      at: row.updatedAt,
      createdAt: row.updatedAt,
    });
    return row;
  },
  async setRequestBookOsRef(id, ref, actor) {
    const row = mem.requests.get(id);
    if (!row) return null;
    row.bookOsRef = ref;
    row.updatedAt = new Date().toISOString();
    mem.audit.push({
      id: randomUUID(),
      request_id: id,
      requestId: id,
      actor: actor.id,
      actorId: actor.id,
      actorHat: actor.hat || null,
      action: 'bookos_ref',
      at: row.updatedAt,
      createdAt: row.updatedAt,
    });
    return row;
  },
  async listTerminals() {
    return [...mem.terminals.values()];
  },
  async upsertTerminal({ id, label, role, active }) {
    const row = { id, label, role, active: active ? 1 : 0, isDemo: false };
    mem.terminals.set(id, row);
    return [...mem.terminals.values()];
  },
  async listAudit() {
    return [...mem.audit].sort((a, b) => (a.at < b.at ? 1 : -1));
  },
  async createPartner({ name, sharePercent, commissionCents }) {
    const row = {
      id: randomUUID(),
      name,
      share: sharePercent,
      sharePercent,
      commission: commissionCents,
      commissionCents,
      isDemo: false,
      createdAt: new Date().toISOString(),
    };
    mem.partners.set(row.id, row);
    return row;
  },
  async getPartner(id) {
    return mem.partners.get(id) || null;
  },
  async listPartners() {
    return [...mem.partners.values()];
  },
  async createKioskDevice({ partnerId, tokenHash, model, vendor }) {
    const row = {
      id: randomUUID(),
      merchant_id: partnerId,
      partnerId,
      tokenHash,
      model,
      vendor,
      active: true,
      enabled: true,
      last_seen: null,
      lastSeen: null,
      isDemo: false,
    };
    mem.devices.set(row.id, row);
    return row;
  },
  async listKioskDevices() {
    return [...mem.devices.values()].map((row) => ({
      ...row,
      partnerName: mem.partners.get(row.partnerId)?.name ?? null,
      tokenHash: undefined,
    }));
  },
  async findKioskDeviceByTokenHash(tokenHash) {
    for (const row of mem.devices.values()) {
      if (row.tokenHash === tokenHash) return row;
    }
    return null;
  },
  async touchKioskDevice(id) {
    const row = mem.devices.get(id);
    if (row) {
      row.lastSeen = new Date().toISOString();
      row.last_seen = row.lastSeen;
    }
  },
  async setKioskDeviceActive(id, active) {
    const row = mem.devices.get(id);
    if (!row) return null;
    row.active = active;
    row.enabled = active;
    return row;
  },
  async createSlot({ service, zip, startsAt, capacity }) {
    const row = {
      id: randomUUID(),
      service,
      zip,
      start: startsAt,
      starts_at: startsAt,
      startsAt,
      capacity,
      isDemo: false,
    };
    mem.slots.set(row.id, row);
    return { ...row, remaining: capacity };
  },
  async listSlotsWithRemaining() {
    return [...mem.slots.values()]
      .map((slot) => {
        const used = [...mem.kioskBookings.values()].filter(
          (b) => b.slotId === slot.id && b.status !== 'cancelled',
        ).length;
        return { ...slot, remaining: slot.capacity - used };
      })
      .sort((a, b) => (a.startsAt < b.startsAt ? -1 : 1));
  },
  async createAd(data) {
    const row = {
      id: randomUUID(),
      merchant_id: data.partnerId,
      partnerId: data.partnerId,
      headline: data.headline,
      image_url: data.imageUrl,
      imageUrl: data.imageUrl,
      link_url: data.linkUrl,
      linkUrl: data.linkUrl,
      starts_at: data.startsAt,
      ends_at: data.endsAt,
      approved: data.approved,
      isDemo: false,
    };
    mem.ads.set(row.id, row);
    return row;
  },
  async listAds() {
    return [...mem.ads.values()];
  },
  async listServableAds(partnerId) {
    const now = new Date().toISOString();
    return [...mem.ads.values()].filter(
      (ad) =>
        ad.approved &&
        ad.starts_at <= now &&
        now <= ad.ends_at &&
        (ad.partnerId == null || ad.partnerId === partnerId),
    );
  },
  async insertAdEventIfServable(device, adId, kind) {
    const servable = await memRepo.listServableAds(device.partnerId);
    if (!servable.some((ad) => ad.id === adId)) return false;
    mem.adEvents.push({
      id: randomUUID(),
      deviceId: device.id,
      adId,
      kind,
      createdAt: new Date().toISOString(),
    });
    return true;
  },
  async findKioskBookingByKey(deviceId, key) {
    for (const row of mem.kioskBookings.values()) {
      if (row.deviceId === deviceId && row.requestKey === key) return row;
    }
    return null;
  },
  async bookKioskSlot(device, slotId, fields) {
    const slot = mem.slots.get(slotId);
    if (!slot || slot.startsAt <= new Date().toISOString()) {
      throw fail(409, 'SLOT_UNAVAILABLE', 'Slot unavailable');
    }
    const used = [...mem.kioskBookings.values()].filter(
      (b) => b.slotId === slotId && b.status !== 'cancelled',
    ).length;
    if (used >= slot.capacity) throw fail(409, 'SLOT_FULL', 'Slot full');
    const now = new Date().toISOString();
    const row = {
      id: randomUUID(),
      device: device.id,
      deviceId: device.id,
      slot: slotId,
      slotId,
      name: fields.name,
      phone: fields.phone,
      address: fields.address,
      contact: fields.contact,
      status: 'reserved',
      fee: fields.feeCents,
      feeCents: fields.feeCents,
      commission: fields.commissionCents,
      commissionCents: fields.commissionCents,
      sharePercent: fields.sharePercent,
      deposit_cents: 0,
      depositCents: 0,
      depositStatus: 'NOT_REQUIRED',
      payment: 'unpaid',
      paymentStatus: 'unpaid',
      payment_id: null,
      paymentId: null,
      paid: false,
      request_key: fields.requestKey,
      requestKey: fields.requestKey,
      bookOsRef: null,
      isDemo: false,
      created: now,
      createdAt: now,
    };
    mem.kioskBookings.set(row.id, row);
    const event = {
      id: randomUUID(),
      kind: 'booking.reserved',
      booking: row.id,
      bookingId: row.id,
      sent: 0,
      createdAt: now,
    };
    mem.outbox.set(event.id, event);
    return row;
  },
  async getKioskBooking(id) {
    return mem.kioskBookings.get(id) || null;
  },
  async listKioskBookings() {
    return [...mem.kioskBookings.values()].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  },
  async applyKioskBookingStatus(id, status, bookOsRef) {
    const row = mem.kioskBookings.get(id);
    if (!row) return null;
    row.status = status;
    if (bookOsRef !== undefined) row.bookOsRef = bookOsRef;
    const event = {
      id: randomUUID(),
      kind: `booking.${status}`,
      booking: id,
      bookingId: id,
      sent: 0,
      createdAt: new Date().toISOString(),
    };
    mem.outbox.set(event.id, event);
    return row;
  },
  async getKioskReceipt(deviceId, bookingId) {
    const row = mem.kioskBookings.get(bookingId);
    if (!row || row.deviceId !== deviceId) return null;
    const slot = mem.slots.get(row.slotId);
    if (!slot) return null;
    return {
      id: row.id,
      status: row.status,
      name: row.name,
      service: slot.service,
      start: slot.startsAt,
      fee: row.feeCents,
      feeCents: row.feeCents,
      depositStatus: row.depositStatus,
      payment: row.paymentStatus,
    };
  },
  async deviceReport() {
    return [...mem.devices.values()].map((device) => ({
      id: device.id,
      model: device.model,
      vendor: device.vendor,
      last_seen: device.lastSeen,
      lastSeen: device.lastSeen,
      active: device.active,
      name: mem.partners.get(device.partnerId)?.name ?? null,
      partnerName: mem.partners.get(device.partnerId)?.name ?? null,
      bookings: [...mem.kioskBookings.values()].filter((b) => b.deviceId === device.id).length,
      impressions: mem.adEvents.filter((e) => e.deviceId === device.id && e.kind === 'impression')
        .length,
    }));
  },
  async listUnsentOutbox() {
    return [...mem.outbox.values()]
      .filter((event) => !event.sent)
      .slice(0, 100)
      .map((event) => {
        const booking = mem.kioskBookings.get(event.bookingId);
        return {
          ...event,
          sent: Boolean(event.sent),
          status: booking?.status ?? null,
          slot: booking?.slotId ?? null,
        };
      });
  },
  async booknexAggregates() {
    const bookings = [...mem.kioskBookings.values()];
    const countByStatus = (rows) => rows.reduce((counts, row) => {
      counts[row.status] = (counts[row.status] || 0) + 1;
      return counts;
    }, {});
    return {
      bookings: bookings.length,
      recordedPaidCents: bookings
        .filter((booking) => booking.paid || booking.paymentStatus === 'paid')
        .reduce((sum, booking) => sum + (booking.feeCents || 0), 0),
      completedCommissionCents: bookings
        .filter((booking) => booking.status === 'completed')
        .reduce((sum, booking) => sum + (booking.commissionCents || 0), 0),
      pendingOutbox: [...mem.outbox.values()].filter((event) => !event.sent).length,
      requestsByStatus: countByStatus([...mem.requests.values()]),
      bookingsByStatus: countByStatus(bookings),
    };
  },
  async ackOutbox(id) {
    const row = mem.outbox.get(id);
    if (!row) return null;
    row.sent = 1;
    return row;
  },
};

// ─── Prisma repository ──────────────────────────────────────────────

const prismaRepo = {
  async createRequestIdempotent({ id, data, ownerId }, actor) {
    const client = db();
    const existing = await client.bookPosRequest.findUnique({ where: { id } });
    if (existing) {
      if (
        existing.ownerId !== ownerId ||
        JSON.stringify(existing.data) !== JSON.stringify(data)
      ) {
        throw fail(400, 'ID_CONFLICT', 'Request ID conflict');
      }
      return { request: requestFromDb(existing), created: false };
    }
    const created = await client.$transaction(async (tx) => {
      const row = await tx.bookPosRequest.create({
        data: { id, data, status: 'new', ownerId },
      });
      await tx.bookPosAudit.create({
        data: { requestId: id, actorId: actor.id, action: 'created' },
      });
      return row;
    });
    return { request: requestFromDb(created), created: true };
  },
  async listRequests() {
    const rows = await db().bookPosRequest.findMany({ orderBy: { createdAt: 'desc' } });
    return rows.map(requestFromDb);
  },
  async getRequest(id) {
    return requestFromDb(await db().bookPosRequest.findUnique({ where: { id } }));
  },
  async applyTransition({ id, status, ownerId, slot, techId, expectedVersion }, actor) {
    const client = db();
    try {
      return await client.$transaction(async (tx) => {
        if (slot && techId) {
          const conflict = await tx.bookPosRequest.findFirst({
            where: {
              techId,
              slot: new Date(slot),
              status: { in: BLOCKING_STATUSES },
              id: { not: id },
            },
          });
          if (conflict) throw fail(409, 'SLOT_RESERVED', 'Slot already reserved');
        }
        const updated = await tx.bookPosRequest.updateMany({
          where: { id, version: expectedVersion },
          data: {
            status,
            ownerId,
            slot: slot ? new Date(slot) : null,
            techId,
            version: expectedVersion + 1,
          },
        });
        if (!updated.count) throw fail(400, 'STALE_VERSION', 'Stale version; refresh');
        await tx.bookPosAudit.create({
          data: { requestId: id, actorId: actor.id, actorHat: actor.hat || null, action: status },
        });
        return requestFromDb(await tx.bookPosRequest.findUnique({ where: { id } }));
      });
    } catch (error) {
      if (error?.code === 'P2002') throw fail(409, 'SLOT_RESERVED', 'Slot already reserved');
      throw error;
    }
  },
  async setRequestBookOsRef(id, ref, actor) {
    const client = db();
    const row = await client.$transaction(async (tx) => {
      const updated = await tx.bookPosRequest.update({
        where: { id },
        data: { bookOsRef: ref },
      });
      await tx.bookPosAudit.create({
        data: { requestId: id, actorId: actor.id, actorHat: actor.hat || null, action: 'bookos_ref' },
      });
      return updated;
    });
    return requestFromDb(row);
  },
  async listTerminals() {
    const rows = await db().bookPosTerminal.findMany({ orderBy: { createdAt: 'asc' } });
    return rows.map(terminalFromDb);
  },
  async upsertTerminal({ id, label, role, active }) {
    const client = db();
    await client.bookPosTerminal.upsert({
      where: { id },
      update: { label, role, active },
      create: { id, label, role, active },
    });
    return prismaRepo.listTerminals();
  },
  async listAudit() {
    const rows = await db().bookPosAudit.findMany({
      orderBy: { createdAt: 'desc' },
      take: 500,
    });
    return rows.map(auditFromDb);
  },
  async createPartner({ name, sharePercent, commissionCents }) {
    const row = await db().bookPosPartner.create({
      data: { name, sharePercent, commissionCents },
    });
    return partnerFromDb(row);
  },
  async getPartner(id) {
    if (!id || !UUID_RE.test(id)) return null;
    return partnerFromDb(await db().bookPosPartner.findUnique({ where: { id } }));
  },
  async listPartners() {
    const rows = await db().bookPosPartner.findMany({ orderBy: { createdAt: 'asc' } });
    return rows.map(partnerFromDb);
  },
  async createKioskDevice({ partnerId, tokenHash, model, vendor }) {
    const row = await db().bookPosKioskDevice.create({
      data: { partnerId, tokenHash, model, vendor },
    });
    return kioskDeviceFromDb(row);
  },
  async listKioskDevices() {
    const rows = await db().bookPosKioskDevice.findMany({
      orderBy: { createdAt: 'asc' },
      include: { partner: true },
    });
    return rows.map((row) => kioskDeviceFromDb(row, { withPartner: true }));
  },
  async findKioskDeviceByTokenHash(tokenHash) {
    const row = await db().bookPosKioskDevice.findUnique({ where: { tokenHash } });
    if (!row) return null;
    return { ...kioskDeviceFromDb(row), partnerId: row.partnerId };
  },
  async touchKioskDevice(id) {
    await db().bookPosKioskDevice.update({ where: { id }, data: { lastSeen: new Date() } });
  },
  async setKioskDeviceActive(id, active) {
    if (!UUID_RE.test(id)) return null;
    const existing = await db().bookPosKioskDevice.findUnique({ where: { id } });
    if (!existing) return null;
    const row = await db().bookPosKioskDevice.update({ where: { id }, data: { active } });
    return kioskDeviceFromDb(row);
  },
  async createSlot({ service, zip, startsAt, capacity }) {
    const row = await db().bookPosSlot.create({
      data: { service, zip, startsAt: new Date(startsAt), capacity },
    });
    return slotFromDb(row, capacity);
  },
  async listSlotsWithRemaining() {
    const client = db();
    const rows = await client.bookPosSlot.findMany({ orderBy: { startsAt: 'asc' } });
    const counts = await client.bookPosKioskBooking.groupBy({
      by: ['slotId'],
      where: { status: { not: 'cancelled' } },
      _count: { _all: true },
    });
    const bySlot = new Map(counts.map((c) => [c.slotId, c._count._all]));
    return rows.map((row) => slotFromDb(row, row.capacity - (bySlot.get(row.id) || 0)));
  },
  async createAd(data) {
    const row = await db().bookPosAd.create({
      data: {
        partnerId: data.partnerId,
        headline: data.headline,
        imageUrl: data.imageUrl,
        linkUrl: data.linkUrl,
        startsAt: new Date(data.startsAt),
        endsAt: new Date(data.endsAt),
        approved: data.approved,
      },
    });
    return adFromDb(row);
  },
  async listAds() {
    const rows = await db().bookPosAd.findMany({ orderBy: { createdAt: 'desc' } });
    return rows.map(adFromDb);
  },
  async listServableAds(partnerId) {
    const now = new Date();
    const rows = await db().bookPosAd.findMany({
      where: {
        approved: true,
        startsAt: { lte: now },
        endsAt: { gte: now },
        OR: [{ partnerId: null }, { partnerId }],
      },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(adFromDb);
  },
  async insertAdEventIfServable(device, adId, kind) {
    if (!UUID_RE.test(adId)) return false;
    const client = db();
    const now = new Date();
    const ad = await client.bookPosAd.findFirst({
      where: {
        id: adId,
        approved: true,
        startsAt: { lte: now },
        endsAt: { gte: now },
        OR: [{ partnerId: null }, { partnerId: device.partnerId }],
      },
    });
    if (!ad) return false;
    await client.bookPosAdEvent.create({ data: { deviceId: device.id, adId, kind } });
    return true;
  },
  async findKioskBookingByKey(deviceId, key) {
    const row = await db().bookPosKioskBooking.findUnique({
      where: { deviceId_requestKey: { deviceId, requestKey: key } },
    });
    return kioskBookingFromDb(row);
  },
  async bookKioskSlot(device, slotId, fields) {
    const client = db();
    if (!UUID_RE.test(slotId)) throw fail(409, 'SLOT_UNAVAILABLE', 'Slot unavailable');
    try {
      return await client.$transaction(async (tx) => {
        const locked = await tx.$queryRaw`
          SELECT "id", "startsAt", "capacity" FROM "BookPosSlot" WHERE "id" = ${slotId}::uuid FOR UPDATE
        `;
        const slot = locked[0];
        if (!slot || new Date(slot.startsAt).getTime() <= Date.now()) {
          throw fail(409, 'SLOT_UNAVAILABLE', 'Slot unavailable');
        }
        const used = await tx.bookPosKioskBooking.count({
          where: { slotId, status: { not: 'cancelled' } },
        });
        if (used >= slot.capacity) throw fail(409, 'SLOT_FULL', 'Slot full');
        const row = await tx.bookPosKioskBooking.create({
          data: {
            deviceId: device.id,
            slotId,
            name: fields.name,
            phone: fields.phone,
            address: fields.address,
            contact: fields.contact,
            status: 'reserved',
            feeCents: fields.feeCents,
            commissionCents: fields.commissionCents,
            sharePercent: fields.sharePercent,
            depositCents: 0,
            depositStatus: 'NOT_REQUIRED',
            paymentStatus: 'unpaid',
            paid: false,
            requestKey: fields.requestKey,
          },
        });
        await tx.bookPosOutboxEvent.create({
          data: { kind: 'booking.reserved', bookingId: row.id },
        });
        return kioskBookingFromDb(row);
      });
    } catch (error) {
      if (error?.code === 'P2002') {
        // Lost an idempotency race: return the booking that won it.
        const existing = await prismaRepo.findKioskBookingByKey(device.id, fields.requestKey);
        if (existing) return existing;
      }
      throw error;
    }
  },
  async getKioskBooking(id) {
    if (!UUID_RE.test(id)) return null;
    return kioskBookingFromDb(await db().bookPosKioskBooking.findUnique({ where: { id } }));
  },
  async listKioskBookings() {
    const rows = await db().bookPosKioskBooking.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    return rows.map(kioskBookingFromDb);
  },
  async applyKioskBookingStatus(id, status, bookOsRef) {
    const client = db();
    const row = await client.$transaction(async (tx) => {
      const updated = await tx.bookPosKioskBooking.update({
        where: { id },
        data: { status, ...(bookOsRef !== undefined ? { bookOsRef } : {}) },
      });
      await tx.bookPosOutboxEvent.create({
        data: { kind: `booking.${status}`, bookingId: id },
      });
      return updated;
    });
    return kioskBookingFromDb(row);
  },
  async getKioskReceipt(deviceId, bookingId) {
    if (!UUID_RE.test(bookingId)) return null;
    const row = await db().bookPosKioskBooking.findFirst({
      where: { id: bookingId, deviceId },
      include: { slot: true },
    });
    if (!row) return null;
    return {
      id: row.id,
      status: row.status,
      name: row.name,
      service: row.slot.service,
      start: iso(row.slot.startsAt),
      fee: row.feeCents,
      feeCents: row.feeCents,
      depositStatus: row.depositStatus,
      payment: row.paymentStatus,
    };
  },
  async deviceReport() {
    const client = db();
    const rows = await client.bookPosKioskDevice.findMany({
      orderBy: { createdAt: 'asc' },
      include: {
        partner: true,
        _count: { select: { bookings: true } },
      },
    });
    const impressions = await client.bookPosAdEvent.groupBy({
      by: ['deviceId'],
      where: { kind: 'impression' },
      _count: { _all: true },
    });
    const byDevice = new Map(impressions.map((r) => [r.deviceId, r._count._all]));
    return rows.map((row) => ({
      id: row.id,
      model: row.model,
      vendor: row.vendor,
      last_seen: iso(row.lastSeen),
      lastSeen: iso(row.lastSeen),
      active: row.active,
      name: row.partner?.name ?? null,
      partnerName: row.partner?.name ?? null,
      bookings: row._count.bookings,
      impressions: byDevice.get(row.id) || 0,
    }));
  },
  async listUnsentOutbox() {
    const rows = await db().bookPosOutboxEvent.findMany({
      where: { sent: false },
      orderBy: { createdAt: 'asc' },
      take: 100,
      include: { booking: true },
    });
    return rows.map((row) => ({
      id: row.id,
      kind: row.kind,
      booking: row.bookingId,
      bookingId: row.bookingId,
      sent: row.sent,
      status: row.booking?.status ?? null,
      slot: row.booking?.slotId ?? null,
      createdAt: iso(row.createdAt),
    }));
  },
  async booknexAggregates() {
    const client = db();
    const [bookings, paid, completed, pendingOutbox, requestGroups, bookingGroups] =
      await Promise.all([
        client.bookPosKioskBooking.count(),
        client.bookPosKioskBooking.aggregate({
          where: { OR: [{ paid: true }, { paymentStatus: 'paid' }] },
          _sum: { feeCents: true },
        }),
        client.bookPosKioskBooking.aggregate({
          where: { status: 'completed' },
          _sum: { commissionCents: true },
        }),
        client.bookPosOutboxEvent.count({ where: { sent: false } }),
        client.bookPosRequest.groupBy({ by: ['status'], _count: { _all: true } }),
        client.bookPosKioskBooking.groupBy({ by: ['status'], _count: { _all: true } }),
      ]);
    const groups = (rows) => Object.fromEntries(rows.map((row) => [row.status, row._count._all]));
    return {
      bookings,
      recordedPaidCents: paid._sum.feeCents || 0,
      completedCommissionCents: completed._sum.commissionCents || 0,
      pendingOutbox,
      requestsByStatus: groups(requestGroups),
      bookingsByStatus: groups(bookingGroups),
    };
  },
  async ackOutbox(id) {
    if (!UUID_RE.test(id)) return null;
    const existing = await db().bookPosOutboxEvent.findUnique({ where: { id } });
    if (!existing) return null;
    return db().bookPosOutboxEvent.update({ where: { id }, data: { sent: true } });
  },
};

export const bookposRepo = DATABASE_ENABLED ? prismaRepo : memRepo;
export { mem as bookposMemStore };
