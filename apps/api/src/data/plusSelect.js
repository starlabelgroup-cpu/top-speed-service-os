/**
 * Plus Select — the parts price-book & inventory update system
 * (PT-381, 2026-12-08, the Owner's directive).
 *
 * Naming (the Owner, confirmed 2026-12-08): "Plus Select" is the name of
 * this UPDATE SYSTEM itself. It is not a distributor and never appears
 * in the distributor registry below. (An earlier "Part Select" /
 * distributor reading was a mishearing and was corrected by the Owner
 * the same night.)
 *
 * What Plus Select does: distributor price/stock updates arrive the
 * way they really arrive — a price-list FILE a staff member uploads,
 * or structured MANUAL ENTRY — and flow through one pipeline:
 * stage → computed diff → validation → staff review → owner-level
 * approve/publish → the published price book + inventory that Parts
 * Supply OS, SpeedStock Pro Parts and Appliance Plus Parts Supply
 * all read. Every published run can be rolled back. Full history is
 * kept (db/plusSelectRepo).
 *
 * Distributor honesty (standing rules, never violated here):
 *  - Distributor access is MANUAL (the Owner, 2026-12-01: Marcone /
 *    Encompass / appliance parts = manual access on the platform,
 *    no live API). No distributor in this registry has a live sync,
 *    and none is ever labelled as having one.
 *  - Marcone publishes no self-serve API; a saved portal login was
 *    rejected in the past and is NEVER retried automatically.
 *  - Encompass opens wholesale accounts by business application
 *    (with the Florida sales tax certificate) — no account yet.
 *  - Parts Town's API keys go only to approved integration partners
 *    and its site blocks automated browsing; the account number has
 *    not been supplied.
 *  - Sears PartsDirect has no public parts-lookup/order API (only a
 *    seller Marketplace API); the seller application is the owner's
 *    own step.
 *  - Appliance Plus Parts Supply is a partner DISTRIBUTOR vendor
 *    (Supplier row, vendorType PARTNER_DISTRIBUTOR) with its own
 *    platform. It is NOT Appliance Plus Air, LLC — a separate
 *    company that stays completely off this platform.
 * Account numbers are never stored in code (see data/distributors.js
 * for the env-var rule); this registry carries states and reasons
 * only.
 */

import {
  APPLIANCE_PLUS_PARTS_SUPPLY_ID,
} from './partsPartners.js';
import {
  ENCOMPASS_SUPPLIER_ID,
  MARCONE_SUPPLIER_ID,
  PARTS_TOWN_SUPPLIER_ID,
} from './distributors.js';

export const PLUS_SELECT_NOTE =
  'Plus Select is the parts update system: distributor price and stock updates arrive by price-list file or manual entry (distributor access is manual — no live API sync exists for any distributor), are staged with a computed diff, validated, reviewed, and published only on owner-level approval. Published runs can be rolled back.';

export const PLUS_SELECT_STOCK_STATES = [
  'UNKNOWN',
  'IN_STOCK',
  'LOW_STOCK',
  'OUT_OF_STOCK',
  'DISCONTINUED',
];

/**
 * The distributor registry — the real appliance-parts distributors
 * whose price lists and stock updates Plus Select processes. Every
 * entry is MANUAL / NOT_CONNECTED, with the reason stated. Supplier
 * ids link to the Parts Supply OS Supplier rows where one exists
 * (Sears PartsDirect has no supplier row — it is a source of price
 * lists only until the owner's seller application exists).
 */
export const PLUS_SELECT_DISTRIBUTORS = [
  {
    key: 'marcone',
    name: 'Marcone Supply',
    supplierId: MARCONE_SUPPLIER_ID,
    kind: 'DISTRIBUTOR',
    connectionState: 'MANUAL',
    integrationState: 'NOT_CONNECTED',
    accountState: 'OWNER_CONFIRMED',
    reason:
      'No public API — dealer integrations (portal ordering, EDI) are arranged on the account. A saved portal login was rejected in the past and is never retried automatically.',
    updateRoute: 'Price-list file import or manual entry in Plus Select',
    nextStep: 'Supply the Marcone account number, then request electronic integration on the account',
  },
  {
    key: 'encompass',
    name: 'Encompass Supply Chain',
    supplierId: ENCOMPASS_SUPPLIER_ID,
    kind: 'DISTRIBUTOR',
    connectionState: 'MANUAL',
    integrationState: 'NOT_CONNECTED',
    accountState: 'APPLICATION_NEEDED',
    reason:
      'Wholesale accounts open by business application (terms or credit card) with the Florida sales tax certificate; custom integration is arranged through the account manager once the account exists. No account yet.',
    updateRoute: 'Price-list file import or manual entry in Plus Select',
    nextStep: 'Submit the Encompass business application and email the Florida sales tax certificate to salestax@encompass.com',
  },
  {
    key: 'parts_town',
    name: 'Parts Town',
    supplierId: PARTS_TOWN_SUPPLIER_ID,
    kind: 'DISTRIBUTOR',
    connectionState: 'MANUAL',
    integrationState: 'NOT_CONNECTED',
    accountState: 'OWNER_CONFIRMED',
    reason:
      'A real API exists, but keys are issued only to approved integration partners, and the Parts Town site blocks automated browsing. The account was created by the owner; its number has not been supplied.',
    updateRoute: 'Price-list file import or manual entry in Plus Select',
    nextStep: 'Supply the Parts Town account number, then apply for partner API access',
  },
  {
    key: 'sears_partsdirect',
    name: 'Sears PartsDirect',
    supplierId: null,
    kind: 'DISTRIBUTOR',
    connectionState: 'MANUAL',
    integrationState: 'NOT_CONNECTED',
    accountState: 'SELLER_APPLICATION_OWNERS_STEP',
    reason:
      'No public parts-lookup or order API exists (only a seller Marketplace API). The Sears seller application (EIN + banking) is the owner\u2019s own step and has not been completed.',
    updateRoute: 'Price-list file import or manual entry in Plus Select',
    nextStep: 'Owner completes the Sears Marketplace seller application; until then Sears figures enter by file or manual entry only',
  },
  {
    key: 'appliance_plus',
    name: 'Appliance Plus Parts Supply',
    supplierId: APPLIANCE_PLUS_PARTS_SUPPLY_ID,
    kind: 'PARTNER_DISTRIBUTOR',
    connectionState: 'MANUAL',
    integrationState: 'NOT_CONNECTED',
    accountState: 'PARTNER_VENDOR',
    reason:
      'Partner distributor vendor registered in Parts Supply OS (2026-11-14) with its own platform (applianceplus.vercel.app). Price and stock updates are supplied by the partner as files or manual entry; no live sync exists. This is Appliance Plus Parts Supply the distributor — not Appliance Plus Air, LLC, which is a separate company.',
    updateRoute: 'Partner-supplied file import or manual entry in Plus Select',
    nextStep: 'Partner supplies price/stock files on their cadence; Plus Select stages and publishes them on approval. (Outbound: the partner storefront reads the published book through the Plus Select partner feed — see the platform card below.)',
  },
];

export const PLUS_SELECT_DISTRIBUTOR_KEYS = PLUS_SELECT_DISTRIBUTORS.map((d) => d.key);

export function plusSelectDistributor(key) {
  return PLUS_SELECT_DISTRIBUTORS.find((d) => d.key === key) || null;
}

/**
 * The platforms that consume the ONE published price book. Publish
 * state is tracked per platform in PartPlatformPublish; all three
 * read the same published data — there is no second book.
 *  - parts_supply_os: the Service OS surface itself — reads the book
 *    live through GET /parts/price-book.
 *  - speedstock_pro: SpeedStock Pro Parts, the HOUSE parts division
 *    over the same 186-part catalog (data/distributors.js). Since
 *    PT-382 (2026-12-08, the Owner approved PT-381 flag F1) it has its
 *    own standalone console at /speedstock-pro — a read-only
 *    consumer surface over this same published book; it holds no
 *    prices of its own and has no price-editing path.
 *  - appliance_plus_parts_supply: the partner's own storefront
 *    (applianceplus.vercel.app). Since the F2 build (2026-12-08)
 *    the storefront syncs the published book through the key-gated
 *    Plus Select partner feed (services/plusSelectPartnerFeed.js):
 *    its build-time sync pulls the partner-facing figures, and
 *    every authenticated read records a PartPartnerSync. The
 *    connection state shown in the console is DERIVED from those
 *    records (CONNECTED only on the storefront's own sync) — it is
 *    never asserted here, and this static text claims no state.
 */
export const PLUS_SELECT_PLATFORMS = [
  {
    key: 'parts_supply_os',
    name: 'Top Speed Parts Supply OS',
    surface: 'topspeedserviceos.com/parts',
    surfaceState: 'LIVE — reads the published book through the Service OS',
  },
  {
    key: 'speedstock_pro',
    name: 'SpeedStock Pro Parts (house division)',
    surface: 'topspeedserviceos.com/speedstock-pro',
    surfaceState: 'LIVE — the division console reads the published book through the Service OS (PT-382); read-only consumer, no separate book',
  },
  {
    key: 'appliance_plus_parts_supply',
    name: 'Appliance Plus Parts Supply (partner storefront)',
    surface: 'applianceplus.vercel.app — the partner\u2019s own platform',
    surfaceState: 'REGISTERED CONSUMER — the storefront syncs the published book through the key-gated Plus Select partner feed; the live connection state is computed from recorded syncs and shown on this card',
  },
];

export const PLUS_SELECT_PLATFORM_KEYS = PLUS_SELECT_PLATFORMS.map((p) => p.key);

/**
 * The documented import format. A run is ONE distributor's update:
 * a CSV file with this header, or the same rows as JSON.
 *
 *   sku,cost,stock_state,stock_qty,distributor_part_number,name,brand,category,discontinued
 *
 *  - sku (required): the OEM part number. Matched case-insensitively
 *    against the Parts Supply OS catalog.
 *  - cost: the distributor's price in dollars (e.g. 42.50). May be
 *    blank for a stock-only row. Zero or negative is a validation
 *    error and the row never publishes.
 *  - stock_state: one of IN_STOCK, LOW_STOCK, OUT_OF_STOCK,
 *    DISCONTINUED, UNKNOWN. Blank = no stock change.
 *  - stock_qty: the distributor's available quantity when known.
 *    This is DISTRIBUTOR availability — never Top Speed's shelf
 *    stock, which moves only through the Parts Supply OS stock
 *    doors (adjust / PO receive / job usage).
 *  - distributor_part_number: the distributor's own SKU for the
 *    part, when it differs — stored as the cross-reference.
 *  - name, brand, category: required only for a part that is not in
 *    the catalog yet (a NEW_PART row); ignored for known SKUs.
 *  - discontinued: true/1/yes marks the part discontinued at this
 *    distributor.
 *
 * JSON rows use: { sku, costCents, stockState, stockQty,
 * distributorPartNumber, name, brand, category, discontinued } —
 * or costDollars instead of costCents.
 */
export const PLUS_SELECT_IMPORT_FORMAT = {
  csvHeader: 'sku,cost,stock_state,stock_qty,distributor_part_number,name,brand,category,discontinued',
  columns: [
    { name: 'sku', required: true, notes: 'OEM part number; matched case-insensitively' },
    { name: 'cost', required: false, notes: 'Distributor price in dollars (42.50); blank = stock-only row; zero/negative = validation error' },
    { name: 'stock_state', required: false, notes: 'IN_STOCK | LOW_STOCK | OUT_OF_STOCK | DISCONTINUED | UNKNOWN; blank = no stock change' },
    { name: 'stock_qty', required: false, notes: 'Distributor availability quantity — never Top Speed shelf stock' },
    { name: 'distributor_part_number', required: false, notes: 'The distributor\u2019s own SKU for this part (cross-reference)' },
    { name: 'name', required: false, notes: 'Required only for a part not yet in the catalog' },
    { name: 'brand', required: false, notes: 'New-part rows only' },
    { name: 'category', required: false, notes: 'Required only for a part not yet in the catalog' },
    { name: 'discontinued', required: false, notes: 'true / 1 / yes marks the part discontinued at this distributor' },
  ],
};
