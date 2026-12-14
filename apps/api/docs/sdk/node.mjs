// Example: Node 18+ client for Top Speed Service OS API
const BASE = process.env.TOPSPEED_API || 'https://top-speed-service-os.vercel.app/api/v1';
const headers = { 'X-API-Version': 'v1', 'Content-Type': 'application/json' };
export const health = () => fetch(`${BASE}/health`, { headers }).then(r => r.json());
export const openapi = () => fetch(`${BASE}/openapi.json`, { headers }).then(r => r.json());
export const createBooking = (booking) => fetch(`${BASE}/bookings`, {
  method: 'POST',
  headers: { ...headers, 'Idempotency-Key': crypto.randomUUID() },
  body: JSON.stringify(booking),
}).then(r => r.json());
