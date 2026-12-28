/**
 * Intelligence Network — routes (PT-848 production merge + PT-856
 * Dispatcher Board; see services/intelligenceNetwork.js for provenance).
 * Mounts at the shared /api/v1 prefix, so auth is PER-ROUTE only, never
 * router-wide (the shared-prefix rule). Every route lives under
 * /intelligence/*.
 *
 * Public: GET /intelligence/health — connection/provider status only.
 * Staff:  GET  /intelligence/connections
 *         GET  /intelligence/catalog        (records + knowledge index)
 *         POST /intelligence/search         (recorded; sponsored labelled)
 *         GET  /intelligence/insights       (13 evidence-first cards)
 *         GET  /intelligence/recommendations
 *         GET  /intelligence/predict        (UNKNOWN until 2+ days of data)
 *         POST /intelligence/tools/run      (tier-gated; OWNER tier never
 *                                            executes — NOT_CONFIGURED)
 *         GET  /intelligence/dispatcher-board  (PT-856 — live OS bookings)
 *         GET  /intelligence/summary
 * Identity comes from the OS session (req.user), never from headers.
 */
import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import {
  CONNECTIONS, PROVIDERS, TOOLS, tierForRoles,
  buildContext, insights, recommendations, predict,
  searchIndex, runTool, dispatcherBoard, summary, catalogList, knowledgeIndex,
  providerStates, mapGeocode, mapDirections
} from '../services/intelligenceNetwork.js';

const router = Router();
const staffOnly = [authenticate, requireRole(STAFF_ROLES)];

function actorOf(req) { return req.user?.email || String(req.user?.id || 'staff'); }

router.get('/intelligence/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'top-speed-service-os-intelligence-network',
    role: 'INFODEX knowledge core + governed agent tools + intelligence cards',
    connections: { total: CONNECTIONS.length, connected: CONNECTIONS.filter(c => c.state === 'CONNECTED').length },
    providers: providerStates().map(p => ({ key: p.key, state: p.state })),
    store: 'in-memory working store (starter index) + durable platform event feed write-through',
    identity: 'OS session (authenticate + STAFF_ROLES); tool tiers mapped from OS roles'
  });
});

router.get('/intelligence/connections', staffOnly, (req, res) => {
  res.json({ connections: CONNECTIONS, providers: providerStates() });
});

router.get('/intelligence/catalog', staffOnly, (req, res) => {
  res.json({ records: catalogList(), index: knowledgeIndex() });
});

router.post('/intelligence/search', staffOnly, (req, res) => {
  const { q } = req.body || {};
  if (typeof q !== 'string' || !q.trim() || q.length > 300) return res.status(400).json({ error: 'Invalid query' });
  res.json(searchIndex(q.trim(), actorOf(req)));
});

router.get('/intelligence/insights', staffOnly, async (req, res) => {
  res.json(await insights(actorOf(req)));
});

router.get('/intelligence/recommendations', staffOnly, async (req, res) => {
  res.json(await recommendations(actorOf(req)));
});

router.get('/intelligence/predict', staffOnly, async (req, res) => {
  res.json(await predict(actorOf(req)));
});

router.post('/intelligence/tools/run', staffOnly, async (req, res) => {
  const { tool, params, authorized } = req.body || {};
  if (typeof tool !== 'string') return res.status(400).json({ error: 'Invalid tool' });
  const tier = tierForRoles(req.user?.roles || []);
  const out = await runTool({ tool, params: params || {}, tier, authorized: authorized === true }, actorOf(req));
  res.status(out.status).json(out.body);
});

router.get('/intelligence/tools', staffOnly, (req, res) => {
  res.json({ tools: TOOLS, yourTier: tierForRoles(req.user?.roles || []) });
});

router.get('/intelligence/dispatcher-board', staffOnly, (req, res) => {
  res.json(dispatcherBoard());
});

router.post('/intelligence/maps/geocode', staffOnly, async (req, res) => {
  const { q } = req.body || {};
  if (typeof q !== 'string' || !q.trim() || q.length > 300) return res.status(400).json({ error: 'Invalid query' });
  const out = await mapGeocode(q.trim());
  res.status(out.status).json(out.body);
});

router.post('/intelligence/maps/directions', staffOnly, async (req, res) => {
  const { from, to } = req.body || {};
  const okCoord = (c) => Array.isArray(c) && c.length === 2 && c.every(n => typeof n === 'number' && Number.isFinite(n));
  if (!okCoord(from) || !okCoord(to)) return res.status(400).json({ error: 'from and to must be [lng, lat] number pairs' });
  const out = await mapDirections(from, to);
  res.status(out.status).json(out.body);
});

router.get('/intelligence/summary', staffOnly, (req, res) => {
  res.json(summary());
});

export default router;
