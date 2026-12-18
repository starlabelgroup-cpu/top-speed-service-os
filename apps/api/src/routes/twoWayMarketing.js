// Two-Way Marketing System (Area 154) — Owner directives 2026-12-18
// 00:29 (2-way system), 00:30 (interconnect via AdStream / Ad Share /
// Flywheel) and 00:34 (universal placement set). Mounted at the shared
// /api/v1 prefix — every route is scoped under /two-way-marketing/*,
// staff data only behind per-route staffGate (no unscoped auth).
//
// This router UNIFIES, it does not duplicate: inbound inventory is read
// live from Flywheel (SA_FLYWHEEL_ADS) + Media Kit (MK_CATALOG); the
// value layer reads Ad Share (AD_SHARE); delivery is AdStream OS;
// booking proof is Book OS only.
// Deployment touch 2026-12-18: redeploy trigger after the fleet API promotion stall (same remedy as the 2026-12-17 AI FlyStream fix, APR-20261217-006). The staff register below is a thin
// pipeline register — rows carry REFERENCES into Flywheel drafts and
// Ad Partnerships partners, never copies of their records.
// Records are in-memory until TWO_WAY_MARKETING_DATABASE_URL is set
// (same stated limitation as Areas 146/148/149/151).
import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import {
  TW_META, TW_LAYERS, TW_SYSTEMS, TW_PLACEMENTS, TW_OUTBOUND, TW_PIPELINE,
  TW_CREDITS, TW_BRIDGE, TW_GATES, TW_COUNTS, twInboundInventory,
} from '../data/twoWayMarketing.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];
const persistent = !!process.env.TWO_WAY_MARKETING_DATABASE_URL;
const noStore = (res) => res.set('Cache-Control', 'no-store');

const KINDS = {
  'inbound-inquiries': { label: 'Inbound advertiser inquiries', fields: ['advertiser', 'placementId', 'stage', 'flywheelDraftRef', 'adPartnershipsRef', 'notes'] },
  'outbound-placements': { label: 'Outbound partner placements', fields: ['channelId', 'partner', 'stage', 'flywheelDraftRef', 'adPartnershipsRef', 'notes'] },
};
const STAGES = TW_PIPELINE.map((s) => s.stage);
const records = { 'inbound-inquiries': [], 'outbound-placements': [] };

function counts() {
  return {
    ...TW_COUNTS,
    inboundProducts: twInboundInventory().length,
    inboundInquiries: records['inbound-inquiries'].length,
    outboundRegisterRows: records['outbound-placements'].length,
  };
}
function bridge() {
  return {
    meta: TW_META,
    layers: TW_LAYERS,
    systems: TW_SYSTEMS,
    counts: counts(),
    pipeline: TW_PIPELINE,
    credits: TW_CREDITS,
    loop: TW_BRIDGE,
    gates: TW_GATES,
    persistent,
  };
}

router.get('/two-way-marketing/health', (req, res) => {
  noStore(res);
  res.json({ data: { ok: true, ...TW_META, counts: counts(), persistent, layers: TW_LAYERS.map((l) => ({ id: l.id, system: l.system, area: l.area, status: l.status })) } });
});

router.get('/two-way-marketing/catalog', (req, res) => {
  noStore(res);
  res.json({ data: { ...bridge(), inbound: twInboundInventory(), outbound: TW_OUTBOUND, placements: TW_PLACEMENTS } });
});

router.get('/two-way-marketing/interconnect', (req, res) => {
  noStore(res);
  res.json({ data: { layers: TW_LAYERS, systems: TW_SYSTEMS, note: 'Status strip source: the console page polls each system health route live. A system is CONNECTED when its registry/health answers — serving claims still require signed agreements + office approval.' } });
});

router.get('/two-way-marketing/inbound', (req, res) => {
  noStore(res);
  res.json({ data: { direction: 'INBOUND — advertisers advertising ON Top Speed platforms, apps and websites', inventory: twInboundInventory(), placements: TW_PLACEMENTS, advertisersActive: 0, advertisersSigned: 0, spend: 0, note: 'Rates are the Media Kit PROPOSED card (Area 144), labelled PROPOSED. Create campaigns in the Flywheel Advertiser Platform (draft -> office approval); this view reads that inventory, it does not copy it.' } });
});

router.get('/two-way-marketing/outbound', (req, res) => {
  noStore(res);
  res.json({ data: { direction: 'OUTBOUND — Top Speed advertising ON partner platforms, apps and websites', channels: TW_OUTBOUND, partnersLive: 0, outboundLive: 0, spend: 0, note: 'Statuses are the recorded truth per channel. The console tracks and reports — it does not buy, launch, send or outreach. The Owner approves per placement.' } });
});

router.get('/two-way-marketing/placements', (req, res) => {
  noStore(res);
  const door = String(req.query.door || '');
  const list = door ? TW_PLACEMENTS.filter((p) => p.targeting.door === door) : TW_PLACEMENTS;
  res.json({ data: { placements: list, total: list.length, registered: TW_PLACEMENTS.length, advertisers: 0, note: 'Universal placement set (the Owner 2026-12-18 00:34 EST). Door separation is a registry rule: PM inventory never serves in customer doors; staff surfaces are excluded by policy. Day-one creative on every placement: Tops Updates house promos (Area 153).' } });
});

router.get('/two-way-marketing/console', ...staffGate, (req, res) => {
  noStore(res);
  res.json({ data: { ...bridge(), inbound: twInboundInventory(), outbound: TW_OUTBOUND, placements: TW_PLACEMENTS, records: { 'inbound-inquiries': records['inbound-inquiries'], 'outbound-placements': records['outbound-placements'] } } });
});

router.get('/two-way-marketing/reports', ...staffGate, (req, res) => {
  noStore(res);
  res.json({ data: { counts: counts(), credits: TW_CREDITS, pipeline: TW_PIPELINE, billingGrade: false, bookingProof: 0, note: 'Bookings are proven ONLY from Book OS records. Impressions/clicks are read from AdStream OS reports; partner-reported numbers are measurement, never booking proof. All counters are real zeros until a signed, office-approved campaign serves.' } });
});

router.get('/two-way-marketing/records/:kind', ...staffGate, (req, res) => {
  const spec = KINDS[req.params.kind];
  if (!spec) return res.status(404).json({ error: 'unknown register kind' });
  noStore(res);
  res.json({ data: { kind: req.params.kind, label: spec.label, records: records[req.params.kind], persistent, note: persistent ? '' : 'Session register until TWO_WAY_MARKETING_DATABASE_URL is configured. Rows carry references into Flywheel / Ad Partnerships — never copies.' } });
});

router.post('/two-way-marketing/records/:kind', ...staffGate, (req, res) => {
  const spec = KINDS[req.params.kind];
  if (!spec) return res.status(404).json({ error: 'unknown register kind' });
  const b = req.body || {};
  const row = { id: randomUUID(), createdAt: new Date().toISOString() };
  for (const f of spec.fields) row[f] = b[f] === undefined ? '' : String(b[f]).slice(0, 500);
  row.stage = STAGES.includes(row.stage) ? row.stage : 'inquiry';
  records[req.params.kind].push(row);
  res.status(201).json({ data: { created: true, record: row, persistent } });
});

export default router;
