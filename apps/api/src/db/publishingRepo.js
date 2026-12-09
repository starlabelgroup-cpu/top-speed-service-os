import { createId } from '../data/store.js';
import { DATABASE_ENABLED, db } from './client.js';

/**
 * Ad Share Publishing OS repository (PT-399, 2026-12-08). Same
 * dual-mode discipline as everywhereRepo: Prisma when DATABASE_URL
 * is set, an in-memory fallback with identical shapes when it is
 * not.
 *
 * Invariants enforced here:
 *  - an item version snapshot is stored at creation and on every
 *    edit, keyed by the (itemId, version) unique pair;
 *  - a permission row is unique per (itemId, channelId): a request
 *    creates it unapproved and never resets an existing decision —
 *    only an EDIT of the item resets approvals (the starter's rule,
 *    enforced in the service via resetPermissionsForItem);
 *  - rows are returned in the console's plain shape (ISO dates,
 *    booleans as booleans) regardless of mode.
 */

function iso(value) {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString() : value;
}

function blockedFromDb(value) {
  if (Array.isArray(value)) return value.map((x) => String(x).toLowerCase());
  return [];
}

function channelFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    ownerPartnerId: row.ownerPartnerId,
    name: row.name,
    category: row.category,
    blockedCategories: blockedFromDb(row.blockedCategories),
    active: row.active === true,
    createdById: row.createdById ?? null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function itemFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    ownerPartnerId: row.ownerPartnerId,
    title: row.title,
    body: row.body,
    category: row.category,
    sponsored: row.sponsored === true,
    state: row.state,
    releaseAt: iso(row.releaseAt),
    expiryAt: iso(row.expiryAt),
    version: row.version,
    createdById: row.createdById ?? null,
    reviewedById: row.reviewedById ?? null,
    reviewNote: row.reviewNote ?? null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function versionFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    itemId: row.itemId,
    version: row.version,
    snapshot: row.snapshot && typeof row.snapshot === 'object' ? row.snapshot : {},
    createdAt: iso(row.createdAt),
  };
}

function permissionFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    itemId: row.itemId,
    channelId: row.channelId,
    approved: row.approved === true,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function eventFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    actorId: row.actorId ?? null,
    action: row.action,
    itemId: row.itemId ?? null,
    channelId: row.channelId ?? null,
    createdAt: iso(row.createdAt),
  };
}

function balanceFromDb(row) {
  if (!row) return null;
  const benefits = row.benefits | 0;
  const loss = row.loss | 0;
  const costs = row.costs | 0;
  return {
    id: row.id,
    ownerPartnerId: row.ownerPartnerId,
    channelId: row.channelId,
    benefits,
    loss,
    costs,
    netCents: benefits - loss - costs,
    note: row.note ?? null,
    createdById: row.createdById ?? null,
    createdAt: iso(row.createdAt),
  };
}

// ─── Prisma mode ──────────────────────────────────────────────────

const prismaRepo = {
  async createChannel(data) {
    const row = await db().publishingChannel.create({
      data: {
        ownerPartnerId: data.ownerPartnerId,
        name: data.name,
        category: data.category,
        blockedCategories: data.blockedCategories ?? [],
        active: true,
        createdById: data.createdById ?? null,
      },
    });
    return channelFromDb(row);
  },
  async getChannel(id) {
    return channelFromDb(await db().publishingChannel.findUnique({ where: { id } }));
  },
  async listChannels({ partnerId = null, limit = 100 } = {}) {
    const where = {};
    if (partnerId) where.ownerPartnerId = partnerId;
    const rows = await db().publishingChannel.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(200, limit)),
    });
    return rows.map(channelFromDb);
  },
  async updateChannel(id, fields) {
    const row = await db().publishingChannel.update({ where: { id }, data: fields });
    return channelFromDb(row);
  },
  async createItem(data) {
    const row = await db().publishingItem.create({
      data: {
        ownerPartnerId: data.ownerPartnerId,
        title: data.title,
        body: data.body,
        category: data.category,
        sponsored: data.sponsored === true,
        state: 'draft',
        releaseAt: data.releaseAt,
        expiryAt: data.expiryAt,
        version: 1,
        createdById: data.createdById ?? null,
      },
    });
    return itemFromDb(row);
  },
  async getItem(id) {
    return itemFromDb(await db().publishingItem.findUnique({ where: { id } }));
  },
  async listItems({ partnerId = null, state = null, limit = 100 } = {}) {
    const where = {};
    if (partnerId) where.ownerPartnerId = partnerId;
    if (state) where.state = state;
    const rows = await db().publishingItem.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(200, limit)),
    });
    return rows.map(itemFromDb);
  },
  async updateItem(id, fields) {
    const row = await db().publishingItem.update({ where: { id }, data: fields });
    return itemFromDb(row);
  },
  async createItemVersion(data) {
    const row = await db().publishingItemVersion.create({
      data: { itemId: data.itemId, version: data.version, snapshot: data.snapshot ?? {} },
    });
    return versionFromDb(row);
  },
  async listItemVersions(itemId) {
    const rows = await db().publishingItemVersion.findMany({
      where: { itemId },
      orderBy: { version: 'asc' },
    });
    return rows.map(versionFromDb);
  },
  // Insert-or-ignore, the starter's INSERT OR IGNORE: an existing
  // row (and its decision) is returned untouched.
  async requestPermission(data) {
    const existing = await db().publishingPermission.findUnique({
      where: { itemId_channelId: { itemId: data.itemId, channelId: data.channelId } },
    });
    if (existing) return permissionFromDb(existing);
    const row = await db().publishingPermission.create({
      data: { itemId: data.itemId, channelId: data.channelId, approved: false },
    });
    return permissionFromDb(row);
  },
  async getPermission(itemId, channelId) {
    return permissionFromDb(await db().publishingPermission.findUnique({
      where: { itemId_channelId: { itemId, channelId } },
    }));
  },
  async updatePermission(id, fields) {
    const row = await db().publishingPermission.update({ where: { id }, data: fields });
    return permissionFromDb(row);
  },
  async resetPermissionsForItem(itemId) {
    await db().publishingPermission.updateMany({
      where: { itemId },
      data: { approved: false },
    });
  },
  async listPermissions({ itemId = null, channelId = null, limit = 200 } = {}) {
    const where = {};
    if (itemId) where.itemId = itemId;
    if (channelId) where.channelId = channelId;
    const rows = await db().publishingPermission.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(500, limit)),
    });
    return rows.map(permissionFromDb);
  },
  // The feed's candidate rows, the starter's SQL shape: approved
  // items, permitted on this channel, inside the window, newest
  // release first, capped. The blocked-category filter is applied
  // by the service, exactly as the starter filters in Python after
  // its SQL.
  async feedRows(channelId, nowIso, limit = 100) {
    const rows = await db().publishingItem.findMany({
      where: {
        state: 'approved',
        releaseAt: { lte: nowIso },
        expiryAt: { gt: nowIso },
        permissions: { some: { channelId, approved: true } },
      },
      orderBy: { releaseAt: 'desc' },
      take: Math.max(1, Math.min(100, limit)),
    });
    return rows.map(itemFromDb);
  },
  async createEvent(data) {
    const row = await db().publishingEvent.create({
      data: {
        actorId: data.actorId ?? null,
        action: data.action,
        itemId: data.itemId ?? null,
        channelId: data.channelId ?? null,
      },
    });
    return eventFromDb(row);
  },
  async listEvents(limit = 100) {
    const rows = await db().publishingEvent.findMany({
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(200, limit)),
    });
    return rows.map(eventFromDb);
  },
  async createBalance(data) {
    const row = await db().publishingBalanceEntry.create({
      data: {
        ownerPartnerId: data.ownerPartnerId,
        channelId: data.channelId,
        benefits: data.benefits,
        loss: data.loss,
        costs: data.costs,
        note: data.note ?? null,
        createdById: data.createdById ?? null,
      },
    });
    return balanceFromDb(row);
  },
  async listBalances({ partnerId = null, channelId = null, limit = 100 } = {}) {
    const where = {};
    if (partnerId) where.ownerPartnerId = partnerId;
    if (channelId) where.channelId = channelId;
    const rows = await db().publishingBalanceEntry.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(200, limit)),
    });
    return rows.map(balanceFromDb);
  },
};

// ─── In-memory mode ───────────────────────────────────────────────

const mem = {
  channels: [],
  items: [],
  versions: [],
  permissions: [],
  events: [],
  balances: [],
};

function nowIso() {
  return new Date().toISOString();
}

const memoryRepo = {
  async createChannel(data) {
    const row = {
      id: createId(),
      ownerPartnerId: data.ownerPartnerId,
      name: data.name,
      category: data.category,
      blockedCategories: [...(data.blockedCategories ?? [])],
      active: true,
      createdById: data.createdById ?? null,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    mem.channels.unshift(row);
    return channelFromDb({ ...row, blockedCategories: [...row.blockedCategories] });
  },
  async getChannel(id) {
    const row = mem.channels.find((c) => c.id === id);
    return row ? channelFromDb({ ...row, blockedCategories: [...row.blockedCategories] }) : null;
  },
  async listChannels({ partnerId = null, limit = 100 } = {}) {
    return mem.channels
      .filter((c) => !partnerId || c.ownerPartnerId === partnerId)
      .slice(0, Math.max(1, Math.min(200, limit)))
      .map((c) => channelFromDb({ ...c, blockedCategories: [...c.blockedCategories] }));
  },
  async updateChannel(id, fields) {
    const row = mem.channels.find((c) => c.id === id);
    if (!row) return null;
    Object.assign(row, fields, { updatedAt: nowIso() });
    return channelFromDb({ ...row, blockedCategories: [...row.blockedCategories] });
  },
  async createItem(data) {
    const row = {
      id: createId(),
      ownerPartnerId: data.ownerPartnerId,
      title: data.title,
      body: data.body,
      category: data.category,
      sponsored: data.sponsored === true,
      state: 'draft',
      releaseAt: data.releaseAt instanceof Date ? data.releaseAt.toISOString() : data.releaseAt,
      expiryAt: data.expiryAt instanceof Date ? data.expiryAt.toISOString() : data.expiryAt,
      version: 1,
      createdById: data.createdById ?? null,
      reviewedById: null,
      reviewNote: null,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    mem.items.unshift(row);
    return itemFromDb({ ...row });
  },
  async getItem(id) {
    const row = mem.items.find((i) => i.id === id);
    return row ? itemFromDb({ ...row }) : null;
  },
  async listItems({ partnerId = null, state = null, limit = 100 } = {}) {
    return mem.items
      .filter((i) => (!partnerId || i.ownerPartnerId === partnerId) && (!state || i.state === state))
      .slice(0, Math.max(1, Math.min(200, limit)))
      .map((i) => itemFromDb({ ...i }));
  },
  async updateItem(id, fields) {
    const row = mem.items.find((i) => i.id === id);
    if (!row) return null;
    const next = { ...fields };
    if (next.releaseAt instanceof Date) next.releaseAt = next.releaseAt.toISOString();
    if (next.expiryAt instanceof Date) next.expiryAt = next.expiryAt.toISOString();
    Object.assign(row, next, { updatedAt: nowIso() });
    return itemFromDb({ ...row });
  },
  async createItemVersion(data) {
    const row = {
      id: createId(),
      itemId: data.itemId,
      version: data.version,
      snapshot: data.snapshot ?? {},
      createdAt: nowIso(),
    };
    mem.versions.push(row);
    return versionFromDb({ ...row, snapshot: { ...row.snapshot } });
  },
  async listItemVersions(itemId) {
    return mem.versions
      .filter((v) => v.itemId === itemId)
      .sort((a, b) => a.version - b.version)
      .map((v) => versionFromDb({ ...v, snapshot: { ...v.snapshot } }));
  },
  async requestPermission(data) {
    const existing = mem.permissions.find((p) => p.itemId === data.itemId && p.channelId === data.channelId);
    if (existing) return permissionFromDb({ ...existing });
    const row = {
      id: createId(),
      itemId: data.itemId,
      channelId: data.channelId,
      approved: false,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    mem.permissions.unshift(row);
    return permissionFromDb({ ...row });
  },
  async getPermission(itemId, channelId) {
    const row = mem.permissions.find((p) => p.itemId === itemId && p.channelId === channelId);
    return row ? permissionFromDb({ ...row }) : null;
  },
  async updatePermission(id, fields) {
    const row = mem.permissions.find((p) => p.id === id);
    if (!row) return null;
    Object.assign(row, fields, { updatedAt: nowIso() });
    return permissionFromDb({ ...row });
  },
  async resetPermissionsForItem(itemId) {
    for (const p of mem.permissions) {
      if (p.itemId === itemId) {
        p.approved = false;
        p.updatedAt = nowIso();
      }
    }
  },
  async listPermissions({ itemId = null, channelId = null, limit = 200 } = {}) {
    return mem.permissions
      .filter((p) => (!itemId || p.itemId === itemId) && (!channelId || p.channelId === channelId))
      .slice(0, Math.max(1, Math.min(500, limit)))
      .map((p) => permissionFromDb({ ...p }));
  },
  async feedRows(channelId, nowIsoValue, limit = 100) {
    const permitted = new Set(
      mem.permissions.filter((p) => p.channelId === channelId && p.approved).map((p) => p.itemId),
    );
    return mem.items
      .filter((i) => i.state === 'approved'
        && permitted.has(i.id)
        && i.releaseAt <= nowIsoValue
        && i.expiryAt > nowIsoValue)
      .sort((a, b) => (a.releaseAt < b.releaseAt ? 1 : a.releaseAt > b.releaseAt ? -1 : 0))
      .slice(0, Math.max(1, Math.min(100, limit)))
      .map((i) => itemFromDb({ ...i }));
  },
  async createEvent(data) {
    const row = {
      id: createId(),
      actorId: data.actorId ?? null,
      action: data.action,
      itemId: data.itemId ?? null,
      channelId: data.channelId ?? null,
      createdAt: nowIso(),
    };
    mem.events.unshift(row);
    return eventFromDb({ ...row });
  },
  async listEvents(limit = 100) {
    return mem.events
      .slice(0, Math.max(1, Math.min(200, limit)))
      .map((e) => eventFromDb({ ...e }));
  },
  async createBalance(data) {
    const row = {
      id: createId(),
      ownerPartnerId: data.ownerPartnerId,
      channelId: data.channelId,
      benefits: data.benefits,
      loss: data.loss,
      costs: data.costs,
      note: data.note ?? null,
      createdById: data.createdById ?? null,
      createdAt: nowIso(),
    };
    mem.balances.unshift(row);
    return balanceFromDb({ ...row });
  },
  async listBalances({ partnerId = null, channelId = null, limit = 100 } = {}) {
    return mem.balances
      .filter((b) => (!partnerId || b.ownerPartnerId === partnerId) && (!channelId || b.channelId === channelId))
      .slice(0, Math.max(1, Math.min(200, limit)))
      .map((b) => balanceFromDb({ ...b }));
  },
};

export const publishingRepo = DATABASE_ENABLED ? prismaRepo : memoryRepo;
