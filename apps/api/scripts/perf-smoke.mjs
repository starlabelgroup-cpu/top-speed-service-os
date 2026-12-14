// Read-only perf smoke for Top Speed Service OS API. No writes, no test bookings.
// Usage: node scripts/perf-smoke.mjs [baseUrl]
const BASE = process.argv[2] || 'https://top-speed-service-os.vercel.app/api/v1';
const paths = ['/health', '/openapi.json', '/gateway', '/docs', '/postman.json', '/promotions', '/payments/status', '/gateway/services?limit=5'];
let failed = 0;
for (const p of paths) {
  const t0 = performance.now();
  try {
    const r = await fetch(BASE + p, { headers: { 'X-API-Version': 'v1' } });
    await r.arrayBuffer();
    console.log(`${r.status} ${Math.round(performance.now() - t0)}ms ${p} etag=${r.headers.get('etag') || '-'} req=${r.headers.get('x-request-id') || '-'}`);
    if (r.status !== 200) failed++;
  } catch (e) { failed++; console.log(`ERR ${p} ${e.message}`); }
}
process.exit(failed ? 1 : 0);
