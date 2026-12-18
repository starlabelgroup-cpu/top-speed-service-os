import { store } from '../data/store.js';
import { ROLES } from '../config/security.js';
import { rankAssignmentCandidates, priorityTierOf, priorityTierOf as tierOf, foldJobState, PRIORITY_LABELS } from './dispatchOps.js';
import { photoReportOf } from './tracking.js';
import { latestEstimate, estimateDecision, authorizationLog, jobMoneyView, jobInvoice } from './jobMoney.js';
import { listReviews } from '../db/reviewsRepo.js';

/**
 * Wave Ops read models (PT-308 operations remainder + PT-309 intake +
 * PT-310 work-order standard + PT-311 estimates/billing standards,
 * approved by the Owner 2026-12-03 as the PT-308 full wave).
 *
 * ONE connected system: every view below is derived from the records
 * the platform already keeps — store.bookings (the ServiceRequest /
 * booking store), store.customers (the SAME Map the CRM routes read
 * and write — routes/crm.js customerBookings() filters
 * store.bookings by customerId against store.customers records),
 * store.connections (the universal intake the CRM pipeline and Lead
 * Center read), store.providers (the roster dispatchOps ranks),
 * store.dispatchAssignments, store.invoices and store.payments.
 * No parallel store is created anywhere in this module.
 *
 * Dispatch ranking is the existing services/dispatchOps.js
 * rankAssignmentCandidates: scores SORT ONLY, never block, and manual
 * assignment stays with the Service Setters exactly as before.
 */

/* ------------------------------ helpers ------------------------------ */

export function todayInNewYork(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

function visibleBookings(req) {
  const all = req.user?.roles?.includes(ROLES.PLATFORM_ADMIN);
  return [...store.bookings.values()].filter((b) => all || b.companyId === req.companyId);
}

function visibleConnections(req) {
  const all = req.user?.roles?.includes(ROLES.PLATFORM_ADMIN);
  return (store.connections || []).filter((c) => all || !c.companyId || c.companyId === req.companyId);
}

const orNull = (v) => (v === undefined || v === '' ? null : v);

function appointmentDateOf(booking) {
  return booking.appointment?.date || booking.preferredDate || null;
}

function assignmentsFor(bookingId) {
  return [...store.dispatchAssignments.values()]
    .filter((a) => a.bookingId === bookingId)
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}

function providerName(providerId) {
  const p = (store.providers || []).find((x) => x.id === providerId);
  return p ? p.businessName : null;
}

function bookingRow(booking, { withCandidates = false } = {}) {
  const assignments = assignmentsFor(booking.id);
  const active = assignments.find((a) => ['APPROVED', 'ACCEPTED', 'PROPOSED'].includes(a.status)) || null;
  const tier = tierOf(booking);
  const state = foldJobState(booking);
  const row = {
    id: booking.id,
    referenceCode: orNull(booking.referenceCode),
    status: orNull(booking.status),
    source: orNull(booking.source),
    segment: booking.segment || (booking.source === 'COMMERCIAL' ? 'COMMERCIAL' : 'RESIDENTIAL'),
    customerName: orNull(booking.customer?.name),
    phone: orNull(booking.customer?.phone || booking.phone),
    appliance: orNull(booking.appliance),
    issue: orNull(booking.issue),
    city: orNull(booking.city),
    area: orNull(booking.area),
    serviceAddress: orNull(booking.serviceAddress || booking.customer?.address),
    appointmentDate: appointmentDateOf(booking),
    appointmentWindow: orNull(booking.appointment?.window || booking.preferredWindow),
    priorityTier: tier,
    priorityLabel: PRIORITY_LABELS[tier] || tier,
    emergencyLane: tier === 'P1' || tier === 'P2',
    assignment: active
      ? {
          id: active.id,
          providerId: active.providerId,
          providerName: providerName(active.providerId),
          status: active.status,
          assignedAt: active.createdAt || null,
        }
      : null,
    workStarted: state.workStarted,
    awaitingParts: state.awaitingParts,
    createdAt: orNull(booking.createdAt),
  };
  if (withCandidates && !active) {
    // Ranked advice for the setter — sort only, never a gate.
    row.candidates = rankAssignmentCandidates(booking, { limit: 5 }).map((c) => ({
      providerId: c.providerId,
      businessName: c.businessName,
      score: c.score,
      eligible: c.eligible,
      openJobs: c.openJobs,
      division: c.division,
      reasons: c.reasons,
    }));
  }
  return row;
}

/* --------------------------- dispatch board --------------------------- */

export function dispatchBoard(req) {
  const today = todayInNewYork();
  const bookings = visibleBookings(req);
  const upcoming = bookings
    .filter((b) => !['COMPLETED', 'CANCELLED'].includes(b.status))
    .filter((b) => {
      const d = appointmentDateOf(b);
      return !d || d >= today;
    })
    .sort((a, b) => String(appointmentDateOf(a) || '9999').localeCompare(String(appointmentDateOf(b) || '9999')))
    .slice(0, 100);

  const todays = upcoming.filter((b) => appointmentDateOf(b) === today);
  const emergencyLane = upcoming
    .filter((b) => ['P1', 'P2'].includes(tierOf(b)))
    .map((b) => bookingRow(b, { withCandidates: true }));

  // Technician availability + workload from the real roster.
  const openByProvider = new Map();
  for (const a of store.dispatchAssignments.values()) {
    if (['APPROVED', 'ACCEPTED'].includes(a.status)) {
      openByProvider.set(a.providerId, (openByProvider.get(a.providerId) || 0) + 1);
    }
  }
  const technicians = (store.providers || [])
    .filter((p) => p.active)
    .map((p) => ({
      providerId: p.id,
      businessName: p.businessName,
      system: p.companyCrew ? 'COMPANY' : 'NETWORK',
      division: p.division || null,
      fieldNumber: p.fieldNumber || null,
      specialties: p.specialties || [],
      serviceCities: p.serviceCities || [],
      openJobs: openByProvider.get(p.id) || 0,
      availability: (openByProvider.get(p.id) || 0) === 0 ? 'AVAILABLE' : (openByProvider.get(p.id) || 0) <= 2 ? 'LIGHT_LOAD' : 'HEAVY_LOAD',
    }))
    .sort((a, b) => a.openJobs - b.openJobs || String(a.businessName).localeCompare(String(b.businessName)));

  return {
    generatedAt: new Date().toISOString(),
    today,
    counts: {
      todayJobs: todays.length,
      upcomingJobs: upcoming.length,
      emergencyLane: emergencyLane.length,
      unassigned: upcoming.filter((b) => !bookingRow(b).assignment).length,
      activeTechnicians: technicians.length,
    },
    emergencyLane,
    todayJobs: todays.map((b) => bookingRow(b, { withCandidates: true })),
    upcoming: upcoming.filter((b) => appointmentDateOf(b) !== today).map((b) => bookingRow(b)),
    technicians,
    rankingNote: 'Match scores from dispatchOps rankAssignmentCandidates sort candidates only — they never block an assignment; Service Setters assign and override manually.',
  };
}

/* ------------------------------- intake ------------------------------- */

export function intakeView(req) {
  const today = todayInNewYork();
  const connections = visibleConnections(req)
    .slice()
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const bookings = visibleBookings(req);

  const countBy = (rows, keyFn) => {
    const out = {};
    for (const r of rows) {
      const k = keyFn(r) || 'UNSPECIFIED';
      out[k] = (out[k] || 0) + 1;
    }
    return out;
  };

  const bookingStatus = countBy(bookings, (b) => b.status);
  const emergencyBookings = bookings.filter(
    (b) => ['P1', 'P2'].includes(tierOf(b)) && !['COMPLETED', 'CANCELLED'].includes(b.status),
  );

  return {
    generatedAt: new Date().toISOString(),
    today,
    totals: {
      intakeRecords: connections.length,
      intakeToday: connections.filter((c) => String(c.createdAt || '').slice(0, 10) === today).length,
      bookings: bookings.length,
      bookingsToday: bookings.filter((b) => String(b.createdAt || '').slice(0, 10) === today).length,
      openEmergency: emergencyBookings.length,
    },
    // PT-309: requests by source / category (connection type) / priority.
    byType: countBy(connections, (c) => c.type),
    bySource: countBy(connections, (c) => c.source),
    bookingsByPriorityTier: countBy(bookings, (b) => tierOf(b)),
    // Request status tracking summary — the booking store's own statuses.
    bookingStatusTracking: bookingStatus,
    emergencyRequests: emergencyBookings.slice(0, 25).map((b) => bookingRow(b)),
    recentIntake: connections.slice(0, 50).map((c) => ({
      id: c.id,
      reference: orNull(c.reference),
      type: orNull(c.type),
      source: orNull(c.source),
      name: orNull(c.name),
      phone: orNull(c.phone),
      city: orNull(c.city),
      message: c.message ? String(c.message).slice(0, 280) : null,
      pipelineStage: orNull(c.pipelineStage),
      status: orNull(c.status),
      createdAt: orNull(c.createdAt),
    })),
    note: 'Unified view over the existing universal intake (store.connections — the same records the CRM pipeline and Lead Center read) and the booking store. No separate intake store exists.',
  };
}

/* ----------------------------- work order ----------------------------- */

function latestDiagnosis(booking) {
  let found = null;
  for (const event of booking.history || []) {
    if (event.type === 'DIAGNOSIS_RECORDED' && event.diagnosis) found = event.diagnosis;
  }
  return found;
}

export function workOrder(req, reference) {
  const booking = visibleBookings(req).find((b) => b.referenceCode === reference);
  if (!booking) return null;

  // CRM bridge (PT-308 item 4): the customer below is store.customers —
  // the exact Map routes/crm.js serves the Customer 360 from.
  const customer = booking.customerId ? store.customers.get(booking.customerId) || null : null;

  const properties = (store.properties || []).filter(
    (p) => p.serviceRequestId === booking.id || (customer && p.customerId === customer.id),
  );
  const property = properties[0] || null;

  const garage = customer?.userId
    ? [...store.appliances.values()].filter((a) => a.userId === customer.userId)
    : [];
  const diagnosis = latestDiagnosis(booking);
  const report = photoReportOf(booking);
  const photoField = (list) => ({
    present: Boolean(list && list.length),
    count: list ? list.length : 0,
    photos: (list || []).map((p) => ({ id: p.id, caption: p.caption || null, at: p.at || null })),
  });

  const partsUsed = (booking.history || [])
    .filter((e) => e.type === 'PART_USED_FROM_VAN')
    .map((e) => ({ partId: e.partId || null, sku: e.sku || null, name: e.name || null, qty: e.qty ?? null, at: e.at || null }))
    .reverse();

  const money = jobMoneyView(booking);
  const assignments = assignmentsFor(booking.id);
  const state = foldJobState(booking);

  return {
    referenceCode: booking.referenceCode,
    status: orNull(booking.status),
    source: orNull(booking.source),
    segment: booking.segment || (booking.source === 'COMMERCIAL' ? 'COMMERCIAL' : 'RESIDENTIAL'),
    priorityTier: tierOf(booking),
    customer: customer
      ? { id: customer.id, name: customer.name || null, phone: customer.phone || null, email: customer.email || null, recordSource: 'store.customers (shared with CRM)' }
      : { id: booking.customerId || null, name: booking.customer?.name || null, phone: booking.customer?.phone || booking.phone || null, email: booking.customer?.email || null, recordSource: 'booking snapshot (no CRM customer linked)' },
    property: {
      serviceAddress: orNull(booking.serviceAddress || booking.customer?.address),
      city: orNull(booking.city),
      zip: orNull(booking.zip),
      area: orNull(booking.area),
      registeredProperty: property
        ? { id: property.id, address: property.address || null, city: property.city || null, zip: property.zip || null }
        : null,
    },
    equipment: {
      appliance: orNull(booking.appliance),
      diagnosisPlate: diagnosis
        ? { brand: diagnosis.brand || null, model: diagnosis.model || null, serial: diagnosis.serial || null }
        : null,
      garageAppliances: garage.map((a) => ({ id: a.id, type: a.type, brand: a.brand || null, model: a.model || null, serial: a.serial || null })),
    },
    problem: { issue: orNull(booking.issue), diagnosticFee: booking.diagnosticFee ?? null, feeStatus: orNull(booking.feeStatus) },
    assignment: assignments.map((a) => ({
      id: a.id,
      providerId: a.providerId,
      providerName: providerName(a.providerId),
      status: a.status,
      createdAt: a.createdAt || null,
    })),
    schedule: {
      appointment: booking.appointment || null,
      preferredDate: orNull(booking.preferredDate),
      preferredWindow: orNull(booking.preferredWindow),
    },
    // PT-310 + PT-260 rule: Before / During / After are SEPARATE fields.
    photos: {
      before: photoField(report?.before),
      during: photoField(report?.during),
      after: photoField(report?.after),
      total: report?.total || 0,
    },
    diagnosis: diagnosis || null,
    diagnosisComplete: Boolean(diagnosis && diagnosis.confirmedFault && diagnosis.recommendedRepair),
    parts: {
      usedFromVan: partsUsed,
      estimateParts: money.estimate?.parts || [],
      awaitingParts: state.awaitingParts,
      awaitingPartsSince: state.awaitingPartsSince,
    },
    labor: {
      estimate: money.estimate
        ? {
            id: money.estimate.id,
            kind: money.estimate.kind || null,
            laborCents: money.estimate.laborCents ?? null,
            partsSubtotalCents: money.estimate.partsSubtotalCents ?? null,
            diagnosticFeeCents: money.estimate.diagnosticFeeCents ?? null,
            diagnosticCreditCents: money.estimate.diagnosticCreditCents ?? null,
            discountCents: money.estimate.discountCents ?? null,
            taxCents: money.estimate.taxCents ?? null,
            totalCents: money.estimate.totalCents ?? null,
          }
        : null,
      receipts: money.receipts,
      receiptsTotalCents: money.payments.receiptsTotalCents,
      balanceDueCents: money.payments.balanceDueCents,
    },
    signatureApproval: {
      decision: money.estimateDecision,
      authorizationLog: authorizationLog(booking),
      signedOrApproved: money.estimateDecision?.decision === 'APPROVED',
    },
    invoice: jobInvoice(booking)
      ? { id: jobInvoice(booking).id, status: jobInvoice(booking).status, total: jobInvoice(booking).total, createdAt: jobInvoice(booking).createdAt }
      : null,
    completion: {
      status: orNull(booking.status),
      completedAt: orNull(booking.completedAt),
      completedBy: orNull(booking.completedBy),
      workStarted: state.workStarted,
      returnVisitNeeded: state.returnVisitNeeded,
    },
  };
}

/* ------------------------------ dashboard ----------------------------- */

export async function dashboard(req) {
  const today = todayInNewYork();
  const bookings = visibleBookings(req);
  const connections = visibleConnections(req);
  const isToday = (v) => String(v || '').slice(0, 10) === today;

  // Daily revenue — recorded money only: PAID Payment rows paid today
  // plus external receipts recorded on bookings today.
  let onlinePaidTodayCents = 0;
  for (const p of store.payments.values()) {
    if (p.status === 'PAID' && isToday(p.paidAt || p.updatedAt)) onlinePaidTodayCents += p.amountCents || 0;
  }
  let receiptsTodayCents = 0;
  let jobsInProgress = 0;
  let pendingEstimates = 0;
  for (const b of bookings) {
    for (const e of b.history || []) {
      if (e.type === 'RECEIPT_RECORDED' && e.receipt && isToday(e.at)) receiptsTodayCents += e.receipt.amountCents || 0;
    }
    const state = foldJobState(b);
    if (state.workStarted && b.status !== 'COMPLETED' && b.status !== 'CANCELLED') jobsInProgress += 1;
    if (latestEstimate(b) && !estimateDecision(b)) pendingEstimates += 1;
  }

  const outstanding = (store.invoices || []).filter((i) => i.status !== 'VOID' && i.status !== 'PAID');
  const outstandingCents = outstanding.reduce((s, i) => s + Math.round(Number(i.total || 0) * 100), 0);

  // Customer satisfaction ONLY from real reviews (PT-317 honesty rule).
  let satisfaction = null;
  try {
    const reviews = await listReviews({});
    const rated = reviews.filter((r) => typeof r.rating === 'number');
    if (rated.length) {
      satisfaction = {
        averageRating: Math.round((rated.reduce((s, r) => s + r.rating, 0) / rated.length) * 10) / 10,
        reviewCount: rated.length,
        source: 'Review records (listReviews — real customer reviews only)',
      };
    }
  } catch {
    satisfaction = null;
  }

  const tiles = {
    dailyRevenueCents: onlinePaidTodayCents + receiptsTodayCents,
    dailyRevenueBreakdown: { onlinePaidCents: onlinePaidTodayCents, fieldReceiptsCents: receiptsTodayCents },
    completedJobsToday: bookings.filter((b) => isToday(b.completedAt)).length,
    completedJobsTotal: bookings.filter((b) => b.status === 'COMPLETED').length,
    jobsScheduledToday: bookings.filter((b) => appointmentDateOf(b) === today && b.status !== 'CANCELLED').length,
    newServiceRequestsToday:
      connections.filter((c) => isToday(c.createdAt)).length + bookings.filter((b) => isToday(b.createdAt)).length,
    activeTechnicians: (store.providers || []).filter((p) => p.active).length,
    jobsInProgress,
    pendingEstimates,
    outstandingInvoices: { count: outstanding.length, totalCents: outstandingCents },
  };
  // No real source -> no tile. Satisfaction is included only when real
  // reviews exist.
  if (satisfaction) tiles.customerSatisfaction = satisfaction;

  return { generatedAt: new Date().toISOString(), today, tiles };
}

/* -------------------------- estimates summary -------------------------- */

export const PRICE_BOOK = {
  residential: { diagnosticCents: 9900, diagnosticCreditedTowardRepair: true, flatLaborCents: 21000 },
  propertyManager: { diagnosticCents: 4500, diagnosticCreditedTowardRepair: true, flatLaborCents: 18500 },
  commercial: { pricing: 'WRITTEN_QUOTE_ONLY', diagnosticCents: null, flatLaborCents: null, note: 'Commercial work is priced by written quote only — the $99 diagnostic never applies in a commercial context.' },
};

export function estimatesSummary(req) {
  const bookings = visibleBookings(req);
  const rows = [];
  const byStatus = { PENDING: 0, APPROVED: 0, DECLINED: 0 };
  const totalsByStatus = { PENDING: 0, APPROVED: 0, DECLINED: 0 };
  for (const b of bookings) {
    const estimate = latestEstimate(b);
    if (!estimate) continue;
    const decision = estimateDecision(b);
    const status = decision ? decision.decision : 'PENDING';
    byStatus[status] += 1;
    totalsByStatus[status] += estimate.totalCents || 0;
    rows.push({
      referenceCode: orNull(b.referenceCode),
      bookingStatus: orNull(b.status),
      segment: b.segment || (b.source === 'COMMERCIAL' ? 'COMMERCIAL' : 'RESIDENTIAL'),
      estimateId: estimate.id,
      kind: estimate.kind || null,
      laborCents: estimate.laborCents ?? null,
      partsSubtotalCents: estimate.partsSubtotalCents ?? null,
      diagnosticFeeCents: estimate.diagnosticFeeCents ?? null,
      diagnosticCreditCents: estimate.diagnosticCreditCents ?? null,
      totalCents: estimate.totalCents ?? null,
      status,
      decidedAt: decision?.at || null,
      decidedVia: decision?.method || null,
    });
  }
  rows.sort((a, b) => String(b.referenceCode).localeCompare(String(a.referenceCode)));
  return {
    generatedAt: new Date().toISOString(),
    priceBook: PRICE_BOOK,
    counts: { total: rows.length, byStatus },
    totalsCentsByStatus: totalsByStatus,
    estimates: rows.slice(0, 100),
    note: 'Estimates are the booking history ESTIMATE_SAVED records priced server-side by services/jobMoney.js — the one estimate chain Book OS and the Tech App share.',
  };
}
