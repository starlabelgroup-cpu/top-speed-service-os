// ─── Top Speed GeoSearch service (PT-408, 2026-12-09) ────────────
// The Codex 62 GeoSearch foundation, ported from src/core.js +
// src/server.js + db/schema.sql into the Service OS (the Node tree
// was read as reference, never run). The package's mechanics, kept
// rule-for-rule where the package has a rule:
//  - search resolves a location three ways, in the package's order:
//    valid GPS coordinates → point-in-polygon against the ACTIVE
//    territories' configured boundaries (the package's PostGIS
//    ST_Covers, ported to a local ray-casting check over the stored
//    GeoJSON — same semantics, no PostGIS in the Service OS);
//    a 5-digit ZIP → the package's `zip = ANY(zips)` against ACTIVE
//    territories; a city string → case-insensitive city equality
//    against ACTIVE territories. An unknown service key, or a body
//    with no usable location, is a 400 — exactly the package's
//    sendStatus(400) cases;
//  - every territory a search returns writes one 'search' event
//    (GeoPulse) — the package's per-territory INSERT;
//  - the search response carries the package's honest availability
//    wording verbatim: 'requires confirmation';
//  - a booking can only be created against an ACTIVE territory
//    (the package's INSERT ... WHERE active, 404 when none), with
//    the package's contact rule (string, 5–200 chars). A GeoSearch
//    booking is a request record in the GeoSearch tables ONLY —
//    never a Book OS job (see the registry note);
//  - match: available technicians holding the service skill whose
//    position is fresher than 15 minutes, ordered by straight-line
//    distance (the package's ST_Distance, ported to haversine
//    meters — straight-line, never an ETA), limit 10;
//  - dispatch: manual assignment — booking 'requested' + technician
//    available + service in the technician's skills → 'assigned',
//    anything else 409 (the package's UPDATE ... RETURNING rule).
//    The package's stated limitation stands: nothing prevents
//    assigning multiple jobs to one technician;
//  - metrics: module must be one of the 12 registry modules,
//    metric a string, value finite (the package's checks);
//  - territory activation is the package's PUT shape: active must
//    be boolean, zips an array of 5-digit strings, boundary an
//    optional GeoJSON Polygon/MultiPolygon (validated structurally
//    here; the package stores it via ST_GeomFromGeoJSON).
// Customer coordinates are never persisted (search writes only the
// territory event), and technician coordinates never leave the
// staff side — public shapes carry no position fields.

import { geosearchRepo, seedMemoryTerritories } from '../db/geosearchRepo.js';
import { DATABASE_ENABLED } from '../db/client.js';
import {
  GEOSEARCH_BOOKING_STATES,
  GEOSEARCH_GO_LIVE_GATES,
  GEOSEARCH_LIMITS,
  GEOSEARCH_MODULES,
  GEOSEARCH_NOTE,
  GEOSEARCH_PROVIDERS,
  GEOSEARCH_SERVICES,
  GEOSEARCH_TERRITORIES,
} from '../data/geosearchRegistry.js';

if (!DATABASE_ENABLED) seedMemoryTerritories(GEOSEARCH_TERRITORIES);

function fail(status, code, message) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

// ─── The package's core.js, ported verbatim in behaviour ─────────

export function validCoords(lat, lon) {
  return (
    typeof lat === 'number' &&
    typeof lon === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lon) <= 180
  );
}

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ─── GeoJSON point-in-polygon (the ST_Covers port) ───────────────

function ringContains(ring, lon, lat) {
  // Ray casting; a point exactly on an edge counts as covered,
  // matching ST_Covers (boundary-inclusive) rather than ST_Contains.
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if ((lon - xi) * (yj - yi) === (lat - yi) * (xj - xi) &&
        Math.min(xi, xj) <= lon && lon <= Math.max(xi, xj) &&
        Math.min(yi, yj) <= lat && lat <= Math.max(yi, yj)) {
      return true;
    }
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function polygonContains(rings, lon, lat) {
  if (!Array.isArray(rings) || !rings.length) return false;
  if (!ringContains(rings[0], lon, lat)) return false;
  // Holes exclude.
  for (let k = 1; k < rings.length; k++) {
    if (ringContains(rings[k], lon, lat)) return false;
  }
  return true;
}

export function boundaryContains(boundary, lon, lat) {
  if (!boundary || typeof boundary !== 'object') return false;
  if (boundary.type === 'Polygon') return polygonContains(boundary.coordinates, lon, lat);
  if (boundary.type === 'MultiPolygon') {
    return Array.isArray(boundary.coordinates) && boundary.coordinates.some((poly) => polygonContains(poly, lon, lat));
  }
  return false;
}

export function isValidBoundary(boundary) {
  if (boundary == null) return true;
  if (typeof boundary !== 'object') return false;
  const ringOk = (ring) =>
    Array.isArray(ring) && ring.length >= 4 &&
    ring.every((p) => Array.isArray(p) && p.length >= 2 && validCoords(p[1], p[0]));
  const polyOk = (poly) => Array.isArray(poly) && poly.length >= 1 && poly.every(ringOk);
  if (boundary.type === 'Polygon') return polyOk(boundary.coordinates);
  if (boundary.type === 'MultiPolygon') return Array.isArray(boundary.coordinates) && boundary.coordinates.length >= 1 && boundary.coordinates.every(polyOk);
  return false;
}

// Straight-line distance in meters (the package's ST_Distance on
// geography — haversine over the same sphere semantics).
export function haversineMeters(lat1, lon1, lat2, lon2) {
  const R = 6371008.8;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// ─── Public shapes (no technician coordinates, ever) ─────────────

function publicTerritory(t) {
  return { id: t.id, city: t.city, slug: t.slug, zips: t.zips };
}

// ─── GeoSearch / GeoDetect ───────────────────────────────────────

export async function listPublicTerritories() {
  const territories = await geosearchRepo.listTerritories({ activeOnly: true });
  return territories.map(publicTerritory);
}

export async function search({ zip, city, lat, lon, service } = {}) {
  if (!GEOSEARCH_SERVICES.includes(service)) {
    throw fail(400, 'INVALID_SERVICE', 'Unknown service');
  }
  const active = await geosearchRepo.listTerritories({ activeOnly: true });
  let matched;
  if (validCoords(lat, lon)) {
    matched = active.filter((t) => t.boundary && boundaryContains(t.boundary, lon, lat));
  } else if (typeof zip === 'string' && /^\d{5}$/.test(zip)) {
    matched = active.filter((t) => t.zips.includes(zip));
  } else if (typeof city === 'string') {
    const wanted = city.toLowerCase();
    matched = active.filter((t) => t.city.toLowerCase() === wanted);
  } else {
    throw fail(400, 'INVALID_LOCATION', 'A city, ZIP or coordinates are required');
  }
  for (const t of matched) {
    await geosearchRepo.createEvent({ territoryId: t.id, kind: 'search' });
  }
  return { territories: matched.map(publicTerritory), service, availability: 'requires confirmation' };
}

// ─── GeoSearch bookings (request records — never Book OS jobs) ───

export async function createBooking({ territoryId, service, contact } = {}) {
  if (
    typeof territoryId !== 'string' || !territoryId ||
    !GEOSEARCH_SERVICES.includes(service) ||
    typeof contact !== 'string' ||
    contact.length < GEOSEARCH_LIMITS.contactMin ||
    contact.length > GEOSEARCH_LIMITS.contactMax
  ) {
    throw fail(400, 'INVALID_BOOKING', 'Invalid booking request');
  }
  const territory = await geosearchRepo.getTerritory(territoryId);
  if (!territory || !territory.active) {
    throw fail(404, 'TERRITORY_NOT_ACTIVE', 'Territory not found or not active');
  }
  const booking = await geosearchRepo.createBooking({ territoryId, service, contact });
  return { id: booking.id, status: booking.status };
}

// ─── GeoPages / GeoIndex ─────────────────────────────────────────

export async function areaPage(slug, origin) {
  const territory = await geosearchRepo.getTerritoryBySlug(slug);
  if (!territory || !territory.active) return null;
  const city = escapeHtml(territory.city);
  const base = escapeHtml(origin || '');
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Appliance Repair in ${city}, FL | Top Speed Appliance</title><link rel="canonical" href="${base}/api/v1/geosearch/areas/${escapeHtml(territory.slug)}"><main><h1>Appliance repair in ${city}, Florida</h1><p>Request service for refrigerators, washers, dryers, ovens and other appliances. Availability is confirmed after your request.</p><a href="/geosearch">Check service coverage</a></main></html>`;
}

export async function sitemapXml(origin) {
  const territories = await geosearchRepo.listTerritories({ activeOnly: true });
  const base = escapeHtml(origin || '');
  return (
    '<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    territories.map((t) => `<url><loc>${base}/api/v1/geosearch/areas/${encodeURIComponent(t.slug)}</loc></url>`).join('') +
    '</urlset>'
  );
}

// ─── Admin: dashboard (all 12 modules) ───────────────────────────

export async function dashboard() {
  const [territories, technicians, events, metrics, bookings] = await Promise.all([
    geosearchRepo.listTerritories(),
    geosearchRepo.listTechnicians(),
    geosearchRepo.eventCounts(),
    geosearchRepo.listMetrics({ limit: GEOSEARCH_LIMITS.dashboardMetricsLimit }),
    geosearchRepo.listBookings({ limit: GEOSEARCH_LIMITS.dashboardBookingsLimit }),
  ]);
  return {
    modules: GEOSEARCH_MODULES,
    territories,
    technicians,
    events,
    metrics,
    bookings,
    summary: {
      territoriesTotal: territories.length,
      territoriesActive: territories.filter((t) => t.active).length,
      technicians: technicians.length,
      techniciansAvailable: technicians.filter((t) => t.available).length,
      bookings: bookings.length,
      searchEvents: events.filter((e) => e.kind === 'search').reduce((sum, e) => sum + e.count, 0),
    },
  };
}

export async function geosearchConsole() {
  const dash = await dashboard();
  return {
    ...dash,
    registry: {
      services: GEOSEARCH_SERVICES,
      bookingStates: GEOSEARCH_BOOKING_STATES,
      providers: GEOSEARCH_PROVIDERS,
      goLiveGates: GEOSEARCH_GO_LIVE_GATES,
      limits: GEOSEARCH_LIMITS,
      note: GEOSEARCH_NOTE,
    },
  };
}

// ─── Admin: territories ──────────────────────────────────────────

export async function updateTerritory(id, { active, zips, boundary } = {}) {
  if (
    typeof active !== 'boolean' ||
    !Array.isArray(zips) ||
    !zips.every((z) => typeof z === 'string' && /^\d{5}$/.test(z)) ||
    !isValidBoundary(boundary)
  ) {
    throw fail(400, 'INVALID_TERRITORY', 'Invalid territory update');
  }
  const existing = await geosearchRepo.getTerritory(id);
  if (!existing) throw fail(404, 'TERRITORY_NOT_FOUND', 'Territory not found');
  const fields = { active, zips };
  // The package's CASE: a null boundary leaves the stored one alone.
  if (boundary != null) fields.boundary = boundary;
  const updated = await geosearchRepo.updateTerritory(id, fields);
  return [updated];
}

// ─── Admin: technicians (GeoTrack) ───────────────────────────────

export async function createTechnician({ name, skills } = {}) {
  if (
    typeof name !== 'string' || !name.trim() ||
    !Array.isArray(skills) || !skills.every((s) => GEOSEARCH_SERVICES.includes(s))
  ) {
    throw fail(400, 'INVALID_TECHNICIAN', 'Invalid technician');
  }
  const tech = await geosearchRepo.createTechnician({ name: name.trim(), skills });
  return { id: tech.id };
}

export async function updateTechnicianLocation(id, { lat, lon, available } = {}) {
  if (!validCoords(lat, lon) || typeof available !== 'boolean') {
    throw fail(400, 'INVALID_LOCATION', 'Invalid location update');
  }
  const existing = await geosearchRepo.getTechnician(id);
  if (!existing) throw fail(404, 'TECHNICIAN_NOT_FOUND', 'Technician not found');
  const updated = await geosearchRepo.updateTechnician(id, {
    lat,
    lon,
    available,
    positionUpdatedAt: new Date(),
  });
  return [{ id: updated.id }];
}

// ─── Admin: GeoMatch ─────────────────────────────────────────────

export async function match({ lat, lon, service } = {}) {
  if (!validCoords(lat, lon) || !GEOSEARCH_SERVICES.includes(service)) {
    throw fail(400, 'INVALID_MATCH', 'Invalid match request');
  }
  const freshAfter = Date.now() - GEOSEARCH_LIMITS.matchFreshMinutes * 60 * 1000;
  const technicians = await geosearchRepo.listTechnicians();
  return technicians
    .filter(
      (t) =>
        t.available &&
        t.skills.includes(service) &&
        t.lat != null && t.lon != null &&
        t.positionUpdatedAt && new Date(t.positionUpdatedAt).getTime() > freshAfter,
    )
    .map((t) => ({ id: t.id, name: t.name, meters: haversineMeters(lat, lon, t.lat, t.lon) }))
    .sort((a, b) => a.meters - b.meters)
    .slice(0, GEOSEARCH_LIMITS.matchLimit);
}

// ─── Admin: GeoDispatch (manual assignment only) ─────────────────

export async function dispatch({ bookingId, technicianId } = {}) {
  const booking = typeof bookingId === 'string' ? await geosearchRepo.getBooking(bookingId) : null;
  const technician = typeof technicianId === 'string' ? await geosearchRepo.getTechnician(technicianId) : null;
  if (
    !booking || !technician ||
    booking.status !== 'requested' ||
    !technician.available ||
    !technician.skills.includes(booking.service)
  ) {
    throw fail(409, 'DISPATCH_CONFLICT', 'Booking cannot be assigned to that technician');
  }
  const updated = await geosearchRepo.updateBooking(booking.id, {
    technicianId: technician.id,
    status: 'assigned',
  });
  return [{ id: updated.id, status: updated.status }];
}

// ─── Admin: metrics (GeoRank / GeoAds / GeoExpand ingestion) ─────

export async function addMetric({ module, territoryId, metric, value } = {}) {
  if (
    !GEOSEARCH_MODULES.some((m) => m.key === module) ||
    typeof metric !== 'string' || !metric.trim() ||
    typeof value !== 'number' || !Number.isFinite(value)
  ) {
    throw fail(400, 'INVALID_METRIC', 'Invalid metric');
  }
  if (territoryId != null) {
    const territory = await geosearchRepo.getTerritory(territoryId);
    if (!territory) throw fail(400, 'INVALID_METRIC', 'Unknown territory');
  }
  const row = await geosearchRepo.createMetric({ module, territoryId: territoryId ?? null, metric: metric.trim(), value });
  return { id: row.id };
}
