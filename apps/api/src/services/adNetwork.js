// ─── Ad Network service (PT-371, 2026-12-07) ─────────────────────────────
// The paid network-campaign layer ported from the Codex starter's model
// into the Service OS. This module is the system of record for paid
// campaign channel budgets, the ZIP launch gate, owner-only approval and
// conversion events. PUBLISHING HERE RECORDS WORKFLOW STATE ONLY — no ad
// account is contacted, no money is spent, and nothing is enabled or
// funded anywhere. Channel activation, budgets and funding in the ad
// accounts are the Owner's tap, always.

import { adNetworkRepo } from '../db/adNetworkRepo.js';
import { store } from '../data/store.js';

export const AD_NETWORK_CHANNELS = ['GOOGLE_SEARCH', 'PUBLISHER_NETWORK', 'SATELLITE_WEBSITES', 'SOCIAL_VIDEO'];

export const AD_NETWORK_EVENT_TYPES = [
  'AD_IMPRESSION', 'AD_CLICK', 'LANDING_PAGE_VIEW', 'BOOK_AI_STARTED',
  'LEAD_CREATED', 'LEAD_QUALIFIED', 'BOOKING_REQUESTED', 'BOOKING_CONFIRMED',
  'JOB_COMPLETED', 'REVENUE_RECORDED',
];

// Tracking events require consent; operational booking/job/revenue
// events are exempt (the starter's rule, with REVENUE_RECORDED carried
// as an operational event per the adoption spec).
const CONSENT_REQUIRED_EVENT_TYPES = new Set([
  'AD_IMPRESSION', 'AD_CLICK', 'LANDING_PAGE_VIEW', 'BOOK_AI_STARTED',
  'LEAD_CREATED', 'LEAD_QUALIFIED', 'BOOKING_REQUESTED',
]);

export const PUBLISH_STATE_ONLY_NOTE = 'Publishing records workflow state only — no ad account is contacted and no spend occurs. Channel activation, budgets and funding in the ad accounts are the Owner’s tap.';

function fail(status, code, message, extra) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  if (extra) Object.assign(err, extra);
  return err;
}

/**
 * Validation ported from the starter (apps/api/src/campaign.ts):
 * enabled channel budgets plus the reserve must equal the total budget
 * exactly (integer cents), and verified service ZIP codes are required
 * before launch — never inferred from city/state.
 */
export function validateAdNetworkCampaign(input) {
  const channelBudgets = Array.isArray(input?.channelBudgets) ? input.channelBudgets : [];
  const channelTotal = channelBudgets
    .filter((c) => c.enabled !== false)
    .reduce((sum, c) => sum + (Number(c.budgetCents) || 0), 0);
  const reserveCents = Number(input?.reserveCents) || 0;
  const totalBudgetCents = Number(input?.totalBudgetCents) || 0;
  const allocatedCents = channelTotal + reserveCents;
  const errors = [];
  if (allocatedCents !== totalBudgetCents) {
    errors.push(`Channel budgets plus reserve must equal total. Got ${allocatedCents}; expected ${totalBudgetCents} cents.`);
  }
  if (!Array.isArray(input?.serviceZipCodes) || input.serviceZipCodes.length === 0) {
    errors.push('Import verified service ZIP codes from Service OS before launch.');
  }
  return { valid: errors.length === 0, errors, allocatedCents };
}

function validationOf(campaign) {
  return validateAdNetworkCampaign({
    channelBudgets: campaign.channelBudgets || [],
    reserveCents: campaign.reserveCents,
    totalBudgetCents: campaign.totalBudgetCents,
    serviceZipCodes: campaign.serviceZipCodes || [],
  });
}

async function requireCampaign(id) {
  const campaign = await adNetworkRepo.getCampaign(id);
  if (!campaign) throw fail(404, 'CAMPAIGN_NOT_FOUND', 'Ad Network campaign not found');
  return campaign;
}

export async function createAdNetworkCampaign(input, createdById = null) {
  const data = {
    name: input.name,
    advertiser: input.advertiser ?? 'top_speed_appliance',
    objective: input.objective ?? 'BOOKINGS',
    currency: input.currency ?? 'USD',
    totalBudgetCents: input.totalBudgetCents,
    reserveCents: input.reserveCents ?? 0,
    durationDays: input.durationDays ?? 30,
    serviceAreaSource: input.serviceAreaSource ?? 'service_os',
    serviceZipCodes: input.serviceZipCodes ?? [],
    landingPage: input.landingPage ?? '/appliance-repair',
    primaryEvent: input.primaryEvent ?? 'BOOKING_CONFIRMED',
    createdById: createdById ?? null,
    channelBudgets: (input.channelBudgets || []).map((b) => ({
      channel: b.channel,
      budgetCents: b.budgetCents,
      enabled: b.enabled !== false,
    })),
  };
  const validation = validateAdNetworkCampaign(data);
  data.status = validation.valid ? 'DRAFT' : 'VALIDATION_FAILED';
  const campaign = await adNetworkRepo.createCampaign(data);
  return { campaign, validation };
}

export async function getAdNetworkCampaign(id) {
  const campaign = await requireCampaign(id);
  return { campaign, validation: validationOf(campaign) };
}

export async function validateAdNetworkCampaignById(id) {
  const campaign = await requireCampaign(id);
  const validation = validationOf(campaign);
  const status = validation.valid ? 'DRAFT' : 'VALIDATION_FAILED';
  // Re-validation only moves a campaign between DRAFT and
  // VALIDATION_FAILED — a campaign already in the approval/publish
  // workflow keeps its workflow state.
  const updated = (campaign.status === 'DRAFT' || campaign.status === 'VALIDATION_FAILED')
    ? await adNetworkRepo.updateCampaign(id, { status })
    : campaign;
  return { campaign: updated, validation };
}

export async function submitForApproval(id) {
  const campaign = await requireCampaign(id);
  const validation = validationOf(campaign);
  if (!validation.valid) {
    throw fail(409, 'VALIDATION_FAILED', 'Campaign failed validation and cannot be submitted for approval', { validation });
  }
  await adNetworkRepo.createApproval(id);
  const updated = await adNetworkRepo.updateCampaign(id, { status: 'PENDING_APPROVAL' });
  return { campaign: updated, validation, message: 'Submitted for human approval.' };
}

export async function decideApproval(id, { decision, approverId, note } = {}) {
  const campaign = await requireCampaign(id);
  if (campaign.status !== 'PENDING_APPROVAL') {
    throw fail(409, 'NOT_PENDING_APPROVAL', 'Campaign is not pending approval');
  }
  const approved = decision === 'approve';
  await adNetworkRepo.decidePendingApprovals(id, {
    status: approved ? 'APPROVED' : 'REJECTED',
    approverId: approverId ?? null,
    note: note ?? null,
  });
  const updated = await adNetworkRepo.updateCampaign(id, { status: approved ? 'APPROVED' : 'REJECTED' });
  return { campaign: updated };
}

export async function publishCampaign(id) {
  const campaign = await requireCampaign(id);
  if (campaign.status !== 'APPROVED') {
    throw fail(409, 'APPROVAL_REQUIRED', 'Campaign must be APPROVED before publishing');
  }
  const updated = await adNetworkRepo.updateCampaign(id, { status: 'PUBLISHING' });
  return { campaign: updated, note: PUBLISH_STATE_ONLY_NOTE, message: PUBLISH_STATE_ONLY_NOTE };
}

export async function ingestConversionEvent(input) {
  if (!AD_NETWORK_EVENT_TYPES.includes(input?.eventType)) {
    throw fail(400, 'INVALID_EVENT', 'Unknown Ad Network event type');
  }
  await requireCampaign(input.campaignId);
  if (CONSENT_REQUIRED_EVENT_TYPES.has(input.eventType) && input.consentGranted !== true) {
    throw fail(403, 'CONSENT_REQUIRED_FOR_TRACKING_EVENT', 'Tracking events require consentGranted=true');
  }
  const { event, duplicate } = await adNetworkRepo.createEvent({
    campaignId: input.campaignId,
    eventType: input.eventType,
    eventKey: input.eventKey,
    channel: input.channel ?? null,
    clickId: input.clickId ?? null,
    leadId: input.leadId ?? null,
    bookingId: input.bookingId ?? null,
    serviceJobId: input.serviceJobId ?? null,
    bookingReference: input.bookingReference ?? null,
    occurredAt: input.occurredAt ?? null,
    consentGranted: input.consentGranted === true,
    metadata: input.metadata ?? null,
  });
  return { event, eventId: event?.id ?? null, accepted: true, duplicate };
}

/**
 * Performance view: the budget, the REPORTED event counts, and the
 * VERIFIED count — BOOKING_CONFIRMED events whose bookingReference
 * matches a real booking record in the Service OS store (matched on
 * the booking's referenceCode). Spend and revenue are shown only from
 * verified integrations; none is connected here, so none is claimed.
 */
export async function performanceFor(id) {
  const campaign = await requireCampaign(id);
  const reported = await adNetworkRepo.countEventsByType(id);
  const events = await adNetworkRepo.listEvents(id);
  const bookingReferences = new Set();
  for (const booking of store.bookings.values()) {
    if (booking?.referenceCode) bookingReferences.add(booking.referenceCode);
  }
  let verifiedBookings = 0;
  for (const event of events) {
    if (event.eventType !== 'BOOKING_CONFIRMED') continue;
    if (event.bookingReference && bookingReferences.has(event.bookingReference)) verifiedBookings += 1;
  }
  return {
    campaignId: campaign.id,
    budget: {
      totalCents: campaign.totalBudgetCents,
      reserveCents: campaign.reserveCents,
      allocatedCents: validationOf(campaign).allocatedCents,
      channelBudgets: campaign.channelBudgets || [],
      currency: campaign.currency,
    },
    events: reported,
    reported,
    verified: { bookings: verifiedBookings },
    verifiedBookings,
    note: 'Spend and revenue require verified channel billing and transaction integrations. Event counts are REPORTED as received; verifiedBookings counts only BOOKING_CONFIRMED events matched to a real Service OS booking.',
  };
}

export const GUIDE_CAMPAIGN_NAME = 'Appliance Repair Leads';

/**
 * The Campaign Guide's seed campaign (PT-371): $1,000 lifetime cap over
 * 30 days, split Google Search $450 / Publisher Network $200 /
 * Satellite Websites $150 / Social & Video $150 with a $50 optimization
 * reserve. ZIP codes are EMPTY on purpose — the guide's launch gate:
 * the campaign is born VALIDATION_FAILED with the ZIP error showing
 * until verified service ZIP codes are imported from the Service OS.
 * Idempotent by name.
 */
export async function seedGuideCampaign() {
  const existing = (await adNetworkRepo.listCampaigns()).find((c) => c.name === GUIDE_CAMPAIGN_NAME);
  if (existing) return existing;
  const { campaign } = await createAdNetworkCampaign({
    name: GUIDE_CAMPAIGN_NAME,
    advertiser: 'top_speed_appliance',
    objective: 'BOOKINGS',
    currency: 'USD',
    totalBudgetCents: 100000,
    reserveCents: 5000,
    durationDays: 30,
    serviceAreaSource: 'service_os',
    serviceZipCodes: [],
    landingPage: '/appliance-repair',
    primaryEvent: 'BOOKING_CONFIRMED',
    channelBudgets: [
      { channel: 'GOOGLE_SEARCH', budgetCents: 45000, enabled: true },
      { channel: 'PUBLISHER_NETWORK', budgetCents: 20000, enabled: true },
      { channel: 'SATELLITE_WEBSITES', budgetCents: 15000, enabled: true },
      { channel: 'SOCIAL_VIDEO', budgetCents: 15000, enabled: true },
    ],
  });
  return campaign;
}

export async function adNetworkConsole() {
  await seedGuideCampaign();
  const campaigns = await adNetworkRepo.listCampaigns();
  const summaries = [];
  for (const campaign of campaigns) {
    const validation = validationOf(campaign);
    let performance = null;
    try {
      performance = await performanceFor(campaign.id);
    } catch {
      performance = null;
    }
    const full = await adNetworkRepo.getCampaign(campaign.id);
    summaries.push({
      ...campaign,
      approvals: full?.approvals || [],
      validation,
      performance: performance
        ? { events: performance.events, verifiedBookings: performance.verifiedBookings }
        : { events: {}, verifiedBookings: 0 },
    });
  }
  return {
    generatedAt: new Date().toISOString(),
    campaigns: summaries,
    approvalRule: 'Campaigns are built and submitted by staff; approval is owner-only (COMPANY_OWNER / PLATFORM_ADMIN) and the approver is taken from the signed-in session, never the request body.',
    spendRule: 'Publishing records workflow state only — no ad account is contacted and no money is spent. Channel activation, budgets and funding in the ad accounts are the Owner’s tap.',
    publishNote: PUBLISH_STATE_ONLY_NOTE,
  };
}
