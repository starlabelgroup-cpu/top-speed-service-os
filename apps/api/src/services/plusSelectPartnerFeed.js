import { timingSafeEqual } from 'node:crypto';
import { store } from '../data/store.js';
import { plusSelectRepo } from '../db/plusSelectRepo.js';

/**
 * Plus Select partner feed (PT-381 flag F2, built 2026-12-08 on
 * the Owner's approval) — the connection between the Plus Select
 * published price book and the Appliance Plus Parts Supply partner
 * storefront (applianceplus.vercel.app).
 *
 * Appliance Plus Parts Supply is a PARTNER DISTRIBUTOR (Supplier
 * row, vendorType PARTNER_DISTRIBUTOR) with its own platform. It is
 * NOT Appliance Plus Air, LLC — a separate company that stays
 * completely off this platform; nothing here touches it.
 *
 * THE FEED. GET /api/v1/plus-select/partner-feed serves the figures
 * the published book holds FOR THIS CONSUMER (platform key
 * 'appliance_plus_parts_supply', PartPlatformPublish book version):
 * for every active catalog part — its identity (OEM part number,
 * name, brand, category), the published SELL price, and Appliance
 * Plus's OWN published availability (the 'appliance_plus'
 * PartDistributorPrice row: stock state, quantity, and the
 * partner's own part number cross-reference).
 *
 * WHAT NEVER LEAVES. Distributor costs are internal: no costCents
 * of ANY distributor (including Appliance Plus's own wholesale row)
 * is in the feed, and neither are Part.unitCostCents (the book
 * cost), the chosen-source selection, other distributors' rows, or
 * Top Speed shelf stock. The book has no separate partner-price
 * field; the one published price it carries is Part.sellPriceCents,
 * which is the partner-facing figure the storefront legitimately
 * displays. (Flagged in PT-381 F2: if the owner ever wants a
 * distinct partner price, it is a new book field, not a feed
 * change.) Null sell prices stay null — the feed never invents a
 * figure, and the book starts empty (v0) by design.
 *
 * THE KEY. The door is guarded by a dedicated partner key the
 * caller sends in the x-plus-select-partner-key header, compared
 * in constant time against the PLUS_SELECT_PARTNER_KEY
 * environment variable (the adsOsSummary service-key idiom). The
 * key itself lives only in the environment — never in code. When
 * the variable is unset the integration is NOT CONFIGURED and the
 * route answers 503, so callers can tell "not set up yet" apart
 * from "set up and refusing" (401).
 *
 * SYNC = CONSUMPTION. Every successful authenticated feed read
 * records a PartPartnerSync (book version served, item count,
 * consumer label, timestamp). The Plus Select console calls the
 * connection CONNECTED only when a sync exists from the partner
 * storefront's own consumer label ('applianceplus-storefront',
 * sent by the storefront's build-time sync script) — a probe with
 * any other label is recorded in the history as what it is and
 * never flips the state.
 */

export const PARTNER_KEY_ENV = 'PLUS_SELECT_PARTNER_KEY';
export const PARTNER_KEY_HEADER = 'x-plus-select-partner-key';
export const PARTNER_CONSUMER_HEADER = 'x-plus-select-consumer';
export const PARTNER_PLATFORM_KEY = 'appliance_plus_parts_supply';
export const PARTNER_DISTRIBUTOR_KEY = 'appliance_plus';
export const STOREFRONT_CONSUMER = 'applianceplus-storefront';

const nowIso = () => new Date().toISOString();

/** True when the partner key exists in the environment at all. */
export function partnerFeedConfigured() {
  const value = process.env[PARTNER_KEY_ENV];
  return typeof value === 'string' && value.length > 0;
}

/**
 * Constant-time check of a presented key against the environment.
 * Reads the environment at call time (never cached at module
 * load). False whenever the integration is unconfigured or the
 * presented value is absent, empty, or simply wrong — one answer,
 * no oracle about which.
 */
export function partnerKeyMatches(provided) {
  const expected = process.env[PARTNER_KEY_ENV];
  if (typeof expected !== 'string' || expected.length === 0) return false;
  if (typeof provided !== 'string' || provided.length === 0) return false;
  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(provided, 'utf8');
  return expectedBuf.length === providedBuf.length && timingSafeEqual(expectedBuf, providedBuf);
}

async function partnerBookVersion() {
  const platform = await plusSelectRepo.getPlatform(PARTNER_PLATFORM_KEY);
  return platform?.bookVersion || 0;
}

/**
 * The partner-facing projection of the published book. See the
 * header for the field discipline: identity + published sell price
 * + Appliance Plus's own availability. Nothing else.
 */
export async function buildPartnerFeed() {
  const bookVersion = await partnerBookVersion();
  const items = [];
  for (const part of store.parts) {
    if (!part.active) continue;
    // eslint-disable-next-line no-await-in-loop
    const own = await plusSelectRepo.getDistPrice(part.id, PARTNER_DISTRIBUTOR_KEY);
    items.push({
      sku: part.sku,
      name: part.name,
      brand: part.brand ?? null,
      category: part.category,
      sellPriceCents: part.sellPriceCents ?? null,
      partnerSku: own?.distributorPartNumber ?? null,
      availability: own
        ? {
            state: own.stockState ?? 'UNKNOWN',
            qty: own.stockQty ?? null,
            updatedAt: own.updatedAt ?? null,
          }
        : null,
    });
  }
  items.sort((a, b) => a.sku.localeCompare(b.sku));
  return {
    platform: PARTNER_PLATFORM_KEY,
    consumer: 'Appliance Plus Parts Supply — partner storefront',
    bookVersion,
    generatedAt: nowIso(),
    figures:
      'Published sell prices and Appliance Plus availability only. Distributor costs never leave the Service OS through this feed.',
    itemCount: items.length,
    pricedCount: items.filter((i) => i.sellPriceCents != null).length,
    partnerFigureCount: items.filter((i) => i.availability != null).length,
    items,
  };
}

/**
 * Serve the feed to an authenticated caller and record the sync —
 * the recorded consumption the console's CONNECTED state derives
 * from. Returns the feed plus the sync record just written.
 */
export async function consumePartnerFeed({ consumer, userAgent } = {}) {
  const feed = await buildPartnerFeed();
  const sync = await plusSelectRepo.recordPartnerSync({
    platformKey: PARTNER_PLATFORM_KEY,
    bookVersion: feed.bookVersion,
    itemCount: feed.itemCount,
    consumer: consumer ? String(consumer).slice(0, 80) : null,
    userAgent: userAgent ? String(userAgent).slice(0, 200) : null,
  });
  return { feed, sync };
}

/**
 * The connection state the Plus Select console renders for the
 * Appliance Plus platform card. CONNECTED is earned, never
 * asserted: it requires a recorded sync from the storefront's own
 * consumer label. The reason always says exactly where things
 * stand — key unconfigured, awaiting the first storefront sync,
 * or connected with the last sync's version and time.
 */
export async function partnerConnection() {
  const configured = partnerFeedConfigured();
  const recentSyncs = await plusSelectRepo.listPartnerSyncs(PARTNER_PLATFORM_KEY, 10);
  const syncCount = await plusSelectRepo.countPartnerSyncs(PARTNER_PLATFORM_KEY);
  const storefrontSyncs = recentSyncs.filter((s) => s.consumer === STOREFRONT_CONSUMER);
  // listPartnerSyncs is newest-first and capped; a storefront sync
  // older than the recent window still counts — count all labels
  // via a wider read when the recent window has none.
  let lastStorefrontSync = storefrontSyncs[0] || null;
  if (!lastStorefrontSync && syncCount > recentSyncs.length) {
    const wider = await plusSelectRepo.listPartnerSyncs(PARTNER_PLATFORM_KEY, 200);
    lastStorefrontSync = wider.find((s) => s.consumer === STOREFRONT_CONSUMER) || null;
  }
  const connected = lastStorefrontSync != null;
  let reason;
  if (connected) {
    reason = `The partner storefront synced the published book (v${lastStorefrontSync.bookVersion}, ${lastStorefrontSync.itemCount} parts) at ${lastStorefrontSync.createdAt} through the key-gated Plus Select partner feed.`;
  } else if (!configured) {
    reason = 'The partner feed is built, but its key is not set in the Service OS environment (PLUS_SELECT_PARTNER_KEY) — the door answers 503 and no sync can happen until the owner sets the key in both the Service OS and the storefront build environments.';
  } else {
    reason = 'The partner feed is live and keyed; the partner storefront has not completed an authenticated sync yet (its build-time sync runs on its next deployment with the key in its build environment).';
  }
  return {
    configured,
    state: connected ? 'CONNECTED' : 'NOT_CONNECTED',
    reason,
    storefrontConsumer: STOREFRONT_CONSUMER,
    syncCount,
    lastSync: lastStorefrontSync,
    recentSyncs,
  };
}
