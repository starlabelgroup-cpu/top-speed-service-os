// ─── Top Speed Direct service (PT-400, 2026-12-08) ───────────────
// The Codex 57 Top Speed Direct 5.0 foundation, ported from
// server.mjs + schema.sql into the Service OS (the Node tree was
// read as reference, never run). The starter's mechanics, kept
// rule-for-rule where the starter has a rule:
//  - contacts carry CHANNEL-SPECIFIC consent — email consent and
//    SMS consent are separate fields, and either consent claimed
//    without consent evidence on the record is refused at creation
//    (the starter's 'Consent evidence required');
//  - campaigns (channel email | sms) move draft → approved →
//    queued → simulated. Approval is a distinct step: queueing a
//    draft is refused. There is NO live-send path anywhere in this
//    module — it imports no provider SDK and calls no provider;
//    simulate is the terminal state and its result string says so;
//  - eligibility (the starter's eligible(), extended with the
//    evidence requirement the task binds): not suppressed, consent
//    for THAT channel, a destination on that channel, and consent
//    evidence on the record. Unknown / absent consent is always
//    ineligible (the PT-319 rule);
//  - rolling frequency caps, all messages treated as promotional:
//    at most 2 email campaigns per 7 days and 2 SMS campaigns per
//    30 days — enforced at queue time at the campaign level (a
//    third queue inside the window is refused) and per contact
//    (the starter's per-contact count, contacts at cap skipped);
//  - suppression cancels the contact's queued messages, clears
//    both consents, and is re-checked at simulate time — a message
//    queued before a suppression lands 'suppressed', never
//    'simulated'. Suppression rows written for outbound lists
//    store only the SHA-256 hash of the destination (the PT-319
//    pattern: trim + lowercase, sha256 hex); the Direct contact
//    record itself is an internal staff CRM record and keeps its
//    consent evidence visible to staff;
//  - partner restrictions are stored, not enforced — exactly the
//    package README's stated limitation, recorded not hidden;
//  - every mutating operation writes a DirectAudit row (the
//    starter's audit table).

import { createHash } from 'node:crypto';
import { directRepo } from '../db/directRepo.js';
import {
  DIRECT_CHANNELS,
  DIRECT_DELIVERY_MODE,
  DIRECT_ELIGIBILITY_NOTE,
  DIRECT_FREQUENCY_LIMITS,
  DIRECT_GO_LIVE_GATES,
  DIRECT_LIMITS,
  DIRECT_NOTE,
  DIRECT_PROVIDERS,
} from '../data/directRegistry.js';

function fail(status, code, message, extra) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  if (extra) Object.assign(err, extra);
  return err;
}

// The starter's required(): a required string, trimmed.
function clean(value, field, max = DIRECT_LIMITS.shortText) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
    throw fail(400, 'INVALID_FIELD', `Invalid ${field}`);
  }
  return value.trim();
}

function optionalClean(value, max = DIRECT_LIMITS.shortText) {
  if (value == null) return null;
  if (typeof value !== 'string' || value.trim().length > max) {
    throw fail(400, 'INVALID_FIELD', 'Invalid optional field');
  }
  return value.trim() || null;
}

function channelCheck(value) {
  if (!DIRECT_CHANNELS.includes(value)) {
    throw fail(400, 'INVALID_CHANNEL', 'Invalid channel');
  }
  return value;
}

// The PT-319 suppression hash: sha256 of the trimmed, lowercased
// destination. Identical normalisation to services/recovery.js
// hashContact so a Direct suppression hash matches the platform's.
export function hashDestination(value) {
  return createHash('sha256').update(String(value || '').trim().toLowerCase()).digest('hex');
}

// The starter's eligible(), with the evidence gate the port binds:
// a claimed consent without evidence on the record never queues.
export function eligible(contact, channel) {
  if (!contact || contact.suppressed) return false;
  if (!DIRECT_CHANNELS.includes(channel)) return false;
  const consent = channel === 'email' ? contact.emailConsent : contact.smsConsent;
  const destination = channel === 'email' ? contact.email : contact.sms;
  if (!consent || !destination) return false;
  if (typeof contact.evidence !== 'string' || !contact.evidence.trim()) return false;
  return true;
}

async function audit(actorId, action, detail) {
  await directRepo.createAudit({ actorId, action, detail });
}

async function requireContact(contactId) {
  if (typeof contactId !== 'string' || !contactId) {
    throw fail(400, 'INVALID_CONTACT', 'A contact is required');
  }
  const contact = await directRepo.getContact(contactId);
  if (!contact) throw fail(404, 'CONTACT_NOT_FOUND', 'Contact not found');
  return contact;
}

async function requireCampaign(campaignId) {
  if (typeof campaignId !== 'string' || !campaignId) {
    throw fail(400, 'INVALID_CAMPAIGN', 'A campaign is required');
  }
  const campaign = await directRepo.getCampaign(campaignId);
  if (!campaign) throw fail(404, 'CAMPAIGN_NOT_FOUND', 'Campaign not found');
  return campaign;
}

function windowStartIso(channel, now = new Date()) {
  const days = DIRECT_FREQUENCY_LIMITS[channel].windowDays;
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString();
}

// ─── Contacts ─────────────────────────────────────────────────────

// The starter's contact validation, field for field: a contact
// needs at least one destination; the email must parse; the phone
// must be E.164; either consent claimed without evidence is a 400.
export async function createContact(input, actorId) {
  const emailRaw = typeof input?.email === 'string' ? input.email.trim().toLowerCase() : '';
  const smsRaw = typeof input?.sms === 'string' ? input.sms.trim() : '';
  if (!emailRaw && !smsRaw) {
    throw fail(400, 'CONTACT_DESTINATION_REQUIRED', 'Contact required: an email or an SMS number');
  }
  if (emailRaw && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw)) {
    throw fail(400, 'INVALID_EMAIL', 'Invalid email');
  }
  if (smsRaw && !/^\+[1-9]\d{7,14}$/.test(smsRaw)) {
    throw fail(400, 'INVALID_SMS', 'Use E.164 phone');
  }
  const emailConsent = input?.emailConsent === true;
  const smsConsent = input?.smsConsent === true;
  const evidence = optionalClean(input?.evidence, 1000);
  if ((emailConsent || smsConsent) && !evidence) {
    throw fail(400, 'CONSENT_EVIDENCE_REQUIRED', 'Consent evidence required');
  }
  const contact = await directRepo.createContact({
    name: clean(input?.name, 'name'),
    email: emailRaw || null,
    sms: smsRaw || null,
    city: optionalClean(input?.city),
    emailConsent,
    smsConsent,
    evidence,
    createdById: actorId,
  });
  await audit(actorId, 'contact', { id: contact.id });
  return contact;
}

export async function listContacts(filters = {}) {
  return directRepo.listContacts({ city: filters.city ?? null });
}

// Suppression (the starter's /api/suppress): the contact is marked
// suppressed, both consents are cleared, every queued message for
// the contact is cancelled into 'suppressed', and one hashed
// suppression row per destination is written for outbound lists —
// hashes only, never the raw destination (PT-319 pattern).
export async function suppressContact(contactId, input, actorId) {
  const contact = await requireContact(contactId);
  const reason = optionalClean(input?.reason, 1000);
  const updated = await directRepo.updateContact(contact.id, {
    suppressed: true,
    emailConsent: false,
    smsConsent: false,
  });
  const cancelled = await directRepo.cancelQueuedForContact(contact.id);
  const suppressions = [];
  for (const channel of DIRECT_CHANNELS) {
    const destination = channel === 'email' ? contact.email : contact.sms;
    if (!destination) continue;
    suppressions.push(await directRepo.createSuppression({
      channel,
      valueHash: hashDestination(destination),
      reason,
      contactId: contact.id,
      createdById: actorId,
    }));
  }
  await audit(actorId, 'suppress', { id: contact.id, cancelled, suppressions: suppressions.length });
  return { contact: updated, cancelled, suppressions };
}

export async function listSuppressions() {
  return directRepo.listSuppressions(200);
}

// ─── Campaigns ────────────────────────────────────────────────────

export async function createCampaign(input, actorId) {
  const campaign = await directRepo.createCampaign({
    name: clean(input?.name, 'name'),
    channel: channelCheck(input?.channel),
    subject: optionalClean(input?.subject),
    content: clean(input?.content, 'content', DIRECT_LIMITS.bodyText),
    city: optionalClean(input?.city),
    createdById: actorId,
  });
  await audit(actorId, 'campaign', { id: campaign.id });
  return campaign;
}

export async function listCampaigns(filters = {}) {
  return directRepo.listCampaigns({
    channel: filters.channel ?? null,
    status: filters.status ?? null,
  });
}

// Approval lands only on a draft (the starter's UPDATE carries the
// same WHERE); anything else is refused honestly, not no-oped.
export async function approveCampaign(campaignId, actorId) {
  const campaign = await requireCampaign(campaignId);
  if (campaign.status !== 'draft') {
    throw fail(409, 'CAMPAIGN_NOT_DRAFT', 'Only a draft campaign can be approved');
  }
  const updated = await directRepo.updateCampaign(campaign.id, { status: 'approved' });
  await audit(actorId, 'approve', { id: campaign.id });
  return updated;
}

// Queueing (the starter's /api/queue): the campaign must stand
// approved; the campaign-level rolling cap refuses a third queue
// inside the window; then each city-matching contact is queued
// only when eligible and under its per-contact cap, insert-or-
// ignore under the (campaign, contact) unique pair.
export async function queueCampaign(campaignId, actorId) {
  const campaign = await requireCampaign(campaignId);
  if (campaign.status !== 'approved') {
    throw fail(409, 'APPROVAL_REQUIRED', 'Approval required');
  }
  const limit = DIRECT_FREQUENCY_LIMITS[campaign.channel];
  const sinceIso = windowStartIso(campaign.channel);
  const queuedCampaigns = await directRepo.countQueuedCampaignsSince(campaign.channel, sinceIso);
  if (queuedCampaigns >= limit.maxCampaigns) {
    throw fail(409, 'FREQUENCY_CAP', `Frequency cap: at most ${limit.maxCampaigns} ${campaign.channel} campaigns per ${limit.windowDays} days`);
  }
  const contacts = await directRepo.listContactsForCity(campaign.city || '');
  let count = 0;
  for (const contact of contacts) {
    if (!eligible(contact, campaign.channel)) continue;
    const recent = await directRepo.countContactMessagesSince(contact.id, campaign.channel, sinceIso);
    if (recent >= limit.maxCampaigns) continue;
    const { created } = await directRepo.createMessageIgnore({
      campaignId: campaign.id,
      contactId: contact.id,
      channel: campaign.channel,
    });
    if (created) count += 1;
  }
  const updated = await directRepo.updateCampaign(campaign.id, {
    status: 'queued',
    queuedAt: new Date(),
  });
  await audit(actorId, 'queue', { campaign: campaign.id, count, mode: 'simulation' });
  return { campaign: updated, count, mode: 'simulation' };
}

// Simulation (the starter's /api/simulate): every queued message
// is re-checked against its contact's CURRENT eligibility — a
// contact suppressed or consent-cleared after queueing lands in
// 'suppressed'. Eligible messages land in 'simulated' with the
// no-delivery result. This function performs no network call and
// no provider invocation of any kind; campaigns whose queue was
// drained move to 'simulated'.
export async function simulateMessages(input, actorId) {
  const campaignId = input?.campaignId ? String(input.campaignId) : null;
  if (campaignId) await requireCampaign(campaignId);
  const queued = await directRepo.listQueuedMessages(campaignId);
  let simulated = 0;
  let suppressed = 0;
  const touchedCampaigns = new Set();
  for (const message of queued) {
    const contact = await directRepo.getContact(message.contactId);
    const ok = eligible(contact, message.channel);
    await directRepo.updateMessage(message.id, {
      status: ok ? 'simulated' : 'suppressed',
      result: ok
        ? 'Simulated — no external delivery (providers NOT_CONNECTED for Direct)'
        : 'Suppressed at simulate time — eligibility re-check failed',
    });
    if (ok) simulated += 1; else suppressed += 1;
    touchedCampaigns.add(message.campaignId);
  }
  for (const id of touchedCampaigns) {
    const campaign = await directRepo.getCampaign(id);
    if (campaign && campaign.status === 'queued') {
      const remaining = await directRepo.listQueuedMessages(id);
      if (!remaining.length) {
        await directRepo.updateCampaign(id, { status: 'simulated' });
      }
    }
  }
  await audit(actorId, 'simulate', { campaign: campaignId, simulated, suppressed, mode: 'simulation' });
  return { simulated, suppressed, mode: 'simulation' };
}

export async function listMessages(filters = {}) {
  return directRepo.listMessages({
    campaignId: filters.campaignId ?? null,
    contactId: filters.contactId ?? null,
    status: filters.status ?? null,
  });
}

// ─── Partner / appliance / publication / booking / event records ──
// The starter's simple record creates. Partner restrictions are
// stored verbatim and NOT enforced (the package README's stated
// limitation — carried honestly, not silently upgraded).

export async function createPartner(input, actorId) {
  const partner = await directRepo.createPartner({
    name: clean(input?.name, 'name'),
    category: optionalClean(input?.category),
    restrictions: optionalClean(input?.restrictions, 2000),
    createdById: actorId,
  });
  await audit(actorId, 'partner', { id: partner.id });
  return partner;
}

export async function listPartners() {
  return directRepo.listPartners(200);
}

export async function createAppliance(input, actorId) {
  const contact = await requireContact(input?.contactId);
  const appliance = await directRepo.createAppliance({
    contactId: contact.id,
    type: clean(input?.type, 'type'),
    brand: optionalClean(input?.brand),
    model: optionalClean(input?.model),
  });
  await audit(actorId, 'appliance', { id: appliance.id });
  return appliance;
}

export async function listAppliances(filters = {}) {
  return directRepo.listAppliances({ contactId: filters.contactId ?? null });
}

export async function createPublication(input, actorId) {
  const publication = await directRepo.createPublication({
    title: clean(input?.title, 'title'),
    content: clean(input?.content, 'content', DIRECT_LIMITS.bodyText),
  });
  await audit(actorId, 'publication', { id: publication.id });
  return publication;
}

export async function listPublications() {
  return directRepo.listPublications(200);
}

export async function createBooking(input, actorId) {
  const contact = await requireContact(input?.contactId);
  const booking = await directRepo.createBooking({
    contactId: contact.id,
    service: clean(input?.service, 'service'),
  });
  await audit(actorId, 'booking', { id: booking.id });
  return booking;
}

export async function listBookings(filters = {}) {
  return directRepo.listBookings({ contactId: filters.contactId ?? null });
}

export async function createEvent(input, actorId) {
  const payload = input?.payload && typeof input.payload === 'object' ? input.payload : {};
  const event = await directRepo.createEvent({
    type: clean(input?.type, 'type'),
    contactId: input?.contactId ? String(input.contactId) : null,
    payload,
  });
  await audit(actorId, 'event', { id: event.id });
  return event;
}

export async function listEvents() {
  return directRepo.listEvents(200);
}

export async function listAudit() {
  return directRepo.listAudit(200);
}

// ─── Console ──────────────────────────────────────────────────────

export async function directConsole() {
  const [contacts, campaigns, messages, partners, appliances, publications, bookings, events, suppressions, auditRows] = await Promise.all([
    directRepo.listContacts({ limit: 500 }),
    directRepo.listCampaigns({ limit: 200 }),
    directRepo.listMessages({ limit: 500 }),
    directRepo.listPartners(200),
    directRepo.listAppliances({ limit: 200 }),
    directRepo.listPublications(200),
    directRepo.listBookings({ limit: 200 }),
    directRepo.listEvents(200),
    directRepo.listSuppressions(200),
    directRepo.listAudit(100),
  ]);
  const campaignsByStatus = {};
  for (const c of campaigns) campaignsByStatus[c.status] = (campaignsByStatus[c.status] || 0) + 1;
  const messagesByStatus = {};
  for (const m of messages) messagesByStatus[m.status] = (messagesByStatus[m.status] || 0) + 1;
  return {
    contacts,
    campaigns,
    messages,
    partners,
    appliances,
    publications,
    bookings,
    events,
    suppressions,
    audit: auditRows,
    summary: {
      contacts: contacts.length,
      consentedEmail: contacts.filter((c) => c.emailConsent && !c.suppressed).length,
      consentedSms: contacts.filter((c) => c.smsConsent && !c.suppressed).length,
      suppressedContacts: contacts.filter((c) => c.suppressed).length,
      campaigns: campaigns.length,
      campaignsByStatus,
      messages: messages.length,
      messagesByStatus,
      partners: partners.length,
      appliances: appliances.length,
      publications: publications.length,
      bookings: bookings.length,
      events: events.length,
      suppressions: suppressions.length,
      audit: auditRows.length,
    },
    registry: {
      note: DIRECT_NOTE,
      eligibility: DIRECT_ELIGIBILITY_NOTE,
      deliveryMode: DIRECT_DELIVERY_MODE,
      providers: DIRECT_PROVIDERS,
      frequencyLimits: DIRECT_FREQUENCY_LIMITS,
      goLiveGates: DIRECT_GO_LIVE_GATES,
    },
  };
}
