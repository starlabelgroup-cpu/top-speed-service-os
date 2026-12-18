// ─── SpeedStock Pro service (PT-382, 2026-12-08) ─────────────────
// The standalone console service for SpeedStock Pro Parts, the
// HOUSE parts division of Parts Supply OS (owner-directed
// 2026-11-27; surface approved by the Owner 2026-12-08 as PT-381
// flag F1).
//
// SpeedStock Pro is a CONSUMER of the one Plus Select published
// price book (PT-381) — never a second book and never a second
// price-editing path:
//  - Every cost and availability figure served here comes from the
//    published PartDistributorPrice records, read through the same
//    Plus Select service functions the /parts price book uses.
//  - This service exposes NO writes. Staging, chosen-source changes
//    and publishing live in Plus Select (/plus-select); the console
//    links there instead of duplicating the pipeline.
//  - The division holds no prices or stock of its own (see
//    data/distributors.js SPEEDSTOCK_PRO_PARTS): distributor figures
//    are distributor AVAILABILITY, and Top Speed shelf stock is
//    shown read-only from the Part records, untouched here.
//
// Availability derivation (per part, from its published distributor
// rows):
//  - state: the BEST availability across the part's distributor
//    rows (IN_STOCK beats LOW_STOCK beats OUT_OF_STOCK beats
//    DISCONTINUED beats UNKNOWN) — the operational answer to "can
//    this part be sourced right now". NONE when no distributor row
//    has been published for the part yet (the book starts empty;
//    that is a true state, not an error).
//  - lowAvailability: true when the best state is LOW_STOCK,
//    OUT_OF_STOCK or DISCONTINUED, OR when the part's CHOSEN source
//    sits in one of those states even if another distributor could
//    still supply it — a chosen source running dry needs a human
//    decision (switch source in Plus Select), so it surfaces here.

import { plusSelectRepo } from '../db/plusSelectRepo.js';
import { PLUS_SELECT_PLATFORMS } from '../data/plusSelect.js';
import { SPEEDSTOCK_PRO_PARTS } from '../data/distributors.js';
import { plusSelectInventory, plusSelectPriceBook } from './plusSelect.js';

const nowIso = () => new Date().toISOString();

export const SPEEDSTOCK_PRO_NOTE =
  'SpeedStock Pro Parts is the house parts division of Parts Supply OS. It holds no prices or stock of its own: every cost and availability figure on this console is the Plus Select published price book, and updates are staged and published only in Plus Select. Distributor stock is distributor availability — never Top Speed shelf stock.';

const STATE_BEST_RANK = {
  IN_STOCK: 0,
  UNKNOWN: 1,
  LOW_STOCK: 2,
  OUT_OF_STOCK: 3,
  DISCONTINUED: 4,
};
const LOW_STATES = new Set(['LOW_STOCK', 'OUT_OF_STOCK', 'DISCONTINUED']);

export function deriveAvailability(rows, chosenSource) {
  if (!rows || rows.length === 0) {
    return { state: 'NONE', basedOn: null, chosenState: null, lowAvailability: false };
  }
  let best = null;
  for (const row of rows) {
    const state = row.stockState || 'UNKNOWN';
    if (best === null || (STATE_BEST_RANK[state] ?? 1) < (STATE_BEST_RANK[best] ?? 1)) {
      best = state;
    }
  }
  const chosenRow = chosenSource
    ? rows.find((r) => r.distributorKey === chosenSource.distributorKey) || null
    : null;
  const chosenState = chosenRow ? chosenRow.stockState || 'UNKNOWN' : null;
  const lowAvailability =
    LOW_STATES.has(best) || (chosenState !== null && LOW_STATES.has(chosenState));
  return {
    state: best,
    basedOn: 'best-across-distributors',
    chosenState,
    lowAvailability,
  };
}

async function speedStockPublishState() {
  const stored = await plusSelectRepo.listPlatforms();
  const byKey = new Map(stored.map((p) => [p.platformKey, p]));
  const platform = PLUS_SELECT_PLATFORMS.find((p) => p.key === 'speedstock_pro') || null;
  const fallback = {
    platformKey: 'speedstock_pro',
    bookVersion: 0,
    lastRunId: null,
    lastRunRef: null,
    lastPublishedAt: null,
    lastAction: null,
  };
  return {
    platform,
    publish: byKey.get('speedstock_pro') || fallback,
  };
}

export async function speedStockProConsole() {
  const [{ platform, publish }, book, inventory] = await Promise.all([
    speedStockPublishState(),
    plusSelectPriceBook(),
    plusSelectInventory(),
  ]);
  const shelfByPart = new Map(inventory.parts.map((p) => [p.partId, p]));
  let lowAvailabilityParts = 0;
  let outOfStockParts = 0;
  let discontinuedParts = 0;
  for (const part of book.parts) {
    const availability = deriveAvailability(part.distributors, part.chosenSource);
    if (availability.lowAvailability) lowAvailabilityParts += 1;
    if (availability.state === 'OUT_OF_STOCK') outOfStockParts += 1;
    if (availability.state === 'DISCONTINUED') discontinuedParts += 1;
  }
  return {
    generatedAt: nowIso(),
    note: SPEEDSTOCK_PRO_NOTE,
    division: {
      ...SPEEDSTOCK_PRO_PARTS,
      platformKey: 'speedstock_pro',
      platformName: platform ? platform.name : 'SpeedStock Pro Parts (house division)',
      surface: platform ? platform.surface : null,
      governedBy: 'Plus Select — the parts price-book & inventory update system',
      governedByUrl: '/plus-select',
    },
    publish,
    summary: {
      catalogParts: book.parts.length,
      pricedParts: book.pricedParts,
      distributorPriceRows: book.parts.reduce((n, p) => n + (p.distributors || []).length, 0),
      lowAvailabilityParts,
      outOfStockParts,
      discontinuedParts,
      shelfLowStockParts: inventory.parts.filter((p) => p.lowStock).length,
      bookVersion: publish.bookVersion || 0,
    },
    shelfPartsTracked: shelfByPart.size,
  };
}

export async function speedStockProCatalog() {
  const [{ publish }, book, inventory] = await Promise.all([
    speedStockPublishState(),
    plusSelectPriceBook(),
    plusSelectInventory(),
  ]);
  const shelfByPart = new Map(inventory.parts.map((p) => [p.partId, p]));
  const parts = book.parts.map((part) => {
    const shelf = shelfByPart.get(part.partId) || null;
    const availability = deriveAvailability(part.distributors, part.chosenSource);
    return {
      partId: part.partId,
      sku: part.sku,
      name: part.name,
      brand: part.brand ?? null,
      category: part.category,
      sellPriceCents: part.sellPriceCents ?? null,
      bookCostCents: part.bookCostCents,
      chosenSource: part.chosenSource ?? null,
      distributors: part.distributors,
      availability,
      lowAvailability: availability.lowAvailability,
      shelfStockOnHand: shelf ? shelf.shelfStockOnHand : null,
      reorderPoint: shelf ? shelf.reorderPoint : null,
      shelfLowStock: shelf ? shelf.lowStock : null,
      location: shelf ? shelf.location : null,
    };
  });
  return {
    generatedAt: nowIso(),
    bookVersion: publish.bookVersion || 0,
    publish,
    parts,
    lowAvailability: parts.filter((p) => p.lowAvailability),
  };
}
