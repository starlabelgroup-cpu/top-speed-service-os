// Speed IndexNow staff door (the Owner 2026-12-15: "Create a super SEO platform
// called speed indexnow to manage all SEO" + "Build Speed IndexNow full").
// Per-route gates only — this router is mounted at the shared /api/v1 prefix,
// so NO unscoped router.use(auth) here (2026-11-17 trap).
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { SPEED_INDEXNOW } from '../data/speedIndexnow.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

// IndexNow key is public by design: the key file is hosted at each site root
// (/<key>.txt) so engines can verify ownership. Env override wins.
const INDEXNOW_KEY = process.env.SPEED_INDEXNOW_KEY || 'eae4e48cf0fc8affa4154be5f851e286';
const OWNED_HOSTS = new Set(SPEED_INDEXNOW.hosts.map((h) => h.host));
const submissions = [];

router.get('/speed-indexnow/health', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ data: { name: SPEED_INDEXNOW.name, version: SPEED_INDEXNOW.version, area: SPEED_INDEXNOW.area, hosts: SPEED_INDEXNOW.hosts.length, console: '/speed-indexnow', staffOnly: true, note: 'Submitted is not indexed.' } });
});

router.get('/speed-indexnow/console', ...staffGate, (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ data: { ...SPEED_INDEXNOW, sessionSubmissions: submissions } });
});

// Real IndexNow submission. Staff only. Owned hosts only, max 100 URLs,
// grouped per host, posted to api.indexnow.org and bing.com/indexnow.
// Acceptance is reported exactly as returned — never as "indexed".
router.post('/speed-indexnow/submit', ...staffGate, async (req, res) => {
  const urls = Array.isArray(req.body?.urls) ? req.body.urls.map(String).slice(0, 100) : [];
  if (!urls.length) return res.status(400).json({ error: 'urls[] required' });
  const byHost = new Map();
  for (const raw of urls) {
    let u;
    try { u = new URL(raw); } catch { return res.status(400).json({ error: 'invalid URL: ' + raw }); }
    if (u.protocol !== 'https:' || !OWNED_HOSTS.has(u.host)) {
      return res.status(400).json({ error: 'only owned https hosts may be submitted: ' + raw });
    }
    if (!byHost.has(u.host)) byHost.set(u.host, []);
    byHost.get(u.host).push(u.toString());
  }
  const results = [];
  for (const [host, urlList] of byHost) {
    const payload = { host, key: INDEXNOW_KEY, keyLocation: `https://${host}/${INDEXNOW_KEY}.txt`, urlList };
    for (const endpoint of ['https://api.indexnow.org/indexnow', 'https://www.bing.com/indexnow']) {
      try {
        const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(15000) });
        results.push({ host, endpoint, status: r.status, urls: urlList.length });
      } catch (e) {
        results.push({ host, endpoint, status: 0, error: String(e?.message || e).slice(0, 200), urls: urlList.length });
      }
    }
  }
  const record = { at: new Date().toISOString(), urls, results, state: 'submitted, not indexed' };
  submissions.unshift(record);
  res.status(201).json({ data: record });
});

export default router;
