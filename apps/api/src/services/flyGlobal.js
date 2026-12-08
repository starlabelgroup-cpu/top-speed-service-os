// ─── FLY Global / TeleFly service (PT-376, 2026-12-08) ──────────────────
// The Fly Global sequel package's sandbox layer, ported faithfully
// from its starter (server.py) into the PT-375 FLY module — never a
// second backend. What the starter actually implements, and what this
// service ports:
//  - consent records (contact + channel + allowed) where the LATEST
//    record governs — the starter's ORDER BY id DESC LIMIT 1 lookup;
//  - simulated messages that can only be recorded when the latest
//    consent allows them ("No recorded permission" otherwise) and are
//    born status SIMULATED — the starter contains no provider call,
//    and neither does this service: NOTHING IS EVER SENT from here;
//  - network records (signals / leads / publishers / bookings) — here
//    signals get the blueprint §12 schema (FlyFrequency channel,
//    FlyZone level, expiry) and the other three kinds are generic
//    FlyRecord rows.
// Standing honesty rules for this module:
//  - TeleFly is SANDBOX ONLY: no carrier/messaging provider is
//    connected (Twilio NOT_CONNECTED), and real sending stays behind
//    the standing Twilio ISV + TCPA/DNC/consent/recording-notice
//    legal-review gates. Consent checks FAIL CLOSED (blueprint §13).
//  - FlyRecord rows are FLY-network-side records only — Lead Center
//    (PT-314), FlyPlacement (PT-375) and Book OS stay the systems of
//    record for leads, publishers and bookings.
//  - The Global rate card is PROPOSED data, used in NO computation.

import { flyRepo } from '../db/flyRepo.js';
import {
  FLY_EVENT_CONVENTIONS,
  FLY_FREQUENCY_CHANNELS,
  FLY_GLOBAL_DATA_STATUS,
  FLY_OBJECTIVES,
  FLY_BILLING_MODELS,
  FLY_PILOT_MARKETS,
  FLY_PILOT_NOTE,
  FLY_PORTS,
  FLY_SIGNAL_CATEGORIES,
  FLY_WAVE_ALLOCATION,
  FLY_ZONES,
  TELEFLY_CHANNELS,
  TELEFLY_STATE,
  flyFrequencyChannel,
} from '../data/flyFrequency.js';
import {
  FLY_GLOBAL_REGISTRY_NOTE,
  FLY_GLOBAL_REGISTRY_STATUS,
  GLOBAL_ALL_NAMES,
  GLOBAL_COLLISIONS,
  GLOBAL_FAMILIES,
} from '../data/flyGlobalRegistry.js';
import { FLY_GLOBAL_RATE_CARD } from '../data/flyGlobalRateCard.js';

export const FLY_TELEFLY_NOTE = TELEFLY_STATE.note;
export const FLY_RECORDS_NOTE = 'FLY network records are network-side records only: Lead Center stays the system of record for leads, FlyPlacement for publishers, and Book OS for bookings. A record here activates, books or sends nothing.';

function fail(status, code, message, extra) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  if (extra) Object.assign(err, extra);
  return err;
}

function isBoundedString(value, min, max) {
  return typeof value === 'string' && value.trim().length >= min && value.trim().length <= max;
}

// ─── Signals (FlySignal, blueprint §§09/12) ─────────────────────────

export function validateFlySignalInput(input) {
  const errors = [];
  if (!isBoundedString(input?.title, 1, 200)) errors.push('title must be a string of 1..200 characters');
  if (!isBoundedString(input?.category, 1, 60)) errors.push('category must be a string of 1..60 characters');
  if (!isBoundedString(input?.market, 1, 100)) errors.push('market must be a string of 1..100 characters');
  if (input?.channelId != null && !flyFrequencyChannel(input.channelId)) {
    errors.push('channelId must be a FlyFrequency channel id');
  }
  if (input?.zone != null && !FLY_ZONES.includes(input.zone)) {
    errors.push(`zone must be one of: ${FLY_ZONES.join(', ')}`);
  }
  if (input?.detail != null && !isBoundedString(input.detail, 0, 4000)) {
    errors.push('detail must be a string of at most 4000 characters');
  }
  if (input?.expiresAt != null && Number.isNaN(Date.parse(input.expiresAt))) {
    errors.push('expiresAt must be an ISO date string');
  }
  return { valid: errors.length === 0, errors };
}

export async function createFlySignal(input, createdById = null) {
  const validation = validateFlySignalInput(input);
  if (!validation.valid) throw fail(400, 'INVALID_SIGNAL', 'Invalid FLY signal', { validation });
  const channel = input.channelId != null ? flyFrequencyChannel(input.channelId) : null;
  const signal = await flyRepo.createSignal({
    title: input.title.trim(),
    // When a FlyFrequency channel is given and no explicit category is
    // supplied beyond its label, the channel label is the category.
    category: input.category.trim(),
    channelId: channel ? channel.id : null,
    market: input.market.trim(),
    zone: input.zone ?? 'city',
    detail: input.detail ?? null,
    expiresAt: input.expiresAt ?? null,
    createdById: createdById ?? null,
  });
  return { signal, validation };
}

export async function listFlySignals(filters = {}) {
  const signals = await flyRepo.listSignals(filters);
  return { signals, count: signals.length };
}

// ─── Consent evidence (TeleFly, blueprint §13) ──────────────────────

export function validateFlyConsentInput(input) {
  const errors = [];
  if (!isBoundedString(input?.contact, 1, 200)) errors.push('contact must be a string of 1..200 characters');
  if (!TELEFLY_CHANNELS.includes(input?.channel)) {
    errors.push(`channel must be one of: ${TELEFLY_CHANNELS.join(', ')}`);
  }
  if (typeof input?.allowed !== 'boolean') errors.push('allowed must be a boolean');
  if (input?.purpose != null && !['service', 'promotional'].includes(input.purpose)) {
    errors.push('purpose must be service or promotional');
  }
  if (input?.source != null && !isBoundedString(input.source, 0, 200)) {
    errors.push('source must be a string of at most 200 characters');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Record a consent decision. Consent is an append-only evidence log:
 * an opt-out is a NEW record with allowed=false, and the latest record
 * for a contact+channel governs (the starter's semantics). Nothing is
 * deleted, so the permission history stays auditable (blueprint §13:
 * record permission evidence and purpose).
 */
export async function recordFlyConsent(input, createdById = null) {
  const validation = validateFlyConsentInput(input);
  if (!validation.valid) throw fail(400, 'INVALID_CONSENT', 'Invalid consent record', { validation });
  const record = await flyRepo.createConsentRecord({
    contact: input.contact.trim(),
    channel: input.channel,
    allowed: input.allowed,
    purpose: input.purpose ?? null,
    source: input.source ?? null,
    createdById: createdById ?? null,
  });
  return { record, validation };
}

export async function listFlyConsent(filters = {}) {
  const records = await flyRepo.listConsentRecords(filters);
  return { records, count: records.length };
}

export async function latestFlyConsent(contact, channel) {
  const record = await flyRepo.latestConsent(contact, channel);
  return { contact, channel, record, allowed: record ? record.allowed === true : false };
}

// ─── Simulated messages (TeleFly sandbox) ───────────────────────────

export function validateFlyMessageInput(input) {
  const errors = [];
  if (!isBoundedString(input?.contact, 1, 200)) errors.push('contact must be a string of 1..200 characters');
  if (!TELEFLY_CHANNELS.includes(input?.channel)) {
    errors.push(`channel must be one of: ${TELEFLY_CHANNELS.join(', ')}`);
  }
  if (!isBoundedString(input?.body, 1, 2000)) errors.push('body must be a string of 1..2000 characters');
  return { valid: errors.length === 0, errors };
}

/**
 * Simulate a message — the starter's /api/messages, faithfully: the
 * latest consent record for the contact+channel must exist and allow
 * it, otherwise the request FAILS CLOSED with NO_RECORDED_PERMISSION
 * (the starter's "No recorded permission"). The record is created with
 * status SIMULATED and the consent record that authorized it linked as
 * evidence. No provider exists in this path: sent is always false.
 */
export async function simulateFlyMessage(input, createdById = null) {
  const validation = validateFlyMessageInput(input);
  if (!validation.valid) throw fail(400, 'INVALID_MESSAGE', 'Invalid message', { validation });
  const contact = input.contact.trim();
  const consent = await flyRepo.latestConsent(contact, input.channel);
  if (!consent || consent.allowed !== true) {
    throw fail(403, 'NO_RECORDED_PERMISSION', 'No recorded permission');
  }
  const message = await flyRepo.createMessage({
    contact,
    channel: input.channel,
    body: input.body,
    consentRecordId: consent.id,
    createdById: createdById ?? null,
  });
  return { message, simulated: true, sent: false };
}

export async function listFlyMessages(filters = {}) {
  const messages = await flyRepo.listMessages(filters);
  return { messages, count: messages.length, simulatedOnly: true };
}

// ─── Network records (sandbox leads / publishers / bookings) ────────

export const FLY_RECORD_KINDS = ['LEAD', 'PUBLISHER', 'BOOKING'];

export function validateFlyRecordInput(input) {
  const errors = [];
  if (!FLY_RECORD_KINDS.includes(input?.kind)) {
    errors.push(`kind must be one of: ${FLY_RECORD_KINDS.join(', ')}`);
  }
  if (!isBoundedString(input?.name, 1, 200)) errors.push('name must be a string of 1..200 characters');
  if (input?.detail != null && !isBoundedString(input.detail, 0, 4000)) {
    errors.push('detail must be a string of at most 4000 characters');
  }
  if (input?.market != null && !isBoundedString(input.market, 0, 100)) {
    errors.push('market must be a string of at most 100 characters');
  }
  return { valid: errors.length === 0, errors };
}

export async function createFlyRecord(input, createdById = null) {
  const validation = validateFlyRecordInput(input);
  if (!validation.valid) throw fail(400, 'INVALID_RECORD', 'Invalid FLY network record', { validation });
  const record = await flyRepo.createRecord({
    kind: input.kind,
    name: input.name.trim(),
    detail: input.detail ?? null,
    market: input.market ?? null,
    createdById: createdById ?? null,
  });
  return { record, validation };
}

export async function listFlyRecords(filters = {}) {
  const records = await flyRepo.listRecords(filters);
  return { records, count: records.length, note: FLY_RECORDS_NOTE };
}

// ─── Global data (registry, frequency, rate card) ───────────────────

export function flyFrequency() {
  return {
    status: FLY_GLOBAL_DATA_STATUS,
    channels: FLY_FREQUENCY_CHANNELS,
    zones: FLY_ZONES,
    signalCategories: FLY_SIGNAL_CATEGORIES,
    waveAllocation: FLY_WAVE_ALLOCATION,
    ports: FLY_PORTS,
    eventConventions: FLY_EVENT_CONVENTIONS,
    objectives: FLY_OBJECTIVES,
    billingModels: FLY_BILLING_MODELS,
    teleFlyChannels: TELEFLY_CHANNELS,
  };
}

export function flyGlobalRegistry() {
  return {
    status: FLY_GLOBAL_REGISTRY_STATUS,
    note: FLY_GLOBAL_REGISTRY_NOTE,
    count: GLOBAL_ALL_NAMES.length,
    families: GLOBAL_FAMILIES,
    allNames: GLOBAL_ALL_NAMES,
    collisions: GLOBAL_COLLISIONS,
  };
}

export function flyGlobalRateCard() {
  return FLY_GLOBAL_RATE_CARD;
}

// ─── Seed + overview ────────────────────────────────────────────────

export const FLY_DEMO_SIGNAL_TITLE = 'Appliance repair capacity — Lauderhill (demo signal)';

/**
 * Seed (PT-375 style, called from the Global overview and the PT-375
 * console): when no FlySignal exists at all, one DEMO signal on the
 * FlyFrequency appliance channel (111) in Lauderhill — a Core-12
 * matcher city and a §11 start-with pilot market. Labeled DEMO in its
 * detail; it is a specification demonstration, not a live market
 * signal, and it publishes nothing anywhere.
 */
export async function seedFlyGlobalDemo() {
  const existing = await flyRepo.listSignals({});
  if (existing.length === 0) {
    await flyRepo.createSignal({
      title: FLY_DEMO_SIGNAL_TITLE,
      category: 'appliance',
      channelId: 111,
      market: 'Lauderhill',
      zone: 'city',
      detail: 'DEMO signal seeded for the FlyOS console (PT-376) — specification demonstration, not a live market signal.',
      expiresAt: null,
      createdById: null,
    });
  }
}

export async function flyGlobalSummary() {
  await seedFlyGlobalDemo();
  const signals = await flyRepo.listSignals({});
  const consent = await flyRepo.listConsentRecords({});
  const messages = await flyRepo.listMessages({});
  const records = await flyRepo.listRecords({});
  const recordsByKind = { LEAD: 0, PUBLISHER: 0, BOOKING: 0 };
  for (const r of records) {
    if (recordsByKind[r.kind] != null) recordsByKind[r.kind] += 1;
  }
  return {
    signals: signals.length,
    consentRecords: consent.length,
    simulatedMessages: messages.length,
    records: records.length,
    recordsByKind,
    globalRegistryCount: GLOBAL_ALL_NAMES.length,
    teleFly: TELEFLY_STATE,
    pilotMarkets: FLY_PILOT_MARKETS,
    pilotNote: FLY_PILOT_NOTE,
    notes: [FLY_TELEFLY_NOTE, FLY_RECORDS_NOTE],
  };
}

export async function flyGlobalOverview() {
  const summary = await flyGlobalSummary();
  const signals = await flyRepo.listSignals({});
  const consent = await flyRepo.listConsentRecords({});
  const messages = await flyRepo.listMessages({});
  const records = await flyRepo.listRecords({});
  return {
    generatedAt: new Date().toISOString(),
    summary,
    signals,
    consent,
    messages,
    records,
    frequency: flyFrequency(),
    teleFly: TELEFLY_STATE,
    pilotMarkets: FLY_PILOT_MARKETS,
    pilotNote: FLY_PILOT_NOTE,
    recordsNote: FLY_RECORDS_NOTE,
    teleFlyNote: FLY_TELEFLY_NOTE,
  };
}
