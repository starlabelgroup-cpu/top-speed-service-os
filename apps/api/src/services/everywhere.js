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
//    Ramone-approved advertiser/publisher pricing for advertising
//    services (2026-12-08), carried as data only — nothing bills
//    against it in this build;
//  - channels are records: nothing here enables, funds or spends in
//    any ad account (Slice 3).
// PT-396 (2026-12-08) organises the network into the two-part model
// Ramone named Ad Share: Part 1 is the PT-395 inbound network above;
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

import { everywhereRepo } from '../db/everywhereRepo.js';
import { adNetworkRepo } from '../db/adNetworkRepo.js';
import { getWindowAvailability, newYorkNow } from './availability.js';
import { APPOINTMENT_WINDOWS } from './bookos.js';
import {
  EVERYWHERE_AD_SHARE,
  EVERYWHERE_ADGRID,
  EVERYWHERE_ADGRID_NOTE,
  EVERYWHERE_BUSINESS_KINDS,
  EVERYWHERE_CAMPAIGN_FORBIDDEN_PRICE_PATTERNS,
  EVERYWHERE_CAMPAIGN_STATES,
  EVERYWHERE_CAMPAIGN_TRANSITIONS,
  EVERYWHERE_CHANNELS,
  EVERYWHERE_CONSENT_KINDS,
  EVERYWHERE_EVENT_KINDS,
  EVERYWHERE_KINDS,
  EVERYWHERE_MODULES,
  EVERYWHERE_NOTE,
  EVERYWHERE_PARTNER_PLACEMENT_STATES,
  EVERYWHERE_PARTNER_PLACEMENT_TRANSITIONS,
  EVERYWHERE_PARTNER_STATES,
  EVERYWHERE_PARTNER_TYPES,
  EVERYWHERE_PLACEMENT_FORMATS,
  EVERYWHERE_POINTS_MAX_PER_AWARD,
  EVERYWHERE_PUBLIC_KINDS,
  EVERYWHERE_PUBLISHABLE_KINDS,
  EVERYWHERE_RATE_CARD,
  EVERYWHERE_SIMULATOR_DEFAULTS,
  EVERYWHERE_SIMULATOR_NOTE,
  EVERYWHERE_SIMULATOR_RANGES,
  EVERYWHERE_SPONSORED_KINDS,
  EVERYWHERE_STATES,
  EVERYWHERE_SURFACE_TYPES,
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

export async function createPartner(input, actorId) {
  const type = typeof input?.type === 'string' ? input.type.toUpperCase() : '';
  if (!EVERYWHERE_PARTNER_TYPES.includes(type)) {
    throw fail(400, 'INVALID_PARTNER_TYPE', 'Partner type must be one of: ' + EVERYWHERE_PARTNER_TYPES.join(', '));
  }
  const destinationPath = input?.destinationPath == null ? '/book' : clean(input.destinationPath, 'destinationPath', 500);
  if (!destinationPath.startsWith('/') && !/^https:\/\//i.test(destinationPath)) {
    throw fail(400, 'INVALID_DESTINATION', 'Destination must be a site path or an https URL');
  }
  const partner = await everywhereRepo.createPartner({
    name: clean(input?.name, 'name'),
    type,
    contactEmail: optionalClean(input?.contactEmail),
    city: optionalClean(input?.city),
    destinationPath,
    isDemo: input?.isDemo === true,
    createdById: actorId ?? null,
  });
  await everywhereRepo.createAudit({ actorId, action: 'partner_created', targetType: 'partner', targetId: partner.id });
  return partner;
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
  return {
    partner: { id: partner.id, name: partner.name, type: partner.type, status: partner.status, sourceCode: partner.sourceCode, isDemo: partner.isDemo },
    embedUrl,
    snippet: `<iframe src="${embedUrl}" title="Top Speed Appliance — Ad Share" width="340" height="220" style="border:0;border-radius:12px;max-width:100%" loading="lazy"></iframe>`,
    qrUrl,
    note: 'Partners place the embed themselves — nothing is published onto a partner’s property from here. The embed serves only an approved live Ad Share campaign for this partner; with none live it shows an honest empty state. The QR destination resolves through the tracked go-route and lands in the booking attribution contract.',
    servingNow: serving ? { campaignId: serving.campaign.id, campaignTitle: serving.campaign.title, placementId: serving.placement.id } : null,
    placements: enriched,
  };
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
    note: 'Channel connections are records. Nothing here enables, funds or spends in any ad account — enabling and funding stay Ramone’s tap in the accounts themselves.',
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
    },
    placementFormats: EVERYWHERE_PLACEMENT_FORMATS,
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
