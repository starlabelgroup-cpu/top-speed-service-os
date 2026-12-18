/**
 * Tops Updates — inner promotion system API (Area 153).
 *
 * Owner directives 2026-12-18 00:19–00:24 EST (see data/topsUpdates.js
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
  TU_ROTATE_SECONDS, TU_REGISTRY, TU_CITIES, TU_ALL_CITIES, TU_CITY_DB, TU_COUNTIES, tuDb, tuAudit, tuTrack, tuActivePromos, tuPublic, tuDestination, tuId, tuNow, tuFindAd,
  TU_PARTNER_NETWORK, TU_PARTNER_PLACEMENTS, TU_PARTNERS, tuPartnerByKey, tuPartnerInventoryServe, tuPartnerPublic,
} from '../data/topsUpdates.js';
import {
  TL_CREATIVE_ASSETS, TL_RULE_IMAGES, tlAdEligible, tlLibrarySummary, tlSearchLibrary, tlSearchFacts,
} from '../data/topsLibrary.js';
import { tkGenerate, tkKnowledgeSearch, tkKnowledgeSummary, tkScanCopy, tkBuildMatrix, tkBuildCampaigns } from '../data/topsKnowledge.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];
const actor = (req) => (req.user && (req.user.email || req.user.id)) || 'staff';

const STATUSES = ['active', 'paused', 'archived', 'draft'];
const LAYOUT_IDS = TU_LAYOUTS.map((l) => l.id);
const PLACEMENT_IDS = TU_PLACEMENTS.map((p) => p.id);

// ------------------------------------------------------------- public
router.get('/tops-updates/health', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ data: { status: 'ok', system: 'tops-updates', area: TU_AREA, promos: tuDb.promos.length, active: tuDb.promos.filter((p) => p.status === 'active').length, placements: PLACEMENT_IDS, layouts: LAYOUT_IDS, rotateSeconds: TU_ROTATE_SECONDS,
    inventory: tuDb.inventory ? tuDb.inventory.counts : null,
    partnerNetwork: { id: TU_PARTNER_NETWORK.id, state: TU_PARTNER_NETWORK.state, partnersLive: TU_PARTNERS.length, placements: TU_PARTNER_PLACEMENTS.map((p) => p.id), kit: '/api/v1/tops-updates/partner-kit', kitPage: TU_PARTNER_NETWORK.kitPage },
    cityDatabase: { total: TU_CITY_DB.total, published: TU_CITY_DB.published, databaseOnly: TU_CITY_DB.databaseOnly, byCounty: TU_CITY_DB.byCounty },
    library: tlLibrarySummary(), campaigns: tuDb.campaigns ? tuDb.campaigns.counts : null } });
});

/** Active promos for a placement — the streaming set the embed rotates. */
router.get('/tops-updates/active', (req, res) => {
  const placement = String(req.query.placement || 'footer');
  const surface = String(req.query.surface || '');
  const layout = String(req.query.layout || '');
  const city = String(req.query.city || '');
  const county = String(req.query.county || '');
  const door = String(req.query.door || '');
  const set = tuActivePromos({ placement, surface, layout: layout || undefined, city: city || undefined, county: county || undefined, door: door || undefined });
  res.set('Cache-Control', 'no-store');
  res.json({ data: { placement, surface: surface || null, city: city || null, county: county || null, door: door || null, rotateSeconds: TU_ROTATE_SECONDS, count: set.length, promos: set.map((p) => tuPublic(p, { placement, surface })) } });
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

/** FlyStream Partner Network — the partner kit (Phase 2, Ramone
 * 2026-12-18 03:32 EST): the SAME ad structure packaged for partner
 * sites — embed kit, placement-structure definitions, rules, the
 * 70/30 FlyStream terms and the pre-partner publisher gates.
 * Public and self-serve as STRUCTURE. Partners live: 0 — the kit
 * onboards nobody; activation is per partner, gated, Owner-approved. */
router.get('/tops-updates/partner-kit', (req, res) => {
  res.set('Cache-Control', 'no-store');
  const inv = tuDb.inventory;
  const partnerCounts = inv ? { total: inv.counts.partner || 0, byLayout: Object.fromEntries(Object.entries(inv.counts.byLayout || {}).filter(([k]) => ['partner-tile', 'partner-embed', 'realtor-rect'].includes(k))), byDoor: inv.counts.byChannelDoor ? Object.fromEntries(Object.entries(inv.counts.byChannelDoor).filter(([k]) => k.startsWith('partner:'))) : {} } : null;
  res.json({ data: { ...TU_PARTNER_NETWORK, partnersLive: TU_PARTNERS.length, partners: TU_PARTNERS.map((p) => ({ name: p.name, domain: p.domain, status: p.status })), inventory: partnerCounts ? { partnerFormatsReady: partnerCounts, note: 'Partner-format records are ready-outbound stock in the matrix. They serve ONLY to an approved partner key — the registry is empty, so nothing serves externally today.' } : null } });
});

/** Partner serving feed. Enforces the registry gate: only a key in
 * TU_PARTNERS with status 'approved' receives ads (partner-format
 * stock only, door/city honoured). The registry is EMPTY — every
 * request today answers serving:false with the reason, and partner
 * slots on any page render nothing (fail dark). No key, no feed. */
router.get('/tops-updates/partner-feed', (req, res) => {
  res.set('Cache-Control', 'no-store');
  const key = String(req.query.partner || '');
  const partner = tuPartnerByKey(key);
  if (!partner) {
    return res.json({ data: { serving: false, reason: key ? 'partner-not-approved' : 'partner-key-required', network: TU_PARTNER_NETWORK.id, partnersLive: TU_PARTNERS.length, rotateSeconds: TU_ROTATE_SECONDS, promos: [], note: 'The FlyStream Partner Network serves only approved partners (signed agreement + verified domain + full publisher gate set + Owner approval). The approved registry is empty — partners live: 0.' } });
  }
  const placementId = String(req.query.placement || 'partner-tile');
  const placementDef = TU_PARTNER_PLACEMENTS.find((p) => p.id === placementId) || null;
  const format = String(req.query.format || (placementDef && placementDef.format) || '');
  const set = format ? tuPartnerInventoryServe({ format, city: String(req.query.city || '') || undefined, county: String(req.query.county || '') || undefined, door: String(req.query.door || '') || undefined }) : [];
  res.json({ data: { serving: set.length > 0, partner: partner.name, placement: placementId, format: format || null, rotateSeconds: TU_ROTATE_SECONDS, count: set.length, promos: set.map((p) => tuPartnerPublic(p, { partner, placement: placementId })) } });
});

/** Partner impression/click beacons (counts only, approved partners
 * only — an unapproved key records nothing). */
router.post('/tops-updates/partner-track', (req, res) => {
  const { partner: key, promoId, type, placement } = req.body || {};
  const partner = tuPartnerByKey(String(key || ''));
  if (!partner) return res.status(403).json({ error: 'Partner not approved' });
  if (!['impression', 'click'].includes(type)) return res.status(400).json({ error: 'type must be impression|click' });
  const promo = tuFindAd(promoId);
  if (!promo || promo.channel !== 'partner') return res.status(404).json({ error: 'Partner promo not found' });
  tuTrack(promo, type, placement, 'partner:' + partner.domain, null);
  res.json({ data: { ok: true } });
});

/** Counted partner click-through: counts, then 302s to the promo's
 * own destination with partner-network UTM (deep-link rule). */
router.get('/tops-updates/partner-click/:id', (req, res) => {
  const partner = tuPartnerByKey(String(req.query.partner || ''));
  if (!partner) return res.status(403).json({ error: 'Partner not approved' });
  const promo = tuFindAd(req.params.id);
  if (!promo || promo.channel !== 'partner') return res.status(404).json({ error: 'Partner promo not found' });
  tuTrack(promo, 'click', String(req.query.placement || ''), 'partner:' + partner.domain, null);
  const sep = promo.ctaUrl.includes('?') ? '&' : '?';
  return res.redirect(302, promo.ctaUrl + sep + 'utm_source=tops-updates&utm_medium=partner-network&utm_campaign=' + encodeURIComponent(promo.key || promo.id));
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
  const promo = tuFindAd(promoId);
  if (!promo) return res.status(404).json({ error: 'Promo not found' });
  tuTrack(promo, type, placement, surface, cycle);
  res.json({ data: { ok: true } });
});

/** Counted click-through: counts the click, then 302s to the promo's
 * own destination page (deep-link rule) with UTM appended. */
router.get('/tops-updates/click/:id', (req, res) => {
  const promo = tuFindAd(req.params.id);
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
      adShareCredits: { unit: 'Ad Share credits — promotional, never cash', houseImpressions: tuDb.promos.reduce((s, p) => s + p.impressions, 0), houseClicks: tuDb.promos.reduce((s, p) => s + p.clicks, 0), partnerEvents: 0, creditRate: null, creditsAccrued: 0, note: 'House/partner value is accounted in Ad Share credits. No credit rate has been adopted for house impressions/clicks, so events are counted and credits accrued stay 0 until the Owner adopts a rate — nothing is invented.' },
      flywheel: { role: 'campaign engine', promotePath: 'POST /api/v1/super-ads/flywheel-ads/campaigns/draft', note: 'Promote via Flywheel creates a DRAFT in the Flywheel Advertiser Platform (Area 145) — office approval still required before anything runs; no spend, no launch from Tops Updates.' },
    },
    audit: tuDb.audit.slice(0, 100),
    advancedLibrary: { summary: tlLibrarySummary(), imagesRule: TL_RULE_IMAGES, assets: TL_CREATIVE_ASSETS.length },
    knowledge: tkKnowledgeSummary(),
    inventory: tuDb.inventory ? { counts: tuDb.inventory.counts, builtAt: tuDb.inventory.builtAt, partnersLive: 0, note: 'Matrix inventory generated from the knowledge DB (verified facts only). House records are active-eligible; partner-format records are ready-outbound stock — partners 0, nothing sent or launched.' } : null,
    cityDatabase: TU_CITY_DB,
    campaignsDb: tuDb.campaigns ? { counts: tuDb.campaigns.counts, builtAt: tuDb.campaigns.builtAt, note: 'Campaigns group the generated matrix (Fly Book plays, service lines, city clusters, placements). House campaigns READY in the always-on rotation; partner campaigns DRAFT — partners 0, nothing external launched.' } : null,
  } });
});

router.get('/tops-updates/library', ...staffGate, (req, res) => {
  res.set('Cache-Control', 'no-store');
  const uploads = [...tuDb.uploads.keys()].map((id) => {
    const c = tuDb.libraryClassifications.get(id) || { classification: 'unclassified', adEligible: false };
    return { id: 'upload-' + id, uploadId: id, name: 'Staff upload ' + id.slice(0, 8), url: 'https://top-speed-service-os.vercel.app/api/v1/tops-updates/img/' + id, kind: 'staff-upload', sizes: [], doors: ['customer', 'pm', 'commercial'], audiences: ['staff-classified'], rights: 'Pending classification', version: '1.0', provenance: 'Staff upload via the Tops Updates console', served: true, ...c };
  });
  const assets = [...TL_CREATIVE_ASSETS, ...uploads].map((a) => {
    const usedBy = tuDb.promos.filter((p) => p.image && a.url && p.image.url === a.url);
    return { ...a, adEligibleResolved: tlAdEligible(a), performance: { promosUsing: usedBy.length, impressions: usedBy.reduce((s, p) => s + p.impressions, 0), clicks: usedBy.reduce((s, p) => s + p.clicks, 0) } };
  });
  res.json({ data: { library: { assets, summary: tlLibrarySummary(), imagesRule: TL_RULE_IMAGES }, imageLibrary: TU_IMAGE_LIBRARY } });
});

router.get('/tops-updates/library/search', ...staffGate, (req, res) => {
  const q = String(req.query.q || '');
  const assets = tlSearchLibrary(q, { kind: String(req.query.kind || '') || undefined, door: String(req.query.door || '') || undefined, eligibleOnly: req.query.eligible === '1' });
  const facts = tlSearchFacts(q, { kind: String(req.query.kind || '') || undefined, door: String(req.query.door || '') || undefined });
  res.json({ data: { q, assets, facts } });
});

/** Classify a staff upload (IMAGES RULE enforcement): uploads are
 * unclassified + ad-ineligible until a staff member classifies them
 * as designed business creative with the attestation. Personal
 * photos / chat uploads must be classified personal-excluded (or
 * left unclassified) — they can never become ad creative. */
router.post('/tops-updates/library/classify', ...staffGate, (req, res) => {
  const body = req.body || {};
  const uploadId = String(body.uploadId || '');
  if (!tuDb.uploads.has(uploadId)) return res.status(404).json({ error: 'Upload not found' });
  const classification = String(body.classification || '');
  if (!['business-creative', 'personal-excluded', 'unclassified'].includes(classification)) return res.status(400).json({ error: 'classification must be business-creative|personal-excluded|unclassified' });
  if (classification === 'business-creative' && body.attestation !== true) return res.status(400).json({ error: 'Classifying as business-creative requires the attestation that this is designed Top Speed business creative and NOT a personal photo or chat upload (the Owner images rule).' });
  const record = { classification, adEligible: classification === 'business-creative', by: actor(req), at: tuNow(), attestation: body.attestation === true };
  tuDb.libraryClassifications.set(uploadId, record);
  tuAudit(actor(req), 'LIBRARY_CLASSIFIED', uploadId, { classification, adEligible: record.adEligible });
  return res.json({ data: { uploadId, ...record } });
});

/** Upload-image activation guard (IMAGES RULE): a promo whose image
 * is a staff upload may not go ACTIVE until that upload is classified
 * business-creative. Designed library images and brand tiles are
 * unaffected. */
function uploadGuard(promoLike) {
  const img = promoLike && promoLike.image;
  if (!img || img.source !== 'upload') return null;
  const uploadId = img.uploadId || String(img.url || '').split('/img/')[1];
  const c = uploadId ? tuDb.libraryClassifications.get(uploadId) : null;
  if (c && c.classification === 'business-creative' && c.adEligible) return null;
  return 'This promo uses a staff-uploaded image that is not classified as business creative. Classify it in the Library first (the Owner images rule: personal photos and chat uploads are never ad creative).';
}

// ------------------------------------------------- knowledge studio
router.get('/tops-updates/knowledge', ...staffGate, (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ data: { knowledge: tkKnowledgeSummary(), inventory: tuDb.inventory ? tuDb.inventory.counts : null } });
});

router.get('/tops-updates/knowledge/search', ...staffGate, (req, res) => {
  const hits = tkKnowledgeSearch(String(req.query.q || ''), { door: String(req.query.door || '') || undefined, kind: String(req.query.kind || '') || undefined });
  res.json({ data: { hits: hits.slice(0, 200), total: hits.length } });
});

/** Generate ONE ad from the knowledge DB -> DRAFT promo (staff
 * approval required; drafts never serve). Every line traces to
 * library fact ids, returned in the response and stored on the draft. */
router.post('/tops-updates/knowledge/generate', ...staffGate, (req, res) => {
  const body = req.body || {};
  let gen;
  try {
    gen = tkGenerate({ door: String(body.door || 'customer'), serviceId: String(body.serviceId || ''), citySlug: body.citySlug ? String(body.citySlug) : undefined, county: body.county ? String(body.county) : undefined, offerId: String(body.offerId || ''), layout: String(body.layout || 'card') });
  } catch (e) { return res.status(400).json({ error: String(e.message || e) }); }
  const layout = TU_LAYOUTS.some((l) => l.id === gen.layout) ? gen.layout : 'card';
  const placementFor = { 'card': ['home', 'pulsestream-display'], 'footer-banner': ['footer'], 'leaderboard': ['home', 'pulsestream-display'], 'mobile-banner': ['footer', 'app-footer'], 'medium-rectangle': ['home', 'portal-side', 'pulsestream-display'], 'skyscraper': ['portal-side'], 'video': ['pulsestream-video'] };
  const promo = {
    id: tuId(), key: 'gen-' + tuId().slice(1, 9),
    title: 'Generated draft — ' + gen.headline + ' (' + gen.geo.name + ')',
    eyebrow: gen.eyebrow, brand: gen.brand, headline: gen.headline, subline: gen.subline,
    ctaText: gen.ctaText, ctaUrl: gen.ctaUrl, image: gen.image, video: null,
    placements: placementFor[layout] || ['home'], layouts: [layout],
    surfaces: [], excludeSurfaces: [], cities: gen.geo.type === 'city' ? [gen.geo.name] : [], counties: gen.geo.type === 'county' ? [gen.geo.name] : [],
    priority: 50, status: 'draft', startsAt: null, endsAt: null,
    seed: false, house: true, seedNote: null, flywheelDraftId: null,
    generatedFrom: { door: gen.door, serviceId: gen.serviceId, offerId: gen.offerId, geo: gen.geo, sources: gen.sources, allSources: gen.allSources },
    impressions: 0, clicks: 0, createdBy: actor(req), updatedBy: actor(req), createdAt: tuNow(), updatedAt: tuNow(),
  };
  tuDb.promos.push(promo);
  tuAudit(actor(req), 'KNOWLEDGE_GENERATED_DRAFT', promo.id, { door: gen.door, serviceId: gen.serviceId, offerId: gen.offerId, geo: gen.geo.slug, sources: gen.allSources });
  return res.status(201).json({ data: { promo, sources: gen.sources, allSources: gen.allSources, lockCheck: tkScanCopy(gen.headline + ' ' + gen.subline, gen.door) } });
});

// ------------------------------------------------- matrix inventory
router.get('/tops-updates/inventory/stats', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ data: { counts: tuDb.inventory ? tuDb.inventory.counts : null, builtAt: tuDb.inventory ? tuDb.inventory.builtAt : null, storage: 'In-memory compact records on the API (flagship serverless pattern); materialized only on the serve path — the request path never scans the full set (geo/door/layout pre-filtered windows).', partnersLive: 0, note: 'Partner-format records are ready-outbound stock. Nothing is sent or launched; partners 0.' } });
});

router.post('/tops-updates/inventory/rebuild', ...staffGate, (req, res) => {
  tuDb.inventory = tkBuildMatrix();
  tuDb.campaigns = tkBuildCampaigns(tuDb.inventory.ads);
  tuAudit(actor(req), 'INVENTORY_REBUILT', 'matrix', { total: tuDb.inventory.counts.total, campaigns: tuDb.campaigns.counts.total });
  return res.json({ data: { counts: tuDb.inventory.counts, builtAt: tuDb.inventory.builtAt, campaigns: tuDb.campaigns.counts } });
});

// ------------------------------------------------- campaigns
/** Public campaign summary: exact counts + breakdown. The full ad
 * sets stay staff-side; names/objectives/targeting are house data. */
router.get('/tops-updates/campaigns', (req, res) => {
  res.set('Cache-Control', 'no-store');
  const db = tuDb.campaigns || { campaigns: [], counts: null };
  const door = String(req.query.door || '');
  const theme = String(req.query.theme || '');
  const list = db.campaigns.filter((c) => (!door || c.door === door) && (!theme || c.theme === theme));
  const page = Math.max(1, Number(req.query.page) || 1);
  const per = Math.min(100, Math.max(1, Number(req.query.per) || 50));
  res.json({ data: { counts: db.counts, builtAt: db.builtAt, partnersLive: 0, total: list.length, page, campaigns: list.slice((page - 1) * per, page * per).map((c) => ({ id: c.id, name: c.name, door: c.door, channel: c.channel, theme: c.theme, play: c.play, objective: c.objective, status: c.status, schedule: c.schedule, placements: c.placements, targeting: c.targeting, adCount: c.adCount })) } });
});

router.get('/tops-updates/campaigns/:id', ...staffGate, (req, res) => {
  const c = (tuDb.campaigns ? tuDb.campaigns.campaigns : []).find((x) => x.id === req.params.id);
  if (!c) return res.status(404).json({ error: 'Campaign not found' });
  return res.json({ data: { campaign: c } });
});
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
    else if (body.image && typeof body.image.url === 'string' && /^https:\/\//i.test(body.image.url)) image = { url: body.image.url, alt: String(body.image.alt || headline).slice(0, 200), source: body.image.source || 'url', ...(body.image.uploadId ? { uploadId: String(body.image.uploadId) } : {}) };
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
    doors: Array.isArray(body.doors) ? body.doors.map(String).filter((d) => ['customer', 'pm', 'commercial'].includes(d)) : (existing ? (existing.doors || ['customer']) : ['customer']),
    surfaces: Array.isArray(body.surfaces) ? body.surfaces.map(String).slice(0, 50) : (existing ? existing.surfaces : []),
    excludeSurfaces: Array.isArray(body.excludeSurfaces) ? body.excludeSurfaces.map(String).slice(0, 50) : (existing ? existing.excludeSurfaces : []),
    cities: Array.isArray(body.cities) ? body.cities.map(String).filter((c) => TU_ALL_CITIES.some((x) => x.name === c || x.slug === c)).slice(0, 104) : (existing ? (existing.cities || []) : []),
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
  const wantedStatus = STATUSES.includes(body.status) ? body.status : 'active';
  if (wantedStatus === 'active') { const g = uploadGuard(cleaned.value); if (g) return res.status(400).json({ error: g }); }
  const promo = {
    id: tuId(), key: 'tu-' + tuId().slice(1, 9),
    ...cleaned.value,
    status: wantedStatus,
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
  if (!STATUSES.includes(status)) return res.status(400).json({ error: 'status must be active|paused|archived|draft' });
  if (status === 'active') { const g = uploadGuard(promo); if (g) return res.status(400).json({ error: g }); }
  const prev = promo.status;
  promo.status = status; promo.updatedBy = actor(req); promo.updatedAt = tuNow();
  tuAudit(actor(req), 'PROMO_STATUS_CHANGED', promo.id, { previousStatus: prev, newStatus: status });
  return res.json({ data: { promo } });
});

export default router;
