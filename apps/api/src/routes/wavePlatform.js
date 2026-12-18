// ─── Wave Platform routes (PT-321 + PT-323 + PT-325) ────────────────
// PT-321 Customer Portal parity register, PT-323 Multi-Company
// foundation registry, and the PT-325 Desktop App Organization data
// feed. Per-route gate arrays ONLY — this router mounts at the shared
// /api/v1 prefix, so an unscoped router.use auth would wall every
// router mounted after it (house rule, 2026-11-17 incident).
//
// HONESTY RULES for this slice:
// - The parity register reports what REAL routes/surfaces in this
//   codebase do today — LIVE / PARTIAL / MISSING with the evidence
//   named. Nothing is upgraded on paper.
// - PT-323 tenant isolation is FOUNDATION-ONLY (see ISOLATION_NOTE):
//   the Company registry and Master oversight are live, and core
//   records carry companyId in the schema, but per-tenant branding
//   columns, per-tenant pricing/inventory/finance separation and
//   row-level enforcement on every route are NOT yet wired. The API
//   says so in every companies response — never claim isolation that
//   does not exist.
import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireRole } from '../middleware/auth.js';
import { ROLES, STAFF_ROLES } from '../config/security.js';
import { DATABASE_ENABLED, db } from '../db/client.js';
import { createId, store } from '../data/store.js';
import { estimateDecision, jobMoneyView, latestEstimate } from '../services/jobMoney.js';
import { stripeConfigured } from '../services/stripe.js';

const router = Router();
const staffGate = [authenticate, requireRole(...STAFF_ROLES)];
const masterGate = [authenticate, requireRole(ROLES.COMPANY_OWNER)];

export const TENANT_ISOLATION_NOTE = 'FOUNDATION-ONLY: the company registry and Master oversight are live, and core records (customers, bookings, invoices, payments, providers, users) carry companyId in the Prisma schema, so the summary counts below are scoped by companyId. Per-tenant isolation is NOT fully wired: the Company model has no branding, service-area or pricing columns yet, per-tenant pricing / inventory / financial separation does not exist, and row-level tenant enforcement is not applied on every route. Do not treat one company\u2019s data as sealed from another until that wiring lands and is proven.';

// Foundation registry metadata for the fields the Company model does
// not carry as columns yet (branding, service areas, pricing-config
// reference). Held alongside the Company record and returned merged;
// creating an entry never reprices anything — pricingConfigRef is a
// reference label only.
const companyRegistryMeta = new Map();

// ─── PT-321: Customer Portal parity register ────────────────────────
// Evidence strings name the real route file / surface verified in the
// codebase on 2026-12-10. `status` is computed where a live signal
// exists (payments configuration), otherwise it is the audited state.
function parityRegister() {
  const paymentsConfigured = (() => { try { return stripeConfigured(); } catch { return false; } })();
  return [
    { key: 'request-services', capability: 'Request services', status: 'LIVE',
      evidence: 'POST /bookings (routes/bookings.js, signed-in) plus the public booking surfaces /book and /schedule-service and the Appliance Connect customer portal (/appliance-connect, /customer-app).',
      gap: null },
    { key: 'schedule', capability: 'Schedule appointments', status: 'LIVE',
      evidence: 'Booking creation carries preferredWindow; staff scheduling rides POST /bookos/appointments and the PT-307 calendar (GET /ai-calendar/day, /ai-calendar/week) over the same booking records.',
      gap: null },
    { key: 'reschedule', capability: 'Reschedule appointments', status: 'PARTIAL',
      evidence: 'Staff reschedule is live: POST /bookos/appointments/:bookingId/reschedule (routes/bookos.js, staff-only).',
      gap: 'No customer self-serve reschedule inside the portal yet — a customer must contact the office and a Service Setter moves the appointment.' },
    { key: 'track-technician', capability: 'Track technician arrival', status: 'LIVE',
      evidence: 'GET /bookings/track/:reference (reference + phone match), GET /tracking/mine for signed-in customers, the /track page and Track My Tech live map (routes/tracking.js).',
      gap: null },
    { key: 'approve-estimates', capability: 'Approve estimates', status: 'LIVE',
      evidence: 'Token approval links: GET /estimate-approval and POST /estimate-approval/decide (routes/estimateApproval.js); staff-side decision at POST /bookos/bookings/:id/estimate/decision.',
      gap: null },
    { key: 'view-invoices', capability: 'View invoices', status: 'PARTIAL',
      evidence: 'Invoices are real records (Invoice model; job money view in services/jobMoney.js) and staff see them in Book OS (GET /bookos/bookings/:id/money). The new read-only customer receipts view (GET /wave-platform/my-receipts) now surfaces each customer\u2019s own invoice totals and balance due.',
      gap: 'No dedicated in-portal invoice list page in Appliance Connect yet — the data reaches the customer through the receipts view and payment links, not a portal invoice screen.' },
    { key: 'pay-bills', capability: 'Pay bills', status: 'PARTIAL',
      evidence: 'Checkout routes exist: POST /payments/diagnostic/checkout and POST /payments/invoice/checkout (routes/payments.js); GET /payments/status reports configuration honestly.',
      gap: paymentsConfigured
        ? 'Stripe reports configured on this deployment; card-on-file / autopay flows ride the same rails.'
        : 'Stripe is NOT_CONNECTED on this deployment (the Owner\u2019s bank step is still open), so checkouts answer 503 until it is connected. No payment was executed by this slice.' },
    { key: 'repair-history', capability: 'Repair history', status: 'LIVE',
      evidence: 'GET /connect/summary returns the signed-in customer\u2019s real service history (their bookings) with their appliance garage (routes/connect.js); also in GET /wave-platform/my-receipts.',
      gap: null },
    { key: 'download-receipts', capability: 'Download receipts', status: 'PARTIAL',
      evidence: 'Receipts are recorded on the job (POST /bookos/bookings/:id/receipts, staff) and derived by services/jobMoney.js jobReceipts(). NEW in this slice: GET /wave-platform/my-receipts/:bookingId/download returns the customer\u2019s own recorded receipts for a booking as a downloadable text receipt.',
      gap: 'Only receipts actually recorded on the job appear; online-payment receipts still ride the Stripe receipt email/flow — there is no PDF receipt generator.' },
    { key: 'view-warranties', capability: 'View warranties', status: 'PARTIAL',
      evidence: 'Appliance-level warranty state is computed in the Connect garage: warrantyExpiresAt / warrantyStatus on GET /connect/appliances (routes/connect.js care view). The published repair warranty term is 90 days parts and labor on the specific repair.',
      gap: 'No per-repair warranty certificate/list inside the portal yet — warranty visibility is per appliance in the garage, not per completed repair.' },
    { key: 'purchase-service-plans', capability: 'Purchase service plans', status: 'PARTIAL',
      evidence: 'Care plans are live records: GET /care/plans and POST /care/plans/checkout (routes/carePlans.js).',
      gap: 'Plan purchase rides the same Stripe gate as bill pay — until Stripe is connected the checkout cannot complete; plan browsing and account state are live.' },
    { key: 'submit-reviews', capability: 'Submit reviews', status: 'LIVE',
      evidence: 'POST /feedback (routes/feedback.js), Google reviews surfaces (routes/googleReviews.js, routes/topReviews.js) and the /reviews page.',
      gap: null },
    { key: 'contact-support', capability: 'Contact customer support', status: 'PARTIAL',
      evidence: 'Speedy chat on customer surfaces, booking messages (routes/bookingMessages.js) and the /contact-us page reach the office; staff work the inbox at /bookos/inbox.',
      gap: 'No dedicated support inbox inside the customer portal itself yet (the PT-321 gap named in the wave spec) — support contact rides chat, messages and the contact page.' },
  ];
}

router.get('/wave-platform/portal-parity', ...staffGate, (req, res) => {
  const capabilities = parityRegister();
  const counts = capabilities.reduce((acc, c) => { acc[c.status] = (acc[c.status] || 0) + 1; return acc; }, {});
  return res.json({
    data: {
      standard: 'PT-321 Customer Portal standard (Owner spec 2026-12-03)',
      surfaces: ['Appliance Connect web portal (/appliance-connect)', 'Customer app (/customer-app)', 'Service OS Portal (/portal)'],
      counts,
      capabilities,
      notes: 'Honest parity register built from real route/model evidence in this codebase. PARTIAL and MISSING entries name the gap; payment execution and outbound customer messaging stay gated on the Owner\u2019s steps and are never faked here.',
    },
  });
});

// ─── PT-325: Today's operations (live records only) ─────────────────
router.get('/wave-platform/ops-today', ...staffGate, (req, res) => {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
  const bookings = [...store.bookings.values()];
  const scheduledToday = bookings.filter((b) => {
    const d = b.appointment?.date || b.appointment?.appointmentDate || null;
    return d === today && !['CANCELLED', 'COMPLETED'].includes(b.status);
  }).length;
  const activeTechnicians = [...store.users.values()].filter((u) =>
    Array.isArray(u.roles) && u.active !== false
    && u.roles.some((r) => r === ROLES.TECHNICIAN || r === ROLES.PROVIDER_TECH)).length;
  const pendingEstimates = bookings.filter((b) => latestEstimate(b) && !estimateDecision(b)).length;
  const openInvoices = (store.invoices || []).filter((inv) => inv.status === 'DRAFT' || inv.status === 'SENT').length;
  return res.json({
    data: {
      date: today,
      timezone: 'America/New_York',
      scheduledJobsToday: scheduledToday,
      activeTechnicians,
      pendingEstimates,
      openInvoices,
      source: 'Live in-memory store hydrated from the database at boot (store.bookings / store.users / store.invoices). Counts are computed at read time — never seeded or illustrative (PT-325 rule).',
    },
  });
});

// ─── PT-321 small build: customer receipts (read-only) ──────────────
function myBookings(req) {
  const record = store.users.get(req.user.id) || {};
  const email = String(record.email || req.user.email || '').toLowerCase();
  const phoneDigits = String(record.phone || req.user.phone || '').replace(/\D/g, '').slice(-10);
  return [...store.bookings.values()].filter((b) => {
    const c = b.customer || {};
    if (c.userId && c.userId === req.user.id) return true;
    if (email && String(c.email || '').toLowerCase() === email) return true;
    if (phoneDigits && String(c.phone || '').replace(/\D/g, '').slice(-10) === phoneDigits) return true;
    return false;
  });
}

router.get('/wave-platform/my-receipts', authenticate, (req, res) => {
  const jobs = myBookings(req)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    .map((b) => {
      const money = jobMoneyView(b);
      return {
        bookingId: b.id,
        referenceCode: b.referenceCode || null,
        appliance: b.appliance || null,
        status: b.status,
        createdAt: b.createdAt,
        invoice: money.invoice ? { id: money.invoice.id, status: money.invoice.status, total: money.invoice.total } : null,
        receipts: money.receipts,
        balanceDueCents: money.payments.balanceDueCents,
        downloadPath: `/api/v1/wave-platform/my-receipts/${b.id}/download`,
      };
    });
  return res.json({ data: { jobs } });
});

router.get('/wave-platform/my-receipts/:bookingId/download', authenticate, (req, res) => {
  const booking = myBookings(req).find((b) => b.id === req.params.bookingId);
  if (!booking) return res.status(404).json({ error: 'Booking not found on your account' });
  const money = jobMoneyView(booking);
  const lines = [
    'Top Speed Appliance — Service Receipt',
    `Booking reference: ${booking.referenceCode || booking.id}`,
    `Appliance: ${booking.appliance || '—'}`,
    `Status: ${booking.status}`,
    `Date: ${booking.createdAt}`,
    '',
  ];
  if (money.invoice) lines.push(`Invoice: ${money.invoice.id} — status ${money.invoice.status} — total $${Number(money.invoice.total || 0).toFixed(2)}`);
  if (money.receipts.length) {
    lines.push('', 'Payments recorded on this job:');
    for (const r of money.receipts) lines.push(`- $${((r.amountCents || 0) / 100).toFixed(2)}${r.method ? ` via ${r.method}` : ''}${r.recordedAt ? ` on ${r.recordedAt}` : ''}`);
  } else {
    lines.push('', 'No payments have been recorded on this job yet.');
  }
  if (money.payments.balanceDueCents != null) lines.push('', `Balance due: $${(money.payments.balanceDueCents / 100).toFixed(2)}`);
  lines.push('', 'Repairs carry a 90-day parts and labor warranty on the specific repair.');
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="top-speed-receipt-${booking.referenceCode || booking.id}.txt"`);
  return res.send(lines.join('\n'));
});

// ─── PT-323: Multi-Company foundation (Master only) ─────────────────
const companyCreateSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/).optional(),
  type: z.enum(['PLATFORM_OWNER', 'NETWORK_BUSINESS', 'INDEPENDENT_PROVIDER', 'CUSTOMER_COMPANY']).optional(),
  branding: z.object({
    displayName: z.string().trim().max(160).optional(),
    primaryColor: z.string().trim().max(40).optional(),
    logoRef: z.string().trim().max(300).optional(),
  }).optional(),
  serviceAreas: z.array(z.string().trim().min(1).max(80)).max(200).optional(),
  pricingConfigRef: z.string().trim().max(120).optional().nullable(),
});

function companyView(company) {
  const meta = companyRegistryMeta.get(company.id) || {};
  return {
    id: company.id, name: company.name, slug: company.slug, type: company.type,
    isPlatformOwner: Boolean(company.isPlatformOwner),
    createdAt: company.createdAt, updatedAt: company.updatedAt,
    branding: meta.branding || null,
    serviceAreas: meta.serviceAreas || [],
    pricingConfigRef: meta.pricingConfigRef ?? null,
    isolation: 'FOUNDATION-ONLY',
  };
}

router.get('/wave-platform/companies', ...masterGate, async (req, res, next) => {
  try {
    let companies = [];
    if (DATABASE_ENABLED) {
      companies = await db().company.findMany({ orderBy: { createdAt: 'asc' } });
    }
    return res.json({ data: { companies: companies.map(companyView), tenantIsolation: TENANT_ISOLATION_NOTE } });
  } catch (error) { return next(error); }
});

router.post('/wave-platform/companies', ...masterGate, async (req, res, next) => {
  try {
    const parsed = companyCreateSchema.safeParse(req.body || {});
    if (!parsed.success) return res.status(400).json({ error: 'Invalid company', details: parsed.error.flatten() });
    const data = parsed.data;
    const slug = data.slug || data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    if (!DATABASE_ENABLED) {
      return res.status(503).json({ error: 'database_not_connected', hint: 'Company creation writes to the Company table and needs the database connected on this deployment.' });
    }
    const existing = await db().company.findUnique({ where: { slug } });
    if (existing) return res.status(409).json({ error: 'A company with that slug already exists' });
    const company = await db().company.create({
      data: { id: createId(), name: data.name, slug, type: data.type || 'NETWORK_BUSINESS', isPlatformOwner: false },
    });
    companyRegistryMeta.set(company.id, {
      branding: data.branding || null,
      serviceAreas: data.serviceAreas || [],
      pricingConfigRef: data.pricingConfigRef ?? null,
    });
    return res.status(201).json({ data: { company: companyView(company), tenantIsolation: TENANT_ISOLATION_NOTE } });
  } catch (error) { return next(error); }
});

router.get('/wave-platform/companies/:id/summary', ...masterGate, async (req, res, next) => {
  try {
    const { id } = req.params;
    let company = null;
    let counts = null;
    if (DATABASE_ENABLED) {
      const prisma = db();
      company = await prisma.company.findUnique({ where: { id } });
      if (!company) return res.status(404).json({ error: 'Company not found' });
      const [customers, bookings, invoices, payments, providers, users] = await Promise.all([
        prisma.customer.count({ where: { companyId: id } }),
        prisma.serviceRequest.count({ where: { companyId: id } }),
        prisma.invoice.count({ where: { companyId: id } }),
        prisma.payment.count({ where: { companyId: id } }),
        prisma.provider.count({ where: { companyId: id } }),
        prisma.user.count({ where: { companyId: id } }),
      ]);
      counts = { customers, bookings, invoices, payments, providers, users };
    } else {
      return res.status(503).json({ error: 'database_not_connected', hint: 'Company summaries read the Company table and need the database connected on this deployment.' });
    }
    return res.json({
      data: {
        company: companyView(company),
        counts,
        countsScope: 'Counts only — every count is filtered by companyId on records that carry it in the schema. No other company\u2019s record contents are returned.',
        tenantIsolation: TENANT_ISOLATION_NOTE,
      },
    });
  } catch (error) { return next(error); }
});

export default router;
