import { Router } from 'express';
import { z } from 'zod';
import { appendEvent, createId, store } from '../data/store.js';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { ROLES } from '../config/security.js';
import { slugify } from '../data/marketingTaxonomy.js';
import { persistMediaAsset, persistMediaContent } from '../db/mediaOsRepo.js';
import { emitReport } from '../services/managementReports.js';
import {
  queueMediaFacebookPost,
  facebookSummaryFor,
  facebookSummariesFor,
  mediaFacebookConnectionState,
  MEDIA_FACEBOOK_PAGE,
} from '../services/mediaFacebook.js';
import { mediaFacebookRepo } from '../db/mediaFacebookRepo.js';
import { getVideoCatalog } from '../services/videoCatalog.js';
import { getChannels, getChannelLive, getChannelEpg } from '../services/channelGuide.js';
import { getMuxStatus, listMuxAssets, createMuxUpload } from '../services/mux.js';
import { buildStreamFeed } from '../services/streamFeed.js';

/**
 * Top Speed Media OS — Phase 1 API on the Service OS backend
 * (blueprint: Top Speed Media OS Expanded Blueprint, 2026-11-13;
 * built per the approved digest on the existing stack).
 *
 * Public (what topspeedserviceos.com/media renders):
 *   GET /media-os/content           PUBLISHED content only (?division=)
 *   GET /media-os/content/:slug     one PUBLISHED record, else 404
 *
 * Admin (the /media console; same role guard as Marketing OS admin):
 *   GET/POST   /media-os/admin/content
 *   GET/PATCH  /media-os/admin/content/:id   (slug is immutable)
 *   POST       /media-os/admin/content/:id/status
 *   GET/POST   /media-os/admin/assets
 *   PATCH      /media-os/admin/assets/:id
 *
 * Editorial workflow, enforced server-side like the Marketing OS page
 * workflow: DRAFT → IN_REVIEW → APPROVED → SCHEDULED → PUBLISHED →
 * ARCHIVED, with IN_REVIEW → DRAFT as the send-back. A direct
 * DRAFT → PUBLISHED jump is a 422 — nothing reaches the public
 * without human review, per the platform's Speedy governance.
 *
 * Creator workspace (2026-11-19, the Owner's order — CONTENT_CREATOR
 * accounts, an external family):
 *   GET/POST   /media-os/creator/content
 *   GET/PATCH  /media-os/creator/content/:id
 *   POST       /media-os/creator/content/:id/submit   (DRAFT → IN_REVIEW)
 *   GET/POST   /media-os/creator/assets
 * A creator sees and touches ONLY records whose ownerId is their own
 * account id (every lookup is ownership-scoped; someone else's record
 * is a 404, never a 403 that confirms it exists). Creating lands a
 * DRAFT owned by the creator; editing and asset attachment are open
 * only while the record is a DRAFT, so nothing under review can
 * change underneath the reviewer; submitting moves DRAFT → IN_REVIEW
 * and every later transition (approve, schedule, publish, send-back)
 * stays with the admin flow above. Pre-existing and admin-created
 * records carry ownerId null — staff-owned, invisible here.
 */
const router = Router();
const mediaOnly = [
  authenticate,
  requireCompany,
  requireRole(ROLES.MARKETING_MANAGER, ROLES.AD_SPECIALIST, ROLES.COMPANY_ADMIN, ROLES.COMPANY_OWNER, ROLES.PLATFORM_ADMIN),
];

const CONTENT_TYPES = ['VIDEO', 'ARTICLE', 'SOCIAL_POST', 'LIVE', 'IMAGE'];
const DIVISIONS = ['VIDEOS', 'PUBLISHING', 'NEWS', 'SOCIAL', 'LIVE'];
const CONTENT_STATUSES = ['DRAFT', 'IN_REVIEW', 'APPROVED', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED'];
const RIGHTS_STATUSES = ['OWNED', 'LICENSED', 'PENDING_REVIEW'];
const TRANSITIONS = {
  DRAFT: ['IN_REVIEW'],
  IN_REVIEW: ['APPROVED', 'DRAFT'],
  APPROVED: ['SCHEDULED', 'PUBLISHED'],
  SCHEDULED: ['PUBLISHED'],
  PUBLISHED: ['ARCHIVED'],
  ARCHIVED: [],
};

function actorOf(req) {
  return req.user?.email || req.user?.id || 'media-os';
}

function assetCountFor(contentId) {
  return store.mediaAssets.filter((a) => a.contentId === contentId).length;
}

function publicContent(record) {
  return {
    id: record.id,
    slug: record.slug,
    type: record.type,
    division: record.division,
    title: record.title,
    description: record.description || null,
    assetUrl: record.assetUrl || null,
    thumbnailUrl: record.thumbnailUrl || null,
    durationSec: record.durationSec ?? null,
    transcript: record.transcript || null,
    destinationUrl: record.destinationUrl || null,
    status: record.status,
    publishAt: record.publishAt || null,
    publishedAt: record.publishedAt || null,
    tags: Array.isArray(record.tags) ? record.tags : [],
    createdBy: record.createdBy || null,
    updatedBy: record.updatedBy || null,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

function adminContent(record) {
  return { ...publicContent(record), ownerId: record.ownerId || null, assetCount: assetCountFor(record.id) };
}

/**
 * Facebook publish state for admin payloads (Wave 3 E6): the truthful
 * queue display for the record's latest Facebook post row — "Queued
 * for posting" until a real outcome exists, "Published — <real
 * facebook.com URL>" after one is recorded, "Couldn't post —
 * <reason>" after a failure. Null when nothing was ever queued.
 */
async function withFacebook(record) {
  return { ...adminContent(record), facebook: await facebookSummaryFor(record.id) };
}

function creatorContent(record) {
  return { ...publicContent(record), ownerId: record.ownerId || null, assetCount: assetCountFor(record.id) };
}

function publicAsset(record) {
  return {
    id: record.id,
    contentId: record.contentId || null,
    kind: record.kind,
    name: record.name,
    url: record.url || null,
    rightsStatus: record.rightsStatus,
    rightsNote: record.rightsNote || null,
    createdAt: record.createdAt,
  };
}

function findContent(id) {
  return store.mediaContent.find((c) => c.id === id) || null;
}

// ─── public ─────────────────────────────────────────────────────────

router.get('/media-os/content', (req, res) => {
  const division = String(req.query.division || '').trim().toUpperCase();
  let items = store.mediaContent.filter((c) => c.status === 'PUBLISHED');
  if (division) items = items.filter((c) => c.division === division);
  items = [...items].sort((a, b) => String(b.publishedAt || b.updatedAt).localeCompare(String(a.publishedAt || a.updatedAt)));
  return res.json({ data: items.map(publicContent) });
});

/** Smart video catalog — categories + picks by the Speedy/OpenAI brain
 *  (cached server-side; see services/videoCatalog.js for the honesty
 *  rules). Public like /media-os/content. */
router.get('/media-os/video-catalog', async (req, res) => {
  try {
    return res.json({ data: await getVideoCatalog() });
  } catch {
    return res.status(500).json({ error: 'Video catalog unavailable right now' });
  }
});

/** Top Speed 360 Super Pack streaming feed — Roku / Fire TV-ready JSON
 *  built from the real catalog (see services/streamFeed.js). Public. */
router.get('/media-os/feeds/360.json', async (req, res) => {
  try {
    return res.json(await buildStreamFeed());
  } catch {
    return res.status(500).json({ error: 'Streaming feed unavailable right now' });
  }
});

/** Engage Overdrive TV — catalog-driven channel guide (blueprint
 *  fold-in, 2026-11-30): the channel lineup, what's live now on the
 *  wall-clock rotation, and the EPG, all served from the Media OS
 *  catalog side so every surface agrees. Public like the catalog. */
router.get('/media-os/channels', (req, res) => {
  return res.json({ data: getChannels() });
});

router.get('/media-os/channels/:id/live', (req, res) => {
  const live = getChannelLive(req.params.id);
  if (!live) return res.status(404).json({ error: 'Unknown channel' });
  return res.json({ data: live });
});

router.get('/media-os/channels/:id/epg', (req, res) => {
  const epg = getChannelEpg(req.params.id);
  if (!epg) return res.status(404).json({ error: 'Unknown channel' });
  return res.json({ data: epg });
});

router.get('/media-os/content/:slug', (req, res) => {
  const record = store.mediaContent.find((c) => c.slug === req.params.slug && c.status === 'PUBLISHED');
  if (!record) return res.status(404).json({ error: 'Published content not found for that slug' });
  return res.json({ data: publicContent(record) });
});

// ─── admin: content ─────────────────────────────────────────────────

router.get('/media-os/admin/content', ...mediaOnly, async (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const status = String(req.query.status || '').trim().toUpperCase();
  const division = String(req.query.division || '').trim().toUpperCase();
  const type = String(req.query.type || '').trim().toUpperCase();
  let items = [...store.mediaContent].sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  if (status) items = items.filter((c) => c.status === status);
  if (division) items = items.filter((c) => c.division === division);
  if (type) items = items.filter((c) => c.type === type);
  if (q) {
    items = items.filter((c) =>
      c.title.toLowerCase().includes(q) || c.slug.includes(q) ||
      (Array.isArray(c.tags) && c.tags.some((t) => t.toLowerCase().includes(q))));
  }
  const byStatus = Object.fromEntries(CONTENT_STATUSES.map((s) => [s, store.mediaContent.filter((c) => c.status === s).length]));
  const fbSummaries = await facebookSummariesFor(items.map((c) => c.id));
  return res.json({
    data: items.map((c) => ({ ...adminContent(c), facebook: fbSummaries.get(c.id) || null })),
    counts: { total: store.mediaContent.length, byStatus, published: byStatus.PUBLISHED, assets: store.mediaAssets.length },
  });
});

const contentCreateSchema = z.object({
  slug: z.string().trim().max(120).optional(),
  type: z.enum(CONTENT_TYPES),
  division: z.enum(DIVISIONS),
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().max(4000).nullable().optional(),
  assetUrl: z.string().trim().max(1000).nullable().optional(),
  thumbnailUrl: z.string().trim().max(1000).nullable().optional(),
  durationSec: z.number().int().min(0).max(86400).nullable().optional(),
  transcript: z.string().max(100000).nullable().optional(),
  destinationUrl: z.string().trim().max(1000).nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
});

router.post('/media-os/admin/content', ...mediaOnly, async (req, res) => {
  const parsed = contentCreateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid content', details: parsed.error.flatten() });
  const slug = slugify(parsed.data.slug || parsed.data.title);
  if (!slug) return res.status(400).json({ error: 'A title or slug that produces a URL slug is required' });
  if (store.mediaContent.some((c) => c.slug === slug)) {
    return res.status(409).json({ error: 'A content record already exists for that slug', slug });
  }
  const now = new Date().toISOString();
  const record = {
    id: createId(),
    slug,
    type: parsed.data.type,
    division: parsed.data.division,
    title: parsed.data.title,
    description: parsed.data.description || null,
    assetUrl: parsed.data.assetUrl || null,
    thumbnailUrl: parsed.data.thumbnailUrl || null,
    durationSec: parsed.data.durationSec ?? null,
    transcript: parsed.data.transcript || null,
    destinationUrl: parsed.data.destinationUrl || null,
    status: 'DRAFT',
    publishAt: null,
    publishedAt: null,
    tags: parsed.data.tags || [],
    createdBy: actorOf(req),
    updatedBy: actorOf(req),
    ownerId: null,
    createdAt: now,
    updatedAt: now,
  };
  store.mediaContent.push(record);
  await persistMediaContent(record);
  await appendEvent('MEDIA_CONTENT_CREATED', {
    source: 'media-os-console',
    actor: actorOf(req),
    entityType: 'MEDIA_CONTENT',
    entityId: record.id,
    details: { slug, type: record.type, division: record.division },
  });
  return res.status(201).json({ data: adminContent(record) });
});

router.get('/media-os/admin/content/:id', ...mediaOnly, async (req, res) => {
  const record = findContent(req.params.id);
  if (!record) return res.status(404).json({ error: 'Content not found' });
  return res.json({ data: await withFacebook(record) });
});

const contentPatchSchema = z.object({
  type: z.enum(CONTENT_TYPES).optional(),
  division: z.enum(DIVISIONS).optional(),
  title: z.string().trim().min(3).max(200).optional(),
  description: z.string().trim().max(4000).nullable().optional(),
  assetUrl: z.string().trim().max(1000).nullable().optional(),
  thumbnailUrl: z.string().trim().max(1000).nullable().optional(),
  durationSec: z.number().int().min(0).max(86400).nullable().optional(),
  transcript: z.string().max(100000).nullable().optional(),
  destinationUrl: z.string().trim().max(1000).nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
});

router.patch('/media-os/admin/content/:id', ...mediaOnly, async (req, res) => {
  const record = findContent(req.params.id);
  if (!record) return res.status(404).json({ error: 'Content not found' });
  if (req.body && 'slug' in req.body) {
    return res.status(400).json({ error: 'Content slug is fixed — create a new record for a different slug' });
  }
  const parsed = contentPatchSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid content update', details: parsed.error.flatten() });
  Object.assign(record, parsed.data, { updatedBy: actorOf(req), updatedAt: new Date().toISOString() });
  await persistMediaContent(record);
  return res.json({ data: adminContent(record) });
});

const statusSchema = z.object({
  status: z.enum(CONTENT_STATUSES),
  publishAt: z.string().trim().max(40).nullable().optional(),
});

router.post('/media-os/admin/content/:id/status', ...mediaOnly, async (req, res) => {
  const record = findContent(req.params.id);
  if (!record) return res.status(404).json({ error: 'Content not found' });
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid status change', details: parsed.error.flatten() });
  const target = parsed.data.status;
  if (target === record.status) return res.json({ data: adminContent(record) });
  const allowed = TRANSITIONS[record.status] || [];
  if (!allowed.includes(target)) {
    return res.status(422).json({
      error: `Cannot move content from ${record.status} to ${target}`,
      allowedTransitions: allowed,
    });
  }
  record.status = target;
  record.updatedBy = actorOf(req);
  record.updatedAt = new Date().toISOString();
  if (target === 'SCHEDULED') {
    if (parsed.data.publishAt) {
      const when = new Date(parsed.data.publishAt);
      if (Number.isNaN(when.getTime())) return res.status(400).json({ error: 'publishAt must be a valid date/time' });
      record.publishAt = when.toISOString();
    }
  }
  if (target === 'PUBLISHED') record.publishedAt = record.updatedAt;
  await persistMediaContent(record);
  await appendEvent(`MEDIA_CONTENT_${target}`, {
    source: 'media-os-console',
    actor: actorOf(req),
    entityType: 'MEDIA_CONTENT',
    entityId: record.id,
    details: { slug: record.slug },
  });
  if (target === 'PUBLISHED') {
    emitReport({
      department: 'marketing',
      type: 'MEDIA_PUBLISHED',
      title: `Media published — ${record.title || record.slug}`,
      detail: { contentId: record.id, title: record.title || null, slug: record.slug, type: record.type || null, division: record.division || null, actor: actorOf(req) },
      source: 'media-os-console',
      reference: record.slug,
      eventKey: `media-content:${record.id}:published:${record.updatedAt}`,
    });
    // Wave 3 E6: publishing also queues the Facebook Page post
    // package. The queue is the deliverable — Pepper posts through
    // the owner's connected account behind the Owner's approval and
    // staff record the real outcome; the record's facebook state
    // reads "Queued for posting" until then, never "posted".
    const fb = await queueMediaFacebookPost(record);
    if (fb.queued && !fb.duplicate) {
      await appendEvent('MEDIA_FACEBOOK_QUEUED', {
        source: 'media-os-console',
        actor: actorOf(req),
        entityType: 'MEDIA_CONTENT',
        entityId: record.id,
        details: { slug: record.slug, queueId: fb.row.id, pageId: MEDIA_FACEBOOK_PAGE.id },
      });
    }
    const data = await withFacebook(record);
    data.facebookQueue = fb.queued
      ? { queued: true, duplicate: Boolean(fb.duplicate), queueId: fb.row.id }
      : { queued: false, reason: fb.reason };
    return res.json({ data });
  }
  return res.json({ data: adminContent(record) });
});

// ─── admin: Facebook Page publish queue (Wave 3 E6) ───────────────
// The office/Pepper worklist for the Top Speed Facebook Page
// (Repair & Installation, 1437372132795817): what is waiting to be
// posted, oldest first, plus recorded outcomes. Pepper works this
// queue through the owner's connected Facebook account behind
// the Owner's approval; nothing here — or anywhere in the server —
// writes to Facebook.

function publicFacebookPost(row) {
  const content = findContent(row.contentId);
  return {
    id: row.id,
    contentId: row.contentId,
    contentSlug: row.contentSlug,
    contentTitle: content ? content.title : null,
    contentStatus: content ? content.status : null,
    pageId: row.pageId,
    pageName: row.pageName,
    message: row.message,
    linkUrl: row.linkUrl || null,
    imageUrl: row.imageUrl || null,
    status: row.status,
    externalId: row.externalId || null,
    externalUrl: row.externalUrl || null,
    error: row.error || null,
    postedAt: row.postedAt || null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

// ─── admin: Mux video infrastructure ────────────────────────
// Integration state is probed live (services/mux.js): NOT_CONNECTED
// until Mux itself answers with the owner's credentials.
router.get('/media-os/admin/mux/status', ...mediaOnly, async (req, res) => {
  return res.json({ data: await getMuxStatus() });
});

router.get('/media-os/admin/mux/assets', ...mediaOnly, async (req, res) => {
  const status = await getMuxStatus();
  if (status.state !== 'CONNECTED') return res.status(409).json({ error: 'Mux is not connected', data: status });
  try {
    return res.json({ data: await listMuxAssets() });
  } catch (e) {
    return res.status(502).json({ error: 'Mux asset list failed', detail: e.code || 'MUX_ERROR' });
  }
});

router.post('/media-os/admin/mux/uploads', ...mediaOnly, async (req, res) => {
  const status = await getMuxStatus();
  if (status.state !== 'CONNECTED') return res.status(409).json({ error: 'Mux is not connected', data: status });
  try {
    const origin = String(req.body?.corsOrigin || req.headers.origin || '*').slice(0, 200);
    const upload = await createMuxUpload({ corsOrigin: origin, passthrough: String(req.body?.title || '').slice(0, 120) });
    appendEvent('media.mux.upload.created', { by: actorOf(req), uploadId: upload.uploadId });
    return res.status(201).json({ data: upload });
  } catch (e) {
    return res.status(502).json({ error: 'Mux upload creation failed', detail: e.code || 'MUX_ERROR' });
  }
});

router.get('/media-os/admin/facebook-queue', ...mediaOnly, async (req, res) => {
  const rows = await mediaFacebookRepo.listQueue(200);
  return res.json({
    data: {
      connection: mediaFacebookConnectionState(),
      count: rows.length,
      queued: rows.filter((r) => r.status === 'QUEUED').length,
      posts: rows.map(publicFacebookPost),
    },
  });
});

router.post('/media-os/admin/content/:id/facebook-queue', ...mediaOnly, async (req, res) => {
  const record = findContent(req.params.id);
  if (!record) return res.status(404).json({ error: 'Content not found' });
  if (record.status !== 'PUBLISHED') {
    return res.status(422).json({
      error: `Only published content can be queued for Facebook — this record is ${record.status.toLowerCase().replace('_', ' ')}`,
    });
  }
  const fb = await queueMediaFacebookPost(record);
  if (!fb.queued) {
    return res.status(503).json({
      error: 'The platform Facebook connection is not verified right now, so nothing was queued — Pepper re-verifies the connected account before posting can be queued.',
    });
  }
  if (!fb.duplicate) {
    await appendEvent('MEDIA_FACEBOOK_QUEUED', {
      source: 'media-os-console',
      actor: actorOf(req),
      entityType: 'MEDIA_CONTENT',
      entityId: record.id,
      details: { slug: record.slug, queueId: fb.row.id, pageId: MEDIA_FACEBOOK_PAGE.id, manual: true },
    });
  }
  return res.status(fb.duplicate ? 200 : 201).json({
    data: { ...publicFacebookPost(fb.row), duplicate: Boolean(fb.duplicate) },
  });
});

const facebookOutcomeSchema = z.object({
  status: z.enum(['POSTED', 'FAILED']),
  externalUrl: z.string().trim().max(1000).optional(),
  externalId: z.string().trim().max(120).optional(),
  error: z.string().trim().max(500).optional(),
});

function isFacebookUrl(raw) {
  try {
    const url = new URL(raw);
    return url.protocol === 'https:'
      && (url.hostname === 'facebook.com' || url.hostname.endsWith('.facebook.com'));
  } catch {
    return false;
  }
}

router.post('/media-os/admin/facebook-queue/:id/outcome', ...mediaOnly, async (req, res) => {
  const parsed = facebookOutcomeSchema.safeParse(req.body || {});
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid outcome', details: parsed.error.flatten() });
  }
  const data = parsed.data;
  if (data.status === 'POSTED' && (!data.externalUrl || !isFacebookUrl(data.externalUrl))) {
    return res.status(400).json({ error: 'A posted outcome needs the real Facebook post URL (an https://facebook.com link)' });
  }
  if (data.status === 'FAILED' && (!data.error || data.error.length < 3)) {
    return res.status(400).json({ error: 'A failed outcome needs the reason it could not post' });
  }
  const { row, conflict } = await mediaFacebookRepo.markOutcome(req.params.id, {
    status: data.status,
    externalId: data.externalId,
    externalUrl: data.status === 'POSTED' ? data.externalUrl : undefined,
    error: data.status === 'FAILED' ? data.error : undefined,
    outcomeById: req.user.id,
  });
  if (!row) return res.status(404).json({ error: 'Facebook queue item not found' });
  if (conflict) {
    return res.status(409).json({
      error: 'This Facebook post already has an outcome',
      data: { post: publicFacebookPost(row) },
    });
  }
  await appendEvent(data.status === 'POSTED' ? 'MEDIA_FACEBOOK_POSTED' : 'MEDIA_FACEBOOK_FAILED', {
    source: 'media-os-console',
    actor: actorOf(req),
    entityType: 'MEDIA_CONTENT',
    entityId: row.contentId,
    details: { slug: row.contentSlug, queueId: row.id, externalUrl: row.externalUrl || null, error: row.error || null },
  });
  return res.json({ data: { post: publicFacebookPost(row) } });
});

// ─── admin: assets ──────────────────────────────────────────────────

router.get('/media-os/admin/assets', ...mediaOnly, (req, res) => {
  const contentId = String(req.query.contentId || '').trim();
  const rightsStatus = String(req.query.rightsStatus || '').trim().toUpperCase();
  let items = [...store.mediaAssets].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  if (contentId) items = items.filter((a) => a.contentId === contentId);
  if (rightsStatus) items = items.filter((a) => a.rightsStatus === rightsStatus);
  return res.json({ data: items.map(publicAsset) });
});

const assetCreateSchema = z.object({
  contentId: z.string().uuid().nullable().optional(),
  kind: z.string().trim().min(1).max(60),
  name: z.string().trim().min(1).max(200),
  url: z.string().trim().max(1000).nullable().optional(),
  rightsStatus: z.enum(RIGHTS_STATUSES).optional(),
  rightsNote: z.string().trim().max(500).nullable().optional(),
});

router.post('/media-os/admin/assets', ...mediaOnly, async (req, res) => {
  const parsed = assetCreateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid asset', details: parsed.error.flatten() });
  if (parsed.data.contentId && !findContent(parsed.data.contentId)) {
    return res.status(400).json({ error: 'contentId does not match a content record' });
  }
  const record = {
    id: createId(),
    contentId: parsed.data.contentId || null,
    kind: parsed.data.kind,
    name: parsed.data.name,
    url: parsed.data.url || null,
    rightsStatus: parsed.data.rightsStatus || 'PENDING_REVIEW',
    rightsNote: parsed.data.rightsNote || null,
    createdAt: new Date().toISOString(),
  };
  store.mediaAssets.push(record);
  await persistMediaAsset(record);
  await appendEvent('MEDIA_ASSET_CREATED', {
    source: 'media-os-console',
    actor: actorOf(req),
    entityType: 'MEDIA_ASSET',
    entityId: record.id,
    details: { name: record.name, kind: record.kind, rightsStatus: record.rightsStatus },
  });
  return res.status(201).json({ data: publicAsset(record) });
});

const assetPatchSchema = z.object({
  contentId: z.string().uuid().nullable().optional(),
  kind: z.string().trim().min(1).max(60).optional(),
  name: z.string().trim().min(1).max(200).optional(),
  url: z.string().trim().max(1000).nullable().optional(),
  rightsStatus: z.enum(RIGHTS_STATUSES).optional(),
  rightsNote: z.string().trim().max(500).nullable().optional(),
});

router.patch('/media-os/admin/assets/:id', ...mediaOnly, async (req, res) => {
  const record = store.mediaAssets.find((a) => a.id === req.params.id);
  if (!record) return res.status(404).json({ error: 'Asset not found' });
  const parsed = assetPatchSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid asset update', details: parsed.error.flatten() });
  if (parsed.data.contentId && !findContent(parsed.data.contentId)) {
    return res.status(400).json({ error: 'contentId does not match a content record' });
  }
  Object.assign(record, parsed.data);
  await persistMediaAsset(record);
  return res.json({ data: publicAsset(record) });
});

// ─── creator workspace (CONTENT_CREATOR accounts only) ─────────────
// Per-route middleware, never a router-wide use(): this router is
// mounted on the shared /api/v1 prefix (the 2026-11-17 auth-trap
// rule). Ownership scoping is server-side on every handler below —
// a record that is not the caller's own is a 404.
const creatorOnly = [authenticate, requireRole(ROLES.CONTENT_CREATOR)];

function findOwnContent(req) {
  const record = findContent(req.params.id);
  if (!record || record.ownerId !== req.user.id) return null;
  return record;
}

router.get('/media-os/creator/content', ...creatorOnly, (req, res) => {
  const status = String(req.query.status || '').trim().toUpperCase();
  let items = store.mediaContent
    .filter((c) => c.ownerId === req.user.id)
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  const mine = store.mediaContent.filter((c) => c.ownerId === req.user.id);
  const byStatus = Object.fromEntries(CONTENT_STATUSES.map((s) => [s, mine.filter((c) => c.status === s).length]));
  if (status) items = items.filter((c) => c.status === status);
  return res.json({ data: items.map(creatorContent), counts: { total: mine.length, byStatus } });
});

router.post('/media-os/creator/content', ...creatorOnly, async (req, res) => {
  const parsed = contentCreateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid content', details: parsed.error.flatten() });
  const slug = slugify(parsed.data.slug || parsed.data.title);
  if (!slug) return res.status(400).json({ error: 'A title or slug that produces a URL slug is required' });
  if (store.mediaContent.some((c) => c.slug === slug)) {
    return res.status(409).json({ error: 'A content record already exists for that slug', slug });
  }
  const now = new Date().toISOString();
  const record = {
    id: createId(),
    slug,
    type: parsed.data.type,
    division: parsed.data.division,
    title: parsed.data.title,
    description: parsed.data.description || null,
    assetUrl: parsed.data.assetUrl || null,
    thumbnailUrl: parsed.data.thumbnailUrl || null,
    durationSec: parsed.data.durationSec ?? null,
    transcript: parsed.data.transcript || null,
    destinationUrl: parsed.data.destinationUrl || null,
    status: 'DRAFT',
    publishAt: null,
    publishedAt: null,
    tags: parsed.data.tags || [],
    createdBy: actorOf(req),
    updatedBy: actorOf(req),
    ownerId: req.user.id,
    createdAt: now,
    updatedAt: now,
  };
  store.mediaContent.push(record);
  await persistMediaContent(record);
  await appendEvent('MEDIA_CONTENT_CREATED', {
    source: 'media-os-creator',
    actor: actorOf(req),
    entityType: 'MEDIA_CONTENT',
    entityId: record.id,
    details: { slug, type: record.type, division: record.division },
  });
  return res.status(201).json({ data: creatorContent(record) });
});

router.get('/media-os/creator/content/:id', ...creatorOnly, (req, res) => {
  const record = findOwnContent(req);
  if (!record) return res.status(404).json({ error: 'Content not found' });
  return res.json({ data: creatorContent(record) });
});

router.patch('/media-os/creator/content/:id', ...creatorOnly, async (req, res) => {
  const record = findOwnContent(req);
  if (!record) return res.status(404).json({ error: 'Content not found' });
  if (record.status !== 'DRAFT') {
    return res.status(422).json({
      error: `This content is ${record.status.toLowerCase().replace('_', ' ')} and can no longer be edited — ask the Media OS team to send it back to draft if it needs changes.`,
    });
  }
  if (req.body && 'slug' in req.body) {
    return res.status(400).json({ error: 'Content slug is fixed — create a new record for a different slug' });
  }
  const parsed = contentPatchSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid content update', details: parsed.error.flatten() });
  Object.assign(record, parsed.data, { updatedBy: actorOf(req), updatedAt: new Date().toISOString() });
  await persistMediaContent(record);
  return res.json({ data: creatorContent(record) });
});

router.post('/media-os/creator/content/:id/submit', ...creatorOnly, async (req, res) => {
  const record = findOwnContent(req);
  if (!record) return res.status(404).json({ error: 'Content not found' });
  const allowed = TRANSITIONS[record.status] || [];
  if (!allowed.includes('IN_REVIEW')) {
    return res.status(422).json({
      error: `Cannot submit content from ${record.status} — only a draft can be submitted for review`,
      allowedTransitions: allowed,
    });
  }
  record.status = 'IN_REVIEW';
  record.updatedBy = actorOf(req);
  record.updatedAt = new Date().toISOString();
  await persistMediaContent(record);
  await appendEvent('MEDIA_CONTENT_IN_REVIEW', {
    source: 'media-os-creator',
    actor: actorOf(req),
    entityType: 'MEDIA_CONTENT',
    entityId: record.id,
    details: { slug: record.slug },
  });
  return res.json({ data: creatorContent(record) });
});

router.get('/media-os/creator/assets', ...creatorOnly, (req, res) => {
  const ownIds = new Set(store.mediaContent.filter((c) => c.ownerId === req.user.id).map((c) => c.id));
  const contentId = String(req.query.contentId || '').trim();
  // A specific parent was asked for: it must be the creator's own, or the
  // answer is the same 404 as every other cross-owner lookup on this surface.
  if (contentId && !ownIds.has(contentId)) {
    return res.status(404).json({ error: 'Content not found' });
  }
  let items = store.mediaAssets
    .filter((a) => a.contentId && ownIds.has(a.contentId))
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  if (contentId) items = items.filter((a) => a.contentId === contentId);
  return res.json({ data: items.map(publicAsset) });
});

const creatorAssetCreateSchema = assetCreateSchema.extend({
  contentId: z.string().uuid(),
});

router.post('/media-os/creator/assets', ...creatorOnly, async (req, res) => {
  const parsed = creatorAssetCreateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid asset', details: parsed.error.flatten() });
  const parent = findContent(parsed.data.contentId);
  if (!parent || parent.ownerId !== req.user.id) {
    return res.status(404).json({ error: 'Content not found' });
  }
  if (parent.status !== 'DRAFT') {
    return res.status(422).json({
      error: `This content is ${parent.status.toLowerCase().replace('_', ' ')} and can no longer take new assets — ask the Media OS team to send it back to draft if it needs changes.`,
    });
  }
  const record = {
    id: createId(),
    contentId: parsed.data.contentId,
    kind: parsed.data.kind,
    name: parsed.data.name,
    url: parsed.data.url || null,
    rightsStatus: parsed.data.rightsStatus || 'PENDING_REVIEW',
    rightsNote: parsed.data.rightsNote || null,
    createdAt: new Date().toISOString(),
  };
  store.mediaAssets.push(record);
  await persistMediaAsset(record);
  await appendEvent('MEDIA_ASSET_CREATED', {
    source: 'media-os-creator',
    actor: actorOf(req),
    entityType: 'MEDIA_ASSET',
    entityId: record.id,
    details: { name: record.name, kind: record.kind, rightsStatus: record.rightsStatus },
  });
  return res.status(201).json({ data: publicAsset(record) });
});

export default router;
