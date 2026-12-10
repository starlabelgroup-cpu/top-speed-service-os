// ─── Doorman Laundry service (PT-426, 2026-12-09) ──────────────────
// The Doorman Laundry package rebuilt into the Service OS as the
// service line of the Top Speed Laundromat — Commercial Division.
// The domain core is ported faithfully from the package's core.js:
//
//   prices: { self: 0, assist: 10, dropoff: 1.75, delivery: 2.25,
//             transport: 10 } (USD; flat for self/assist/transport,
//             per-pound with a minimum for dropoff/delivery)
//   quote(mode, pounds, rush): per-pound modes charge
//             max(minimum, pounds × rate) — $15 dropoff / $25 delivery
//             minimums — flat modes charge the flat rate; rush adds
//             $10; the result is integer cents. Pounds must be a
//             finite number 0..500 and the mode must exist.
//   paths:    the five per-mode status paths; canMove() allows only
//             the NEXT step on the path, plus cancellation from
//             'booked' — one step at a time, exactly as sourced.
//
// Standing honesty rules for this module:
//  - EVERY price is a PROPOSED test price (the source's own label) —
//    never presented as an adopted rate card. Machine costs are paid
//    separately to the partner laundromat and are never in a total.
//  - Rush is a REQUEST, not a guaranteed SLA.
//  - An order's paid flag is a MANUAL record only — no payment is
//    processed anywhere in this division, and no card details are
//    ever stored.
//  - The location report is cash collected minus entered expenses —
//    NOT audited profit (the source's own wording).
//  - Public tracking returns id / status / total / paid / mode only —
//    never personal information (the codex rule). The tracking id is
//    a private bearer reference; it is not published anywhere.
//  - Stations are published publicly ONLY when permission is
//    recorded for them (the source operating model).

import { laundryRepo } from '../db/laundryRepo.js';

function fail(status, code, message) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

// ─── Domain core — exact port of the package's core.js ─────────────

export const LAUNDRY_PRICES = { self: 0, assist: 10, dropoff: 1.75, delivery: 2.25, transport: 10 };

export const LAUNDRY_MODES = Object.keys(LAUNDRY_PRICES);

export function laundryQuote(mode, pounds, rush = false) {
  if (!(mode in LAUNDRY_PRICES) || !Number.isFinite(pounds) || pounds < 0 || pounds > 500) {
    throw Error('Invalid service or weight');
  }
  return Math.round(
    ((mode === 'dropoff' || mode === 'delivery'
      ? Math.max(mode === 'delivery' ? 25 : 15, pounds * LAUNDRY_PRICES[mode])
      : LAUNDRY_PRICES[mode]) +
      (rush ? 10 : 0)) *
      100,
  );
}

export const LAUNDRY_PATHS = {
  self: ['booked', 'arrived', 'completed'],
  assist: ['booked', 'arrived', 'assisting', 'completed'],
  dropoff: ['booked', 'received', 'washing', 'drying', 'folding', 'ready', 'completed'],
  delivery: ['booked', 'picked_up', 'received', 'washing', 'drying', 'folding', 'ready', 'out_for_delivery', 'completed'],
  transport: ['booked', 'picked_up', 'arrived', 'out_for_delivery', 'completed'],
};

export function laundryCanMove(mode, from, to) {
  const p = LAUNDRY_PATHS[mode];
  return !!p && ((to === 'cancelled' && from === 'booked') || (p.indexOf(from) >= 0 && p[p.indexOf(from) + 1] === to));
}

export const LAUNDRY_STAFF_ROLES = ['doorman', 'driver', 'manager'];

export const LAUNDRY_PRICE_LABEL =
  'PROPOSED test prices — not an adopted rate card. Machine costs are paid separately to the partner laundromat.';

// ─── Validation helpers (the source server's rules) ────────────────

function cleanText(value, max = 500) {
  if (typeof value !== 'string' || !value.trim() || value.length > max) {
    throw fail(400, 'INVALID_TEXT', 'Invalid text');
  }
  return value.trim();
}

// ─── Public surface ─────────────────────────────────────────────────

export async function listPublicLaundryLocations() {
  const locations = await laundryRepo.listLocations();
  return locations.map(({ id, name, address, partner }) => ({ id, name, address, partner }));
}

export async function listPublicLaundryStations() {
  const stations = await laundryRepo.listPermittedStations();
  return stations.map(({ id, locationId, name, address, starts, ends, van }) => ({
    id,
    locationId,
    name,
    address,
    starts,
    ends,
    van,
  }));
}

export async function bookLaundryOrder(input) {
  let total;
  try {
    total = laundryQuote(input.mode, Number(input.pounds), !!input.rush);
  } catch {
    throw fail(400, 'INVALID_SERVICE_OR_WEIGHT', 'Invalid service or weight');
  }
  const locationId = cleanText(input.location, 120);
  const location = await laundryRepo.getLocation(locationId);
  if (!location) throw fail(400, 'INVALID_LOCATION', 'Invalid location');
  const order = await laundryRepo.createOrder({
    locationId: location.id,
    customer: cleanText(input.customer),
    phone: cleanText(input.phone),
    address: input.address ? cleanText(input.address) : 'At laundromat',
    mode: input.mode,
    pounds: Number(input.pounds),
    rush: !!input.rush,
    notes: String(input.notes || '').slice(0, 1000),
    total,
    status: 'booked',
    assignedId: null,
    paid: false,
  });
  return { id: order.id, total: order.total, status: order.status };
}

export async function trackLaundryOrder(id) {
  const order = await laundryRepo.getOrder(id);
  if (!order) throw fail(404, 'NOT_FOUND', 'Not found');
  // Codex rule: public tracking carries NO personal information.
  return { id: order.id, status: order.status, total: order.total, paid: order.paid, mode: order.mode };
}

// ─── Staff operations ───────────────────────────────────────────────

export async function createLaundryLocation(input) {
  return laundryRepo.createLocation({
    name: cleanText(input.name),
    address: cleanText(input.address),
    partner: cleanText(input.partner),
  });
}

export async function createLaundryStaff(input) {
  if (!LAUNDRY_STAFF_ROLES.includes(input.role)) {
    throw fail(400, 'INVALID_ROLE', 'Invalid role');
  }
  const locationId = cleanText(input.location, 120);
  const location = await laundryRepo.getLocation(locationId);
  if (!location) throw fail(400, 'INVALID_LOCATION', 'Invalid location');
  return laundryRepo.createStaff({
    locationId: location.id,
    name: cleanText(input.name),
    role: input.role,
  });
}

export async function createLaundryStation(input) {
  const starts = Date.parse(input.starts);
  const ends = Date.parse(input.ends);
  if (!Number.isFinite(starts) || !Number.isFinite(ends) || ends <= starts) {
    throw fail(400, 'INVALID_SCHEDULE', 'Invalid schedule');
  }
  const locationId = cleanText(input.location, 120);
  const location = await laundryRepo.getLocation(locationId);
  if (!location) throw fail(400, 'INVALID_LOCATION', 'Invalid location');
  return laundryRepo.createStation({
    locationId: location.id,
    name: cleanText(input.name),
    address: cleanText(input.address),
    starts: new Date(starts),
    ends: new Date(ends),
    van: cleanText(input.van),
    permission: !!input.permission,
  });
}

export async function createLaundryExpense(input) {
  if (!Number.isInteger(input.cents) || input.cents <= 0) {
    throw fail(400, 'INVALID_EXPENSE', 'Invalid expense');
  }
  const locationId = cleanText(input.location, 120);
  const location = await laundryRepo.getLocation(locationId);
  if (!location) throw fail(400, 'INVALID_LOCATION', 'Invalid location');
  return laundryRepo.createExpense({
    locationId: location.id,
    category: cleanText(input.category),
    cents: input.cents,
  });
}

export async function updateLaundryOrder(id, input) {
  const order = await laundryRepo.getOrder(id);
  if (!order) throw fail(404, 'NOT_FOUND', 'Order missing');
  const patch = {};
  let eventStatus = null;
  if (input.status) {
    if (!laundryCanMove(order.mode, order.status, input.status)) {
      throw fail(400, 'INVALID_TRANSITION', 'Invalid transition');
    }
    patch.status = input.status;
    eventStatus = input.status;
  }
  if (input.assigned) {
    const staff = await laundryRepo.getStaff(input.assigned);
    if (!staff || staff.locationId !== order.locationId) {
      throw fail(400, 'STAFF_LOCATION_MISMATCH', 'Staff location mismatch');
    }
    patch.assignedId = staff.id;
  }
  if (typeof input.paid === 'boolean') {
    patch.paid = input.paid;
  }
  if (!Object.keys(patch).length) return order;
  return laundryRepo.updateOrder(id, patch, eventStatus);
}

export async function laundryReport() {
  const [locations, orders, expenses] = await Promise.all([
    laundryRepo.listLocations(),
    laundryRepo.listOrders(),
    laundryRepo.listExpenses(),
  ]);
  return locations.map((location) => {
    const own = orders.filter((o) => o.locationId === location.id);
    return {
      id: location.id,
      name: location.name,
      orders: own.length,
      collected: own.filter((o) => o.paid).reduce((sum, o) => sum + o.total, 0),
      expenses: expenses
        .filter((e) => e.locationId === location.id)
        .reduce((sum, e) => sum + e.cents, 0),
    };
  });
}

export async function laundryConsole() {
  const [locations, staff, stations, orders, expenses, report] = await Promise.all([
    laundryRepo.listLocations(),
    laundryRepo.listStaff(),
    laundryRepo.listStations(),
    laundryRepo.listOrders(),
    laundryRepo.listExpenses(),
    laundryReport(),
  ]);
  return {
    division: 'Top Speed Laundromat — Commercial Division',
    serviceLine: 'Doorman Laundry',
    prices: LAUNDRY_PRICES,
    priceLabel: LAUNDRY_PRICE_LABEL,
    paths: LAUNDRY_PATHS,
    locations,
    staff,
    stations,
    orders,
    expenses,
    report,
    reportLabel: 'Cash collected minus entered expenses — not audited profit.',
  };
}

export async function getLaundryOrderDetail(id) {
  const order = await laundryRepo.getOrder(id);
  if (!order) throw fail(404, 'NOT_FOUND', 'Order missing');
  const events = await laundryRepo.listOrderEvents(id);
  return { ...order, events };
}

export async function listLaundryOrders() {
  return laundryRepo.listOrders();
}
