# API Performance — Service OS
- Caching: docs/gateway/openapi/postman GETs send Cache-Control: public, max-age=300 + ETag (304 on If-None-Match).
  Private/staff data is never publicly cached. Flagship static assets are CDN/SW cached (bump SW CACHE_VERSION on swaps).
- Rate limiting: existing tiers only — general per-IP bucket on /api/v1, auth failed-attempts 10/15min/IP
  (successful sign-in clears it; Master never locked out by retries). 429 carries Retry-After. No new global limiter.
- Load balancing / scaling: Vercel serverless functions scale horizontally per request; no sticky sessions
  (bearer tokens); cold-start hydration loads the working store from Postgres once per instance.
- Pagination: ?limit (default 25, max 100) & ?offset on list endpoints; cursor where supported. Never return unbounded lists.
- DB indexing: Postgres via Prisma; index foreign keys + hot filters (booking status, provider, createdAt, customer phone/email).
  Verify with EXPLAIN before adding indexes; migrations are Ramone-gated.
- Body limits: global JSON 100kb; photo paths have scoped larger parsers registered before the global one
  (Vercel platform ceiling ~4.5MB — clients cap capture size).
- Testing: scripts/perf-smoke.mjs — read-only GET timing for health/openapi/gateway/docs/promotions. No test bookings, ever.
