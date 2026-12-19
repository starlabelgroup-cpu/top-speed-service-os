import { randomUUID, timingSafeEqual } from 'node:crypto';
import { nearbyStore } from './store.js';
import { emitEvent, newCorrelationId } from './events.js';
import { classifyText } from './classify.js';
import { matchTerritory, geographicFactor } from './geo.js';
import { PRIORITY_BANDS } from './scoring.js';
import { createAlert } from './alerts.js';

/**
 * NEARBY 5.0 ENGINE LINK (Area 158) — PT-707 / PT-708 (2026-12-19).
 *
 * The Owner supplied the production engine as a code package
 * (Nearby 5.0 Codex Project, uploaded 2026-12-19): a standalone
 * TypeScript service (Express + Prisma) that detects demand from
 * authorized sources, classifies and scores it, and holds it in a
 * HUMAN REVIEW QUEUE. This module is the Service OS side of the
 * connection the foundation was built to receive — the package
 * itself runs unchanged as its own service; nothing here replaces
 * its internals.
 *
 * Two directions, both behind configuration that is honestly
 * NOT_CONFIGURED until the Owner's environment provides it:
 *
 *  1. HANDOFF IN — the package's documented contract
 *     (its docs/TOP_SPEED_SERVICE_OS.md): on human approval in the
 *     Nearby 5.0 dashboard, the engine POSTs `nearby.lead.approved`
 *     to TOP_SPEED_SERVICE_OS_WEBHOOK_URL with header
 *     `x-nearby-secret: <TOP_SPEED_SERVICE_OS_WEBHOOK_SECRET>`.
 *     receiveEngineHandoff() verifies the shared secret
 *     (NEARBY_WEBHOOK_SECRET here), deduplicates by eventId, and
 *     records the approved item in Nearby's working set as a
 *     QUALIFIED opportunity with full engine provenance (source
 *     URL, engine tenant, engine signal id, approval timestamp).
 *     Per the contract it creates a lead/REQUEST — never a
 *     confirmed appointment, never a technician assignment. The
 *     payload carries no contact details, so the CRM connection is
 *     created later by staff through the existing approve-lead
 *     action once contact details are lawfully obtained — Nearby
 *     never invents contact details for a person (SPEC §7/§13,
 *     the same discipline as nearby/handoff.js).
 *
 *  2. CONSOLE OUT — the workstation console reads the engine
 *     (dashboard, sources, signals, alerts, audit) and posts
 *     review decisions through engineFetch(), which attaches the
 *     engine API key (NEARBY_API_KEY) server-side. The key never
 *     reaches the browser.
 *
 * Persistence follows the foundation pattern (nearby/store.js):
 * the working set lives for the life of the instance and every
 * mutation is mirrored into the durable platform event feed.
 */

const ENGINE_SOURCE_ID = 'nearby-5-engine';
const ENGINE_SOURCE_LABEL = 'Nearby 5.0 Engine (Codex package)';

/** eventId -> { eventId, signalId, opportunityId, correlationId, receivedAt } */
const handoffEvents = new Map();

export function engineConfig() {
  return {
    apiUrl: process.env.NEARBY_API_URL || null,
    apiKeyConfigured: Boolean(process.env.NEARBY_API_KEY),
    webhookSecretConfigured: Boolean(process.env.NEARBY_WEBHOOK_SECRET),
  };
}

export function engineApiConfigured() {
  const c = engineConfig();
  return Boolean(c.apiUrl && c.apiKeyConfigured);
}

export function verifyEngineSecret(headerValue) {
  const expected = process.env.NEARBY_WEBHOOK_SECRET || '';
  if (!expected || typeof headerValue !== 'string' || headerValue.length === 0) return false;
  const a = Buffer.from(headerValue);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function engineFetch(path, { method = 'GET', body = null } = {}) {
  if (!engineApiConfigured()) {
    const err = new Error('NOT_CONFIGURED');
    err.code = 'NOT_CONFIGURED';
    throw err;
  }
  const base = String(process.env.NEARBY_API_URL).replace(/\/+$/, '');
  const res = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.NEARBY_API_KEY,
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(5000),
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, ok: res.ok, data };
}

export async function engineHealth() {
  if (!engineApiConfigured()) return { state: 'NOT_CONFIGURED' };
  try {
    const { ok, data } = await engineFetch('/health');
    return ok && data?.ok ? { state: 'LIVE', service: data.service || null, version: data.version || null } : { state: 'UNREACHABLE' };
  } catch {
    return { state: 'UNREACHABLE' };
  }
}

export function listHandoffs() {
  return [...handoffEvents.values()].sort((a, b) => String(b.receivedAt).localeCompare(String(a.receivedAt)));
}

function bandLabel(score) {
  const band = PRIORITY_BANDS.find((b) => score >= b.min && score <= b.max) || PRIORITY_BANDS[PRIORITY_BANDS.length - 1];
  return band.label;
}

/**
 * Receive one `nearby.lead.approved` handoff from the engine.
 * Returns { ok, duplicate?, signal, opportunity } or
 * { ok:false, status, error, detail? }.
 */
export async function receiveEngineHandoff(payload, actor = 'nearby-engine') {
  if (!payload || payload.event !== 'nearby.lead.approved') {
    return { ok: false, status: 400, error: 'BAD_EVENT', detail: 'Expected event "nearby.lead.approved".' };
  }
  const eventId = typeof payload.eventId === 'string' ? payload.eventId.trim() : '';
  if (!eventId) return { ok: false, status: 400, error: 'EVENT_ID_REQUIRED' };
  if (handoffEvents.has(eventId)) {
    const prior = handoffEvents.get(eventId);
    return { ok: true, duplicate: true, ...prior };
  }
  const summary = typeof payload.summary === 'string' ? payload.summary.trim() : '';
  if (!summary) return { ok: false, status: 400, error: 'SUMMARY_REQUIRED' };

  const correlationId = newCorrelationId();
  const locationLabel = payload.location?.label ? String(payload.location.label) : null;
  const classification = classifyText(`${summary} ${payload.applianceType || ''} ${payload.serviceCategory || ''}`);
  const geo = matchTerritory({ text: summary, city: locationLabel, zip: null });
  const intentScore = Number.isFinite(Number(payload.intentScore))
    ? Math.max(0, Math.min(100, Math.round(Number(payload.intentScore))))
    : null;
  const score = intentScore ?? 50;
  const now = new Date().toISOString();

  const signal = {
    id: randomUUID(),
    sourceId: ENGINE_SOURCE_ID,
    sourceLabel: ENGINE_SOURCE_LABEL,
    channel: 'engine',
    intakeMethod: 'ENGINE_HANDOFF',
    text: summary,
    url: payload.sourceUrl || null,
    authorLabel: null,
    phone: null,
    detectedAt: now,
    textHash: null,
    status: 'DETECTED',
    correlationId,
    engine: {
      eventId,
      tenantId: payload.tenantId || null,
      nearbySignalId: payload.nearbySignalId || null,
      approvedAt: payload.approvedAt || null,
    },
  };
  nearbyStore.signals.set(signal.id, signal);

  await emitEvent('nearby.signal.detected', {
    source: 'nearby.engine',
    correlationId,
    actor,
    payload: {
      signalId: signal.id,
      sourceId: ENGINE_SOURCE_ID,
      channel: 'engine',
      intakeMethod: 'ENGINE_HANDOFF',
      applianceHint: payload.applianceType || null,
      text: summary,
      engineEventId: eventId,
    },
  });

  const opportunity = {
    id: randomUUID(),
    signalId: signal.id,
    correlationId,
    sourceId: ENGINE_SOURCE_ID,
    sourceLabel: ENGINE_SOURCE_LABEL,
    channel: 'engine',
    signalText: summary,
    intentClass: classification.intentClass,
    seekingProvider: classification.seekingProvider,
    applianceCategory: classification.applianceCategory,
    applianceLabel: payload.applianceType || classification.applianceLabel,
    symptoms: classification.symptoms,
    brand: classification.brand,
    urgency: classification.urgency,
    requestedTiming: classification.requestedTiming,
    territoryId: geo.territory?.id || null,
    territoryCity: geo.territory?.city || locationLabel,
    locationConfidence: geo.locationConfidence,
    locationMatchedBy: geo.matchedBy,
    providedLocation: geo.providedLocation,
    segment: 'HOMEOWNER',
    score,
    scoreFactors: [{ factor: 'engine-intent-score', points: score, detail: 'Intent score from the Nearby 5.0 engine review queue, where a human approved this item.' }],
    priority: payload.priority ? String(payload.priority).toUpperCase() : bandLabel(score),
    existingCrmContactId: null,
    // Human approval already happened — in the Nearby 5.0 review
    // queue, the engine's own gate — so the record lands QUALIFIED.
    status: 'QUALIFIED',
    leadConnectionId: null,
    leadReference: null,
    assignedTo: null,
    attribution: { downstream: [] },
    detectedAt: now,
    createdAt: now,
    engine: {
      eventId,
      tenantId: payload.tenantId || null,
      nearbySignalId: payload.nearbySignalId || null,
      sourceUrl: payload.sourceUrl || null,
      serviceCategory: payload.serviceCategory || null,
      intentScore,
      geoFactor: geographicFactor(geo),
      approvedAt: payload.approvedAt || null,
      receivedAt: now,
    },
  };
  nearbyStore.opportunities.set(opportunity.id, opportunity);
  signal.opportunityId = opportunity.id;

  await emitEvent('nearby.opportunity.qualified', {
    source: 'nearby.engine',
    correlationId,
    actor,
    payload: {
      opportunityId: opportunity.id,
      signalId: signal.id,
      score: opportunity.score,
      priority: opportunity.priority,
      territoryCity: opportunity.territoryCity,
      applianceCategory: opportunity.applianceCategory,
      intentClass: opportunity.intentClass,
      engineEventId: eventId,
    },
  });

  await createAlert({
    opportunity,
    type: 'territory',
    ruleId: 'R1',
    title: `Nearby 5.0 approved lead received — ${opportunity.territoryCity || locationLabel || 'location not recorded'}`,
    body: `"${summary}" — approved in the Nearby 5.0 review queue (engine score ${score}). Recorded as a qualified opportunity; a CRM lead is created by staff once contact details are lawfully obtained. Source: ${payload.sourceUrl || 'not recorded'}.`,
    recipients: ['NEARBY_REVIEW_TEAM'],
    correlationId,
    actor,
  });

  const record = { eventId, signalId: signal.id, opportunityId: opportunity.id, correlationId, receivedAt: now };
  handoffEvents.set(eventId, record);
  return { ok: true, duplicate: false, ...record };
}
