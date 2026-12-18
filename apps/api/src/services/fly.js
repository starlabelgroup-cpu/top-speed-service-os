// ─── FLY Network service (PT-375, 2026-12-08) ────────────────────────────
// The owned-network serving layer ported faithfully from the FLY starter
// (server.py) into the Service OS, inside the PT-371 workflow: create →
// submit → OWNER-only approve → activate (capacity reservation + ledger
// RESERVE) → serve (least-progress campaign, HMAC-signed token) →
// measure (nonce-deduped impressions/clicks, 300s token window) →
// reconcile (integer-cent accrual + refund credit). FLY is the serving
// layer behind the Ad Network's PUBLISHER_NETWORK channel — it does not
// rebuild the Ad Network's campaign system of record.
//
// Standing honesty rules for this module:
//  - every delivery event is billable: false — serving runs only
//    against DEMO placements or owner-activated placements, and all
//    events are demo/nonbillable;
//  - FlyPay is LEDGER-ONLY: integer-cent ledger records, no payment
//    rails, no charges, no payouts (Stripe stays NOT_CONNECTED);
//  - the publisher/network split is UNSET — split columns stay null
//    until the Owner sets the split (blueprint offers competing examples);
//  - the FLY rate card is PROPOSED data only and is used in NO
//    computation here; activation of real placements is owner-only.

import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { flyRepo } from '../db/flyRepo.js';
import { ALL_NAMES, COLLISIONS, FAMILIES, FLY_REGISTRY_NOTE, INTERNAL_PARTNERS } from '../data/flyRegistry.js';
import { FLY_RATE_CARD, FLY_RATE_CARD_STATUS } from '../data/flyRateCard.js';
import { flyGlobalSummary } from './flyGlobal.js';

export const FLY_SYNTHETIC_CAPACITY = 100000;
export const FLY_TOKEN_TTL_SECONDS = 300;

export const FLY_SERVING_NOTE = 'Serving is demo/nonbillable: every delivery event carries billable=false, and serving runs only against DEMO placements or placements an owner activated.';
export const FLY_PAY_NOTE = 'FlyPay is ledger-only (no payment rails): the ledger records integer-cent reserves, accruals and refund credits — no charge or payout is possible from this module.';
export const FLY_PLACEMENT_ACTIVATION_NOTE = 'Activation of real placements is owner-only (COMPANY_OWNER / PLATFORM_ADMIN).';

// Token secret: FLY_TOKEN_SECRET when set; otherwise a per-process
// random secret — matching the starter's semantics, where the key is
// generated at process start, so tokens expire on restart when no env
// secret is configured.
const TOKEN_SECRET = process.env.FLY_TOKEN_SECRET || randomBytes(32).toString('hex');

function fail(status, code, message, extra) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  if (extra) Object.assign(err, extra);
  return err;
}

function tokenFor(campaignId, nonce) {
  return createHmac('sha256', TOKEN_SECRET).update(`${campaignId}:${nonce}`).digest('hex');
}

function tokenMatches(campaignId, nonce, supplied) {
  if (typeof supplied !== 'string') return false;
  const expected = Buffer.from(tokenFor(campaignId, nonce), 'utf8');
  const actual = Buffer.from(supplied, 'utf8');
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function epochSeconds() {
  return Math.floor(Date.now() / 1000);
}

// ─── Validation (the starter's create() bounds) ─────────────────────

export function validateFlyCampaignInput(input) {
  const errors = [];
  if (typeof input?.title !== 'string' || input.title.trim().length < 1 || input.title.trim().length > 200) {
    errors.push('title must be a string of 1..200 characters');
  }
  if (typeof input?.market !== 'string' || input.market.trim().length < 1 || input.market.trim().length > 100) {
    errors.push('market must be a string of 1..100 characters');
  }
  if (!Number.isInteger(input?.target) || input.target < 1 || input.target > 1000000) {
    errors.push('target must be an integer of 1..1000000');
  }
  if (!Number.isInteger(input?.budgetCents) || input.budgetCents < 1 || input.budgetCents > 10000000) {
    errors.push('budgetCents must be an integer of 1..10000000');
  }
  return { valid: errors.length === 0, errors };
}

function validationOf(campaign) {
  return validateFlyCampaignInput(campaign);
}

function progressOf(campaign) {
  return {
    delivered: campaign.delivered,
    target: campaign.target,
    remaining: Math.max(0, campaign.target - campaign.delivered),
    ratio: campaign.target > 0 ? campaign.delivered / campaign.target : 0,
    percent: campaign.target > 0 ? Math.floor((campaign.delivered / campaign.target) * 100) : 0,
    clicks: campaign.clicks,
  };
}

async function requireCampaign(id) {
  const campaign = await flyRepo.getCampaign(id);
  if (!campaign) throw fail(404, 'CAMPAIGN_NOT_FOUND', 'FLY campaign not found');
  return campaign;
}

async function requirePlacement(id) {
  const placement = await flyRepo.getPlacement(id);
  if (!placement) throw fail(404, 'PLACEMENT_NOT_FOUND', 'FLY placement not found');
  return placement;
}

async function capacityUsed(excludeCampaignId = null) {
  const campaigns = await flyRepo.listCampaigns();
  let used = 0;
  for (const c of campaigns) {
    if (c.status !== 'ACTIVE') continue;
    if (excludeCampaignId && c.id === excludeCampaignId) continue;
    used += Math.max(0, c.target - c.delivered);
  }
  return used;
}

async function assertCapacity(campaign) {
  const used = await capacityUsed(campaign.id);
  const remaining = Math.max(0, campaign.target - campaign.delivered);
  if (used + remaining > FLY_SYNTHETIC_CAPACITY) {
    throw fail(409, 'CAPACITY_EXCEEDED', 'Synthetic capacity exceeded');
  }
}

// ─── Ledger / reconcile ─────────────────────────────────────────────

function accruedFor(campaign, delivered) {
  return Math.floor((campaign.budgetCents * delivered) / campaign.target);
}

async function ledgerTotals(campaignId) {
  const entries = await flyRepo.listLedger(campaignId);
  const totals = { RESERVE: 0, DELIVERY_ACCRUAL: 0, REFUND_CREDIT: 0, entries: entries.length };
  for (const entry of entries) totals[entry.type] = (totals[entry.type] || 0) + entry.amountCents;
  return { entries, totals };
}

/**
 * Reconcile is idempotent: with no new delivery since the last
 * reconcile it writes nothing. Accrual delta is computed from
 * lastReconciledDelivered. A REFUND_CREDIT of budgetCents − totalAccrued
 * is written once, when the campaign is COMPLETED, or PAUSED with
 * delivered < target, and no refund credit exists yet.
 */
export async function reconcileFlyCampaign(id) {
  const campaign = await requireCampaign(id);
  const { entries, totals } = await ledgerTotals(id);
  const written = [];
  const accruedNow = accruedFor(campaign, campaign.delivered);
  const accruedBefore = accruedFor(campaign, campaign.lastReconciledDelivered);
  const delta = accruedNow - accruedBefore;
  let totalAccrued = totals.DELIVERY_ACCRUAL;
  if (delta > 0) {
    const entry = await flyRepo.createLedgerEntry({
      campaignId: id,
      type: 'DELIVERY_ACCRUAL',
      amountCents: delta,
      deliveredCount: campaign.delivered,
      note: `Delivery accrual for ${campaign.delivered - campaign.lastReconciledDelivered} newly delivered impressions (${campaign.flyRef}).`,
    });
    written.push(entry);
    totalAccrued += delta;
  }
  let refundCredited = entries.some((e) => e.type === 'REFUND_CREDIT');
  const refundDue = campaign.budgetCents - totalAccrued;
  if (!refundCredited && refundDue > 0 && campaign.delivered < campaign.target
    && (campaign.status === 'COMPLETED' || campaign.status === 'PAUSED')) {
    const entry = await flyRepo.createLedgerEntry({
      campaignId: id,
      type: 'REFUND_CREDIT',
      amountCents: refundDue,
      deliveredCount: campaign.delivered,
      note: `Refund credit for undelivered balance on ${campaign.flyRef} (${campaign.status.toLowerCase()} at ${campaign.delivered}/${campaign.target}).`,
    });
    written.push(entry);
    refundCredited = true;
  }
  let updated = campaign;
  if (delta > 0 || campaign.lastReconciledDelivered !== campaign.delivered) {
    updated = await flyRepo.updateCampaign(id, { lastReconciledDelivered: campaign.delivered });
  }
  const after = await ledgerTotals(id);
  return {
    campaign: updated,
    written,
    accruedCents: after.totals.DELIVERY_ACCRUAL,
    refundCreditedCents: after.totals.REFUND_CREDIT,
    ledger: after,
  };
}

// ─── Campaign workflow ──────────────────────────────────────────────

export async function createFlyCampaign(input, createdById = null) {
  const validation = validateFlyCampaignInput(input);
  if (!validation.valid) {
    throw fail(400, 'INVALID_CAMPAIGN', 'Invalid FLY campaign', { validation });
  }
  const campaign = await flyRepo.createCampaign({
    title: input.title.trim(),
    market: input.market.trim(),
    target: input.target,
    budgetCents: input.budgetCents,
    cpmCents: input.cpmCents ?? 500,
    durationDays: input.durationDays ?? 7,
    creative: input.creative ?? null,
    notes: input.notes ?? null,
    status: 'DRAFT',
    createdById: createdById ?? null,
  });
  return { campaign, validation };
}

export async function getFlyCampaign(id) {
  const campaign = await requireCampaign(id);
  const { totals } = await ledgerTotals(id);
  return { campaign, validation: validationOf(campaign), progress: progressOf(campaign), ledgerTotals: totals };
}

export async function submitFlyCampaign(id) {
  const campaign = await requireCampaign(id);
  if (campaign.status !== 'DRAFT') throw fail(409, 'NOT_DRAFT', 'Only a DRAFT campaign can be submitted for approval');
  const validation = validationOf(campaign);
  if (!validation.valid) throw fail(400, 'INVALID_CAMPAIGN', 'Campaign failed validation and cannot be submitted', { validation });
  const updated = await flyRepo.updateCampaign(id, { status: 'PENDING_APPROVAL' });
  return { campaign: updated, validation, message: 'Submitted for owner approval.' };
}

export async function decideFlyCampaign(id, { decision, decidedById } = {}) {
  const campaign = await requireCampaign(id);
  if (campaign.status !== 'PENDING_APPROVAL') {
    throw fail(409, 'NOT_PENDING_APPROVAL', 'Campaign is not pending approval');
  }
  const approved = decision === 'approve';
  const updated = await flyRepo.updateCampaign(id, {
    status: approved ? 'APPROVED' : 'REJECTED',
    decidedById: decidedById ?? null,
    decidedAt: new Date().toISOString(),
  });
  return { campaign: updated };
}

export async function activateFlyCampaign(id) {
  const campaign = await requireCampaign(id);
  if (campaign.status !== 'APPROVED') {
    throw fail(409, 'APPROVAL_REQUIRED', 'Campaign must be APPROVED before activation');
  }
  await assertCapacity(campaign);
  const updated = await flyRepo.updateCampaign(id, { status: 'ACTIVE' });
  const reserve = await flyRepo.createLedgerEntry({
    campaignId: id,
    type: 'RESERVE',
    amountCents: campaign.budgetCents,
    deliveredCount: campaign.delivered,
    note: `Budget reserved at activation for ${campaign.flyRef}. Ledger-only — no payment rails.`,
  });
  return { campaign: updated, ledgerEntry: reserve };
}

export async function pauseFlyCampaign(id) {
  const campaign = await requireCampaign(id);
  if (campaign.status !== 'ACTIVE') throw fail(409, 'NOT_ACTIVE', 'Only an ACTIVE campaign can be paused');
  const updated = await flyRepo.updateCampaign(id, { status: 'PAUSED' });
  const reconciliation = await reconcileFlyCampaign(id);
  return { campaign: reconciliation.campaign ?? updated, reconciliation };
}

export async function resumeFlyCampaign(id) {
  const campaign = await requireCampaign(id);
  if (campaign.status !== 'PAUSED') throw fail(409, 'NOT_PAUSED', 'Only a PAUSED campaign can be resumed');
  await assertCapacity(campaign);
  const updated = await flyRepo.updateCampaign(id, { status: 'ACTIVE' });
  return { campaign: updated };
}

export async function listFlyLedger(id) {
  const campaign = await requireCampaign(id);
  const { entries, totals } = await ledgerTotals(id);
  return {
    campaignId: campaign.id,
    flyRef: campaign.flyRef,
    entries,
    totals,
    split: { publisherShareCents: null, networkShareCents: null, note: 'Publisher/network split is unset — split fields stay null until the Owner sets the split.' },
  };
}

// ─── Placements ─────────────────────────────────────────────────────

export async function createFlyPlacement(input) {
  const placement = await flyRepo.createPlacement({
    name: input.name,
    surface: input.surface,
    format: input.format ?? 'card',
    status: 'DRAFT',
  });
  return { placement };
}

export async function listFlyPlacements() {
  return { placements: await flyRepo.listPlacements() };
}

export async function activateFlyPlacement(id) {
  const placement = await requirePlacement(id);
  if (placement.status !== 'DRAFT') throw fail(409, 'NOT_DRAFT', 'Only a DRAFT placement can be activated');
  const updated = await flyRepo.updatePlacement(id, { status: 'ACTIVE' });
  return { placement: updated };
}

export async function pauseFlyPlacement(id) {
  const placement = await requirePlacement(id);
  if (placement.status !== 'ACTIVE' && placement.status !== 'DEMO') {
    throw fail(409, 'NOT_ACTIVE', 'Only an ACTIVE or DEMO placement can be paused');
  }
  const updated = await flyRepo.updatePlacement(id, { status: 'PAUSED' });
  return { placement: updated };
}

// ─── Serve + measure (public, placement-keyed) ──────────────────────

/**
 * Budget guard (PT-376, ported from the Fly Global starter's serve()):
 * the next impression is affordable only while
 * (delivered + 1) × cpmCents ≤ budgetCents × 1000 — the starter's exact
 * exhaustion test (its test_budget: a 1¢ budget at 1000¢ CPM serves
 * once, then refuses). A campaign that fails the guard stops serving
 * even if delivered < target; the guard never touches the ledger —
 * reconciliation still settles what was actually delivered.
 */
export function budgetAllowsNextImpression(campaign) {
  return (campaign.delivered + 1) * campaign.cpmCents <= campaign.budgetCents * 1000;
}

/**
 * Serve: among ACTIVE campaigns in the market with delivered < target
 * that still pass the budget guard, pick the lowest delivered/target
 * ratio, tie-break by campaign id (the starter's ORDER BY). Unknown,
 * DRAFT or PAUSED placement keys, and markets with no eligible
 * campaign, return { empty: true }.
 */
export async function serveFly({ placementKey, market } = {}) {
  const placement = typeof placementKey === 'string' ? await flyRepo.getPlacementByKey(placementKey) : null;
  if (!placement || (placement.status !== 'DEMO' && placement.status !== 'ACTIVE')) {
    return { empty: true };
  }
  const campaigns = (await flyRepo.listCampaigns())
    .filter((c) => c.status === 'ACTIVE' && c.market === market && c.delivered < c.target && budgetAllowsNextImpression(c))
    .sort((a, b) => {
      const ratioDiff = (a.delivered / a.target) - (b.delivered / b.target);
      if (ratioDiff !== 0) return ratioDiff;
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    });
  const campaign = campaigns[0];
  if (!campaign) return { empty: true };
  const nonce = randomBytes(16).toString('hex');
  await flyRepo.createServeRequest({
    nonce,
    campaignId: campaign.id,
    placementId: placement.id,
    createdAt: epochSeconds(),
  });
  return {
    campaignId: campaign.id,
    flyRef: campaign.flyRef,
    title: campaign.title,
    creative: campaign.creative ?? null,
    market: campaign.market,
    nonce,
    token: tokenFor(campaign.id, nonce),
    label: 'Sponsored',
    billable: false,
    simulation: placement.status === 'DEMO',
  };
}

async function verifyServeRequest({ campaignId, nonce, token }) {
  if (typeof campaignId !== 'string' || typeof nonce !== 'string' || typeof token !== 'string'
    || !tokenMatches(campaignId, nonce, token)) {
    throw fail(400, 'INVALID_TOKEN', 'Invalid token');
  }
  const request = await flyRepo.getServeRequest(nonce);
  if (!request || request.campaignId !== campaignId || epochSeconds() - request.createdAt > FLY_TOKEN_TTL_SECONDS) {
    throw fail(400, 'EXPIRED_OR_UNKNOWN_REQUEST', 'Expired or unknown request');
  }
  return request;
}

export async function recordFlyImpression(input = {}) {
  const request = await verifyServeRequest(input);
  const existing = await flyRepo.getEvent(input.nonce, 'IMPRESSION');
  if (existing) return { accepted: false, duplicate: true, billable: false };
  const campaign = await flyRepo.getCampaign(input.campaignId);
  if (!campaign || campaign.status !== 'ACTIVE' || campaign.delivered >= campaign.target) {
    throw fail(400, 'CAMPAIGN_UNAVAILABLE', 'Campaign unavailable');
  }
  if (!budgetAllowsNextImpression(campaign)) {
    // The Global starter's serve-time exhaustion, enforced again at
    // record time so a token issued just before exhaustion cannot
    // push delivery past the campaign budget.
    throw fail(400, 'BUDGET_EXHAUSTED', 'Campaign budget exhausted');
  }
  const { duplicate } = await flyRepo.createEvent({
    nonce: input.nonce,
    campaignId: campaign.id,
    placementId: request.placementId,
    type: 'IMPRESSION',
    billable: false,
  });
  if (duplicate) return { accepted: false, duplicate: true, billable: false };
  const delivered = campaign.delivered + 1;
  const completed = delivered >= campaign.target;
  const updated = await flyRepo.updateCampaign(campaign.id, {
    delivered,
    ...(completed ? { status: 'COMPLETED' } : {}),
  });
  if (completed) await reconcileFlyCampaign(campaign.id);
  return { accepted: true, duplicate: false, billable: false, delivered: updated.delivered, status: updated.status };
}

export async function recordFlyClick(input = {}) {
  const request = await verifyServeRequest(input);
  const existing = await flyRepo.getEvent(input.nonce, 'CLICK');
  if (existing) return { accepted: false, duplicate: true, billable: false };
  const campaign = await flyRepo.getCampaign(input.campaignId);
  if (!campaign) throw fail(400, 'CAMPAIGN_UNAVAILABLE', 'Campaign unavailable');
  const { duplicate } = await flyRepo.createEvent({
    nonce: input.nonce,
    campaignId: campaign.id,
    placementId: request.placementId,
    type: 'CLICK',
    billable: false,
  });
  if (duplicate) return { accepted: false, duplicate: true, billable: false };
  const updated = await flyRepo.updateCampaign(campaign.id, { clicks: campaign.clicks + 1 });
  return { accepted: true, duplicate: false, billable: false, clicks: updated.clicks };
}

// ─── Registry + rate card ───────────────────────────────────────────

export function flyRegistry() {
  return {
    status: 'SPECIFICATION_ONLY',
    note: FLY_REGISTRY_NOTE,
    count: ALL_NAMES.length,
    families: FAMILIES,
    allNames: ALL_NAMES,
    collisions: COLLISIONS,
    internalPartners: INTERNAL_PARTNERS,
    internalPartnerNote: 'Internal partners named by the blueprint; none is connected by this build.',
  };
}

export function flyRateCard() {
  return FLY_RATE_CARD;
}

// ─── Seed + console ─────────────────────────────────────────────────

export const FLY_DEMO_PLACEMENT_KEY = 'flywall-demo';
export const FLY_PILOT_TITLE = 'GET TOP SPEED — Top Speed Appliance';

/**
 * Seed (PT-371 style, called from flyConsole): the DEMO FlyWall
 * placement for the console preview (find-or-create by its fixed key)
 * and, when no FlyCampaign exists at all, the blueprint §05 Top Speed
 * pilot as a DRAFT campaign. The proposed "$25 off eligible repair"
 * line lives ONLY in the campaign notes, marked PROPOSED and not
 * approved — it is never in served creative. Born DRAFT: no actual
 * campaign launched.
 */
export async function seedFlyDemo() {
  let placement = await flyRepo.getPlacementByKey(FLY_DEMO_PLACEMENT_KEY);
  if (!placement) {
    placement = await flyRepo.createPlacement({
      name: 'FlyWall — console demo',
      surface: 'FlyOS console preview',
      format: 'card',
      placementKey: FLY_DEMO_PLACEMENT_KEY,
      status: 'DEMO',
    });
  }
  const campaigns = await flyRepo.listCampaigns();
  if (campaigns.length === 0) {
    await flyRepo.createCampaign({
      title: FLY_PILOT_TITLE,
      market: 'Lauderhill',
      target: 10000,
      budgetCents: 5000,
      cpmCents: 500,
      durationDays: 7,
      creative: {
        headline: 'GET TOP SPEED',
        advertiser: 'Top Speed Appliance',
        sizes: ['728x90', '300x250', '1080x1350', '1080x1920'],
        landing: '/book',
      },
      notes: 'Blueprint §05 pilot draft. PROPOSED creative line, NOT approved, do not serve: "$25 off eligible repair" (blueprint marks it subject to approval). No actual campaign launched.',
      status: 'DRAFT',
    });
  }
  return placement;
}

export async function flyConsole() {
  await seedFlyDemo();
  const campaigns = await flyRepo.listCampaigns();
  const summaries = [];
  for (const campaign of campaigns) {
    const { totals } = await ledgerTotals(campaign.id);
    summaries.push({
      ...campaign,
      validation: validationOf(campaign),
      progress: progressOf(campaign),
      ledgerTotals: totals,
    });
  }
  const placements = await flyRepo.listPlacements();
  const used = await capacityUsed();
  const global = await flyGlobalSummary();
  return {
    generatedAt: new Date().toISOString(),
    campaigns: summaries,
    placements,
    capacity: { used, cap: FLY_SYNTHETIC_CAPACITY },
    global,
    registryCount: ALL_NAMES.length,
    rateCardStatus: FLY_RATE_CARD_STATUS,
    approvalRule: 'Campaigns are created and submitted by staff; approval and rejection are owner-only (COMPANY_OWNER / PLATFORM_ADMIN) and the decider is taken from the signed-in session, never the request body. Activation of real placements is owner-only.',
    notes: [FLY_SERVING_NOTE, FLY_PAY_NOTE, FLY_PLACEMENT_ACTIVATION_NOTE],
    servingNote: FLY_SERVING_NOTE,
    flyPayNote: FLY_PAY_NOTE,
    placementActivationNote: FLY_PLACEMENT_ACTIVATION_NOTE,
  };
}
