// ─── Top Speed 360 Care service (PT-424, 2026-12-09) ───────────────
// The 360 Care package (base scaffold + Enterprise v2 layer) rebuilt
// into the Service OS on the one shared backend. The domain math is
// ported faithfully from the packages:
//   savings(): monthlyCents × months, safe integers only;
//   health(): mean of observation scores rounded, null when empty,
//             throws outside 0..100 — a health score, NOT a failure
//             probability;
//   repairDecision(): cost-ratio screening with the source's exact
//             thresholds and disclaimer;
//   transition(): the booking-record state machine, exact map;
//   creditBalance(): append-only ledger validation — integer cents,
//             the running balance can never go negative.
//
// Standing honesty rules for this module:
//  - Tenant isolation reuses the EXISTING Service OS accounts:
//    accountId on every record IS the Service OS customer account id
//    (Top Speed One = the Service OS account). No parallel account or
//    tenant system is built here.
//  - Records are care records only: NOT real bookings (Book OS is the
//    single booking authority — booking records here never dispatch
//    anyone), NOT payments, NOT subscriptions, NOT assignments.
//  - SpeedCare plan prices and the Enterprise fixed-price packages
//    and white-label tiers are PROPOSED — not adopted, not sellable.
//    No checkout and no charges exist in this module. Florida
//    Chapter 634 legal review is required before any membership or
//    breakdown coverage is sold.
//  - Observations are staff-entered records with timestamps,
//    provenance and confidence. No fabricated readings; the
//    monitoring view only surfaces records flagged sensor-verified.
//  - Promotional credits are noncash promotional units on an
//    append-only ledger — never money. The platform does NOT hold
//    customer savings: SpeedSave is a calculator, SpeedBank is
//    tracking only.
//  - Adapter contracts (Stripe, Resend, Twilio, Google Maps, OpenAI,
//    manufacturer APIs) are NOT_CONNECTED sandbox contracts — no
//    invented endpoints, no credentials, no live charges.

import { care360Repo } from '../db/care360Repo.js';

function fail(status, code, message, extra) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  if (extra) Object.assign(err, extra);
  return err;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ─── Catalog: the 25 modules (domain.ts, exact) ─────────────────────

export const CARE360_MODULES = [
  'appliances', 'memberships', 'bookings', 'inspections', 'maintenance',
  'observations', 'warranty', 'savings', 'estimates', 'repairs', 'parts',
  'installations', 'replacements', 'tradeins', 'partners', 'properties',
  'equipment', 'consultations', 'alerts', 'invoices', 'referrals',
  'service-history', 'technicians', 'campaigns', 'training',
];

export const CARE360_STATUSES = [
  'draft', 'requested', 'scheduled', 'active', 'completed', 'cancelled', 'attention',
];

// ─── SpeedCare plan catalog (domain.ts, exact; PROPOSED) ────────────

export const CARE360_PLANS = [
  { id: 'basic', priceCents: 999, visits: 0 },
  { id: 'plus', priceCents: 1999, visits: 1 },
  { id: '360', priceCents: 3999, visits: 2 },
  { id: 'commercial-essential', priceCents: 9900, visits: 0 },
  { id: 'commercial-business', priceCents: 24900, visits: 0 },
  { id: 'commercial-enterprise', priceCents: 49900, visits: 0 },
].map((p) => ({ ...p, pricingStatus: 'proposed' }));

export const CARE360_DISCLAIMER = 'Repairs and parts billed separately; no breakdown coverage.';

export const CARE360_LEGAL_GATE = 'LEGAL REVIEW GATE: SpeedCare memberships and any breakdown coverage require a Florida Chapter 634 review before selling. Every plan, package and white-label price in this console is PROPOSED — not adopted, not sellable. No checkout, no charges.';

// ─── Domain math (faithful ports) ───────────────────────────────────

export function care360Savings(monthlyCents, months) {
  if (!Number.isSafeInteger(monthlyCents) || monthlyCents < 0 || !Number.isSafeInteger(months) || months < 0) {
    throw fail(400, 'INVALID_SAVINGS', 'Invalid savings input');
  }
  return monthlyCents * months;
}

export function care360Health(scores) {
  if (!scores.length) return null;
  if (scores.some((s) => !Number.isFinite(s) || s < 0 || s > 100)) {
    throw fail(400, 'INVALID_OBSERVATION', 'Invalid observation');
  }
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}

// ─── Record validation (port of the scaffold's recordSchema) ────────

const RECORD_FIELDS = new Set(['accountId', 'title', 'status', 'notes', 'assetId', 'amountCents', 'dueDate', 'meta']);

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function validateMeta(kind, meta) {
  if (meta === undefined || meta === null) return {};
  if (!isPlainObject(meta)) throw fail(400, 'INVALID_META', 'meta must be an object');
  if (JSON.stringify(meta).length > 10000) throw fail(400, 'INVALID_META', 'meta is too large');
  const out = { ...meta };
  if (kind === 'observations') {
    if (typeof out.score !== 'number' || !Number.isFinite(out.score) || out.score < 0 || out.score > 100) {
      throw fail(400, 'INVALID_OBSERVATION', 'An observation record requires meta.score as a number 0..100');
    }
    if (out.provenance !== undefined && typeof out.provenance !== 'string') {
      throw fail(400, 'INVALID_OBSERVATION', 'meta.provenance must be a string');
    }
    if (out.confidence !== undefined && (typeof out.confidence !== 'number' || out.confidence < 0 || out.confidence > 1)) {
      throw fail(400, 'INVALID_OBSERVATION', 'meta.confidence must be a number 0..1');
    }
    if (out.observedAt !== undefined && Number.isNaN(Date.parse(out.observedAt))) {
      throw fail(400, 'INVALID_OBSERVATION', 'meta.observedAt must be an ISO timestamp');
    }
    for (const flag of ['sensorVerified', 'escalation', 'humanReview']) {
      if (out[flag] !== undefined && typeof out[flag] !== 'boolean') {
        throw fail(400, 'INVALID_OBSERVATION', `meta.${flag} must be a boolean`);
      }
    }
  }
  if (kind === 'memberships') {
    const entryType = out.entryType ?? 'membership';
    if (!['membership', 'entitlement', 'cancellation'].includes(entryType)) {
      throw fail(400, 'INVALID_MEMBERSHIP', 'meta.entryType must be membership, entitlement or cancellation');
    }
    out.entryType = entryType;
    if (entryType === 'membership') {
      if (!CARE360_PLANS.some((p) => p.id === out.planId)) {
        throw fail(400, 'INVALID_MEMBERSHIP', 'A membership record requires meta.planId from the plan catalog');
      }
    }
    if (entryType === 'cancellation' && typeof out.membershipRef !== 'string') {
      throw fail(400, 'INVALID_MEMBERSHIP', 'A cancellation record requires meta.membershipRef (the membership careRef)');
    }
  }
  if (kind === 'consultations' && out.hazard !== undefined && typeof out.hazard !== 'boolean') {
    throw fail(400, 'INVALID_CONSULTATION', 'meta.hazard must be a boolean (electrical/gas escalation flag)');
  }
  if (kind === 'bookings' && out.marketplaceStage !== undefined && !CARE360_MARKETPLACE_STAGES.includes(out.marketplaceStage)) {
    throw fail(400, 'INVALID_MARKETPLACE_STAGE', 'Unknown marketplace stage');
  }
  if (kind === 'estimates' && out.marketplaceStage !== undefined && !CARE360_MARKETPLACE_STAGES.includes(out.marketplaceStage)) {
    throw fail(400, 'INVALID_MARKETPLACE_STAGE', 'Unknown marketplace stage');
  }
  return out;
}

export function validateCare360Record(kind, body) {
  if (!CARE360_MODULES.includes(kind)) throw fail(404, 'UNKNOWN_MODULE', `Unknown 360 Care module: ${kind}`);
  if (!isPlainObject(body)) throw fail(400, 'INVALID_RECORD', 'A record body is required');
  for (const key of Object.keys(body)) {
    if (!RECORD_FIELDS.has(key)) throw fail(400, 'INVALID_RECORD', `Unknown record field: ${key}`);
  }
  if (typeof body.accountId !== 'string' || !UUID_RE.test(body.accountId)) {
    throw fail(400, 'INVALID_RECORD', 'accountId must be the Service OS account id (uuid)');
  }
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (title.length < 1 || title.length > 200) {
    throw fail(400, 'INVALID_RECORD', 'title is required (1..200 characters)');
  }
  const status = body.status ?? 'draft';
  if (!CARE360_STATUSES.includes(status)) {
    throw fail(400, 'INVALID_RECORD', `status must be one of: ${CARE360_STATUSES.join(', ')}`);
  }
  const notes = body.notes ?? '';
  if (typeof notes !== 'string' || notes.length > 5000) {
    throw fail(400, 'INVALID_RECORD', 'notes must be a string of at most 5000 characters');
  }
  let assetId = null;
  if (body.assetId !== undefined && body.assetId !== null) {
    if (typeof body.assetId !== 'string' || !UUID_RE.test(body.assetId)) {
      throw fail(400, 'INVALID_RECORD', 'assetId must be a record id (uuid)');
    }
    assetId = body.assetId;
  }
  let amountCents = null;
  if (body.amountCents !== undefined && body.amountCents !== null) {
    if (!Number.isSafeInteger(body.amountCents) || body.amountCents < 0) {
      throw fail(400, 'INVALID_RECORD', 'amountCents must be a non-negative integer (cents)');
    }
    amountCents = body.amountCents;
  }
  let dueDate = null;
  if (body.dueDate !== undefined && body.dueDate !== null) {
    if (typeof body.dueDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(body.dueDate) || Number.isNaN(Date.parse(body.dueDate))) {
      throw fail(400, 'INVALID_RECORD', 'dueDate must be a YYYY-MM-DD date');
    }
    dueDate = body.dueDate;
  }
  return {
    accountId: body.accountId,
    title,
    status,
    notes,
    assetId,
    amountCents,
    dueDate,
    meta: validateMeta(kind, body.meta),
  };
}

// ─── Records ────────────────────────────────────────────────────────

export async function createCare360Record(kind, body, actorId) {
  const data = validateCare360Record(kind, body);
  if (data.assetId) {
    const asset = await care360Repo.getRecord(data.assetId);
    if (!asset || !['appliances', 'equipment'].includes(asset.kind) || asset.accountId !== data.accountId) {
      throw fail(400, 'INVALID_ASSET', 'assetId must reference an appliances or equipment record of the same account');
    }
  }
  if (kind === 'memberships' && data.meta.entryType === 'cancellation') {
    const membership = await care360Repo.findByCareRef(data.meta.membershipRef);
    if (!membership || membership.kind !== 'memberships' || membership.accountId !== data.accountId) {
      throw fail(400, 'INVALID_MEMBERSHIP', 'meta.membershipRef must reference a membership record of the same account');
    }
  }
  return care360Repo.createRecordWithAudit({ kind, ...data }, actorId);
}

export async function listCare360Records(kind, accountId) {
  if (!CARE360_MODULES.includes(kind)) throw fail(404, 'UNKNOWN_MODULE', `Unknown 360 Care module: ${kind}`);
  if (accountId !== undefined && accountId !== null && accountId !== '' && !UUID_RE.test(accountId)) {
    throw fail(400, 'INVALID_RECORD', 'accountId must be a uuid');
  }
  return care360Repo.listRecords(kind, accountId || null);
}

// ─── SpeedCare membership view (records + entitlement ledger) ───────

export async function care360Memberships(accountId) {
  const ledger = await care360Repo.listMembershipLedger(accountId || null);
  const memberships = [];
  for (const record of ledger) {
    const entryType = record.meta?.entryType ?? 'membership';
    if (entryType !== 'membership') continue;
    const plan = CARE360_PLANS.find((p) => p.id === record.meta?.planId) ?? null;
    const visitsUsed = await care360Repo.countVisits(record.careRef, record.accountId);
    const cancelled = ledger.some((r) => (r.meta?.entryType === 'cancellation') && r.meta?.membershipRef === record.careRef)
      || record.status === 'cancelled';
    memberships.push({
      record,
      plan,
      visitsUsed,
      visitsIncluded: plan ? plan.visits : 0,
      visitsRemaining: plan ? Math.max(0, plan.visits - visitsUsed) : 0,
      cancelled,
    });
  }
  return {
    memberships,
    ledger,
    plans: CARE360_PLANS,
    disclaimer: CARE360_DISCLAIMER,
    legalGate: CARE360_LEGAL_GATE,
    note: 'Membership records and their entitlement ledger are records only — no checkout, no charges, no subscription exists. Visit usage counts this account\u2019s scheduled/active/completed booking, maintenance and inspection records that carry the membership reference.',
  };
}

// ─── Health view (observations over one asset) ──────────────────────

export async function care360AssetHealth(assetId) {
  if (!UUID_RE.test(assetId || '')) throw fail(400, 'INVALID_ASSET', 'assetId must be a record id (uuid)');
  const asset = await care360Repo.getRecord(assetId);
  if (!asset || !['appliances', 'equipment'].includes(asset.kind)) {
    throw fail(404, 'ASSET_NOT_FOUND', 'No appliances or equipment record with that id');
  }
  const observations = await care360Repo.listRecordsByAsset(assetId, 'observations');
  const scores = observations.map((o) => o.meta?.score).filter((s) => typeof s === 'number');
  return {
    asset,
    observations,
    healthScore: care360Health(scores),
    healthLabel: 'Health score — the mean of recorded observation scores. It is not a failure probability.',
  };
}

// ─── Product families (console sections over the modules) ───────────

export const CARE360_FAMILIES = [
  { id: 'speedcare', name: 'SpeedCare', modules: ['memberships'], note: 'Membership records, entitlement ledger, cancellations and annual visit quotas from the PROPOSED plan catalog. Legal gate applies — see the banner.' },
  { id: 'speedreserve', name: 'SpeedReserve / SpeedFix / SpeedRescue', modules: ['bookings', 'estimates', 'repairs', 'invoices', 'technicians'], note: 'Care records by reference. Book OS remains the single booking authority and Field Pro / Network Pro the field systems — records here never dispatch anyone.' },
  { id: 'speedhealth', name: 'SpeedHealth / SpeedPredict / SpeedMonitor / SpeedLife', modules: ['observations', 'inspections', 'maintenance', 'alerts'], note: 'Timestamped observations with provenance and confidence. Health score is a mean of observation scores — not a failure probability. No fabricated readings; supported OEM APIs only (adapter contract, NOT_CONNECTED).' },
  { id: 'speedpassport', name: 'SpeedPassport / SpeedTrack', modules: ['appliances', 'warranty', 'service-history', 'parts'], note: 'Ownership, warranty dates, service history and parts records. Signed-QR links are represented as records only — no live links are issued from here.' },
  { id: 'speedassist', name: 'SpeedAssist / SpeedExpert', modules: ['consultations'], note: 'Remote consultation records with a hazard-escalation flag for electrical and gas hazards.' },
  { id: 'speedsave', name: 'SpeedSave / SpeedCredit / SpeedFlex', modules: ['savings'], note: 'SpeedSave is a customer-owned savings calculator — the platform holds no funds. SpeedCredit is the promotional credit ledger (Enterprise layer) — noncash, separate from savings. SpeedFlex financing is regulated third-party referral records only; no pooled funds.' },
  { id: 'speedprotect', name: 'SpeedProtect / Warranty Assist', modules: ['warranty'], note: 'Coverage document tracking and authorized provider referral records. No claim guarantees, no insurance underwriting language.' },
  { id: 'speedinspect', name: 'SpeedInspect / SpeedTrade / SpeedReplace / SpeedInstall / SpeedParts / SpeedRestore', modules: ['inspections', 'tradeins', 'replacements', 'installations', 'parts', 'estimates'], note: 'Inspection and condition records, trade-in / replacement / installation records, parts records and estimates for quote comparison.' },
  { id: 'speedfleet', name: 'SpeedFleet / Appliance Pro', modules: ['equipment', 'properties', 'maintenance'], note: 'Sites, equipment inventory and maintenance records. Commercial tiers come from the plan catalog — PROPOSED.' },
  { id: 'speedproperty', name: 'SpeedProperty', modules: ['properties'], note: 'Property records with owner/tenant role fields, approval-threshold and expense fields carried as record data.' },
  { id: 'speedconnect', name: 'SpeedConnect / Appliance Exchange', modules: ['partners', 'referrals'], note: 'Partner and referral records with disclosed-fee fields. Partner availability is whatever their records say — nothing is invented here.' },
  { id: 'training', name: 'Training', modules: ['training'], note: 'Technician training records.' },
  { id: 'pulsestreet-xref', name: 'PulseStreet', modules: ['campaigns'], note: 'Cross-reference only: campaign records here link to the live PulseStreet console at /pulsestreet. PulseStreet is the delivery system; this module keeps the care-side reference.' },
];

// ─── Integration adapter contracts (NOT_CONNECTED) ──────────────────

export const CARE360_INTEGRATIONS = [
  { id: 'stripe', name: 'Stripe', purpose: 'Membership billing, if SpeedCare is ever approved for sale', status: 'NOT_CONNECTED', mode: 'sandbox-contract' },
  { id: 'resend', name: 'Resend', purpose: 'Transactional email for care notifications', status: 'NOT_CONNECTED', mode: 'sandbox-contract' },
  { id: 'twilio', name: 'Twilio', purpose: 'SMS/voice for care notifications (opt-in/opt-out required)', status: 'NOT_CONNECTED', mode: 'sandbox-contract' },
  { id: 'google-maps', name: 'Google Maps', purpose: 'Authorized dispatch mapping', status: 'NOT_CONNECTED', mode: 'sandbox-contract' },
  { id: 'openai', name: 'OpenAI', purpose: 'Speedy AI troubleshooting assistance', status: 'NOT_CONNECTED', mode: 'sandbox-contract' },
  { id: 'manufacturer-apis', name: 'Manufacturer APIs', purpose: 'Supported OEM observation feeds for SpeedHealth', status: 'NOT_CONNECTED', mode: 'sandbox-contract' },
].map((a) => ({
  ...a,
  requirements: ['Verified integration contract and owner-supplied credentials', 'Signed webhook verification where applicable', 'Idempotency on every write', 'Retries with an outbox pattern'],
  note: 'Adapter contract only. No endpoint is invented, no credential is stored, and no live charges are possible until explicit approval.',
}));

// ═══ Enterprise v2 layer (same build, PT-424) ═══════════════════════
// Ported from the Enterprise package's enterprise.mjs + the CODEX
// Enterprise 2.0 backlog. AGENTS.md rule honoured throughout: generic
// records are never described as complete business workflows, payment
// and telemetry success are never faked, money stays in integer cents.

// ─── The 16 systems (enterprise.mjs, exact) ─────────────────────────
// The dedicated-workflow layer over the 25 modules: each system is a
// console section and a record flow over the modules listed. The
// workflows are record flows with the booking state machine where it
// applies — they are not more than that.

export const CARE360_SYSTEMS = [
  { id: 'Care', modules: ['memberships', 'maintenance', 'inspections'] },
  { id: 'Warranty', modules: ['warranty'] },
  { id: 'Repair', modules: ['repairs', 'estimates'] },
  { id: 'Predict', modules: ['observations', 'alerts'] },
  { id: 'Retail', modules: ['tradeins', 'replacements', 'parts'] },
  { id: 'Property', modules: ['properties'] },
  { id: 'Commercial', modules: ['equipment', 'properties', 'maintenance'] },
  { id: 'Parts', modules: ['parts'] },
  { id: 'Exchange', modules: ['partners', 'referrals', 'tradeins'] },
  { id: 'Rewards', modules: ['referrals'] },
  { id: 'Finance', modules: ['invoices', 'savings'] },
  { id: 'Passport', modules: ['appliances', 'service-history', 'warranty'] },
  { id: 'Quality', modules: ['inspections', 'training'] },
  { id: 'Intelligence', modules: ['observations', 'alerts', 'campaigns'] },
  { id: 'Partner', modules: ['partners', 'campaigns'] },
  { id: 'Lifecycle', modules: ['appliances', 'replacements', 'installations', 'service-history'] },
].map((s) => ({ ...s, layer: 'Dedicated-workflow layer over the 25 modules — record flows, not complete business workflows.' }));

// ─── Fixed-price packages (enterprise.mjs, exact; PROPOSED) ─────────

export const CARE360_PACKAGES = [
  ['Video consultation', 1900], ['Health assessment', 4900], ['Diagnostic visit', 8900],
  ['Refrigerator maintenance', 9900], ['Washer maintenance', 8900], ['Dryer maintenance', 8900],
  ['Dishwasher maintenance', 8900], ['Kitchen inspection', 14900], ['Whole-home inspection', 24900],
  ['Rental inspection', 14900],
].map(([name, priceCents]) => ({ name, priceCents, pricingStatus: 'proposed' }));

// ─── Repair cost screening (enterprise.mjs, exact port) ─────────────

export function care360RepairDecision(repair, replacement) {
  if (!Number.isSafeInteger(repair) || repair < 0 || !Number.isSafeInteger(replacement) || replacement <= 0) {
    throw fail(400, 'INVALID_COSTS', 'Invalid costs');
  }
  const ratio = repair / replacement;
  return {
    ratio,
    advice: ratio < 0.4 ? 'Consider repair' : ratio < 0.65 ? 'Compare options' : 'Consider replacement',
    disclaimer: 'Cost screening only; inspect condition, safety and remaining life.',
  };
}

// ─── Booking-record state machine (enterprise.mjs, exact port) ──────

export const CARE360_BOOKING_TRANSITIONS = {
  requested: ['scheduled', 'cancelled'],
  scheduled: ['active', 'cancelled'],
  active: ['completed', 'attention'],
  attention: ['scheduled', 'cancelled'],
  completed: [],
  cancelled: [],
};

export function care360Transition(current, next) {
  return (CARE360_BOOKING_TRANSITIONS[current] || []).includes(next);
}

export async function transitionCare360Booking(recordId, nextStatus, actorId) {
  if (typeof nextStatus !== 'string' || !CARE360_STATUSES.includes(nextStatus)) {
    throw fail(400, 'INVALID_STATUS', `status must be one of: ${CARE360_STATUSES.join(', ')}`);
  }
  const record = await care360Repo.getRecord(recordId);
  if (!record || record.kind !== 'bookings') {
    throw fail(404, 'BOOKING_NOT_FOUND', 'No 360 Care booking record with that id');
  }
  if (!care360Transition(record.status, nextStatus)) {
    throw fail(409, 'INVALID_TRANSITION', `A booking record cannot move from ${record.status} to ${nextStatus}`);
  }
  const result = await care360Repo.transitionRecordStatus(recordId, nextStatus, actorId);
  if (result.missing) throw fail(404, 'BOOKING_NOT_FOUND', 'No 360 Care booking record with that id');
  if (result.conflict) {
    throw fail(409, 'TRANSITION_CONFLICT', 'The booking record changed while the transition was being applied — re-read and retry');
  }
  return { ...result.record, transitionFrom: result.from, bookOsNote: 'This transition moves a 360 Care booking RECORD only. Book OS remains the single authority for real bookings; nothing is dispatched from here.' };
}

// ─── Promotional credit ledger (enterprise.mjs semantics) ───────────

export function care360CreditBalance(entries) {
  return entries.reduce((sum, e) => {
    if (!Number.isSafeInteger(e) || !Number.isSafeInteger(sum + e) || sum + e < 0) {
      throw fail(400, 'INVALID_LEDGER', 'Invalid ledger');
    }
    return sum + e;
  }, 0);
}

export async function grantCare360Credit(body, actorId) {
  return applyCredit(body, 'grant', actorId);
}

export async function redeemCare360Credit(body, actorId) {
  return applyCredit(body, 'redemption', actorId);
}

async function applyCredit(body, type, actorId) {
  if (!isPlainObject(body)) throw fail(400, 'INVALID_CREDIT', 'A credit body is required');
  if (typeof body.accountId !== 'string' || !UUID_RE.test(body.accountId)) {
    throw fail(400, 'INVALID_CREDIT', 'accountId must be the Service OS account id (uuid)');
  }
  if (!Number.isSafeInteger(body.amountCents) || body.amountCents <= 0) {
    throw fail(400, 'INVALID_CREDIT', 'amountCents must be a positive integer (cents)');
  }
  if (typeof body.idempotencyKey !== 'string' || body.idempotencyKey.length < 1 || body.idempotencyKey.length > 200) {
    throw fail(400, 'INVALID_CREDIT', 'idempotencyKey is required (1..200 characters)');
  }
  const note = body.note ?? '';
  if (typeof note !== 'string' || note.length > 1000) {
    throw fail(400, 'INVALID_CREDIT', 'note must be a string of at most 1000 characters');
  }
  let expiresAt = null;
  if (body.expiresAt !== undefined && body.expiresAt !== null) {
    if (typeof body.expiresAt !== 'string' || Number.isNaN(Date.parse(body.expiresAt))) {
      throw fail(400, 'INVALID_CREDIT', 'expiresAt must be an ISO timestamp (expiry disclosure)');
    }
    expiresAt = body.expiresAt;
  }
  const signed = type === 'grant' ? body.amountCents : -body.amountCents;
  // Validate the whole ledger with the source's creditBalance()
  // semantics before appending (the repo re-checks transactionally).
  // Entries list newest-first; the running-balance check must run in
  // append (chronological) order, so reverse before validating.
  const existing = await care360Repo.listCreditEntries(body.accountId, 1000);
  care360CreditBalance([...existing.map((e) => e.amountCents).reverse(), signed]);
  const result = await care360Repo.appendCreditEntry({
    accountId: body.accountId,
    type,
    amountCents: signed,
    idempotencyKey: body.idempotencyKey,
    note,
    expiresAt,
  }, actorId);
  const balance = result.balance ?? (await care360Repo.creditBalance(body.accountId));
  return {
    entry: result.entry,
    duplicate: result.duplicate,
    balanceCents: balance,
    label: 'Promotional credit — noncash promotional units, never money. The platform does not hold customer savings.',
  };
}

export async function care360CreditAccount(accountId) {
  if (!UUID_RE.test(accountId || '')) throw fail(400, 'INVALID_CREDIT', 'accountId must be the Service OS account id (uuid)');
  const entries = await care360Repo.listCreditEntries(accountId);
  return {
    accountId,
    balanceCents: care360CreditBalance(entries.map((e) => e.amountCents).reverse()),
    entries,
    label: 'Promotional credit ledger — append-only, noncash, idempotent. Balance can never go negative. Grants carry an expiry disclosure (expiresAt).',
  };
}

// ─── Enterprise 2.0: brands, white-label, marketplace, family ───────

export const CARE360_TOP_SPEED_ONE = 'Top Speed One is the existing Service OS account. The accountId on every 360 Care record IS the customer\u2019s Top Speed One identity — no second account system exists or is built here.';

export const CARE360_BRANDS = [
  ['SpeedPass', 'Passport identity across care records'], ['OnDemand', 'On-demand service requests (records)'],
  ['365', 'Year-round care coverage records'], ['Bank', 'Savings tracking only — no funds held'],
  ['Rewards', 'Promotional credit and referral records'], ['Bundle', 'Bundled package records (PROPOSED pricing)'],
  ['Share', 'Household sharing permission records'], ['Access', 'Access and revocation records'],
  ['Now', 'Immediate-request records'], ['Direct', 'Direct booking-reference records'],
  ['Quote', 'Estimate and quote-comparison records'], ['Match', 'Partner matching records — no fabricated availability'],
  ['Second', 'Second-opinion consultation records'], ['Care Home', 'Whole-home care records'],
  ['Business', 'Commercial account records'], ['Rental', 'Rental property and inspection records'],
  ['Retail', 'Retail trade-in and replacement records'], ['Certified', 'Certification and training records'],
  ['Transfer', 'Ownership transfer records'], ['Concierge', 'Concierge consultation records'],
].map(([name, scope]) => ({ name, scope, layer: 'Catalog brand entry over the 16 systems and 25 modules — a brand entry, not a separate product.' }));

export const CARE360_WHITELABEL_TIERS = [
  { id: 'white-label-49', priceCents: 4900, label: '$49' },
  { id: 'white-label-149', priceCents: 14900, label: '$149' },
  { id: 'white-label-299', priceCents: 29900, label: '$299' },
  { id: 'white-label-999-plus', priceCents: 99900, label: '$999+', plus: true },
].map((t) => ({
  ...t,
  pricingStatus: 'proposed',
  note: 'PROPOSED tier. Tenant branding and domain-verification are records only — domainVerified on a record is a recorded state, not a DNS check performed by this module.',
}));

export const CARE360_MARKETPLACE_STAGES = [
  'consented-request', 'scoped-bid', 'comparison', 'quote-approved', 'completion-documentation', 'dispute',
];

export const CARE360_MARKETPLACE_FLOW = {
  stages: CARE360_MARKETPLACE_STAGES,
  note: 'Marketplace flow as records: a consented request, scoped bids (estimate records carrying meta.requestRef and meta.marketplaceStage), comparison, ONE quote approved transactionally (the other bids are superseded in the same transaction), completion documentation and a dispute record. No fabricated ratings or provider availability — availability is whatever partner records say.',
};

export async function approveCare360MarketplaceQuote(estimateId, actorId) {
  if (!UUID_RE.test(estimateId || '')) throw fail(400, 'INVALID_RECORD', 'estimateId must be a record id (uuid)');
  const result = await care360Repo.approveMarketplaceQuote(estimateId, actorId);
  if (result.missing) throw fail(404, 'ESTIMATE_NOT_FOUND', 'No estimate record with that id');
  return { ...result.record, flow: CARE360_MARKETPLACE_FLOW.note };
}

export async function revokeCare360HouseholdPermission(recordId, actorId) {
  if (!UUID_RE.test(recordId || '')) throw fail(400, 'INVALID_RECORD', 'recordId must be a record id (uuid)');
  const record = await care360Repo.getRecord(recordId);
  if (!record || record.meta?.flow !== 'family-account') {
    throw fail(404, 'HOUSEHOLD_RECORD_NOT_FOUND', 'No household permission record with that id');
  }
  if (record.status === 'cancelled') {
    return { ...record, revoked: true, alreadyRevoked: true };
  }
  if (record.status !== 'active') {
    throw fail(409, 'INVALID_TRANSITION', `A household permission in status ${record.status} cannot be revoked`);
  }
  const result = await care360Repo.setRecordStatusWithAudit(recordId, 'cancelled', 'family-revoke', actorId);
  if (result.missing) throw fail(404, 'HOUSEHOLD_RECORD_NOT_FOUND', 'No household permission record with that id');
  if (result.conflict) throw fail(409, 'TRANSITION_CONFLICT', 'The record changed while the revocation was being applied — re-read and retry');
  return { ...result.record, revoked: true };
}

// ─── Industry intelligence (consent + anonymization + sample gate) ──

export const CARE360_INTELLIGENCE_MIN_SAMPLE = 30;

export async function care360Intelligence() {
  const counts = await care360Repo.countByKind();
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const base = {
    consent: 'Aggregates are computed only over records created under the platform\u2019s consent terms.',
    anonymization: 'Aggregates carry counts only — no account ids, no record titles, no customer data.',
    biasDisclosure: 'Record aggregates reflect what staff have entered into 360 Care. They are operational counts, not market research, and are biased toward entered records.',
    minimumSampleSize: CARE360_INTELLIGENCE_MIN_SAMPLE,
  };
  if (total < CARE360_INTELLIGENCE_MIN_SAMPLE) {
    return { ...base, withheld: true, reason: `Below the minimum sample size (${total} of ${CARE360_INTELLIGENCE_MIN_SAMPLE} records) — aggregates are withheld rather than published on a thin sample.` };
  }
  return { ...base, withheld: false, totalRecords: total, countsByKind: counts };
}

// ─── Console aggregate ──────────────────────────────────────────────

export async function care360Console() {
  const counts = await care360Repo.countByKind();
  const totalRecords = Object.values(counts).reduce((a, b) => a + b, 0);
  const auditCount = await care360Repo.countAudit();
  const recentAudit = await care360Repo.listAudit(50);
  const membershipView = await care360Memberships(null);
  const appliances = await care360Repo.listRecords('appliances', null, 200);
  const equipment = await care360Repo.listRecords('equipment', null, 200);
  const assetHealth = [];
  for (const asset of [...appliances, ...equipment]) {
    const observations = await care360Repo.listRecordsByAsset(asset.id, 'observations');
    if (!observations.length) continue;
    const scores = observations.map((o) => o.meta?.score).filter((s) => typeof s === 'number');
    assetHealth.push({
      assetId: asset.id,
      careRef: asset.careRef,
      title: asset.title,
      accountId: asset.accountId,
      observations: observations.length,
      healthScore: care360Health(scores),
    });
  }
  const sensorObservations = [];
  for (const asset of [...appliances, ...equipment]) {
    const observations = await care360Repo.listRecordsByAsset(asset.id, 'observations');
    for (const o of observations) if (o.meta?.sensorVerified === true) sensorObservations.push(o);
  }
  return {
    modules: CARE360_MODULES,
    statuses: CARE360_STATUSES,
    counts,
    totalRecords,
    auditCount,
    recentAudit,
    plans: CARE360_PLANS,
    disclaimer: CARE360_DISCLAIMER,
    legalGate: CARE360_LEGAL_GATE,
    families: CARE360_FAMILIES,
    integrations: CARE360_INTEGRATIONS,
    memberships: membershipView.memberships,
    assetHealth,
    healthLabel: 'Health score — the mean of recorded observation scores. It is not a failure probability.',
    enterprise: {
      systems: CARE360_SYSTEMS,
      packages: CARE360_PACKAGES,
      pricingStatus: 'proposed',
      brands: CARE360_BRANDS,
      whiteLabelTiers: CARE360_WHITELABEL_TIERS,
      topSpeedOne: CARE360_TOP_SPEED_ONE,
      marketplace: CARE360_MARKETPLACE_FLOW,
      bookingTransitions: CARE360_BOOKING_TRANSITIONS,
      monitoring: {
        sensorVerifiedObservations: sensorObservations.length,
        note: 'Predictive monitoring surfaces ONLY sensor-verified observation records (meta.sensorVerified) with timestamps, confidence, escalation and human-review flags. Staff-entered observations are records, not telemetry.',
      },
      guarantees: 'Guarantees are document records only (warranty records with meta.flow = guarantee-document) and carry the legal-review gate — no guarantee is issued or promised from this console.',
    },
    notes: {
      records: 'Records are care records only — not real bookings, payments, subscriptions or technician assignments. Book OS is the single booking authority.',
      isolation: 'Every record is isolated by accountId — the existing Service OS customer account. Staff act on behalf of the account; one account\u2019s records are never listed under another.',
      audit: 'Every record creation, booking-record transition, credit grant/redemption, quote approval and household revocation writes an audit entry.',
    },
  };
}

export async function care360Catalog() {
  return {
    modules: CARE360_MODULES,
    statuses: CARE360_STATUSES,
    plans: CARE360_PLANS,
    disclaimer: CARE360_DISCLAIMER,
    legalGate: CARE360_LEGAL_GATE,
    families: CARE360_FAMILIES,
    integrations: CARE360_INTEGRATIONS,
    enterprise: {
      systems: CARE360_SYSTEMS,
      packages: CARE360_PACKAGES,
      pricingStatus: 'proposed',
      brands: CARE360_BRANDS,
      whiteLabelTiers: CARE360_WHITELABEL_TIERS,
      topSpeedOne: CARE360_TOP_SPEED_ONE,
      marketplace: CARE360_MARKETPLACE_FLOW,
      bookingTransitions: CARE360_BOOKING_TRANSITIONS,
    },
  };
}
