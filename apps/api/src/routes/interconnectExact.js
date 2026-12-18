import { Router } from 'express';
import { readFileSync } from 'node:fs';
import { randomUUID, timingSafeEqual } from 'node:crypto';

/**
 * InterConnect OS / Area 146 — EXACT package implementation.
 *
 * the Owner 2026-12-17 22:04 EST: "That's not the same as code files and
 * pdf create exactly no exceptions." This router is the mechanical 1:1
 * port of the supplied package's server.py to the flagship stack —
 * same endpoints, same validation, same responses, same catalog —
 * preserving the package file by file:
 *
 *   server.py     -> this router (behavior/endpoints/responses)
 *   schema.sql    -> the store semantics below (resources + audit,
 *                    same fields, same order, same ordering rules)
 *   catalog.json  -> ../data/interconnectExactCatalog.json, served
 *                    byte-for-byte at GET /interconnect/ic/catalog
 *   public/*      -> apps/web/interconnect-os/{index.html,app.js,style.css}
 *
 * Package rules carried verbatim (its AGENTS.md / README): Book OS is
 * the canonical booking authority and is never written to here; the
 * registry is metadata only, not business data; catalog pages are
 * specifications only; a single shared operator token (IC_TOKEN env,
 * set by the operator — never committed) gates every /api route
 * exactly as server.py gates them: no token configured or a wrong
 * token is 401 {"error": "Authorization required"} on every route.
 * server.py refuses to start without IC_TOKEN; the flagship API
 * cannot stop for one module, so the faithful translation is that
 * every gated route answers 401 until the operator sets IC_TOKEN.
 *
 * Gate discipline: this router is mounted at the shared /api/v1
 * prefix. There is deliberately NO router-level auth middleware —
 * authorization is checked inside each handler, exactly as
 * server.py checks it per request — so nothing here can wall any
 * other router (the 2026-11-17 shared-prefix incident).
 */

const router = Router();

// catalog.json, byte-for-byte as shipped in the package.
const IC_CATALOG_RAW = readFileSync(new URL('../data/interconnectExactCatalog.json', import.meta.url));

// --- server.py: TOKEN / KINDS -------------------------------------------
const IC_TOKEN = process.env.IC_TOKEN || '';
const IC_KINDS = new Set(['application', 'api', 'service', 'database', 'event', 'workflow', 'partner', 'connector', 'deployment', 'environment', 'policy', 'agent', 'contract', 'device', 'component', 'blueprint']);

// --- server.py: send_json (json.dumps default formatting) ---------------
function icPyStr(s) {
  return JSON.stringify(s).replace(/[\u007F-\uFFFF]/g, (ch) => '\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0'));
}
function icPyJson(v) {
  if (v === null) return 'null';
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (typeof v === 'number') return String(v);
  if (typeof v === 'string') return icPyStr(v);
  if (Array.isArray(v)) return '[' + v.map(icPyJson).join(', ') + ']';
  return '{' + Object.entries(v).map(([k, val]) => icPyStr(k) + ': ' + icPyJson(val)).join(', ') + '}';
}
function icSend(res, status, obj) {
  res.status(status);
  res.set('Content-Type', 'application/json');
  res.set('Cache-Control', 'no-store');
  return res.send(icPyJson(obj));
}

// --- server.py: authorized (hmac.compare_digest against Bearer TOKEN) ---
function icAuthorized(req, res) {
  if (IC_TOKEN) {
    const expected = Buffer.from('Bearer ' + IC_TOKEN, 'utf8');
    const got = Buffer.from(req.get('Authorization') || '', 'utf8');
    if (got.length === expected.length && timingSafeEqual(got, expected)) return true;
  }
  icSend(res, 401, { error: 'Authorization required' });
  return false;
}

// --- schema.sql + server.py record/resources/simulate -------------------
// CREATE TABLE resources(id TEXT PRIMARY KEY, kind TEXT NOT NULL,
//   name TEXT NOT NULL, config TEXT NOT NULL, created REAL NOT NULL);
// CREATE TABLE audit(id TEXT PRIMARY KEY, action TEXT NOT NULL,
//   resource_id TEXT NOT NULL, created REAL NOT NULL);
// Serverless port: the same two tables as in-memory stores with the
// same fields and the same ORDER BY created DESC reads.
const icResourceRows = [];
const icAuditRows = [];

function icRecord(kind, name, config) {
  if (!IC_KINDS.has(kind) || typeof name !== 'string' || !name.trim() || name.length > 150 ||
      typeof config !== 'object' || config === null || Array.isArray(config)) {
    throw new Error('Invalid resource');
  }
  if (kind === 'service' && config.authority === 'booking' && name !== 'Book OS') {
    throw new Error('Book OS owns booking');
  }
  const r = { id: randomUUID(), kind, name, config, created: Date.now() / 1000 };
  icResourceRows.push({ id: r.id, kind, name, config: JSON.stringify(config), created: r.created });
  icAuditRows.push({ id: randomUUID(), action: 'resource.created', resource_id: r.id, created: Date.now() / 1000 });
  return r;
}
function icResources() {
  return icResourceRows.slice().sort((a, b) => b.created - a.created)
    .map((r) => ({ id: r.id, kind: r.kind, name: r.name, config: JSON.parse(r.config), created: r.created }));
}
function icAudit() {
  return icAuditRows.slice().sort((a, b) => b.created - a.created).slice(0, 200)
    .map((r) => ({ id: r.id, action: r.action, resource_id: r.resource_id, created: r.created }));
}
function icSimulate(nodes, edges, start) {
  if (!Array.isArray(nodes) || !nodes.includes(start)) throw new Error('Unknown resource');
  const seen = new Set([start]);
  const queue = [start];
  while (queue.length) {
    const a = queue.shift();
    for (const e of edges) {
      if (e[0] === a && nodes.includes(e[1]) && !seen.has(e[1])) { seen.add(e[1]); queue.push(e[1]); }
    }
  }
  return [...seen].sort();
}

// --- server.py: do_GET ----------------------------------------------------
router.get('/interconnect/ic/health', (req, res) => icSend(res, 200, { status: 'ok' }));

router.get('/interconnect/ic/resources', (req, res) => {
  if (!icAuthorized(req, res)) return;
  return icSend(res, 200, icResources());
});
router.get('/interconnect/ic/catalog', (req, res) => {
  if (!icAuthorized(req, res)) return;
  res.status(200);
  res.set('Content-Type', 'application/json');
  res.set('Cache-Control', 'no-store');
  return res.send(IC_CATALOG_RAW);
});
router.get('/interconnect/ic/audit', (req, res) => {
  if (!icAuthorized(req, res)) return;
  return icSend(res, 200, icAudit());
});

// --- server.py: do_POST ---------------------------------------------------
function icBodySizeOk(req) {
  const n = parseInt(req.get('Content-Length') || '0', 10);
  return Number.isFinite(n) && n > 0 && n <= 100000;
}
router.post('/interconnect/ic/resources', (req, res) => {
  if (!icAuthorized(req, res)) return;
  try {
    if (!icBodySizeOk(req)) throw new Error('Invalid body size');
    const d = req.body || {};
    return icSend(res, 201, icRecord(d.kind, d.name, d.config === undefined ? {} : d.config));
  } catch (e) {
    return icSend(res, 400, { error: 'Invalid request' });
  }
});
router.post('/interconnect/ic/simulate', (req, res) => {
  if (!icAuthorized(req, res)) return;
  try {
    if (!icBodySizeOk(req)) throw new Error('Invalid body size');
    const d = req.body || {};
    if (!('nodes' in d) || !('edges' in d) || !('start' in d)) throw new Error('Invalid request');
    return icSend(res, 200, { affected: icSimulate(d.nodes, d.edges, d.start), simulation: true });
  } catch (e) {
    return icSend(res, 400, { error: 'Invalid request' });
  }
});
router.post('/interconnect/ic/compose', (req, res) => {
  if (!icAuthorized(req, res)) return;
  try {
    if (!icBodySizeOk(req)) throw new Error('Invalid body size');
    const d = req.body || {};
    if (!Array.isArray(d.modules) || typeof d.name !== 'string') throw new Error('Invalid specification');
    return icSend(res, 200, { name: d.name, modules: d.modules, bookingAuthority: 'Book OS', deployment: 'review-required' });
  } catch (e) {
    return icSend(res, 400, { error: 'Invalid request' });
  }
});

// server.py: any other path — authorization first, then 404.
// Scoped strictly to the /interconnect/ic subpath.
router.use('/interconnect/ic', (req, res) => {
  if (!icAuthorized(req, res)) return;
  return icSend(res, 404, { error: 'Not found' });
});

export default router;
