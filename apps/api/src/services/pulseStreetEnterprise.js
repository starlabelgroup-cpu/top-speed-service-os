// ─── PulseStreet Enterprise v2 service (PT-423, 2026-12-09) ────────
// The Enterprise package's core.mjs rebuilt into the Service OS as the
// Enterprise division of PulseStreet — its own records layer, exactly
// as the source scopes it (the source keeps Enterprise separate from
// the base package; here its records coexist with, and are not merged
// into, the base PulseStreet campaign engine / device registry).
//
// Ported faithfully from core.mjs:
//  - the 13 record kinds with their EXACT schemas and validation
//    (integer cents are safe integers 0..100000000; quantity/capacity
//    are nonzero; strings are non-empty, ≤2000 chars; reference fields
//    must point at existing records);
//  - reserve(): the transactional capacity check — sum of 'reserved'
//    units + new units ≤ inventory capacity; total = priceCents ×
//    units; status 'reserved';
//  - event(): deduplicated by event id (a repeat id is not accepted);
//  - dashboard(): counts per kind, the FIXED pilot plan, procurement
//    totals, orders, per-campaign analytics with the smoothed score
//    (conversions+1)/(plays+20), and the manufacturing BOM rollup.
//
// Standing honesty rules for this layer:
//  - record status is a DESCRIPTIVE field, not an enforced lifecycle;
//  - reservations are capacity holds — NOT payments and NOT time-slot
//    bookings; there is no cancellation, settlement or payment flow;
//  - the pilot budget is a fixed PLAN (every line 'planned') — it is
//    never presented as spent or committed money;
//  - procurement totals come from manually entered records and are
//    estimates; no procurement is executed from here;
//  - the analytics score is a smoothed score, not trained AI;
//  - manufacturing is planning only.

import { randomUUID } from 'node:crypto';
import { pulseStreetRepo } from '../db/pulseStreetRepo.js';

export const PULSE_ENT_PILOT = [
  ['Partner-owned televisions', 10, 0],
  ['NFC advertising tags', 50, 100],
  ['Printed QR displays', 50, 150],
  ['Streaming or signage devices', 5, 4000],
  ['Countertop tablets', 2, 7500],
  ['Initial hosting', 1, 5000],
];

export const PULSE_ENT_SCHEMAS = {
  partners: ['name', 'city', 'status'],
  devices: ['name', 'partnerId', 'channel', 'status'],
  inventory: ['name', 'partnerId', 'city', 'channel', 'priceCents', 'capacity'],
  accounts: ['name', 'contact', 'status'],
  territories: ['name', 'state', 'status'],
  products: ['name', 'status'],
  components: ['name', 'unitCents'],
  bom: ['productId', 'componentId', 'quantity'],
  campaigns: ['name', 'accountId', 'city', 'channel', 'budgetCents'],
  deployments: ['deviceId', 'territoryId', 'status'],
  maintenance: ['deviceId', 'description', 'status'],
  agreements: ['partnerId', 'terms', 'status'],
  procurement: ['name', 'quantity', 'unitCents', 'status'],
};

export const PULSE_ENT_DIVISIONS = {
  Technologies: ['devices', 'deployments', 'maintenance', 'procurement'],
  Exchange: ['inventory'],
  Partners: ['partners', 'agreements'],
  Intelligence: [],
  Manufacturing: ['products', 'components', 'bom'],
  Local: ['territories'],
  Enterprise: ['accounts', 'campaigns'],
};

export const PULSE_ENT_NOTES = {
  status: 'Record status is a descriptive field, not an enforced lifecycle.',
  reservations: 'Reservations are capacity holds — not payments and not time-slot bookings. There is no cancellation, settlement or payment flow in this layer.',
  pilot: 'The pilot budget is a fixed plan. Every line is planned — it is not spent or committed money.',
  procurement: 'Procurement totals come from manually entered records and are estimates. No procurement is executed from here.',
  score: 'The analytics score is a smoothed score — (conversions + 1) / (plays + 20) — not trained AI.',
  manufacturing: 'Manufacturing figures are planning only (BOM rollup of entered records).',
  records: 'Enterprise records are create/read only, as in the source. Create partners and accounts before dependent records — reference fields must point at existing records.',
};

const INT_FIELDS = new Set(['priceCents', 'capacity', 'unitCents', 'quantity', 'budgetCents']);
const REF_FIELDS = {
  partnerId: 'partners',
  accountId: 'accounts',
  productId: 'products',
  componentId: 'components',
  deviceId: 'devices',
  territoryId: 'territories',
};
const EVENT_TYPES = ['play', 'click', 'conversion'];

function fail(status, code, message) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

export function entKinds() {
  return Object.keys(PULSE_ENT_SCHEMAS);
}

export async function listEntRecords(kind) {
  if (!PULSE_ENT_SCHEMAS[kind]) throw fail(400, 'UNKNOWN_RESOURCE', 'Unknown resource');
  return { kind, records: await pulseStreetRepo.listEntRecords(kind) };
}

/** The source's create(): exact schema, integer and reference rules. */
export async function createEntRecord(kind, body = {}) {
  const schema = PULSE_ENT_SCHEMAS[kind];
  if (!schema) throw fail(400, 'UNKNOWN_RESOURCE', 'Unknown resource');
  const record = { id: randomUUID() };
  for (const field of schema) {
    const value = body[field];
    if (INT_FIELDS.has(field)) {
      if (!Number.isSafeInteger(value) || value < 0 || value > 100000000
        || ((field === 'quantity' || field === 'capacity') && value === 0)) {
        throw fail(400, 'INVALID_FIELD', `Invalid ${field}`);
      }
    } else if (typeof value !== 'string' || !value.trim() || value.length > 2000) {
      throw fail(400, 'INVALID_FIELD', `Invalid ${field}`);
    }
    if (REF_FIELDS[field]) {
      const target = await pulseStreetRepo.getEntRecord(REF_FIELDS[field], value);
      if (!target) throw fail(400, 'MISSING_REFERENCE', `Missing ${field}`);
    }
    record[field] = value;
  }
  return { record: await pulseStreetRepo.createEntRecord(kind, record) };
}

/** The source's reserve(): transactional capacity hold. */
export async function reserveEntInventory(body = {}) {
  const inventory = await pulseStreetRepo.getEntRecord('inventory', body.inventoryId);
  const account = await pulseStreetRepo.getEntRecord('accounts', body.accountId);
  if (!inventory || !account || !Number.isSafeInteger(body.units) || body.units < 1) {
    throw fail(400, 'INVALID_RESERVATION', 'Invalid reservation');
  }
  const order = await pulseStreetRepo.reserveEntOrder({ inventory, accountId: body.accountId, units: body.units });
  return { order, reservationNote: PULSE_ENT_NOTES.reservations };
}

/** The source's event(): deduplicated by id; campaign must exist. */
export async function recordEntEvent(body = {}) {
  const campaign = await pulseStreetRepo.getEntRecord('campaigns', body.campaignId);
  if (!campaign || !EVENT_TYPES.includes(body.type)
    || typeof body.id !== 'string' || !body.id || body.id.length > 128) {
    throw fail(400, 'INVALID_EVENT', 'Invalid event');
  }
  const { duplicate } = await pulseStreetRepo.createEntEventIgnore({ id: body.id, campaignId: body.campaignId, type: body.type });
  return { accepted: !duplicate };
}

/** The source's dashboard(), with the honesty labels attached. */
export async function entDashboard() {
  const counts = {};
  const lists = {};
  for (const kind of entKinds()) {
    lists[kind] = await pulseStreetRepo.listEntRecords(kind);
    counts[kind] = lists[kind].length;
  }
  const analytics = [];
  for (const campaign of lists.campaigns) {
    const [plays, clicks, conversions] = await Promise.all([
      pulseStreetRepo.countEntEvents(campaign.id, 'play'),
      pulseStreetRepo.countEntEvents(campaign.id, 'click'),
      pulseStreetRepo.countEntEvents(campaign.id, 'conversion'),
    ]);
    analytics.push({
      campaignId: campaign.id,
      campaign: campaign.name,
      plays,
      clicks,
      conversions,
      score: (conversions + 1) / (plays + 20),
    });
  }
  const componentsById = new Map(lists.components.map((c) => [c.id, c]));
  const manufacturing = lists.products.map((product) => ({
    productId: product.id,
    name: product.name,
    bomCents: lists.bom
      .filter((b) => b.productId === product.id)
      .reduce((sum, b) => sum + b.quantity * (componentsById.get(b.componentId)?.unitCents || 0), 0),
  }));
  const pilot = PULSE_ENT_PILOT.map(([name, quantity, unitCents]) => ({
    name,
    quantity,
    unitCents,
    totalCents: quantity * unitCents,
    status: 'planned',
  }));
  return {
    counts,
    divisions: PULSE_ENT_DIVISIONS,
    pilot,
    plannedCents: pilot.reduce((sum, line) => sum + line.totalCents, 0),
    procurementCents: lists.procurement.reduce((sum, r) => sum + r.quantity * r.unitCents, 0),
    orders: await pulseStreetRepo.listEntOrders(),
    analytics,
    manufacturing,
    notes: PULSE_ENT_NOTES,
  };
}

/**
 * Demo seed: a small, clearly-labelled DEMO record set (names carry
 * the DEMO prefix; no customer PII) so the divisions, reservation
 * capacity check and dashboard can be verified live. Each kind is
 * seeded only while that kind is empty.
 */
export async function seedPulseStreetEnterpriseDemo() {
  const seeded = {};
  const ensure = async (kind, body, matchField = 'name') => {
    const existing = await pulseStreetRepo.listEntRecords(kind);
    const found = existing.find((r) => r[matchField] === body[matchField]);
    if (found) return found;
    if (existing.length > 0) return existing[0];
    const { record } = await createEntRecord(kind, body);
    seeded[kind] = record.id;
    return record;
  };
  const partner = await ensure('partners', { name: 'DEMO — PulseStreet pilot partner', city: 'Lauderhill', status: 'demo' });
  const account = await ensure('accounts', { name: 'DEMO — PulseStreet pilot account', contact: 'demo record — no contact data', status: 'demo' });
  await ensure('inventory', { name: 'DEMO — Countertop display slot', partnerId: partner.id, city: 'Lauderhill', channel: 'Cast', priceCents: 2500, capacity: 2 });
  const product = await ensure('products', { name: 'DEMO — PulseFrame counter unit', status: 'prototype' });
  const component = await ensure('components', { name: 'DEMO — Display screen', unitCents: 5000 });
  const boms = await pulseStreetRepo.listEntRecords('bom');
  if (!boms.some((b) => b.productId === product.id && b.componentId === component.id)) {
    await createEntRecord('bom', { productId: product.id, componentId: component.id, quantity: 2 });
    seeded.bom = true;
  }
  await ensure('territories', { name: 'DEMO — Lauderhill territory', state: 'FL', status: 'demo' });
  await ensure('campaigns', { name: 'DEMO — PulseStreet pilot campaign', accountId: account.id, city: 'Lauderhill', channel: 'Cast', budgetCents: 500 });
  return { seeded };
}

export async function entConsole() {
  const demo = await seedPulseStreetEnterpriseDemo();
  const dashboard = await entDashboard();
  return {
    generatedAt: new Date().toISOString(),
    schemas: PULSE_ENT_SCHEMAS,
    divisions: PULSE_ENT_DIVISIONS,
    dashboard,
    demoSeeded: demo.seeded,
    notes: PULSE_ENT_NOTES,
  };
}
