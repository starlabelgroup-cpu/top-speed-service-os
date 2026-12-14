# Top Speed Service OS — API Roadmap (APR-20261214-005)
Live base: https://top-speed-service-os.vercel.app/api/v1 · Spec: /api/v1/openapi.json · Docs: /api/v1/docs · Postman: /api/v1/postman.json · Gateway: /api/v1/gateway

## 1. Introduction — public / private / partner APIs
- Public: health, service-areas, promotions, payments/status, Speedy chat, booking create, gateway/docs/spec.
- Private (staff session + roles): Book OS queue, provider assignments, admin, finance, marketing OS.
- Partner: gated — no partner program/API keys yet (env PARTNER_OAUTH_* when Ramone approves).

## 2. Terminology — HTTP, cookies, caching
HTTP methods/status codes standard; auth is bearer session token (no auth cookies required by API clients);
caching via Cache-Control + ETag on docs/gateway GETs (304), private data never publicly cached.

## 3. Styles — REST / GraphQL / SOAP / WebSocket
REST/JSON LIVE. GraphQL not_offered (additive facade possible, not built). SOAP not_offered.
WebSocket not_offered (Vercel serverless = no long-lived sockets; use polling/webhooks; WS tier needs WS_GATEWAY_URL host).

## 4. Auth — Basic / Token / JWT / OAuth / Session
Live: session bearer token, passkeys (WebAuthn), Google + Apple sign-in, Speedy Verify + Layer 2 staff gates.
Gated/not offered: HTTP Basic, partner OAuth 2.0 client-credentials, partner API keys.
Master (COMPANY_OWNER) exempt from lockouts; wrong password still 401 everywhere.

## 5. Documentation — Swagger / Postman / OpenAPI / Redoc / DapperDox
OpenAPI 3.1 at /openapi.json (import into Swagger UI, Redoc, DapperDox); Postman v2.1 at /postman.json;
self-contained HTML at /docs (no CDN dependency).

## 6. Features — pagination / idempotency / versioning / params / HATEOAS / content negotiation
?limit (25 default, 100 max) & ?offset, cursor where supported; Idempotency-Key on POST creates;
URL versioning /api/v1 + X-API-Version header, deprecation via /api/v2 + X-API-Deprecation (none active);
HATEOAS _links on gateway/discovery; content negotiation: application/json only.

## 7. Performance — caching / rate limiting / load balancing / pagination / indexing / scaling / testing
See API-PERFORMANCE.md. Existing rate-limit tiers stand (general per-IP; auth failed-attempts 10/15min/IP,
success clears bucket). No new global limiter (Master lockout risk). Perf smoke: scripts/perf-smoke.mjs (read-only).

## 8. Gateways — AWS / Kong / Azure / Apigee / Nginx + gateway functions
In-app gateway manifest at /api/v1/gateway covers validation, allow/deny (CORS allowlist), auth, rate tiers,
routing table, discovery registry, protocol conversion (REST/JSON + signed webhooks), error format,
circuit-breaker policy (not_implemented, gated), logging/monitoring, analytics (no invented metrics), microservices list.
Third-party connectors all not_connected/gated with exact env — see API-GATEWAY-CONNECTORS.md. No fake connections.

## 9. Frameworks — Flask / Node / Django / Spring / FastAPI SDKs
Labelled examples in docs/sdk/ (client snippets calling health/openapi/bookings with Idempotency-Key + X-API-Version).

## 10. Integration — sync / async / webhooks / batch / polling / message queue
Sync REST live. Async: inbound provider webhooks live (Stripe signature-verified, Twilio, intake email);
outbound partner webhooks gated with policy: HMAC-SHA256, 5-min replay window, backoff retries 1m/5m/30m/2h/12h,
dead-letter + staff alert, idempotent receivers. Batch: POST /api/v1/gateway/batch echo-validate (max 50,
per-item results, Idempotency-Key); per-resource /batch pattern documented. Polling with ETags documented.
Message queue not_connected (QUEUE_PROVIDER_URL, QUEUE_API_KEY).
