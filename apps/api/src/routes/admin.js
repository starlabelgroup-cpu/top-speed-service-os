import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { MANAGER_ROLES } from '../config/security.js';
import { appendEvent, store } from '../data/store.js';
import { db, DATABASE_ENABLED } from '../db/client.js';
import {
  buildTrackingRegistry,
  ensureTrackingSeeds,
  normalizePhoneE164,
  surfaceLabel,
  SURFACE_LABELS,
} from '../services/trackingNumbers.js';
import {
  buildAdTrackingSummary,
  buildConversionRows,
  conversionRowsToCsv,
  API_UPLOAD_STATE,
  CONVERSION_TIMEZONE,
  EXPORT_MODE,
} from '../services/conversionExport.js';
import {
  createTrackingNumber,
  deleteTrackingNumber,
  updateTrackingNumber,
  findTrackingNumberById,
  findLiveByKindValue,
} from '../db/trackingNumbersRepo.js';

/**
 * Owner-only maintenance: remove the Pepper drill/test data created while
 * the platform was being built and verified (Nov 9–11), leaving every real
 * record untouched. Identification is positive-only — a record is removed
 * only when it matches a known drill marker — and Aldo Alay's real booking
 * is hard-excluded by reference, phone, and name, checked last.
 *
 * POST /admin/cleanup-test-data { dryRun: true }  → counts, deletes nothing
 * POST /admin/cleanup-test-data { dryRun: false } → deletes, returns counts
 * Executed for the launch reset on 2026-11-11 (drills + video drills removed, Aldo kept).
 */
const router = Router();
const ownerOnly = [authenticate, requireCompany, requireRole('COMPANY_OWNER', 'PLATFORM_ADMIN')];

const KEEP_REFS = new Set(['TS-BRWT9Y']);
const KEEP_PHONES = new Set(['9543255467']);
const KEEP_NAMES = new Set(['Aldo Alay']);
const DRILL_REFS = ['TS-AEVEQH', 'TS-2YZSC2', 'TS-KNDMC8', 'TS-G6Q63U', 'TS-NRP24A'];
const DRILL_CONN_REFS = ['TS-8VC98U'];

const digits = (v) => String(v || '').replace(/\D/g, '');
const isDrillEmail = (e) => /^pepper-.*@example\.com$/i.test(String(e || ''));

async function identify(prisma, extraRefs = []) {
  // --- users: every drill account is a pepper-*@example.com address ------
  const userRows = await prisma.user.findMany({ where: { email: { startsWith: 'pepper-' } } });
  const drillUsers = userRows.filter((u) => isDrillEmail(u.email));
  const drillUserIds = new Set(drillUsers.map((u) => u.id));
  const drillEmails = new Set(drillUsers.map((u) => String(u.email).toLowerCase()));
  const drillPhones = new Set(drillUsers.map((u) => digits(u.phone)).filter((p) => p.length >= 7));
  const drillNames = new Set(['Neighbor Test']);

  // --- customers: linked to a drill user, a drill contact detail, or a ---
  // --- Pepper/Neighbor test name. Maria Lopez is caught via her booking. -
  const customerRows = await prisma.customer.findMany();
  let drillCustomers = new Map();
  const customerMatches = (c) =>
    (c.userId && drillUserIds.has(c.userId)) ||
    (c.email && drillEmails.has(String(c.email).toLowerCase())) ||
    drillPhones.has(digits(c.phone)) ||
    digits(c.phone).startsWith('9545550') ||
    /^Pepper\b/.test(c.name || '') ||
    drillNames.has(c.name);
  for (const c of customerRows) if (customerMatches(c)) drillCustomers.set(c.id, c);

  // --- bookings: known drill references, drill customers, or the word ---
  // --- "drill" the test bookings carry in their issue text. --------------
  const bookingRows = await prisma.serviceRequest.findMany();
  const bookingMatches = (b, custIds) =>
    DRILL_REFS.includes(b.referenceCode) ||
    (b.customerId && custIds.has(b.customerId)) ||
    /drill/i.test(b.issue || '');
  let drillBookings = bookingRows.filter((b) => bookingMatches(b, new Set(drillCustomers.keys())));
  // Second pass: a drill booking's customer is a drill customer too.
  for (const b of drillBookings) {
    const c = customerRows.find((x) => x.id === b.customerId);
    if (c && !drillCustomers.has(c.id)) drillCustomers.set(c.id, c);
  }
  drillBookings = bookingRows.filter((b) => bookingMatches(b, new Set(drillCustomers.keys())));
  for (const b of drillBookings) {
    const c = customerRows.find((x) => x.id === b.customerId);
    if (c && !drillCustomers.has(c.id)) drillCustomers.set(c.id, c);
  }

  // --- owner-named references: bookings the owner explicitly lists for --
  // --- removal join the drill set here; the hard exclusions below still --
  // --- win, and the protected-booking abort still applies. ---------------
  if (extraRefs.length) {
    for (const b of bookingRows) {
      if (extraRefs.includes(b.referenceCode) && !drillBookings.includes(b)) drillBookings.push(b);
    }
    for (const b of drillBookings) {
      const c = customerRows.find((x) => x.id === b.customerId);
      if (c && !drillCustomers.has(c.id)) drillCustomers.set(c.id, c);
    }
  }

  // --- HARD EXCLUSIONS (applied last, they always win) -------------------
  for (const [id, c] of [...drillCustomers]) {
    if (KEEP_PHONES.has(digits(c.phone)) || KEEP_NAMES.has(c.name)) drillCustomers.delete(id);
  }
  drillBookings = drillBookings.filter((b) => {
    if (KEEP_REFS.has(b.referenceCode)) return false;
    const c = customerRows.find((x) => x.id === b.customerId);
    if (c && (KEEP_PHONES.has(digits(c.phone)) || KEEP_NAMES.has(c.name))) return false;
    return drillCustomers.has(b.customerId) || DRILL_REFS.includes(b.referenceCode) || extraRefs.includes(b.referenceCode) || /drill/i.test(b.issue || '');
  });
  // Bookings whose customer was excluded for safety stay, and their
  // customers stay too.
  const keptBookingCustomerIds = new Set(
    bookingRows.filter((b) => !drillBookings.includes(b)).map((b) => b.customerId)
  );
  for (const id of [...drillCustomers.keys()]) {
    if (keptBookingCustomerIds.has(id)) drillCustomers.delete(id);
  }

  const bookingIds = new Set(drillBookings.map((b) => b.id));
  const customerIds = new Set(drillCustomers.keys());
  const keptBooking = bookingRows.find((b) => KEEP_REFS.has(b.referenceCode)) || null;
  if (keptBooking && bookingIds.has(keptBooking.id)) {
    throw new Error('Safety check failed: the protected booking was marked for removal. Aborting.');
  }

  // --- everything that hangs off the drill set ---------------------------
  const assignmentRows = await prisma.dispatchAssignment.findMany({ where: { serviceRequestId: { in: [...bookingIds] } } });
  const invoiceRows = await prisma.invoice.findMany({
    where: { OR: [{ serviceRequestId: { in: [...bookingIds] } }, { customerId: { in: [...customerIds] } }] },
  });
  const referralRows = await prisma.referral.findMany({
    where: {
      OR: [
        { customerId: { in: [...customerIds] } },
        { issuedFromBookingId: { in: [...bookingIds] } },
        { issuedFromReferenceCode: { in: DRILL_REFS } },
      ],
    },
  });
  const videoRows = await prisma.videoConsultRequest.findMany();
  const drillVideos = videoRows.filter(
    (v) =>
      drillPhones.has(digits(v.phone)) ||
      digits(v.phone).startsWith('555010') ||
      DRILL_REFS.includes(v.bookingReference) ||
      /^Pepper\b/.test(v.customerName || '') ||
      /drill|smoke test/i.test(v.customerName || '') ||
      /drill|smoke test/i.test(v.note || '')
  );
  const connectionRows = await prisma.connection.findMany();
  const drillConnections = connectionRows.filter(
    (c) =>
      DRILL_CONN_REFS.includes(c.reference) ||
      (c.email && drillEmails.has(String(c.email).toLowerCase())) ||
      drillPhones.has(digits(c.phone)) ||
      digits(c.phone).startsWith('9545550') ||
      /^Pepper\b/.test(c.name || '') ||
      drillNames.has(c.name) ||
      /drill/i.test(c.message || '')
  );
  const applianceRows = await prisma.customerAppliance.findMany({ where: { userId: { in: [...drillUserIds] } } });

  // Outbox rows are matched in the store (their payloads carry the drill
  // references), plus anything addressed to a drill contact directly.
  const markers = [...drillEmails, ...drillPhones, ...DRILL_REFS, ...bookingIds, ...customerIds];
  const outboxIds = new Set();
  for (const entry of store.notificationOutbox) {
    const blob = JSON.stringify(entry || {});
    if (markers.some((m) => m && blob.includes(m))) outboxIds.add(entry.id);
  }
  const outboxByRecipient = await prisma.notificationOutbox.findMany({
    where: { to: { in: [...drillEmails, ...[...drillPhones]] } },
    select: { id: true },
  });
  for (const r of outboxByRecipient) outboxIds.add(r.id);
  for (const entry of store.notificationOutbox) {
    if (KEEP_REFS.has(entry?.payload?.referenceCode) || KEEP_PHONES.has(digits(entry?.to))) outboxIds.delete(entry.id);
  }

  return {
    drillUsers, drillUserIds, drillEmails, drillPhones,
    drillCustomers, drillBookings, bookingIds, customerIds,
    assignmentRows, invoiceRows, referralRows, drillVideos, drillConnections, applianceRows,
    outboxIds, markers,
    keptBooking,
  };
}

function sweepStore(plan) {
  const { drillUserIds, drillEmails, drillPhones, bookingIds, customerIds, markers } = plan;
  const hasMarker = (v) => {
    const blob = JSON.stringify(v || {});
    if ([...KEEP_REFS].some((r) => blob.includes(r)) || [...KEEP_PHONES].some((p) => blob.includes(p))) return false;
    return markers.some((m) => m && blob.includes(m));
  };
  for (const id of drillUserIds) store.users.delete(id);
  for (const id of customerIds) store.customers.delete(id);
  for (const id of bookingIds) store.bookings.delete(id);
  for (const [id, a] of [...store.dispatchAssignments]) if (bookingIds.has(a.bookingId)) store.dispatchAssignments.delete(id);
  for (const [id, p] of [...store.payments]) if (bookingIds.has(p.bookingId)) store.payments.delete(id);
  for (const [id, r] of [...store.referrals]) {
    if (customerIds.has(r.customerId) || bookingIds.has(r.issuedFromBookingId) || DRILL_REFS.includes(r.issuedFromReferenceCode)) store.referrals.delete(id);
  }
  for (const [id, v] of [...store.videoRequests]) {
    if (drillPhones.has(digits(v.phone)) || DRILL_REFS.includes(v.bookingReference) || /^Pepper\b/.test(v.customerName || '')) store.videoRequests.delete(id);
  }
  for (const [id, a] of [...store.appliances]) if (drillUserIds.has(a.userId)) store.appliances.delete(id);
  for (const map of [store.providerApplications, store.pmLeads, store.commercialAccounts, store.commercialFacilities, store.commercialEquipment, store.commercialWorkOrders]) {
    if (map instanceof Map) for (const [id, v] of [...map]) if (hasMarker(v)) map.delete(id);
  }
  store.connections = store.connections.filter((c) => !plan.drillConnections.some((d) => d.reference === c.reference) && !hasMarker(c));
  store.notificationOutbox = store.notificationOutbox.filter((e) => !plan.outboxIds.has(e.id));
  store.events = store.events.filter((e) => !hasMarker(e));
}

router.post('/admin/cleanup-test-data', ...ownerOnly, async (req, res) => {
  if (!DATABASE_ENABLED) return res.status(503).json({ error: 'Database is not connected, so there is nothing to clean.' });
  const dryRun = req.body?.dryRun !== false;
  const rawRefs = Array.isArray(req.body?.refs) ? req.body.refs : [];
  const extraRefs = [...new Set(rawRefs.map((r) => String(r || '').trim().toUpperCase()).filter((r) => /^TS-[A-Z0-9]{6}$/.test(r) && !KEEP_REFS.has(r)))].slice(0, 50);
  const prisma = db();
  try {
    const plan = await identify(prisma, extraRefs);
    const removed = {
      users: plan.drillUsers.length,
      customers: plan.drillCustomers.size,
      bookings: plan.drillBookings.length,
      assignments: plan.assignmentRows.length,
      invoices: plan.invoiceRows.length,
      referrals: plan.referralRows.length,
      videoRequests: plan.drillVideos.length,
      connections: plan.drillConnections.length,
      appliances: plan.applianceRows.length,
      outbox: plan.outboxIds.size,
    };
    const kept = { reference: 'TS-BRWT9Y', present: Boolean(plan.keptBooking) };
    if (dryRun) {
      return res.json({
        ok: true, dryRun: true, removed, kept, requestedRefs: extraRefs,
        bookingReferences: plan.drillBookings.map((b) => b.referenceCode).filter(Boolean),
      });
    }
    const bookingIds = [...plan.bookingIds];
    const customerIds = [...plan.customerIds];
    await prisma.$transaction([
      prisma.invoice.deleteMany({ where: { id: { in: plan.invoiceRows.map((r) => r.id) } } }),
      prisma.dispatchAssignment.deleteMany({ where: { id: { in: plan.assignmentRows.map((r) => r.id) } } }),
      prisma.referral.deleteMany({ where: { id: { in: plan.referralRows.map((r) => r.id) } } }),
      prisma.videoConsultRequest.deleteMany({ where: { id: { in: plan.drillVideos.map((r) => r.id) } } }),
      prisma.connection.deleteMany({ where: { id: { in: plan.drillConnections.map((r) => r.id) } } }),
      prisma.customerAppliance.deleteMany({ where: { id: { in: plan.applianceRows.map((r) => r.id) } } }),
      prisma.notificationOutbox.deleteMany({ where: { id: { in: [...plan.outboxIds] } } }),
      prisma.serviceRequest.deleteMany({ where: { id: { in: bookingIds } } }),
      prisma.customer.deleteMany({ where: { id: { in: customerIds } } }),
      prisma.user.deleteMany({ where: { id: { in: [...plan.drillUserIds] } } }),
    ]);
    sweepStore(plan);
    const remaining = await prisma.serviceRequest.count();
    return res.json({ ok: true, dryRun: false, removed, kept, requestedRefs: extraRefs, remainingBookings: remaining });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Cleanup failed' });
  }
});


/**
 * Unified owner-delete helpers (2026-11-19): one public intake can
 * live in TWO tables at once. A lead-type connection (commercial
 * request, service request, PM request…) ALSO mints a lead booking in
 * the Service Setters queue (services/leadBookings.js) — under its OWN
 * referenceCode, linked back to the connection by the BOOKING_CREATED
 * history entry the booking persists. Deleting only one half left the
 * other rendering in Book OS / CRM, so both admin delete routes now
 * resolve and remove the WHOLE intake from either reference: the
 * booking's queue reference or the connection's intake reference.
 */

// The connection reference a booking was born from, when it is a lead
// booking: live bookings carry it on booking.lead; persisted rows
// carry it in the BOOKING_CREATED history entry (a JSON column).
function leadConnectionReferenceOf(booking) {
  if (!booking) return null;
  if (booking.lead?.connectionReference) return booking.lead.connectionReference;
  const created = (Array.isArray(booking.history) ? booking.history : []).find(
    (h) => (h?.type || h?.event) === 'BOOKING_CREATED' && h?.connectionReference,
  );
  return created?.connectionReference || null;
}

// Every queued notification tied to ANY of the given references or
// booking ids — the blob match covers the event-key/subject forms,
// the payload fields cover the structured forms.
function collectDeleteOutboxIds(references, bookingIds) {
  const refs = [...new Set((references || []).filter(Boolean))];
  const ids = new Set();
  for (const entry of store.notificationOutbox) {
    const blob = JSON.stringify(entry || {});
    if (refs.some((r) => blob.includes(r))) { ids.add(entry.id); continue; }
    if (entry?.payload?.reference && refs.includes(entry.payload.reference)) ids.add(entry.id);
    if (entry?.payload?.bookingId && bookingIds.includes(entry.payload.bookingId)) ids.add(entry.id);
  }
  return ids;
}

// The booking half of an intake known by its connection reference:
// scan the persisted booking history for the lead link.
async function findLeadBookingByConnectionReference(prisma, connectionReference) {
  const rows = await prisma.serviceRequest.findMany({ select: { id: true, history: true } });
  const hit = rows.find((row) => leadConnectionReferenceOf(row) === connectionReference);
  return hit ? prisma.serviceRequest.findUnique({ where: { id: hit.id } }) : null;
}

// Resolve BOTH halves of the intake a reference names — the booking
// and/or connection carrying that exact reference, plus the partner
// half joined by the lead link — and delete them in one transaction:
// the booking with its invoices, issued referral and sole-booking
// customer (exactly the historical bookings-delete set), the
// connection row(s), and every queued notification tied to either
// reference. Returns null when the reference exists in neither table.
async function deleteIntakeByReference(prisma, reference) {
  let booking = await prisma.serviceRequest.findUnique({ where: { referenceCode: reference } });
  const connectionsById = new Map();
  const sameRefConnection = await prisma.connection.findUnique({ where: { reference } });
  if (sameRefConnection) connectionsById.set(sameRefConnection.id, sameRefConnection);
  if (booking) {
    const leadRef = leadConnectionReferenceOf(booking);
    if (leadRef && leadRef !== reference) {
      const linked = await prisma.connection.findUnique({ where: { reference: leadRef } });
      if (linked) connectionsById.set(linked.id, linked);
    }
  }
  if (!booking && sameRefConnection) {
    booking = await findLeadBookingByConnectionReference(prisma, sameRefConnection.reference);
  }
  const connections = [...connectionsById.values()];
  if (!booking && connections.length === 0) return null;

  let customer = null;
  let dropCustomer = false;
  let invoiceRows = [];
  let referralRows = [];
  if (booking) {
    customer = await prisma.customer.findUnique({ where: { id: booking.customerId } });
    const siblings = await prisma.serviceRequest.count({ where: { customerId: booking.customerId, id: { not: booking.id } } });
    dropCustomer = Boolean(customer && siblings === 0);
    invoiceRows = await prisma.invoice.findMany({ where: { serviceRequestId: booking.id }, select: { id: true } });
    referralRows = await prisma.referral.findMany({ where: { issuedFromBookingId: booking.id }, select: { id: true } });
  }
  const outboxIds = collectDeleteOutboxIds(
    [reference, booking?.referenceCode, ...connections.map((c) => c.reference)],
    booking ? [booking.id] : [],
  );

  const ops = [];
  if (booking) {
    ops.push(prisma.invoice.deleteMany({ where: { id: { in: invoiceRows.map((r) => r.id) } } }));
    ops.push(prisma.referral.deleteMany({ where: { id: { in: referralRows.map((r) => r.id) } } }));
  }
  ops.push(prisma.notificationOutbox.deleteMany({ where: { id: { in: [...outboxIds] } } }));
  for (const connection of connections) ops.push(prisma.connection.delete({ where: { id: connection.id } }));
  if (booking) ops.push(prisma.serviceRequest.delete({ where: { id: booking.id } }));
  if (dropCustomer) ops.push(prisma.customer.delete({ where: { id: customer.id } }));
  await prisma.$transaction(ops);

  if (booking) {
    store.bookings.delete(booking.id);
    for (const [id, a] of [...store.dispatchAssignments]) if (a.bookingId === booking.id) store.dispatchAssignments.delete(id);
    for (const [id, pay] of [...store.payments]) if (pay.bookingId === booking.id) store.payments.delete(id);
    for (const [id, r] of [...store.referrals]) if (r.issuedFromBookingId === booking.id) store.referrals.delete(id);
    for (const [hash, t] of [...store.trackingTokens]) if (t.bookingId === booking.id) store.trackingTokens.delete(hash);
    if (dropCustomer) store.customers.delete(customer.id);
  }
  if (connections.length) {
    const goneIds = new Set(connections.map((c) => c.id));
    const goneRefs = new Set(connections.map((c) => c.reference));
    store.connections = store.connections.filter((c) => !goneIds.has(c.id) && !goneRefs.has(c.reference));
  }
  store.notificationOutbox = store.notificationOutbox.filter((e) => !outboxIds.has(e.id));

  return {
    reference,
    bookings: booking ? 1 : 0,
    connections: connections.length,
    invoices: invoiceRows.length,
    referrals: referralRows.length,
    outbox: outboxIds.size,
    customer: dropCustomer ? 1 : 0,
  };
}

/**
 * Owner-only: permanently delete ONE booking by reference (a bogus or
 * mis-entered record, or one the owner says is not a real customer), with
 * its assignments, invoices, issued referral and queued notifications.
 * The customer record is removed too when this was their only booking.
 * When the booking is the lead half of a public intake, the connection
 * half is removed with it — and a connection reference resolves the
 * whole intake too (see deleteIntakeByReference).
 * POST /admin/bookings/delete { reference }
 */
router.post('/admin/bookings/delete', ...ownerOnly, async (req, res) => {
  if (!DATABASE_ENABLED) return res.status(503).json({ error: 'Database is not connected.' });
  const reference = String(req.body?.reference || '').trim();
  if (!reference) return res.status(400).json({ error: 'A booking reference is required' });
  const prisma = db();
  try {
    const deleted = await deleteIntakeByReference(prisma, reference);
    if (!deleted) return res.status(404).json({ error: 'No booking found with that reference' });
    const remaining = await prisma.serviceRequest.count();
    return res.json({ ok: true, deleted, remainingBookings: remaining });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Delete failed' });
  }
});


/**
 * Owner-only: permanently delete ONE connection record by reference (a
 * bogus or mis-entered public intake — a commercial request, provider
 * application, PM walkthrough — or one the owner says is not real),
 * with its queued notifications. When the intake also minted a lead
 * booking, that half is removed with it — and a booking reference
 * resolves the whole intake too (see deleteIntakeByReference). One
 * record per call, exact reference only; there is deliberately no
 * bulk or pattern delete here.
 * POST /admin/connections/delete { reference }
 */
router.post('/admin/connections/delete', ...ownerOnly, async (req, res) => {
  if (!DATABASE_ENABLED) return res.status(503).json({ error: 'Database is not connected.' });
  const reference = String(req.body?.reference || '').trim();
  if (!reference) return res.status(400).json({ error: 'A connection reference is required' });
  const prisma = db();
  try {
    const deleted = await deleteIntakeByReference(prisma, reference);
    if (!deleted) return res.status(404).json({ error: 'No connection found with that reference' });
    const remaining = await prisma.connection.count();
    return res.json({ ok: true, deleted, remainingConnections: remaining });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Delete failed' });
  }
});

/**
 * Satellite Website Tracking Number System (2026-11-19) — the
 * registry behind the ApplianceMan "Tracking Numbers" panel.
 * Manager-gated (the panel itself is a manager surface). RETIRED
 * remains the normal end state for a number leaving service; since
 * 2026-11-23 (the Owner's directive: delete options for everything in
 * the master workstation) the owner may also delete a registry row
 * outright — the contact log is history and survives, unattributed.
 * Nothing here touches accounts (Rule Zero).
 *
 * GET  /admin/tracking-numbers             registry + 28-day activity
 * POST /admin/tracking-numbers             register a number/mailbox
 * POST /admin/tracking-numbers/:id         update (surface/status/label/…)
 * POST /admin/tracking-numbers/:id/delete  owner-only row delete
 */
const managerOnly = [authenticate, requireCompany, requireRole(...MANAGER_ROLES)];

const TRACKING_KINDS = ['PHONE', 'EMAIL'];
const TRACKING_CHANNELS = ['VOICE', 'SMS', 'EMAIL'];
const TRACKING_STATUSES = ['ACTIVE', 'PLANNED', 'RETIRED'];
const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function cleanChannels(input, kind) {
  if (input === undefined) return kind === 'EMAIL' ? ['EMAIL'] : ['VOICE', 'SMS'];
  if (!Array.isArray(input)) return null;
  const channels = [...new Set(input.map((c) => String(c || '').toUpperCase()))];
  return channels.every((c) => TRACKING_CHANNELS.includes(c)) ? channels : null;
}

function cleanValue(kind, raw) {
  if (raw === undefined || raw === null || String(raw).trim() === '') return { value: null };
  if (kind === 'PHONE') {
    const e164 = normalizePhoneE164(raw);
    return e164 ? { value: e164 } : { error: 'Phone numbers must be a valid US number (10 digits, or +1 followed by 10 digits).' };
  }
  const email = String(raw).trim().toLowerCase();
  return EMAIL_SHAPE.test(email) ? { value: email } : { error: 'That does not look like an email address.' };
}

function cleanSurfaceKey(raw) {
  const key = String(raw || '').trim();
  return Object.prototype.hasOwnProperty.call(SURFACE_LABELS, key) ? key : null;
}

router.get('/admin/tracking-numbers', ...managerOnly, async (req, res) => {
  try {
    const registry = await buildTrackingRegistry(store.bookings, store.connections);
    return res.json({ ok: true, data: registry });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Tracking registry failed to load' });
  }
});

router.post('/admin/tracking-numbers', ...managerOnly, async (req, res) => {
  const kind = String(req.body?.kind || '').toUpperCase();
  if (!TRACKING_KINDS.includes(kind)) return res.status(400).json({ error: 'kind must be PHONE or EMAIL' });
  const surfaceKey = cleanSurfaceKey(req.body?.surfaceKey);
  if (!surfaceKey) return res.status(400).json({ error: 'surfaceKey must be a known surface' });
  const label = String(req.body?.label || '').trim();
  if (!label) return res.status(400).json({ error: 'A label is required' });
  const channels = cleanChannels(req.body?.channels, kind);
  if (!channels) return res.status(400).json({ error: 'channels must be a subset of VOICE, SMS, EMAIL' });
  const { value, error } = cleanValue(kind, req.body?.value);
  if (error) return res.status(400).json({ error });
  const status = req.body?.status !== undefined ? String(req.body.status).toUpperCase() : value ? 'ACTIVE' : 'PLANNED';
  if (!TRACKING_STATUSES.includes(status)) return res.status(400).json({ error: 'status must be ACTIVE, PLANNED or RETIRED' });
  if (status === 'ACTIVE' && !value) return res.status(400).json({ error: 'An ACTIVE row needs a value — register the number or address first, or leave the row PLANNED.' });
  try {
    await ensureTrackingSeeds();
    if (value) {
      const clash = await findLiveByKindValue(kind, value);
      if (clash) return res.status(409).json({ error: 'That value is already registered', data: clash });
    }
    const row = await createTrackingNumber({
      kind,
      value,
      label,
      surfaceKey,
      channels,
      status,
      shared: !!req.body?.shared,
      notes: req.body?.notes !== undefined ? String(req.body.notes || '').trim() || null : null,
      seedKey: null,
    });
    return res.status(201).json({ ok: true, data: { ...row, surfaceLabel: surfaceLabel(row.surfaceKey) } });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Register failed' });
  }
});

router.post('/admin/tracking-numbers/:id', ...managerOnly, async (req, res) => {
  const id = String(req.params.id || '');
  try {
    await ensureTrackingSeeds();
    const existing = await findTrackingNumberById(id);
    if (!existing) return res.status(404).json({ error: 'No tracking row with that id' });
    const patch = {};
    if (req.body?.surfaceKey !== undefined) {
      const surfaceKey = cleanSurfaceKey(req.body.surfaceKey);
      if (!surfaceKey) return res.status(400).json({ error: 'surfaceKey must be a known surface' });
      patch.surfaceKey = surfaceKey;
    }
    if (req.body?.label !== undefined) {
      const label = String(req.body.label || '').trim();
      if (!label) return res.status(400).json({ error: 'A label cannot be empty' });
      patch.label = label;
    }
    if (req.body?.channels !== undefined) {
      const channels = cleanChannels(req.body.channels, existing.kind);
      if (!channels) return res.status(400).json({ error: 'channels must be a subset of VOICE, SMS, EMAIL' });
      patch.channels = channels;
    }
    if (req.body?.shared !== undefined) patch.shared = !!req.body.shared;
    if (req.body?.notes !== undefined) patch.notes = String(req.body.notes || '').trim() || null;
    if (req.body?.value !== undefined) {
      const { value, error } = cleanValue(existing.kind, req.body.value);
      if (error) return res.status(400).json({ error });
      patch.value = value;
    }
    if (req.body?.status !== undefined) {
      const status = String(req.body.status).toUpperCase();
      if (!TRACKING_STATUSES.includes(status)) return res.status(400).json({ error: 'status must be ACTIVE, PLANNED or RETIRED' });
      patch.status = status;
    }
    const nextValue = patch.value !== undefined ? patch.value : existing.value;
    const nextStatus = patch.status !== undefined ? patch.status : existing.status;
    if (nextStatus === 'ACTIVE' && !nextValue) {
      return res.status(400).json({ error: 'An ACTIVE row needs a value — add the number or address, or keep the row PLANNED.' });
    }
    if (patch.value) {
      const clash = await findLiveByKindValue(existing.kind, patch.value);
      if (clash && clash.id !== existing.id) return res.status(409).json({ error: 'That value is already registered', data: clash });
    }
    const row = await updateTrackingNumber(id, patch);
    if (!row) return res.status(404).json({ error: 'No tracking row with that id' });
    return res.json({ ok: true, data: { ...row, surfaceLabel: surfaceLabel(row.surfaceKey) } });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Update failed' });
  }
});

router.post('/admin/tracking-numbers/:id/delete', ...ownerOnly, async (req, res) => {
  const id = String(req.params.id || '');
  try {
    await ensureTrackingSeeds();
    const removed = await deleteTrackingNumber(id);
    if (!removed) return res.status(404).json({ error: 'No tracking row with that id' });
    await appendEvent('TRACKING_NUMBER_DELETED', {
      source: 'APPLIANCEMAN',
      actor: req.user.email,
      entityType: 'TRACKING_NUMBER',
      entityId: removed.id,
      details: { kind: removed.kind, label: removed.label, surfaceKey: removed.surfaceKey },
    });
    return res.json({ ok: true, data: removed });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Delete failed' });
  }
});

/**
 * Offline ad-conversion export (2026-11-20): the bookings that
 * arrived on an ad click, as import-ready conversion rows — a LEAD
 * row at booking time ($99 diagnostic value) and a REVENUE row when
 * the job completed with money actually recorded. Built only from
 * real records (services/conversionExport.js); bookings without the
 * platform's click ID never appear.
 *
 * GET /admin/conversions/export                 → Google-format CSV
 * GET /admin/conversions/export?platform=microsoft → Microsoft rows
 * GET /admin/conversions/export?format=json     → rows + state (JSON)
 *
 * Delivery state: manual CSV import today; direct API upload waits
 * on the Google Ads API connection — the response headers
 * and JSON meta say so plainly.
 */
router.get('/admin/conversions/export', ...managerOnly, (req, res) => {
  const platform = req.query.platform === 'microsoft' ? 'microsoft' : 'google';
  const rows = buildConversionRows(platform);
  res.setHeader('X-Conversion-Export-Mode', EXPORT_MODE);
  res.setHeader('X-Conversion-Api-Upload', API_UPLOAD_STATE);
  if (req.query.format === 'json') {
    return res.json({
      data: {
        platform,
        mode: EXPORT_MODE,
        apiUpload: API_UPLOAD_STATE,
        timezone: CONVERSION_TIMEZONE,
        rows,
      },
    });
  }
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${platform === 'microsoft' ? 'microsoft' : 'google'}-ads-offline-conversions.csv"`,
  );
  return res.send(conversionRowsToCsv(rows, platform));
});

/** The Oversight console's Ad Tracking read model (counts only). */
router.get('/admin/conversions/summary', ...managerOnly, (req, res) => {
  return res.json({ data: buildAdTrackingSummary() });
});


/**
 * Master Control — Delete / Reset / Settings (the Owner, 2026-12-14:
 * "Create delete, reset and settings in applianceman console to delete
 * anything"). COMPANY_OWNER (Master) ONLY — not managers, not
 * PLATFORM_ADMIN. Every destructive call requires a typed confirmation
 * and writes a PlatformEvent audit row. Rule Zero protections that no
 * confirmation can override: the Master account itself, any
 * COMPANY_OWNER account, and the Company record can never be deleted
 * or reset from here.
 *
 * GET  /admin/master-control/catalog            collections + counts + settings + recent audit
 * POST /admin/master-control/delete  { collection, id, confirm: "DELETE" }
 * POST /admin/master-control/reset   { collection, confirm: "RESET" }   (whole collection)
 * POST /admin/master-control/settings { collection, id, patch }          (scalar fields only)
 * POST /admin/master-control/delete-failed-notifications
 *        { confirm: "DELETE FAILED" }  one-tap: FAILED outbox records
 *        only; QUEUED/SENT records are never touched
 *        (the Owner, 2026-12-14: "Build delete FAILED only").
 * POST /admin/master-control/delete-all-customers
 *        { confirm: "DELETE ALL CUSTOMERS" }  one-tap clean slate: every
 *        customer plus their bookings, invoices and linked referral codes,
 *        snapshotted into the audit row before anything is deleted
 *        (the Owner, 2026-12-14: "Build one-tap delete customers").
 */
const masterOnly = [authenticate, requireCompany, requireRole('COMPANY_OWNER')];

const MASTER_COLLECTIONS = {
  bookings: 'serviceRequest', connections: 'connection', customers: 'customer',
  users: 'user', providers: 'provider', dispatchAssignments: 'dispatchAssignment',
  invoices: 'invoice', payments: 'payment', referrals: 'referral',
  notifications: 'notificationOutbox', videoRequests: 'videoConsultRequest',
  customerAppliances: 'customerAppliance', reviews: 'review', banners: 'banner',
  trackingNumbers: 'trackingNumber', contactEvents: 'contactEvent',
  parts: 'part', suppliers: 'supplier', purchaseOrders: 'purchaseOrder',
  listings: 'listingProfile', adCampaigns: 'adCampaign', flyRecords: 'flyRecord',
  everywhereRecords: 'everywhereRecord', jobApplications: 'jobApplication',
  vaultItems: 'vaultItem', properties: 'property', warranties: 'warranty',
  giftCards: 'giftCard', campaignRecords: 'campaignRecord',
  pepperReports: 'pepperReport', departmentReports: 'departmentReport',
  speedyChatSessions: 'speedyChatSession', inboxMessages: 'inboxMessage',
  crmNotes: 'crmNote', mediaAssets: 'mediaAsset', helpArticles: 'helpArticleState',
};
const MASTER_SETTINGS = {
  dispatchSettings: 'dispatchSetting', notificationSettings: 'notificationSetting',
  referralSettings: 'referralProgramSetting', paymentsSettings: 'paymentsSetting',
  adBillingSettings: 'adBillingSetting', careBillingSettings: 'careBillingSetting',
};

async function masterAudit(prisma, req, type, entityType, entityId, details) {
  try {
    await prisma.platformEvent.create({ data: {
      type, source: 'applianceman-master-control',
      actor: String(req.user?.id || req.user?.email || 'master'),
      entityType, entityId: entityId ? String(entityId) : null, details,
    } });
  } catch (e) { /* audit failure must not mask the result */ }
  try { await appendEvent(type, { entityType, entityId, ...details }); } catch (e) {}
}

router.get('/admin/master-control/catalog', ...masterOnly, async (req, res) => {
  if (!DATABASE_ENABLED) return res.status(503).json({ error: 'Database is not connected.' });
  const prisma = db();
  const collections = [];
  for (const [key, delegate] of Object.entries(MASTER_COLLECTIONS)) {
    let count = null;
    try { count = await prisma[delegate].count(); } catch (e) { count = null; }
    collections.push({ key, count });
  }
  const settings = [];
  for (const [key, delegate] of Object.entries(MASTER_SETTINGS)) {
    let rows = [];
    try { rows = await prisma[delegate].findMany({ take: 20 }); } catch (e) { rows = []; }
    settings.push({ key, rows: JSON.parse(JSON.stringify(rows)) });
  }
  let audit = [];
  try {
    audit = await prisma.platformEvent.findMany({
      where: { source: 'applianceman-master-control' },
      orderBy: { createdAt: 'desc' }, take: 25,
    });
  } catch (e) { audit = []; }
  // One-tap delete-all-customers preview: exact counts + referral-code
  // owners so the Master sees the referral warning BEFORE tapping.
  let customersSummary = null;
  try {
    const custs = await prisma.customer.findMany({
      select: { id: true, name: true, phone: true, source: true },
      orderBy: { createdAt: 'asc' }, take: 500,
    });
    const ids = custs.map((c) => c.id);
    const [bookings, invoices, referralCodes] = await Promise.all([
      ids.length ? prisma.serviceRequest.count({ where: { customerId: { in: ids } } }) : 0,
      ids.length ? prisma.invoice.count({ where: { customerId: { in: ids } } }) : 0,
      ids.length ? prisma.referral.findMany({
        where: { customerId: { in: ids } },
        select: { code: true, customerName: true, customerPhone: true, status: true, track: true },
        orderBy: { createdAt: 'asc' }, take: 100,
      }) : [],
    ]);
    customersSummary = {
      count: custs.length, bookings, invoices,
      customers: custs, referralCodes,
    };
  } catch (e) { customersSummary = null; }
  // One-tap delete-FAILED preview: exact FAILED vs QUEUED counts so the
  // Master sees queued records stay untouched BEFORE tapping.
  let notificationsSummary = null;
  try {
    const grouped = await prisma.notificationOutbox.groupBy({ by: ['status'], _count: { _all: true } });
    const byStatus = {};
    for (const g of grouped) byStatus[g.status] = g._count._all;
    notificationsSummary = {
      failed: byStatus.FAILED || 0,
      queued: (byStatus.QUEUED || 0) + (byStatus.QUEUED_SIMULATED || 0),
      sent: byStatus.SENT || 0,
      total: Object.values(byStatus).reduce((a, b) => a + b, 0),
      byStatus,
    };
  } catch (e) { notificationsSummary = null; }
  return res.json({ ok: true, collections, settings, customersSummary, notificationsSummary, audit: JSON.parse(JSON.stringify(audit)) });
});

router.post('/admin/master-control/delete-all-customers', ...masterOnly, async (req, res) => {
  if (!DATABASE_ENABLED) return res.status(503).json({ error: 'Database is not connected.' });
  if (String(req.body?.confirm || '') !== 'DELETE ALL CUSTOMERS') {
    return res.status(400).json({ error: 'Type DELETE ALL CUSTOMERS to confirm.' });
  }
  const prisma = db();
  try {
    const customers = await prisma.customer.findMany({
      select: { id: true, name: true, phone: true, email: true, source: true, referredByCode: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    });
    const ids = customers.map((c) => c.id);
    if (!ids.length) return res.json({ ok: true, deleted: { customers: 0, bookings: 0, invoices: 0, referralCodes: 0 }, remaining: 0 });
    const referralCodes = await prisma.referral.findMany({
      where: { customerId: { in: ids } },
      select: { id: true, code: true, customerId: true, customerName: true, customerPhone: true, status: true, track: true },
    });
    // Bookings/invoices Restrict-block customer deletion, so the clean
    // slate removes them first, in one transaction. Dispatch assignments,
    // payments and tracking tokens cascade from their booking. Referral
    // codes linked to these customers go too — the audit row below keeps
    // the full snapshot (names, phones, codes) of everything removed.
    const [invoices, bookings, referrals, custs] = await prisma.$transaction([
      prisma.invoice.deleteMany({ where: { customerId: { in: ids } } }),
      prisma.serviceRequest.deleteMany({ where: { customerId: { in: ids } } }),
      prisma.referral.deleteMany({ where: { customerId: { in: ids } } }),
      prisma.customer.deleteMany({ where: { id: { in: ids } } }),
    ]);
    const deleted = {
      customers: custs.count, bookings: bookings.count,
      invoices: invoices.count, referralCodes: referrals.count,
    };
    await masterAudit(prisma, req, 'MASTER_DELETE_ALL_CUSTOMERS', 'customers', null, {
      deleted,
      customers: JSON.parse(JSON.stringify(customers)),
      referralCodes: JSON.parse(JSON.stringify(referralCodes)),
    });
    const remaining = await prisma.customer.count();
    return res.json({ ok: true, deleted, remaining });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Delete all customers failed' });
  }
});

router.post('/admin/master-control/delete-failed-notifications', ...masterOnly, async (req, res) => {
  if (!DATABASE_ENABLED) return res.status(503).json({ error: 'Database is not connected.' });
  if (String(req.body?.confirm || '') !== 'DELETE FAILED') {
    return res.status(400).json({ error: 'Type DELETE FAILED to confirm.' });
  }
  const prisma = db();
  try {
    // FAILED only — the status filter is the whole guard: QUEUED,
    // QUEUED_SIMULATED and SENT records can never match it.
    const failed = await prisma.notificationOutbox.findMany({
      where: { status: 'FAILED' },
      select: { id: true, channel: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    });
    const queuedBefore = await prisma.notificationOutbox.count({
      where: { status: { in: ['QUEUED', 'QUEUED_SIMULATED'] } },
    });
    if (!failed.length) {
      return res.json({ ok: true, deleted: 0, remainingFailed: 0, queued: queuedBefore });
    }
    const out = await prisma.notificationOutbox.deleteMany({ where: { status: 'FAILED' } });
    const [remainingFailed, queued] = await Promise.all([
      prisma.notificationOutbox.count({ where: { status: 'FAILED' } }),
      prisma.notificationOutbox.count({ where: { status: { in: ['QUEUED', 'QUEUED_SIMULATED'] } } }),
    ]);
    await masterAudit(prisma, req, 'MASTER_DELETE_FAILED_NOTIFICATIONS', 'notifications', null, {
      deleted: out.count, queuedBefore, queuedAfter: queued,
      records: JSON.parse(JSON.stringify(failed)),
    });
    return res.json({ ok: true, deleted: out.count, remainingFailed, queued });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Delete FAILED notifications failed' });
  }
});

router.post('/admin/master-control/delete', ...masterOnly, async (req, res) => {
  if (!DATABASE_ENABLED) return res.status(503).json({ error: 'Database is not connected.' });
  const collection = String(req.body?.collection || '');
  const id = String(req.body?.id || '').trim();
  if (String(req.body?.confirm || '') !== 'DELETE') return res.status(400).json({ error: 'Type DELETE to confirm.' });
  const delegate = MASTER_COLLECTIONS[collection] || MASTER_SETTINGS[collection];
  if (!delegate) return res.status(400).json({ error: 'Unknown collection.' });
  if (!id) return res.status(400).json({ error: 'A record id is required.' });
  const prisma = db();
  try {
    if (collection === 'users') {
      const target = await prisma.user.findUnique({ where: { id }, select: { id: true, roles: true } });
      if (!target) return res.status(404).json({ error: 'No such record.' });
      if (String(target.id) === String(req.user?.id) || (target.roles || []).includes('COMPANY_OWNER')) {
        return res.status(403).json({ error: 'Rule Zero: the Master account can never be deleted.' });
      }
    }
    await prisma[delegate].delete({ where: { id } });
    await masterAudit(prisma, req, 'MASTER_DELETE', collection, id, { collection, id });
    let remaining = null;
    try { remaining = await prisma[delegate].count(); } catch (e) {}
    return res.json({ ok: true, deleted: { collection, id }, remaining });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Delete failed' });
  }
});

router.post('/admin/master-control/reset', ...masterOnly, async (req, res) => {
  if (!DATABASE_ENABLED) return res.status(503).json({ error: 'Database is not connected.' });
  const collection = String(req.body?.collection || '');
  if (String(req.body?.confirm || '') !== 'RESET') return res.status(400).json({ error: 'Type RESET to confirm.' });
  if (collection === 'users') return res.status(403).json({ error: 'Rule Zero: accounts cannot be bulk-reset. Delete one account at a time.' });
  const delegate = MASTER_COLLECTIONS[collection] || MASTER_SETTINGS[collection];
  if (!delegate) return res.status(400).json({ error: 'Unknown collection.' });
  const prisma = db();
  try {
    const before = await prisma[delegate].count();
    const out = await prisma[delegate].deleteMany({});
    await masterAudit(prisma, req, 'MASTER_RESET', collection, null, { collection, before, deleted: out.count });
    return res.json({ ok: true, reset: collection, deleted: out.count });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Reset failed' });
  }
});

router.post('/admin/master-control/settings', ...masterOnly, async (req, res) => {
  if (!DATABASE_ENABLED) return res.status(503).json({ error: 'Database is not connected.' });
  const collection = String(req.body?.collection || '');
  const id = String(req.body?.id || '').trim();
  const patch = req.body?.patch;
  const delegate = MASTER_SETTINGS[collection];
  if (!delegate) return res.status(400).json({ error: 'Unknown settings collection.' });
  if (!id || !patch || typeof patch !== 'object' || Array.isArray(patch)) {
    return res.status(400).json({ error: 'A settings id and patch object are required.' });
  }
  const data = {};
  for (const [k, v] of Object.entries(patch)) {
    if (['id', 'companyId', 'createdAt', 'updatedAt'].includes(k)) continue;
    if (v !== null && typeof v === 'object') continue; // scalar fields only
    data[k] = v;
  }
  if (!Object.keys(data).length) return res.status(400).json({ error: 'No editable fields in patch.' });
  const prisma = db();
  try {
    const row = await prisma[delegate].update({ where: { id }, data });
    await masterAudit(prisma, req, 'MASTER_SETTINGS_UPDATE', collection, id, { collection, id, fields: Object.keys(data) });
    return res.json({ ok: true, row: JSON.parse(JSON.stringify(row)) });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Settings update failed' });
  }
});

export default router;
