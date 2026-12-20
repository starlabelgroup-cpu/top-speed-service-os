/**
 * Speed Print — Internal Branding & Print Production Operations (Area 151)
 *
 * Built EXACTLY from the Owner's supplied Speed Print codex project + Full
 * Specification PDF (2026-12-17 23:28 EST: "Build Speed Print exactly as
 * the code + spec say — full package"). The codex stack is a standalone
 * TypeScript monorepo (React/Vite -> Express -> Prisma -> PostgreSQL);
 * docs/ARCHITECTURE.md defines the components and this flagship port
 * implements the same system on the Service OS API:
 *
 *   - apps/api/src/server.ts endpoints, behaviour-for-behaviour:
 *     dashboard, requests (create/list/status), jobs (create/list),
 *     assets, inventory + movements (same transaction math, including
 *     the ADJUST delta rule), campaigns, and the Speedy AI brief
 *     endpoint returning the package's own rule-based starter brief.
 *   - prisma/schema.prisma data model implemented faithfully: User,
 *     Brand, BrandAsset, PrintTemplate, PrintRequest, PrintJob,
 *     InventoryItem, InventoryMovement, Campaign, Approval, AuditLog —
 *     same fields, enums, defaults and indexes (store-level).
 *   - prisma/seed.ts seeded exactly: the Top Speed Appliance brand
 *     (#D71920 / #111111 / #FFFFFF), the Internal Administrator user
 *     (admin@topspeed.local, ADMIN) and the five seed inventory items
 *     with the seed's own ids.
 *   - docs/ARCHITECTURE.md "Suggested API additions", all nine:
 *     requests approve/reject, jobs quality-check/deliver, reports
 *     costs/turnaround, asset versions, campaign qr-test, audit.
 *   - docs/ARCHITECTURE.md "Production data model extensions":
 *     vendors, vehicle profiles, employee uniform-issue records, file
 *     version records (asset versions), cost line items (job costs),
 *     delivery records, notification events.
 *
 * SCOPE RESTRICTION (spec section 1 — part of the spec, enforced):
 * Speed Print is an internal department ONLY. It is not a public print
 * shop: no public accounts, no external ordering, no marketplace.
 * EVERY route except /health is behind the staff gate per-route
 * (authenticate + requireCompany + STAFF_ROLES), exactly like Area 149.
 * There is deliberately NO router-level auth middleware — this router
 * mounts at the shared /api/v1 prefix and an unscoped gate would wall
 * every router after it (2026-11-17 incident). Signed-out calls answer
 * 401 with no data. The page is noindex and never linked publicly.
 *
 * Persistence is the flagship serverless pattern (in-memory store;
 * records persist for the life of the function instance — the same
 * stated limitation as Areas 146/148/149; no external DB is claimed).
 * The codex's development identity placeholder (x-dev-user-id) is NOT
 * carried over: spec section 13 requires replacing it with secure
 * session auth before deployment, and the flagship staff session is
 * that replacement. The actor for new requests is the signed-in staff
 * user (matched to a Speed Print user by email), falling back to the
 * first active user exactly as server.ts does.
 *
 * Fly Book connection (Area 147): the 14 registered pieces are read
 * live from data/flyBook.js and exposed as producible print templates
 * (GET /speed-print/templates, GET /speed-print/fly-book) and can be
 * turned into internal print requests (POST
 * /speed-print/requests/from-fly-book/:pieceId). Fly Book itself is
 * not changed; bookings/scans still attribute in Book OS / Fly Book.
 *
 * Speedy AI (spec section 7): AI assists only. Nothing here publishes
 * artwork, invents claims, alters contact details or releases a print
 * job — approvals are human, recorded in Approval + AuditLog.
 */
import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { FLY_BOOK_PIECES, FLY_BOOK_META } from '../data/flyBook.js';
import { FLYER_CAMPAIGNS } from '../data/flyerCampaigns.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

// ---------------------------------------------------------------- store
const cuid = () => 'c' + randomUUID().replace(/-/g, '').slice(0, 24);
const now = () => new Date().toISOString();

const REQUEST_STATUSES = ['DRAFT', 'SUBMITTED', 'NEEDS_INFO', 'APPROVED', 'REJECTED', 'IN_PRODUCTION', 'READY', 'DELIVERED', 'CANCELLED'];
const JOB_STATUSES = ['QUEUED', 'PREPRESS', 'PRINTING', 'FINISHING', 'QUALITY_CHECK', 'READY_FOR_PICKUP', 'DELIVERED', 'OUTSOURCED', 'ON_HOLD'];
const ASSET_STATUSES = ['DRAFT', 'IN_REVIEW', 'APPROVED', 'ARCHIVED'];
const PRIORITIES = ['LOW', 'NORMAL', 'HIGH', 'URGENT'];
const MOVEMENT_TYPES = ['RECEIVE', 'CONSUME', 'ADJUST', 'RETURN'];
const USER_ROLES = ['OWNER', 'ADMIN', 'BRAND_MANAGER', 'DESIGNER', 'PRODUCTION', 'TECHNICIAN', 'VIEWER'];
const PRINT_CATEGORIES = ['FLYER', 'DOOR_HANGER', 'BUSINESS_CARD', 'UNIFORM', 'VEHICLE_GRAPHIC', 'SERVICE_DOCUMENT', 'SIGN', 'MAILER', 'QR_MATERIAL', 'OTHER'];

const db = {
  users: [], brands: [], assets: [], templates: [], requests: [], jobs: [],
  inventory: [], movements: [], campaigns: [], approvals: [], audit: [],
  vendors: [], vehicles: [], uniformIssues: [], deliveries: [], notifications: [],
};

// prisma/seed.ts, exactly: brand upsert, admin user upsert, five
// inventory upserts with the seed's own id formula.
function seed() {
  if (!db.brands.some(b => b.name === 'Top Speed Appliance')) {
    db.brands.push({ id: 'seed-brand-top-speed-appliance', name: 'Top Speed Appliance', description: 'Primary service brand. Internal brand system.', primaryHex: '#D71920', darkHex: '#111111', lightHex: '#FFFFFF', createdAt: now() });
  }
  if (!db.users.some(u => u.email === 'admin@topspeed.local')) {
    db.users.push({ id: 'seed-internal-administrator', name: 'Internal Administrator', email: 'admin@topspeed.local', role: 'ADMIN', active: true, createdAt: now() });
  }
  const materials = [
    ['Letter paper', 'PAPER', 'ream', 4, 2],
    ['Gloss flyer stock', 'PAPER', 'sheet', 0, 100],
    ['Door hanger stock', 'PAPER', 'sheet', 0, 100],
    ['Black ink/toner', 'INK', 'cartridge', 1, 1],
    ['Color ink/toner', 'INK', 'cartridge', 1, 1],
  ];
  for (const [name, category, unit, onHand, reorderPoint] of materials) {
    const id = `seed-${name.toLowerCase().replaceAll(' ', '-')}`;
    if (!db.inventory.some(i => i.id === id)) {
      db.inventory.push({ id, name, category, unit, onHand, reorderPoint, unitCost: null, supplier: null, updatedAt: now() });
    }
  }
}
seed();

function audit(actorId, action, entityType, entityId, metadata) {
  db.audit.unshift({ id: cuid(), actorId: actorId || null, action, entityType, entityId, metadata: metadata || null, createdAt: now() });
}
function notify(type, message, entityType, entityId) {
  db.notifications.unshift({ id: cuid(), type, message, entityType, entityId, createdAt: now() });
}
function actorOf(req) {
  const email = req.user && req.user.email;
  if (email) { const u = db.users.find(x => x.email === email && x.active); if (u) return u; }
  return db.users.find(x => x.active) || null; // server.ts: first active user
}
const byId = (arr, id) => arr.find(x => x.id === id);
function requestView(r) {
  return { ...r, requester: byId(db.users, r.requesterId) || null, template: r.templateId ? byId(db.templates, r.templateId) || null : null, jobs: db.jobs.filter(j => j.requestId === r.id) };
}
function jobView(j) {
  return { ...j, request: byId(db.requests, j.requestId) || null, assignedTo: j.assignedToId ? byId(db.users, j.assignedToId) || null : null };
}

// ------------------------------------------------------------- health
router.get('/speed-print/health', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ data: { status: 'ok', system: 'speed-print', area: 151, version: '1.0.0', scope: 'INTERNAL ONLY — internal branding & print production; not a public print shop' } });
});

// ---------------------------------------------------------- dashboard
router.get('/speed-print/dashboard', ...staffGate, (req, res) => {
  const requests = db.requests.length;
  const activeJobs = db.jobs.filter(j => j.status !== 'DELIVERED').length;
  const lowStock = db.inventory.filter(i => i.onHand <= i.reorderPoint).length;
  res.json({ data: { requests, activeJobs, lowStock, campaigns: db.campaigns.length } });
});

// ------------------------------------------------------------- users
router.get('/speed-print/users', ...staffGate, (req, res) => res.json({ data: db.users }));
router.post('/speed-print/users', ...staffGate, (req, res) => {
  const { name, email, role } = req.body || {};
  if (!name || !email) return res.status(400).json({ error: 'name and email required' });
  if (role && !USER_ROLES.includes(role)) return res.status(400).json({ error: 'Invalid role' });
  if (db.users.some(u => u.email === email)) return res.status(409).json({ error: 'A user with that email already exists.' });
  const user = { id: cuid(), name, email, role: role || 'VIEWER', active: true, createdAt: now() };
  db.users.push(user);
  audit(actorOf(req)?.id, 'USER_CREATED', 'User', user.id, { role: user.role });
  res.status(201).json({ data: user });
});
router.patch('/speed-print/users/:id', ...staffGate, (req, res) => {
  const user = byId(db.users, req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const { role, active, name } = req.body || {};
  if (role && !USER_ROLES.includes(role)) return res.status(400).json({ error: 'Invalid role' });
  if (role) user.role = role;
  if (typeof active === 'boolean') user.active = active;
  if (name) user.name = name;
  audit(actorOf(req)?.id, 'USER_UPDATED', 'User', user.id, { role: user.role, active: user.active });
  res.json({ data: user });
});

// ------------------------------------------------------------ brands
router.get('/speed-print/brands', ...staffGate, (req, res) => {
  res.json({ data: db.brands.map(b => ({ ...b, assets: db.assets.filter(a => a.brandId === b.id) })) });
});

// ---------------------------------------------------------- templates
// PrintTemplate rows plus the Fly Book (Area 147) pieces mapped into
// the print catalog per the spec's inventory model: FLYER pieces are
// FLYER templates, hangers are DOOR_HANGER templates, each carrying
// its approved QR destination as the tracking URL.
const FLY_BOOK_CATEGORY = { 'Flyer': 'FLYER', 'Door hanger': 'DOOR_HANGER' };
function flyBookTemplate(p) {
  return {
    id: 'flybook-' + p.id.toLowerCase(), source: 'FLY_BOOK', flyBookId: p.id,
    name: p.name, category: FLY_BOOK_CATEGORY[p.type] || 'OTHER', type: p.type, size: p.size,
    dimensions: p.size, door: p.door, play: p.play, qr: p.qr, trackingUrl: p.qr,
    pdf: p.pdf, png: p.png, status: p.status, producible: true, active: true,
  };
}
router.get('/speed-print/templates', ...staffGate, (req, res) => {
  res.json({ data: [...db.templates, ...FLYER_CAMPAIGNS.map(flyBookTemplate)] });
});
router.post('/speed-print/templates', ...staffGate, (req, res) => {
  const { name, category, dimensions, description, sourceUrl } = req.body || {};
  if (!name || !category) return res.status(400).json({ error: 'name and category required' });
  const t = { id: cuid(), name, category, dimensions: dimensions || null, description: description || null, sourceUrl: sourceUrl || null, active: true, createdAt: now() };
  db.templates.push(t);
  audit(actorOf(req)?.id, 'TEMPLATE_CREATED', 'PrintTemplate', t.id, null);
  res.status(201).json({ data: t });
});
router.get('/speed-print/fly-book', ...staffGate, (req, res) => {
  res.json({ data: { meta: { name: FLY_BOOK_META.name, area: FLY_BOOK_META.area, status: FLY_BOOK_META.status, counts: FLY_BOOK_META.counts }, pieces: FLYER_CAMPAIGNS.map(flyBookTemplate) } });
});

// ----------------------------------------------------------- requests
// packages/shared createPrintRequestSchema, rule for rule.
function validatePrintRequest(body) {
  const fieldErrors = {};
  const d = body || {};
  if (typeof d.title !== 'string' || d.title.length < 3 || d.title.length > 120) fieldErrors.title = ['Title must be 3-120 characters'];
  if (!PRINT_CATEGORIES.includes(d.category)) fieldErrors.category = ['Invalid category'];
  if (typeof d.description !== 'string' || d.description.length < 5 || d.description.length > 4000) fieldErrors.description = ['Description must be 5-4000 characters'];
  if (!Number.isInteger(d.quantity) || d.quantity < 1 || d.quantity > 100000) fieldErrors.quantity = ['Quantity must be a positive integer up to 100000'];
  if (d.dueDate !== undefined && (typeof d.dueDate !== 'string' || Number.isNaN(Date.parse(d.dueDate)))) fieldErrors.dueDate = ['Invalid datetime'];
  if (d.priority !== undefined && !PRIORITIES.includes(d.priority)) fieldErrors.priority = ['Invalid priority'];
  if (d.platform !== undefined && (typeof d.platform !== 'string' || d.platform.length > 80)) fieldErrors.platform = ['Platform too long'];
  if (d.destination !== undefined && (typeof d.destination !== 'string' || d.destination.length > 200)) fieldErrors.destination = ['Destination too long'];
  return Object.keys(fieldErrors).length ? fieldErrors : null;
}
router.get('/speed-print/requests', ...staffGate, (req, res) => {
  const list = [...db.requests].sort((a, b) => (PRIORITIES.indexOf(b.priority) - PRIORITIES.indexOf(a.priority)) || (a.createdAt < b.createdAt ? 1 : -1));
  res.json({ data: list.map(requestView) });
});
router.post('/speed-print/requests', ...staffGate, (req, res) => {
  const errors = validatePrintRequest(req.body);
  if (errors) return res.status(400).json({ error: 'Invalid request', details: { formErrors: [], fieldErrors: errors } });
  const requester = actorOf(req);
  if (!requester) return res.status(409).json({ error: 'Create an internal user before submitting requests.' });
  const d = req.body;
  const created = {
    id: cuid(), title: d.title, category: d.category, description: d.description,
    quantity: d.quantity, dueDate: d.dueDate ? new Date(d.dueDate).toISOString() : null,
    priority: d.priority || 'NORMAL', status: 'SUBMITTED', requesterId: requester.id,
    templateId: d.templateId || null, platform: d.platform || null, destination: d.destination || null,
    approvedBy: null, approvedAt: null, createdAt: now(), updatedAt: now(),
  };
  db.requests.push(created);
  audit(requester.id, 'PRINT_REQUEST_CREATED', 'PrintRequest', created.id, null);
  notify('REQUEST_CREATED', `Print request submitted: ${created.title}`, 'PrintRequest', created.id);
  res.status(201).json({ data: created });
});
router.post('/speed-print/requests/from-fly-book/:pieceId', ...staffGate, (req, res) => {
  const piece = FLY_BOOK_PIECES.find(p => p.id === req.params.pieceId) || FLYER_CAMPAIGNS.find(p => p.id === req.params.pieceId);
  if (!piece) return res.status(404).json({ error: 'Fly Book piece not found' });
  const requester = actorOf(req);
  if (!requester) return res.status(409).json({ error: 'Create an internal user before submitting requests.' });
  const quantity = Number.isInteger((req.body || {}).quantity) ? req.body.quantity : 100;
  const po = (req.body || {}).printOptions || {};
  const optNote = ['size', 'color', 'sides'].filter(k => typeof po[k] === 'string').map(k => k + '=' + po[k]).join(', ');
  const created = {
    id: cuid(), title: piece.name, category: FLY_BOOK_CATEGORY[piece.type] || 'OTHER',
    description: `${piece.hook || piece.name} — Fly Book ${piece.id} (${piece.play} play, ${piece.door} door). QR: ${piece.qr}${optNote ? ' Print options: ' + optNote + '.' : ''}`,
    quantity, dueDate: null, priority: 'NORMAL', status: 'SUBMITTED', requesterId: requester.id,
    templateId: 'flybook-' + piece.id.toLowerCase(), platform: 'Speed Flyers', destination: piece.qr,
    approvedBy: null, approvedAt: null, createdAt: now(), updatedAt: now(),
  };
  db.requests.push(created);
  audit(requester.id, 'PRINT_REQUEST_CREATED', 'PrintRequest', created.id, { source: 'FLY_BOOK', flyBookId: piece.id });
  res.status(201).json({ data: created });
});
router.patch('/speed-print/requests/:id/status', ...staffGate, (req, res) => {
  const allowed = ['NEEDS_INFO', 'APPROVED', 'REJECTED', 'IN_PRODUCTION', 'READY', 'DELIVERED', 'CANCELLED'];
  if (!allowed.includes((req.body || {}).status)) return res.status(400).json({ error: 'Invalid status' });
  const updated = byId(db.requests, req.params.id);
  if (!updated) return res.status(404).json({ error: 'Request not found' });
  updated.status = req.body.status; updated.updatedAt = now();
  if (req.body.status === 'APPROVED') { updated.approvedBy = actorOf(req)?.id || null; updated.approvedAt = now(); }
  audit(actorOf(req)?.id, 'REQUEST_STATUS_CHANGED', 'PrintRequest', updated.id, { status: req.body.status });
  res.json({ data: updated });
});
// ARCHITECTURE.md suggested additions: approve / reject with an
// Approval record (spec section 6 step 4 + section 9 controls).
function decide(req, res, decision) {
  const request = byId(db.requests, req.params.id);
  if (!request) return res.status(404).json({ error: 'Request not found' });
  const actor = actorOf(req);
  const approval = { id: cuid(), entityType: 'PrintRequest', entityId: request.id, decision, comments: (req.body || {}).comments || null, reviewerId: actor?.id || 'unknown', createdAt: now() };
  db.approvals.push(approval);
  request.status = decision === 'APPROVED' ? 'APPROVED' : 'REJECTED';
  if (decision === 'APPROVED') { request.approvedBy = actor?.id || null; request.approvedAt = now(); }
  request.updatedAt = now();
  audit(actor?.id, decision === 'APPROVED' ? 'REQUEST_APPROVED' : 'REQUEST_REJECTED', 'PrintRequest', request.id, { comments: approval.comments });
  notify(decision === 'APPROVED' ? 'REQUEST_APPROVED' : 'REQUEST_REJECTED', `Print request ${decision.toLowerCase()}: ${request.title}`, 'PrintRequest', request.id);
  res.json({ data: { request, approval } });
}
router.post('/speed-print/requests/:id/approve', ...staffGate, (req, res) => decide(req, res, 'APPROVED'));
router.post('/speed-print/requests/:id/reject', ...staffGate, (req, res) => decide(req, res, 'REJECTED'));

// --------------------------------------------------------------- jobs
router.get('/speed-print/jobs', ...staffGate, (req, res) => {
  res.json({ data: [...db.jobs].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).map(jobView) });
});
router.post('/speed-print/jobs', ...staffGate, (req, res) => {
  const { requestId, quantity, productionMode = 'IN_HOUSE', material, printer, assignedToId } = req.body || {};
  if (!requestId || !Number.isInteger(quantity) || quantity < 1) return res.status(400).json({ error: 'requestId and positive integer quantity required' });
  const request = byId(db.requests, requestId);
  if (!request) return res.status(404).json({ error: 'Request not found' });
  const job = { id: cuid(), requestId, status: 'QUEUED', assignedToId: assignedToId || null, productionMode, printer: printer || null, material: material || null, quantity, completedQty: 0, qualityNotes: null, startedAt: null, completedAt: null, costLines: [], createdAt: now(), updatedAt: now() };
  db.jobs.push(job);
  request.status = 'IN_PRODUCTION'; request.updatedAt = now();
  audit(actorOf(req)?.id, 'JOB_CREATED', 'PrintJob', job.id, { requestId });
  res.status(201).json({ data: job });
});
router.patch('/speed-print/jobs/:id/status', ...staffGate, (req, res) => {
  const job = byId(db.jobs, req.params.id);
  if (!job) return res.status(404).json({ error: 'Job not found' });
  if (!JOB_STATUSES.includes((req.body || {}).status)) return res.status(400).json({ error: 'Invalid status' });
  job.status = req.body.status;
  if (job.status === 'PRINTING' && !job.startedAt) job.startedAt = now();
  if (job.status === 'DELIVERED') job.completedAt = now();
  if (Number.isInteger((req.body || {}).completedQty)) job.completedQty = req.body.completedQty;
  job.updatedAt = now();
  audit(actorOf(req)?.id, 'JOB_STATUS_CHANGED', 'PrintJob', job.id, { status: job.status });
  res.json({ data: job });
});
// ARCHITECTURE.md suggested additions: quality-check / deliver.
router.post('/speed-print/jobs/:id/quality-check', ...staffGate, (req, res) => {
  const job = byId(db.jobs, req.params.id);
  if (!job) return res.status(404).json({ error: 'Job not found' });
  const { notes, completedQty, result } = req.body || {};
  if (notes) job.qualityNotes = notes;
  if (Number.isInteger(completedQty)) job.completedQty = completedQty;
  job.status = result === 'PASS' ? 'READY_FOR_PICKUP' : result === 'FAIL' ? 'ON_HOLD' : 'QUALITY_CHECK';
  job.updatedAt = now();
  audit(actorOf(req)?.id, 'JOB_QUALITY_CHECK', 'PrintJob', job.id, { result: result || 'RECORDED', completedQty: job.completedQty });
  res.json({ data: job });
});
router.post('/speed-print/jobs/:id/deliver', ...staffGate, (req, res) => {
  const job = byId(db.jobs, req.params.id);
  if (!job) return res.status(404).json({ error: 'Job not found' });
  const { recipient, location } = req.body || {};
  const delivery = { id: cuid(), jobId: job.id, requestId: job.requestId, recipient: recipient || null, location: location || null, deliveredBy: actorOf(req)?.id || null, deliveredAt: now() };
  db.deliveries.unshift(delivery);
  job.status = 'DELIVERED'; job.completedAt = now(); job.updatedAt = now();
  const request = byId(db.requests, job.requestId);
  if (request) { request.status = 'DELIVERED'; request.updatedAt = now(); }
  audit(actorOf(req)?.id, 'JOB_DELIVERED', 'PrintJob', job.id, { recipient, location });
  notify('JOB_DELIVERED', `Job delivered: ${request ? request.title : job.id}`, 'PrintJob', job.id);
  res.json({ data: { job, delivery } });
});
// Production data model extension: cost line items per job.
router.post('/speed-print/jobs/:id/costs', ...staffGate, (req, res) => {
  const job = byId(db.jobs, req.params.id);
  if (!job) return res.status(404).json({ error: 'Job not found' });
  const { label, amount } = req.body || {};
  if (!label || typeof amount !== 'number') return res.status(400).json({ error: 'label and numeric amount required' });
  const line = { id: cuid(), label, amount, createdAt: now() };
  job.costLines.push(line); job.updatedAt = now();
  audit(actorOf(req)?.id, 'JOB_COST_ADDED', 'PrintJob', job.id, { label, amount });
  res.status(201).json({ data: line });
});

// ------------------------------------------------------------- assets
router.get('/speed-print/assets', ...staffGate, (req, res) => {
  res.json({ data: [...db.assets].sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1)).map(a => ({ ...a, brand: byId(db.brands, a.brandId) || null })) });
});
router.post('/speed-print/assets', ...staffGate, (req, res) => {
  const { brandId, title, category, fileUrl, notes } = req.body || {};
  if (!brandId || !title || !category || !fileUrl) return res.status(400).json({ error: 'brandId, title, category, fileUrl required' });
  if (!byId(db.brands, brandId)) return res.status(404).json({ error: 'Brand not found' });
  const asset = { id: cuid(), brandId, title, category, fileUrl, version: 1, status: 'DRAFT', notes: notes || null, createdAt: now(), updatedAt: now() };
  db.assets.push(asset);
  audit(actorOf(req)?.id, 'ASSET_CREATED', 'BrandAsset', asset.id, null);
  res.status(201).json({ data: asset });
});
router.patch('/speed-print/assets/:id/status', ...staffGate, (req, res) => {
  const asset = byId(db.assets, req.params.id);
  if (!asset) return res.status(404).json({ error: 'Asset not found' });
  if (!ASSET_STATUSES.includes((req.body || {}).status)) return res.status(400).json({ error: 'Invalid status' });
  asset.status = req.body.status; asset.updatedAt = now();
  audit(actorOf(req)?.id, 'ASSET_STATUS_CHANGED', 'BrandAsset', asset.id, { status: asset.status });
  res.json({ data: asset });
});
// ARCHITECTURE.md suggested addition: POST /assets/:id/versions —
// a new file-version record; superseded versions stay archived in
// the library (spec section 9 version control).
router.post('/speed-print/assets/:id/versions', ...staffGate, (req, res) => {
  const src = byId(db.assets, req.params.id);
  if (!src) return res.status(404).json({ error: 'Asset not found' });
  const maxVersion = Math.max(...db.assets.filter(a => a.brandId === src.brandId && a.title === src.title).map(a => a.version));
  const version = { id: cuid(), brandId: src.brandId, title: src.title, category: src.category, fileUrl: (req.body || {}).fileUrl || src.fileUrl, version: maxVersion + 1, status: 'DRAFT', notes: (req.body || {}).notes || null, createdAt: now(), updatedAt: now() };
  db.assets.push(version);
  audit(actorOf(req)?.id, 'ASSET_VERSION_CREATED', 'BrandAsset', version.id, { supersedes: src.id, version: version.version });
  res.status(201).json({ data: version });
});

// ---------------------------------------------------------- inventory
router.get('/speed-print/inventory', ...staffGate, (req, res) => {
  res.json({ data: [...db.inventory].sort((a, b) => a.name.localeCompare(b.name)).map(i => ({ ...i, lowStock: i.onHand <= i.reorderPoint, movements: db.movements.filter(m => m.itemId === i.id) })) });
});
router.post('/speed-print/inventory', ...staffGate, (req, res) => {
  const { name, category, unit, onHand, reorderPoint, unitCost, supplier } = req.body || {};
  if (!name || !category) return res.status(400).json({ error: 'name and category required' });
  const item = { id: cuid(), name, category, unit: unit || 'each', onHand: typeof onHand === 'number' ? onHand : 0, reorderPoint: typeof reorderPoint === 'number' ? reorderPoint : 0, unitCost: typeof unitCost === 'number' ? unitCost : null, supplier: supplier || null, updatedAt: now() };
  db.inventory.push(item);
  audit(actorOf(req)?.id, 'INVENTORY_ITEM_CREATED', 'InventoryItem', item.id, null);
  res.status(201).json({ data: item });
});
// server.ts movement transaction, same math: CONSUME subtracts,
// ADJUST sets onHand to the counted quantity, RECEIVE/RETURN add.
router.post('/speed-print/inventory/:id/movements', ...staffGate, (req, res) => {
  const { type, quantity, reason } = req.body || {};
  if (!MOVEMENT_TYPES.includes(type) || typeof quantity !== 'number' || quantity <= 0)
    return res.status(400).json({ error: 'Valid movement type and positive quantity required' });
  const item = byId(db.inventory, req.params.id);
  if (!item) return res.status(404).json({ error: 'Inventory item not found' });
  const delta = type === 'CONSUME' ? -quantity : type === 'ADJUST' ? quantity - item.onHand : quantity;
  item.onHand = item.onHand + delta; item.updatedAt = now();
  const movement = { id: cuid(), itemId: item.id, type, quantity, reason: reason || null, createdAt: now() };
  db.movements.push(movement);
  audit(actorOf(req)?.id, 'INVENTORY_MOVEMENT', 'InventoryItem', item.id, { type, quantity });
  res.status(201).json({ data: { item, movement } });
});

// ---------------------------------------------------------- campaigns
router.get('/speed-print/campaigns', ...staffGate, (req, res) => {
  res.json({ data: [...db.campaigns].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)) });
});
router.post('/speed-print/campaigns', ...staffGate, (req, res) => {
  const { name, channel, audience, geography, budget, trackingUrl, qrCodeUrl, startDate, endDate } = req.body || {};
  if (!name || !channel) return res.status(400).json({ error: 'name and channel required' });
  const campaign = { id: cuid(), name, channel, audience: audience || null, geography: geography || null, startDate: startDate || null, endDate: endDate || null, budget: typeof budget === 'number' ? budget : null, qrCodeUrl: qrCodeUrl || null, trackingUrl: trackingUrl || null, status: 'PLANNING', qrTests: [], createdAt: now() };
  db.campaigns.push(campaign);
  audit(actorOf(req)?.id, 'CAMPAIGN_CREATED', 'Campaign', campaign.id, null);
  res.status(201).json({ data: campaign });
});
// ARCHITECTURE.md suggested addition: POST /campaigns/:id/qr-test —
// spec section 6 QR workflow: test scan recorded before distribution.
router.post('/speed-print/campaigns/:id/qr-test', ...staffGate, (req, res) => {
  const campaign = byId(db.campaigns, req.params.id);
  if (!campaign) return res.status(404).json({ error: 'Campaign not found' });
  const test = { id: cuid(), device: (req.body || {}).device || 'unspecified', result: (req.body || {}).result || 'PASS', destination: campaign.trackingUrl || campaign.qrCodeUrl || null, testedAt: now(), testedBy: actorOf(req)?.id || null };
  campaign.qrTests.push(test);
  audit(actorOf(req)?.id, 'CAMPAIGN_QR_TEST', 'Campaign', campaign.id, { device: test.device, result: test.result });
  res.status(201).json({ data: test });
});

// ------------------------------------------- production extensions
// Vendors/suppliers (ARCHITECTURE.md production data model extensions).
router.get('/speed-print/vendors', ...staffGate, (req, res) => res.json({ data: db.vendors }));
router.post('/speed-print/vendors', ...staffGate, (req, res) => {
  const { name, type, contact, notes } = req.body || {};
  if (!name) return res.status(400).json({ error: 'name required' });
  const vendor = { id: cuid(), name, type: type || 'PRINT', contact: contact || null, notes: notes || null, createdAt: now() };
  db.vendors.push(vendor);
  audit(actorOf(req)?.id, 'VENDOR_CREATED', 'Vendor', vendor.id, null);
  res.status(201).json({ data: vendor });
});
// Vehicle branding fleet records (spec section 6 vehicle workflow).
router.get('/speed-print/vehicles', ...staffGate, (req, res) => res.json({ data: db.vehicles }));
router.post('/speed-print/vehicles', ...staffGate, (req, res) => {
  const { name, identifier, graphicPackage, proofUrl, vendorQuote, installStatus, photoUrl } = req.body || {};
  if (!name) return res.status(400).json({ error: 'name required' });
  const vehicle = { id: cuid(), name, identifier: identifier || null, graphicPackage: graphicPackage || null, proofUrl: proofUrl || null, vendorQuote: typeof vendorQuote === 'number' ? vendorQuote : null, installStatus: installStatus || 'PLANNED', photoUrl: photoUrl || null, createdAt: now(), updatedAt: now() };
  db.vehicles.push(vehicle);
  audit(actorOf(req)?.id, 'VEHICLE_CREATED', 'Vehicle', vehicle.id, null);
  res.status(201).json({ data: vehicle });
});
router.patch('/speed-print/vehicles/:id', ...staffGate, (req, res) => {
  const vehicle = byId(db.vehicles, req.params.id);
  if (!vehicle) return res.status(404).json({ error: 'Vehicle not found' });
  for (const k of ['graphicPackage', 'proofUrl', 'vendorQuote', 'installStatus', 'photoUrl']) if (k in (req.body || {})) vehicle[k] = req.body[k];
  vehicle.updatedAt = now();
  audit(actorOf(req)?.id, 'VEHICLE_UPDATED', 'Vehicle', vehicle.id, { installStatus: vehicle.installStatus });
  res.json({ data: vehicle });
});
// Uniform issue records (spec section 6 uniform workflow). No
// employee-sensitive information is printed on apparel — records only.
router.get('/speed-print/uniform-issues', ...staffGate, (req, res) => res.json({ data: db.uniformIssues }));
router.post('/speed-print/uniform-issues', ...staffGate, (req, res) => {
  const { employeeName, role, garmentType, size, quantity, issueDate, returnDate, replacement, reorderTrigger } = req.body || {};
  if (!employeeName || !garmentType) return res.status(400).json({ error: 'employeeName and garmentType required' });
  const issue = { id: cuid(), employeeName, role: role || null, garmentType, size: size || null, quantity: Number.isInteger(quantity) ? quantity : 1, issueDate: issueDate || now(), returnDate: returnDate || null, replacement: !!replacement, reorderTrigger: reorderTrigger || null, createdAt: now() };
  db.uniformIssues.push(issue);
  audit(actorOf(req)?.id, 'UNIFORM_ISSUED', 'UniformIssue', issue.id, { garmentType });
  res.status(201).json({ data: issue });
});
router.get('/speed-print/deliveries', ...staffGate, (req, res) => res.json({ data: db.deliveries }));
router.get('/speed-print/notifications', ...staffGate, (req, res) => res.json({ data: db.notifications }));

// ------------------------------------------------------------ reports
// ARCHITECTURE.md suggested additions: reports/costs + turnaround.
router.get('/speed-print/reports/costs', ...staffGate, (req, res) => {
  const byCategory = {};
  let totalCost = 0;
  for (const job of db.jobs) {
    const request = byId(db.requests, job.requestId);
    const category = request ? request.category : 'UNKNOWN';
    const sum = (job.costLines || []).reduce((s, l) => s + l.amount, 0);
    if (!byCategory[category]) byCategory[category] = { jobs: 0, cost: 0 };
    byCategory[category].jobs += 1; byCategory[category].cost += sum; totalCost += sum;
  }
  const inventoryValue = db.inventory.reduce((s, i) => s + (i.unitCost ? i.onHand * i.unitCost : 0), 0);
  res.json({ data: { byCategory, totalJobCost: Math.round(totalCost * 100) / 100, inventoryValue: Math.round(inventoryValue * 100) / 100 } });
});
router.get('/speed-print/reports/turnaround', ...staffGate, (req, res) => {
  const done = db.jobs.filter(j => j.completedAt).map(j => ({ jobId: j.id, requestId: j.requestId, hours: Math.round(((new Date(j.completedAt) - new Date(j.createdAt)) / 3600000) * 100) / 100 }));
  const avg = done.length ? Math.round((done.reduce((s, d) => s + d.hours, 0) / done.length) * 100) / 100 : null;
  res.json({ data: { completedJobs: done.length, averageHours: avg, jobs: done } });
});
router.get('/speed-print/audit', ...staffGate, (req, res) => res.json({ data: db.audit }));

// ---------------------------------------------------------- speedy AI
// server.ts /api/speedy-ai/brief, verbatim behaviour: a structured
// rule-based starter brief; approvalRequired is always true — Speedy
// AI never releases creative or production (spec sections 7 + 9).
router.post('/speed-print/speedy-ai/brief', ...staffGate, (req, res) => {
  const { goal, assetType, audience, serviceArea } = req.body || {};
  if (!goal || !assetType) return res.status(400).json({ error: 'goal and assetType required' });
  res.json({
    data: {
      mode: 'RULE_BASED_STARTER',
      brief: {
        objective: goal, deliverable: assetType, audience: audience || 'Broward-area homeowners',
        serviceArea: serviceArea || 'Broward County, Florida',
        brandRules: ['Use approved Top Speed Appliance logo and assets', 'Use red, black, and white brand palette',
          'Use verified contact details and approved service claims', 'Route all public calls-to-action to approved Top Speed channels'],
        approvalRequired: true,
        note: 'This endpoint creates a structured creative brief. Connect an approved AI provider to generate copy or artwork.',
      },
    },
  });
});

export default router;

// Deployment touch 2026-12-17: force API redeploy for Area 151 routes (initial push deployed web first; API still serving the prior build).
