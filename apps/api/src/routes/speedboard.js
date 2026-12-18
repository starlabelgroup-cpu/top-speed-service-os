import { Router } from 'express';
import { createHash, randomBytes } from 'node:crypto';
import { DATABASE_ENABLED, db } from '../db/client.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { MANAGER_ROLES, STAFF_ROLES } from '../config/security.js';
import { qrPngBuffer } from '../services/qrPng.js';

/**
 * SpeedBoard OS — production integrated module (Leg D, 2026-12-14,
 * APR-20261214-045 "the Owner approved SpeedBoard full").
 *
 * Built from the pilot spec (README + reference zip, reference only —
 * no pilot code run or copied) and coordinated with the Leg A/B
 * campaign pack: catalog SB-01..SB-12 titles, CTAs and landing URLs
 * match registry.json exactly. Leg C's public placements page stays
 * at /speedboard; this module is the operating system behind it,
 * console at /speedboard-os, System Map Area 132.
 *
 * Public (scoped paths only — shared-prefix auth trap respected):
 *   GET  /speedboard/catalog          SB-01..12 + gates + consent version
 *   GET  /speedboard/boards/:id       one ACTIVE board + its 12 slots
 *   GET  /speedboard/q/:slot          record scan EVENT, 302 to landing
 *                                     (flagship /q/:slot rewrites here)
 *   GET  /speedboard/qr/:slot.png     real QR PNG of the /q/:slot URL
 *                                     (flagship /qr/:slot.png rewrites here)
 *   POST /speedboard/requests         consent-gated request intake.
 *                                     A request is NOT a confirmed
 *                                     appointment — staff contact,
 *                                     schedule and confirm separately.
 *   POST /speedboard/gated/:feature   exact gate answer (403) for
 *                                     dispatch / parts-checkout /
 *                                     membership-enrollment / payments.
 * Admin (Service OS session + role; no shared admin key):
 *   GET/POST /speedboard/admin/boards            (manager)
 *   POST     /speedboard/admin/boards/:id/status (manager)
 *   GET      /speedboard/admin/requests          (staff)
 *   PATCH    /speedboard/admin/requests/:id      (staff, transitions)
 *   DELETE   /speedboard/admin/requests/:id      (manager, data deletion)
 *   GET      /speedboard/admin/analytics         (staff; events, not
 *                                     people; no revenue invented)
 *   GET      /speedboard/admin/audit             (manager)
 *
 * Production basics the pilot lacked, now in: role auth (existing
 * Service OS sessions — Master/manager/staff tiers), per-IP rate
 * limits on public intake + scans, append-only audit log (no request
 * PII in audit detail), consent versioning stored per request,
 * separate marketing opt-in, data-deletion endpoint, honeypot +
 * validation. Persistence: Prisma tables (migration
 * 20261214220000_speedboard_os) when DATABASE_URL is set; an
 * in-memory fallback keeps local/skeleton runs honest and labelled
 * (`storage` field) — production runs on the database.
 *
 * GATED EXACTLY (named, never faked): dispatch into Book OS/Field
 * Pro, parts checkout inside SpeedBoard (SB-03 links to the existing
 * Appliance Plus parts store), membership enrollment (SB-12 is
 * PROPOSED interest-only — no price/priority/discount/coverage),
 * payments, customer accounts, external notifications. Host
 * permission is required per physical board before placement;
 * nothing here prints, places, publishes or spends.
 */

const router = Router();
const WEB = (process.env.PUBLIC_WEB_BASE || 'https://topspeedserviceos.com').replace(/\/$/, '');
export const SPEEDBOARD_CONSENT_VERSION = 'speedboard-consent-v1-2026-12-14';
const CONSENT_TEXT = 'I agree Top Speed Appliance may contact me about this request by phone, text or email. I understand this request is not a confirmed appointment — Top Speed will contact me to schedule and confirm.';

const CATALOG = [
  { id: 'SB-01', title: 'APPLIANCE REPAIR', cta: 'BOOK REPAIR', landing: `${WEB}/book?utm_source=speedboard&utm_medium=board&utm_campaign=SB-01&utm_content=appliance-repair` },
  { id: 'SB-02', title: 'APPLIANCE INSTALLATION', cta: 'SCHEDULE INSTALL', landing: `${WEB}/book?utm_source=speedboard&utm_medium=board&utm_campaign=SB-02&utm_content=appliance-installation` },
  { id: 'SB-03', title: 'APPLIANCE PARTS', cta: 'SHOP PARTS', landing: 'https://appliance-plus-app.vercel.app/parts?utm_source=speedboard&utm_medium=board&utm_campaign=SB-03' },
  { id: 'SB-04', title: 'WASHER & DRYER SERVICE', cta: 'BOOK LAUNDRY', landing: `${WEB}/book?utm_source=speedboard&utm_medium=board&utm_campaign=SB-04&utm_content=washer-dryer` },
  { id: 'SB-05', title: 'REFRIGERATOR SERVICE', cta: 'BOOK REFRIGERATOR', landing: `${WEB}/book?utm_source=speedboard&utm_medium=board&utm_campaign=SB-05&utm_content=refrigerator` },
  { id: 'SB-06', title: 'RANGE & OVEN SERVICE', cta: 'BOOK RANGE / OVEN', landing: `${WEB}/book?utm_source=speedboard&utm_medium=board&utm_campaign=SB-06&utm_content=range-oven` },
  { id: 'SB-07', title: 'DISHWASHER SERVICE', cta: 'BOOK DISHWASHER', landing: `${WEB}/book?utm_source=speedboard&utm_medium=board&utm_campaign=SB-07&utm_content=dishwasher` },
  { id: 'SB-08', title: 'MICROWAVE SERVICE', cta: 'BOOK MICROWAVE', landing: `${WEB}/book?utm_source=speedboard&utm_medium=board&utm_campaign=SB-08&utm_content=microwave` },
  { id: 'SB-09', title: 'GARBAGE DISPOSAL SERVICE', cta: 'BOOK DISPOSAL', landing: `${WEB}/book?utm_source=speedboard&utm_medium=board&utm_campaign=SB-09&utm_content=garbage-disposal` },
  { id: 'SB-10', title: 'APPLIANCE MAINTENANCE', cta: 'SCHEDULE MAINTENANCE', landing: `${WEB}/book?utm_source=speedboard&utm_medium=board&utm_campaign=SB-10&utm_content=maintenance` },
  { id: 'SB-11', title: 'CUSTOMER PLATFORMS', cta: 'ACCESS PLATFORMS', landing: `${WEB}/customer-os?utm_source=speedboard&utm_medium=board&utm_campaign=SB-11` },
  { id: 'SB-12', title: 'SERVICE MEMBERSHIP', cta: 'REGISTER INTEREST', landing: `${WEB}/book?utm_source=speedboard&utm_medium=board&utm_campaign=SB-12&utm_content=membership-interest`, proposed: true },
];
const catalogById = new Map(CATALOG.map((c) => [c.id, c]));

const GATES = {
  dispatch: 'SpeedBoard requests are not auto-dispatched. Staff review each request and create/schedule the real booking in Book OS; Field Pro/Network Pro dispatch unlocks only when the Owner approves the SpeedBoard-to-Book-OS adapter with idempotency and reconciliation.',
  'parts-checkout': 'No parts checkout inside SpeedBoard. SB-03 links to the existing Appliance Plus parts store; in-board cart/checkout unlocks only with a confirmed Appliance Plus commerce contract approved by the Owner.',
  'membership-enrollment': 'SB-12 Service Membership is PROPOSED interest-only: not offered, sold, priced or promised. Enrollment unlocks only after the Owner adopts membership terms and pricing.',
  payments: 'SpeedBoard takes no payments and stores no card data. Payment unlocks only through the existing Service OS payments flow on a confirmed booking, approved by the Owner.',
  notifications: 'No external email/SMS is sent by SpeedBoard intake. Staff contact requesters directly; automated notifications unlock only on an approved sender template/flow.',
};

// ─── storage (Prisma in production, labelled in-memory fallback) ───
const mem = { boards: [], slots: [], scans: [], requests: [], audit: [] };
const storageMode = () => (DATABASE_ENABLED ? 'database' : 'in-memory-skeleton');
const newId = () => randomBytes(9).toString('hex');
const slotCodeFor = (catalogId) => `${catalogId.replace('-', '')}-${randomBytes(4).toString('hex').toUpperCase()}`;

async function audit(action, actor, detail = {}) {
  const row = { id: newId(), action, actorId: actor?.id || null, actorEmail: actor?.email || null, detail, createdAt: new Date() };
  if (DATABASE_ENABLED) {
    try { await db().speedBoardAudit.create({ data: row }); return; } catch (e) { console.error('speedboard audit failed', e?.message); }
  }
  mem.audit.unshift(row);
}

// ─── rate limit (per-IP token bucket; serverless instances each hold
// their own bucket, on top of the API-wide generalRateLimit) ───
const buckets = new Map();
function rateLimit(key, limit, windowMs) {
  return (req, res, next) => {
    const ip = String(req.headers['x-forwarded-for'] || req.ip || 'unknown').split(',')[0].trim();
    const id = `${key}:${createHash('sha256').update(ip).digest('hex').slice(0, 16)}`;
    const now = Date.now();
    const bucket = (buckets.get(id) || []).filter((t) => now - t < windowMs);
    if (bucket.length >= limit) {
      return res.status(429).json({ error: 'Too many requests — please wait a few minutes or call (844) 460-7038.', code: 'SPEEDBOARD_RATE_LIMITED' });
    }
    bucket.push(now);
    buckets.set(id, bucket);
    if (buckets.size > 5000) buckets.clear();
    return next();
  };
}
const scanLimit = rateLimit('scan', 120, 60_000);
const intakeLimit = rateLimit('intake', 5, 10 * 60_000);

// Resolve a slot param: SB-01..SB-12 = default catalog slots;
// otherwise a custom board slot code (must be on an ACTIVE board).
async function resolveSlot(param) {
  const key = String(param || '').trim().toUpperCase();
  if (catalogById.has(key)) return { slotCode: key, catalogId: key, boardId: null, landing: catalogById.get(key).landing };
  if (DATABASE_ENABLED) {
    const slot = await db().speedBoardSlot.findUnique({ where: { code: key }, include: { board: true } });
    if (!slot || !slot.active || !slot.board?.active) return null;
    return { slotCode: slot.code, catalogId: slot.catalogId, boardId: slot.boardId, landing: catalogById.get(slot.catalogId)?.landing };
  }
  const slot = mem.slots.find((s) => s.code === key && s.active);
  const board = slot && mem.boards.find((b) => b.id === slot.boardId && b.active);
  if (!slot || !board) return null;
  return { slotCode: slot.code, catalogId: slot.catalogId, boardId: slot.boardId, landing: catalogById.get(slot.catalogId)?.landing };
}

const managerOnly = [authenticate, requireRole(...MANAGER_ROLES)];
const staffOnly = [authenticate, requireRole(...STAFF_ROLES)];

// ─── public ───
router.get('/speedboard/catalog', (req, res) => {
  res.json({
    service: 'speedboard-os',
    approval: 'APR-20261214-045',
    offer: '$99 diagnostic credited toward $210 flat labor · parts separate · no work without an approved written quote',
    hours: 'Mon–Fri 8am–7pm · Florida service area',
    phone: '(844) 460-7038',
    consentVersion: SPEEDBOARD_CONSENT_VERSION,
    consentText: CONSENT_TEXT,
    requestNotice: 'A SpeedBoard request is not a confirmed appointment. Top Speed contacts you to schedule and confirm.',
    catalog: CATALOG.map((c) => ({
      ...c,
      status: c.proposed ? 'PROPOSED-interest-only' : 'ready-not-launched',
      scanUrl: `${WEB}/q/${c.id}`,
      qrPngUrl: `${WEB}/qr/${c.id}.png`,
    })),
    gates: GATES,
    storage: storageMode(),
  });
});

router.get('/speedboard/boards/:id', async (req, res) => {
  try {
    if (DATABASE_ENABLED) {
      const board = await db().speedBoardBoard.findUnique({ where: { id: String(req.params.id) }, include: { slots: { orderBy: { catalogId: 'asc' } } } });
      if (!board || !board.active) return res.status(404).json({ error: 'Board not found or inactive' });
      return res.json({ board: { id: board.id, name: board.name, location: board.location, active: board.active }, slots: board.slots.map((s) => ({ code: s.code, catalogId: s.catalogId, title: catalogById.get(s.catalogId)?.title, scanUrl: `${WEB}/q/${s.code}`, qrPngUrl: `${WEB}/qr/${s.code}.png` })) });
    }
    const board = mem.boards.find((b) => b.id === req.params.id && b.active);
    if (!board) return res.status(404).json({ error: 'Board not found or inactive' });
    return res.json({ board, slots: mem.slots.filter((s) => s.boardId === board.id).map((s) => ({ code: s.code, catalogId: s.catalogId, title: catalogById.get(s.catalogId)?.title, scanUrl: `${WEB}/q/${s.code}`, qrPngUrl: `${WEB}/qr/${s.code}.png` })) });
  } catch (e) { console.error('speedboard board read failed', e?.message); return res.status(503).json({ error: 'Board could not be read — no data shown rather than a stale board.' }); }
});

router.get('/speedboard/q/:slot', scanLimit, async (req, res) => {
  try {
    const slot = await resolveSlot(req.params.slot);
    if (!slot?.landing) return res.status(404).json({ error: 'Unknown or inactive SpeedBoard slot' });
    const event = { id: newId(), slotCode: slot.slotCode, catalogId: slot.catalogId, boardId: slot.boardId, createdAt: new Date() };
    if (DATABASE_ENABLED) await db().speedBoardScan.create({ data: event });
    else mem.scans.push(event);
    return res.redirect(302, slot.landing);
  } catch (e) { console.error('speedboard scan failed', e?.message); return res.status(503).json({ error: 'Scan could not be recorded — please book at topspeedserviceos.com/book or call (844) 460-7038.' }); }
});

router.get('/speedboard/qr/:slot.png', async (req, res) => {
  try {
    const slot = await resolveSlot(req.params.slot);
    if (!slot) return res.status(404).json({ error: 'Unknown or inactive SpeedBoard slot' });
    const png = qrPngBuffer(`${WEB}/q/${slot.slotCode}`);
    res.set({ 'Content-Type': 'image/png', 'Cross-Origin-Resource-Policy': 'cross-origin', 'Cache-Control': 'public, max-age=86400' });
    return res.send(png);
  } catch (e) { console.error('speedboard qr failed', e?.message); return res.status(500).json({ error: 'QR could not be generated' }); }
});

router.post('/speedboard/requests', intakeLimit, async (req, res) => {
  const d = req.body || {};
  if (d.website) return res.status(400).json({ error: 'Invalid submission' }); // honeypot
  const slotParam = String(d.slot || '').trim();
  const name = String(d.name || '').trim();
  const contact = String(d.contact || '').trim();
  const details = String(d.details || '').trim();
  if (!slotParam || name.length < 2 || name.length > 120) return res.status(400).json({ error: 'Name and board slot are required' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) && !/^[+0-9() .-]{7,25}$/.test(contact)) return res.status(400).json({ error: 'A valid phone or email is required so Top Speed can contact you' });
  if (details.length < 3 || details.length > 1000) return res.status(400).json({ error: 'Please add a short description (up to 1000 characters). Do not include sensitive details.' });
  if (d.consent !== true) return res.status(400).json({ error: 'Contact consent is required', consentVersion: SPEEDBOARD_CONSENT_VERSION });
  if (d.consentVersion && d.consentVersion !== SPEEDBOARD_CONSENT_VERSION) return res.status(409).json({ error: 'Consent text has updated — please review and resubmit', consentVersion: SPEEDBOARD_CONSENT_VERSION });
  try {
    const slot = await resolveSlot(slotParam);
    if (!slot) return res.status(404).json({ error: 'Unknown or inactive SpeedBoard slot' });
    const row = {
      id: newId(), slotCode: slot.slotCode, catalogId: slot.catalogId, boardId: slot.boardId,
      name, contact, details, marketing: d.marketing === true,
      consentVersion: SPEEDBOARD_CONSENT_VERSION, status: 'requested',
      statusHistory: [{ status: 'requested', at: new Date().toISOString(), by: 'customer' }],
      createdAt: new Date(), updatedAt: new Date(),
    };
    if (DATABASE_ENABLED) await db().speedBoardRequest.create({ data: row });
    else mem.requests.unshift(row);
    await audit('request.created', null, { requestId: row.id, catalogId: row.catalogId, slotCode: row.slotCode });
    return res.status(201).json({
      id: row.id, status: 'requested', catalogId: row.catalogId,
      notice: 'Request received — this is NOT a confirmed appointment. Top Speed will contact you Mon–Fri 8am–7pm to schedule and confirm. For urgent help call (844) 460-7038.',
      consentVersion: SPEEDBOARD_CONSENT_VERSION,
    });
  } catch (e) { console.error('speedboard request failed', e?.message); return res.status(503).json({ error: 'Request could not be saved — please book at topspeedserviceos.com/book or call (844) 460-7038.' }); }
});

router.post('/speedboard/gated/:feature', (req, res) => {
  const gate = GATES[String(req.params.feature || '')];
  if (!gate) return res.status(404).json({ error: 'Unknown SpeedBoard feature' });
  return res.status(403).json({ gated: true, feature: req.params.feature, reason: gate });
});

// ─── admin ───
router.get('/speedboard/admin/boards', managerOnly, async (req, res) => {
  try {
    if (DATABASE_ENABLED) {
      const boards = await db().speedBoardBoard.findMany({ include: { slots: { orderBy: { catalogId: 'asc' } } }, orderBy: { createdAt: 'desc' } });
      return res.json({ boards, storage: storageMode() });
    }
    return res.json({ boards: mem.boards.map((b) => ({ ...b, slots: mem.slots.filter((s) => s.boardId === b.id) })), storage: storageMode() });
  } catch (e) { console.error('speedboard boards failed', e?.message); return res.status(503).json({ error: 'Boards could not be read from the database — no list shown rather than a stale one.' }); }
});

router.post('/speedboard/admin/boards', managerOnly, async (req, res) => {
  const name = String(req.body?.name || '').trim();
  const location = String(req.body?.location || '').trim();
  if (name.length < 2 || name.length > 160 || location.length < 2 || location.length > 240) {
    return res.status(400).json({ error: 'Board name and host location are required (written host permission must be on file before placement)' });
  }
  try {
    const board = { id: newId(), name, location, active: true, createdAt: new Date(), updatedAt: new Date() };
    const slots = CATALOG.map((c) => ({ id: newId(), boardId: board.id, code: slotCodeFor(c.id), catalogId: c.id, active: true, createdAt: new Date() }));
    if (DATABASE_ENABLED) {
      await db().speedBoardBoard.create({ data: board });
      await db().speedBoardSlot.createMany({ data: slots });
    } else { mem.boards.unshift(board); mem.slots.push(...slots); }
    await audit('board.created', req.user, { boardId: board.id, name });
    return res.status(201).json({ board, slots: slots.map((s) => ({ ...s, scanUrl: `${WEB}/q/${s.code}`, qrPngUrl: `${WEB}/qr/${s.code}.png` })) });
  } catch (e) { console.error('speedboard board create failed', e?.message); return res.status(503).json({ error: 'Board could not be created — nothing was saved.' }); }
});

router.post('/speedboard/admin/boards/:id/status', managerOnly, async (req, res) => {
  if (typeof req.body?.active !== 'boolean') return res.status(400).json({ error: 'active boolean required' });
  try {
    if (DATABASE_ENABLED) {
      const board = await db().speedBoardBoard.update({ where: { id: String(req.params.id) }, data: { active: req.body.active } }).catch(() => null);
      if (!board) return res.status(404).json({ error: 'Board not found' });
    } else {
      const board = mem.boards.find((b) => b.id === req.params.id);
      if (!board) return res.status(404).json({ error: 'Board not found' });
      board.active = req.body.active;
    }
    await audit('board.status', req.user, { boardId: String(req.params.id), active: req.body.active });
    return res.json({ ok: true });
  } catch (e) { console.error('speedboard board status failed', e?.message); return res.status(503).json({ error: 'Board status could not be saved.' }); }
});

router.get('/speedboard/admin/requests', staffOnly, async (req, res) => {
  try {
    if (DATABASE_ENABLED) {
      const requests = await db().speedBoardRequest.findMany({ orderBy: { createdAt: 'desc' }, take: 500 });
      return res.json({ requests, storage: storageMode() });
    }
    return res.json({ requests: mem.requests, storage: storageMode() });
  } catch (e) { console.error('speedboard requests failed', e?.message); return res.status(503).json({ error: 'Requests could not be read from the database — no list shown rather than a stale one.' }); }
});

const TRANSITIONS = { requested: ['contacted', 'cancelled'], contacted: ['scheduled', 'cancelled'], scheduled: ['completed', 'cancelled'], completed: [], cancelled: [] };
router.patch('/speedboard/admin/requests/:id', staffOnly, async (req, res) => {
  const status = String(req.body?.status || '');
  try {
    let current = null;
    if (DATABASE_ENABLED) current = await db().speedBoardRequest.findUnique({ where: { id: String(req.params.id) } });
    else current = mem.requests.find((r) => r.id === req.params.id);
    if (!current) return res.status(404).json({ error: 'Request not found' });
    if (!TRANSITIONS[current.status]?.includes(status)) return res.status(409).json({ error: `Cannot move ${current.status} → ${status}`, allowed: TRANSITIONS[current.status] || [] });
    const fromStatus = current.status;
    const history = [...(Array.isArray(current.statusHistory) ? current.statusHistory : []), { status, at: new Date().toISOString(), by: req.user?.email || req.user?.id || 'staff' }];
    if (DATABASE_ENABLED) await db().speedBoardRequest.update({ where: { id: current.id }, data: { status, statusHistory: history } });
    else { current.status = status; current.statusHistory = history; current.updatedAt = new Date(); }
    await audit('request.status', req.user, { requestId: current.id, from: fromStatus, to: status });
    return res.json({ ok: true, id: current.id, status });
  } catch (e) { console.error('speedboard request patch failed', e?.message); return res.status(503).json({ error: 'Request status could not be saved.' }); }
});

// Data deletion: manager-only, hard delete of the request row; the
// audit trail keeps only the id + catalog slot (no PII).
router.delete('/speedboard/admin/requests/:id', managerOnly, async (req, res) => {
  try {
    let current = null;
    if (DATABASE_ENABLED) {
      current = await db().speedBoardRequest.findUnique({ where: { id: String(req.params.id) } });
      if (!current) return res.status(404).json({ error: 'Request not found' });
      await db().speedBoardRequest.delete({ where: { id: current.id } });
    } else {
      const idx = mem.requests.findIndex((r) => r.id === req.params.id);
      if (idx < 0) return res.status(404).json({ error: 'Request not found' });
      [current] = mem.requests.splice(idx, 1);
    }
    await audit('request.deleted', req.user, { requestId: current.id, catalogId: current.catalogId });
    return res.json({ ok: true, deleted: current.id });
  } catch (e) { console.error('speedboard request delete failed', e?.message); return res.status(503).json({ error: 'Request could not be deleted — it may still exist; retry or escalate.' }); }
});

router.get('/speedboard/admin/analytics', staffOnly, async (req, res) => {
  try {
    let scans = mem.scans; let requests = mem.requests;
    if (DATABASE_ENABLED) {
      [scans, requests] = await Promise.all([
        db().speedBoardScan.findMany({ select: { slotCode: true, catalogId: true, boardId: true } }),
        db().speedBoardRequest.findMany({ select: { slotCode: true, catalogId: true, boardId: true, status: true } }),
      ]);
    }
    const byCatalog = CATALOG.map((c) => ({
      catalogId: c.id, title: c.title,
      scanEvents: scans.filter((s) => s.catalogId === c.id).length,
      requestEvents: requests.filter((r) => r.catalogId === c.id).length,
      completedRequests: requests.filter((r) => r.catalogId === c.id && r.status === 'completed').length,
    }));
    return res.json({
      note: 'Counts are EVENTS (scans/requests recorded), not unique people. No revenue is attributed — SpeedBoard takes no payments.',
      totals: { scanEvents: scans.length, requestEvents: requests.length, completedRequests: requests.filter((r) => r.status === 'completed').length },
      byCatalog, storage: storageMode(),
    });
  } catch (e) { console.error('speedboard analytics failed', e?.message); return res.status(503).json({ error: 'Analytics could not be read — no numbers shown rather than invented ones.' }); }
});

router.get('/speedboard/admin/audit', managerOnly, async (req, res) => {
  try {
    if (DATABASE_ENABLED) {
      const auditRows = await db().speedBoardAudit.findMany({ orderBy: { createdAt: 'desc' }, take: 200 });
      return res.json({ audit: auditRows, storage: storageMode() });
    }
    return res.json({ audit: mem.audit.slice(0, 200), storage: storageMode() });
  } catch (e) { console.error('speedboard audit read failed', e?.message); return res.status(503).json({ error: 'Audit log could not be read.' }); }
});

export default router;
