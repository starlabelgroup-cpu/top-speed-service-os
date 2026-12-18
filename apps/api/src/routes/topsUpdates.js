/**
 * Tops Updates — inner promotion system API (Area 153).
 *
 * Ramone directives 2026-12-18 00:19–00:24 EST (see data/topsUpdates.js
 * header). Staff create/manage Top Speed's OWN promotional cards and
 * banners WITH IMAGES; the fleet streams them Google-style (timed
 * rotation, FlyStream pattern) through the homepage offer slot, the
 * fleet footer placement, portal slots, the Expo app footer and the
 * PulseStream display/video slots.
 *
 * Gate discipline: staff routes carry the per-route staff gate
 * (authenticate + requireCompany + STAFF_ROLES). There is deliberately
 * NO router-level auth middleware — this router mounts at the shared
 * /api/v1 prefix and an unscoped gate would wall every router after
 * it (2026-11-17 incident). Public routes serve ONLY active,
 * in-schedule house promos; signed-out staff calls answer 401.
 *
 * Images: staff pick from the platform image library, paste an HTTPS
 * URL, or upload (data URL) — uploads are stored in memory and served
 * back from /tops-updates/img/:id with Cross-Origin-Resource-Policy:
 * cross-origin so they render on every surface (2026-11-25 CORP rule).
 * All mutations are audit-logged (data/topsUpdates.js tuAudit).
 */
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import {
  TU_AREA, TU_LAYOUTS, TU_PLACEMENTS, TU_PULSESTREAM_REGISTRY, TU_IMAGE_LIBRARY,
  TU_ROTATE_SECONDS, TU_REGISTRY, TU_CITIES, TU_COUNTIES, tuDb, tuAudit, tuTrack, tuActivePromos, tuPublic, tuDestination, tuId, tuNow,
} from '../data/topsUpdates.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];
const actor = (req) => (req.user && (req.user.email || req.user.id)) || 'staff';

const STATUSES = ['active', 'paused', 'archived'];
const LAYOUT_IDS = TU_LAYOUTS.map((l) => l.id);
const PLACEMENT_IDS = TU_PLACEMENTS.map((p) => p.id);

// ------------------------------------------------------------- public
router.get('/tops-updates/health', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ data: { status: 'ok', system: 'tops-updates', area: TU_AREA, promos: tuDb.promos.length, active: tuDb.promos.filter((p) => p.status === 'active').length, placements: PLACEMENT_IDS, layouts: LAYOUT_IDS, rotateSeconds: TU_ROTATE_SECONDS } });
});

/** Active promos for a placement — the streaming set the embed rotates. */
router.get('/tops-updates/active', (req, res) => {
  const placement = String(req.query.placement || 'footer');
  const surface = String(req.query.surface || '');
  const layout = String(req.query.layout || '');
  const city = String(req.query.city || '');
  const county = String(req.query.county || '');
  const set = tuActivePromos({ placement, surface, layout: layout || undefined, city: city || undefined, county: county || undefined });
  res.set('Cache-Control', 'no-store');
  res.json({ data: { placement, surface: surface || null, city: city || null, county: county || null, rotateSeconds: TU_ROTATE_SECONDS, count: set.length, promos: set.map((p) => tuPublic(p, { placement, surface })) } });
});

/** Universal placement registry (shared shape): placement IDs,
 * accepted layouts with specs, targeting keys incl. city/county for
 * the 65 city pages — the Two-Way Marketing universal registry
 * ingests these entries so every surface class is covered through
 * this one embed (no second embed). */
router.get('/tops-updates/registry', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ data: TU_REGISTRY });
});

/** FlyStream house feed: Tops Updates house promos as FlyStream
 * rotation-eligible entries, labelled HOUSE and tracked separately
 * from partner ads. FlyStream partners stay 0; the public FlyOS
 * rotation count is unchanged — house entries stream alongside via
 * this feed, never inside the partner count. */
router.get('/tops-updates/flystream-feed', (req, res) => {
  const set = tuActivePromos({});
  res.set('Cache-Control', 'no-store');
  res.json({ data: { source: 'tops-updates', kind: 'house', label: 'HOUSE PROMO — TOPS UPDATES', partnerAds: 0, entries: set.map((p) => ({ id: p.id, kind: 'house', label: 'HOUSE PROMO — TOPS UPDATES', headline: p.headline, subline: p.subline, ctaText: p.ctaText, destination: tuDestination(p), image: p.image ? p.image.url : null, placements: p.placements, layouts: p.layouts })) } });
});

/** PulseStream advertiser placement registry (display + video). */
router.get('/tops-updates/pulsestream-registry', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ data: { registry: TU_PULSESTREAM_REGISTRY, advertisers: 0, spend: 0, note: 'Registered for Flywheel Advertiser Platform (Area 145) + Ad Partnerships (Area 149) to sell; PulseStream serves Tops Updates house promos through these slots today.' } });
});

/** Impression / click beacons from the embed (counts only). */
router.post('/tops-updates/track', (req, res) => {
  const { promoId, type, placement, surface, cycle } = req.body || {};
  if (!['impression', 'click'].includes(type)) return res.status(400).json({ error: 'type must be impression|click' });
  const promo = tuDb.promos.find((p) => p.id === promoId);
  if (!promo) return res.status(404).json({ error: 'Promo not found' });
  tuTrack(promo, type, placement, surface, cycle);
  res.json({ data: { ok: true } });
});

/** Counted click-through: counts the click, then 302s to the promo's
 * own destination page (deep-link rule) with UTM appended. */
router.get('/tops-updates/click/:id', (req, res) => {
  const promo = tuDb.promos.find((p) => p.id === req.params.id);
  if (!promo) return res.status(404).json({ error: 'Promo not found' });
  tuTrack(promo, 'click', String(req.query.placement || ''), String(req.query.surface || ''), null);
  return res.redirect(302, tuDestination(promo));
});

/** Uploaded promo images, served cross-origin (CORP rule). */
router.get('/tops-updates/img/:id', (req, res) => {
  const f = tuDb.uploads.get(req.params.id);
  if (!f) return res.status(404).json({ error: 'Image not found' });
  res.setHeader('Content-Type', f.type);
  res.setHeader('Content-Length', f.data.length);
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  return res.send(f.data);
});

// ------------------------------------------------------------- staff
router.get('/tops-updates/admin', ...staffGate, (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ data: {
    promos: tuDb.promos,
    placements: TU_PLACEMENTS, layouts: TU_LAYOUTS, library: TU_IMAGE_LIBRARY,
    counties: TU_COUNTIES, cities: TU_CITIES, registry: '/api/v1/tops-updates/registry',
    pulsestreamRegistry: TU_PULSESTREAM_REGISTRY,
    totals: {
      promos: tuDb.promos.length,
      active: tuDb.promos.filter((p) => p.status === 'active').length,
      impressions: tuDb.promos.reduce((s, p) => s + p.impressions, 0),
      clicks: tuDb.promos.reduce((s, p) => s + p.clicks, 0),
    },
    interconnect: {
      adstream: { role: 'delivery layer', feed: '/api/v1/adstream-os/tops-updates/feed', events: 'POST /api/v1/adstream-os/events (channel tops)', note: 'Tops Updates placements are registered in AdStream OS (Area 139) serving pattern; the fleet embed reads through the AdStream/Tops Updates path.' },
      adShareCredits: { unit: 'Ad Share credits — promotional, never cash', houseImpressions: tuDb.promos.reduce((s, p) => s + p.impressions, 0), houseClicks: tuDb.promos.reduce((s, p) => s + p.clicks, 0), partnerEvents: 0, creditRate: null, creditsAccrued: 0, note: 'House/partner value is accounted in Ad Share credits. No credit rate has been adopted for house impressions/clicks, so events are counted and credits accrued stay 0 until Ramone adopts a rate — nothing is invented.' },
      flywheel: { role: 'campaign engine', promotePath: 'POST /api/v1/super-ads/flywheel-ads/campaigns/draft', note: 'Promote via Flywheel creates a DRAFT in the Flywheel Advertiser Platform (Area 145) — office approval still required before anything runs; no spend, no launch from Tops Updates.' },
    },
    audit: tuDb.audit.slice(0, 100),
  } });
});

router.get('/tops-updates/library', ...staffGate, (req, res) => res.json({ data: { library: TU_IMAGE_LIBRARY } }));
router.get('/tops-updates/audit', ...staffGate, (req, res) => res.json({ data: { audit: tuDb.audit.slice(0, 200) } }));

function specWarnings(body) {
  const warnings = [];
  const layouts = Array.isArray(body.layouts) ? body.layouts : [];
  const tileLayouts = layouts.filter((l) => ['card', 'footer-banner', 'leaderboard', 'mobile-banner', 'medium-rectangle', 'skyscraper'].includes(l));
  if (tileLayouts.length) {
    if (body.headline && body.headline.length > 25) warnings.push('Headline is ' + body.headline.length + ' chars — the Zillow/Flywheel tile spec is <=25 (it will wrap in banner layouts).');
    if (body.subline && body.subline.length > 70) warnings.push('Subheader is ' + body.subline.length + ' chars — the Zillow/Flywheel tile spec is <=70 (it will truncate in banner layouts).');
  }
  return warnings;
}

function cleanPromo(body, existing) {
  const bad = (msg) => ({ error: msg });
  const headline = String(body.headline || '').trim();
  if (headline.length < 3 || headline.length > 90) return bad('headline is required (3–90 chars)');
  const ctaUrl = String(body.ctaUrl || '').trim();
  if (!/^https:\/\//i.test(ctaUrl)) return bad('ctaUrl must be an HTTPS URL — the destination page the promo lands on');
  const placements = Array.isArray(body.placements) ? body.placements.filter((p) => PLACEMENT_IDS.includes(p)) : (existing ? existing.placements : []);
  if (!placements.length) return bad('placements must include at least one of: ' + PLACEMENT_IDS.join(', '));
  const layouts = Array.isArray(body.layouts) ? body.layouts.filter((l) => LAYOUT_IDS.includes(l)) : (existing ? existing.layouts : ['card']);
  if (!layouts.length) return bad('layouts must include at least one layout');
  let image = existing ? existing.image : null;
  if (body.image !== undefined) {
    if (body.image === null) image = null;
    else if (body.image && typeof body.image.url === 'string' && /^https:\/\//i.test(body.image.url)) image = { url: body.image.url, alt: String(body.image.alt || headline).slice(0, 200), source: body.image.source || 'url' };
    else return bad('image.url must be an HTTPS URL (or use imageDataUrl to upload)');
  }
  let video = existing ? existing.video : null;
  if (body.video !== undefined) {
    if (body.video === null) video = null;
    else if (body.video && typeof body.video.url === 'string' && /^https:\/\//i.test(body.video.url)) video = { url: body.video.url, poster: body.video.poster || null, aspect: body.video.aspect === '9:16' ? '9:16' : '16:9' };
    else return bad('video.url must be an HTTPS URL (MP4)');
  }
  const startsAt = body.startsAt ? new Date(body.startsAt) : (existing ? (existing.startsAt ? new Date(existing.startsAt) : null) : null);
  const endsAt = body.endsAt ? new Date(body.endsAt) : (existing ? (existing.endsAt ? new Date(existing.endsAt) : null) : null);
  if ((startsAt && isNaN(startsAt)) || (endsAt && isNaN(endsAt))) return bad('startsAt/endsAt must be valid dates');
  if (startsAt && endsAt && endsAt < startsAt) return bad('endsAt cannot precede startsAt');
  return { value: {
    title: String(body.title || headline).slice(0, 160),
    eyebrow: String(body.eyebrow || 'TOP SPEED OFFER').slice(0, 60),
    brand: String(body.brand || 'TOP SPEED').slice(0, 60),
    headline, subline: String(body.subline || '').slice(0, 300),
    ctaText: String(body.ctaText || 'Learn More').slice(0, 40), ctaUrl,
    image, video, placements, layouts,
    surfaces: Array.isArray(body.surfaces) ? body.surfaces.map(String).slice(0, 50) : (existing ? existing.surfaces : []),
    excludeSurfaces: Array.isArray(body.excludeSurfaces) ? body.excludeSurfaces.map(String).slice(0, 50) : (existing ? existing.excludeSurfaces : []),
    cities: Array.isArray(body.cities) ? body.cities.map(String).filter((c) => TU_CITIES.some((x) => x.name === c || x.slug === c)).slice(0, 65) : (existing ? (existing.cities || []) : []),
    counties: Array.isArray(body.counties) ? body.counties.map(String).filter((c) => TU_COUNTIES.includes(c)) : (existing ? (existing.counties || []) : []),
    priority: Number.isFinite(Number(body.priority)) ? Math.max(0, Math.min(1000, Number(body.priority))) : (existing ? existing.priority : 50),
    startsAt: startsAt ? startsAt.toISOString() : null, endsAt: endsAt ? endsAt.toISOString() : null,
  } };
}

function storeUpload(req, body) {
  if (!body || typeof body.imageDataUrl !== 'string' || !body.imageDataUrl) return null;
  const m = /^data:(image\/(?:jpeg|png|gif|webp));base64,([A-Za-z0-9+/=\s]+)$/.exec(body.imageDataUrl.trim());
  if (!m) return { error: 'imageDataUrl must be a base64 data URL (jpeg/png/gif/webp)' };
  const data = Buffer.from(m[2], 'base64');
  if (!data.length || data.length > 4 * 1024 * 1024) return { error: 'Uploaded image must be 1 byte – 4 MB' };
  const id = tuId();
  tuDb.uploads.set(id, { type: m[1], data });
  return { image: { url: 'https://top-speed-service-os.vercel.app/api/v1/tops-updates/img/' + id, alt: String(body.imageAlt || body.headline || 'Top Speed promotion').slice(0, 200), source: 'upload', uploadId: id } };
}

router.post('/tops-updates/promos', ...staffGate, (req, res) => {
  const body = req.body || {};
  const up = storeUpload(req, body);
  if (up && up.error) return res.status(400).json({ error: up.error });
  const cleaned = cleanPromo(up && up.image ? { ...body, image: up.image } : body, null);
  if (cleaned.error) return res.status(400).json({ error: cleaned.error });
  const promo = {
    id: tuId(), key: 'tu-' + tuId().slice(1, 9),
    ...cleaned.value,
    status: STATUSES.includes(body.status) ? body.status : 'active',
    seed: false, house: true, seedNote: null, flywheelDraftId: null,
    impressions: 0, clicks: 0,
    createdBy: actor(req), updatedBy: actor(req), createdAt: tuNow(), updatedAt: tuNow(),
  };
  tuDb.promos.push(promo);
  tuAudit(actor(req), 'PROMO_CREATED', promo.id, { headline: promo.headline, placements: promo.placements, layouts: promo.layouts });
  return res.status(201).json({ data: { promo, specWarnings: specWarnings(cleaned.value) } });
});

router.patch('/tops-updates/promos/:id', ...staffGate, (req, res) => {
  const promo = tuDb.promos.find((p) => p.id === req.params.id);
  if (!promo) return res.status(404).json({ error: 'Promo not found' });
  const body = req.body || {};
  const up = storeUpload(req, body);
  if (up && up.error) return res.status(400).json({ error: up.error });
  const merged = { ...promo, ...body };
  const cleaned = cleanPromo(up && up.image ? { ...merged, image: up.image } : merged, promo);
  if (cleaned.error) return res.status(400).json({ error: cleaned.error });
  Object.assign(promo, cleaned.value, { updatedBy: actor(req), updatedAt: tuNow() });
  tuAudit(actor(req), 'PROMO_UPDATED', promo.id, { headline: promo.headline });
  return res.json({ data: { promo, specWarnings: specWarnings(cleaned.value) } });
});

/** Promote via Flywheel: the console creates the draft in the
 * Flywheel Advertiser Platform, then records the draft reference
 * here so the promo carries its Flywheel campaign link. */
router.post('/tops-updates/promos/:id/promote-flywheel', ...staffGate, (req, res) => {
  const promo = tuDb.promos.find((p) => p.id === req.params.id);
  if (!promo) return res.status(404).json({ error: 'Promo not found' });
  const draftId = String((req.body || {}).draftId || '');
  if (!draftId) return res.status(400).json({ error: 'draftId (the Flywheel draft id) is required' });
  promo.flywheelDraftId = draftId; promo.updatedBy = actor(req); promo.updatedAt = tuNow();
  tuAudit(actor(req), 'PROMO_PROMOTED_FLYWHEEL', promo.id, { draftId, note: 'Draft in Flywheel Advertiser Platform (Area 145); office approval still required; no spend.' });
  return res.json({ data: { promo } });
});

router.post('/tops-updates/promos/:id/status', ...staffGate, (req, res) => {
  const promo = tuDb.promos.find((p) => p.id === req.params.id);
  if (!promo) return res.status(404).json({ error: 'Promo not found' });
  const status = String((req.body || {}).status || '');
  if (!STATUSES.includes(status)) return res.status(400).json({ error: 'status must be active|paused|archived' });
  const prev = promo.status;
  promo.status = status; promo.updatedBy = actor(req); promo.updatedAt = tuNow();
  tuAudit(actor(req), 'PROMO_STATUS_CHANGED', promo.id, { previousStatus: prev, newStatus: status });
  return res.json({ data: { promo } });
});

export default router;
