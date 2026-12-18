// ─── Top Speed Everywhere service (PT-395, 2026-12-08) ─────────────
// The Codex 52 starter's proven workspace core, ported from
// network.py + app.py into the Service OS (the Python tree was read
// as reference and never run). Ported rules, kept field-for-field
// where the starter has a rule:
//  - partner accounts with a business approval flow: business record
//    kinds are accepted only for APPROVED partners (the starter's
//    role gate, carried on the partner record);
//  - owned records in the starter's kind vocabulary and state set,
//    created in `submitted`; publication is moderated and only the
//    starter's PUBLIC kinds may publish;
//  - the payout kind is refused outright ('Payout processing not
//    enabled' — the starter's own answer);
//  - booking / demand / subscription / consent records require
//    data.consent === true; a proposal requires an APPROVED demand;
//  - points are admin-awarded, 1–500 per award, and the ledger
//    reference is unique — a repeated award credits nothing twice;
//  - public discovery serves published PUBLIC kinds only, filtered
//    by city / category (the starter's /api/network/discover);
//  - source events are visit / click / served (app.py).
// Standing honesty rules for this module:
//  - every customer-facing placement is labelled Sponsored, and only
//    PUBLISHED records ever serve;
//  - PulseReserve serves the REAL Book OS availability read — open
//    windows only, never invented slots;
//  - PulseRoute is not built: general-area only, never exact
//    locations (the package's own rule);
//  - the package's repair-side examples ($89 fee, $79/$95 offers)
//    and performance figures are never used — the locked repair
//    price book governs repairs; the network RATE CARD is separate
//    Owner-approved advertiser/publisher pricing for advertising
//    services (2026-12-08), carried as data only — nothing bills
//    against it in this build;
//  - channels are records: nothing here enables, funds or spends in
//    any ad account (Slice 3).
// PT-396 (2026-12-08) organises the network into the two-part model
// the Owner named Ad Share: Part 1 is the PT-395 inbound network above;
// Part 2 (below) is outbound — Top Speed campaigns on partner
// surfaces through the embed kit. Part 2 rules:
//  - a campaign serves through a partner's embed ONLY while the
//    campaign is live AND that partner's placement is live AND the
//    partner is APPROVED; every other state serves an honest empty
//    state — never filler;
//  - campaign copy is booking-first and price-book only: the
//    package's illustrative figures are refused in copy;
//  - partners place the embed themselves — nothing here publishes
//    onto a partner's property; the system serves and tracks only;
//  - embed clicks land in the same attribution contract as
//    PulseStreet (?source= plus the standard utm set).

import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { promises as dnsPromises } from 'node:dns';
import { everywhereRepo } from '../db/everywhereRepo.js';
import { adNetworkRepo } from '../db/adNetworkRepo.js';
import { getWindowAvailability, newYorkNow } from './availability.js';
import { APPOINTMENT_WINDOWS } from './bookos.js';
import { qrSvg } from './qrCodes.js';
import {
  EVERYWHERE_AD_SHARE,
  EVERYWHERE_ADGRID,
  EVERYWHERE_ADGRID_NOTE,
  EVERYWHERE_AGREEMENT_STATES,
  EVERYWHERE_AGREEMENT_TRANSITIONS,
  EVERYWHERE_BUSINESS_KINDS,
  EVERYWHERE_BUSINESS_MODELS,
  EVERYWHERE_CAMPAIGN_FORBIDDEN_PRICE_PATTERNS,
  EVERYWHERE_CAMPAIGN_STATES,
  EVERYWHERE_CAMPAIGN_TRANSITIONS,
  EVERYWHERE_CHANNELS,
  EVERYWHERE_CONNECT_METHODS,
  EVERYWHERE_CONSENT_KINDS,
  EVERYWHERE_CREDITS,
  EVERYWHERE_EVENT_KINDS,
  EVERYWHERE_FREQUENCY_CAP,
  EVERYWHERE_INVENTORY_IDS,
  EVERYWHERE_KINDS,
  EVERYWHERE_MEMBERSHIP_TIERS,
  EVERYWHERE_MODULES,
  EVERYWHERE_NOTE,
  EVERYWHERE_PARTNER_PLACEMENT_STATES,
  EVERYWHERE_PARTNER_PLACEMENT_TRANSITIONS,
  EVERYWHERE_PARTNER_PROGRAMS,
  EVERYWHERE_PARTNER_STATES,
  EVERYWHERE_PARTNER_TYPES,
  EVERYWHERE_PARTNER_VERTICALS,
  EVERYWHERE_ARCHITECTURE_STACK,
  EVERYWHERE_MANAGEMENT_LAYERS,
  EVERYWHERE_PLACEMENT_FORMATS,
  EVERYWHERE_POINTS_MAX_PER_AWARD,
  EVERYWHERE_PUBLIC_KINDS,
  EVERYWHERE_PUBLISHABLE_KINDS,
  EVERYWHERE_RATE_CARD,
  EVERYWHERE_REFERRAL_STATES,
  EVERYWHERE_REFERRAL_TRANSITIONS,
  EVERYWHERE_SETTLEMENT_NOTE,
  EVERYWHERE_SETTLEMENT_STATES,
  EVERYWHERE_SIMULATOR_DEFAULTS,
  EVERYWHERE_SIMULATOR_NOTE,
  EVERYWHERE_SIMULATOR_RANGES,
  EVERYWHERE_SPEC_RECORDS,
  EVERYWHERE_SPONSORED_KINDS,
  EVERYWHERE_STATES,
  EVERYWHERE_SURFACE_TYPES,
  EVERYWHERE_TOKEN_NOTE,
  EVERYWHERE_TOKEN_TTL_SECONDS,
  EVERYWHERE_VERIFICATION_METHODS,
  EVERYWHERE_VERIFICATION_STATES,
} from '../data/everywhereRegistry.js';

function fail(status, code, message, extra) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  if (extra) Object.assign(err, extra);
  return err;
}

// The starter's clean(): a required string, trimmed, 1..n chars.
function clean(value, field, max = 200) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
    throw fail(400, 'INVALID_FIELD', `Invalid ${field}`);
  }
  return value.trim();
}

function optionalClean(value, max = 200) {
  if (value == null) return null;
  if (typeof value !== 'string' || value.trim().length > max) {
    throw fail(400, 'INVALID_FIELD', 'Invalid optional field');
  }
  return value.trim() || null;
}

// ─── Partners (advertiser / publisher / ambassador accounts) ───────

// The spec's partner ID scheme: ADS-<vertical>-#####, sequential
// per vertical. Pre-scheme partners keep a null code until staff
// edit assigns one (on first code-generating create in that
// vertical the sequence starts at 00001); codes are never
// renumbered once issued.
async function nextPartnerCode(vertical) {
  const count = await everywhereRepo.countPartnersByVertical(vertical);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = `ADS-${vertical}-${String(count + 1 + attempt).padStart(5, '0')}`;
    const existing = await everywhereRepo.getPartnerByCode(code);
    if (!existing) return code;
  }
  throw fail(500, 'PARTNER_CODE_EXHAUSTED', 'Could not allocate a partner code');
}

function defaultVerticalForType(type) {
  return type === 'PUBLISHER' ? 'PUB' : 'SVC';
}

export async function createPartner(input, actorId) {
  const type = typeof input?.type === 'string' ? input.type.toUpperCase() : '';
  if (!EVERYWHERE_PARTNER_TYPES.includes(type)) {
    throw fail(400, 'INVALID_PARTNER_TYPE', 'Partner type must be one of: ' + EVERYWHERE_PARTNER_TYPES.join(', '));
  }
  const destinationPath = input?.destinationPath == null ? '/book' : clean(input.destinationPath, 'destinationPath', 500);
  if (!destinationPath.startsWith('/') && !/^https:\/\//i.test(destinationPath)) {
    throw fail(400, 'INVALID_DESTINATION', 'Destination must be a site path or an https URL');
  }
  // Ad Share spec identity (PT-397): vertical + program validated
  // against the registry; the program defaults from the vertical.
  let vertical = typeof input?.vertical === 'string' ? input.vertical.trim().toUpperCase() : '';
  if (!vertical) vertical = defaultVerticalForType(type);
  const verticalEntry = EVERYWHERE_PARTNER_VERTICALS.find((v) => v.id === vertical);
  if (!verticalEntry) {
    throw fail(400, 'INVALID_VERTICAL', 'Partner vertical must be one of: ' + EVERYWHERE_PARTNER_VERTICALS.map((v) => v.id).join(', '));
  }
  let program = optionalClean(input?.program);
  if (program && !EVERYWHERE_PARTNER_PROGRAMS.includes(program)) {
    throw fail(400, 'INVALID_PROGRAM', 'Partner program must be one of the Connect industry programs');
  }
  if (!program) program = verticalEntry.program;
  let referredByPartnerId = null;
  if (input?.referredByPartnerId) {
    const referrer = await everywhereRepo.getPartner(String(input.referredByPartnerId));
    if (!referrer) throw fail(404, 'REFERRER_NOT_FOUND', 'Referring partner not found');
    referredByPartnerId = referrer.id;
  }
  const exclusions = normalizeExclusions(input?.excludedCategories);
  const partner = await everywhereRepo.createPartner({
    name: clean(input?.name, 'name'),
    type,
    contactEmail: optionalClean(input?.contactEmail),
    city: optionalClean(input?.city),
    destinationPath,
    isDemo: input?.isDemo === true,
    partnerCode: await nextPartnerCode(vertical),
    vertical,
    program,
    referredByPartnerId,
    excludedCategories: exclusions,
    createdById: actorId ?? null,
  });
  await everywhereRepo.createAudit({ actorId, action: 'partner_created', targetType: 'partner', targetId: partner.id });
  return partner;
}

// Competitor exclusion record (§17): { categories: [], partnerIds: [] }.
function normalizeExclusions(value) {
  if (value == null) return { categories: [], partnerIds: [] };
  const categories = Array.isArray(value?.categories) ? value.categories : [];
  const partnerIds = Array.isArray(value?.partnerIds) ? value.partnerIds : [];
  return {
    categories: categories.filter((c) => typeof c === 'string').map((c) => c.trim()).filter(Boolean).slice(0, 50),
    partnerIds: partnerIds.filter((c) => typeof c === 'string').map((c) => c.trim()).filter(Boolean).slice(0, 50),
  };
}

function exclusionsOf(partner) {
  const raw = partner?.excludedCategories;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { categories: [], partnerIds: [] };
  return {
    categories: Array.isArray(raw.categories) ? raw.categories : [],
    partnerIds: Array.isArray(raw.partnerIds) ? raw.partnerIds : [],
  };
}

export async function listPartners(limit = 100) {
  const partners = await everywhereRepo.listPartners(limit);
  const withBalances = [];
  for (const partner of partners) {
    withBalances.push({ ...partner, pointsBalance: await everywhereRepo.pointsBalance(partner.id) });
  }
  return withBalances;
}

export async function reviewPartner(id, input, actorId) {
  const status = typeof input?.status === 'string' ? input.status.toUpperCase() : '';
  if (!EVERYWHERE_PARTNER_STATES.includes(status)) {
    throw fail(400, 'INVALID_PARTNER_STATE', 'Partner state must be one of: ' + EVERYWHERE_PARTNER_STATES.join(', '));
  }
  const partner = await everywhereRepo.getPartner(id);
  if (!partner) throw fail(404, 'PARTNER_NOT_FOUND', 'Partner not found');
  const updated = await everywhereRepo.updatePartner(id, {
    status,
    reviewedById: actorId ?? null,
    reviewNote: optionalClean(input?.note, 1000),
  });
  await everywhereRepo.createAudit({ actorId, action: `partner_${status.toLowerCase()}`, targetType: 'partner', targetId: id });
  // Automatic credit award (PT-398): approving a partner who was
  // referred by another partner fires the adopted schedule's
  // approved-publisher-referral award to the referrer — once, by
  // ledger reference. The schedule is ADOPTED (the Owner, 2026-12-08).
  if (status === 'APPROVED' && partner.status !== 'APPROVED' && partner.referredByPartnerId) {
    await autoAwardCredits(partner.referredByPartnerId, 'approved_publisher_referral', `auto:pub-ref:${id}`, actorId)
      .catch(() => null);
  }
  return { ...updated, pointsBalance: await everywhereRepo.pointsBalance(id) };
}

// ─── Records (owned, moderated) ────────────────────────────────────

export async function createRecord(input, actorId) {
  const kind = typeof input?.kind === 'string' ? input.kind.trim().toLowerCase() : '';
  if (!EVERYWHERE_KINDS.includes(kind)) {
    throw fail(400, 'INVALID_KIND', 'Unknown record kind');
  }
  // The starter refuses the payout kind outright — payouts are not
  // enabled anywhere in this network.
  if (kind === 'payout') {
    throw fail(403, 'PAYOUT_NOT_ENABLED', 'Payout processing not enabled');
  }
  const partner = await everywhereRepo.getPartner(String(input?.partnerId || ''));
  if (!partner) throw fail(404, 'PARTNER_NOT_FOUND', 'Partner not found');
  // The starter's business gate: business kinds require an approved
  // business account.
  if (EVERYWHERE_BUSINESS_KINDS.includes(kind) && partner.status !== 'APPROVED') {
    throw fail(403, 'BUSINESS_APPROVAL_REQUIRED', 'Business approval required');
  }
  const data = input?.data ?? {};
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw fail(400, 'INVALID_DATA', 'Record data must be an object');
  }
  if (EVERYWHERE_CONSENT_KINDS.includes(kind) && data.consent !== true) {
    throw fail(400, 'CONSENT_REQUIRED', 'Consent required');
  }
  if (kind === 'proposal') {
    const demandId = data.demandId ?? data.demand_id;
    const target = demandId ? await everywhereRepo.getRecord(String(demandId)) : null;
    if (!target || target.kind !== 'demand' || target.state !== 'approved') {
      throw fail(400, 'APPROVED_DEMAND_REQUIRED', 'Approved demand required');
    }
  }
  if (kind === 'placement') {
    const format = typeof data.format === 'string' ? data.format : '';
    if (!EVERYWHERE_PLACEMENT_FORMATS.some((f) => f.id === format)) {
      throw fail(400, 'INVALID_PLACEMENT_FORMAT', 'Placement data.format must be a known Pulse format');
    }
  }
  const record = await everywhereRepo.createRecord({
    kind,
    partnerId: partner.id,
    city: clean(input?.city, 'city'),
    category: clean(input?.category, 'category'),
    title: clean(input?.title, 'title'),
    data,
    createdById: actorId ?? null,
  });
  await everywhereRepo.createAudit({ actorId, action: 'record_submitted', targetType: 'record', targetId: record.id });
  return record;
}

export async function listRecords(filters = {}) {
  return everywhereRepo.listRecords(filters);
}

export async function reviewRecord(id, input, actorId) {
  const state = typeof input?.state === 'string' ? input.state.trim().toLowerCase() : '';
  if (!EVERYWHERE_STATES.includes(state)) {
    throw fail(400, 'INVALID_STATE', 'State must be one of: ' + EVERYWHERE_STATES.join(', '));
  }
  const record = await everywhereRepo.getRecord(id);
  if (!record) throw fail(404, 'RECORD_NOT_FOUND', 'Record not found');
  // Moderated publication: only publishable kinds may ever be
  // published — the starter's PUBLIC set plus 'placement', whose
  // surface is the owned Pulse network (see the registry note).
  // Everything else stays inside the workspace.
  if (state === 'published' && !EVERYWHERE_PUBLISHABLE_KINDS.includes(record.kind)) {
    throw fail(400, 'PRIVATE_RECORD', 'Private record cannot be published');
  }
  const updated = await everywhereRepo.updateRecord(id, {
    state,
    reviewedById: actorId ?? null,
    reviewNote: optionalClean(input?.note, 1000),
  });
  await everywhereRepo.createAudit({ actorId, action: `record_${state}`, targetType: 'record', targetId: id });
  return updated;
}

export async function cancelRecord(id, actorId) {
  const record = await everywhereRepo.getRecord(id);
  if (!record) throw fail(404, 'RECORD_NOT_FOUND', 'Record not found');
  const updated = await everywhereRepo.updateRecord(id, { state: 'cancelled' });
  await everywhereRepo.createAudit({ actorId, action: 'record_cancelled', targetType: 'record', targetId: id });
  return updated;
}

// ─── Points ledger (admin-awarded, idempotent) ─────────────────────

export async function awardPoints(input, actorId) {
  const points = Number(input?.points);
  if (!Number.isInteger(points) || points < 1 || points > EVERYWHERE_POINTS_MAX_PER_AWARD) {
    throw fail(400, 'INVALID_POINTS', `Points must be an integer between 1 and ${EVERYWHERE_POINTS_MAX_PER_AWARD}`);
  }
  const reference = clean(input?.reference, 'reference');
  const partner = await everywhereRepo.getPartner(String(input?.partnerId || ''));
  if (!partner) throw fail(404, 'PARTNER_NOT_FOUND', 'Partner not found');
  const entry = await everywhereRepo.createPointsEntry({
    partnerId: partner.id,
    points,
    reference,
    reason: optionalClean(input?.reason, 500),
    awardedById: actorId ?? null,
  });
  const balance = await everywhereRepo.pointsBalance(partner.id);
  if (!entry) {
    // The reference already exists: the award was already credited
    // exactly once. Report it instead of crediting twice.
    return { awarded: false, duplicate: true, reference, balance };
  }
  await everywhereRepo.createAudit({ actorId, action: 'points_awarded', targetType: 'partner', targetId: partner.id });
  return { awarded: true, duplicate: false, entry, balance };
}

export async function pointsBalance(partnerId) {
  const partner = await everywhereRepo.getPartner(String(partnerId || ''));
  if (!partner) throw fail(404, 'PARTNER_NOT_FOUND', 'Partner not found');
  return {
    partnerId: partner.id,
    points: await everywhereRepo.pointsBalance(partner.id),
    entries: await everywhereRepo.listPoints(partner.id, 50),
  };
}

// ─── Credits: the ADOPTED award schedule on the same ledger ───────
// Codex 54 §5 (PT-397/398). The mechanics are live and the NUMBERS
// are adopted policy — the Owner adopted the package schedule as
// final on 2026-12-08 (separate from that day's rate-card
// approval), so every award carries scheduleStatus ADOPTED.
// Credits are nontransferable promotional units — never cash,
// never crypto, never a payout.

function creditScheduleEvent(eventId) {
  return EVERYWHERE_CREDITS.awards.find((a) => a.event === eventId) || null;
}

// The one automatic-award path: looks the event up in the adopted
// schedule and credits through the idempotent ledger. Returns null
// when the event is unknown or the reference was already credited.
export async function autoAwardCredits(partnerId, eventId, reference, actorId) {
  const schedule = creditScheduleEvent(eventId);
  if (!schedule) return null;
  const entry = await everywhereRepo.createPointsEntry({
    partnerId,
    points: schedule.credits,
    reference,
    reason: `Ad Share credit (${schedule.label}) — schedule ADOPTED (the Owner, 2026-12-08)`,
    awardedById: actorId ?? null,
  });
  if (!entry) return null;
  await everywhereRepo.createAudit({
    actorId, action: 'credits_auto_awarded', targetType: 'partner', targetId: partnerId,
  }).catch(() => null);
  return { entry, scheduleStatus: EVERYWHERE_CREDITS.status };
}

// Staff-applied scheduled award (an operator records a verified
// event — a qualified referral, a verified video completion — and
// the schedule's amount is credited). Same ledger, same flag.
export async function awardScheduledCredits(input, actorId) {
  const schedule = creditScheduleEvent(typeof input?.event === 'string' ? input.event.trim() : '');
  if (!schedule) {
    throw fail(400, 'UNKNOWN_CREDIT_EVENT', 'Credit event must be one of: ' + EVERYWHERE_CREDITS.awards.map((a) => a.event).join(', '));
  }
  const reference = clean(input?.reference, 'reference');
  const partner = await everywhereRepo.getPartner(String(input?.partnerId || ''));
  if (!partner) throw fail(404, 'PARTNER_NOT_FOUND', 'Partner not found');
  const entry = await everywhereRepo.createPointsEntry({
    partnerId: partner.id,
    points: schedule.credits,
    reference,
    reason: optionalClean(input?.reason, 500) || `Ad Share credit (${schedule.label}) — schedule ADOPTED (the Owner, 2026-12-08)`,
    awardedById: actorId ?? null,
  });
  const balance = await everywhereRepo.pointsBalance(partner.id);
  if (!entry) return { awarded: false, duplicate: true, reference, balance, scheduleStatus: EVERYWHERE_CREDITS.status };
  await everywhereRepo.createAudit({ actorId, action: 'credits_awarded', targetType: 'partner', targetId: partner.id });
  return { awarded: true, duplicate: false, entry, balance, scheduleStatus: EVERYWHERE_CREDITS.status, event: schedule };
}

// Redemption (adopted rate): 125 credits per 1,000 impressions.
// A negative ledger entry with its own unique reference — a repeat
// redemption with the same reference credits nothing twice, and
// the balance can never go below zero by this path.
export async function redeemCredits(input, actorId) {
  const impressions = Number(input?.impressions);
  if (!Number.isInteger(impressions) || impressions <= 0 || impressions % 1000 !== 0) {
    throw fail(400, 'INVALID_IMPRESSIONS', 'Redemption impressions must be a positive multiple of 1,000');
  }
  const reference = clean(input?.reference, 'reference');
  const partner = await everywhereRepo.getPartner(String(input?.partnerId || ''));
  if (!partner) throw fail(404, 'PARTNER_NOT_FOUND', 'Partner not found');
  const cost = EVERYWHERE_CREDITS.redemption.creditsPer1000Impressions * (impressions / 1000);
  const existing = await everywhereRepo.getPointsByReference(reference);
  if (existing) {
    return { redeemed: false, duplicate: true, reference, cost, balance: await everywhereRepo.pointsBalance(partner.id), scheduleStatus: EVERYWHERE_CREDITS.status };
  }
  const balance = await everywhereRepo.pointsBalance(partner.id);
  if (balance < cost) {
    throw fail(400, 'INSUFFICIENT_CREDITS', `Redemption of ${impressions} impressions costs ${cost} credits; the partner balance is ${balance}`);
  }
  const entry = await everywhereRepo.createPointsEntry({
    partnerId: partner.id,
    points: -cost,
    reference,
    reason: `Ad Share redemption: ${impressions} impressions at the adopted rate — schedule ADOPTED (the Owner, 2026-12-08)`,
    awardedById: actorId ?? null,
  });
  if (!entry) {
    return { redeemed: false, duplicate: true, reference, cost, balance: await everywhereRepo.pointsBalance(partner.id), scheduleStatus: EVERYWHERE_CREDITS.status };
  }
  await everywhereRepo.createAudit({ actorId, action: 'credits_redeemed', targetType: 'partner', targetId: partner.id });
  return { redeemed: true, duplicate: false, entry, cost, balance: await everywhereRepo.pointsBalance(partner.id), scheduleStatus: EVERYWHERE_CREDITS.status };
}

// Automatic impression batching (PT-398): served events are the
// network's verified impression stream. Each full batch of 1,000
// served events for one source + subject earns the schedule's
// standard award (premium subjects the premium award) — credited
// once per batch by ledger reference, so replays never double-pay.
export async function autoAwardImpressions({ partnerId, subjectKey, premium = false, actorId = null }) {
  const partner = await everywhereRepo.getPartner(partnerId);
  if (!partner) return [];
  const served = await everywhereRepo.countEventsBySourceKind(partner.sourceCode, 'served', subjectKey || null);
  const batches = Math.floor(served / 1000);
  const awarded = [];
  for (let batch = 1; batch <= batches; batch += 1) {
    const result = await autoAwardCredits(
      partnerId,
      premium ? 'premium_impressions_1000' : 'standard_impressions_1000',
      `auto:imp1000:${partnerId}:${subjectKey || 'all'}:${batch}`,
      actorId,
    ).catch(() => null);
    if (result) awarded.push(result);
  }
  return awarded;
}

// ─── Source events (app.py: visit / click / served) ────────────────

export async function recordEvent(input) {
  const kind = typeof input?.kind === 'string' ? input.kind.trim().toLowerCase() : '';
  if (!EVERYWHERE_EVENT_KINDS.includes(kind)) {
    throw fail(400, 'INVALID_EVENT_KIND', 'Event kind must be one of: ' + EVERYWHERE_EVENT_KINDS.join(', '));
  }
  return everywhereRepo.createEvent({
    kind,
    sourceCode: clean(input?.source, 'source'),
    recordId: input?.recordId ? String(input.recordId) : null,
  });
}

export async function eventSummary() {
  return { events: await everywhereRepo.eventSummary(), total: await everywhereRepo.countEvents() };
}

// ─── Public discovery (PulseMap) — the starter's discover ──────────

export async function discover({ kind = 'offer', city = '', category = '' } = {}) {
  const k = typeof kind === 'string' ? kind.trim().toLowerCase() : '';
  if (!EVERYWHERE_PUBLIC_KINDS.includes(k)) {
    throw fail(400, 'NOT_PUBLIC', 'Kind is not public');
  }
  const rows = await everywhereRepo.listRecords({ kind: k, state: 'published', limit: 100 });
  const cityQ = String(city || '').trim().toLowerCase();
  const catQ = String(category || '').trim().toLowerCase();
  return rows
    .filter((r) => (!cityQ || r.city.toLowerCase() === cityQ) && (!catQ || r.category.toLowerCase() === catQ))
    .map((r) => {
      const sponsored = EVERYWHERE_SPONSORED_KINDS.includes(r.kind);
      return {
        id: r.id,
        kind: r.kind,
        city: r.city,
        category: r.category,
        title: r.title,
        state: r.state,
        sponsored,
        ...(sponsored ? { label: 'Sponsored' } : {}),
      };
    });
}

// ─── Pulse placements (Slice 2) ────────────────────────────────────

const STOPWORDS = new Set(['the', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'my', 'is', 'it', 'for', 'on', 'do', 'you', 'does', 'what', 'how', 'much', 'near', 'me', 'i', 'we', 'can', 'with', 'your', 'not', 'no']);
function textTokens(text) {
  return new Set(
    String(text || '')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 3 && !STOPWORDS.has(t))
      .map((t) => (t.length > 3 && t.endsWith('s') && !t.endsWith('ss') ? t.slice(0, -1) : t)),
  );
}

function placementScore(record, queryTokens) {
  const keywords = Array.isArray(record.data?.keywords) ? record.data.keywords.join(' ') : '';
  const haystack = textTokens(`${record.title} ${record.category} ${keywords}`);
  let score = 0;
  for (const token of queryTokens) if (haystack.has(token)) score += 1;
  return score;
}

async function matchingPlacements(format, text, limit = 3) {
  const queryTokens = textTokens(text);
  if (!queryTokens.size) return [];
  const published = await everywhereRepo.listRecords({ kind: 'placement', state: 'published', limit: 200 });
  return published
    .filter((r) => r.data?.format === format)
    .map((r) => ({ record: r, score: placementScore(r, queryTokens) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

async function sponsoredShape(record) {
  const partner = await everywhereRepo.getPartner(record.partnerId);
  return {
    sponsored: true,
    label: 'Sponsored',
    recordId: record.id,
    title: record.title,
    text: typeof record.data?.text === 'string' ? record.data.text : '',
    url: typeof record.data?.url === 'string' ? record.data.url : '/book',
    partner: partner ? partner.name : null,
    ...(partner?.isDemo ? { demo: true } : {}),
  };
}

// PulseTalk: labelled sponsored options for a Speedy chat message.
// Returns [] when nothing published matches — the caller then leaves
// the chat response exactly as it was.
export async function pulseTalkOptions(message) {
  const matches = await matchingPlacements('pulse_talk', message);
  const options = [];
  for (const { record } of matches) {
    options.push(await sponsoredShape(record));
    const partner = await everywhereRepo.getPartner(record.partnerId);
    if (partner) {
      await everywhereRepo.createEvent({ kind: 'served', sourceCode: partner.sourceCode, recordId: record.id }).catch(() => {});
    }
  }
  return options;
}

// PulseSearch: labelled sponsored results for a Turbo Search query,
// returned BESIDE the organic results — organic ranking is never
// touched by a placement.
export async function pulseSearchResults(query) {
  const matches = await matchingPlacements('pulse_search', query);
  const results = [];
  for (const { record } of matches) {
    results.push(await sponsoredShape(record));
    const partner = await everywhereRepo.getPartner(record.partnerId);
    if (partner) {
      await everywhereRepo.createEvent({ kind: 'served', sourceCode: partner.sourceCode, recordId: record.id }).catch(() => {});
    }
  }
  return results;
}

// PulseReserve: while a PulseReserve placement is published, serve
// the REAL open Book OS windows for today and tomorrow (New York).
// A window appears only when the live availability read says OPEN —
// booked-out and past windows never appear, and nothing is invented.
export async function pulseReserveAvailability() {
  const published = await everywhereRepo.listRecords({ kind: 'placement', state: 'published', limit: 200 });
  const gate = published.find((r) => r.data?.format === 'pulse_reserve');
  if (!gate) {
    return { active: false, label: 'PulseReserve is not published. No availability is shown.', days: [] };
  }
  const now = newYorkNow();
  const tomorrow = new Date(`${now.date}T12:00:00Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const dates = [now.date, tomorrow.toISOString().slice(0, 10)];
  const days = [];
  for (const date of dates) {
    const availability = await getWindowAvailability(date, now);
    days.push({
      date,
      windows: availability.windows
        .filter((w) => w.status === 'OPEN')
        .map((w) => ({ id: w.id, label: w.label, start: w.start, end: w.end })),
    });
  }
  return {
    active: true,
    sponsored: true,
    label: 'Sponsored · PulseReserve — real open appointment windows from Book OS. A window disappears as it books or passes; a booking is confirmed only through the normal booking flow.',
    placement: { recordId: gate.id, title: gate.title },
    days,
  };
}

// ─── PulseStreet: ambassador / partner source links ────────────────

function slugify(name) {
  return String(name || 'partner').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'partner';
}

// The redirect target for a partner's source code, or null when the
// code is unknown or the partner is not APPROVED. The target carries
// ?source= (the starter's convention) plus the standard utm set, so
// the flagship's existing first-touch attribution capture lands it
// on the booking — the existing contract, reused, not forked.
export async function pulseStreetTarget(sourceCode) {
  const partner = await everywhereRepo.getPartnerBySourceCode(String(sourceCode || ''));
  if (!partner || partner.status !== 'APPROVED') return null;
  const base = /^https:\/\//i.test(partner.destinationPath)
    ? partner.destinationPath
    : `https://topspeedserviceos.com${partner.destinationPath.startsWith('/') ? partner.destinationPath : `/${partner.destinationPath}`}`;
  const url = new URL(base);
  url.searchParams.set('source', partner.sourceCode);
  url.searchParams.set('utm_source', 'everywhere');
  url.searchParams.set('utm_medium', partner.type.toLowerCase());
  url.searchParams.set('utm_campaign', slugify(partner.name));
  url.searchParams.set('utm_content', partner.sourceCode);
  return { partner, target: url.toString() };
}

export async function recordStreetClick(sourceCode) {
  const partner = await everywhereRepo.getPartnerBySourceCode(String(sourceCode || ''));
  if (!partner) return;
  await everywhereRepo.createEvent({ kind: 'click', sourceCode: partner.sourceCode, recordId: null }).catch(() => {});
}

// ─── Ad Share Part 2: outbound campaigns + partner placements ──────

function assertCampaignCopy(...texts) {
  const joined = texts.filter((t) => typeof t === 'string').join('\n');
  for (const pattern of EVERYWHERE_CAMPAIGN_FORBIDDEN_PRICE_PATTERNS) {
    if (pattern.test(joined)) {
      throw fail(400, 'ILLUSTRATIVE_PRICE_IN_COPY', 'Campaign copy may not carry the package’s illustrative prices ($89 / $79 / $95). Top Speed offer copy is the locked price book only: $99 diagnostic credited toward the repair / $210 flat labor.');
    }
  }
}

export async function createCampaign(input, actorId) {
  const title = clean(input?.title, 'title');
  const headline = clean(input?.headline, 'headline');
  const bodyText = clean(input?.bodyText, 'bodyText', 1000);
  const ctaText = input?.ctaText == null ? 'Book service' : clean(input.ctaText, 'ctaText', 60);
  assertCampaignCopy(title, headline, bodyText, ctaText);
  const ctaPath = input?.ctaPath == null ? '/book' : clean(input.ctaPath, 'ctaPath', 500);
  if (!ctaPath.startsWith('/') && !/^https:\/\//i.test(ctaPath)) {
    throw fail(400, 'INVALID_DESTINATION', 'Campaign destination must be a site path or an https URL');
  }
  const campaign = await everywhereRepo.createCampaign({
    title,
    headline,
    bodyText,
    ctaText,
    ctaPath,
    city: clean(input?.city, 'city'),
    category: clean(input?.category, 'category'),
    isDemo: input?.isDemo === true,
    premium: input?.premium === true,
    createdById: actorId ?? null,
  });
  await everywhereRepo.createAudit({ actorId, action: 'campaign_created', targetType: 'campaign', targetId: campaign.id });
  return campaign;
}

export async function listCampaigns(filters = {}) {
  const state = typeof filters.state === 'string' && filters.state ? filters.state : null;
  if (state && !EVERYWHERE_CAMPAIGN_STATES.includes(state)) {
    throw fail(400, 'INVALID_STATE', 'State must be one of: ' + EVERYWHERE_CAMPAIGN_STATES.join(', '));
  }
  return everywhereRepo.listCampaigns({ state });
}

export async function transitionCampaign(id, input, actorId) {
  const state = typeof input?.state === 'string' ? input.state.trim().toLowerCase() : '';
  if (!EVERYWHERE_CAMPAIGN_STATES.includes(state)) {
    throw fail(400, 'INVALID_STATE', 'State must be one of: ' + EVERYWHERE_CAMPAIGN_STATES.join(', '));
  }
  const campaign = await everywhereRepo.getCampaign(id);
  if (!campaign) throw fail(404, 'CAMPAIGN_NOT_FOUND', 'Campaign not found');
  const allowed = EVERYWHERE_CAMPAIGN_TRANSITIONS[campaign.state] || [];
  if (!allowed.includes(state)) {
    throw fail(400, 'INVALID_TRANSITION', `Campaign in state ${campaign.state} cannot move to ${state}`);
  }
  const updated = await everywhereRepo.updateCampaign(id, {
    state,
    reviewedById: actorId ?? null,
    reviewNote: optionalClean(input?.note, 1000),
  });
  await everywhereRepo.createAudit({ actorId, action: `campaign_${state}`, targetType: 'campaign', targetId: id });
  return updated;
}

export async function createPlacement(input, actorId) {
  const campaign = await everywhereRepo.getCampaign(String(input?.campaignId || ''));
  if (!campaign) throw fail(404, 'CAMPAIGN_NOT_FOUND', 'Campaign not found');
  const partner = await everywhereRepo.getPartner(String(input?.partnerId || ''));
  if (!partner) throw fail(404, 'PARTNER_NOT_FOUND', 'Partner not found');
  const surfaceType = typeof input?.surfaceType === 'string' ? input.surfaceType.trim().toLowerCase() : 'web';
  if (!EVERYWHERE_SURFACE_TYPES.some((s) => s.id === surfaceType)) {
    throw fail(400, 'INVALID_SURFACE_TYPE', 'Surface type must be one of: ' + EVERYWHERE_SURFACE_TYPES.map((s) => s.id).join(', '));
  }
  const destinationUrl = optionalClean(input?.destinationUrl, 500);
  if (destinationUrl && !/^https:\/\//i.test(destinationUrl)) {
    throw fail(400, 'INVALID_DESTINATION', 'Placement destination must be an https URL');
  }
  const placement = await everywhereRepo.createPlacement({
    campaignId: campaign.id,
    partnerId: partner.id,
    surfaceType,
    destinationUrl,
    createdById: actorId ?? null,
  });
  await everywhereRepo.createAudit({ actorId, action: 'placement_created', targetType: 'placement', targetId: placement.id });
  return placement;
}

export async function listPlacements(filters = {}) {
  return everywhereRepo.listPlacements({
    partnerId: typeof filters.partnerId === 'string' && filters.partnerId ? filters.partnerId : null,
    campaignId: typeof filters.campaignId === 'string' && filters.campaignId ? filters.campaignId : null,
    state: typeof filters.state === 'string' && filters.state ? filters.state : null,
  });
}

export async function transitionPlacement(id, input, actorId) {
  const state = typeof input?.state === 'string' ? input.state.trim().toLowerCase() : '';
  if (!EVERYWHERE_PARTNER_PLACEMENT_STATES.includes(state)) {
    throw fail(400, 'INVALID_STATE', 'State must be one of: ' + EVERYWHERE_PARTNER_PLACEMENT_STATES.join(', '));
  }
  const placement = await everywhereRepo.getPlacement(id);
  if (!placement) throw fail(404, 'PLACEMENT_NOT_FOUND', 'Placement not found');
  const allowed = EVERYWHERE_PARTNER_PLACEMENT_TRANSITIONS[placement.state] || [];
  if (!allowed.includes(state)) {
    throw fail(400, 'INVALID_TRANSITION', `Placement in state ${placement.state} cannot move to ${state}`);
  }
  const updated = await everywhereRepo.updatePlacement(id, { state });
  await everywhereRepo.createAudit({ actorId, action: `placement_${state}`, targetType: 'placement', targetId: id });
  return updated;
}

export async function partnerBySourceCode(sourceCode) {
  return everywhereRepo.getPartnerBySourceCode(String(sourceCode || ''));
}

// The one serving rule for the embed kit: the partner is APPROVED,
// a placement for this partner is `live`, and its campaign is
// `live`. Anything else serves nothing. When several qualify, the
// most recently created live placement wins (deterministic).
export async function embedCampaignForPartner(sourceCode) {
  const partner = await everywhereRepo.getPartnerBySourceCode(String(sourceCode || ''));
  if (!partner || partner.status !== 'APPROVED') return null;
  const placements = await everywhereRepo.listPlacements({ partnerId: partner.id, state: 'live', limit: 50 });
  for (const placement of placements) {
    const campaign = await everywhereRepo.getCampaign(placement.campaignId);
    if (campaign && campaign.state === 'live') {
      return { partner, placement, campaign };
    }
  }
  return null;
}

// ─── Signed impression tokens (§17 trust, PT-398) ─────────────────
// HMAC-SHA256 over a small payload, 1-hour window (the starter's
// rule). The secret is the platform's server secret; with none
// configured, signing returns null and NOTHING is tokenised — a
// token is never faked.
function tokenSecret() {
  return process.env.ADSHARE_TOKEN_SECRET || process.env.JWT_SECRET || null;
}

export function signImpressionToken(payload) {
  const secret = tokenSecret();
  if (!secret) return null;
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${signature}`;
}

export function verifyImpressionToken(token) {
  const secret = tokenSecret();
  if (!secret || typeof token !== 'string' || !token.includes('.')) return null;
  const [body, signature] = token.split('.');
  const expected = createHmac('sha256', secret).update(body).digest('base64url');
  const given = Buffer.from(signature || '', 'utf8');
  const wanted = Buffer.from(expected, 'utf8');
  if (given.length !== wanted.length || !timingSafeEqual(given, wanted)) return null;
  let payload;
  try {
    payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  if (!payload || typeof payload.exp !== 'number' || payload.exp < Math.floor(Date.now() / 1000)) return null;
  return payload;
}

function viewerKeyHash(viewerKey) {
  if (!viewerKey) return null;
  return createHash('sha256').update(String(viewerKey)).digest('hex').slice(0, 32);
}

// ─── Exchange serving (Codex 54 §3 + the starter's serve rule) ────
// A partner-to-partner delivery: the host partner is APPROVED, an
// ACTIVE agreement exists between host and campaign owner (either
// direction — the starter's rule), the campaign is a PUBLISHED
// Part 1 'campaign' record from the OTHER partner with an https
// destination, city matches when both name one, the host's
// competitor exclusions are honoured, and the owner's credit
// balance covers the 1-credit serve debit (the starter's rule —
// debited through the idempotent ledger, reference serve:<token>).
export async function exchangeServeForPartner(hostPartner) {
  if (!hostPartner || hostPartner.status !== 'APPROVED') return null;
  const exclusions = exclusionsOf(hostPartner);
  const agreements = await everywhereRepo.listAgreements({ partnerId: hostPartner.id, state: 'active', limit: 50 });
  for (const agreement of agreements) {
    const ownerId = agreement.proposerPartnerId === hostPartner.id
      ? agreement.counterpartyPartnerId
      : agreement.proposerPartnerId;
    if (exclusions.partnerIds.includes(ownerId)) continue;
    const owner = await everywhereRepo.getPartner(ownerId);
    if (!owner || owner.status !== 'APPROVED') continue;
    const records = await everywhereRepo.listRecords({ partnerId: ownerId, kind: 'campaign', state: 'published', limit: 50 });
    for (const record of records) {
      const data = record.data || {};
      if (typeof data.url !== 'string' || !/^https:\/\//i.test(data.url)) continue;
      if (record.city && hostPartner.city && record.city.toLowerCase() !== hostPartner.city.toLowerCase()) continue;
      if (record.category && exclusions.categories.map((c) => c.toLowerCase()).includes(record.category.toLowerCase())) continue;
      const balance = await everywhereRepo.pointsBalance(ownerId);
      if (balance < 1) continue;
      return { partner: hostPartner, owner, record, agreement };
    }
  }
  return null;
}

// The full embed delivery: house campaign first (with the
// per-viewer frequency cap), then an Exchange delivery. Every
// serve issues a delivery row carrying a signed token; the house
// serve also records the served event that feeds the automatic
// impression batching. Returns null when nothing may serve — the
// embed then shows its honest empty state.
export async function serveEmbedForPartner(sourceCode, viewerKey = null) {
  const partner = await everywhereRepo.getPartnerBySourceCode(String(sourceCode || ''));
  if (!partner || partner.status !== 'APPROVED') return null;
  const viewerHash = viewerKeyHash(viewerKey);
  const placements = await everywhereRepo.listPlacements({ partnerId: partner.id, state: 'live', limit: 50 });
  const since = new Date(Date.now() - EVERYWHERE_FREQUENCY_CAP.windowHours * 3600 * 1000).toISOString();
  for (const placement of placements) {
    const campaign = await everywhereRepo.getCampaign(placement.campaignId);
    if (!campaign || campaign.state !== 'live') continue;
    if (viewerHash) {
      const seen = await everywhereRepo.countDeliveriesForViewer(campaign.id, viewerHash, since);
      if (seen >= EVERYWHERE_FREQUENCY_CAP.perCampaignPerViewerPerDay) continue;
    }
    const token = signImpressionToken({
      c: campaign.id, p: placement.id, code: partner.sourceCode, kind: 'house',
      exp: Math.floor(Date.now() / 1000) + EVERYWHERE_TOKEN_TTL_SECONDS,
    });
    let delivery = null;
    if (token) {
      delivery = await everywhereRepo.createDelivery({
        token, kind: 'house', campaignId: campaign.id, placementId: placement.id,
        hostPartnerId: partner.id, viewerKey: viewerHash,
      }).catch(() => null);
    }
    await everywhereRepo.createEvent({ kind: 'served', sourceCode: partner.sourceCode, recordId: campaign.id }).catch(() => {});
    await autoAwardImpressions({ partnerId: partner.id, subjectKey: campaign.id, premium: campaign.premium === true }).catch(() => {});
    return { kind: 'house', partner, placement, campaign, token, deliveryId: delivery ? delivery.id : null };
  }
  const exchange = await exchangeServeForPartner(partner);
  if (exchange) {
    const token = signImpressionToken({
      r: exchange.record.id, code: partner.sourceCode, kind: 'exchange',
      exp: Math.floor(Date.now() / 1000) + EVERYWHERE_TOKEN_TTL_SECONDS,
    });
    let delivery = null;
    if (token) {
      delivery = await everywhereRepo.createDelivery({
        token, kind: 'exchange', recordId: exchange.record.id,
        hostPartnerId: partner.id, viewerKey: viewerHash,
      }).catch(() => null);
      // The starter's serve debit: 1 credit from the campaign
      // owner, idempotent by the delivery token.
      await everywhereRepo.createPointsEntry({
        partnerId: exchange.owner.id, points: -1, reference: `serve:${token}`,
        reason: 'Ad Share Exchange serve debit (starter rule) — credits on the ADOPTED schedule (the Owner, 2026-12-08)',
        awardedById: null,
      }).catch(() => null);
    }
    await everywhereRepo.createEvent({ kind: 'served', sourceCode: partner.sourceCode, recordId: exchange.record.id }).catch(() => {});
    return {
      kind: 'exchange', partner, owner: exchange.owner, record: exchange.record,
      agreement: exchange.agreement, token, deliveryId: delivery ? delivery.id : null,
    };
  }
  return null;
}

// The embed click target: the campaign's destination carrying
// ?source= plus the standard utm set — the existing attribution
// contract, exactly as PulseStreet builds it. Null when the embed
// is not serving for this partner (unknown code, unapproved
// partner, or no live placement/campaign pair).
export async function embedClickTarget(sourceCode) {
  const serving = await embedCampaignForPartner(sourceCode);
  if (!serving) return null;
  const { partner, campaign } = serving;
  const base = /^https:\/\//i.test(campaign.ctaPath)
    ? campaign.ctaPath
    : `https://topspeedserviceos.com${campaign.ctaPath.startsWith('/') ? campaign.ctaPath : `/${campaign.ctaPath}`}`;
  const url = new URL(base);
  url.searchParams.set('source', partner.sourceCode);
  url.searchParams.set('utm_source', 'everywhere');
  url.searchParams.set('utm_medium', 'ad_share_embed');
  url.searchParams.set('utm_campaign', slugify(campaign.title));
  url.searchParams.set('utm_content', partner.sourceCode);
  return { ...serving, target: url.toString() };
}

// The click target for a specific delivery token: house campaigns
// land on the campaign destination; exchange deliveries land on
// the campaign record's own https destination. Both carry the
// host's source code + utm set. Null when the delivery is unknown.
export async function deliveryClickTarget(delivery) {
  const host = await everywhereRepo.getPartner(delivery.hostPartnerId);
  if (!host) return null;
  if (delivery.kind === 'house' && delivery.campaignId) {
    const campaign = await everywhereRepo.getCampaign(delivery.campaignId);
    if (!campaign) return null;
    const base = /^https:\/\//i.test(campaign.ctaPath)
      ? campaign.ctaPath
      : `https://topspeedserviceos.com${campaign.ctaPath.startsWith('/') ? campaign.ctaPath : `/${campaign.ctaPath}`}`;
    const url = new URL(base);
    url.searchParams.set('source', host.sourceCode);
    url.searchParams.set('utm_source', 'everywhere');
    url.searchParams.set('utm_medium', 'ad_share_embed');
    url.searchParams.set('utm_campaign', slugify(campaign.title));
    url.searchParams.set('utm_content', host.sourceCode);
    return url.toString();
  }
  if (delivery.kind === 'exchange' && delivery.recordId) {
    const record = await everywhereRepo.getRecord(delivery.recordId);
    const raw = record?.data?.url;
    if (typeof raw !== 'string' || !/^https:\/\//i.test(raw)) return null;
    const url = new URL(raw);
    url.searchParams.set('source', host.sourceCode);
    url.searchParams.set('utm_source', 'everywhere');
    url.searchParams.set('utm_medium', 'ad_share_exchange');
    url.searchParams.set('utm_content', host.sourceCode);
    return url.toString();
  }
  return null;
}

// The view/click beacon (the starter's token endpoints): validates
// the signed token and its delivery row, then sets the
// deduplicated flag — a second view or click on the same token is
// a no-op reported as deduplicated, never double-counted.
export async function recordDeliveryEvent(token, kind) {
  const payload = verifyImpressionToken(token);
  if (!payload) throw fail(400, 'INVALID_TOKEN', 'Invalid impression token');
  if (kind !== 'view' && kind !== 'click') throw fail(400, 'INVALID_EVENT', 'Event must be view or click');
  const delivery = await everywhereRepo.getDeliveryByToken(token);
  if (!delivery) throw fail(404, 'DELIVERY_NOT_FOUND', 'Delivery not found');
  const flag = kind === 'view' ? 'viewed' : 'clicked';
  if (delivery[flag]) return { ok: true, deduplicated: true, delivery };
  const updated = await everywhereRepo.updateDelivery(delivery.id, { [flag]: true });
  const host = await everywhereRepo.getPartner(delivery.hostPartnerId);
  if (host) {
    await everywhereRepo.createEvent({
      kind: kind === 'view' ? 'visit' : 'click',
      sourceCode: host.sourceCode,
      recordId: delivery.campaignId || delivery.recordId || null,
    }).catch(() => {});
  }
  return { ok: true, deduplicated: false, delivery: updated };
}

export async function recordEmbedServed(sourceCode) {
  const serving = await embedCampaignForPartner(sourceCode);
  if (!serving) return;
  await everywhereRepo.createEvent({ kind: 'served', sourceCode: serving.partner.sourceCode, recordId: serving.campaign.id }).catch(() => {});
}

export async function recordEmbedClick(sourceCode) {
  const serving = await embedCampaignForPartner(sourceCode);
  if (!serving) return;
  await everywhereRepo.createEvent({ kind: 'click', sourceCode: serving.partner.sourceCode, recordId: serving.campaign.id }).catch(() => {});
}

const EMBED_API_BASE = 'https://top-speed-service-os.vercel.app/api/v1';

// The partner embed kit: everything a partner needs to place Ad
// Share on their own property — the embed URL, a copy-ready iframe
// snippet, the tracked QR / share destination (the PulseStreet
// go-route), and the hosted landing destination (the embed URL
// itself, which renders as a page). Pepper never places any of
// this on the partner's property; the partner pastes it.
export async function partnerEmbedKit(partnerId) {
  const partner = await everywhereRepo.getPartner(String(partnerId || ''));
  if (!partner) throw fail(404, 'PARTNER_NOT_FOUND', 'Partner not found');
  const embedUrl = `${EMBED_API_BASE}/everywhere/embed/${partner.sourceCode}`;
  const qrUrl = `https://topspeedserviceos.com/api/v1/everywhere/go/${partner.sourceCode}`;
  const placements = await everywhereRepo.listPlacements({ partnerId: partner.id, limit: 100 });
  const enriched = [];
  for (const placement of placements) {
    const campaign = await everywhereRepo.getCampaign(placement.campaignId);
    enriched.push({ ...placement, campaign: campaign ? { id: campaign.id, title: campaign.title, state: campaign.state } : null });
  }
  const serving = await embedCampaignForPartner(partner.sourceCode);
  const widgetUrl = `${EMBED_API_BASE}/everywhere/widget.js`;
  return {
    partner: { id: partner.id, name: partner.name, type: partner.type, status: partner.status, sourceCode: partner.sourceCode, partnerCode: partner.partnerCode, isDemo: partner.isDemo },
    embedUrl,
    snippet: `<iframe src="${embedUrl}" title="Top Speed Appliance — Ad Share" width="340" height="220" style="border:0;border-radius:12px;max-width:100%" loading="lazy"></iframe>`,
    widgetUrl,
    widgetSnippet: `<script async src="${widgetUrl}" data-publisher="${partner.sourceCode}" data-placement="sidebar" data-category="appliance"></script>`,
    qrUrl,
    qrSvgUrl: `${EMBED_API_BASE}/everywhere/qr/${partner.sourceCode}`,
    note: 'Partners place the embed themselves — nothing is published onto a partner’s property from here. The embed serves only an approved live Ad Share campaign for this partner; with none live it shows an honest empty state. The QR destination resolves through the tracked go-route and lands in the booking attribution contract. The widget script is served from the platform’s real domain (the package’s cdn.adshare.example URL was a placeholder).',
    servingNow: serving ? { campaignId: serving.campaign.id, campaignTitle: serving.campaign.title, placementId: serving.placement.id } : null,
    placements: enriched,
  };
}

// ─── QR codes (PT-398) ─────────────────────────────────────────────
// Server-generated QR SVGs (the platform's vendored encoder) for
// the tracked go-route of a partner or a partner placement — the
// receipt/screen setups scan straight into attribution.

export function partnerQrSvg(sourceCode) {
  return qrSvg(`https://topspeedserviceos.com/api/v1/everywhere/go/${encodeURIComponent(String(sourceCode || ''))}`);
}

export async function placementQrSvg(placementId) {
  const placement = await everywhereRepo.getPlacement(String(placementId || ''));
  if (!placement) throw fail(404, 'PLACEMENT_NOT_FOUND', 'Placement not found');
  const partner = await everywhereRepo.getPartner(placement.partnerId);
  if (!partner) throw fail(404, 'PARTNER_NOT_FOUND', 'Partner not found');
  return qrSvg(`https://topspeedserviceos.com/api/v1/everywhere/go/${encodeURIComponent(partner.sourceCode)}`);
}

// Per-partner Ad Share results: the partner's tracked events
// (visit / click / served) in total and per campaign, plus their
// placements. Bookings themselves land in the booking system under
// the standard attribution columns — this view is the network's
// own event record, and says so.
export async function partnerResults(partnerId) {
  const partner = await everywhereRepo.getPartner(String(partnerId || ''));
  if (!partner) throw fail(404, 'PARTNER_NOT_FOUND', 'Partner not found');
  const events = await everywhereRepo.listEventsBySource(partner.sourceCode, 500);
  const totals = {};
  const byCampaign = {};
  for (const e of events) {
    totals[e.kind] = (totals[e.kind] || 0) + 1;
    if (e.recordId) {
      byCampaign[e.recordId] = byCampaign[e.recordId] || { served: 0, click: 0, visit: 0 };
      if (byCampaign[e.recordId][e.kind] != null) byCampaign[e.recordId][e.kind] += 1;
    }
  }
  const campaigns = [];
  for (const [campaignId, counts] of Object.entries(byCampaign)) {
    const campaign = await everywhereRepo.getCampaign(campaignId);
    campaigns.push({ campaignId, title: campaign ? campaign.title : null, state: campaign ? campaign.state : null, ...counts });
  }
  const placements = await everywhereRepo.listPlacements({ partnerId: partner.id, limit: 100 });
  return {
    partner: { id: partner.id, name: partner.name, status: partner.status, sourceCode: partner.sourceCode },
    totals,
    campaigns,
    placements,
    note: 'Event counts recorded by the Everywhere network for this partner’s source code. Bookings land in the booking system under the standard attribution (source + utm) carried by the go-route and the embed click.',
  };
}

// ─── Exchange agreements (Codex 54 §3, PT-397) ────────────────────
// Proposal + acceptance, the starter's shape: a business op needs
// an approved business account; a proposal needs the other partner
// approved; acceptance is the counterparty's act; activation is a
// staff act the starter refuses before acceptance ('acceptance
// required'). An agreement by itself serves nothing — Exchange
// delivery runs through serveEmbedForPartner above.

export async function createAgreement(input, actorId) {
  const model = typeof input?.model === 'string' ? input.model.trim().toLowerCase() : '';
  if (!EVERYWHERE_BUSINESS_MODELS.some((m) => m.id === model)) {
    throw fail(400, 'INVALID_MODEL', 'Agreement model must be one of: ' + EVERYWHERE_BUSINESS_MODELS.map((m) => m.id).join(', '));
  }
  const proposer = await everywhereRepo.getPartner(String(input?.proposerPartnerId || ''));
  if (!proposer) throw fail(404, 'PARTNER_NOT_FOUND', 'Proposing partner not found');
  const counterparty = await everywhereRepo.getPartner(String(input?.counterpartyPartnerId || ''));
  if (!counterparty) throw fail(404, 'PARTNER_NOT_FOUND', 'Counterparty partner not found');
  if (proposer.id === counterparty.id) {
    throw fail(400, 'SAME_PARTNER', 'An agreement needs two different partners');
  }
  if (proposer.status !== 'APPROVED') {
    throw fail(403, 'BUSINESS_APPROVAL_REQUIRED', 'Business approval required');
  }
  if (counterparty.status !== 'APPROVED') {
    throw fail(403, 'COUNTERPARTY_APPROVAL_REQUIRED', 'The other partner must be approved before a proposal');
  }
  const agreement = await everywhereRepo.createAgreement({
    proposerPartnerId: proposer.id,
    counterpartyPartnerId: counterparty.id,
    model,
    terms: clean(input?.terms, 'terms', 2000),
    createdById: actorId ?? null,
  });
  await everywhereRepo.createAudit({ actorId, action: 'agreement_proposed', targetType: 'agreement', targetId: agreement.id });
  return agreement;
}

export async function listAgreements(filters = {}) {
  return everywhereRepo.listAgreements({
    partnerId: typeof filters.partnerId === 'string' && filters.partnerId ? filters.partnerId : null,
    state: typeof filters.state === 'string' && filters.state ? filters.state : null,
  });
}

export async function transitionAgreement(id, input, actorId) {
  const state = typeof input?.state === 'string' ? input.state.trim().toLowerCase() : '';
  if (!EVERYWHERE_AGREEMENT_STATES.includes(state)) {
    throw fail(400, 'INVALID_STATE', 'State must be one of: ' + EVERYWHERE_AGREEMENT_STATES.join(', '));
  }
  const agreement = await everywhereRepo.getAgreement(id);
  if (!agreement) throw fail(404, 'AGREEMENT_NOT_FOUND', 'Agreement not found');
  const allowed = EVERYWHERE_AGREEMENT_TRANSITIONS[agreement.state] || [];
  if (!allowed.includes(state)) {
    if (state === 'active' && agreement.state === 'proposed') {
      // The starter's exact refusal.
      throw fail(400, 'ACCEPTANCE_REQUIRED', 'acceptance required');
    }
    throw fail(400, 'INVALID_TRANSITION', `Agreement in state ${agreement.state} cannot move to ${state}`);
  }
  const updated = await everywhereRepo.updateAgreement(id, {
    state,
    reviewedById: actorId ?? null,
    reviewNote: optionalClean(input?.note, 1000),
  });
  await everywhereRepo.createAudit({ actorId, action: `agreement_${state}`, targetType: 'agreement', targetId: id });
  return updated;
}

// ─── Partner verification (§17 trust, PT-398) ─────────────────────
// A DNS TXT or HTTPS file check the system actually performs.
// States move only on a real check result: a check that finds the
// token verifies; a check that does not, fails — with what was
// observed recorded. Nothing is ever verified by assertion.

export async function createVerification(input, actorId) {
  const method = typeof input?.method === 'string' ? input.method.trim().toLowerCase() : '';
  if (!EVERYWHERE_VERIFICATION_METHODS.some((m) => m.id === method)) {
    throw fail(400, 'INVALID_METHOD', 'Verification method must be one of: ' + EVERYWHERE_VERIFICATION_METHODS.map((m) => m.id).join(', '));
  }
  const partner = await everywhereRepo.getPartner(String(input?.partnerId || ''));
  if (!partner) throw fail(404, 'PARTNER_NOT_FOUND', 'Partner not found');
  const domain = clean(input?.domain, 'domain', 253).toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) {
    throw fail(400, 'INVALID_DOMAIN', 'Domain must be a bare host name like partner.example.com');
  }
  const token = `adshare-verify=${randomBytes(12).toString('hex')}`;
  const verification = await everywhereRepo.createVerification({
    partnerId: partner.id, method, domain, token, createdById: actorId ?? null,
  });
  await everywhereRepo.updateVerification(verification.id, { state: 'pending' });
  await everywhereRepo.createAudit({ actorId, action: 'verification_created', targetType: 'verification', targetId: verification.id });
  return {
    ...verification,
    state: 'pending',
    instructions: method === 'dns_txt'
      ? `Add a TXT record on ${domain} containing exactly: ${token}`
      : `Serve a file at https://${domain}/adshare-verify.txt containing exactly: ${token}`,
  };
}

export async function listVerifications(filters = {}) {
  return everywhereRepo.listVerifications({
    partnerId: typeof filters.partnerId === 'string' && filters.partnerId ? filters.partnerId : null,
  });
}

export async function checkVerification(id, actorId) {
  const verification = await everywhereRepo.getVerification(id);
  if (!verification) throw fail(404, 'VERIFICATION_NOT_FOUND', 'Verification not found');
  let found = false;
  let observed = '';
  try {
    if (verification.method === 'dns_txt') {
      const records = await dnsPromises.resolveTxt(verification.domain);
      const flat = records.map((chunks) => chunks.join(''));
      observed = flat.length ? flat.join(' | ').slice(0, 500) : 'no TXT records';
      found = flat.some((txt) => txt.trim() === verification.token);
    } else {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const res = await fetch(`https://${verification.domain}/adshare-verify.txt`, { signal: controller.signal });
        const body = res.ok ? await res.text() : '';
        observed = res.ok ? body.trim().slice(0, 200) : `HTTP ${res.status}`;
        found = body.trim() === verification.token;
      } finally {
        clearTimeout(timer);
      }
    }
  } catch (error) {
    observed = `check error: ${String(error?.code || error?.message || 'lookup failed').slice(0, 200)}`;
    found = false;
  }
  const updated = await everywhereRepo.updateVerification(id, {
    state: found ? 'verified' : 'failed',
    checkNote: observed,
    checkedAt: new Date().toISOString(),
  });
  await everywhereRepo.createAudit({ actorId, action: `verification_${updated.state}`, targetType: 'verification', targetId: id });
  return updated;
}

// ─── Referral chain + settlements (Codex 54 §10, PT-398) ─────────
// source → interaction → booking → completion → compensation, as
// records with a statement per partner. bookingRef is unique —
// conversion deduplication. Compensation amounts are PROPOSED
// records (the package's §8 ranges, registry-flagged); settlements
// close as PAYABLE records and are never paid out from here.

async function nextReferralReference() {
  const count = await everywhereRepo.countReferrals();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const reference = `REF-${String(count + 1 + attempt).padStart(5, '0')}`;
    const existing = await everywhereRepo.getReferralByReference(reference);
    if (!existing) return reference;
  }
  throw fail(500, 'REFERRAL_REFERENCE_EXHAUSTED', 'Could not allocate a referral reference');
}

export async function createReferral(input, actorId) {
  const partner = await everywhereRepo.getPartner(String(input?.sourcePartnerId || ''));
  if (!partner) throw fail(404, 'PARTNER_NOT_FOUND', 'Source partner not found');
  if (partner.status !== 'APPROVED') {
    throw fail(403, 'BUSINESS_APPROVAL_REQUIRED', 'Business approval required');
  }
  const referral = await everywhereRepo.createReferral({
    reference: await nextReferralReference(),
    sourcePartnerId: partner.id,
    customerLabel: optionalClean(input?.customerLabel, 200),
    createdById: actorId ?? null,
  });
  await everywhereRepo.createAudit({ actorId, action: 'referral_created', targetType: 'referral', targetId: referral.id });
  return referral;
}

export async function listReferrals(filters = {}) {
  return everywhereRepo.listReferrals({
    partnerId: typeof filters.partnerId === 'string' && filters.partnerId ? filters.partnerId : null,
    state: typeof filters.state === 'string' && filters.state ? filters.state : null,
  });
}

export async function transitionReferral(id, input, actorId) {
  const state = typeof input?.state === 'string' ? input.state.trim().toLowerCase() : '';
  if (!EVERYWHERE_REFERRAL_STATES.includes(state)) {
    throw fail(400, 'INVALID_STATE', 'State must be one of: ' + EVERYWHERE_REFERRAL_STATES.join(', '));
  }
  const referral = await everywhereRepo.getReferral(id);
  if (!referral) throw fail(404, 'REFERRAL_NOT_FOUND', 'Referral not found');
  const allowed = EVERYWHERE_REFERRAL_TRANSITIONS[referral.state] || [];
  if (!allowed.includes(state)) {
    throw fail(400, 'INVALID_TRANSITION', `Referral in state ${referral.state} cannot move to ${state}`);
  }
  const fields = { state };
  if (state === 'booked') {
    const bookingRef = clean(input?.bookingRef, 'bookingRef', 60);
    const clash = await everywhereRepo.getReferralByBookingRef(bookingRef);
    if (clash && clash.id !== referral.id) {
      // Conversion deduplication: one booking converts once.
      throw fail(409, 'BOOKING_ALREADY_CONVERTED', 'That booking reference is already converted on another referral');
    }
    fields.bookingRef = bookingRef;
  }
  if (input?.compensationAmount != null) {
    const amount = Number(input.compensationAmount);
    if (!Number.isInteger(amount) || amount < 0 || amount > 100000) {
      throw fail(400, 'INVALID_COMPENSATION', 'Compensation must be a whole-dollar amount between 0 and 100000');
    }
    fields.compensationAmount = amount;
    fields.compensationNote = 'PROPOSED — package compensation schedule, not an adopted rate';
  }
  const updated = await everywhereRepo.updateReferral(id, fields);
  await everywhereRepo.createAudit({ actorId, action: `referral_${state}`, targetType: 'referral', targetId: id });
  // Automatic awards on the verified chain steps (ADOPTED
  // schedule): qualified fires the qualified-referral award;
  // completed fires the completed-booking award. Idempotent by
  // ledger reference — a replayed transition credits nothing twice.
  if (state === 'qualified') {
    await autoAwardCredits(referral.sourcePartnerId, 'qualified_referral', `auto:ref-qualified:${referral.id}`, actorId).catch(() => null);
  }
  if (state === 'completed') {
    await autoAwardCredits(referral.sourcePartnerId, 'completed_booking', `auto:ref-completed:${referral.id}`, actorId).catch(() => null);
  }
  return updated;
}

export async function listSettlements(filters = {}) {
  return everywhereRepo.listSettlements({
    partnerId: typeof filters.partnerId === 'string' && filters.partnerId ? filters.partnerId : null,
  });
}

// Close a partner's completed, not-yet-settled referrals into one
// statement record. The settlement closes as closed_payable with
// payoutRail NOT_CONNECTED — honestly unpaid; no payout executes.
export async function closeSettlement(input, actorId) {
  const partner = await everywhereRepo.getPartner(String(input?.partnerId || ''));
  if (!partner) throw fail(404, 'PARTNER_NOT_FOUND', 'Partner not found');
  const periodLabel = clean(input?.periodLabel, 'periodLabel', 100);
  const completed = await everywhereRepo.listReferrals({ partnerId: partner.id, state: 'completed', limit: 200 });
  const compensationTotal = completed.reduce((sum, r) => sum + (r.compensationAmount || 0), 0);
  const settlement = await everywhereRepo.createSettlement({
    partnerId: partner.id,
    periodLabel,
    referralCount: completed.length,
    compensationTotal,
    creditsBalance: await everywhereRepo.pointsBalance(partner.id),
    createdById: actorId ?? null,
  });
  for (const referral of completed) {
    await everywhereRepo.updateReferral(referral.id, { state: 'compensated', settlementId: settlement.id });
  }
  const closed = await everywhereRepo.updateSettlement(settlement.id, { state: 'closed_payable' });
  await everywhereRepo.createAudit({ actorId, action: 'settlement_closed_payable', targetType: 'settlement', targetId: settlement.id });
  return { ...closed, note: EVERYWHERE_SETTLEMENT_NOTE };
}

// The per-partner statement: credits, referrals by state,
// settlements, and the network event totals — one read for the
// partner's whole Ad Share position.
export async function partnerStatement(partnerId) {
  const partner = await everywhereRepo.getPartner(String(partnerId || ''));
  if (!partner) throw fail(404, 'PARTNER_NOT_FOUND', 'Partner not found');
  const referrals = await everywhereRepo.listReferrals({ partnerId: partner.id, limit: 200 });
  const byState = {};
  for (const referral of referrals) byState[referral.state] = (byState[referral.state] || 0) + 1;
  const settlements = await everywhereRepo.listSettlements({ partnerId: partner.id, limit: 50 });
  const events = await everywhereRepo.listEventsBySource(partner.sourceCode, 500);
  const totals = {};
  for (const e of events) totals[e.kind] = (totals[e.kind] || 0) + 1;
  return {
    partner: {
      id: partner.id, name: partner.name, type: partner.type, status: partner.status,
      sourceCode: partner.sourceCode, partnerCode: partner.partnerCode, vertical: partner.vertical,
      program: partner.program, isDemo: partner.isDemo,
    },
    credits: {
      balance: await everywhereRepo.pointsBalance(partner.id),
      scheduleStatus: EVERYWHERE_CREDITS.status,
      note: 'Credits are nontransferable promotional units — never cash. The award schedule is ADOPTED (the Owner, 2026-12-08).',
    },
    referrals: { total: referrals.length, byState, recent: referrals.slice(0, 25) },
    settlements,
    events: totals,
    settlementNote: EVERYWHERE_SETTLEMENT_NOTE,
  };
}

// ─── Campaign simulator (Part I §7 formulas) ───────────────────────

export function campaignSimulator(input) {
  const d = input || {};
  const values = {};
  for (const key of Object.keys(EVERYWHERE_SIMULATOR_RANGES)) {
    const raw = Number(d[key] ?? EVERYWHERE_SIMULATOR_DEFAULTS[key]);
    const range = EVERYWHERE_SIMULATOR_RANGES[key];
    if (!Number.isFinite(raw) || raw < range.min || raw > range.max) {
      throw fail(400, 'INVALID_SIMULATOR_INPUT', `Simulator input ${key} is out of range`);
    }
    values[key] = raw;
  }
  const impressions = (values.budget / values.cpm) * 1000;
  const clicks = impressions * (values.ctrPct / 100);
  const leads = clicks * (values.conversionPct / 100);
  return {
    inputs: values,
    impressions: Math.round(impressions),
    clicks: Math.round(clicks),
    leads: Math.round(leads),
    cpl: leads > 0 ? Math.round((values.budget / leads) * 100) / 100 : null,
    note: EVERYWHERE_SIMULATOR_NOTE,
  };
}

// ─── Channels (Slice 3 — records only, no spend) ───────────────────

export async function everywhereChannels() {
  let adNetwork = null;
  try {
    const campaigns = await adNetworkRepo.listCampaigns();
    const byStatus = {};
    for (const c of campaigns) byStatus[c.status] = (byStatus[c.status] || 0) + 1;
    adNetwork = { campaigns: campaigns.length, byStatus };
  } catch {
    adNetwork = null;
  }
  return {
    note: 'Channel connections are records. Nothing here enables, funds or spends in any ad account — enabling and funding stay the Owner’s tap in the accounts themselves.',
    channels: EVERYWHERE_CHANNELS.map((c) => ({
      ...c,
      ...(c.id === 'google_ads' || c.id === 'meta_facebook'
        ? { adNetworkCampaigns: adNetwork }
        : {}),
    })),
  };
}

// ─── Console aggregate ─────────────────────────────────────────────

export async function everywhereConsole() {
  const partners = await listPartners(100);
  const records = await everywhereRepo.listRecords({ limit: 200 });
  const recordsByState = {};
  for (const r of records) recordsByState[r.state] = (recordsByState[r.state] || 0) + 1;
  const partnersByStatus = {};
  for (const p of partners) partnersByStatus[p.status] = (partnersByStatus[p.status] || 0) + 1;
  const publishedPlacements = records.filter((r) => r.kind === 'placement' && r.state === 'published');
  const campaigns = await everywhereRepo.listCampaigns({ limit: 100 });
  const campaignsByState = {};
  for (const c of campaigns) campaignsByState[c.state] = (campaignsByState[c.state] || 0) + 1;
  const partnerPlacements = await everywhereRepo.listPlacements({ limit: 200 });
  const placementsByState = {};
  for (const p of partnerPlacements) placementsByState[p.state] = (placementsByState[p.state] || 0) + 1;
  const enrichedPlacements = [];
  for (const placement of partnerPlacements.slice(0, 50)) {
    const campaign = campaigns.find((c) => c.id === placement.campaignId) || (await everywhereRepo.getCampaign(placement.campaignId));
    const partner = partners.find((p) => p.id === placement.partnerId);
    enrichedPlacements.push({
      ...placement,
      campaign: campaign ? { id: campaign.id, title: campaign.title, state: campaign.state } : null,
      partner: partner ? { id: partner.id, name: partner.name, status: partner.status, sourceCode: partner.sourceCode } : null,
    });
  }
  const agreements = await listAgreements({ limit: 100 });
  const enrichedAgreements = [];
  for (const agreement of agreements) {
    const proposer = partners.find((p) => p.id === agreement.proposerPartnerId) || (await everywhereRepo.getPartner(agreement.proposerPartnerId));
    const counterparty = partners.find((p) => p.id === agreement.counterpartyPartnerId) || (await everywhereRepo.getPartner(agreement.counterpartyPartnerId));
    enrichedAgreements.push({
      ...agreement,
      proposer: proposer ? { id: proposer.id, name: proposer.name, partnerCode: proposer.partnerCode } : null,
      counterparty: counterparty ? { id: counterparty.id, name: counterparty.name, partnerCode: counterparty.partnerCode } : null,
    });
  }
  const referrals = await listReferrals({ limit: 100 });
  const settlements = await listSettlements({ limit: 50 });
  const verifications = await listVerifications({ limit: 100 });
  return {
    note: EVERYWHERE_NOTE,
    summary: {
      partners: partners.length,
      partnersByStatus,
      records: records.length,
      recordsByState,
      publishedPlacements: publishedPlacements.length,
      pulseReserveActive: publishedPlacements.some((r) => r.data?.format === 'pulse_reserve'),
      events: await everywhereRepo.countEvents(),
      campaigns: campaigns.length,
      campaignsByState,
      partnerPlacements: partnerPlacements.length,
      placementsByState,
      agreements: agreements.length,
      referrals: referrals.length,
      settlements: settlements.length,
      verifications: verifications.length,
    },
    partners,
    recentRecords: records.slice(0, 25),
    adShare: {
      ...EVERYWHERE_AD_SHARE,
      campaignStates: EVERYWHERE_CAMPAIGN_STATES,
      placementStates: EVERYWHERE_PARTNER_PLACEMENT_STATES,
      surfaceTypes: EVERYWHERE_SURFACE_TYPES,
      campaigns,
      placements: enrichedPlacements,
      businessModels: EVERYWHERE_BUSINESS_MODELS,
      membershipTiers: EVERYWHERE_MEMBERSHIP_TIERS,
      credits: EVERYWHERE_CREDITS,
      verticals: EVERYWHERE_PARTNER_VERTICALS,
      programs: EVERYWHERE_PARTNER_PROGRAMS,
      inventoryIds: EVERYWHERE_INVENTORY_IDS,
      agreementStates: EVERYWHERE_AGREEMENT_STATES,
      agreements: enrichedAgreements,
      referrals,
      referralStates: EVERYWHERE_REFERRAL_STATES,
      settlements,
      settlementStates: EVERYWHERE_SETTLEMENT_STATES,
      settlementNote: EVERYWHERE_SETTLEMENT_NOTE,
      verifications,
      verificationMethods: EVERYWHERE_VERIFICATION_METHODS,
      verificationStates: EVERYWHERE_VERIFICATION_STATES,
      specRecords: EVERYWHERE_SPEC_RECORDS,
      connectMethods: EVERYWHERE_CONNECT_METHODS,
      frequencyCap: EVERYWHERE_FREQUENCY_CAP,
      tokenNote: EVERYWHERE_TOKEN_NOTE,
    },
    placementFormats: EVERYWHERE_PLACEMENT_FORMATS,
    architectureStack: EVERYWHERE_ARCHITECTURE_STACK,
    managementLayers: EVERYWHERE_MANAGEMENT_LAYERS,
    kinds: EVERYWHERE_KINDS,
    publicKinds: EVERYWHERE_PUBLIC_KINDS,
    businessKinds: EVERYWHERE_BUSINESS_KINDS,
    states: EVERYWHERE_STATES,
    partnerTypes: EVERYWHERE_PARTNER_TYPES,
    channels: (await everywhereChannels()).channels,
    rateCard: EVERYWHERE_RATE_CARD,
    modules: EVERYWHERE_MODULES,
    adGrid: EVERYWHERE_ADGRID,
    adGridNote: EVERYWHERE_ADGRID_NOTE,
    simulatorDefaults: EVERYWHERE_SIMULATOR_DEFAULTS,
    simulatorNote: EVERYWHERE_SIMULATOR_NOTE,
    appointmentWindows: APPOINTMENT_WINDOWS.map((w) => ({ id: w.id, label: w.label })),
  };
}
