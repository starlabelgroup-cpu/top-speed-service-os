// ─── Top Speed Intelligence 360 / Intelligence HQ service (PT-401, 2026-12-08) ───
// The Codex 56 first-party intelligence layer, ported from
// server.mjs of the reference package (read as reference, never
// run) into the Service OS. The starter's rules, kept rule-for-rule
// where the starter has a rule:
//  - a property is registered with an ID, a name and an EXACT
//    origin; public (browser) posts are accepted only when the
//    request Origin equals the property's registered origin;
//  - public ingestion is rate-limited per IP per minute (in-memory,
//    exactly as the starter — persistent limits are roadmap spec);
//  - a browser may send only the public event types, and only for a
//    session whose analytics consent is currently granted;
//  - withdrawing consent deletes that session's ANONYMOUS events
//    (events attached to a customer record survive — they were
//    placed there by a server producer, not by the browser);
//  - event ids are stable deduplication keys: a re-sent event is
//    accepted:false and stored once;
//  - financial events (payment.paid / payment.refunded) are
//    server-only, carry integer cents, and are forwarded — the
//    browser path can never create one or attach a customer;
//  - customer records are explicit (label only — never contact
//    details) and a journey is only the events a server producer
//    attached to that record: no automatic identity linking.
// Standing honesty rules (the package's own, carried in the
// registry): counts are EVENTS, not unique leads or jobs; revenue
// is recorded payments less recorded refunds, not accounting
// revenue; never ingest raw search terms, contact details or
// sensitive form fields.

import { intelligenceHqRepo } from '../db/intelligenceHqRepo.js';
import {
  INTELLIGENCE_CUSTOMER_LIMIT,
  INTELLIGENCE_EVENT_TYPES,
  INTELLIGENCE_FIELD_MAX,
  INTELLIGENCE_FIELD_PATTERN,
  INTELLIGENCE_FINANCIAL_EVENT_TYPES,
  INTELLIGENCE_HONESTY_RULES,
  INTELLIGENCE_HQ_NOTE,
  INTELLIGENCE_JOURNEY_LIMIT,
  INTELLIGENCE_NAME_MAX,
  INTELLIGENCE_OVERVIEW_DAYS,
  INTELLIGENCE_PUBLIC_EVENT_TYPES,
  INTELLIGENCE_RATE_LIMIT_PER_MINUTE,
  INTELLIGENCE_RECENT_LIMIT,
  INTELLIGENCE_ROADMAP_BACKLOG,
} from '../data/intelligenceHqRegistry.js';

function fail(status, code, message, extra) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  if (extra) Object.assign(err, extra);
  return err;
}

// The starter's safe(): a bounded string of word characters,
// spaces and . : - — anything else is not a valid field value.
function safe(value, max = INTELLIGENCE_FIELD_MAX) {
  return typeof value === 'string' && value.length <= max && INTELLIGENCE_FIELD_PATTERN.test(value);
}

// Optional typed event fields keep their value only when safe,
// else null (the starter's rule — never an error, never raw text).
function safeOrNull(value) {
  return safe(value) ? value : null;
}

const EVENT_TYPE_SET = new Set(INTELLIGENCE_EVENT_TYPES);
const PUBLIC_TYPE_SET = new Set(INTELLIGENCE_PUBLIC_EVENT_TYPES);
const FINANCIAL_TYPE_SET = new Set(INTELLIGENCE_FINANCIAL_EVENT_TYPES);

// ── Rate limiting (the starter's in-memory per-IP minute bucket) ──
const rateBuckets = new Map();
function rateLimited(ip) {
  const key = ip || 'unknown';
  const minute = Math.floor(Date.now() / 60000);
  const bucket = rateBuckets.get(key);
  if (bucket && bucket.minute === minute && bucket.count >= INTELLIGENCE_RATE_LIMIT_PER_MINUTE) {
    return true;
  }
  rateBuckets.set(key, {
    minute,
    count: bucket && bucket.minute === minute ? bucket.count + 1 : 1,
  });
  if (rateBuckets.size > 10000) rateBuckets.clear();
  return false;
}

// The public gate shared by consent + browser event posts: the
// property must exist and the request Origin must equal its
// registered origin exactly, then the rate limit applies.
async function publicGate(body, origin, ip) {
  const propertyId = typeof body?.property === 'string' ? body.property : '';
  const property = propertyId ? await intelligenceHqRepo.getProperty(propertyId) : null;
  if (!property || property.origin !== origin) {
    throw fail(403, 'ORIGIN_DENIED', 'Origin denied');
  }
  if (rateLimited(ip)) {
    throw fail(429, 'RATE_LIMITED', 'Rate limited');
  }
  return property;
}

// ── Properties ─────────────────────────────────────────────────────
export async function registerProperty(body, actorId) {
  const id = body?.id;
  const name = body?.name;
  const origin = body?.origin;
  if (!safe(id) || !safe(name, INTELLIGENCE_NAME_MAX)) {
    throw fail(400, 'INVALID_PROPERTY', 'Invalid property');
  }
  let parsed;
  try {
    parsed = new URL(origin);
  } catch {
    throw fail(400, 'INVALID_ORIGIN', 'Invalid origin');
  }
  if (!['https:', 'http:'].includes(parsed.protocol) || parsed.origin !== origin) {
    throw fail(400, 'INVALID_ORIGIN', 'Origin required');
  }
  if (await intelligenceHqRepo.getProperty(id)) {
    throw fail(409, 'PROPERTY_EXISTS', 'Property already registered');
  }
  return intelligenceHqRepo.createProperty({ id, name, origin, createdById: actorId ?? null });
}

export async function listProperties() {
  return intelligenceHqRepo.listProperties();
}

// ── Consent ────────────────────────────────────────────────────────
// Public (browser) path: origin-gated + rate-limited, as above.
export async function recordConsent(body, { origin, ip } = {}) {
  await publicGate(body, origin, ip);
  if (!safe(body?.property) || !safe(body?.session) || typeof body?.allowed !== 'boolean') {
    throw fail(400, 'INVALID_CONSENT', 'Invalid consent');
  }
  await intelligenceHqRepo.upsertConsent(body.property, body.session, body.allowed);
  let purged = 0;
  if (!body.allowed) {
    purged = await intelligenceHqRepo.deleteAnonymousEvents(body.property, body.session);
  }
  return { ok: true, purged };
}

// ── Event ingestion ────────────────────────────────────────────────
function validateEventEnvelope(body) {
  if (
    !safe(body?.id) ||
    !safe(body?.property) ||
    !safe(body?.session) ||
    !EVENT_TYPE_SET.has(body?.type)
  ) {
    throw fail(400, 'INVALID_EVENT', 'Invalid event');
  }
}

export async function ingestBrowserEvent(body, { origin, ip } = {}) {
  await publicGate(body, origin, ip);
  validateEventEnvelope(body);
  // validateEventEnvelope has already established the property id is
  // a safe string; the public gate established it exists.
  if (!PUBLIC_TYPE_SET.has(body.type)) {
    throw fail(403, 'SERVER_EVENT_ONLY', 'Server event only');
  }
  const consent = await intelligenceHqRepo.getConsent(body.property, body.session);
  if (!consent?.allowed) {
    throw fail(403, 'CONSENT_REQUIRED', 'Consent required');
  }
  if (body.customer) {
    throw fail(403, 'INVALID_CUSTOMER', 'Invalid customer');
  }
  const accepted = await intelligenceHqRepo.insertEventIgnore({
    id: body.id,
    property: body.property,
    session: body.session,
    type: body.type,
    city: safeOrNull(body.city),
    appliance: safeOrNull(body.appliance),
    channel: safeOrNull(body.channel),
    amount: 0,
    customer: null,
  });
  return { accepted };
}

export async function ingestServerEvent(body) {
  validateEventEnvelope(body);
  const property = await intelligenceHqRepo.getProperty(body.property);
  if (!property) {
    throw fail(400, 'INVALID_EVENT', 'Invalid event');
  }
  if (body.customer) {
    const customer = await intelligenceHqRepo.getCustomer(body.customer);
    if (!customer) {
      throw fail(403, 'INVALID_CUSTOMER', 'Invalid customer');
    }
  }
  const amount = FINANCIAL_TYPE_SET.has(body.type) ? body.amount : 0;
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw fail(400, 'INVALID_AMOUNT', 'Invalid amount cents');
  }
  const accepted = await intelligenceHqRepo.insertEventIgnore({
    id: body.id,
    property: body.property,
    session: body.session,
    type: body.type,
    city: safeOrNull(body.city),
    appliance: safeOrNull(body.appliance),
    channel: safeOrNull(body.channel),
    amount,
    customer: body.customer || null,
  });
  return { accepted };
}

// ── Customers + journeys ───────────────────────────────────────────
export async function createCustomer(body, actorId) {
  if (!safe(body?.label)) {
    throw fail(400, 'INVALID_LABEL', 'Invalid label');
  }
  const customer = await intelligenceHqRepo.createCustomer({
    label: body.label,
    createdById: actorId ?? null,
  });
  return { id: customer.id, customer };
}

export async function listCustomers() {
  return intelligenceHqRepo.listCustomers(INTELLIGENCE_CUSTOMER_LIMIT);
}

export async function customerJourney(customerId) {
  if (typeof customerId !== 'string' || !customerId) {
    throw fail(400, 'INVALID_CUSTOMER', 'Invalid customer');
  }
  return intelligenceHqRepo.journey(customerId, INTELLIGENCE_JOURNEY_LIMIT);
}

// ── Dashboard reads ────────────────────────────────────────────────
export async function overview(daysParam) {
  const days = INTELLIGENCE_OVERVIEW_DAYS.includes(daysParam) ? daysParam : 7;
  const since = new Date(Date.now() - days * 86400000).toISOString();
  const data = await intelligenceHqRepo.overview(since);
  const rowFor = (type) => data.rows.find((r) => r.type === type);
  const payments = rowFor('payment.paid')?.amount ?? 0;
  const refunds = rowFor('payment.refunded')?.amount ?? 0;
  return {
    days,
    rows: data.rows,
    properties: data.properties,
    cities: data.cities,
    channels: data.channels,
    sessions: data.sessions,
    bookingErrors: rowFor('booking.error')?.n ?? 0,
    revenue: {
      paymentsCents: payments,
      refundsCents: refunds,
      recordedNetCents: payments - refunds,
      note: 'Recorded payments less recorded refunds — not accounting revenue.',
    },
    countsNote: 'Counts are events, not unique leads or jobs.',
  };
}

export async function bookingErrorAlerts() {
  const since = new Date(Date.now() - 86400000).toISOString();
  return intelligenceHqRepo.bookingErrorsByProperty(since);
}

export async function recentEvents(q) {
  const query = typeof q === 'string' && q.trim() ? q.trim().slice(0, INTELLIGENCE_FIELD_MAX) : null;
  return intelligenceHqRepo.recentEvents({ q: query, limit: INTELLIGENCE_RECENT_LIMIT });
}

export async function intelligenceHqConsole() {
  const [properties, customers, overview7, alerts] = await Promise.all([
    listProperties(),
    listCustomers(),
    overview(7),
    bookingErrorAlerts(),
  ]);
  return {
    note: INTELLIGENCE_HQ_NOTE,
    honestyRules: INTELLIGENCE_HONESTY_RULES,
    eventTypes: INTELLIGENCE_EVENT_TYPES,
    publicEventTypes: INTELLIGENCE_PUBLIC_EVENT_TYPES,
    properties,
    customers,
    overview: overview7,
    bookingErrorAlerts24h: alerts,
    sdk: {
      url: '/api/v1/intelligence-hq/sdk.js',
      integration:
        "import { TopSpeedIntelligence } from '<api-base>/intelligence-hq/sdk.js'; const sdk = new TopSpeedIntelligence({ endpoint: '<api-base>', property: '<PROPERTY-ID>' }); await sdk.consent(true) only after affirmative analytics consent.",
    },
    roadmapBacklog: INTELLIGENCE_ROADMAP_BACKLOG,
  };
}
