// ─── Discovery OS service (PT-384, 2026-12-08) ──────────────────────
// The Top Speed 360 Codex 1 package's implemented core, ported
// faithfully from its core.mjs into the Service OS — the extracted
// tree was read as reference and never run. What the prototype
// implements, and what this service ports:
//  - the 12-service catalog and its word-match search (search);
//  - the consent-gated request qualification rule (qualify);
//  - the unit-economics function (economics);
//  - the demo request intake: a qualified request is recorded as
//    PENDING_REVIEW for staff, with the prototype's honesty contract
//    preserved — no appointment is confirmed, no booking is created,
//    and the demo contact is validated and then DISCARDED (the
//    prototype retains no contact; neither does this port — the
//    store has no contact field at all).
// Standing honesty rules for this module:
//  - Every route is staff-gated; the package itself says "Do not
//    expose publicly" (PT-384 flag F5).
//  - The manual's economics example and membership prices are
//    ILLUSTRATIVE / PROPOSED package data, used in no Top Speed
//    computation; the locked price book governs real pricing
//    (PT-384 flag F1).
//  - The manual's matching weights are NOT ADOPTED — dispatch scores
//    only sort and never block (PT-384 flag F3).

import { discoveryRepo } from '../db/discoveryRepo.js';
import {
  DISCOVERY_CATALOG,
  DISCOVERY_CATALOG_NOTE,
  DISCOVERY_ECONOMICS_EXAMPLE,
  DISCOVERY_MATCHING_SPEC,
  DISCOVERY_MEMBERSHIP_PRICES,
  DISCOVERY_MODULES,
  DISCOVERY_MODULES_NOTE,
  DISCOVERY_RANGES,
  DISCOVERY_SERVICE_CODES,
  DISCOVERY_SERVICE_CODES_NOTE,
  DISCOVERY_STATE_NOTE,
} from '../data/discoveryRegistry.js';

export const DISCOVERY_NOTE = DISCOVERY_STATE_NOTE;

function fail(status, code, message, extra) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  if (extra) Object.assign(err, extra);
  return err;
}

// ─── Catalog search — ported from the prototype's search() ─────────
// Prototype semantics (core.mjs), preserved exactly: the query is
// split into lowercase words on non-word characters; each service
// scores the number of query words its name contains; services with
// no match are dropped (unless the query has no words, in which case
// the whole catalog scores 0 and is returned); results sort by score
// descending (stable — catalog order breaks ties).
export function searchCatalog(query) {
  const words = String(query ?? '')
    .toLowerCase()
    .split(/\W+/)
    .filter(Boolean);
  return DISCOVERY_CATALOG.map((s) => ({
    ...s,
    score: words.filter((w) => s.name.toLowerCase().includes(w)).length,
  }))
    .filter((s) => !words.length || s.score)
    .sort((a, b) => b.score - a.score);
}

export function catalogService(serviceId) {
  return DISCOVERY_CATALOG.find((s) => s.id === serviceId) || null;
}

// ─── Qualification — ported from the prototype's qualify() ─────────
// Prototype semantics (core.mjs), preserved exactly: the service id
// must be in the catalog, the ZIP must be exactly five digits, the
// contact must be a string of at least 5 non-space characters, and
// consent must be exactly true. qualifyRequest returns the per-field
// verdicts alongside the boolean so the console can show WHICH field
// failed — the verdict logic is the prototype's, field for field.
export function qualifyRequest(input) {
  const x = input || {};
  const fields = {
    service: Boolean(catalogService(x.serviceId)),
    zip: /^\d{5}$/.test(x.zip),
    contact: typeof x.contact === 'string' && x.contact.trim().length >= 5,
    consent: x.consent === true,
  };
  return { qualified: fields.service && fields.zip && fields.contact && fields.consent, fields };
}

// ─── Economics — ported from the prototype's economics() ───────────
// jobs × (revenue − labor − parts − other − cac) − fixed. A pure
// calculator over the caller's inputs; the manual's worked example
// (100, 250, 90, 45, 20, 35, 2500 → 3500) is its own unit test.
export function discoveryEconomics({ jobs, revenue, labor, parts, other, cac, fixed }) {
  return jobs * (revenue - labor - parts - other - cac) - fixed;
}

// ─── Demo request intake ────────────────────────────────────────────
// The contact is used ONLY for the qualification check above and is
// never passed to the repository — it is discarded here, by
// construction, exactly as the prototype discards it.
export async function submitDiscoveryRequest(input, actorId) {
  const { qualified, fields } = qualifyRequest(input);
  if (!qualified) {
    throw fail(400, 'REQUEST_NOT_QUALIFIED', 'Service, ZIP, contact and consent required', {
      validation: fields,
    });
  }
  const service = catalogService(input.serviceId);
  const request = await discoveryRepo.createRequest({
    serviceId: service.id,
    serviceName: service.name,
    zip: input.zip,
    consent: true,
    createdById: actorId ?? null,
  });
  return {
    ...request,
    message: 'Demo request only; no appointment confirmed.',
    confirmed: 0,
  };
}

export async function listDiscoveryRequests(limit = 50) {
  return discoveryRepo.listRequests(limit);
}

// ─── Module navigator ───────────────────────────────────────────────
// The MVP page's filter: a case-insensitive substring match over the
// module names; an empty filter returns the whole registry.
export function listDiscoveryModules(filter) {
  const q = String(filter ?? '').trim().toLowerCase();
  if (!q) return DISCOVERY_MODULES.slice();
  return DISCOVERY_MODULES.filter((m) => m.name.toLowerCase().includes(q));
}

// ─── Console aggregate ──────────────────────────────────────────────

export async function discoveryConsole() {
  const requests = await discoveryRepo.countRequests();
  const recent = await discoveryRepo.listRequests(10);
  const counts = {
    live: DISCOVERY_MODULES.filter((m) => m.status === 'live').length,
    mapped: DISCOVERY_MODULES.filter((m) => m.status === 'mapped').length,
    specification: DISCOVERY_MODULES.filter((m) => m.status === 'specification').length,
  };
  return {
    note: DISCOVERY_STATE_NOTE,
    summary: {
      catalogServices: DISCOVERY_CATALOG.length,
      modules: DISCOVERY_MODULES.length,
      modulesLive: counts.live,
      modulesMapped: counts.mapped,
      modulesSpecification: counts.specification,
      demoRequests: requests,
      confirmedAppointments: 0,
    },
    catalog: DISCOVERY_CATALOG,
    catalogNote: DISCOVERY_CATALOG_NOTE,
    modules: DISCOVERY_MODULES,
    modulesNote: DISCOVERY_MODULES_NOTE,
    ranges: DISCOVERY_RANGES,
    serviceCodes: DISCOVERY_SERVICE_CODES,
    serviceCodesNote: DISCOVERY_SERVICE_CODES_NOTE,
    matchingSpec: DISCOVERY_MATCHING_SPEC,
    economicsExample: DISCOVERY_ECONOMICS_EXAMPLE,
    membershipPrices: DISCOVERY_MEMBERSHIP_PRICES,
    recentRequests: recent,
  };
}

export function discoveryRegistryData() {
  return {
    modules: DISCOVERY_MODULES,
    modulesNote: DISCOVERY_MODULES_NOTE,
    ranges: DISCOVERY_RANGES,
    serviceCodes: DISCOVERY_SERVICE_CODES,
    serviceCodesNote: DISCOVERY_SERVICE_CODES_NOTE,
    matchingSpec: DISCOVERY_MATCHING_SPEC,
    economicsExample: DISCOVERY_ECONOMICS_EXAMPLE,
    membershipPrices: DISCOVERY_MEMBERSHIP_PRICES,
  };
}
