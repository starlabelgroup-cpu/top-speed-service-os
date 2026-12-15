import { Router } from 'express';
// PulseStream Connect Enterprise 5.0 + Corporate Connect 6.0 — exact codex contract (README/docs/MASTER.md).
// Codex server is Node/SQLite/Docker with ADMIN_KEY+SERVICE_KEY+SIGNING_KEY and persistent /data;
// those are not configured on Service OS, so writes/dashboard return honest 503 gates. No partner connected.
const r = Router();
const gates = [
  { id: 'admin-key', status: 'not_configured', missing_env: ['PULSESTREAM_CONNECT_ADMIN_KEY'] },
  { id: 'service-key', status: 'not_configured', missing_env: ['PULSESTREAM_CONNECT_SERVICE_KEY'] },
  { id: 'signing-key', status: 'not_configured', missing_env: ['PULSESTREAM_CONNECT_SIGNING_KEY'] },
  { id: 'persistent-db', status: 'not_configured', missing_env: ['PULSESTREAM_CONNECT_DB_HOST'], note: 'Codex requires persistent SQLite /data volume behind TLS (Docker), not serverless filesystem' },
  { id: 'publisher-consent', status: 'not_configured', note: '16 prospects, zero confirmed, signed agreement + verified domain required before activation' },
];
const gated = (req, res) => res.status(503).json({ ok: false, error: 'not_configured', service: 'pulsestream-connect', version: '6.0.0', gates });
r.get('/pulsestream-connect/health', (req, res) => res.json({ ok: true, service: 'pulsestream-connect', version: '6.0.0', mode: 'gated', partnersConnected: 0, prospects: 16, corporate: { version: '6.0', registryProspects: 129, sectors: ['Retail','Realty','Appliance','Parts','Moving','Insurance','Telecom','Finance','Delivery','Travel','Marketplace','Automotive','Utility','Media','AdTech'], models: ['direct','exchange','referral','fulfillment','white-label','api','loyalty','sponsorship','media','revenue-share','overflow','territory'], placements: ['Product','Checkout','Cart','Account','Order','Delivery','Warranty','Manual','Support','Registration','Rewards','Membership','Return','Compare','Receipt','Invoice','Tracking','Subscription','Renewal','Install'], activePartners: 0, externalCalls: false }, gates }));
r.get('/pulsestream-connect/v2/dashboard', gated);
r.post('/pulsestream-connect/v2/connect/register', gated);
r.post('/pulsestream-connect/v2/connect/activate', gated);
r.post('/pulsestream-connect/v2/connect/install', gated);
r.post('/pulsestream-connect/v2/connect/revoke', gated);
r.post('/pulsestream-connect/v2/campaigns', gated);
r.post('/pulsestream-connect/v2/campaigns/pause', gated);
r.post('/pulsestream-connect/v2/service/capacity', gated);
r.post('/pulsestream-connect/v2/service/conversion', gated);
r.get('/pulsestream-connect/v2/player/playlist', gated);
r.post('/pulsestream-connect/v2/events', gated);
r.get('/pulsestream-connect/v3/corporate', gated);
for (const op of ['opportunities','agreements','exports','spend','tasks','complete-task','revoke']) r.post('/pulsestream-connect/v3/corporate/' + op, gated);
export default r;
