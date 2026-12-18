import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { buildInterconnectRegistry } from '../services/interconnectRegistry.js';
import { IC_META, IC_SYSTEMS, IC_NODES, IC_EVENT_CONTRACT, IC_PARTNER_PASSPORT, IC_SPEED_HOME_READINESS, IC_SPEED_HOME, IC_CATALOG, IC_ROADMAP, IC_CATALOG_NOTE, IC_REDLINES, IC_GATES, IC_HONEST_STATE } from '../data/interconnect.js';

/**
 * Platform Interconnect console API (2026-11-19).
 *
 * the Owner's direction: "Write a super advanced software that
 * interconnect every platforms." The interconnect layer itself is
 * the one backend every surface already shares — universal signed-in
 * travel (services/sessionHandoff.js + the per-host /auth-handoff/
 * receivers), the durable cross-platform event feed
 * (db/platformEventsRepo.js behind GET /platform/events), and this
 * registry: the Workstation's map of every platform in the ecosystem
 * with its REAL connection state.
 *
 *   GET /interconnect/registry — every surface with its identity
 *   travel state (receiver live / shipped-pending-promotion / not
 *   built, with the date it was verified by an actual fetch), its
 *   API path to the one backend, the shared services it uses, and
 *   its most recent real event from the durable feed.
 *
 * Gate: the staff set exactly (STAFF_ROLES), carried PER ROUTE. This
 * router is mounted at the shared /api/v1 prefix, so there is
 * deliberately NO unscoped router.use gate here — an unscoped gate
 * on a shared-prefix router walls every router mounted after it
 * (the 2026-11-17 incident). Anonymous is 401, non-staff is 403.
 *
 * Data honesty: the registry invents nothing — connection states
 * were verified by fetching the real surfaces at build time (the
 * verification date rides in the payload), event data is read live
 * from the feed, and a feed that cannot be read reports
 * { available: false } instead of activity that never happened.
 */
const router = Router();

const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

router.get('/interconnect/registry', ...staffGate, async (req, res) => {
  const registry = await buildInterconnectRegistry();
  return res.json({ data: registry });
});


// --- InterConnect OS 5.0 registry + governance (the Owner 2026-12-17, Area 146) ---
// Added beside the Platform Interconnect registry above (untouched): the
// OS 5.0 canonical node registry, 19-system honest crosswalk, Event
// Contract v1, Partner Passport + Consent Gate spec, SuperExchange
// redline and Speed Home readiness. Governance/registry ONLY — no
// parallel records store, no second identity, no second booking path.
// Console page: /interconnect-os. All counts honest: partners 0,
// locations 0, spend 0; Square Station NOT_CONNECTED.
function icStatusCounts() {
  const counts = { LIVE: 0, PARTIAL: 0, PLANNED: 0, 'CONFLICT-GOVERNED': 0 };
  for (const s of IC_SYSTEMS) counts[s.status] = (counts[s.status] || 0) + 1;
  return counts;
}
router.get('/interconnect/os5/health', (req, res) => res.json({ data: {
  ok: true, area: 146, console: '/interconnect-os', systems: IC_SYSTEMS.length,
  nodes: IC_NODES.length, statusCounts: icStatusCounts(),
  partners: 0, locations: 0, spend: 0,
  square: 'NOT_CONNECTED', authority: 'Service OS / Book OS — single authority',
  codex: 'exact package live at /interconnect/ic (the Owner 2026-12-17); gated routes 401 until IC_TOKEN is set',
  note: IC_HONEST_STATE } }));
router.get('/interconnect/os5/crosswalk', (req, res) => res.json({ data: {
  meta: IC_META, systems: IC_SYSTEMS, statusCounts: icStatusCounts(),
  redlines: IC_REDLINES, gates: IC_GATES, honestState: IC_HONEST_STATE } }));
router.get('/interconnect/os5/systems/:id', (req, res) => {
  const s = IC_SYSTEMS.find((x) => x.id === req.params.id);
  if (!s) return res.status(404).json({ error: 'unknown system' });
  res.json({ data: s });
});
router.get('/interconnect/os5/nodes', (req, res) => res.json({ data: {
  nodes: IC_NODES, count: IC_NODES.length,
  chain: 'impression → click → call tap → booking (Book OS)',
  note: 'Canonical node registry: owner system, authoritative data, door, health route, honest status and gates per node. Square Station is NOT_CONNECTED; partners 0; locations 0.' } }));
router.get('/interconnect/os5/event-contract', (req, res) => res.json({ data: IC_EVENT_CONTRACT }));
router.get('/interconnect/os5/partner-passport', (req, res) => res.json({ data: IC_PARTNER_PASSPORT }));
router.get('/interconnect/os5/speed-home', (req, res) => res.json({ data: IC_SPEED_HOME_READINESS }));
router.get('/interconnect/os5/speed-home/console', (req, res) => res.json({ data: IC_SPEED_HOME }));
router.get('/interconnect/os5/catalog', (req, res) => res.json({ data: { entries: IC_CATALOG, count: IC_CATALOG.length, roadmap: IC_ROADMAP, note: IC_CATALOG_NOTE, status: 'PROPOSED roadmap vocabulary — the 19-system crosswalk governs live truth' } }));
router.get('/interconnect/os5/redlines', (req, res) => res.json({ data: {
  redlines: IC_REDLINES, gates: IC_GATES,
  superExchange: IC_SYSTEMS.find((x) => x.id === 'superexchange') } }));
router.get('/interconnect/os5/reports', ...staffGate, (req, res) => res.json({ data: {
  partners: 0, locations: 0, stations: 0, printed: 0, distributed: 0, spend: 0,
  speedHome: { console: '/speed-home', campaigns: IC_SPEED_HOME.campaigns.length, channels: IC_SPEED_HOME.channels.length, counts: IC_SPEED_HOME.counts },
  systems: IC_SYSTEMS.length, statusCounts: icStatusCounts(),
  note: 'Real zeros. InterConnect is a registry + governance layer: it reports the state of the systems it coordinates and invents nothing.' } }));

export default router;
