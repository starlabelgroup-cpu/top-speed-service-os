import { Router } from 'express';
import { store } from '../data/store.js';
import { DATABASE_ENABLED, db } from '../db/client.js';
import { authenticate, requireCompany } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { paymentSummary } from '../db/paymentsRepo.js';
import { listConnections } from '../db/applianceConnectionsRepo.js';
import { listProperties, listRequests, listUnits } from '../db/pmPortfolioRepo.js';
import {
  estimateDecision,
  invoiceMoney,
  jobInvoice,
  jobReceipts,
  latestEstimate,
} from '../services/jobMoney.js';
import { photoReportOf } from '../services/tracking.js';

/**
 * Appliance X — the record system of the Appliance Intelligence
 * Network (Area 148), wired into the two doors it belongs to
 * (the Owner, 2026-12-17: "Integrate appliance x with appliance connect
 * and appliance connect pro").
 *
 * X is a VIEW over the one authority, never a second one: every
 * record below is folded live from Service OS / Book OS records —
 * the customer's garage (routes/connect.js), their bookings and the
 * job-money chain (services/jobMoney.js — estimate, decision,
 * invoice, receipts), the payment ledger (db/paymentsRepo.js), the
 * field diagnosis/warranty folds (routes/provider.js read models),
 * and the PM portfolio (db/pmPortfolioRepo.js). Nothing is copied
 * into an X store, nothing is written by these routes, and the
 * Intelligence console's own token-gated record scaffolding stays
 * exactly what it is — a separate operator surface this view links
 * to, never reads from.
 *
 * Doors stay separated by construction: /appliance-x/me answers any
 * signed-in account with ONLY its own records (the bookings.js
 * ownership linkage), and /appliance-x/portfolio answers ONLY
 * property-manager accounts (the Connect Pro gate, mirrored from
 * routes/pmPortfolio.js) with ONLY their own portfolio. A customer
 * token on the portfolio route gets the same honest 403 a homeowner
 * gets from the PM console; a PM's customer-door view shows the PM's
 * own household records and nothing about their tenants' jobs except
 * through the portfolio door they own.
 */
const router = Router();

const DAY_MS = 24 * 60 * 60 * 1000;
const digits10 = (value) => String(value || '').replace(/\D/g, '').slice(-10);

/* ------- shared folds (the same read models the other surfaces use) ------- */

/** Garage care — the identical derivation routes/connect.js serves. */
function careFor(a, now = Date.now()) {
  let warrantyStatus = 'UNKNOWN';
  let daysToWarrantyExpiry = null;
  if (a.warrantyExpiresAt) {
    daysToWarrantyExpiry = Math.ceil((new Date(a.warrantyExpiresAt).getTime() - now) / DAY_MS);
    warrantyStatus = daysToWarrantyExpiry < 0 ? 'EXPIRED' : daysToWarrantyExpiry <= 30 ? 'EXPIRING_SOON' : 'ACTIVE';
  }
  return {
    purchaseDate: a.purchaseDate || null,
    warrantyExpiresAt: a.warrantyExpiresAt || null,
    warrantyStatus,
    daysToWarrantyExpiry,
    recall: a.recallNote
      ? { note: a.recallNote, url: a.recallUrl || null, notedAt: a.recallNoteAt || null }
      : null,
  };
}

/** Booking ownership — the identical linkage routes/bookings.js uses. */
function bookingBelongsToUser(booking, user) {
  const record = store.users.get(user.id) || {};
  const email = String(record.email || user.email || '').toLowerCase();
  const phone = digits10(record.phone || user.phone || '');
  const c = booking.customer || {};
  if (c.userId && c.userId === user.id) return true;
  if (email && String(c.email || '').toLowerCase() === email) return true;
  if (phone && digits10(c.phone || booking.phone || '') === phone) return true;
  return false;
}

/** Latest recorded diagnosis — the routes/provider.js fold. */
function latestDiagnosis(booking) {
  let found = null;
  for (const event of booking.history || []) {
    if (event.type === 'DIAGNOSIS_RECORDED' && event.diagnosis) found = event.diagnosis;
  }
  return found;
}

/** Warranty coverage by appliance — the routes/provider.js fold. */
function jobWarranties(booking) {
  const diagnosis = latestDiagnosis(booking);
  const serial = diagnosis?.serial || null;
  return (store.warranties || [])
    .filter((w) => {
      if (w.serviceRequestId === booking.id) return true;
      return Boolean(serial && w.customerId && booking.customerId && w.customerId === booking.customerId && w.serial && w.serial === serial);
    })
    .slice()
    .reverse();
}

function jobWarrantyClaims(booking) {
  return (store.warrantyClaims || [])
    .filter((claim) => claim.serviceRequestId === booking.id)
    .slice()
    .reverse();
}

function jobStripePayments(booking) {
  return [...(store.payments?.values() || [])]
    .filter((payment) => payment.bookingId === booking.id)
    .map((payment) => ({
      id: payment.id,
      purpose: payment.purpose || 'DIAGNOSTIC',
      amountCents: payment.amountCents,
      currency: payment.currency || 'usd',
      status: payment.status || 'PENDING',
      paidAt: payment.paidAt ?? null,
    }));
}

/**
 * Top Speed's own warranty on a completed repair — the locked
 * 90-day parts & labor term, derived from the job's completion
 * timestamp and labelled as derived. It is a statement of the
 * business's standing term, never a stored record pretending to be
 * paperwork.
 */
function topSpeedWarranty(booking) {
  if (booking.status !== 'COMPLETED' || !booking.completedAt) return null;
  const start = new Date(booking.completedAt).getTime();
  if (!Number.isFinite(start)) return null;
  const expires = start + 90 * DAY_MS;
  return {
    provider: 'Top Speed Appliance',
    coverage: 'Parts & labor — 90-day warranty on this completed repair',
    basis: 'TOP_SPEED_90_DAY_WARRANTY',
    startsAt: booking.completedAt,
    expiresAt: new Date(expires).toISOString(),
    status: expires >= Date.now() ? 'ACTIVE' : 'EXPIRED',
  };
}

const pick = (obj, keys) => {
  if (!obj) return null;
  const out = {};
  for (const key of keys) if (obj[key] !== undefined) out[key] = obj[key];
  return out;
};

/** One job folded into its X record set. */
function jobRecord(booking, { forPortfolio = false } = {}) {
  const estimate = latestEstimate(booking);
  const money = invoiceMoney(booking);
  const invoice = jobInvoice(booking);
  const diagnosis = latestDiagnosis(booking);
  const media = photoReportOf(booking);
  return {
    referenceCode: booking.referenceCode || null,
    appliance: booking.appliance || null,
    issue: booking.issue || null,
    city: booking.city || null,
    status: booking.status || null,
    createdAt: booking.createdAt || null,
    completedAt: booking.completedAt || null,
    diagnostic: pick(diagnosis, ['applianceBrand', 'model', 'serial', 'symptoms', 'confirmedFault', 'recommendedRepair', 'readings']),
    estimate: estimate
      ? {
          ...pick(estimate, ['kind', 'version', 'laborCents', 'parts', 'partsSubtotalCents', 'taxCents', 'discountCents', 'diagnosticFeeCents', 'diagnosticCreditCents', 'totalCents', 'notes', 'createdAt']),
          decision: estimateDecision(booking)?.decision || null,
        }
      : null,
    parts: estimate?.parts || [],
    invoice: pick(invoice, ['id', 'status', 'subtotal', 'diagnosticFee', 'diagnosticCredit', 'total', 'currency', 'createdAt']),
    payments: {
      summary: paymentSummary(booking.id),
      receipts: jobReceipts(booking),
      cardPayments: jobStripePayments(booking),
      balanceDueCents: money.balanceDueCents,
    },
    warranty: {
      coverage: jobWarranties(booking).map((w) =>
        pick(w, ['provider', 'coverage', 'policyNumber', 'expiresAt', 'claimStatus', 'applianceType', 'brand', 'model', 'serial']),
      ),
      claims: jobWarrantyClaims(booking).map((c) =>
        pick(c, ['id', 'status', 'createdAt', 'updatedAt', 'reason', 'description', 'note']),
      ),
      topSpeed: topSpeedWarranty(booking),
    },
    // Photo counts only — the photos themselves open in Track My Tech,
    // the surface that already serves them.
    media: media ? { total: media.total, before: media.before.length, during: media.during.length, after: media.after.length } : null,
    ...(forPortfolio ? {} : { serviceAddress: booking.serviceAddress || booking.customer?.address || null }),
  };
}

/** The 25 X record types, each with its honest state for this viewer. */
function recordTypes(states) {
  const ALL = [
    'Customer', 'Household', 'Property', 'Equipment', 'Invoice', 'Estimate', 'Payment', 'Receipt',
    'Warranty', 'Service', 'Diagnostic', 'Parts', 'Documents', 'Media', 'Maintenance', 'Sensor',
    'Communication', 'Contracts', 'Membership', 'Claims', 'Recall', 'Transfer', 'Commercial',
    'Intelligence', 'Passport',
  ];
  return ALL.map((type) => ({ type, ...(states[type] || { state: 'none', count: 0 }) }));
}

/* ------------------------------ customer door ------------------------------ */

router.get('/appliance-x/me', authenticate, requireCompany, (req, res) => {
  const record = store.users.get(req.user.id) || {};
  const name =
    [record.firstName, record.lastName].filter(Boolean).join(' ').trim() ||
    record.name ||
    req.user.email ||
    'Top Speed customer';

  const myBookings = [...store.bookings.values()]
    .filter((b) => bookingBelongsToUser(b, req.user))
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));

  const jobs = myBookings.map((b) => jobRecord(b));
  const equipment = [...store.appliances.values()]
    .filter((a) => a.userId === req.user.id)
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))
    .map((a) => {
      const visits = myBookings.filter(
        (b) => String(b.appliance || '').trim().toLowerCase() === String(a.type || '').trim().toLowerCase(),
      );
      return {
        id: a.id,
        type: a.type,
        brand: a.brand || null,
        model: a.model || null,
        serial: a.serial || null,
        year: a.year ?? null,
        notes: a.notes || null,
        passport: {
          care: careFor(a),
          connections: listConnections(a.id),
          visitsForType: visits.length,
          lastServiceAt: visits.length ? visits[0].createdAt : null,
        },
      };
    });

  const counts = {
    equipment: equipment.length,
    jobs: jobs.length,
    estimates: jobs.filter((j) => j.estimate).length,
    invoices: jobs.filter((j) => j.invoice).length,
    receipts: jobs.reduce((n, j) => n + j.payments.receipts.length, 0),
    warranties: jobs.reduce((n, j) => n + j.warranty.coverage.length + (j.warranty.topSpeed ? 1 : 0), 0),
    claims: jobs.reduce((n, j) => n + j.warranty.claims.length, 0),
    recalls: equipment.filter((e) => e.passport.care.recall).length,
    media: jobs.reduce((n, j) => n + (j.media?.total || 0), 0),
  };
  const live = (count) => ({ state: 'records', count });
  const states = {
    Customer: live(1),
    Household: live(1),
    Property: { state: 'records', count: new Set(myBookings.map((b) => b.serviceAddress || b.customer?.address).filter(Boolean)).size },
    Equipment: live(counts.equipment),
    Invoice: live(counts.invoices),
    Estimate: live(counts.estimates),
    Payment: live(jobs.reduce((n, j) => n + j.payments.cardPayments.length + (j.payments.summary.diagnosticPaid ? 1 : 0), 0)),
    Receipt: live(counts.receipts),
    Warranty: live(counts.warranties),
    Service: live(counts.jobs),
    Diagnostic: live(jobs.filter((j) => j.diagnostic).length),
    Parts: live(jobs.reduce((n, j) => n + j.parts.length, 0)),
    Documents: { state: 'none', count: 0 },
    Media: live(counts.media),
    Maintenance: live(myBookings.filter((b) => b.status === 'COMPLETED').length),
    Sensor: { state: 'none', count: 0 },
    Communication: { state: 'none', count: 0 },
    Contracts: { state: 'none', count: 0 },
    Membership: { state: 'elsewhere', count: 0, surface: '/memberships' },
    Claims: live(counts.claims),
    Recall: live(counts.recalls),
    Transfer: { state: 'none', count: 0 },
    Commercial: { state: 'none', count: 0 },
    Intelligence: { state: 'elsewhere', count: 0, surface: '/appliance-intelligence/blueprint' },
    Passport: live(counts.equipment),
  };

  return res.json({
    data: {
      system: 'Appliance X',
      authority: 'Service OS / Book OS — X is the record view; the records themselves live in Service OS and are folded live for this view.',
      door: 'APPLIANCE_CONNECT',
      passport: {
        name,
        email: record.email || req.user.email || null,
        phone: record.phone || req.user.phone || null,
        memberSince: record.createdAt || null,
      },
      equipment,
      jobs,
      counts,
      recordTypes: recordTypes(states),
      links: {
        portal: '/app',
        garage: '/app',
        track: '/track',
        intelligenceConsole: '/appliance-intelligence',
        intelligenceRegistry: '/appliance-intelligence/blueprint',
      },
      empty: equipment.length === 0 && jobs.length === 0,
    },
  });
});

/* --------------------------- property-manager door --------------------------- */

// The Connect Pro gate, mirrored from routes/pmPortfolio.js: the PM's
// own account (signupAudience 'property-manager', pinned server-side
// at portal signup) plus the standing staff exception. Homeowner and
// plain customer accounts get the same honest 403 here as there.
async function userRecord(id) {
  if (DATABASE_ENABLED) {
    try { return await db().user.findUnique({ where: { id } }); } catch { return store.users.get(id) ?? null; }
  }
  return store.users.get(id) ?? null;
}

async function pmAccess(req, res, next) {
  const roles = req.user?.roles || [];
  if (roles.some((role) => STAFF_ROLES.includes(role))) {
    req.pmStaff = true;
    return next();
  }
  const record = (await userRecord(req.user.id)) || {};
  if (record.signupAudience === 'property-manager') return next();
  return res.status(403).json({
    error: 'This console is for property-manager accounts — sign in with the property-manager account you created on the Connect Pro web portal.',
    code: 'PM_ACCOUNT_REQUIRED',
  });
}

function scopeOwner(req) {
  if (req.pmStaff) {
    const named = req.query?.ownerId || req.body?.ownerId;
    if (named) return String(named);
  }
  return req.user.id;
}

router.get('/appliance-x/portfolio', authenticate, requireCompany, pmAccess, async (req, res) => {
  const ownerId = scopeOwner(req);
  const properties = await listProperties(ownerId);
  const requests = await listRequests(ownerId, {});

  const outProperties = [];
  const totals = { jobs: 0, invoicedCents: 0, paidCents: 0, balanceDueCents: 0, warrantiesActive: 0 };
  let passportCount = 0;

  for (const property of properties) {
    const units = await listUnits(property.id);
    const unitLabel = new Map(units.map((u) => [u.id, u.label]));
    const own = requests.filter((r) => r.propertyId === property.id);

    const jobs = [];
    for (const row of own) {
      if (!row.bookingId) continue;
      const booking = store.bookings.get(row.bookingId);
      if (!booking) continue;
      const view = jobRecord(booking, { forPortfolio: true });
      view.requestReference = row.reference || null;
      view.requestStatus = row.status || null;
      view.unitId = row.unitId || null;
      view.unitLabel = row.unitId ? unitLabel.get(row.unitId) || null : null;
      view.appliance = booking.appliance || row.appliance || null;
      jobs.push(view);
      totals.jobs += 1;
      const money = invoiceMoney(booking);
      totals.invoicedCents += money.invoiceTotalCents || 0;
      totals.paidCents += money.receiptsTotalCents || 0;
      totals.balanceDueCents += money.balanceDueCents || 0;
      if (view.warranty.topSpeed?.status === 'ACTIVE') totals.warrantiesActive += 1;
    }
    jobs.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));

    // Equipment passports per unit: the appliances actually serviced
    // at that unit, folded from the unit's own requests and jobs —
    // the PM portfolio has no separate equipment registry, and this
    // view invents none.
    const passports = [];
    for (const unit of units) {
      const unitRows = own.filter((r) => r.unitId === unit.id);
      const byAppliance = new Map();
      for (const row of unitRows) {
        const key = String(row.appliance || '').trim().toLowerCase();
        if (!key) continue;
        const entry = byAppliance.get(key) || { appliance: row.appliance, services: 0, lastServiceAt: null, lastStatus: null, warranty: null };
        entry.services += 1;
        const when = row.createdAt || null;
        if (when && (!entry.lastServiceAt || String(when) > String(entry.lastServiceAt))) {
          entry.lastServiceAt = when;
          entry.lastStatus = row.status || null;
        }
        if (row.bookingId) {
          const booking = store.bookings.get(row.bookingId);
          const w = booking ? topSpeedWarranty(booking) : null;
          if (w && (!entry.warranty || String(w.expiresAt) > String(entry.warranty.expiresAt))) entry.warranty = w;
        }
        byAppliance.set(key, entry);
      }
      const list = [...byAppliance.values()].sort((a, b) => String(b.lastServiceAt).localeCompare(String(a.lastServiceAt)));
      if (list.length) {
        passportCount += list.length;
        passports.push({ unitId: unit.id, unitLabel: unit.label, equipment: list });
      }
    }

    outProperties.push({
      id: property.id,
      name: property.name,
      address: property.address,
      city: property.city,
      zip: property.zip,
      units: units.map((u) => ({ id: u.id, label: u.label })),
      jobs,
      equipmentPassports: passports,
    });
  }

  const live = (count) => ({ state: 'records', count });
  const states = {
    Property: live(outProperties.length),
    Equipment: live(passportCount),
    Service: live(totals.jobs),
    Invoice: live(outProperties.reduce((n, p) => n + p.jobs.filter((j) => j.invoice).length, 0)),
    Estimate: live(outProperties.reduce((n, p) => n + p.jobs.filter((j) => j.estimate).length, 0)),
    Payment: live(outProperties.reduce((n, p) => n + p.jobs.reduce((m, j) => m + j.payments.receipts.length + j.payments.cardPayments.length, 0), 0)),
    Receipt: live(outProperties.reduce((n, p) => n + p.jobs.reduce((m, j) => m + j.payments.receipts.length, 0), 0)),
    Warranty: live(totals.warrantiesActive),
    Maintenance: live(outProperties.reduce((n, p) => n + p.jobs.filter((j) => j.completedAt).length, 0)),
    Diagnostic: live(outProperties.reduce((n, p) => n + p.jobs.filter((j) => j.diagnostic).length, 0)),
    Parts: live(outProperties.reduce((n, p) => n + p.jobs.reduce((m, j) => m + j.parts.length, 0), 0)),
    Customer: { state: 'none', count: 0 },
    Household: { state: 'none', count: 0 },
    Documents: { state: 'none', count: 0 },
    Media: live(outProperties.reduce((n, p) => n + p.jobs.reduce((m, j) => m + (j.media?.total || 0), 0), 0)),
    Sensor: { state: 'none', count: 0 },
    Communication: { state: 'none', count: 0 },
    Contracts: { state: 'none', count: 0 },
    Membership: { state: 'none', count: 0 },
    Claims: live(outProperties.reduce((n, p) => n + p.jobs.reduce((m, j) => m + j.warranty.claims.length, 0), 0)),
    Recall: { state: 'none', count: 0 },
    Transfer: { state: 'none', count: 0 },
    Commercial: { state: 'elsewhere', count: 0, surface: '/appliance-pro' },
    Intelligence: { state: 'elsewhere', count: 0, surface: '/appliance-intelligence/blueprint' },
    Passport: live(passportCount),
  };

  return res.json({
    data: {
      system: 'Appliance X',
      authority: 'Service OS / Book OS — X is the record view; the records themselves live in Service OS and are folded live for this view.',
      door: 'APPLIANCE_CONNECT_PRO',
      properties: outProperties,
      totals,
      recordTypes: recordTypes(states),
      links: {
        portal: '/connect-pro-app',
        statements: '/connect-pro-app',
        intelligenceConsole: '/appliance-intelligence',
        intelligenceRegistry: '/appliance-intelligence/blueprint',
      },
      empty: outProperties.length === 0,
    },
  });
});

export default router;
