import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { nearbyStore } from '../nearby/store.js';
import { EVENT_TYPES, NEARBY_EMITTED_TYPES, INGESTED_TYPES, listEvents } from '../nearby/events.js';
import { AGENTS } from '../nearby/agents.js';
import { SOURCES, SOURCE_CHANNELS, sourceSummary, getSource } from '../nearby/sources.js';
import { TERRITORIES, ALERT_RULE_TYPES } from '../nearby/territories.js';
import { INTENT_TABLE_GAP, EXAMPLE_PHRASES } from '../nearby/classify.js';
import { SCORING_MODEL, PRIORITY_BANDS } from '../nearby/scoring.js';
import { ALERT_TYPES, ALERT_RULES, CHANNELS, listAlerts } from '../nearby/alerts.js';
import { ingestSignal, listSignals, listOpportunities, dismissOpportunity, recordCampaignRecommendation } from '../nearby/opportunities.js';
import { convertToLead, assignLead } from '../nearby/handoff.js';
import { ingestPlatformEvent, reportSourceDown, PLATFORM_TYPE_MAP } from '../nearby/ingest.js';
import { ARCHITECTURE_MODULES } from '../nearby/registry.js';

/**
 * NEARBY (Area 158) — staff API.
 *
 * Nearby is the Top Speed local-intelligence platform (the system
 * spec'd as LocalSignal AI, renamed Nearby by the Owner
 * 2026-12-18): it detects local appliance-service demand from
 * permitted sources, qualifies it into unified opportunity
 * records, alerts staff, and — only on staff approval — hands
 * qualified opportunities to the CRM as leads. It owns NO lead or
 * booking records (SPEC §9).
 *
 * FOUNDATION (Owner, 2026-12-18 22:33 EST: "I'll provide code
 * files later — establish for now"): module structure, the event
 * spine + envelope, the 15-agent registry, the alert
 * types/rules/channels framework, this console's API, and honest
 * NOT_CONFIGURED gates are established. Intelligence internals are
 * the recorded baseline (SPEC §§3–8) behind clean module
 * boundaries, ready to be replaced EXACTLY by the Owner's code
 * files when they arrive. Known gaps are named, not papered over:
 * the §5 intent-table rows were never pasted (INTENT_TABLE_GAP),
 * and the design screenshots cut off the alert-type list above
 * "Dishwasher alert".
 *
 * Discipline: every staff route below sits behind the path-scoped
 * staff gate inside THIS router (the shared /api/v1 prefix rule);
 * only /nearby/health is public. Records are Nearby's working set
 * (in-memory, instance-life) with every mutation mirrored to the
 * durable platform event feed — see nearby/store.js.
 */

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];
const actorOf = (req) => req.user?.email || req.user?.phone || req.user?.id || 'staff';

const GATES = [
  { id: 'automated-sources', label: 'Automated signal sources', state: 'NOT_CONFIGURED', detail: 'Every external source in the registry needs an authorized/permitted integration the Owner has not provided (SPEC §1/§13). Staff-observed manual intake is the one live door.' },
  { id: 'intent-table', label: 'Intent-classification table (§5)', state: 'ROWS_PENDING_FROM_OWNER', detail: INTENT_TABLE_GAP.detail },
  { id: 'alert-email-sms', label: 'Alert email / SMS delivery', state: 'NOT_CONFIGURED', detail: 'No staff recipient is set in Nearby preferences. Dashboard, In-App and Webhook (spine) channels are live.' },
  { id: 'mobile-push', label: 'Mobile Push channel', state: 'NOT_CONFIGURED', detail: 'No Nearby mobile app exists.' },
  { id: 'downstream-type-names', label: 'Downstream event type names (booking.confirmed / payment.completed / referral.converted)', state: 'PENDING_VERIFICATION', detail: 'The platform feed type names for these three were not verified in this pass; the ingest translator carries verified rows only and refuses the rest honestly.' },
  { id: 'owner-code-files', label: 'Owner production code files', state: 'RECEIVED_INTEGRATED', detail: 'The Owner supplied the production engine on 2026-12-19 (Nearby 5.0 Codex package, PT-706) and directed its integration (PT-707/708): it runs as its own service and connects through nearby/engine.js — the secret-gated handoff receiver (nearby.lead.approved) and the staff console proxy on the Engine 5.0 tab. The link is NOT_CONFIGURED until NEARBY_API_URL / NEARBY_API_KEY / NEARBY_WEBHOOK_SECRET are set in the API environment.' },
];

function overviewPayload() {
  const signals = [...nearbyStore.signals.values()];
  const opportunities = [...nearbyStore.opportunities.values()];
  const alerts = [...nearbyStore.alerts.values()];
  const byTerritory = TERRITORIES.map((t) => ({
    ...t,
    signals: signals.filter((s) => s.opportunityId && nearbyStore.opportunities.get(s.opportunityId)?.territoryId === t.id).length,
    opportunities: opportunities.filter((o) => o.territoryId === t.id).length,
    qualified: opportunities.filter((o) => o.territoryId === t.id && (o.status === 'QUALIFIED' || o.status === 'LEAD_CREATED')).length,
    leads: opportunities.filter((o) => o.territoryId === t.id && o.status === 'LEAD_CREATED').length,
  }));
  return {
    ok: true,
    system: 'nearby',
    area: 158,
    name: 'Nearby',
    fullName: 'Nearby — Local Appliance Repair Alerts & Intelligence Network',
    tagline: 'Discover. Detect. Connect. Book.',
    console: '/nearby',
    foundation: true,
    counts: {
      signals: signals.length,
      opportunities: opportunities.length,
      qualified: opportunities.filter((o) => o.status === 'QUALIFIED').length,
      leadsCreated: opportunities.filter((o) => o.status === 'LEAD_CREATED').length,
      alerts: alerts.length,
      alertsNew: alerts.filter((a) => a.status === 'NEW').length,
      events: nearbyStore.eventLog.length,
    },
    sources: sourceSummary(),
    territories: byTerritory,
    gates: GATES,
    honesty: [
      'Nearby owns opportunity records only — the CRM owns leads, Book OS owns bookings (SPEC §9).',
      'No automated source is connected: every external source is NOT_CONFIGURED until an authorized integration exists. Signals enter only through staff-observed manual intake, with true source attribution.',
      'A score prioritizes human review. It never authorizes outreach, and no prospect is contacted without human approval (SPEC §7/§13).',
      'Zero signals have been detected by any automated feed — the counts above are real records only.',
    ],
  };
}

router.get('/nearby/health', (req, res) => {
  res.json({ ok: true, system: 'nearby', area: 158, console: '/nearby' });
});

router.get('/nearby/overview', staffGate, (req, res) => res.json(overviewPayload()));

router.get('/nearby/system', staffGate, (req, res) => {
  res.json({
    ok: true,
    eventTypes: EVENT_TYPES,
    emittedByNearby: NEARBY_EMITTED_TYPES,
    ingestedForAttribution: INGESTED_TYPES,
    ingestMap: PLATFORM_TYPE_MAP,
    agents: AGENTS,
    alertTypes: ALERT_TYPES,
    alertRules: ALERT_RULES,
    channels: CHANNELS,
    scoringModel: SCORING_MODEL,
    priorityBands: PRIORITY_BANDS,
    alertRuleTypes: ALERT_RULE_TYPES,
    intentTableGap: INTENT_TABLE_GAP,
    examplePhrases: EXAMPLE_PHRASES,
    architecture: ARCHITECTURE_MODULES,
    gates: GATES,
    illustrativeExample: {
      label: 'SPEC §6 example — the Owner labelled this "Illustrative notification, not a real detected customer." Shown for format only; it is NOT a record.',
      record: {
        source: 'Public Facebook community group (permitted integration required)',
        detectedIntent: 'Refrigerator repair',
        location: 'Lauderhill, Florida',
        confidence: 'High',
        leadStatus: 'Awaiting review',
        message: 'Does anyone know a reliable refrigerator repair company? Mine stopped cooling.',
      },
    },
  });
});

router.get('/nearby/agents', staffGate, (req, res) => res.json({ ok: true, agents: AGENTS }));
router.get('/nearby/sources', staffGate, (req, res) => res.json({ ok: true, channels: SOURCE_CHANNELS, sources: SOURCES, summary: sourceSummary() }));
router.get('/nearby/territories', staffGate, (req, res) => res.json({ ok: true, territories: overviewPayload().territories, alertRuleTypes: ALERT_RULE_TYPES }));
router.get('/nearby/signals', staffGate, (req, res) => res.json({ ok: true, signals: listSignals({ limit: req.query.limit }) }));
router.get('/nearby/opportunities', staffGate, (req, res) => res.json({ ok: true, opportunities: listOpportunities({ status: req.query.status || null, limit: req.query.limit }) }));
router.get('/nearby/alerts', staffGate, (req, res) => res.json({ ok: true, alerts: listAlerts({ status: req.query.status || null, limit: req.query.limit }) }));
router.get('/nearby/events', staffGate, (req, res) => res.json({ ok: true, events: listEvents({ correlationId: req.query.correlationId || null, eventType: req.query.type || null, limit: req.query.limit }) }));

router.get('/nearby/preferences', staffGate, (req, res) => res.json({ ok: true, preferences: nearbyStore.preferences }));
router.put('/nearby/preferences', staffGate, (req, res) => {
  const body = req.body || {};
  if (body.quietHours) nearbyStore.preferences.quietHours = { ...nearbyStore.preferences.quietHours, ...body.quietHours };
  if (body.recipients) nearbyStore.preferences.recipients = { ...nearbyStore.preferences.recipients, ...body.recipients };
  if (body.escalation) nearbyStore.preferences.escalation = { ...nearbyStore.preferences.escalation, ...body.escalation };
  if (Number.isFinite(Number(body.duplicateSuppressionHours))) nearbyStore.preferences.duplicateSuppressionHours = Number(body.duplicateSuppressionHours);
  if (Array.isArray(body.optOuts)) nearbyStore.preferences.optOuts = body.optOuts;
  res.json({ ok: true, preferences: nearbyStore.preferences, updatedBy: actorOf(req) });
});

router.post('/nearby/signals', staffGate, async (req, res) => {
  try {
    const result = await ingestSignal(req.body || {}, actorOf(req));
    if (!result.ok) return res.status(result.status || 400).json(result);
    res.status(201).json(result);
  } catch (error) {
    res.status(500).json({ ok: false, error: 'SIGNAL_INGEST_FAILED', detail: String(error?.message || error) });
  }
});

router.post('/nearby/opportunities/:id/approve-lead', staffGate, async (req, res) => {
  try {
    const result = await convertToLead(req.params.id, req.body || {}, actorOf(req));
    if (!result.ok) return res.status(result.status || 400).json(result);
    res.json({ ok: true, opportunity: result.opportunity });
  } catch (error) {
    res.status(500).json({ ok: false, error: 'LEAD_CONVERSION_FAILED', detail: String(error?.message || error) });
  }
});

router.post('/nearby/opportunities/:id/assign', staffGate, async (req, res) => {
  const result = await assignLead(req.params.id, String(req.body?.assignedTo || ''), actorOf(req));
  if (!result.ok) return res.status(result.status || 400).json(result);
  res.json({ ok: true, opportunity: result.opportunity });
});

router.post('/nearby/opportunities/:id/dismiss', staffGate, (req, res) => {
  const result = dismissOpportunity(req.params.id, actorOf(req));
  if (!result.ok) return res.status(result.status || 400).json(result);
  res.json(result);
});

router.post('/nearby/opportunities/:id/campaign-recommendation', staffGate, async (req, res) => {
  const result = await recordCampaignRecommendation({ opportunityId: req.params.id, note: req.body?.note }, actorOf(req));
  res.status(201).json(result);
});

router.post('/nearby/alerts/:id/ack', staffGate, (req, res) => {
  const alert = nearbyStore.alerts.get(req.params.id);
  if (!alert) return res.status(404).json({ ok: false, error: 'ALERT_NOT_FOUND' });
  alert.status = 'ACKNOWLEDGED';
  alert.acknowledgedBy = actorOf(req);
  alert.acknowledgedAt = new Date().toISOString();
  res.json({ ok: true, alert });
});

router.post('/nearby/alerts/:id/escalate', staffGate, (req, res) => {
  const alert = nearbyStore.alerts.get(req.params.id);
  if (!alert) return res.status(404).json({ ok: false, error: 'ALERT_NOT_FOUND' });
  alert.status = 'ESCALATED';
  alert.escalation = { ...alert.escalation, escalatedAt: new Date().toISOString(), escalatedBy: actorOf(req) };
  res.json({ ok: true, alert });
});

router.post('/nearby/sources/:id/report-down', staffGate, async (req, res) => {
  const source = getSource(req.params.id);
  if (!source) return res.status(404).json({ ok: false, error: 'SOURCE_NOT_FOUND' });
  const { alert } = await reportSourceDown(source, actorOf(req));
  res.status(201).json({ ok: true, alert });
});

router.post('/nearby/ingest', staffGate, async (req, res) => {
  const result = await ingestPlatformEvent(req.body || {}, actorOf(req));
  res.json(result);
});

export default router;
