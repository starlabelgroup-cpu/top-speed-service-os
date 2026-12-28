import { Router } from 'express';
import { appendEvent, store } from '../data/store.js';
import { db } from '../db/client.js';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { ROLES } from '../config/security.js';
import { buildTrafficSummary } from '../services/trafficAnalytics.js';

/**
 * First-party website traffic (PT-702, 2026-12-27) — collection +
 * readout for the Satellite Website Tracking Number System.
 *
 * POST /traffic/event is PUBLIC by design: the first-party beacon on
 * every Top Speed site posts page views and key interactions here.
 * Payloads are strictly shaped and capped, carry no personal data
 * (page path, host, referrer host, campaign tags, action name), and
 * land in the durable platform-event feed via appendEvent.
 *
 * GET /traffic/summary is staff-gated with the same role set as the
 * Insights board, applied at the ROUTE (never router.use) so the
 * public collector is not walled by the gate — the /api/v1
 * shared-prefix rule.
 */
const router = Router();

const clean = (value, max) =>
  typeof value === 'string' ? value.trim().slice(0, max) || null : null;

router.post('/traffic/event', async (req, res) => {
  try {
    const body = req.body || {};
    const kind =
      body.kind === 'pageview' || body.kind === 'interaction' ? body.kind : null;
    if (!kind) {
      return res.status(400).json({ error: 'kind must be pageview or interaction' });
    }
    const details = {};
    const page = clean(body.page, 300);
    if (page) details.page = page;
    const host = clean(body.host, 120);
    if (host) details.host = host;
    const referrer = clean(body.referrer, 300);
    if (referrer) details.referrer = referrer;
    const utmSource = clean(body.utmSource, 120);
    if (utmSource) details.utmSource = utmSource;
    const utmMedium = clean(body.utmMedium, 120);
    if (utmMedium) details.utmMedium = utmMedium;
    const utmCampaign = clean(body.utmCampaign, 120);
    if (utmCampaign) details.utmCampaign = utmCampaign;
    if (kind === 'interaction') {
      const action = clean(body.action, 60);
      if (!action) {
        return res.status(400).json({ error: 'interaction requires an action' });
      }
      details.action = action;
    }
    // Florida-only rule (Ramone, standing since 2026-12-11): the
    // visitor's geography is read from the Vercel edge headers on
    // THIS request — server-side, no third-party geo service, no
    // client fingerprinting — so the readout can count Florida
    // traffic as the headline and hold everything else apart.
    const country = clean(req.headers['x-vercel-ip-country'], 8);
    if (country) details.country = country;
    const region = clean(req.headers['x-vercel-ip-country-region'], 16);
    if (region) details.region = region;
    const city = clean(req.headers['x-vercel-ip-city'], 80);
    if (city) details.city = city;
    const event = await appendEvent(
      kind === 'pageview' ? 'traffic.pageview' : 'traffic.interaction',
      { source: host || 'web', details },
    );
    return res.status(202).json({ ok: true, id: event.id, country, region });
  } catch (error) {
    console.error('traffic event failed:', error);
    return res.status(500).json({ error: 'Traffic event failed' });
  }
});

const trafficStaff = [
  authenticate,
  requireCompany,
  requireRole(
    ROLES.DISPATCHER,
    ROLES.COMPANY_ADMIN,
    ROLES.COMPANY_OWNER,
    ROLES.PLATFORM_ADMIN,
    ROLES.MARKETING_MANAGER,
    ROLES.AD_SPECIALIST,
  ),
];

router.get('/traffic/summary', ...trafficStaff, async (req, res) => {
  try {
    return res.json({ data: await buildTrafficSummary(db(), store.events) });
  } catch (error) {
    console.error('traffic summary failed:', error);
    return res.status(500).json({ error: 'Traffic summary failed' });
  }
});

export default router;
