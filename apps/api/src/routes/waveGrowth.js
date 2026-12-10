import { Router } from 'express';
import { store } from '../data/store.js';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { jobMoneyView, jobReceipts, latestEstimate, estimateDecision } from '../services/jobMoney.js';
import { pipelineBoard } from '../services/crmPipeline.js';
import { listReviews } from '../db/reviewsRepo.js';
import { fetchGoogleReviews } from '../services/googleReviews.js';
import { listCareSubscriptions } from '../db/carePlansRepo.js';
import { listSubmissionMedia } from '../db/submissionMediaRepo.js';

/**
 * Wave Growth layer — PT-312 Finance & Accounting, PT-315 Customer 360,
 * PT-317 Reputation, PT-318 Sales Management (PT-308 wave, approved
 * 2026-12-03). Additive read-only aggregates over the EXISTING records
 * (bookings, invoices, payments, reviews, pipeline, care plans) — no
 * parallel store, no invented figure. Any section that cannot be
 * computed from real records says so honestly in its own payload.
 * Commissions are owner-set config only: TECH_COMMISSION_PERCENT /
 * SALES_COMMISSION_PERCENT env; unset = NOT_CONFIGURED.
 * Gate is path-scoped to /wave-growth (shared-prefix rule, 2026-11-17).
 */
const router = Router();
router.use('/wave-growth', authenticate, requireCompany, requireRole(...STAFF_ROLES));

const cents = (v) => Math.round(Number(v || 0) * 100);
function paidPayments() { return [...store.payments.values()].filter((p) => p.status === 'PAID'); }
function allReceipts() {
  const out = [];
  for (const b of store.bookings.values()) for (const r of jobReceipts(b)) out.push({ ...r, bookingId: b.id, referenceCode: b.referenceCode });
  return out;
}
function commissionConfig(envKey) {
  const raw = process.env[envKey];
  const n = raw == null || raw === '' ? NaN : Number(raw);
  return Number.isFinite(n) && n >= 0 && n <= 100 ? { status: 'CONFIGURED', percent: n } : { status: 'NOT_CONFIGURED', percent: null, note: 'Commission rate is owner-set config and no rate is configured. No commission figure is shown.' };
}

/* ---------------- PT-312 Finance summary ---------------- */
router.get('/wave-growth/finance-summary', async (req, res) => {
  const invoices = (store.invoices || []).filter((i) => i.status !== 'VOID');
  let arCents = 0; let arCount = 0;
  const arItems = [];
  for (const inv of invoices) {
    if (inv.status === 'PAID') continue;
    const booking = store.bookings.get(inv.serviceRequestId);
    const paid = booking ? jobReceipts(booking).reduce((s, r) => s + (r.amountCents || 0), 0) : 0;
    const balance = Math.max(0, cents(inv.total) - paid);
    if (balance > 0) { arCents += balance; arCount += 1; arItems.push({ invoiceId: inv.id, bookingId: inv.serviceRequestId, customerId: inv.customerId, status: inv.status, totalCents: cents(inv.total), balanceCents: balance, createdAt: inv.createdAt }); }
  }
  // Accounts payable: only from real purchase orders not yet paid/received-settled.
  const pos = (store.purchaseOrders || []).filter((p) => p.status && !['PAID', 'RECEIVED', 'CANCELLED'].includes(p.status));
  const ap = pos.length ? { status: 'RECORDED', count: pos.length, totalCents: pos.reduce((s, p) => s + (p.totalCents || 0), 0) } : { status: 'NOT_AVAILABLE', note: 'No open purchase orders are recorded, so no accounts-payable figure is shown.' };
  const paid = paidPayments(); const receipts = allReceipts();
  const reconciliation = {
    paidPaymentsCount: paid.length, paidPaymentsCents: paid.reduce((s, p) => s + (p.amountCents || 0), 0),
    pendingPaymentsCount: [...store.payments.values()].filter((p) => p.status === 'PENDING').length,
    externalReceiptsCount: receipts.length, externalReceiptsCents: receipts.reduce((s, r) => s + (r.amountCents || 0), 0),
    invoicesPaidCount: invoices.filter((i) => i.status === 'PAID').length, invoicesOpenCount: arCount,
    note: 'Reconciliation compares recorded PAID payments and recorded external receipts against open invoices. It does not read any bank or QuickBooks feed.',
  };
  const today = new Date().toISOString().slice(0, 10); const month = today.slice(0, 7);
  const rev = (pred) => paid.filter((p) => pred(p.paidAt || p.createdAt)).reduce((s, p) => s + (p.amountCents || 0), 0) + receipts.filter((r) => pred(r.at)).reduce((s, r) => s + (r.amountCents || 0), 0);
  const revenue = { daily: { date: today, cents: rev((d) => String(d || '').slice(0, 10) === today) }, monthly: { month, cents: rev((d) => String(d || '').slice(0, 7) === month) }, source: 'Recorded PAID payments plus recorded external receipts only.' };
  const completed = [...store.bookings.values()].filter((b) => b.status === 'COMPLETED').sort((a, b) => String(b.updatedAt || b.createdAt).localeCompare(String(a.updatedAt || a.createdAt))).slice(0, 20);
  const profitability = completed.map((b) => {
    const mv = jobMoneyView(b); const est = mv.estimate;
    const usages = (store.partUsages || []).filter((u) => u.bookingReference === b.referenceCode);
    const partsCostCents = usages.length ? usages.reduce((s, u) => s + (u.unitCostCents || 0) * (u.qty || 0), 0) : null;
    const revenueCents = mv.payments.invoiceTotalCents != null ? mv.payments.invoiceTotalCents : est ? est.totalCents : null;
    return { bookingId: b.id, referenceCode: b.referenceCode, revenueCents, receiptsCents: mv.payments.receiptsTotalCents, laborCents: est ? est.laborCents : null, partsChargedCents: est ? est.partsSubtotalCents : null, partsCostCents, marginCents: revenueCents != null && partsCostCents != null && est?.laborCents != null ? revenueCents - partsCostCents : null, costNote: partsCostCents == null ? 'Parts cost is not recorded for this job (no PartUsage rows), so no margin is computed.' : null };
  });
  const taxCents = completed.reduce((s, b) => s + (latestEstimate(b)?.taxCents || 0), 0);
  const tax = taxCents > 0 ? { status: 'RECORDED', taxOnPartsCents: taxCents, note: 'Sum of tax recorded on estimates for completed jobs. This is not a filed sales-tax report.' } : { status: 'NOT_COMPUTABLE', note: 'No tax amount is recorded on estimates for completed jobs, so no sales-tax figure is shown.' };
  return res.json({ data: {
    accountsReceivable: { totalCents: arCents, count: arCount, items: arItems.slice(0, 50) },
    accountsPayable: ap, reconciliation, revenue, jobProfitability: profitability,
    salesTax: tax,
    profitAndLoss: { status: 'NOT_COMPUTABLE', note: 'Revenue is recorded, but operating expenses are not recorded in the Service OS, so a profit and loss figure cannot be computed honestly from current records.' },
    quickbooks: { status: store.financeConnection ? store.financeConnection.status : 'not_connected', lastSyncAt: store.financeConnection?.lastSyncAt || null, note: 'QuickBooks is connected read-only through the connector and has not been synced into the Service OS. No QuickBooks figure is used above.' },
    technicianCommissions: commissionConfig('TECH_COMMISSION_PERCENT'),
    generatedAt: new Date().toISOString(),
  } });
});

/* ---------------- PT-315 Customer 360 ---------------- */
router.get('/wave-growth/customer-360/:customerId', async (req, res) => {
  const customer = store.customers.get(req.params.customerId);
  if (!customer) return res.status(404).json({ error: 'Customer not found' });
  const bookings = [...store.bookings.values()].filter((b) => b.customerId === customer.id).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const bookingIds = new Set(bookings.map((b) => b.id));
  const invoices = (store.invoices || []).filter((i) => i.customerId === customer.id);
  const estimates = bookings.map((b) => { const e = latestEstimate(b); return e ? { bookingId: b.id, referenceCode: b.referenceCode, estimate: e, decision: estimateDecision(b) } : null; }).filter(Boolean);
  const paidMap = new Map(); for (const p of paidPayments()) paidMap.set(p.bookingId, (paidMap.get(p.bookingId) || 0) + (p.amountCents || 0));
  let ltv = 0; for (const b of bookings) { ltv += paidMap.get(b.id) || 0; ltv += jobReceipts(b).reduce((s, r) => s + (r.amountCents || 0), 0); }
  const reviews = await listReviews({ customerId: customer.id });
  let mediaCount = 0; const mediaNote = 'SubmissionMedia is keyed to intake connections; the count covers connections matching this customer phone.';
  const digits = (x) => String(x || '').replace(/\D/g, '').slice(-10);
  for (const c of store.connections || []) { if (digits(c.phone) && digits(c.phone) === digits(customer.phone)) { try { mediaCount += (await listSubmissionMedia(c.id)).length; } catch { /* honest zero */ } } }
  let memberships = [];
  if (customer.userId) { try { memberships = (await listCareSubscriptions()).filter((s) => s.userId === customer.userId); } catch { memberships = []; } }
  return res.json({ data: {
    customer: { id: customer.id, name: customer.name, phone: customer.phone, email: customer.email || null, address: customer.address || null, city: customer.city || null, zip: customer.zip || null, source: customer.source || null, createdAt: customer.createdAt },
    properties: (store.properties || []).filter((p) => p.customerId === customer.id || bookingIds.has(p.bookingId)),
    appliances: [...(store.appliances?.values() || [])].filter((a) => a.customerId === customer.id),
    serviceHistory: bookings.map((b) => ({ id: b.id, referenceCode: b.referenceCode, appliance: b.appliance, issue: b.issue, status: b.status, source: b.source, createdAt: b.createdAt, completedAt: b.completedAt || null })),
    invoices, estimates,
    warranties: [...(store.warranties || []), ...(store.warrantyClaims || [])].filter((w) => w.customerId === customer.id || bookingIds.has(w.bookingId || w.serviceRequestId)),
    media: { submissionMediaCount: mediaCount, note: mediaNote },
    communications: {
      crmNotes: (store.crmNotes || []).filter((n) => n.customerId === customer.id),
      bookingMessages: (store.bookingMessages || []).filter((m) => bookingIds.has(m.bookingId)),
      messageThreads: (store.messageThreads || []).filter((t) => t.customerId === customer.id || bookingIds.has(t.bookingId)),
    },
    preferences: customer.preferences || customer.crmPreferences || null,
    preferencesNote: customer.preferences || customer.crmPreferences ? undefined : 'No preferences are recorded for this customer.',
    lifetimeValueCents: ltv, reviews,
    referrals: { issued: [...store.referrals.values()].filter((r) => r.customerId === customer.id), journeys: (store.referralJourneys || []).filter((j) => j.customerId === customer.id || j.referrerCustomerId === customer.id) },
    memberships,
    generatedAt: new Date().toISOString(),
  } });
});

/* ---------------- PT-317 Reputation ---------------- */
router.get('/wave-growth/reputation', async (req, res) => {
  const reviews = await listReviews({});
  const rated = reviews.filter((r) => Number.isFinite(r.rating));
  const avg = rated.length ? Math.round((rated.reduce((s, r) => s + r.rating, 0) / rated.length) * 100) / 100 : null;
  const google = await fetchGoogleReviews();
  const alerts = reviews.filter((r) => r.escalated || (Number.isFinite(r.rating) && r.rating <= 2)).map((r) => ({ id: r.id, customerId: r.customerId, bookingId: r.bookingId, rating: r.rating, title: r.title, escalated: r.escalated, escalationReason: r.escalationReason || null, createdAt: r.createdAt }));
  const byTech = new Map();
  for (const r of rated) { const b = r.bookingId ? store.bookings.get(r.bookingId) : null; const pid = b?.dispatch?.providerId; if (!pid) continue; const cur = byTech.get(pid) || { providerId: pid, count: 0, total: 0 }; cur.count += 1; cur.total += r.rating; byTech.set(pid, cur); }
  return res.json({ data: {
    platformReviews: { count: rated.length, averageRating: avg, distribution: [1, 2, 3, 4, 5].map((s) => ({ stars: s, count: rated.filter((r) => r.rating === s).length })) },
    googleReviews: google.available ? { available: true, count: google.reviews?.length || 0, reviews: google.reviews } : { available: false, reason: google.reason || 'GBP_NOT_CONNECTED', note: 'Google Business Profile reviews are unavailable until the GBP OAuth grant exists. No Google rating is shown.' },
    satisfaction: avg == null ? { status: 'NOT_AVAILABLE', note: 'No real reviews are recorded, so no satisfaction figure is shown.' } : { status: 'FROM_REVIEWS', averageRating: avg, source: 'Recorded platform reviews only.' },
    negativeFeedbackAlerts: alerts,
    technicianRatings: byTech.size ? [...byTech.values()].map((t) => ({ ...t, averageRating: Math.round((t.total / t.count) * 100) / 100 })) : [],
    technicianRatingsNote: byTech.size ? undefined : 'No recorded review links to a technician through its booking, so no technician rating is shown.',
    note: 'Read and alert only. This layer never sends surveys or review requests.',
    generatedAt: new Date().toISOString(),
  } });
});

/* ---------------- PT-318 Sales ---------------- */
router.get('/wave-growth/sales', async (req, res) => {
  let totalEst = 0; let approved = 0; const lost = [];
  const attr = { utmSource: {}, utmMedium: {}, utmCampaign: {}, gclid: 0, fbclid: 0, msclkid: 0, withAttribution: 0 };
  const bump = (obj, v) => { if (v) obj[v] = (obj[v] || 0) + 1; };
  for (const b of store.bookings.values()) {
    const e = latestEstimate(b); const d = estimateDecision(b);
    if (e) { totalEst += 1; if (d?.decision === 'APPROVED') approved += 1; if (d?.decision === 'DECLINED') lost.push({ bookingId: b.id, referenceCode: b.referenceCode, at: d.at, note: d.note || null }); }
    const src = { ...(b.attribution || {}), ...(b.lead || {}) };
    const get = (k) => b[k] || src[k] || null;
    const us = get('utmSource') || get('utm_source'); const um = get('utmMedium') || get('utm_medium'); const uc = get('utmCampaign') || get('utm_campaign');
    bump(attr.utmSource, us); bump(attr.utmMedium, um); bump(attr.utmCampaign, uc);
    if (get('gclid')) attr.gclid += 1; if (get('fbclid')) attr.fbclid += 1; if (get('msclkid')) attr.msclkid += 1;
    if (us || um || uc || get('gclid') || get('fbclid') || get('msclkid')) attr.withAttribution += 1;
  }
  return res.json({ data: {
    pipeline: pipelineBoard(),
    estimateConversion: { totalEstimates: totalEst, approved, conversionRatePercent: totalEst ? Math.round((approved / totalEst) * 10000) / 100 : null, note: totalEst ? 'Approved estimates divided by total estimates recorded on bookings.' : 'No estimates are recorded on bookings yet.' },
    revenueAttribution: { bookingsTotal: store.bookings.size, bookingsWithAttribution: attr.withAttribution, utmSource: attr.utmSource, utmMedium: attr.utmMedium, utmCampaign: attr.utmCampaign, clickIds: { gclid: attr.gclid, fbclid: attr.fbclid, msclkid: attr.msclkid }, note: 'Attribution is read only from fields already stored on bookings. Bookings without stored attribution are counted as unattributed, never guessed.' },
    lostSales: lost.length ? { count: lost.length, items: lost.slice(0, 50) } : { count: 0, items: [], note: 'No declined estimates are recorded, so no lost-sale analysis is shown.' },
    salesCommissions: commissionConfig('SALES_COMMISSION_PERCENT'),
    generatedAt: new Date().toISOString(),
  } });
});

export default router;
