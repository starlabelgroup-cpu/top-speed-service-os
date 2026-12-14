// API Gateway surface (APR-20261214-005, "Upgrade all APIs").
// Additive, public, read-only: OpenAPI 3.1 spec, self-contained docs page,
// Postman collection, and a gateway manifest describing validation,
// allow/deny policy, auth modes, rate-limit tiers, routing, service
// discovery, protocol conversion, error format, circuit-breaker policy,
// logging/monitoring, analytics, microservices, gated third-party gateway
// connectors, and integration modes (sync / async webhooks / batch).
// No writes, no bookings, no secrets, no invented metrics: anything not
// connected is labelled gated / not_connected with the exact env needed.
// This router applies NO auth middleware (shared-prefix trap: an unscoped
// router.use(auth) here would wall every router mounted after it).
import { Router } from 'express';
import { createHash } from 'node:crypto';

const router = Router();
const BASE = '/api/v1';
const VERSION = 'v1';

// ---- Route catalogue (honest groups; staff routes require session auth) ----
const ROUTES = [
  { method: 'GET', path: '/health', group: 'Platform', auth: 'public', summary: 'Service health, database and provider status' },
  { method: 'GET', path: '/service-areas', group: 'Platform', auth: 'public', summary: 'Florida service areas served' },
  { method: 'GET', path: '/openapi.json', group: 'Gateway', auth: 'public', summary: 'OpenAPI 3.1 specification' },
  { method: 'GET', path: '/docs', group: 'Gateway', auth: 'public', summary: 'Self-contained API documentation page' },
  { method: 'GET', path: '/postman.json', group: 'Gateway', auth: 'public', summary: 'Postman collection v2.1' },
  { method: 'GET', path: '/gateway', group: 'Gateway', auth: 'public', summary: 'API gateway manifest (policy, routing, discovery, connectors)' },
  { method: 'GET', path: '/gateway/services', group: 'Gateway', auth: 'public', summary: 'Service discovery registry (paginated: limit/offset)' },
  { method: 'GET', path: '/gateway/routes', group: 'Gateway', auth: 'public', summary: 'Routing table (paginated: limit/offset)' },
  { method: 'POST', path: '/gateway/batch', group: 'Gateway', auth: 'public', summary: 'Batch echo-validate only — validates items, performs no writes' },
  { method: 'POST', path: '/auth/login', group: 'Auth', auth: 'public', summary: 'Sign in (session token). Wrong password returns 401.' },
  { method: 'GET', path: '/auth/me', group: 'Auth', auth: 'session', summary: 'Current signed-in account' },
  { method: 'POST', path: '/bookings', group: 'Bookings', auth: 'public', summary: 'Create a service booking (supports Idempotency-Key)' },
  { method: 'GET', path: '/bookings', group: 'Bookings', auth: 'session', summary: 'List bookings (staff; paginated)' },
  { method: 'GET', path: '/promotions', group: 'Marketing', auth: 'public', summary: 'Current public promotions' },
  { method: 'GET', path: '/payments/status', group: 'Payments', auth: 'public', summary: 'Payment provider connection status' },
  { method: 'POST', path: '/speedy/chat', group: 'Speedy AI', auth: 'public', summary: 'Speedy customer assistant chat' },
  { method: 'POST', path: '/speedy/diagnose', group: 'Speedy AI', auth: 'public', summary: 'Photo diagnosis (base64 image, larger body limit)' },
  { method: 'GET', path: '/bookos/queue', group: 'Book OS', auth: 'session', summary: 'Dispatch queue (staff)' },
  { method: 'GET', path: '/provider/assignments', group: 'Provider', auth: 'session', summary: 'Technician assignments (provider session)' },
  { method: 'GET', path: '/admin/overview', group: 'Admin', auth: 'session', summary: 'Admin overview (staff roles only)' },
];

const SERVICES = [
  { id: 'service-os-api', name: 'Top Speed Service OS API', baseUrl: 'https://top-speed-service-os.vercel.app/api/v1', health: '/health', status: 'live', protocol: 'REST/JSON' },
  { id: 'flagship-web', name: 'Flagship web (topspeedserviceos.com)', baseUrl: 'https://topspeedserviceos.com', status: 'live', protocol: 'HTTPS' },
  { id: 'appliance-plus', name: 'Appliance Plus', baseUrl: 'https://appliance-plus-app.vercel.app', status: 'live', protocol: 'HTTPS' },
  { id: 'livesphere', name: 'LiveSphere', baseUrl: 'https://livesphere-bay.vercel.app', status: 'live', protocol: 'HTTPS' },
  { id: 'adstream', name: 'AdStream Advertising Center', baseUrl: 'https://top-speed-adstream-os.vercel.app', status: 'live', protocol: 'HTTPS' },
  { id: 'aws-api-gateway', name: 'AWS API Gateway connector', status: 'not_connected', gated: true, requiresEnv: ['AWS_REGION', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY', 'AWS_API_GATEWAY_ID'] },
  { id: 'kong', name: 'Kong Gateway connector', status: 'not_connected', gated: true, requiresEnv: ['KONG_ADMIN_URL', 'KONG_ADMIN_KEY'] },
  { id: 'azure-apim', name: 'Azure API Management connector', status: 'not_connected', gated: true, requiresEnv: ['AZURE_SUBSCRIPTION_ID', 'AZURE_RESOURCE_GROUP', 'AZURE_APIM_SERVICE_NAME', 'AZURE_CLIENT_ID', 'AZURE_CLIENT_SECRET', 'AZURE_TENANT_ID'] },
  { id: 'apigee', name: 'Apigee connector', status: 'not_connected', gated: true, requiresEnv: ['APIGEE_ORG', 'APIGEE_ENV', 'GOOGLE_APPLICATION_CREDENTIALS'] },
  { id: 'nginx', name: 'Nginx gateway (config export)', status: 'not_connected', gated: true, requiresEnv: ['NGINX_GATEWAY_HOST'], note: 'Config template in docs/API-GATEWAY-CONNECTORS.md; no Nginx instance is fronting this API today.' },
  { id: 'graphql', name: 'GraphQL API', status: 'not_offered', gated: true, note: 'REST is the live style. GraphQL would be an additive facade over the same services; not built.' },
  { id: 'soap', name: 'SOAP API', status: 'not_offered', gated: true, note: 'No SOAP/WSDL surface. REST/JSON + webhooks only.' },
  { id: 'websocket', name: 'WebSocket API', status: 'not_offered', gated: true, note: 'Vercel serverless has no long-lived sockets; use polling or webhooks. A WS tier needs a persistent host (env: WS_GATEWAY_URL).' },
  { id: 'message-queue', name: 'Message queue (async jobs)', status: 'not_connected', gated: true, requiresEnv: ['QUEUE_PROVIDER_URL', 'QUEUE_API_KEY'], note: 'Async work today is in-request + scheduled crons; no queue is connected.' },
];

const LINKS = {
  self: { href: `${BASE}/gateway` },
  openapi: { href: `${BASE}/openapi.json` },
  docs: { href: `${BASE}/docs` },
  postman: { href: `${BASE}/postman.json` },
  health: { href: `${BASE}/health` },
  services: { href: `${BASE}/gateway/services` },
  routes: { href: `${BASE}/gateway/routes` },
};

export function errorEnvelope(status, code, message, requestId) {
  return { error: { status, code, message, requestId: requestId || null } };
}

function sendCached(req, res, body, contentType) {
  const etag = '"' + createHash('sha256').update(body).digest('hex').slice(0, 32) + '"';
  res.set('ETag', etag);
  res.set('Cache-Control', 'public, max-age=300');
  res.set('X-API-Version', VERSION);
  if (req.headers['if-none-match'] === etag) return res.status(304).end();
  res.set('Content-Type', contentType);
  return res.send(body);
}

function paginate(req, items) {
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 25, 1), 100);
  const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);
  return {
    data: items.slice(offset, offset + limit),
    pagination: { limit, offset, total: items.length, hasMore: offset + limit < items.length },
    _links: { self: { href: req.originalUrl } },
  };
}

function openApiSpec() {
  const paths = {};
  for (const r of ROUTES) {
    paths[r.path] = paths[r.path] || {};
    paths[r.path][r.method.toLowerCase()] = {
      tags: [r.group],
      summary: r.summary,
      security: r.auth === 'session' ? [{ bearerAuth: [] }] : [],
      parameters: [
        { name: 'X-API-Version', in: 'header', required: false, schema: { type: 'string', enum: ['v1'] } },
        ...(r.method === 'POST' ? [{ name: 'Idempotency-Key', in: 'header', required: false, schema: { type: 'string' }, description: 'Client-generated unique key; retries with the same key must not create duplicates.' }] : []),
        ...(r.path.includes('/gateway/') && r.method === 'GET' ? [
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 25, maximum: 100 } },
          { name: 'offset', in: 'query', schema: { type: 'integer', default: 0 } },
        ] : []),
      ],
      responses: {
        200: { description: 'OK' },
        400: { description: 'Validation error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        401: { description: 'Unauthorized (wrong credentials or missing session)' },
        404: { description: 'Route not found' },
        413: { description: 'Payload too large' },
        429: { description: 'Rate limited — see Retry-After header' },
        500: { description: 'Internal server error' },
      },
    };
  }
  return {
    openapi: '3.1.0',
    info: {
      title: 'Top Speed Service OS API',
      version: '1.0.0',
      description: [
        'REST/JSON API for Top Speed Appliance (Florida). Versioning: URL prefix /api/v1; breaking changes ship as /api/v2 with the old version kept during a deprecation window announced in X-API-Deprecation headers (none active).',
        'Pagination: ?limit (default 25, max 100) & ?offset, or ?cursor on list endpoints that support it; responses carry pagination {limit, offset, total, hasMore}.',
        'Idempotency: send Idempotency-Key on POST creates; retries with the same key return the original result instead of duplicating.',
        'Content negotiation: application/json is the only representation; Accept: application/json. HATEOAS _links appear on gateway/discovery responses.',
        'Errors: { error: string } today, standardising to { error: { status, code, message, requestId } }; every response carries X-Request-Id and X-API-Version.',
        'Auth: session bearer token (login), passkeys, Google/Apple sign-in, Speedy Verify + Layer 2 gates for staff. Basic auth and partner OAuth are gated, not offered.',
        'Integration: sync REST; async webhooks (HMAC-signed, replay-protected, retry with backoff, dead-letter policy in gateway manifest); batch pattern POST /gateway/batch (echo-validate) and per-resource /batch with per-item results, max 50 items.',
        'Styles: REST live. GraphQL, SOAP and WebSocket are not offered (see gateway manifest) — never faked.',
      ].join('\n\n'),
    },
    servers: [{ url: BASE, description: 'Production (same-origin) / https://top-speed-service-os.vercel.app/api/v1' }],
    tags: [...new Set(ROUTES.map((r) => r.group))].map((name) => ({ name })),
    paths,
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', description: 'Session token from POST /auth/login' },
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            error: {
              type: 'object',
              properties: {
                status: { type: 'integer' }, code: { type: 'string' },
                message: { type: 'string' }, requestId: { type: ['string', 'null'] },
              },
            },
          },
        },
      },
    },
  };
}

function postmanCollection() {
  const byGroup = {};
  for (const r of ROUTES) {
    (byGroup[r.group] = byGroup[r.group] || []).push({
      name: `${r.method} ${r.path}`,
      request: {
        method: r.method,
        header: [
          { key: 'X-API-Version', value: 'v1' },
          ...(r.method === 'POST' ? [{ key: 'Idempotency-Key', value: '{{$guid}}' }, { key: 'Content-Type', value: 'application/json' }] : []),
          ...(r.auth === 'session' ? [{ key: 'Authorization', value: 'Bearer {{sessionToken}}' }] : []),
        ],
        url: { raw: `{{baseUrl}}${r.path}`, host: ['{{baseUrl}}'], path: r.path.split('/').filter(Boolean) },
        ...(r.method === 'POST' ? { body: { mode: 'raw', raw: '{}', options: { raw: { language: 'json' } } } } : {}),
      },
    });
  }
  return {
    info: { name: 'Top Speed Service OS API', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
    variable: [
      { key: 'baseUrl', value: 'https://top-speed-service-os.vercel.app/api/v1' },
      { key: 'sessionToken', value: '' },
    ],
    item: Object.entries(byGroup).map(([name, item]) => ({ name, item })),
  };
}

function gatewayManifest() {
  return {
    gateway: 'Top Speed Service OS API Gateway',
    version: VERSION,
    basePath: BASE,
    _links: LINKS,
    validation: { requestBody: 'JSON schema checks per route; invalid JSON → 400, oversized → 413', contentType: 'application/json (webhooks: raw/signed, Twilio: form-urlencoded)' },
    allowDeny: { policy: 'CORS origin allowlist (platform front ends + native app origins); no IP denylist in app code — abuse handled by rate limits and intake shield', corsCredentials: false },
    auth: {
      modesLive: ['session bearer token', 'passkeys (WebAuthn)', 'Google sign-in', 'Apple sign-in', 'Speedy Verify code gate (staff)', 'Layer 2 gate (staff)'],
      modesGated: ['HTTP Basic (not offered)', 'partner OAuth 2.0 client credentials (gated — needs partner program + env PARTNER_OAUTH_*)', 'API keys for partners (gated)'],
      note: 'Master (COMPANY_OWNER) is exempt from lockouts by design (Rule Zero); wrong passwords still return 401 on every path.',
    },
    rateLimit: {
      tiers: [
        { name: 'general', scope: '/api/v1/*', policy: 'per-IP bucket (SECURITY_DEFAULTS.rateLimits.general)', response: '429 {error:"Too many requests"} + Retry-After' },
        { name: 'auth-failed-attempts', scope: '/auth, /speedy-verify, /access-control', policy: '10 failed credential attempts / 15 min / IP; successful sign-in clears the bucket', response: '429 + Retry-After' },
      ],
      note: 'No additional global limiter was added by this upgrade — the existing tiers stand so the Master can never be locked out by retries.',
    },
    routing: { style: 'Express routers mounted at shared /api/v1 prefix, one router per domain', table: `${BASE}/gateway/routes` },
    discovery: { registry: `${BASE}/gateway/services`, services: SERVICES },
    protocolConversion: { live: ['REST/JSON', 'signed webhooks (Stripe, Twilio form posts, intake email)'], gated: ['GraphQL facade', 'SOAP/WSDL', 'WebSocket (needs persistent host)', 'gRPC'] },
    errorFormat: { current: '{ "error": "message" }', standard: '{ "error": { "status": 400, "code": "validation_error", "message": "...", "requestId": "..." } }', headers: ['X-Request-Id', 'X-API-Version'] },
    circuitBreaker: { policy: 'Provider calls (payments, SMS, email, AI) fail closed with honest status in /health and /payments/status; no automatic breaker library is wired yet', state: 'not_implemented', gated: true },
    loggingMonitoring: { live: ['request ids (X-Request-Id)', 'Vercel function logs', '/health provider status', 'daily systems-health sweep (auth integrity probe: bogus login must 401)'], gated: ['centralised log shipping (env LOG_DRAIN_URL)'] },
    analytics: { live: ['GA / Search Console / Bing (web surfaces)', 'booking + dispatch records in Book OS'], note: 'No API-call metrics are published here — none are invented.' },
    microservices: ['auth & sessions', 'bookings / Book OS dispatch', 'provider assignments', 'payments', 'Speedy AI', 'marketing & ads OS', 'parts & finance', 'notifications (email/SMS)', 'Pepper Lists', 'integrations registry'],
    connectors: SERVICES.filter((s) => s.gated && s.requiresEnv),
    integration: {
      sync: 'REST request/response (this API)',
      asyncWebhooks: {
        status: 'live for inbound provider webhooks (Stripe signature-verified, Twilio, intake email); outbound partner webhooks gated',
        policy: 'HMAC-SHA256 signature header, timestamp replay window 5 min, retries with exponential backoff (1m/5m/30m/2h/12h), dead-letter after final failure with staff alert; receivers must be idempotent on event id',
      },
      batch: { endpoint: `POST ${BASE}/gateway/batch`, mode: 'echo-validate only (no writes)', maxItems: 50, pattern: 'Per-resource POST /<resource>/batch returns per-item results [{index, ok, error?}] and honours Idempotency-Key for the whole batch' },
      polling: 'Poll GET list endpoints with limit/offset and If-None-Match ETags on gateway/docs resources; respect Cache-Control',
      messageQueue: { status: 'not_connected', gated: true, requiresEnv: ['QUEUE_PROVIDER_URL', 'QUEUE_API_KEY'] },
    },
    pagination: { params: '?limit (default 25, max 100) & ?offset; ?cursor where supported', envelope: '{ data, pagination: {limit, offset, total, hasMore}, _links }' },
    idempotency: { header: 'Idempotency-Key', appliesTo: 'POST creates (bookings, batch); same key + same body returns the original result' },
    versioning: { scheme: 'URL prefix /api/v1 + X-API-Version: v1 response header', deprecation: 'Breaking changes ship as /api/v2; v1 kept through an announced window with X-API-Deprecation headers (none active)' },
    caching: { gatewayDocs: 'Cache-Control: public, max-age=300 + ETag (304 on If-None-Match)', privateData: 'never publicly cached' },
  };
}

function docsHtml() {
  const rows = ROUTES.map((r) => `<tr><td>${r.method}</td><td><code>${BASE}${r.path}</code></td><td>${r.group}</td><td>${r.auth}</td><td>${r.summary}</td></tr>`).join('');
  const svc = SERVICES.map((s) => `<tr><td>${s.name}</td><td>${s.status}</td><td>${s.requiresEnv ? 'Needs env: ' + s.requiresEnv.join(', ') : (s.note || s.baseUrl || '')}</td></tr>`).join('');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Top Speed Service OS API — Docs</title>
<style>body{font-family:system-ui,sans-serif;margin:2rem auto;max-width:960px;padding:0 1rem;line-height:1.5;color:#111}table{border-collapse:collapse;width:100%;font-size:.9rem}td,th{border:1px solid #ddd;padding:.4rem;text-align:left}code{background:#f4f4f4;padding:.1rem .3rem;border-radius:4px}h1{color:#b3001b}</style></head><body>
<h1>Top Speed Service OS API</h1>
<p>REST/JSON, version <strong>v1</strong> (URL prefix <code>${BASE}</code>, header <code>X-API-Version: v1</code>, every response carries <code>X-Request-Id</code>).</p>
<ul>
<li><a href="${BASE}/openapi.json">OpenAPI 3.1 spec</a> — import into <strong>Swagger UI</strong>, <strong>Redoc</strong>, <strong>DapperDox</strong>, or any OpenAPI tool.</li>
<li><a href="${BASE}/postman.json">Postman collection v2.1</a> — import into <strong>Postman</strong> (set <code>baseUrl</code> + <code>sessionToken</code> variables).</li>
<li><a href="${BASE}/gateway">Gateway manifest</a> — validation, allow/deny, auth, rate-limit tiers, routing, discovery, protocol conversion, errors, circuit breaker, logging, analytics, microservices, gated connectors (AWS API Gateway / Kong / Azure APIM / Apigee / Nginx), integration modes.</li>
<li><a href="${BASE}/health">Health</a></li>
</ul>
<h2>Conventions</h2>
<p><strong>Pagination:</strong> <code>?limit</code> (default 25, max 100) + <code>?offset</code> (cursor where supported); envelope <code>{data, pagination, _links}</code> (HATEOAS links on gateway/discovery). <strong>Idempotency:</strong> <code>Idempotency-Key</code> header on POST creates. <strong>Content negotiation:</strong> <code>application/json</code> only. <strong>Errors:</strong> <code>{error: message}</code> standardising to <code>{error:{status,code,message,requestId}}</code>. <strong>Caching:</strong> docs/gateway GETs send ETag + Cache-Control (304 on If-None-Match). <strong>Auth:</strong> session bearer, passkeys, Google/Apple, Speedy Verify + Layer 2 for staff; Basic/partner-OAuth gated. <strong>Styles:</strong> REST live; GraphQL/SOAP/WebSocket not offered. <strong>Integration:</strong> sync REST, HMAC webhooks with replay window + backoff retries + dead-letter, batch <code>POST ${BASE}/gateway/batch</code> (echo-validate, max 50), polling with ETags, message queue gated.</p>
<h2>Routes</h2><table><tr><th>Method</th><th>Path</th><th>Group</th><th>Auth</th><th>Summary</th></tr>${rows}</table>
<h2>Discovery &amp; gated connectors</h2><table><tr><th>Service</th><th>Status</th><th>Detail</th></tr>${svc}</table>
<p>SDK examples (Flask, Node, Django, Spring, FastAPI) live in the repo at <code>apps/api/docs/sdk/</code>; full roadmap at <code>apps/api/docs/API-ROADMAP.md</code>.</p>
</body></html>`;
}

router.get('/openapi.json', (req, res) => sendCached(req, res, JSON.stringify(openApiSpec()), 'application/json; charset=utf-8'));
router.get('/postman.json', (req, res) => sendCached(req, res, JSON.stringify(postmanCollection()), 'application/json; charset=utf-8'));
router.get('/docs', (req, res) => sendCached(req, res, docsHtml(), 'text/html; charset=utf-8'));
router.get('/gateway', (req, res) => sendCached(req, res, JSON.stringify(gatewayManifest()), 'application/json; charset=utf-8'));
router.get('/gateway/services', (req, res) => res.json(paginate(req, SERVICES)));
router.get('/gateway/routes', (req, res) => res.json(paginate(req, ROUTES)));
router.post('/gateway/batch', (req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items : null;
  if (!items) return res.status(400).json(errorEnvelope(400, 'validation_error', 'Body must be { items: [...] }', req.headers['x-request-id']));
  if (items.length > 50) return res.status(400).json(errorEnvelope(400, 'batch_too_large', 'Max batch size is 50 items', req.headers['x-request-id']));
  const results = items.map((item, index) => {
    const ok = item && typeof item === 'object' && typeof item.method === 'string' && typeof item.path === 'string';
    return ok
      ? { index, ok: true, validated: { method: item.method.toUpperCase(), path: item.path }, note: 'echo-validate only — no write performed' }
      : { index, ok: false, error: 'Each item needs string method and path' };
  });
  return res.json({ data: results, idempotencyKey: req.headers['idempotency-key'] || null, _links: LINKS });
});

export default router;
