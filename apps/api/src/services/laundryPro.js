// ─── Laundry Pro service (PT-426, 2026-12-09) ──────────────────────
// The Laundry Pro package rebuilt into the Service OS as the
// commercial operations backbone of the Top Speed Laundromat —
// Commercial Division. The domain core is ported faithfully from the
// package's domain.mjs:
//
//   modules:     the 21 record kinds with their exact field lists;
//   transitions: the work-order status map — enforced exactly, new
//                work orders start at 'new', terminal states are
//                'completed' and 'cancelled';
//   validate():  the source's field validation — fields ending in
//                'Cents' and 'quantity' must be safe integers ≥ 0,
//                'value' / 'weightLb' must be finite numbers, every
//                other field a string ≤ 4000 chars, 'name' required;
//   sensorAlert(): temperature_c > 90 or vibration_mm_s > 7 returns
//                the review message, anything else null. Creating a
//                telemetry record over a threshold auto-creates an
//                alerts record, exactly as the source server did.
//   Reference integrity (the source server's refs map): accountId →
//   accounts, locationId → locations, equipmentId → equipment,
//   workorderId → workorders, invoiceId → invoices — a reference must
//   point at an existing record OF THE TARGET KIND in the operation.
//
// Standing honesty rules for this module:
//  - Payments are manual payment RECORDS only — never processed
//    transactions. No card details are ever stored.
//  - Telemetry records are manually entered / simulated records —
//    never live sensor data, and there is no remote equipment
//    control. The sensor thresholds are ILLUSTRATIVE — not validated
//    safety limits (the source's own wording).
//  - Commercial service plans ($99 / $299 / $799+) are PROPOSED
//    (ROADMAP item 5) — not adopted, not sellable.
//  - Stripe checkout/webhooks, Resend/Twilio messaging, maps
//    routing and manufacturer telemetry APIs are NOT_CONNECTED
//    contract notes only — no credentials, no invented endpoints.
//  - The laundryorders module REFERENCES Doorman Laundry orders by
//    id — a reference, never a duplicated order (Doorman orders stay
//    the division's single order record).
//  - Every record create/update writes an audit row in the same
//    flow, exactly as the source server did.

import { laundryRepo } from '../db/laundryRepo.js';

function fail(status, code, message) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

// ─── Domain core — exact port of the package's domain.mjs ──────────

export const LAUNDRY_PRO_MODULES = {
  accounts: ['name', 'email', 'phone'],
  locations: ['name', 'accountId', 'address'],
  equipment: ['name', 'locationId', 'brand', 'model', 'serial', 'status'],
  workorders: ['name', 'equipmentId', 'status', 'priority', 'assignee', 'description'],
  contracts: ['name', 'accountId', 'plan', 'monthlyCents', 'status'],
  parts: ['name', 'sku', 'quantity', 'unitCents'],
  estimates: ['name', 'workorderId', 'amountCents', 'status'],
  invoices: ['name', 'accountId', 'amountCents', 'status'],
  payments: ['name', 'invoiceId', 'amountCents', 'reference'],
  providers: ['name', 'email', 'specialty', 'status'],
  maintenance: ['name', 'equipmentId', 'dueDate', 'status'],
  telemetry: ['name', 'equipmentId', 'metric', 'value'],
  alerts: ['name', 'equipmentId', 'status', 'description'],
  marketplace: ['name', 'priceCents', 'status'],
  training: ['name', 'description', 'status'],
  campaigns: ['name', 'locationId', 'status', 'budgetCents'],
  laundryorders: ['name', 'locationId', 'weightLb', 'status'],
  installations: ['name', 'equipmentId', 'status'],
  financing: ['name', 'accountId', 'status'],
  logistics: ['name', 'locationId', 'status'],
  development: ['name', 'locationId', 'status'],
};

export const LAUNDRY_PRO_TRANSITIONS = {
  new: ['scheduled', 'cancelled'],
  scheduled: ['dispatched', 'cancelled'],
  dispatched: ['in_progress', 'cancelled'],
  in_progress: ['waiting_parts', 'completed', 'cancelled'],
  waiting_parts: ['in_progress', 'cancelled'],
  completed: [],
  cancelled: [],
};

export function laundryProValidate(kind, data, old) {
  if (!LAUNDRY_PRO_MODULES[kind] || !data || typeof data !== 'object' || Array.isArray(data)) {
    throw Error('Invalid record');
  }
  const out = {};
  for (const k of LAUNDRY_PRO_MODULES[kind]) {
    if (data[k] !== undefined) {
      const v = data[k];
      if (k.endsWith('Cents') || k === 'quantity') {
        if (!Number.isSafeInteger(v) || v < 0) throw Error('Invalid ' + k);
      } else if (['value', 'weightLb'].includes(k)) {
        if (typeof v !== 'number' || !Number.isFinite(v)) throw Error('Invalid ' + k);
      } else if (typeof v !== 'string' || v.length > 4000) {
        throw Error('Invalid ' + k);
      }
      out[k] = v;
    }
  }
  if (!out.name?.trim()) throw Error('Name required');
  if (kind === 'workorders') {
    out.status ??= 'new';
    if (
      !Object.hasOwn(LAUNDRY_PRO_TRANSITIONS, out.status) ||
      (!old && out.status !== 'new') ||
      (old && old.status !== out.status && !LAUNDRY_PRO_TRANSITIONS[old.status]?.includes(out.status))
    ) {
      throw Error('Invalid work order transition');
    }
  }
  return out;
}

export function laundryProSensorAlert(metric, value) {
  return (metric === 'temperature_c' && value > 90) || (metric === 'vibration_mm_s' && value > 7)
    ? 'Review equipment reading'
    : null;
}

export const LAUNDRY_PRO_SENSOR_LABEL =
  'Thresholds are ILLUSTRATIVE — not validated safety limits. Telemetry records are manually entered / simulated, never live sensor data.';

// The source server's auto-alert record for an over-threshold reading.
export const LAUNDRY_PRO_ALERT_RECORD = {
  name: 'Sensor review',
  status: 'new',
  description: 'Illustrative threshold exceeded; technician review required',
};

// ─── Roadmap scope carried as records / labels ─────────────────────

// ROADMAP item 5: commercial service plans — PROPOSED, not adopted.
export const LAUNDRY_PRO_COMMERCIAL_PLANS = [
  { id: 'commercial-99', label: 'Commercial service plan — $99/mo', monthlyCents: 9900, pricingStatus: 'proposed' },
  { id: 'commercial-299', label: 'Commercial service plan — $299/mo', monthlyCents: 29900, pricingStatus: 'proposed' },
  { id: 'commercial-799-plus', label: 'Commercial service plan — $799+/mo', monthlyCents: 79900, pricingStatus: 'proposed' },
];

// Integrations with no contract or credentials in the packages:
// NOT_CONNECTED contract notes only — nothing here can send, charge
// or read from an external system.
export const LAUNDRY_PRO_INTEGRATIONS = [
  { id: 'stripe', label: 'Stripe hosted checkout + verified webhooks', status: 'NOT_CONNECTED' },
  { id: 'resend-twilio', label: 'Resend / Twilio notifications (consent + opt-out)', status: 'NOT_CONNECTED' },
  { id: 'maps-routing', label: 'Maps routing for pickup / delivery runs', status: 'NOT_CONNECTED' },
  { id: 'manufacturer-telemetry', label: 'Manufacturer-approved telemetry APIs', status: 'NOT_CONNECTED' },
  { id: 'portals-apps', label: 'Customer / provider portals and mobile apps', status: 'NOT_CONNECTED' },
];

// ─── Reference integrity (the source server's refs map) ────────────

const LAUNDRY_PRO_REFS = {
  accountId: 'accounts',
  locationId: 'locations',
  equipmentId: 'equipment',
  workorderId: 'workorders',
  invoiceId: 'invoices',
};

async function checkRefs(data) {
  for (const [key, target] of Object.entries(LAUNDRY_PRO_REFS)) {
    if (data[key]) {
      const found = await laundryRepo.getProRecord(data[key]);
      if (!found || found.kind !== target) {
        throw fail(400, 'INVALID_REFERENCE', 'Invalid reference ' + key);
      }
    }
  }
}

function validationError(error) {
  if (error?.status) return error;
  return fail(400, 'INVALID_RECORD', error.message || 'Invalid record');
}

// ─── Record operations ──────────────────────────────────────────────

export async function listLaundryProRecords(kind) {
  if (!LAUNDRY_PRO_MODULES[kind]) throw fail(404, 'NOT_FOUND', 'Not found');
  return laundryRepo.listProRecords(kind);
}

export async function getLaundryProRecord(kind, id) {
  if (!LAUNDRY_PRO_MODULES[kind]) throw fail(404, 'NOT_FOUND', 'Not found');
  const record = await laundryRepo.getProRecord(id);
  if (!record || record.kind !== kind) throw fail(404, 'NOT_FOUND', 'Not found');
  return record;
}

export async function createLaundryProRecord(kind, input, actorId = null) {
  if (!LAUNDRY_PRO_MODULES[kind]) throw fail(404, 'NOT_FOUND', 'Not found');
  let data;
  try {
    data = laundryProValidate(kind, input, null);
  } catch (error) {
    throw validationError(error);
  }
  await checkRefs(data);
  if (kind === 'telemetry' && laundryProSensorAlert(data.metric, data.value)) {
    const alertData = { ...LAUNDRY_PRO_ALERT_RECORD, equipmentId: data.equipmentId };
    // validate the auto-alert against the alerts schema too (the
    // source inserted it raw; here it must satisfy the same rules —
    // equipmentId is optional in the alerts field list).
    const cleanAlert = laundryProValidate('alerts', alertData, null);
    const { record, alert } = await laundryRepo.createProRecordWithAlert(kind, data, cleanAlert, actorId);
    return { ...record, autoAlert: alert };
  }
  return laundryRepo.createProRecord(kind, data, actorId);
}

export async function updateLaundryProRecord(kind, id, input, actorId = null) {
  if (!LAUNDRY_PRO_MODULES[kind]) throw fail(404, 'NOT_FOUND', 'Not found');
  const existing = await laundryRepo.getProRecord(id);
  if (!existing || existing.kind !== kind) throw fail(404, 'NOT_FOUND', 'Not found');
  const { id: _id, kind: _kind, created: _c, updated: _u, isDemo: _d, ...oldData } = existing;
  let data;
  try {
    data = laundryProValidate(kind, { ...oldData, ...input }, oldData);
  } catch (error) {
    throw validationError(error);
  }
  await checkRefs(data);
  return laundryRepo.updateProRecord(id, kind, data, actorId);
}

export async function laundryProDashboard() {
  const [accounts, equipment, workorders, invoices] = await Promise.all([
    laundryRepo.listProRecords('accounts'),
    laundryRepo.listProRecords('equipment'),
    laundryRepo.listProRecords('workorders'),
    laundryRepo.listProRecords('invoices'),
  ]);
  return {
    accounts: accounts.length,
    equipment: equipment.length,
    openJobs: workorders.filter((r) => !['completed', 'cancelled'].includes(r.status)).length,
    invoicedCents: invoices.reduce((sum, r) => sum + (r.amountCents || 0), 0),
    paymentsLabel: 'Payments are manual payment records only — never processed transactions.',
    sensorLabel: LAUNDRY_PRO_SENSOR_LABEL,
  };
}

export async function listLaundryProAudit() {
  return laundryRepo.listProAudit(200);
}

export function laundryProCatalog() {
  return {
    modules: LAUNDRY_PRO_MODULES,
    transitions: LAUNDRY_PRO_TRANSITIONS,
    commercialPlans: LAUNDRY_PRO_COMMERCIAL_PLANS,
    integrations: LAUNDRY_PRO_INTEGRATIONS,
    sensorLabel: LAUNDRY_PRO_SENSOR_LABEL,
  };
}
