import { randomBytes } from 'node:crypto';
import { createId } from '../data/store.js';
import { DATABASE_ENABLED, db } from './client.js';

/**
 * Plus Select repository (PT-381, 2026-12-08). Same dual-mode
 * discipline as sensorRepo/flyRepo: Prisma when DATABASE_URL is set,
 * an in-memory fallback with identical shapes when it is not.
 *
 * Tables:
 *  - PartDistributorPrice: the CURRENT published per-part,
 *    per-distributor figures (cost, availability, cross-reference,
 *    chosen-source flag). One row per (part, distributor).
 *  - PartUpdateRun / PartUpdateLine: every staged update run and its
 *    computed diff lines. A line's appliedPrior JSON snapshot is
 *    written at publish time and is what rollback replays — the full
 *    history of who staged, who approved, and what changed lives
 *    here, never overwritten.
 *  - PartPlatformPublish: per-platform publish state for the three
 *    consumers of the one published book (book version, last run).
 *  - PartPartnerSync (F2, 2026-12-08): every recorded consumption
 *    of the partner feed by the Appliance Plus storefront door —
 *    the evidence the console's CONNECTED state derives from.
 *
 * flags / appliedPrior are stored as JSON strings in both modes so
 * the shapes are identical with or without Postgres.
 */

function iso(value) {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString() : value;
}

const REF_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
function makeRunRef() {
  const bytes = randomBytes(6);
  let out = 'PSU-';
  for (let i = 0; i < 6; i += 1) out += REF_ALPHABET[bytes[i] % REF_ALPHABET.length];
  return out;
}

function distPriceFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    partId: row.partId,
    distributorKey: row.distributorKey,
    distributorPartNumber: row.distributorPartNumber ?? null,
    costCents: row.costCents ?? null,
    stockState: row.stockState ?? 'UNKNOWN',
    stockQty: row.stockQty ?? null,
    isChosenSource: row.isChosenSource === true,
    updatedByRunId: row.updatedByRunId ?? null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function runFromDb(row, lines) {
  if (!row) return null;
  return {
    id: row.id,
    runRef: row.runRef,
    distributorKey: row.distributorKey,
    sourceType: row.sourceType ?? 'FILE_IMPORT',
    sourceLabel: row.sourceLabel ?? null,
    status: row.status ?? 'STAGED',
    rowCount: row.rowCount ?? 0,
    validCount: row.validCount ?? 0,
    errorCount: row.errorCount ?? 0,
    changeCount: row.changeCount ?? 0,
    stagedById: row.stagedById ?? null,
    stagedByEmail: row.stagedByEmail ?? null,
    approvedById: row.approvedById ?? null,
    approvedByEmail: row.approvedByEmail ?? null,
    approvedAt: iso(row.approvedAt),
    publishedAt: iso(row.publishedAt),
    rolledBackById: row.rolledBackById ?? null,
    rolledBackByEmail: row.rolledBackByEmail ?? null,
    rolledBackAt: iso(row.rolledBackAt),
    notes: row.notes ?? null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
    ...(lines ? { lines: lines.map(lineFromDb) } : {}),
  };
}

function lineFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    runId: row.runId,
    sku: row.sku,
    partId: row.partId ?? null,
    distributorPartNumber: row.distributorPartNumber ?? null,
    kind: row.kind,
    flags: safeParse(row.flags, []),
    oldCostCents: row.oldCostCents ?? null,
    newCostCents: row.newCostCents ?? null,
    oldStockState: row.oldStockState ?? null,
    newStockState: row.newStockState ?? null,
    oldStockQty: row.oldStockQty ?? null,
    newStockQty: row.newStockQty ?? null,
    newPartName: row.newPartName ?? null,
    newPartBrand: row.newPartBrand ?? null,
    newPartCategory: row.newPartCategory ?? null,
    appliedPrior: row.appliedPrior ? safeParse(row.appliedPrior, null) : null,
    createdAt: iso(row.createdAt),
  };
}

function safeParse(text, fallback) {
  if (text == null) return fallback;
  if (typeof text !== 'string') return text;
  try {
    return JSON.parse(text);
  } catch {
    return fallback;
  }
}

function platformFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    platformKey: row.platformKey,
    bookVersion: row.bookVersion ?? 0,
    lastRunId: row.lastRunId ?? null,
    lastRunRef: row.lastRunRef ?? null,
    lastPublishedAt: iso(row.lastPublishedAt),
    lastAction: row.lastAction ?? null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function syncFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    platformKey: row.platformKey,
    bookVersion: row.bookVersion ?? 0,
    itemCount: row.itemCount ?? 0,
    consumer: row.consumer ?? null,
    userAgent: row.userAgent ?? null,
    createdAt: iso(row.createdAt),
  };
}

// ─── Prisma mode ──────────────────────────────────────────────────

const prismaRepo = {
  async getDistPrice(partId, distributorKey) {
    const row = await db().partDistributorPrice.findUnique({
      where: { partId_distributorKey: { partId, distributorKey } },
    });
    return distPriceFromDb(row);
  },
  async listDistPricesForPart(partId) {
    const rows = await db().partDistributorPrice.findMany({
      where: { partId },
      orderBy: { distributorKey: 'asc' },
    });
    return rows.map(distPriceFromDb);
  },
  async listAllDistPrices() {
    const rows = await db().partDistributorPrice.findMany({ orderBy: { updatedAt: 'desc' } });
    return rows.map(distPriceFromDb);
  },
  async upsertDistPrice(data) {
    const row = await db().partDistributorPrice.upsert({
      where: { partId_distributorKey: { partId: data.partId, distributorKey: data.distributorKey } },
      update: {
        distributorPartNumber: data.distributorPartNumber ?? null,
        costCents: data.costCents ?? null,
        stockState: data.stockState ?? 'UNKNOWN',
        stockQty: data.stockQty ?? null,
        isChosenSource: data.isChosenSource === true,
        updatedByRunId: data.updatedByRunId ?? null,
      },
      create: {
        partId: data.partId,
        distributorKey: data.distributorKey,
        distributorPartNumber: data.distributorPartNumber ?? null,
        costCents: data.costCents ?? null,
        stockState: data.stockState ?? 'UNKNOWN',
        stockQty: data.stockQty ?? null,
        isChosenSource: data.isChosenSource === true,
        updatedByRunId: data.updatedByRunId ?? null,
      },
    });
    return distPriceFromDb(row);
  },
  async deleteDistPrice(partId, distributorKey) {
    await db().partDistributorPrice.deleteMany({ where: { partId, distributorKey } });
  },
  async setChosenSource(partId, distributorKey) {
    await db().partDistributorPrice.updateMany({
      where: { partId, NOT: { distributorKey } },
      data: { isChosenSource: false },
    });
    const row = await db().partDistributorPrice.update({
      where: { partId_distributorKey: { partId, distributorKey } },
      data: { isChosenSource: true },
    });
    return distPriceFromDb(row);
  },
  async createRun(data, lines) {
    const run = await db().partUpdateRun.create({
      data: {
        runRef: makeRunRef(),
        distributorKey: data.distributorKey,
        sourceType: data.sourceType ?? 'FILE_IMPORT',
        sourceLabel: data.sourceLabel ?? null,
        status: 'STAGED',
        rowCount: data.rowCount ?? lines.length,
        validCount: data.validCount ?? 0,
        errorCount: data.errorCount ?? 0,
        changeCount: data.changeCount ?? 0,
        stagedById: data.stagedById ?? null,
        stagedByEmail: data.stagedByEmail ?? null,
        notes: data.notes ?? null,
      },
    });
    if (lines.length) {
      await db().partUpdateLine.createMany({
        data: lines.map((line) => lineToDb(run.id, line)),
      });
    }
    return this.getRun(run.id);
  },
  async getRun(id) {
    const row = await db().partUpdateRun.findUnique({
      where: { id },
      include: { lines: { orderBy: { createdAt: 'asc' } } },
    });
    return row ? runFromDb(row, row.lines) : null;
  },
  async listRuns(limit = 50) {
    const rows = await db().partUpdateRun.findMany({
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(200, limit)),
    });
    return rows.map((r) => runFromDb(r, null));
  },
  async updateRun(id, patch) {
    const data = { ...patch };
    for (const key of ['approvedAt', 'publishedAt', 'rolledBackAt']) {
      if (data[key]) data[key] = new Date(data[key]);
    }
    const row = await db().partUpdateRun.update({ where: { id }, data });
    return runFromDb(row, null);
  },
  async updateLineApplied(id, appliedPrior) {
    await db().partUpdateLine.update({
      where: { id },
      data: { appliedPrior: appliedPrior ? JSON.stringify(appliedPrior) : null },
    });
  },
  async getPlatform(platformKey) {
    const row = await db().partPlatformPublish.findUnique({ where: { platformKey } });
    return platformFromDb(row);
  },
  async listPlatforms() {
    const rows = await db().partPlatformPublish.findMany({ orderBy: { platformKey: 'asc' } });
    return rows.map(platformFromDb);
  },
  async recordPlatformPublish(platformKey, { bookVersion, lastRunId, lastRunRef, lastAction }) {
    const row = await db().partPlatformPublish.upsert({
      where: { platformKey },
      update: {
        bookVersion,
        lastRunId: lastRunId ?? null,
        lastRunRef: lastRunRef ?? null,
        lastPublishedAt: new Date(),
        lastAction: lastAction ?? 'PUBLISH',
      },
      create: {
        platformKey,
        bookVersion,
        lastRunId: lastRunId ?? null,
        lastRunRef: lastRunRef ?? null,
        lastPublishedAt: new Date(),
        lastAction: lastAction ?? 'PUBLISH',
      },
    });
    return platformFromDb(row);
  },
  async recordPartnerSync({ platformKey, bookVersion, itemCount, consumer, userAgent }) {
    const row = await db().partPartnerSync.create({
      data: {
        platformKey,
        bookVersion: bookVersion ?? 0,
        itemCount: itemCount ?? 0,
        consumer: consumer ?? null,
        userAgent: userAgent ?? null,
      },
    });
    return syncFromDb(row);
  },
  async listPartnerSyncs(platformKey, limit = 10) {
    const rows = await db().partPartnerSync.findMany({
      where: { platformKey },
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(200, limit)),
    });
    return rows.map(syncFromDb);
  },
  async countPartnerSyncs(platformKey) {
    return db().partPartnerSync.count({ where: { platformKey } });
  },
};

function lineToDb(runId, line) {
  return {
    runId,
    sku: line.sku,
    partId: line.partId ?? null,
    distributorPartNumber: line.distributorPartNumber ?? null,
    kind: line.kind,
    flags: JSON.stringify(line.flags || []),
    oldCostCents: line.oldCostCents ?? null,
    newCostCents: line.newCostCents ?? null,
    oldStockState: line.oldStockState ?? null,
    newStockState: line.newStockState ?? null,
    oldStockQty: line.oldStockQty ?? null,
    newStockQty: line.newStockQty ?? null,
    newPartName: line.newPartName ?? null,
    newPartBrand: line.newPartBrand ?? null,
    newPartCategory: line.newPartCategory ?? null,
  };
}

// ─── In-memory mode ─────────────────────────────────────────────────

const memory = {
  distPrices: [],
  runs: [],
  lines: [],
  platforms: [],
  partnerSyncs: [],
};

const memoryRepo = {
  async getDistPrice(partId, distributorKey) {
    const row = memory.distPrices.find((r) => r.partId === partId && r.distributorKey === distributorKey);
    return row ? { ...row } : null;
  },
  async listDistPricesForPart(partId) {
    return memory.distPrices
      .filter((r) => r.partId === partId)
      .sort((a, b) => a.distributorKey.localeCompare(b.distributorKey))
      .map((r) => ({ ...r }));
  },
  async listAllDistPrices() {
    return [...memory.distPrices]
      .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
      .map((r) => ({ ...r }));
  },
  async upsertDistPrice(data) {
    const now = new Date().toISOString();
    const existing = memory.distPrices.find(
      (r) => r.partId === data.partId && r.distributorKey === data.distributorKey,
    );
    if (existing) {
      Object.assign(existing, {
        distributorPartNumber: data.distributorPartNumber ?? null,
        costCents: data.costCents ?? null,
        stockState: data.stockState ?? 'UNKNOWN',
        stockQty: data.stockQty ?? null,
        isChosenSource: data.isChosenSource === true,
        updatedByRunId: data.updatedByRunId ?? null,
        updatedAt: now,
      });
      return { ...existing };
    }
    const row = {
      id: createId(),
      partId: data.partId,
      distributorKey: data.distributorKey,
      distributorPartNumber: data.distributorPartNumber ?? null,
      costCents: data.costCents ?? null,
      stockState: data.stockState ?? 'UNKNOWN',
      stockQty: data.stockQty ?? null,
      isChosenSource: data.isChosenSource === true,
      updatedByRunId: data.updatedByRunId ?? null,
      createdAt: now,
      updatedAt: now,
    };
    memory.distPrices.push(row);
    return { ...row };
  },
  async deleteDistPrice(partId, distributorKey) {
    memory.distPrices = memory.distPrices.filter(
      (r) => !(r.partId === partId && r.distributorKey === distributorKey),
    );
  },
  async setChosenSource(partId, distributorKey) {
    let chosen = null;
    for (const row of memory.distPrices) {
      if (row.partId !== partId) continue;
      row.isChosenSource = row.distributorKey === distributorKey;
      if (row.isChosenSource) chosen = row;
    }
    return chosen ? { ...chosen } : null;
  },
  async createRun(data, lines) {
    const now = new Date().toISOString();
    const run = {
      id: createId(),
      runRef: makeRunRef(),
      distributorKey: data.distributorKey,
      sourceType: data.sourceType ?? 'FILE_IMPORT',
      sourceLabel: data.sourceLabel ?? null,
      status: 'STAGED',
      rowCount: data.rowCount ?? lines.length,
      validCount: data.validCount ?? 0,
      errorCount: data.errorCount ?? 0,
      changeCount: data.changeCount ?? 0,
      stagedById: data.stagedById ?? null,
      stagedByEmail: data.stagedByEmail ?? null,
      approvedById: null,
      approvedByEmail: null,
      approvedAt: null,
      publishedAt: null,
      rolledBackById: null,
      rolledBackByEmail: null,
      rolledBackAt: null,
      notes: data.notes ?? null,
      createdAt: now,
      updatedAt: now,
    };
    memory.runs.push(run);
    for (const line of lines) {
      memory.lines.push({
        id: createId(),
        runId: run.id,
        sku: line.sku,
        partId: line.partId ?? null,
        distributorPartNumber: line.distributorPartNumber ?? null,
        kind: line.kind,
        flags: [...(line.flags || [])],
        oldCostCents: line.oldCostCents ?? null,
        newCostCents: line.newCostCents ?? null,
        oldStockState: line.oldStockState ?? null,
        newStockState: line.newStockState ?? null,
        oldStockQty: line.oldStockQty ?? null,
        newStockQty: line.newStockQty ?? null,
        newPartName: line.newPartName ?? null,
        newPartBrand: line.newPartBrand ?? null,
        newPartCategory: line.newPartCategory ?? null,
        appliedPrior: null,
        createdAt: now,
      });
    }
    return this.getRun(run.id);
  },
  async getRun(id) {
    const run = memory.runs.find((r) => r.id === id);
    if (!run) return null;
    const lines = memory.lines
      .filter((l) => l.runId === id)
      .map((l) => ({ ...l, flags: [...l.flags] }));
    return { ...run, lines };
  },
  async listRuns(limit = 50) {
    return [...memory.runs]
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
      .slice(0, Math.max(1, Math.min(200, limit)))
      .map((r) => ({ ...r }));
  },
  async updateRun(id, patch) {
    const run = memory.runs.find((r) => r.id === id);
    if (!run) return null;
    Object.assign(run, patch, { updatedAt: new Date().toISOString() });
    return { ...run };
  },
  async updateLineApplied(id, appliedPrior) {
    const line = memory.lines.find((l) => l.id === id);
    if (line) line.appliedPrior = appliedPrior ? JSON.parse(JSON.stringify(appliedPrior)) : null;
  },
  async getPlatform(platformKey) {
    const row = memory.platforms.find((p) => p.platformKey === platformKey);
    return row ? { ...row } : null;
  },
  async listPlatforms() {
    return [...memory.platforms]
      .sort((a, b) => a.platformKey.localeCompare(b.platformKey))
      .map((p) => ({ ...p }));
  },
  async recordPlatformPublish(platformKey, { bookVersion, lastRunId, lastRunRef, lastAction }) {
    const now = new Date().toISOString();
    const existing = memory.platforms.find((p) => p.platformKey === platformKey);
    if (existing) {
      Object.assign(existing, {
        bookVersion,
        lastRunId: lastRunId ?? null,
        lastRunRef: lastRunRef ?? null,
        lastPublishedAt: now,
        lastAction: lastAction ?? 'PUBLISH',
        updatedAt: now,
      });
      return { ...existing };
    }
    const row = {
      id: createId(),
      platformKey,
      bookVersion,
      lastRunId: lastRunId ?? null,
      lastRunRef: lastRunRef ?? null,
      lastPublishedAt: now,
      lastAction: lastAction ?? 'PUBLISH',
      createdAt: now,
      updatedAt: now,
    };
    memory.platforms.push(row);
    return { ...row };
  },
  async recordPartnerSync({ platformKey, bookVersion, itemCount, consumer, userAgent }) {
    const row = {
      id: createId(),
      platformKey,
      bookVersion: bookVersion ?? 0,
      itemCount: itemCount ?? 0,
      consumer: consumer ?? null,
      userAgent: userAgent ?? null,
      createdAt: new Date().toISOString(),
    };
    memory.partnerSyncs.push(row);
    return { ...row };
  },
  async listPartnerSyncs(platformKey, limit = 10) {
    return memory.partnerSyncs
      .filter((s) => s.platformKey === platformKey)
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
      .slice(0, Math.max(1, Math.min(200, limit)))
      .map((s) => ({ ...s }));
  },
  async countPartnerSyncs(platformKey) {
    return memory.partnerSyncs.filter((s) => s.platformKey === platformKey).length;
  },
};

export const plusSelectRepo = DATABASE_ENABLED ? prismaRepo : memoryRepo;
