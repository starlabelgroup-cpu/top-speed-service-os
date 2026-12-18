// ─── Plus Select service (PT-381, 2026-12-08) ─────────────────────
// The parts price-book & inventory update pipeline for Parts Supply
// OS, SpeedStock Pro Parts and Appliance Plus Parts Supply — one
// engine in the Service OS, one published book, three consumers.
//
// Pipeline: stage (file import or manual entry) → computed diff →
// validation → staff review → APPROVE + publish (owner-level at the
// route; the approver's identity comes from the session) → rollback
// to the exact prior values. Prices are the Owner's policy domain: the
// system stages, humans publish — nothing here ever auto-publishes.
//
// Money/inventory semantics, kept distinct on purpose:
//  - A distributor row's cost is that distributor's price for the
//    part. Publishing it updates the per-distributor record.
//  - Part.unitCostCents (the Service OS cost used for job costing)
//    follows the part's CHOSEN SOURCE distributor only. A publish
//    from a non-chosen distributor never moves it.
//  - Part.sellPriceCents is NEVER changed by Plus Select. When an
//    incoming chosen-source cost meets or exceeds the sell price,
//    the line is flagged SELL_PRICE_AFFECTED for a human decision.
//  - Distributor stock is distributor AVAILABILITY. Top Speed's own
//    shelf stock (Part.stockOnHand) is never touched by an import —
//    it moves only through the Parts Supply OS stock doors.

import { createId, store } from '../data/store.js';
import { persistPart } from '../db/partsRepo.js';
import { plusSelectRepo } from '../db/plusSelectRepo.js';
import {
  PLUS_SELECT_DISTRIBUTORS,
  PLUS_SELECT_IMPORT_FORMAT,
  PLUS_SELECT_NOTE,
  PLUS_SELECT_PLATFORMS,
  PLUS_SELECT_STOCK_STATES,
  plusSelectDistributor,
} from '../data/plusSelect.js';
import { emitReport } from './managementReports.js';
import { PARTNER_PLATFORM_KEY, partnerConnection } from './plusSelectPartnerFeed.js';

function fail(status, code, message, extra) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  if (extra) Object.assign(err, extra);
  return err;
}

const nowIso = () => new Date().toISOString();

// ─── Row normalization ──────────────────────────────────────────────

/**
 * Normalize one import row (JSON shape) into the internal form.
 * costCents: null = not provided (stock-only row); costInvalid marks
 * a provided-but-unusable cost, which validation turns into an ERROR
 * line (zero/negative prices never publish).
 */
export function normalizePlusSelectRow(raw) {
  const row = raw && typeof raw === 'object' ? raw : {};
  const sku = String(row.sku ?? '').trim();
  let costCents = null;
  let costInvalid = false;
  if (row.costCents != null && row.costCents !== '') {
    const n = Number(row.costCents);
    if (Number.isInteger(n)) costCents = n;
    else costInvalid = true;
  } else if (row.costDollars != null && row.costDollars !== '') {
    const n = Number(row.costDollars);
    if (Number.isFinite(n)) costCents = Math.round(n * 100);
    else costInvalid = true;
  } else if (row.cost != null && row.cost !== '') {
    const n = Number(row.cost);
    if (Number.isFinite(n)) costCents = Math.round(n * 100);
    else costInvalid = true;
  }
  let stockQty = null;
  let stockQtyInvalid = false;
  const rawQty = row.stockQty ?? row.stock_qty;
  if (rawQty != null && rawQty !== '') {
    const n = Number(rawQty);
    if (Number.isInteger(n) && n >= 0) stockQty = n;
    else stockQtyInvalid = true;
  }
  const stockStateRaw = String(row.stockState ?? row.stock_state ?? '').trim().toUpperCase();
  const discontinuedRaw = row.discontinued;
  return {
    sku,
    costCents,
    costInvalid,
    stockState: stockStateRaw || null,
    stockQty,
    stockQtyInvalid,
    distributorPartNumber: String(row.distributorPartNumber ?? row.distributor_part_number ?? '').trim() || null,
    name: String(row.name ?? '').trim() || null,
    brand: String(row.brand ?? '').trim() || null,
    category: String(row.category ?? '').trim() || null,
    discontinued: discontinuedRaw === true || discontinuedRaw === 1
      || ['true', '1', 'yes', 'y'].includes(String(discontinuedRaw ?? '').trim().toLowerCase()),
  };
}

/** Minimal CSV reader for the documented Plus Select format. */
export function parsePlusSelectCsv(text) {
  const lines = String(text || '').split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (!lines.length) return [];
  const split = (line) => {
    const out = [];
    let cur = '';
    let quoted = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (quoted) {
        if (ch === '"') {
          if (line[i + 1] === '"') { cur += '"'; i += 1; } else quoted = false;
        } else cur += ch;
      } else if (ch === '"') quoted = true;
      else if (ch === ',') { out.push(cur); cur = ''; } else cur += ch;
    }
    out.push(cur);
    return out.map((v) => v.trim());
  };
  const header = split(lines[0]).map((h) => h.toLowerCase());
  return lines.slice(1).map((line) => {
    const values = split(line);
    const row = {};
    header.forEach((h, i) => { row[h] = values[i] ?? ''; });
    return normalizePlusSelectRow(row);
  });
}

// ─── Staging: diff + validation ─────────────────────────────────────

function findPartBySku(sku) {
  const needle = sku.toLowerCase();
  return store.parts.find((p) => p.sku.toLowerCase() === needle) || null;
}

async function buildLine(row, distributorKey, seenSkus) {
  const flags = [];
  const errors = [];
  if (!row.sku) errors.push('MISSING_SKU');
  if (row.sku && seenSkus.has(row.sku.toLowerCase())) errors.push('DUPLICATE_IN_FILE');
  if (row.sku) seenSkus.add(row.sku.toLowerCase());
  if (row.costInvalid || (row.costCents != null && row.costCents <= 0)) {
    errors.push('ZERO_OR_NEGATIVE_PRICE');
  }
  if (row.stockState && !PLUS_SELECT_STOCK_STATES.includes(row.stockState)) {
    errors.push('INVALID_STOCK_STATE');
  }
  if (row.stockQtyInvalid) errors.push('INVALID_STOCK_QTY');

  const part = row.sku ? findPartBySku(row.sku) : null;
  const isNewPart = !part && row.name && row.category && !errors.includes('MISSING_SKU');
  if (!part && !isNewPart && row.sku) errors.push('UNKNOWN_SKU');

  const current = part ? await plusSelectRepo.getDistPrice(part.id, distributorKey) : null;
  const partRows = part ? await plusSelectRepo.listDistPricesForPart(part.id) : [];
  const chosenRow = partRows.find((r) => r.isChosenSource) || null;

  const oldCostCents = current?.costCents ?? null;
  const oldStockState = current?.stockState ?? null;
  const oldStockQty = current?.stockQty ?? null;

  let kind;
  if (errors.length) kind = 'ERROR';
  else if (isNewPart) kind = 'NEW_PART';
  else if (row.discontinued) kind = 'DISCONTINUED';
  else {
    const priceChanged = row.costCents != null && row.costCents !== oldCostCents;
    const stockChanged = (row.stockState != null && row.stockState !== (oldStockState ?? 'UNKNOWN'))
      || (row.stockQty != null && row.stockQty !== oldStockQty)
      || (row.distributorPartNumber != null && row.distributorPartNumber !== (current?.distributorPartNumber ?? null));
    if (priceChanged && stockChanged) kind = 'PRICE_AND_STOCK_CHANGE';
    else if (priceChanged) kind = 'PRICE_CHANGE';
    else if (stockChanged) kind = 'STOCK_CHANGE';
    else kind = 'UNCHANGED';
  }

  if (!errors.length && kind !== 'UNCHANGED') {
    if (part && oldCostCents == null && row.costCents != null) flags.push('FIRST_PRICE');
    const costFlows = isNewPart
      || (chosenRow && chosenRow.distributorKey === distributorKey)
      || (!chosenRow && row.costCents != null);
    if (!isNewPart && !chosenRow && row.costCents != null) flags.push('BECOMES_CHOSEN_SOURCE');
    if (costFlows) flags.push('COST_FLOWS_TO_BOOK');
    if (
      costFlows && part && part.sellPriceCents != null && row.costCents != null
      && row.costCents >= part.sellPriceCents
    ) {
      flags.push('SELL_PRICE_AFFECTED');
    }
    if (row.discontinued && chosenRow && chosenRow.distributorKey === distributorKey) {
      flags.push('DISCONTINUED_CHOSEN_SOURCE');
    }
  }

  return {
    sku: row.sku,
    partId: part?.id ?? null,
    distributorPartNumber: row.distributorPartNumber,
    kind,
    flags: [...errors, ...flags],
    oldCostCents,
    newCostCents: row.costCents,
    oldStockState,
    newStockState: row.discontinued ? 'DISCONTINUED' : row.stockState,
    oldStockQty,
    newStockQty: row.stockQty,
    newPartName: isNewPart ? row.name : null,
    newPartBrand: isNewPart ? row.brand : null,
    newPartCategory: isNewPart ? row.category : null,
  };
}

export async function stagePlusSelectRun(input, actor = {}) {
  const distributor = plusSelectDistributor(input?.distributorKey);
  if (!distributor) {
    throw fail(400, 'UNKNOWN_DISTRIBUTOR', `Unknown distributor: ${input?.distributorKey}`);
  }
  const sourceType = input?.sourceType === 'MANUAL_ENTRY' ? 'MANUAL_ENTRY' : 'FILE_IMPORT';
  let rows;
  if (typeof input?.csv === 'string' && input.csv.trim()) {
    rows = parsePlusSelectCsv(input.csv);
  } else if (Array.isArray(input?.rows)) {
    rows = input.rows.map(normalizePlusSelectRow);
  } else {
    throw fail(400, 'NO_ROWS', 'Provide rows (JSON) or csv (the documented Plus Select format)');
  }
  if (!rows.length) throw fail(400, 'NO_ROWS', 'The import contained no rows');
  if (rows.length > 5000) throw fail(400, 'TOO_MANY_ROWS', 'A run is capped at 5000 rows');

  const seenSkus = new Set();
  const lines = [];
  for (const row of rows) {
    // Sequential: the diff reads current published state per line.
    // eslint-disable-next-line no-await-in-loop
    lines.push(await buildLine(row, distributor.key, seenSkus));
  }
  const errorCount = lines.filter((l) => l.kind === 'ERROR').length;
  const changeCount = lines.filter((l) => l.kind !== 'ERROR' && l.kind !== 'UNCHANGED').length;
  const run = await plusSelectRepo.createRun({
    distributorKey: distributor.key,
    sourceType,
    sourceLabel: input?.sourceLabel ? String(input.sourceLabel).slice(0, 300) : null,
    rowCount: lines.length,
    validCount: lines.length - errorCount,
    errorCount,
    changeCount,
    stagedById: actor.id ?? null,
    stagedByEmail: actor.email ?? null,
    notes: input?.notes ? String(input.notes).slice(0, 500) : null,
  }, lines);
  return run;
}

// ─── Publish / reject / rollback ────────────────────────────────────

async function advancePlatforms(run, action) {
  const existing = await plusSelectRepo.listPlatforms();
  const currentVersion = existing.reduce((max, p) => Math.max(max, p.bookVersion || 0), 0);
  const bookVersion = currentVersion + 1;
  const out = [];
  for (const platform of PLUS_SELECT_PLATFORMS) {
    // eslint-disable-next-line no-await-in-loop
    out.push(await plusSelectRepo.recordPlatformPublish(platform.key, {
      bookVersion,
      lastRunId: run.id,
      lastRunRef: run.runRef,
      lastAction: action,
    }));
  }
  return out;
}

export async function publishPlusSelectRun(runId, actor = {}) {
  const run = await plusSelectRepo.getRun(runId);
  if (!run) throw fail(404, 'RUN_NOT_FOUND', 'Update run not found');
  if (run.status !== 'STAGED') {
    throw fail(409, 'RUN_NOT_STAGED', `Run ${run.runRef} is ${run.status}; only a STAGED run can be published`);
  }
  const distributor = plusSelectDistributor(run.distributorKey);
  const applied = [];

  for (const line of run.lines) {
    if (line.kind === 'ERROR' || line.kind === 'UNCHANGED') continue;
    let part = line.partId ? store.parts.find((p) => p.id === line.partId) : null;
    const snapshot = {
      distRow: null,
      partUnitCostCents: part?.unitCostCents ?? null,
      costApplied: false,
      createdPart: false,
    };
    if (line.kind === 'NEW_PART') {
      const t = nowIso();
      part = {
        id: createId(),
        sku: line.sku,
        name: line.newPartName,
        category: line.newPartCategory,
        brand: line.newPartBrand || null,
        unitCostCents: 0,
        sellPriceCents: null,
        stockOnHand: 0,
        reorderPoint: 0,
        supplierId: distributor?.supplierId ?? null,
        location: null,
        active: true,
        createdAt: t,
        updatedAt: t,
      };
      store.parts.push(part);
      snapshot.createdPart = true;
      snapshot.partUnitCostCents = 0;
      // eslint-disable-next-line no-await-in-loop
      await persistPart(part);
    }
    if (!part) continue;
    // eslint-disable-next-line no-await-in-loop
    const current = await plusSelectRepo.getDistPrice(part.id, run.distributorKey);
    snapshot.distRow = current ? { ...current } : null;
    // eslint-disable-next-line no-await-in-loop
    const partRows = await plusSelectRepo.listDistPricesForPart(part.id);
    const hasChosen = partRows.some((r) => r.isChosenSource);
    const becomesChosen = snapshot.createdPart
      || (current?.isChosenSource === true)
      || (!hasChosen && line.newCostCents != null);
    // eslint-disable-next-line no-await-in-loop
    const saved = await plusSelectRepo.upsertDistPrice({
      partId: part.id,
      distributorKey: run.distributorKey,
      distributorPartNumber: line.distributorPartNumber ?? current?.distributorPartNumber ?? null,
      costCents: line.newCostCents ?? current?.costCents ?? null,
      stockState: line.kind === 'DISCONTINUED'
        ? 'DISCONTINUED'
        : (line.newStockState ?? current?.stockState ?? 'UNKNOWN'),
      stockQty: line.newStockQty ?? current?.stockQty ?? null,
      isChosenSource: becomesChosen,
      updatedByRunId: run.id,
    });
    if (saved.isChosenSource && line.newCostCents != null && part.unitCostCents !== line.newCostCents) {
      part.unitCostCents = line.newCostCents;
      part.updatedAt = nowIso();
      snapshot.costApplied = true;
      // eslint-disable-next-line no-await-in-loop
      await persistPart(part);
    }
    // eslint-disable-next-line no-await-in-loop
    await plusSelectRepo.updateLineApplied(line.id, snapshot);
    applied.push(line.id);
  }

  const t = nowIso();
  const updated = await plusSelectRepo.updateRun(run.id, {
    status: 'PUBLISHED',
    approvedById: actor.id ?? null,
    approvedByEmail: actor.email ?? null,
    approvedAt: t,
    publishedAt: t,
  });
  const platforms = await advancePlatforms(run, 'PUBLISH');
  try {
    await emitReport({
      department: 'parts',
      type: 'PLUS_SELECT_RUN_PUBLISHED',
      title: `Plus Select: ${distributor?.name || run.distributorKey} update ${run.runRef} published (${run.changeCount} changes, book v${platforms[0]?.bookVersion})`,
      detail: {
        runId: run.id,
        runRef: run.runRef,
        distributorKey: run.distributorKey,
        changeCount: run.changeCount,
        errorCount: run.errorCount,
        approvedByEmail: actor.email ?? null,
        bookVersion: platforms[0]?.bookVersion ?? null,
      },
      source: 'plus-select',
      reference: run.runRef,
      eventKey: `plus-select:${run.id}:published`,
    });
  } catch {
    // Reporting must never block a publish.
  }
  const fresh = await plusSelectRepo.getRun(run.id);
  return { run: fresh || updated, appliedLineIds: applied, platforms };
}

export async function rejectPlusSelectRun(runId, actor = {}) {
  const run = await plusSelectRepo.getRun(runId);
  if (!run) throw fail(404, 'RUN_NOT_FOUND', 'Update run not found');
  if (run.status !== 'STAGED') {
    throw fail(409, 'RUN_NOT_STAGED', `Run ${run.runRef} is ${run.status}; only a STAGED run can be rejected`);
  }
  await plusSelectRepo.updateRun(run.id, {
    status: 'REJECTED',
    approvedById: actor.id ?? null,
    approvedByEmail: actor.email ?? null,
    approvedAt: nowIso(),
  });
  return plusSelectRepo.getRun(run.id);
}

export async function rollbackPlusSelectRun(runId, actor = {}) {
  const run = await plusSelectRepo.getRun(runId);
  if (!run) throw fail(404, 'RUN_NOT_FOUND', 'Update run not found');
  if (run.status !== 'PUBLISHED') {
    throw fail(409, 'RUN_NOT_PUBLISHED', `Run ${run.runRef} is ${run.status}; only a PUBLISHED run can be rolled back`);
  }
  const lines = [...run.lines].reverse();
  for (const line of lines) {
    const snapshot = line.appliedPrior;
    if (!snapshot) continue;
    const part = line.partId
      ? store.parts.find((p) => p.id === line.partId)
      : store.parts.find((p) => p.sku.toLowerCase() === line.sku.toLowerCase());
    if (snapshot.createdPart) {
      if (part) {
        part.active = false;
        part.updatedAt = nowIso();
        // eslint-disable-next-line no-await-in-loop
        await persistPart(part);
        // eslint-disable-next-line no-await-in-loop
        await plusSelectRepo.deleteDistPrice(part.id, run.distributorKey);
      }
      continue;
    }
    if (!part) continue;
    if (snapshot.distRow) {
      // eslint-disable-next-line no-await-in-loop
      await plusSelectRepo.upsertDistPrice({
        partId: part.id,
        distributorKey: run.distributorKey,
        distributorPartNumber: snapshot.distRow.distributorPartNumber ?? null,
        costCents: snapshot.distRow.costCents ?? null,
        stockState: snapshot.distRow.stockState ?? 'UNKNOWN',
        stockQty: snapshot.distRow.stockQty ?? null,
        isChosenSource: snapshot.distRow.isChosenSource === true,
        updatedByRunId: snapshot.distRow.updatedByRunId ?? null,
      });
    } else {
      // eslint-disable-next-line no-await-in-loop
      await plusSelectRepo.deleteDistPrice(part.id, run.distributorKey);
    }
    if (snapshot.costApplied && part.unitCostCents !== snapshot.partUnitCostCents) {
      part.unitCostCents = snapshot.partUnitCostCents;
      part.updatedAt = nowIso();
      // eslint-disable-next-line no-await-in-loop
      await persistPart(part);
    }
  }
  await plusSelectRepo.updateRun(run.id, {
    status: 'ROLLED_BACK',
    rolledBackById: actor.id ?? null,
    rolledBackByEmail: actor.email ?? null,
    rolledBackAt: nowIso(),
  });
  const platforms = await advancePlatforms(run, 'ROLLBACK');
  const fresh = await plusSelectRepo.getRun(run.id);
  return { run: fresh, platforms };
}

// ─── Chosen source ──────────────────────────────────────────────────

export async function setPlusSelectChosenSource(partId, distributorKey, actor = {}) {
  const part = store.parts.find((p) => p.id === partId);
  if (!part) throw fail(404, 'PART_NOT_FOUND', 'Part not found');
  if (!plusSelectDistributor(distributorKey)) {
    throw fail(400, 'UNKNOWN_DISTRIBUTOR', `Unknown distributor: ${distributorKey}`);
  }
  const row = await plusSelectRepo.getDistPrice(partId, distributorKey);
  if (!row || row.costCents == null) {
    throw fail(422, 'NO_PUBLISHED_PRICE', 'That distributor has no published price for this part yet');
  }
  await plusSelectRepo.setChosenSource(partId, distributorKey);
  const costApplied = part.unitCostCents !== row.costCents;
  if (costApplied) {
    part.unitCostCents = row.costCents;
    part.updatedAt = nowIso();
    await persistPart(part);
  }
  return {
    part: { ...part },
    chosenDistributorKey: distributorKey,
    costCents: row.costCents,
    costApplied,
    sellPriceAffected: part.sellPriceCents != null && row.costCents >= part.sellPriceCents,
    changedBy: actor.email ?? null,
  };
}

// ─── Published views ────────────────────────────────────────────────

async function platformsWithState() {
  const stored = await plusSelectRepo.listPlatforms();
  const byKey = new Map(stored.map((p) => [p.platformKey, p]));
  const platforms = PLUS_SELECT_PLATFORMS.map((platform) => ({
    ...platform,
    publish: byKey.get(platform.key) || {
      platformKey: platform.key,
      bookVersion: 0,
      lastRunId: null,
      lastRunRef: null,
      lastPublishedAt: null,
      lastAction: null,
    },
  }));
  // F2: the Appliance Plus card also carries the live partner-feed
  // connection state, derived from recorded syncs — never asserted.
  const partner = platforms.find((p) => p.key === PARTNER_PLATFORM_KEY);
  if (partner) partner.connection = await partnerConnection();
  return platforms;
}

export async function plusSelectPriceBook() {
  const platforms = await platformsWithState();
  const bookVersion = platforms.reduce((max, p) => Math.max(max, p.publish.bookVersion || 0), 0);
  const parts = [];
  for (const part of store.parts) {
    if (!part.active) continue;
    // eslint-disable-next-line no-await-in-loop
    const rows = await plusSelectRepo.listDistPricesForPart(part.id);
    const chosen = rows.find((r) => r.isChosenSource) || null;
    parts.push({
      partId: part.id,
      sku: part.sku,
      name: part.name,
      brand: part.brand ?? null,
      category: part.category,
      sellPriceCents: part.sellPriceCents ?? null,
      bookCostCents: part.unitCostCents,
      chosenSource: chosen
        ? { distributorKey: chosen.distributorKey, costCents: chosen.costCents }
        : null,
      distributors: rows,
    });
  }
  parts.sort((a, b) => a.sku.localeCompare(b.sku));
  return {
    generatedAt: nowIso(),
    bookVersion,
    platforms,
    parts,
    pricedParts: parts.filter((p) => p.distributors.length > 0).length,
  };
}

export async function plusSelectInventory() {
  const parts = [];
  for (const part of store.parts) {
    if (!part.active) continue;
    // eslint-disable-next-line no-await-in-loop
    const rows = await plusSelectRepo.listDistPricesForPart(part.id);
    parts.push({
      partId: part.id,
      sku: part.sku,
      name: part.name,
      brand: part.brand ?? null,
      category: part.category,
      shelfStockOnHand: part.stockOnHand,
      reorderPoint: part.reorderPoint,
      lowStock: part.stockOnHand <= part.reorderPoint,
      location: part.location ?? null,
      distributorAvailability: rows.map((r) => ({
        distributorKey: r.distributorKey,
        stockState: r.stockState,
        stockQty: r.stockQty,
        distributorPartNumber: r.distributorPartNumber,
      })),
    });
  }
  parts.sort((a, b) => a.sku.localeCompare(b.sku));
  return { generatedAt: nowIso(), parts };
}

export async function plusSelectConsole() {
  const [runs, platforms, allPrices] = await Promise.all([
    plusSelectRepo.listRuns(10),
    platformsWithState(),
    plusSelectRepo.listAllDistPrices(),
  ]);
  const allRuns = await plusSelectRepo.listRuns(200);
  const bookVersion = platforms.reduce((max, p) => Math.max(max, p.publish.bookVersion || 0), 0);
  return {
    generatedAt: nowIso(),
    note: PLUS_SELECT_NOTE,
    summary: {
      distributors: PLUS_SELECT_DISTRIBUTORS.length,
      catalogParts: store.parts.filter((p) => p.active).length,
      pricedParts: new Set(allPrices.map((r) => r.partId)).size,
      distributorPriceRows: allPrices.length,
      stagedRuns: allRuns.filter((r) => r.status === 'STAGED').length,
      publishedRuns: allRuns.filter((r) => r.status === 'PUBLISHED').length,
      bookVersion,
    },
    distributors: PLUS_SELECT_DISTRIBUTORS,
    platforms,
    recentRuns: runs,
    importFormat: PLUS_SELECT_IMPORT_FORMAT,
    stockStates: PLUS_SELECT_STOCK_STATES,
  };
}

export async function listPlusSelectRuns(limit = 50) {
  const runs = await plusSelectRepo.listRuns(limit);
  return { runs, count: runs.length };
}

export async function getPlusSelectRun(runId) {
  const run = await plusSelectRepo.getRun(runId);
  if (!run) throw fail(404, 'RUN_NOT_FOUND', 'Update run not found');
  return run;
}
