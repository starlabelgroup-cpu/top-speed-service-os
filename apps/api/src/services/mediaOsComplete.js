// Top Speed Media OS — PT-861 (APR-20261228-021 core, APR-20261228-023
// COMPLETE upgrade, APR-20261228-028 deployment onto the Service OS ahead of
// the PT-776 queue, Ramone's order 2026-12-28).
// Pepper-authored port of the standalone package (~/workspace/top-speed-media-os)
// following the PT-855 / PT-848 merge pattern: same domain logic and
// governance, with the OS in-memory working store + appendEvent write-through
// replacing the standalone SQLite file, and the OS session replacing the
// labelled local header scaffold. External providers (Google Ad Manager,
// External Providers A/B/C) stay NOT_CONFIGURED — never faked. Billing rule
// (blueprint): spend and revenue accrue ONLY on verified, deduplicated events.
import { randomUUID } from 'node:crypto';
import { appendEvent } from '../data/store.js';

const now = () => new Date().toISOString();
const uid = () => randomUUID();
const log = (kind, payload) => { try { appendEvent('media-os', kind, payload); } catch { /* write-through is best-effort */ } };

// ------------------------------------------------------------ working store
const S = {
  assets: [], channels: [], playlists: [], playlistItems: [],
  publishers: [], sites: [], placements: [], advertisers: [],
  campaigns: [], creatives: [], adEvents: [], revenue: [],
  screens: [], distributionJobs: [], rights: [],
  brands: [], content: [], corrections: [], distributions: [],
  publications: [], creators: [], newsletters: [], audit: [],
  contentSeq: 1, autoSeq: 1,
};
const autoId = () => S.autoSeq++;

// ------------------------------------------------------------ media registry
function nextMediaId() { return 'FLY-VID-' + String(S.assets.length + 1).padStart(6, '0'); }
export function createAsset(a) {
  const id = nextMediaId();
  const row = {
    id, title: a.title, asset_type: a.assetType || 'Video', channel: a.channel || null,
    distribution: a.distribution || 'Super Fly Stream', advertising: a.advertising || 'Not eligible',
    permissions: a.permissions || 'Approved Destinations', owner: a.owner || 'Top Speed Appliance',
    duration_seconds: a.durationSeconds || 0, status: a.status || 'READY',
    provider: a.provider || 'fly-video', provider_ref: a.providerRef || null, created_at: now(),
  };
  S.assets.push(row);
  S.rights.push({
    id: uid(), asset_id: id, owner: row.owner, license_scope: a.licenseScope || 'Owned — all Top Speed destinations',
    expires_at: a.rightsExpiresAt || null, geography: a.geography || 'Worldwide',
    music_rights: a.musicRights || 'Original / licensed production audio', takedown: 0, history_json: '[]', created_at: now(),
  });
  log('asset.created', { id });
  return row;
}
export function getAsset(id) { return S.assets.find((x) => x.id === id) || null; }
export function listAssets() { return [...S.assets].sort((a, b) => (a.id < b.id ? -1 : 1)); }
export function searchAssets(q) {
  const needle = String(q || '').toLowerCase();
  return listAssets().filter((a) => a.title.toLowerCase().includes(needle) || String(a.channel || '').toLowerCase().includes(needle));
}
export function takedownAsset(id, reason) {
  const a = getAsset(id);
  if (!a) return null;
  a.status = 'TAKEN_DOWN';
  const r = S.rights.find((x) => x.asset_id === id);
  if (r) {
    const hist = JSON.parse(r.history_json || '[]');
    hist.push({ action: 'takedown', reason: reason || null, at: now() });
    r.takedown = 1; r.history_json = JSON.stringify(hist);
  }
  log('asset.takedown', { id, reason: reason || null });
  return a;
}

// ------------------------------------------------------------ channels + playlists
export function createChannel(c) {
  const row = { id: uid(), name: c.name, slug: c.slug, about: c.about || null, status: 'ACTIVE', created_at: now() };
  S.channels.push(row); return row;
}
export function listChannels() { return [...S.channels].sort((a, b) => (a.name < b.name ? -1 : 1)); }
export function createPlaylist(p) {
  const row = { id: uid(), channel_id: p.channelId || null, name: p.name, created_at: now() };
  S.playlists.push(row); return row;
}
export function listPlaylists() {
  return S.playlists.map((pl) => ({ ...pl, items: S.playlistItems.filter((i) => i.playlist_id === pl.id).sort((a, b) => a.position - b.position).map((i) => ({ asset_id: i.asset_id, position: i.position })) }));
}
export function addPlaylistItem(playlistId, assetId) {
  const pos = S.playlistItems.filter((i) => i.playlist_id === playlistId).reduce((m, i) => Math.max(m, i.position), 0) + 1;
  const existing = S.playlistItems.find((i) => i.playlist_id === playlistId && i.asset_id === assetId);
  if (existing) existing.position = pos; else S.playlistItems.push({ playlist_id: playlistId, asset_id: assetId, position: pos });
  return { playlistId, assetId, position: pos };
}

// ------------------------------------------------------------ publishers + sites + placements
export function createPublisher(p) {
  const row = { id: uid(), org_name: p.orgName, contact_email: p.contactEmail || null, status: 'PENDING', revenue_share_bps: p.revenueShareBps || 5000, created_at: now() };
  S.publishers.push(row); return row;
}
export function listPublishers() { return [...S.publishers]; }
export function getPublisher(id) { return S.publishers.find((x) => x.id === id) || null; }
export function createSite(publisherId, domain) {
  const row = { id: uid(), publisher_id: publisherId, domain, verification_token: 'fly-verify-' + randomUUID().slice(0, 8), verified: 0, created_at: now() };
  S.sites.push(row); return row;
}
export function verifySite(siteId, presentedToken) {
  const s = S.sites.find((x) => x.id === siteId);
  if (!s) return { error: 'not_found' };
  if (s.verification_token !== presentedToken) return { error: 'token_mismatch' };
  s.verified = 1;
  const pub = getPublisher(s.publisher_id);
  if (pub && pub.status === 'PENDING') pub.status = 'VERIFIED';
  return { site: s };
}
export function listSites() { return [...S.sites]; }
export function getSite(id) { return S.sites.find((x) => x.id === id) || null; }
export function createPlacement(p) {
  const row = { id: uid(), site_id: p.siteId || null, name: p.name, format: p.format || 'preroll', status: 'ACTIVE', created_at: now() };
  S.placements.push(row); return row;
}
export function listPlacements() { return [...S.placements]; }
export function getPlacement(id) { return S.placements.find((x) => x.id === id) || null; }
export function getPlacementByName(name) { return S.placements.find((x) => x.name === name) || null; }

// ------------------------------------------------------------ advertisers + campaigns + creatives
export function createAdvertiser(a) {
  const row = { id: uid(), org_name: a.orgName, contact_email: a.contactEmail || null, status: 'ACTIVE', created_at: now() };
  S.advertisers.push(row); return row;
}
export function listAdvertisers() { return [...S.advertisers]; }
export function createCampaign(c) {
  const row = {
    id: uid(), advertiser_id: c.advertiserId, name: c.name, objective: c.objective || null,
    budget_cents: c.budgetCents || 0, spent_cents: 0, cost_per_impression_cents: c.costPerImpressionCents || 3,
    frequency_cap_per_hour: c.frequencyCapPerHour || 3, starts_at: c.startsAt || null, ends_at: c.endsAt || null,
    status: 'DRAFT', targeting_json: JSON.stringify(c.targeting || {}), created_at: now(),
  };
  S.campaigns.push(row); return row;
}
export function getCampaign(id) { return S.campaigns.find((x) => x.id === id) || null; }
export function listCampaigns() { return [...S.campaigns]; }
export function setCampaignStatus(id, status) { const c = getCampaign(id); if (c) c.status = status; return c; }
export function createCreative(c) {
  const row = {
    id: uid(), campaign_id: c.campaignId, title: c.title, media_asset_id: c.mediaAssetId || null,
    vast_url: c.vastUrl || null, duration_sec: c.durationSec || 0, landing_url: c.landingUrl || null,
    review_status: 'PENDING', created_at: now(),
  };
  S.creatives.push(row); return row;
}
export function reviewCreative(id, decision) { const cr = S.creatives.find((x) => x.id === id); if (cr) cr.review_status = decision; return cr || null; }
export function listCreatives(campaignId) { return campaignId ? S.creatives.filter((x) => x.campaign_id === campaignId) : [...S.creatives]; }
export function approvedCreativeFor(campaignId) { return S.creatives.find((x) => x.campaign_id === campaignId && x.review_status === 'APPROVED') || null; }

// ------------------------------------------------------------ ad events + revenue
export function recordAdEvent(e) {
  const existing = S.adEvents.find((x) => x.event_id === e.eventId);
  if (existing) return { deduplicated: true, flagged: existing.flagged };
  let flagged = null;
  if (e.viewerKey) {
    const cutoff = Date.now() - 60_000;
    const recent = S.adEvents.filter((x) => x.viewer_key === e.viewerKey && new Date(x.created_at).getTime() >= cutoff).length;
    if (recent >= 60) flagged = 'VELOCITY';
  }
  S.adEvents.push({
    id: uid(), event_id: e.eventId, type: e.type, placement_id: e.placementId || null,
    campaign_id: e.campaignId || null, creative_id: e.creativeId || null, viewer_key: e.viewerKey || null,
    verified: e.verified ? 1 : 0, flagged, created_at: now(),
  });
  return { deduplicated: false, flagged };
}
export function impressionsLastHour(campaignId, viewerKey) {
  const cutoff = Date.now() - 3_600_000;
  return S.adEvents.filter((x) => x.campaign_id === campaignId && x.viewer_key === viewerKey && x.type === 'impression' && new Date(x.created_at).getTime() >= cutoff).length;
}
export function accrueVerifiedImpression(campaign, placement) {
  const cost = campaign.cost_per_impression_cents;
  campaign.spent_cents += cost;
  let publisherId = null; let share = 0;
  if (placement && placement.site_id) {
    const site = getSite(placement.site_id);
    if (site) {
      const pub = getPublisher(site.publisher_id);
      if (pub) { publisherId = pub.id; share = Math.floor(cost * (pub.revenue_share_bps / 10000)); }
    }
  }
  const t = now();
  for (const [kind, amount] of [['SPEND', cost], ['PUBLISHER_SHARE', share], ['PLATFORM_NET', cost - share]]) {
    S.revenue.push({ id: uid(), campaign_id: campaign.id, publisher_id: publisherId, kind, amount_cents: amount, event_ref: null, reconciled: 1, created_at: t });
  }
  log('ad.accrual', { campaignId: campaign.id, costCents: cost, publisherShareCents: share });
  return { costCents: cost, publisherShareCents: share, platformNetCents: cost - share };
}
export function revenueSummary() {
  const out = { SPEND: 0, PUBLISHER_SHARE: 0, PLATFORM_NET: 0 };
  for (const r of S.revenue) out[r.kind] = (out[r.kind] || 0) + r.amount_cents;
  return out;
}
export function publisherRevenue(publisherId) {
  return S.revenue.filter((r) => r.publisher_id === publisherId && r.kind === 'PUBLISHER_SHARE').reduce((s, r) => s + r.amount_cents, 0);
}
export function createScreen(s) {
  const row = { id: uid(), name: s.name, location: s.location || null, playlist_id: s.playlistId || null, status: 'ACTIVE', created_at: now() };
  S.screens.push(row); return row;
}
export function listScreens() { return [...S.screens]; }
export function createDistributionJob(assetId, destination) {
  const row = { id: uid(), asset_id: assetId, destination, status: 'QUEUED', created_at: now() };
  S.distributionJobs.push(row); log('distribution.queued', { assetId, destination }); return row;
}
export function analyticsSummary() {
  const events = {};
  for (const e of S.adEvents) events[e.type] = (events[e.type] || 0) + 1;
  return {
    assets: S.assets.length, channels: S.channels.length, campaigns: S.campaigns.length,
    activeCampaigns: S.campaigns.filter((c) => c.status === 'ACTIVE').length,
    publishers: S.publishers.length, placements: S.placements.length,
    events, flaggedEvents: S.adEvents.filter((e) => e.flagged).length, revenue: revenueSummary(),
  };
}

// ------------------------------------------------------------ provider gateway + ad decision
const PROVIDERS = [
  { id: 'external-provider-a', name: 'External Provider A', kind: 'video-demand', status: 'NOT_CONFIGURED' },
  { id: 'external-provider-b', name: 'External Provider B', kind: 'video-demand', status: 'NOT_CONFIGURED' },
  { id: 'external-provider-c', name: 'External Provider C', kind: 'video-demand', status: 'NOT_CONFIGURED' },
  { id: 'google-ad-manager', name: 'Google Ad Manager', kind: 'ad-server', status: 'NOT_CONFIGURED' },
  { id: 'house', name: 'Top Speed House Demand (direct-sold)', kind: 'direct', status: 'ACTIVE' },
];
export function providerStatuses() { return PROVIDERS; }
function externalDemand() {
  const configured = PROVIDERS.filter((p) => p.status === 'ACTIVE' && p.kind !== 'direct');
  if (!configured.length) return { fill: null, note: 'No external provider is configured (all NOT_CONFIGURED); house demand only.' };
  return { fill: null, note: 'External providers configured but returned no demand.' };
}
export function resolvePlacement(idOrName) { return getPlacement(idOrName) || getPlacementByName(idOrName); }
function campaignEligible(c, ctx, nowIso) {
  if (c.status !== 'ACTIVE') return 'campaign not ACTIVE (' + c.status + ')';
  if (c.starts_at && nowIso < c.starts_at) return 'campaign not started';
  if (c.ends_at && nowIso > c.ends_at) return 'campaign ended';
  if (c.spent_cents >= c.budget_cents) return 'budget exhausted';
  let targeting = {};
  try { targeting = JSON.parse(c.targeting_json || '{}'); } catch { targeting = {}; }
  if (targeting.consentRequired && !ctx.consent) return 'consent required and not granted';
  if (Array.isArray(targeting.channels) && targeting.channels.length && ctx.channel && !targeting.channels.includes(ctx.channel)) return 'channel not targeted';
  if (ctx.viewerKey && impressionsLastHour(c.id, ctx.viewerKey) >= c.frequency_cap_per_hour) return 'frequency cap reached for this viewer';
  if (!approvedCreativeFor(c.id)) return 'no APPROVED creative';
  return null;
}
export function adDecision(input) {
  const ctx = { viewerKey: input.viewerKey || null, consent: Boolean(input.consent), channel: input.channel || null };
  const placement = resolvePlacement(input.placementId || '');
  if (!placement) return { decision: 'NO_FILL', reason: 'placement not found', placementId: input.placementId || null };
  if (placement.status !== 'ACTIVE') return { decision: 'NO_FILL', reason: 'placement not ACTIVE', placement: placement.name };
  if (placement.site_id) {
    const site = getSite(placement.site_id);
    if (!site || !site.verified) return { decision: 'NO_FILL', reason: 'publisher site not verified', placement: placement.name };
    const pub = getPublisher(site.publisher_id);
    if (pub && pub.status === 'SUSPENDED') return { decision: 'NO_FILL', reason: 'publisher suspended', placement: placement.name };
  }
  const nowIso = now();
  const rejected = [];
  for (const c of listCampaigns()) {
    const why = campaignEligible(c, ctx, nowIso);
    if (why) { rejected.push({ campaign: c.name, reason: why }); continue; }
    const creative = approvedCreativeFor(c.id);
    return {
      decision: 'FILL', labelled: 'Advertisement', placement: placement.name, format: placement.format,
      campaign: { id: c.id, name: c.name },
      creative: { id: creative.id, title: creative.title, mediaAssetId: creative.media_asset_id, vastUrl: creative.vast_url, durationSec: creative.duration_sec, landingUrl: creative.landing_url },
      tracking: { endpoint: '/api/v1/media-os-complete/pulse/track', events: ['impression', 'start', 'quartile1', 'midpoint', 'quartile3', 'complete', 'click', 'error'], note: 'Send each event with a unique eventId; duplicates are deduplicated and unverified events never bill.' },
      demand: 'house',
    };
  }
  const ext = externalDemand();
  return { decision: 'NO_FILL', reason: 'no eligible house campaign', rejected, external: ext.note, placement: placement.name };
}
export function playerConfig(videoId) {
  const asset = videoId ? getAsset(videoId) : null;
  return {
    player: 'SuperFlyPlayer', videoId: videoId || null,
    asset: asset ? { id: asset.id, title: asset.title, status: asset.status, durationSeconds: asset.duration_seconds } : null,
    advertising: { manager: 'PulseAdManager', placementId: 'appliance-video-preroll', serverEndpoint: '/api/v1/media-os-complete/pulse/request' },
    autoplay: false, controls: true, streamEndpoint: '/api/v1/media-os-complete/stream',
  };
}
export function streamDescriptor(channelSlug) {
  const channels = listChannels();
  const playlists = listPlaylists().map((pl) => ({
    ...pl,
    items: pl.items.map((it) => {
      const a = getAsset(it.asset_id);
      return a && a.status !== 'TAKEN_DOWN' ? { assetId: a.id, title: a.title, durationSeconds: a.duration_seconds, position: it.position } : null;
    }).filter(Boolean),
  }));
  return { service: 'Super Fly Stream', channels: channelSlug ? channels.filter((c) => c.slug === channelSlug) : channels, playlists, note: 'Taken-down assets are excluded from the stream by the Rights engine.' };
}

// ------------------------------------------------------------ COMPLETE upgrade layer (PT-861 v2)
export function audit(actor, action, entity, detail) {
  S.audit.unshift({ id: autoId(), actor: actor || 'staff', action, entity: entity || null, detail: detail ? JSON.stringify(detail) : null, created_at: now() });
}
export function listAudit(limit = 50) { return S.audit.slice(0, limit); }

export function upsertBrand(b) {
  if (!S.brands.find((x) => x.key === b.key)) {
    S.brands.push({ key: b.key, name: b.name, tagline: b.tagline || null, summary: b.summary || null, cta_label: b.ctaLabel || null, division: b.division || null, distribution_enabled: b.distributionEnabled ? 1 : 0, status: 'ACTIVE', created_at: now() });
  }
  return getBrand(b.key);
}
export function getBrand(key) { return S.brands.find((x) => x.key === key) || null; }
export function listBrands() { return [...S.brands].sort((a, b) => (a.key < b.key ? -1 : 1)); }
export function setBrandDistribution(key, enabled) { const b = getBrand(key); if (b) b.distribution_enabled = enabled ? 1 : 0; return b; }

export const CONTENT_TYPES = ['NEWS', 'ARTICLE', 'SNIPPET', 'VIDEO_SCRIPT', 'CLIP', 'AUDIO', 'SOCIAL', 'PRINT', 'PRESS_RELEASE', 'COMMERCE_CARD'];
export function createContent(input) {
  const id = 'FLY-CNT-' + String(S.contentSeq++).padStart(6, '0');
  const row = {
    id, type: input.type, title: input.title, slug: input.slug || null, summary: input.summary || null,
    body: input.body || null, author: input.author, brand_keys: input.brandKeys || [],
    sponsored: input.sponsored ? 1 : 0, disclosure: input.disclosure || null,
    rights_status: input.rightsStatus || 'UNKNOWN', source_id: input.sourceId || null,
    version: 1, status: 'DRAFT', editor_name: null, approved_by: null, checklist: null,
    created_at: now(), approved_at: null, published_at: null,
  };
  S.content.push(row); return row;
}
export function getContent(id) { return S.content.find((x) => x.id === id) || null; }
export function listContent(filter = {}) {
  let rows = [...S.content].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  if (filter.status) rows = rows.filter((x) => x.status === filter.status);
  return rows.slice(0, filter.limit || 100);
}
export function setContentStatus(id, status, extra = {}) {
  const row = getContent(id); if (!row) return null;
  row.status = status; Object.assign(row, extra); return row;
}
export function addCorrection(contentId, note) {
  const row = { id: autoId(), content_id: contentId, note, created_at: now() };
  S.corrections.push(row);
  const item = getContent(contentId); if (item) item.version += 1;
  return { id: row.id, contentId, note };
}
export function listCorrections(contentId) { return S.corrections.filter((x) => x.content_id === contentId); }
export function queueDistribution(contentId, brandKey, idempotencyKey) {
  const existing = S.distributions.find((x) => x.idempotency_key === idempotencyKey);
  if (existing) return { record: existing, duplicate: true };
  const row = { id: autoId(), content_id: contentId, brand_key: brandKey, idempotency_key: idempotencyKey, status: 'QUEUED', receipt: null, created_at: now() };
  S.distributions.push(row); return { record: row, duplicate: false };
}
export function completeDistribution(id, receipt) {
  const row = S.distributions.find((x) => x.id === id); if (row) { row.status = 'DELIVERED'; row.receipt = receipt; } return row;
}
export function listDistributions(contentId) { return S.distributions.filter((x) => x.content_id === contentId); }
export function createPublication(input) {
  const row = { id: autoId(), brand_key: input.brandKey, name: input.name, format: input.format || 'digital', status: 'ACTIVE', created_at: now() };
  S.publications.push(row); return row;
}
export function listPublications() { return [...S.publications]; }
export function createCreator(input) {
  const row = { id: autoId(), name: input.name, contact_email: input.contactEmail || null, status: input.status || 'APPLIED', created_at: now() };
  S.creators.push(row); return row;
}
export function listCreators() { return [...S.creators]; }
export function setCreatorStatus(id, status) { const c = S.creators.find((x) => x.id === id); if (c) c.status = status; return c || null; }
export function createNewsletter(input) {
  const row = { id: autoId(), brand_key: input.brandKey, name: input.name, cadence: input.cadence || null, sponsor: input.sponsor || null, status: 'ACTIVE', created_at: now() };
  S.newsletters.push(row); return row;
}
export function listNewsletters() { return [...S.newsletters]; }

// ------------------------------------------------------------ upgrade engines
const STANDARD_CTAS = ['Read More', 'Explore More', 'Watch Now', 'Listen Now', 'Discover Local', 'Book a Service', 'Explore Products', 'Find a Business', 'Subscribe', 'Advertise With Us', 'Become a Publisher', 'Become a Creator'];
const CHECKLIST_FLAGS = ['sourcesRecorded', 'claimsVerified', 'rightsCleared', 'sponsorDisclosureOk', 'brandSuitabilityOk'];
export function approveContent(content, input) {
  const checklist = input.checklist || {};
  for (const flag of CHECKLIST_FLAGS) {
    if (checklist[flag] !== true) return { ok: false, code: 409, error: 'checklist incomplete: ' + flag };
  }
  if (!input.approvedBy) return { ok: false, code: 400, error: 'approvedBy (named editor) is required' };
  if (content.type === 'NEWS') {
    if (!checklist.sourcesRecorded) return { ok: false, code: 422, error: 'NEWS requires recorded sources' };
    if (String(input.approvedBy).toLowerCase() === String(content.author).toLowerCase()) {
      return { ok: false, code: 403, error: 'NEWS approver must differ from the author (separation of duties)' };
    }
  }
  if (content.sponsored && !content.disclosure) return { ok: false, code: 422, error: 'sponsored content requires a disclosure before approval' };
  if (content.rights_status !== 'CLEARED') return { ok: false, code: 422, error: 'rights are not CLEARED — approval blocked (blueprint s.23)' };
  return { ok: true };
}
export function distributeContent(content, targets, actor) {
  if (!['APPROVED', 'SCHEDULED', 'PUBLISHED'].includes(content.status)) {
    return { ok: false, code: 409, error: 'only APPROVED content can be distributed (status: ' + content.status + ')' };
  }
  if (content.rights_status !== 'CLEARED') return { ok: false, code: 422, error: 'rights are not CLEARED — distribution blocked (blueprint s.23)' };
  const results = [];
  for (const brandKey of targets || []) {
    const brand = getBrand(brandKey);
    if (!brand) { results.push({ brandKey, ok: false, error: 'unknown brand' }); continue; }
    if (!brand.distribution_enabled) { results.push({ brandKey, ok: false, error: 'distribution is not enabled for this brand — no automatic distribution to unrelated brands' }); continue; }
    const idem = content.id + ':' + brandKey;
    const { record, duplicate } = queueDistribution(content.id, brandKey, idem);
    if (!duplicate) completeDistribution(record.id, 'DELIVERED via Media OS syndication (local receipt; production destination adapters NOT_CONFIGURED)');
    results.push({ brandKey, ok: true, duplicate, distributionId: record.id, status: 'DELIVERED' });
  }
  audit(actor, 'content.distribute', content.id, { results });
  return { ok: true, results };
}
function feedCard(content, brand) {
  return {
    contentId: content.id, brandId: brand ? brand.key : null, title: content.title,
    eyebrow: brand ? brand.name : null, summary: content.summary || null, imageAsset: null, destinationUrl: null,
    ctaLabel: brand && STANDARD_CTAS.includes(brand.cta_label) ? brand.cta_label : 'Read More',
    campaignId: content.sponsored ? content.id : null, disclosure: content.sponsored ? content.disclosure : null,
    publishWindow: content.published_at || content.approved_at || null, rightsReference: content.rights_status,
    analyticsTags: ['brand:' + (brand ? brand.key : 'none'), 'type:' + content.type],
  };
}
export function brandFeed(brandKey) {
  const brand = getBrand(brandKey);
  if (!brand) return { ok: false, code: 404, error: 'unknown brand' };
  const items = listContent({ status: 'PUBLISHED', limit: 200 }).filter((c) => (c.brand_keys || []).includes(brandKey));
  return { ok: true, brand: { key: brand.key, name: brand.name, tagline: brand.tagline }, cards: items.map((c) => feedCard(c, brand)) };
}
export function kpis() {
  const all = listContent({ limit: 1000 });
  const byStatus = {}; const byType = {};
  for (const c of all) { byStatus[c.status] = (byStatus[c.status] || 0) + 1; byType[c.type] = (byType[c.type] || 0) + 1; }
  return {
    brands: listBrands().length,
    brandsDistributionEnabled: listBrands().filter((b) => b.distribution_enabled).length,
    content: { total: all.length, byStatus, byType },
    syndication: { deliveries: S.distributions.length },
    editorial: { corrections: S.corrections.length },
    publications: S.publications.length, creators: S.creators.length, newsletters: S.newsletters.length,
    auditEvents: S.audit.length,
    note: 'Audience and watch-time KPIs arrive with production analytics adapters (NOT_CONFIGURED); counts above are registry facts, never estimates.',
  };
}
export const DIVISIONS = ['Media & Broadcasting', 'News & Journalism', 'Publishing & Publications', 'Content & Creative Production', 'Advertising & Monetization', 'Distribution & Syndication', 'Publisher and Creator Network', 'Media Intelligence', 'Content Commerce'];
export const PRODUCTS = ['Media OS', 'Content OS', 'News OS', 'Publishing OS', 'Video OS', 'Audio OS', 'Creator OS', 'Publisher OS', 'Advertising OS', 'Distribution OS', 'Intelligence OS', 'Commerce OS'];

// ------------------------------------------------------------ seed (idempotent)
const BRAND_SEED = [
  { key: 'top-speed-media', name: 'Top Speed Media', tagline: 'The parent media identity.', summary: 'Parent media company for the Top Speed media network.', ctaLabel: 'Explore More', division: 'Media & Broadcasting', distributionEnabled: true },
  { key: 'top-speed-service-os', name: 'Top Speed Service OS', tagline: 'Your Business. One Connected Operating System.', summary: 'Manage customers, bookings, communications, marketing and operations through a connected service-business platform.', ctaLabel: 'Explore More', division: 'Media & Broadcasting', distributionEnabled: true },
  { key: 'top-speed-appliance', name: 'Top Speed Appliance', tagline: 'Fast. Local. Trusted.', summary: 'Appliance repair and maintenance information for South Florida homes and businesses.', ctaLabel: 'Book a Service', division: 'News & Journalism', distributionEnabled: true },
  { key: 'top-speed-news', name: 'Top Speed News', tagline: 'The Stories Behind Business and Innovation.', summary: 'Business developments, technology, entrepreneurship, local communities and industry insights.', ctaLabel: 'Read More', division: 'News & Journalism', distributionEnabled: true },
  { key: 'top-speed-publishing', name: 'Top Speed Publishing / SpeedPress', tagline: 'Ideas Worth Publishing.', summary: 'Digital publications, practical guides, business reports, magazines and industry resources.', ctaLabel: 'Read More', division: 'Publishing & Publications', distributionEnabled: true },
  { key: 'super-fly-stream', name: 'Super Fly Stream', tagline: 'Watch. Learn. Discover.', summary: 'A video destination for original programming, educational videos, interviews and approved partner content.', ctaLabel: 'Watch Now', division: 'Media & Broadcasting', distributionEnabled: true },
  { key: 'pulse-stream', name: 'Pulse Stream', tagline: 'Streaming Meets Advertising Intelligence.', summary: 'An advertising technology and monetization experience for approved publishers and advertisers.', ctaLabel: 'Advertise With Us', division: 'Advertising & Monetization', distributionEnabled: true },
  { key: 'top-speed-connect', name: 'Top Speed Connect', tagline: 'Connect Businesses With Communities.', summary: 'Local business promotions, community campaigns, physical placements and digital experiences.', ctaLabel: 'Find a Business', division: 'Content Commerce', distributionEnabled: true },
  { key: 'freshroute', name: 'FreshRoute / FreshBox', tagline: 'Fresh Products. Connected Communities.', summary: 'Tropical fruits, fresh produce, mobile retail, product discoveries and smarter distribution.', ctaLabel: 'Explore Products', division: 'Content Commerce', distributionEnabled: false },
  { key: 'linkai', name: 'LinkAI', tagline: 'Smarter Discovery Starts Here.', summary: 'AI-powered discovery for products, services, businesses, deals and local commerce.', ctaLabel: 'Explore More', division: 'Media Intelligence', distributionEnabled: false },
  { key: 'nearby-local', name: 'Nearby Local', tagline: 'Everything Local. Connected.', summary: 'Local businesses, services, shopping, events and useful community resources.', ctaLabel: 'Discover Local', division: 'Distribution & Syndication', distributionEnabled: false },
  { key: 'salonexpress', name: 'SalonExpress', tagline: 'Discover Your Style. Connect With Your Stylist.', summary: 'Beauty trends, salon services, stylist discovery and appointment booking.', ctaLabel: 'Explore More', division: 'Content & Creative Production', distributionEnabled: false },
];
let seeded = false;
export function seedMediaOs() {
  if (seeded || S.channels.length) { seeded = true; return; }
  seeded = true;
  const academy = createChannel({ name: 'Appliance Repair Academy', slug: 'appliance-repair-academy', about: 'Repair demonstrations, maintenance tutorials and educational programming.' });
  createChannel({ name: 'Top Speed Appliance TV', slug: 'top-speed-appliance-tv', about: 'The main Top Speed channel — promos, shows and service know-how.' });
  createChannel({ name: 'Super Fly Local', slug: 'super-fly-local', about: 'South Florida local business and service-area programming.' });
  createChannel({ name: 'Super Fly Business', slug: 'super-fly-business', about: 'Commercial appliance service programming.' });
  // All sixteen films registered in the Super Fly Video registry: the seven
  // originals plus the nine PT-860 films launched 2026-12-28.
  const films = [
    ['Super Fly Ident', 'ident.mp4'], ['Break Bumper', 'break.mp4'],
    ['Fly Home: Appliance Care Basics', 'care-basics.mp4'], ['Good Morning Top Speed', 'morning.mp4'],
    ['Top Speed Service Show', 'service-show.mp4'], ['Fly Home: Refrigerator & Ice Maker', 'fridge-ice.mp4'],
    ['Fly Home: Washer & Dryer', 'washer-dryer.mp4'],
    ['Top Speed Anthem', 'promo-anthem.mp4'], ['65 Cities. One Top Speed.', 'service-area.mp4'],
    ['Demo: Fridge Not Cooling', 'demo-fridge.mp4'], ['Tutorial: Appliance Care', 'tutorial-care.mp4'],
    ['Education: How Pricing Works', 'edu-pricing.mp4'], ['Before & After', 'before-after.mp4'],
    ['Meet the Team', 'meet-the-team.mp4'], ['Product Demo', 'product-demo.mp4'],
    ['Top Speed Commercial', 'commercial.mp4'],
  ];
  const playlist = createPlaylist({ channelId: academy.id, name: 'Fly TV One — 24h Rundown (registered films)' });
  for (const [title, ref] of films) {
    const a = createAsset({ title, channel: 'Appliance Repair Academy', distribution: 'Super Fly Stream', providerRef: ref });
    addPlaylistItem(playlist.id, a.id);
  }
  const pub = createPublisher({ orgName: 'Top Speed Appliance', contactEmail: 'service@topspeedappliance.net', revenueShareBps: 5000 });
  const site = createSite(pub.id, 'topspeedserviceos.com');
  verifySite(site.id, site.verification_token);
  createPlacement({ siteId: site.id, name: 'appliance-video-preroll', format: 'preroll' });
  const adv = createAdvertiser({ orgName: 'Top Speed Appliance', contactEmail: 'service@topspeedappliance.net' });
  const camp = createCampaign({ advertiserId: adv.id, name: 'Top Speed House — Always On', objective: 'Service bookings', budgetCents: 100000, costPerImpressionCents: 3, frequencyCapPerHour: 3, targeting: { consentRequired: false } });
  const creative = createCreative({ campaignId: camp.id, title: 'Top Speed — $90 Diagnostic Special', durationSec: 12, landingUrl: 'https://topspeedserviceos.com/book' });
  reviewCreative(creative.id, 'APPROVED');
  setCampaignStatus(camp.id, 'ACTIVE');
  createScreen({ name: 'Flagship Homepage Screen', location: 'topspeedserviceos.com homepage, under the Engage Overdrive TV logo', playlistId: playlist.id });
  for (const b of BRAND_SEED) upsertBrand(b);
  createPublication({ brandKey: 'top-speed-publishing', name: 'SpeedPress', format: 'digital' });
  createCreator({ name: 'Top Speed Appliance (house)', contactEmail: 'service@topspeedappliance.net', status: 'APPROVED' });
  createNewsletter({ brandKey: 'top-speed-appliance', name: 'Top Speed Insider', cadence: 'weekly' });
  createContent({ type: 'ARTICLE', title: 'Five Appliance Maintenance Habits', slug: 'five-appliance-maintenance-habits', summary: 'Practical homeowner education.', body: 'Draft content here.', author: 'Pepper (house)', brandKeys: ['top-speed-appliance'], rightsStatus: 'CLEARED' });
  log('seeded', { films: films.length, brands: BRAND_SEED.length });
}
seedMediaOs();
