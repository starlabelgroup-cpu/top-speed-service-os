'use strict';
/*
 * Appliance Intelligence Network — mechanical 1:1 port of the supplied
 * package's app.py (appliance-network, Appliance Intelligence Codex).
 *
 * Fidelity contract (mirrors the Python original exactly):
 * - MODULES: the same 21 record kinds.
 * - create(): same validation, same status mutations, same total_cents math,
 *   same return shape ({id, ...data}); records(): {...data, id} key order,
 *   ORDER BY created DESC. Events: '<kind>.created' rows, created DESC.
 * - GET /health is public: {"status": "ok"} (Python json.dumps formatting).
 * - Every other route requires Authorization: Bearer <token> checked with a
 *   constant-time compare (hmac.compare_digest equivalent). The token comes
 *   from the API_TOKEN environment variable — the same variable app.py
 *   reads. When it is unset/empty, auth() is always false and every gated
 *   route answers the package's own 401 {"error": "Unauthorized"}, exactly
 *   as app.py behaves with no valid token. No token value is committed.
 * - Auth runs before routing (401 before 404), exactly as Handler.do_GET /
 *   do_POST. Unknown module on GET -> 404 {"error": "Not found"}; any
 *   create/parse/size failure on POST -> 400 {"error": "Invalid request"}.
 * - POST body rule: 0 < Content-Length <= 1000000, declared length only,
 *   exactly as app.py (a non-integer Content-Length also lands in the
 *   same 400). The body is taken as raw bytes regardless of Content-Type,
 *   as app.py does; server.js mounts a path-scoped express.raw parser for
 *   these paths ahead of the global JSON parser for exactly this reason.
 * - Path semantics follow BaseHTTPRequestHandler's self.path: the raw
 *   remainder (query string included) is what gets matched, so
 *   '/api/modules?x=1' is a 404 in both implementations.
 * - Responses are serialized with Python json.dumps formatting
 *   (', ' / ': ' separators, ensure_ascii \uXXXX escaping).
 *
 * the Owner's standing safety locks are the package's own rules, carried
 * verbatim: cases are created status 'unverified' with the package's
 * safety_notice (AI output is never a verified diagnosis); payments are
 * 'unverified_record_only' — this API executes no purchases, messages or
 * payments (package AGENTS.md). Missions are created 'awaiting_review':
 * nothing here acts without the approval gate.
 *
 * Hosting translations (platform-forced, content unchanged):
 * - Mounted under the flagship's shared /api/v1 namespace as
 *   /appliance-intelligence (health) and /appliance-intelligence/api/*
 *   (the package's own /api/* names preserved inside the namespace).
 * - Storage: app.py persists in SQLite (records + events tables, same
 *   columns/semantics). Vercel serverless has no persistent local file, so
 *   the two tables are held in in-memory stores with identical semantics;
 *   records persist for the life of the function instance.
 * - Authorization is checked inside the handler only: no router-level gate
 *   is applied to the shared /api/v1 prefix.
 */
import crypto from 'node:crypto';
import express from 'express';

const MODULES = new Set([
  'customers', 'equipment', 'cases', 'evidence', 'missions', 'agents',
  'estimates', 'invoices', 'payments', 'documents', 'warranties',
  'maintenance', 'video_sessions', 'approvals', 'parts', 'properties',
  'service_requests', 'consents', 'workflows', 'partners', 'sensors',
]);
const SORTED_MODULES = [...MODULES].sort();

const CASE_SAFETY_NOTICE =
  'Qualified technician verification required. Do not perform hazardous remote repairs.';

/* ---- Python json.dumps-compatible serializer (default separators, ensure_ascii) ---- */
function pyStr(s) {
  let out = '"';
  for (const ch of s) {
    const code = ch.codePointAt(0);
    if (ch === '"') out += '\\"';
    else if (ch === '\\') out += '\\\\';
    else if (ch === '\n') out += '\\n';
    else if (ch === '\r') out += '\\r';
    else if (ch === '\t') out += '\\t';
    else if (ch === '\b') out += '\\b';
    else if (ch === '\f') out += '\\f';
    else if (code < 0x20 || code > 0x7e) {
      if (code > 0xffff) {
        const c = code - 0x10000;
        out += '\\u' + (0xd800 + (c >> 10)).toString(16).padStart(4, '0');
        out += '\\u' + (0xdc00 + (c & 0x3ff)).toString(16).padStart(4, '0');
      } else {
        out += '\\u' + code.toString(16).padStart(4, '0');
      }
    } else out += ch;
  }
  return out + '"';
}
function pyFloat(n) {
  // Python repr(float) and JS Number#toString both produce the shortest
  // round-trip decimal; Python always shows a decimal point or exponent.
  let s = String(n);
  if (/^-?\d+$/.test(s)) s += '.0';
  return s;
}
function pyJson(value) {
  if (value === null) return 'null';
  if (value === true) return 'true';
  if (value === false) return 'false';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('Out of range float values are not JSON compliant');
    return Number.isInteger(value) && Math.abs(value) < 1e21 ? String(value) : pyFloat(value);
  }
  if (typeof value === 'string') return pyStr(value);
  if (Array.isArray(value)) return '[' + value.map(pyJson).join(', ') + ']';
  if (typeof value === 'object') {
    const parts = [];
    for (const k of Object.keys(value)) {
      if (value[k] === undefined) continue;
      parts.push(pyStr(k) + ': ' + pyJson(value[k]));
    }
    return '{' + parts.join(', ') + '}';
  }
  throw new Error('Object not JSON serializable');
}

/* ---- In-memory tables (schema semantics of app.py's SQLite tables) ---- */
const recordsTable = []; // {id, kind, data (JSON string), created}
const eventsTable = []; // {id, kind, record_id, created}

function create(kind, data) {
  if (!MODULES.has(kind) || data === null || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Invalid record');
  }
  if (kind === 'estimates' || kind === 'invoices') {
    const lines = data.lines === undefined ? [] : data.lines;
    if (!Array.isArray(lines) || lines.length === 0) throw new Error('Line items required');
    for (const line of lines) {
      if (line === null || typeof line !== 'object' || Array.isArray(line)) throw new Error('Invalid line item');
      const uc = line.unit_cents;
      const q = line.quantity;
      // Python: type(x) is int — booleans are not int, floats are not int.
      if (typeof uc !== 'number' || typeof q !== 'number' ||
          !Number.isInteger(uc) || !Number.isInteger(q) || uc < 0 || q < 1) {
        throw new Error('Invalid line item');
      }
    }
    data.total_cents = lines.reduce((sum, x) => sum + x.unit_cents * x.quantity, 0);
  }
  if (kind === 'missions') data.status = 'awaiting_review';
  if (kind === 'cases') {
    data.status = 'unverified';
    data.safety_notice = CASE_SAFETY_NOTICE;
  }
  if (kind === 'video_sessions') {
    data.status = 'requested';
    data.recording = false;
  }
  if (kind === 'payments') data.status = 'unverified_record_only';
  const rid = crypto.randomUUID();
  const now = Date.now() / 1000;
  recordsTable.push({ id: rid, kind, data: JSON.stringify(data), created: now });
  eventsTable.push({ id: crypto.randomUUID(), kind: kind + '.created', record_id: rid, created: now });
  return { id: rid, ...data };
}

function listRecords(kind) {
  return recordsTable
    .filter((r) => r.kind === kind)
    .slice()
    .sort((a, b) => b.created - a.created)
    .map((r) => ({ ...JSON.parse(r.data), id: r.id }));
}

function listEvents() {
  return eventsTable
    .slice()
    .sort((a, b) => b.created - a.created)
    .map((r) => ({ id: r.id, kind: r.kind, record_id: r.record_id, created: r.created }));
}

/* ---- HTTP layer (mirrors Handler) ---- */
const router = express.Router();

function authorized(req) {
  const t = process.env.API_TOKEN || '';
  if (!t) return false;
  const given = Buffer.from(req.headers.authorization || '', 'utf8');
  const expected = Buffer.from('Bearer ' + t, 'utf8');
  return given.length === expected.length && crypto.timingSafeEqual(given, expected);
}
function sendJson(res, status, data) {
  const body = pyJson(data);
  res.status(status);
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Length', Buffer.byteLength(body));
  res.end(body);
}

function handleGet(req, res, rest) {
  if (rest === '/health') return sendJson(res, 200, { status: 'ok' });
  if (!authorized(req)) return sendJson(res, 401, { error: 'Unauthorized' });
  const k = rest.startsWith('/api/') ? rest.slice('/api/'.length) : rest;
  if (k === 'modules') return sendJson(res, 200, SORTED_MODULES);
  if (k === 'events') return sendJson(res, 200, listEvents());
  if (!MODULES.has(k)) return sendJson(res, 404, { error: 'Not found' });
  return sendJson(res, 200, listRecords(k));
}

function handlePost(req, res, rest, bodyBuf) {
  if (!authorized(req)) return sendJson(res, 401, { error: 'Unauthorized' });
  try {
    const rawHeader = req.headers['content-length'] === undefined ? '0' : String(req.headers['content-length']).trim();
    if (!/^-?\d+$/.test(rawHeader)) throw new Error('Invalid body size');
    const n = parseInt(rawHeader, 10);
    if (!(n > 0 && n <= 1000000)) throw new Error('Invalid body size');
    const data = JSON.parse(bodyBuf.slice(0, n).toString('utf8'));
    const kind = rest.startsWith('/api/') ? rest.slice('/api/'.length) : rest;
    return sendJson(res, 201, create(kind, data));
  } catch (e) {
    return sendJson(res, 400, { error: 'Invalid request' });
  }
}

// One handler for the whole namespace, scoped strictly to
// /appliance-intelligence — req.url inside is the raw remainder
// (query string included), matching BaseHTTPRequestHandler's self.path.
router.use('/appliance-intelligence', (req, res) => {
  const rest = req.url || '/';
  if (req.method === 'GET') return handleGet(req, res, rest);
  if (req.method === 'POST') {
    if (Buffer.isBuffer(req.body)) return handlePost(req, res, rest, req.body);
    if (req.body && typeof req.body === 'object') {
      // A JSON body-parser already consumed this request (only reachable on
      // paths outside the scoped raw parser, e.g. POST .../health, where
      // app.py's answer is 400 for the unknown kind regardless of content).
      return handlePost(req, res, rest, Buffer.from(JSON.stringify(req.body)));
    }
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => handlePost(req, res, rest, Buffer.concat(chunks)));
    req.on('error', () => {
      try { sendJson(res, 400, { error: 'Invalid request' }); } catch (e) { /* already sent */ }
    });
    return;
  }
  // app.py defines no other verbs (BaseHTTPRequestHandler answers 501);
  // the flagship answers its standard 404 for anything else in this scope.
  return sendJson(res, 404, { error: 'Not found' });
});

export default router;
