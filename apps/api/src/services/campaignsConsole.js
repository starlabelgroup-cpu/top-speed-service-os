// ─── Campaigns console (PT-316) ────────────────────────────────────────────
// The marketing campaigns layer: one board over the platform's own campaign
// engine (the daily organic batches) plus the paid-campaign registry whose
// states Pepper verifies in the ad accounts. The Owner's rule: Pepper builds
// and queues; a campaign launches only on his approval of copy + audience,
// and enabling or funding a paid campaign is always his tap.

import { campaignEngineSummary, listBatches } from './campaignEngine.js';

// Paid campaigns as last verified firsthand in the ad accounts (2026-12-04).
// These entries are a registry, not a live read — the daily ads review keeps
// them current, and each entry carries its verification date.
export const PAID_REGISTRY = [
  { name: 'TH — Core Appliance Repair', platform: 'Google Ads', account: '1578206186', state: 'PAUSED', budget: '$40/day', verified: '2026-12-04', note: 'Built + read-back verified 2026-12-04. Awaiting the Owner\u2019s unpause.' },
  { name: 'TH — Brand', platform: 'Google Ads', account: '1578206186', state: 'PAUSED', budget: '$5/day', verified: '2026-12-04', note: 'Built + verified with the Total Home set.' },
  { name: 'TH — Alternatives', platform: 'Google Ads', account: '1578206186', state: 'PAUSED', budget: '$5/day', verified: '2026-12-04', note: 'Built + verified with the Total Home set.' },
  { name: 'PL — Brand Defense', platform: 'Google Ads', account: '1578206186', state: 'ENABLED', budget: '$5/day', verified: '2026-12-04', note: 'PepperLists brand campaign; enabled by the Owner 2026-12-04 03:10 EST.' },
  { name: 'Search-1 (legacy)', platform: 'Google Ads', account: '1578206186', state: 'PAUSED', budget: '$63.84/day', verified: '2026-12-04', note: 'Paused by the Owner 2026-12-04. Stays paused.' },
  { name: 'GBP Flywheel', platform: 'Google Business Profile', account: 'Top Speed Appliance (verified profile)', state: 'ACTIVE — APPROVAL GATED', budget: 'Organic', verified: '2026-12-04', note: 'Daily/weekly/monthly profile packs are drafted by the Flywheel cycle; nothing publishes without the Owner\u2019s per-item approval.' },
  { name: 'Social Week 3', platform: 'Facebook / Instagram', account: 'Official Page 1437372132795817', state: 'IN PROGRESS', budget: 'Organic', verified: '2026-12-04', note: 'Monday published; Tue–Sun await per-day approval.' },
];

export async function campaignsConsole() {
  let engine = null;
  let batches = [];
  try { engine = await campaignEngineSummary(); } catch { engine = null; }
  try { batches = await listBatches(7); } catch { batches = []; }
  return {
    generatedAt: new Date().toISOString(),
    engine: engine ? {
      totalCampaigns: engine.totalCampaigns ?? engine.total ?? null,
      byStatus: engine.byStatus ?? null,
      bySurface: engine.bySurface ?? null,
    } : { state: 'UNAVAILABLE' },
    recentBatches: (batches || []).map((b) => ({
      batchKey: b.batchKey || b.key || null,
      createdAt: b.createdAt || null,
      recordCount: b.recordCount ?? b.count ?? null,
    })),
    paidRegistry: PAID_REGISTRY,
    approvalRule: 'Campaigns launch only on the Owner\u2019s approval of copy + audience. Enabling, funding, budget and bid changes are always the Owner\u2019s tap.',
  };
}
