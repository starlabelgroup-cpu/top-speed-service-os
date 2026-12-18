import { Router } from 'express';
import { CIRCLE_FLYERS } from '../data/circleFlyers.js';

/**
 * Circle Flyers — Field Marketing & Flyer Distribution (Area 152, the Owner 2026-12-17).
 * Top Connect Services Marketing's field distribution division; Top Speed
 * Appliance is the flagship campaign client. Built from the Circle Flyers
 * Full Product Blueprint + file manifest (the Codex starter files were not
 * in the upload — see the build report's MISSING SOURCE list).
 *
 * Route coverage vs the manifest/blueprint §19 starter contract:
 *   GET /circle-flyers/health        ← GET /api/health
 *   GET /circle-flyers/campaigns     ← GET /api/campaigns
 *   GET /circle-flyers/assignments   ← GET /api/assignments/mine + POST /api/assignments (model)
 *   GET /circle-flyers/equipment     ← GET /api/equipment (+ /:id/assign model)
 *   GET /circle-flyers/distribution  ← POST + GET /api/distribution/events (model + SOP)
 *   GET /circle-flyers/analytics     ← GET /api/analytics/overview (KPI framework)
 *   GET /circle-flyers/territories   — FieldCanvas territory register
 *   GET /circle-flyers/workforce     — organization, roles, RBAC, AI bounds
 *   GET /circle-flyers               — the full register
 *
 * Public reads, like the Fly Book (Area 147) register reads. This router is
 * mounted at the shared /api/v1 prefix and deliberately carries NO unscoped
 * router.use gate (the 2026-11-17 incident rule). Circle Flyers is a
 * register and operating model, not a records store: bookings and leads
 * attribute in Book OS, the single authority; print files live in the Fly
 * Book; production lives in Speed Print. Honest state: representatives
 * assigned 0, territories approved 0, campaigns live 0, distributed 0,
 * partners 0, spend $0.
 */
const router = Router();

router.get('/circle-flyers/health', (req, res) => res.json({
  status: 'ok',
  service: 'circle-flyers',
  area: CIRCLE_FLYERS.meta.area,
  operator: CIRCLE_FLYERS.meta.operator,
  counts: CIRCLE_FLYERS.meta.counts,
}));

router.get('/circle-flyers', (req, res) => res.json({ data: CIRCLE_FLYERS }));

router.get('/circle-flyers/campaigns', (req, res) => res.json({
  data: {
    campaigns: CIRCLE_FLYERS.campaigns,
    coverage: CIRCLE_FLYERS.coverage,
    workflow: CIRCLE_FLYERS.workflow,
  },
}));

router.get('/circle-flyers/assignments', (req, res) => res.json({
  data: {
    assignments: CIRCLE_FLYERS.assignments,
    territories: CIRCLE_FLYERS.territories,
  },
}));

router.get('/circle-flyers/equipment', (req, res) => res.json({
  data: {
    catalog: CIRCLE_FLYERS.equipmentCatalog,
    counts: {
      fieldKit: CIRCLE_FLYERS.equipmentCatalog.fieldKit.length,
      tools: CIRCLE_FLYERS.equipmentCatalog.tools.length,
      wearablesPartnerEvent: CIRCLE_FLYERS.equipmentCatalog.wearablesPartnerEvent.length,
      proprietaryConcepts: CIRCLE_FLYERS.equipmentCatalog.proprietaryConcepts.length,
      unitsIssued: 0,
    },
  },
}));

router.get('/circle-flyers/distribution', (req, res) => res.json({
  data: {
    channels: CIRCLE_FLYERS.distributionChannels,
    channelRule: CIRCLE_FLYERS.channelRule,
    workflow: CIRCLE_FLYERS.workflow,
    sop: CIRCLE_FLYERS.sop,
    printLogistics: CIRCLE_FLYERS.printLogistics,
  },
}));

router.get('/circle-flyers/analytics', (req, res) => res.json({
  data: {
    kpis: CIRCLE_FLYERS.kpis,
    counts: CIRCLE_FLYERS.meta.counts,
    note: 'FlyerAnalytics overview — every KPI is 0 because nothing has been distributed or launched. Definitions are the blueprint §17 framework, verbatim.',
  },
}));

router.get('/circle-flyers/territories', (req, res) => res.json({
  data: CIRCLE_FLYERS.territories,
}));

router.get('/circle-flyers/workforce', (req, res) => res.json({
  data: {
    organization: CIRCLE_FLYERS.organization,
    roles: CIRCLE_FLYERS.roles,
    identityNote: CIRCLE_FLYERS.identityNote,
    softwareModules: CIRCLE_FLYERS.softwareModules,
    aiAgents: CIRCLE_FLYERS.aiAgents,
    aiBounds: CIRCLE_FLYERS.aiBounds,
  },
}));

export default router;
