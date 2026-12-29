/**
 * Media OS — routes (PT-861 production merge: core APR-20261228-021,
 * COMPLETE upgrade APR-20261228-023, deployment APR-20261228-028 — ahead of
 * the PT-776 queue on Ramone's order). See services/mediaOs.js for
 * provenance. Mounts at the shared /api/v1 prefix, so auth is PER-ROUTE
 * only, never router-wide. Every route lives under /media-os-complete/*.
 *
 * Public: GET /media-os/health — provider/summary status only.
 * Staff:  the full media registry, channels/playlists, distribution,
 *         screens, Super Fly player/stream descriptors, Pulse ad
 *         decisioning + tracking, the ad server (campaigns, creatives,
 *         placements), publishers/advertisers, and the COMPLETE layer:
 *         brands, content lifecycle, publications, creators, newsletters,
 *         brand feeds, KPIs, audit and the platform overview.
 * Identity comes from the OS session (req.user); the audit actor is the
 * session email. External providers stay NOT_CONFIGURED — reported, never
 * faked.
 */
import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import * as M from '../services/mediaOsComplete.js';

const router = Router();
const staffOnly = [authenticate, requireRole(STAFF_ROLES)];
const ok = (res, data, code = 200) => res.status(code).json({ data });
const err = (res, code, message) => res.status(code).json({ error: message });
const actor = (req) => (req.user && (req.user.email || req.user.id)) || 'staff';

router.get('/media-os-complete/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'top-speed-media-os',
    division: 'Media OS — Super Fly Stream · Fly Video · Pulse Stream · Top Speed Ad Server',
    parent: 'Top Speed Service OS',
    providers: M.providerStatuses(),
    summary: M.analyticsSummary(),
    identity: 'OS session (authenticate + STAFF_ROLES)',
  });
});

// ------------------------------------------------------------ media registry
router.get('/media-os-complete/assets', ...staffOnly, (req, res) => ok(res, M.listAssets()));
router.post('/media-os-complete/assets', ...staffOnly, (req, res) => {
  const { title } = req.body || {};
  if (!title || typeof title !== 'string') return err(res, 400, 'title is required');
  ok(res, M.createAsset(req.body), 201);
});
router.get('/media-os-complete/videos', ...staffOnly, (req, res) => ok(res, M.listAssets().filter((a) => a.asset_type === 'Video')));
router.get('/media-os-complete/assets/:id', ...staffOnly, (req, res) => {
  const a = M.getAsset(req.params.id);
  return a ? ok(res, a) : err(res, 404, 'asset not found');
});
router.post('/media-os-complete/assets/:id/takedown', ...staffOnly, (req, res) => {
  const a = M.takedownAsset(req.params.id, (req.body || {}).reason);
  return a ? ok(res, a) : err(res, 404, 'asset not found');
});
router.get('/media-os-complete/search', ...staffOnly, (req, res) => ok(res, M.searchAssets(req.query.q || '')));

// ------------------------------------------------------------ channels + playlists
router.get('/media-os-complete/channels', ...staffOnly, (req, res) => ok(res, M.listChannels()));
router.post('/media-os-complete/channels', ...staffOnly, (req, res) => {
  const { name, slug } = req.body || {};
  if (!name || !slug) return err(res, 400, 'name and slug are required');
  ok(res, M.createChannel(req.body), 201);
});
router.get('/media-os-complete/playlists', ...staffOnly, (req, res) => ok(res, M.listPlaylists()));
router.post('/media-os-complete/playlists', ...staffOnly, (req, res) => {
  const { name } = req.body || {};
  if (!name) return err(res, 400, 'name is required');
  ok(res, M.createPlaylist(req.body), 201);
});
router.post('/media-os-complete/playlists/:id/items', ...staffOnly, (req, res) => {
  const { assetId } = req.body || {};
  if (!assetId || !M.getAsset(assetId)) return err(res, 400, 'assetId must name an existing asset');
  ok(res, M.addPlaylistItem(req.params.id, assetId), 201);
});

// ------------------------------------------------------------ distribution + screens
router.post('/media-os-complete/distribution', ...staffOnly, (req, res) => {
  const { assetId, destination } = req.body || {};
  const a = assetId ? M.getAsset(assetId) : null;
  if (!a) return err(res, 400, 'assetId must name an existing asset');
  if (a.status === 'TAKEN_DOWN') return err(res, 409, 'asset is taken down — distribution refused by the Rights engine');
  if (!destination) return err(res, 400, 'destination is required');
  ok(res, M.createDistributionJob(assetId, destination), 201);
});
router.get('/media-os-complete/screens', ...staffOnly, (req, res) => ok(res, M.listScreens()));
router.post('/media-os-complete/screens', ...staffOnly, (req, res) => {
  const { name } = req.body || {};
  if (!name) return err(res, 400, 'name is required');
  ok(res, M.createScreen(req.body), 201);
});

// ------------------------------------------------------------ player + stream + pulse
router.get('/media-os-complete/player', ...staffOnly, (req, res) => ok(res, M.playerConfig(req.query.videoId || null)));
router.get('/media-os-complete/stream', ...staffOnly, (req, res) => ok(res, M.streamDescriptor(req.query.channel || null)));
router.post('/media-os-complete/pulse/request', ...staffOnly, (req, res) => ok(res, M.adDecision(req.body || {})));
router.post('/media-os-complete/pulse/track', ...staffOnly, (req, res) => {
  const b = req.body || {};
  if (!b.eventId || !b.type) return err(res, 400, 'eventId and type are required');
  const r = M.recordAdEvent(b);
  let accrual = null;
  if (!r.deduplicated && !r.flagged && b.type === 'impression' && b.verified && b.campaignId) {
    const campaign = M.getCampaign(b.campaignId);
    const placement = b.placementId ? M.resolvePlacement(b.placementId) : null;
    if (campaign) accrual = M.accrueVerifiedImpression(campaign, placement);
  }
  ok(res, { recorded: !r.deduplicated, deduplicated: r.deduplicated, flagged: r.flagged, accrual }, r.deduplicated ? 200 : 201);
});
router.get('/media-os-complete/pulse/report', ...staffOnly, (req, res) => ok(res, M.analyticsSummary()));

// ------------------------------------------------------------ ad server
router.get('/media-os-complete/providers', ...staffOnly, (req, res) => ok(res, M.providerStatuses()));
router.get('/media-os-complete/campaigns', ...staffOnly, (req, res) => ok(res, M.listCampaigns()));
router.post('/media-os-complete/campaigns', ...staffOnly, (req, res) => {
  const { advertiserId, name } = req.body || {};
  if (!advertiserId || !name) return err(res, 400, 'advertiserId and name are required');
  ok(res, M.createCampaign(req.body), 201);
});
router.post('/media-os-complete/campaigns/:id/status', ...staffOnly, (req, res) => {
  const { status } = req.body || {};
  if (!['DRAFT', 'PENDING_REVIEW', 'ACTIVE', 'PAUSED', 'ENDED'].includes(status)) return err(res, 400, 'invalid status');
  const c = M.getCampaign(req.params.id);
  if (!c) return err(res, 404, 'campaign not found');
  if (status === 'ACTIVE' && !M.approvedCreativeFor(c.id)) return err(res, 409, 'campaign cannot go ACTIVE without an APPROVED creative');
  ok(res, M.setCampaignStatus(c.id, status));
});
router.post('/media-os-complete/campaigns/:id/creatives', ...staffOnly, (req, res) => {
  const c = M.getCampaign(req.params.id);
  if (!c) return err(res, 404, 'campaign not found');
  const { title } = req.body || {};
  if (!title) return err(res, 400, 'title is required');
  ok(res, M.createCreative({ ...req.body, campaignId: c.id }), 201);
});
router.get('/media-os-complete/creatives', ...staffOnly, (req, res) => ok(res, M.listCreatives(req.query.campaignId || null)));
router.post('/media-os-complete/creatives/:id/review', ...staffOnly, (req, res) => {
  const { decision } = req.body || {};
  if (!['APPROVED', 'REJECTED'].includes(decision)) return err(res, 400, 'decision must be APPROVED or REJECTED');
  ok(res, M.reviewCreative(req.params.id, decision));
});
router.get('/media-os-complete/placements', ...staffOnly, (req, res) => ok(res, M.listPlacements()));
router.post('/media-os-complete/placements', ...staffOnly, (req, res) => {
  const { name } = req.body || {};
  if (!name) return err(res, 400, 'name is required');
  ok(res, M.createPlacement(req.body), 201);
});
router.get('/media-os-complete/analytics', ...staffOnly, (req, res) => ok(res, M.analyticsSummary()));

// ------------------------------------------------------------ publishers + advertisers
router.get('/media-os-complete/publishers', ...staffOnly, (req, res) => ok(res, M.listPublishers()));
router.post('/media-os-complete/publishers', ...staffOnly, (req, res) => {
  const { orgName } = req.body || {};
  if (!orgName) return err(res, 400, 'orgName is required');
  ok(res, M.createPublisher(req.body), 201);
});
router.get('/media-os-complete/sites', ...staffOnly, (req, res) => ok(res, M.listSites()));
router.post('/media-os-complete/sites', ...staffOnly, (req, res) => {
  const { publisherId, domain } = req.body || {};
  if (!publisherId || !domain) return err(res, 400, 'publisherId and domain are required');
  ok(res, M.createSite(publisherId, domain), 201);
});
router.post('/media-os-complete/sites/:id/verify', ...staffOnly, (req, res) => {
  const r = M.verifySite(req.params.id, (req.body || {}).token);
  if (r.error === 'not_found') return err(res, 404, 'site not found');
  if (r.error === 'token_mismatch') return err(res, 403, 'verification token mismatch');
  ok(res, r.site);
});
router.get('/media-os-complete/revenue', ...staffOnly, (req, res) => {
  const pid = req.query.publisherId;
  return ok(res, pid ? { publisherId: pid, publisherShareCents: M.publisherRevenue(pid) } : M.revenueSummary());
});
router.get('/media-os-complete/advertisers', ...staffOnly, (req, res) => ok(res, M.listAdvertisers()));
router.post('/media-os-complete/advertisers', ...staffOnly, (req, res) => {
  const { orgName } = req.body || {};
  if (!orgName) return err(res, 400, 'orgName is required');
  ok(res, M.createAdvertiser(req.body), 201);
});

// ------------------------------------------------------------ COMPLETE layer (brands, content, syndication)
router.get('/media-os-complete/brands', ...staffOnly, (req, res) => ok(res, M.listBrands()));
router.post('/media-os-complete/brands/:key/distribution', ...staffOnly, (req, res) => {
  const brand = M.getBrand(req.params.key);
  if (!brand) return err(res, 404, 'unknown brand');
  const updated = M.setBrandDistribution(brand.key, (req.body || {}).enabled === true);
  M.audit(actor(req), 'brand.distribution', brand.key, { enabled: updated.distribution_enabled === 1 });
  ok(res, updated);
});
router.post('/media-os-complete/content', ...staffOnly, (req, res) => {
  const b = req.body || {};
  if (!b.title || !b.author) return err(res, 400, 'title and author are required');
  if (!M.CONTENT_TYPES.includes(b.type)) return err(res, 400, 'type must be one of ' + M.CONTENT_TYPES.join(', '));
  for (const key of b.brandKeys || []) if (!M.getBrand(key)) return err(res, 422, 'unknown brand: ' + key);
  const item = M.createContent(b);
  M.audit(actor(req), 'content.create', item.id, { type: item.type });
  ok(res, item, 201);
});
router.get('/media-os-complete/content', ...staffOnly, (req, res) => ok(res, M.listContent({ status: req.query.status, limit: Number(req.query.limit || 100) })));
router.get('/media-os-complete/content/:id', ...staffOnly, (req, res) => {
  const item = M.getContent(req.params.id);
  if (!item) return err(res, 404, 'content not found');
  ok(res, { ...item, corrections: M.listCorrections(item.id), distributions: M.listDistributions(item.id) });
});
router.post('/media-os-complete/content/:id/submit-review', ...staffOnly, (req, res) => {
  const item = M.getContent(req.params.id);
  if (!item) return err(res, 404, 'content not found');
  if (item.status !== 'DRAFT') return err(res, 409, 'only DRAFT content can be submitted for review');
  const updated = M.setContentStatus(item.id, 'IN_REVIEW');
  M.audit(actor(req), 'content.submit-review', item.id, {});
  ok(res, updated);
});
router.post('/media-os-complete/content/:id/approve', ...staffOnly, (req, res) => {
  const item = M.getContent(req.params.id);
  if (!item) return err(res, 404, 'content not found');
  if (item.status !== 'IN_REVIEW') return err(res, 409, 'only IN_REVIEW content can be approved');
  const verdict = M.approveContent(item, req.body || {});
  if (!verdict.ok) return err(res, verdict.code, verdict.error);
  const updated = M.setContentStatus(item.id, 'APPROVED', { approved_by: (req.body || {}).approvedBy, editor_name: (req.body || {}).approvedBy, checklist: JSON.stringify((req.body || {}).checklist), approved_at: new Date().toISOString() });
  M.audit(actor(req), 'content.approve', item.id, { approvedBy: (req.body || {}).approvedBy });
  ok(res, updated);
});
router.post('/media-os-complete/content/:id/publish', ...staffOnly, (req, res) => {
  const item = M.getContent(req.params.id);
  if (!item) return err(res, 404, 'content not found');
  if (item.status !== 'APPROVED') return err(res, 409, 'only APPROVED content can be published');
  const updated = M.setContentStatus(item.id, 'PUBLISHED', { published_at: new Date().toISOString() });
  M.audit(actor(req), 'content.publish', item.id, {});
  ok(res, updated);
});
router.post('/media-os-complete/content/:id/distribute', ...staffOnly, (req, res) => {
  const item = M.getContent(req.params.id);
  if (!item) return err(res, 404, 'content not found');
  const result = M.distributeContent(item, (req.body || {}).targets || [], actor(req));
  if (!result.ok) return err(res, result.code, result.error);
  ok(res, result);
});
router.post('/media-os-complete/content/:id/derive', ...staffOnly, (req, res) => {
  const source = M.getContent(req.params.id);
  if (!source) return err(res, 404, 'content not found');
  if (source.status !== 'APPROVED' && source.status !== 'PUBLISHED') return err(res, 409, 'derivatives are made from APPROVED source content only');
  const b = req.body || {};
  if (!M.CONTENT_TYPES.includes(b.type)) return err(res, 400, 'derivative type is required');
  const item = M.createContent({ type: b.type, title: b.title || (source.title + ' (' + b.type + ')'), summary: source.summary, body: source.body, author: source.author, brandKeys: source.brand_keys, sponsored: source.sponsored === 1, disclosure: source.disclosure, rightsStatus: source.rights_status, sourceId: source.id });
  M.audit(actor(req), 'content.derive', item.id, { sourceId: source.id });
  ok(res, item, 201);
});
router.post('/media-os-complete/content/:id/corrections', ...staffOnly, (req, res) => {
  const item = M.getContent(req.params.id);
  if (!item) return err(res, 404, 'content not found');
  if (!(req.body || {}).note) return err(res, 400, 'correction note is required');
  const correction = M.addCorrection(item.id, req.body.note);
  M.audit(actor(req), 'content.correct', item.id, { correctionId: correction.id });
  ok(res, correction, 201);
});
router.post('/media-os-complete/content/:id/archive', ...staffOnly, (req, res) => {
  const item = M.getContent(req.params.id);
  if (!item) return err(res, 404, 'content not found');
  const updated = M.setContentStatus(item.id, 'ARCHIVED');
  M.audit(actor(req), 'content.archive', item.id, {});
  ok(res, updated);
});
router.get('/media-os-complete/publications', ...staffOnly, (req, res) => ok(res, M.listPublications()));
router.post('/media-os-complete/publications', ...staffOnly, (req, res) => {
  if (!M.getBrand((req.body || {}).brandKey)) return err(res, 422, 'unknown brand');
  const pub = M.createPublication(req.body);
  M.audit(actor(req), 'publication.create', String(pub.id), { name: pub.name });
  ok(res, pub, 201);
});
router.get('/media-os-complete/creators', ...staffOnly, (req, res) => ok(res, M.listCreators()));
router.post('/media-os-complete/creators', ...staffOnly, (req, res) => {
  if (!(req.body || {}).name) return err(res, 400, 'creator name is required');
  const creator = M.createCreator(req.body);
  M.audit(actor(req), 'creator.apply', String(creator.id), { name: creator.name });
  ok(res, creator, 201);
});
router.post('/media-os-complete/creators/:id/status', ...staffOnly, (req, res) => {
  const updated = M.setCreatorStatus(Number(req.params.id), (req.body || {}).status);
  if (!updated) return err(res, 404, 'creator not found');
  M.audit(actor(req), 'creator.status', req.params.id, { status: (req.body || {}).status });
  ok(res, updated);
});
router.get('/media-os-complete/newsletters', ...staffOnly, (req, res) => ok(res, M.listNewsletters()));
router.post('/media-os-complete/newsletters', ...staffOnly, (req, res) => {
  if (!M.getBrand((req.body || {}).brandKey)) return err(res, 422, 'unknown brand');
  const nl = M.createNewsletter(req.body);
  M.audit(actor(req), 'newsletter.create', String(nl.id), { name: nl.name });
  ok(res, nl, 201);
});
router.get('/media-os-complete/feeds/:brandKey', ...staffOnly, (req, res) => {
  const feed = M.brandFeed(req.params.brandKey);
  if (!feed.ok) return err(res, feed.code, feed.error);
  ok(res, feed);
});
router.get('/media-os-complete/kpis', ...staffOnly, (req, res) => ok(res, M.kpis()));
router.get('/media-os-complete/audit', ...staffOnly, (req, res) => ok(res, M.listAudit(Number(req.query.limit || 50))));
router.get('/media-os-complete/overview', ...staffOnly, (req, res) => ok(res, {
  name: 'Top Speed Media OS — Complete',
  divisions: M.DIVISIONS,
  products: M.PRODUCTS,
  brands: M.listBrands().length,
  providers: M.providerStatuses(),
  identity: 'OS session (authenticate + STAFF_ROLES)',
}));

export default router;
