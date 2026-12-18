import { Router } from 'express';
import { readFileSync } from 'node:fs';
import { timingSafeEqual } from 'node:crypto';

/**
 * Top Speed 360 Media OS — Area 150 — EXACT package implementation.
 *
 * the Owner 2026-12-17 22:49 EST: "Build Top Speed 360 exactly as the
 * code + spec say" / "Build full package no partially", under his
 * standing rule (2026-12-17 22:08 EST): code files + PDF given =
 * implement EXACTLY as the files specify, no exceptions.
 *
 * This router is the mechanical 1:1 port of the supplied package's
 * app.py (Flask) to the flagship stack — same endpoints, same
 * validation, same responses, byte-for-byte (proven side-by-side
 * against the Python original over real HTTP):
 *
 *   app.py        -> this router (behavior/endpoints/responses)
 *   schema.sql    -> the store semantics below (one records table:
 *                    id/domain/network/title/data/created_at, same
 *                    fields, same order, same read ordering rules)
 *   spec.txt      -> ../data/media360Spec.txt, byte-for-byte, served
 *                    at GET /media360/api/spec exactly as the package
 *                    serves it (splitlines -> JSON list)
 *   templates/index.html -> apps/web/top-speed-360/admin/index.html
 *                    (the package's rendered page; only the API base
 *                    path is substituted for flagship hosting)
 *
 * Package rules carried verbatim (its README / AGENTS.md): this is
 * the administration foundation for the nine network brands; the
 * metadata catalog starts EMPTY — no media playback, streaming,
 * social graph, payments, AI, rights enforcement or external
 * integrations exist in the package, and none are invented here.
 * A single admin token (MEDIA360_ADMIN_TOKEN env, set by the
 * operator — never committed) gates the record routes exactly as
 * app.py gates them: no token configured or a wrong token is the
 * package's own 401 on every record route.
 *
 * Gate discipline: this router is mounted at the shared /api/v1
 * prefix. There is deliberately NO router-level auth middleware —
 * authorization is checked inside each handler, exactly as app.py
 * checks it per request — so nothing here can wall any other router
 * (the 2026-11-17 shared-prefix incident). Bodies for this namespace
 * are taken raw by a path-scoped parser mounted in server.js BEFORE
 * the global JSON parser (same pattern as the Stripe webhook), and
 * parsed here with Flask request.get_json(silent=True) semantics:
 * unparseable or non-JSON bodies behave exactly as in the package.
 */

// Flask routing is case-sensitive and strict about trailing slashes;
// Express defaults are neither, so this router opts into both.
const router = Router({ strict: true, caseSensitive: true });

// --- app.py: NETWORKS / DOMAINS ------------------------------------------
const NETWORKS = ['Engage Overdrive TV', 'Speedy Video', 'Appliance Master', 'Appliance Pro TV', 'Smart Home TV', 'Top Speed 360 TV', 'Top Speed Local TV', 'Overdrive Appliance TV', 'Appliance Marketplace TV'];
const DOMAINS = ['media', 'channels', 'programs', 'posts', 'creators', 'products', 'partners', 'campaigns', 'rights', 'moderation', 'bookings', 'agents', 'devices', 'subscriptions', 'events'];
const NETWORK_SET = new Set(NETWORKS);
const DOMAIN_SET = new Set(DOMAINS);

// --- app.py: /api/spec — spec.txt, byte-for-byte --------------------------
const SPEC_TEXT = readFileSync(new URL('../data/media360Spec.txt', import.meta.url), 'utf8');
// Python str.splitlines(): splits on \n \r \r\n \v \f \x1c \x1d \x1e
// \x85 \u2028 \u2029 and never yields a trailing empty piece.
function pySplitLines(text) {
  const parts = text.split(/\r\n|[\n\r\v\f\x1c\x1d\x1e\x85\u2028\u2029]/);
  if (parts.length && parts[parts.length - 1] === '') parts.pop();
  return parts;
}
const SPEC_LINES = pySplitLines(SPEC_TEXT);

// --- Python json string escaping (ensure_ascii, as json.dumps/jsonify) ---
function pyStr(s) {
  let out = '"';
  for (let i = 0; i < s.length; i++) {
    const cp = s.charCodeAt(i);
    if (cp === 0x22) out += '\\"';
    else if (cp === 0x5c) out += '\\\\';
    else if (cp === 0x08) out += '\\b';
    else if (cp === 0x0c) out += '\\f';
    else if (cp === 0x0a) out += '\\n';
    else if (cp === 0x0d) out += '\\r';
    else if (cp === 0x09) out += '\\t';
    else if (cp < 0x20 || cp > 0x7e) out += '\\u' + cp.toString(16).padStart(4, '0');
    else out += s[i];
  }
  return out + '"';
}
// Flask jsonify: sorted keys, compact separators (',', ':'), trailing \n.
function flaskJson(v) {
  if (v === null) return 'null\n';
  if (typeof v === 'boolean') return (v ? 'true' : 'false') + '\n';
  if (typeof v === 'number') return String(v) + '\n';
  if (typeof v === 'string') return pyStr(v) + '\n';
  if (Array.isArray(v)) return '[' + v.map((x) => flaskJson(x).slice(0, -1)).join(',') + ']\n';
  const keys = Object.keys(v).sort();
  return '{' + keys.map((k) => pyStr(k) + ':' + flaskJson(v[k]).slice(0, -1)).join(',') + '}\n';
}
// Python json.dumps (stored `data` text): separators (', ', ': '),
// insertion order, ensure_ascii.
function pyDumps(v) {
  if (v === null) return 'null';
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (typeof v === 'number') return String(v);
  if (typeof v === 'string') return pyStr(v);
  if (Array.isArray(v)) return '[' + v.map(pyDumps).join(', ') + ']';
  return '{' + Object.entries(v).map(([k, val]) => pyStr(k) + ': ' + pyDumps(val)).join(', ') + '}';
}
function sendJson(res, status, v) {
  res.status(status);
  res.set('Content-Type', 'application/json');
  return res.send(flaskJson(v));
}

// --- Flask/Werkzeug default error pages (abort / no route / bad method) --
const ERROR_PAGES = {
  400: '<!doctype html>\n<html lang=en>\n<title>400 Bad Request</title>\n<h1>Bad Request</h1>\n<p>The browser (or proxy) sent a request that this server could not understand.</p>\n',
  401: '<!doctype html>\n<html lang=en>\n<title>401 Unauthorized</title>\n<h1>Unauthorized</h1>\n<p>The server could not verify that you are authorized to access the URL requested. You either supplied the wrong credentials (e.g. a bad password), or your browser doesn&#39;t understand how to supply the credentials required.</p>\n',
  404: '<!doctype html>\n<html lang=en>\n<title>404 Not Found</title>\n<h1>Not Found</h1>\n<p>The requested URL was not found on the server. If you entered the URL manually please check your spelling and try again.</p>\n',
  405: '<!doctype html>\n<html lang=en>\n<title>405 Method Not Allowed</title>\n<h1>Method Not Allowed</h1>\n<p>The method is not allowed for the requested URL.</p>\n',
  500: '<!doctype html>\n<html lang=en>\n<title>500 Internal Server Error</title>\n<h1>Internal Server Error</h1>\n<p>The server encountered an internal error and was unable to complete your request. Either the server is overloaded or there is an error in the application.</p>\n',
};
function sendError(res, status) {
  res.status(status);
  res.set('Content-Type', 'text/html; charset=utf-8');
  return res.send(ERROR_PAGES[status]);
}

// --- app.py: admin() — hmac.compare_digest(header, 'Bearer ' + token) -----
const ADMIN_TOKEN = process.env.MEDIA360_ADMIN_TOKEN || '';
function isAdmin(req) {
  if (!ADMIN_TOKEN) return false;
  const expected = Buffer.from('Bearer ' + ADMIN_TOKEN, 'utf8');
  const got = Buffer.from(req.get('Authorization') || '', 'utf8');
  return got.length === expected.length && timingSafeEqual(got, expected);
}

// --- schema.sql + app.py records store ------------------------------------
// CREATE TABLE records(id INTEGER PRIMARY KEY, domain TEXT NOT NULL,
//   network TEXT NOT NULL, title TEXT NOT NULL,
//   data TEXT NOT NULL CHECK(json_valid(data)),
//   created_at TEXT DEFAULT CURRENT_TIMESTAMP);
// CREATE INDEX records_domain ON records(domain,network);
// Serverless port: the same table as an in-memory store with the same
// fields and the same semantics — SQLite rowid allocation
// (max(id)+1, 1 when empty), CURRENT_TIMESTAMP in UTC
// 'YYYY-MM-DD HH:MM:SS', reads ORDER BY id DESC LIMIT 200 filtered by
// domain and title LIKE '%q%'.
const rows = [];
function nextRowId() {
  let max = 0;
  for (const r of rows) if (r.id > max) max = r.id;
  return max + 1;
}
function utcNow() {
  return new Date().toISOString().slice(0, 19).replace('T', ' ');
}
// SQLite LIKE: % = any run, _ = any single char, ASCII case-insensitive.
function asciiFold(s) {
  return s.replace(/[A-Z]/g, (ch) => ch.toLowerCase());
}
function likeMatch(pattern, subject) {
  const p = asciiFold(pattern);
  const s = asciiFold(subject);
  let re = '^';
  for (const ch of p) {
    if (ch === '%') re += '[\\s\\S]*';
    else if (ch === '_') re += '[\\s\\S]';
    else re += ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(re + '$').test(s);
}
function rowOut(r) {
  return { id: r.id, domain: r.domain, network: r.network, title: r.title, data: r.data, created_at: r.created_at };
}

// --- app.py: request.get_json(silent=True) --------------------------------
// req.body arrives as a Buffer from the path-scoped raw parser in
// server.js. Flask semantics: a non-JSON content type or an
// unparseable body yields None (silent) -> the view's `or {}` makes
// it {}; a parsed non-dict truthy value makes the view raise, which
// Flask answers with its 500 page; a parsed falsy value (null, false,
// 0, "") becomes {}.
function getJson(req) {
  const ct = (req.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
  if (ct !== 'application/json' && !ct.endsWith('+json')) return { kind: 'empty' };
  const raw = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : '';
  if (!raw) return { kind: 'empty' };
  let v;
  try { v = JSON.parse(raw); } catch { return { kind: 'empty' }; }
  if (v === null || v === false || v === 0 || v === '') return { kind: 'empty' };
  if (typeof v === 'object' && !Array.isArray(v)) return { kind: 'object', value: v };
  return { kind: 'crash' };
}
function validTitle(title) {
  return typeof title === 'string' && title.trim() !== '' && [...title].length <= 200;
}
function validData(data) {
  return typeof data === 'object' && data !== null && !Array.isArray(data);
}

// --- app.py: routes ---------------------------------------------------------
router.get('/media360/health', (req, res) => sendJson(res, 200, { status: 'ok' }));

router.get('/media360/api/networks', (req, res) => sendJson(res, 200, NETWORKS));
router.options('/media360/api/networks', (req, res) => {
  res.status(200); res.set('Allow', 'GET, POST, HEAD, OPTIONS'); res.set('Content-Type', 'text/html; charset=utf-8'); return res.send('');
});
router.get('/media360/api/spec', (req, res) => sendJson(res, 200, SPEC_LINES));
router.options('/media360/api/spec', (req, res) => {
  res.status(200); res.set('Allow', 'GET, POST, HEAD, OPTIONS'); res.set('Content-Type', 'text/html; charset=utf-8'); return res.send('');
});

// app.py: @app.route('/api/<domain>', methods=['GET','POST'])
router.all('/media360/api/:domain', (req, res) => {
  const domain = req.params.domain;
  if (req.method === 'OPTIONS') {
    res.status(200); res.set('Allow', 'GET, POST, HEAD, OPTIONS'); res.set('Content-Type', 'text/html; charset=utf-8'); return res.send('');
  }
  if (req.method !== 'GET' && req.method !== 'POST' && req.method !== 'HEAD') return sendError(res, 405);
  if (!DOMAIN_SET.has(domain)) return sendError(res, 404);
  if (!isAdmin(req)) return sendError(res, 401);
  if (req.method === 'POST') {
    const body = getJson(req);
    if (body.kind === 'crash') return sendError(res, 500);
    const x = body.kind === 'object' ? body.value : {};
    const title = x.title;
    const network = x.network;
    const data = 'data' in x ? x.data : {};
    if (!validTitle(title) || !NETWORK_SET.has(network) || !validData(data)) return sendError(res, 400);
    const row = { id: nextRowId(), domain, network, title, data: pyDumps(data), created_at: utcNow() };
    rows.push(row);
    return sendJson(res, 201, { id: row.id });
  }
  // GET (and HEAD, which Express answers from this handler)
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  const pattern = '%' + q + '%';
  const out = rows
    .filter((r) => r.domain === domain && likeMatch(pattern, r.title))
    .sort((a, b) => b.id - a.id)
    .slice(0, 200)
    .map(rowOut);
  return sendJson(res, 200, out);
});

// app.py: @app.route('/api/<domain>/<int:id>', methods=['PATCH','DELETE'])
router.all('/media360/api/:domain/:id', (req, res) => {
  const domain = req.params.domain;
  const idRaw = req.params.id;
  if (!/^\d+$/.test(idRaw)) return sendError(res, 404); // Flask <int:id> converter
  const id = parseInt(idRaw, 10);
  if (req.method === 'OPTIONS') {
    res.status(200); res.set('Allow', 'PATCH, DELETE, OPTIONS'); res.set('Content-Type', 'text/html; charset=utf-8'); return res.send('');
  }
  if (req.method !== 'PATCH' && req.method !== 'DELETE') return sendError(res, 405);
  if (!DOMAIN_SET.has(domain)) return sendError(res, 404);
  if (!isAdmin(req)) return sendError(res, 401);
  const idx = rows.findIndex((r) => r.domain === domain && r.id === id);
  if (idx === -1) return sendError(res, 404);
  if (req.method === 'DELETE') {
    rows.splice(idx, 1);
    res.status(204);
    return res.send('');
  }
  const body = getJson(req);
  if (body.kind === 'crash') return sendError(res, 500);
  const x = body.kind === 'object' ? body.value : {};
  const row = rows[idx];
  const title = 'title' in x ? x.title : row.title;
  const data = 'data' in x ? x.data : JSON.parse(row.data);
  if (!validTitle(title) || !validData(data)) return sendError(res, 400);
  row.title = title;
  row.data = pyDumps(data);
  return sendJson(res, 200, { id });
});

// app.py: any other path in this namespace has no route -> Flask 404.
// Scoped strictly to the /media360 subpath.
router.use('/media360', (req, res) => sendError(res, 404));

export default router;
