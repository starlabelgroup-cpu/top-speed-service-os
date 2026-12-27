/**
 * PT-834 — CIRCUITS core (Pepper-authored, 2026-12-27): campaign lifecycle,
 * sponsored decision gates, and idempotent events for the Turbo AI platform
 * integration.
 *
 * Trust rules (from the Owner's package spec, non-negotiable):
 * - Sponsored placements are ALWAYS labelled; advertiser identity carried.
 * - Organic ranking and factual AI answers are independent of ad spend —
 *   this module never touches organic results.
 * - No fabricated ratings, no hidden paid placements, no sensitive targeting.
 * - Campaigns cannot activate without approval; budget kill switch built in.
 * - Performance reporting stays NOT_CONFIGURED until a real connector is
 *   authorized — never invented numbers.
 */
import crypto from 'node:crypto';

export const LIFECYCLE = ['DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'ACTIVE', 'PAUSED', 'ENDED', 'REJECTED'];
const TRANSITIONS = {
  DRAFT: ['PENDING_APPROVAL', 'REJECTED'],
  PENDING_APPROVAL: ['APPROVED', 'REJECTED'],
  APPROVED: ['ACTIVE', 'ENDED'],
  ACTIVE: ['PAUSED', 'ENDED'],
  PAUSED: ['ACTIVE', 'ENDED'],
  ENDED: [],
  REJECTED: [],
};
export const REVENUE_MODELS = ['CPC', 'CPM', 'QUALIFIED_LEAD', 'BOOKING_FEE', 'AFFILIATE', 'SUBSCRIPTION', 'REVENUE_SHARE', 'ENTERPRISE_LICENSE'];
export const EVENT_TYPES = [
  'search.completed', 'recommendation.generated', 'ad.impression', 'ad.click',
  'lead.created', 'booking.requested', 'booking.confirmed', 'service.completed',
  'order.created', 'offer.redeemed', 'campaign.converted',
];

export function createStore() {
  return { campaigns: new Map(), events: [], seenEventKeys: new Set(), audit: [] };
}

function audit(store, action, detail) {
  store.audit.push({ at: new Date().toISOString(), action, detail });
}

export function createCampaign(store, input) {
  const errors = [];
  if (!input || typeof input !== 'object') errors.push('body required');
  const name = String((input && input.name) || '').trim();
  if (!name) errors.push('name required');
  if (!String((input && input.advertiser) || '').trim()) errors.push('advertiser required (identity is shown on sponsored placements)');
  if (!REVENUE_MODELS.includes(input && input.revenueModel)) errors.push('revenueModel must be one of ' + REVENUE_MODELS.join(', '));
  const dailyBudgetCents = Number(input && input.dailyBudgetCents);
  if (!Number.isFinite(dailyBudgetCents) || dailyBudgetCents < 0) errors.push('dailyBudgetCents must be a number >= 0');
  if (errors.length) return { ok: false, errors };
  const campaign = {
    id: 'circ_' + crypto.randomUUID().slice(0, 8),
    tenantId: String(input.tenantId || 'default'),
    name,
    advertiser: String(input.advertiser).trim(),
    revenueModel: input.revenueModel,
    dailyBudgetCents,
    lifetimeBudgetCents: Number(input.lifetimeBudgetCents) || null,
    spentTodayCents: 0,
    spentLifetimeCents: 0,
    placements: Array.isArray(input.placements) ? input.placements.map(String) : [],
    status: 'DRAFT',
    sponsoredLabel: 'Sponsored',
    createdAt: new Date().toISOString(),
    performance: 'NOT_CONFIGURED',
  };
  store.campaigns.set(campaign.id, campaign);
  audit(store, 'campaign.created', { id: campaign.id, name: campaign.name });
  return { ok: true, campaign };
}

export function transition(store, id, toStatus, actor) {
  const campaign = store.campaigns.get(id);
  if (!campaign) return { ok: false, errors: ['campaign not found'] };
  if (!TRANSITIONS[campaign.status].includes(toStatus)) {
    return { ok: false, errors: [`cannot move ${campaign.status} -> ${toStatus}`] };
  }
  campaign.status = toStatus;
  audit(store, 'campaign.transition', { id, toStatus, actor: String(actor || 'system') });
  return { ok: true, campaign };
}

/** Kill switch: instantly pause every ACTIVE campaign for a tenant. */
export function killSwitch(store, tenantId, actor) {
  let paused = 0;
  for (const c of store.campaigns.values()) {
    if (c.tenantId === tenantId && c.status === 'ACTIVE') { c.status = 'PAUSED'; paused += 1; }
  }
  audit(store, 'circuits.kill_switch', { tenantId, paused, actor: String(actor || 'system') });
  return { ok: true, paused };
}

/**
 * Sponsored candidate selection. Gates, in order: campaign ACTIVE; tenant
 * match; placement eligible; daily + lifetime budget remaining. Returns only
 * labelled sponsored candidates — organic results are never an input here.
 */
export function decide(store, input) {
  const tenantId = String((input && input.tenantId) || 'default');
  const placement = String((input && input.placement) || '');
  const candidates = [];
  for (const c of store.campaigns.values()) {
    if (c.tenantId !== tenantId) continue;
    if (c.status !== 'ACTIVE') continue;
    if (placement && c.placements.length && !c.placements.includes(placement)) continue;
    if (c.spentTodayCents >= c.dailyBudgetCents) continue;
    if (c.lifetimeBudgetCents != null && c.spentLifetimeCents >= c.lifetimeBudgetCents) continue;
    candidates.push({
      campaignId: c.id,
      advertiser: c.advertiser,
      name: c.name,
      sponsored: true,
      label: c.sponsoredLabel,
      revenueModel: c.revenueModel,
    });
  }
  return { ok: true, placement, candidates, performance: 'NOT_CONFIGURED' };
}

/** Idempotent event intake (Service OS bridge event vocabulary). */
export function recordEvent(store, input) {
  const type = String((input && input.type) || '');
  if (!EVENT_TYPES.includes(type)) return { ok: false, errors: ['unknown event type'] };
  const key = String((input && input.idempotencyKey) || '');
  if (!key) return { ok: false, errors: ['idempotencyKey required'] };
  if (store.seenEventKeys.has(key)) return { ok: true, duplicate: true };
  store.seenEventKeys.add(key);
  const event = { type, idempotencyKey: key, tenantId: String(input.tenantId || 'default'), at: new Date().toISOString(), data: input.data || {} };
  store.events.push(event);
  audit(store, 'event.recorded', { type, idempotencyKey: key });
  return { ok: true, event };
}
