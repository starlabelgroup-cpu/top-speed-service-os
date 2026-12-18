/**
 * Top Speed Ad Partnerships — Service OS V5 (Area 149)
 *
 * Private staff workspace for managing appliance-repair advertising
 * across partner websites, apps, physical locations and ad channels,
 * built from the Owner's supplied Ad Partnerships package (codex handoff
 * + Operating Guide V1–V5, 2026-12-17 22:58 EST "Build full super
 * systems"). The guide governs behaviour section by section:
 *
 *   §01 workspaces   Sample data / Live workspace, saved separately
 *   §02 network      prospects, stages, comparison
 *   §03 scoring      priority score + cost per 1,000 visits (core)
 *   §04 campaigns    approvals, review sequence, edit → Pending
 *   §05 analytics    activity entry + CSV import (core validation)
 *   §06 reporting    reports + planner conflicts/budget checks
 *   §07 payouts      earned / paid / outstanding / credit
 *   §08 studio       creative formats, safe URLs, snapshots
 *   §09 bookings     UTM matching, duplicate refs, collections
 *   §10 example      worked-example reporting math
 *
 * Persistence follows the package's own API contract (route.ts in the
 * handoff): GET reads a workspace by name; POST saves a payload with
 * an optimistic revision check — a stale revision is refused so the
 * client reloads before retrying. Storage is the flagship pattern for
 * serverless (in-memory store seeded per workspace name; records
 * persist for the life of the function instance — the same stated
 * limitation as Areas 146/148; no external DB is claimed).
 *
 * Gate discipline: EVERY route is behind the staff gate per-route
 * (authenticate + requireCompany + STAFF_ROLES). There is deliberately
 * NO router-level auth middleware — this router mounts at the shared
 * /api/v1 prefix and an unscoped gate would wall every router after
 * it (2026-11-17 incident). Signed-out calls answer 401 with no data.
 * The workspace is private: it is never linked from public surfaces.
 *
 * No money moves through this API and nothing here contacts a
 * partner: campaign activation records a decision in the app;
 * publishing, buying inventory and paying partners happen externally,
 * exactly as the guide states.
 */
import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import * as core from '../lib/adPartnershipsCore.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];
const SPACES = ['Sample', 'Live'];

// --- workspace store (route.ts semantics: name + revision + payload) ---
const store = new Map(); // name -> { revision, data }
function getSpace(name) {
  if (!store.has(name)) store.set(name, { revision: 1, data: core.seedWorkspace(name, core.todayStr()) });
  return store.get(name);
}
const validSpace = (name) => (SPACES.includes(name) ? name : null);

router.get('/ad-partnerships/health', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ data: { status: 'ok', system: 'ad-partnerships', area: 149, version: 'V5', spaces: SPACES } });
});

// GET a workspace (route.ts GET: row or { revision: 0 } when absent —
// here both spaces are seeded on first read, so a row always exists).
router.get('/ad-partnerships/workspace', ...staffGate, (req, res) => {
  const name = validSpace(req.query.space);
  if (!name) return res.status(400).json({ error: 'Unknown workspace' });
  const row = getSpace(name);
  res.set('Cache-Control', 'no-store');
  res.json({ data: { name, revision: row.revision, workspace: row.data } });
});

// POST a workspace save (route.ts POST: revision-checked update, or
// insert at revision 1). Stale revision -> saved:false, client reloads.
router.post('/ad-partnerships/workspace', ...staffGate, (req, res) => {
  const { space, revision, data } = req.body || {};
  const name = validSpace(space);
  if (!name || !data || typeof data !== 'object') return res.status(400).json({ error: 'Invalid workspace payload' });
  const row = getSpace(name);
  if (Number(revision) !== row.revision) return res.json({ data: { saved: false, revision: row.revision } });
  row.data = data; row.revision += 1;
  res.set('Cache-Control', 'no-store');
  res.json({ data: { saved: true, revision: row.revision } });
});

// Derived views, computed server-side from the stored payload by the
// same core logic the package's tests govern.
router.get('/ad-partnerships/overview', ...staffGate, (req, res) => {
  const name = validSpace(req.query.space); if (!name) return res.status(400).json({ error: 'Unknown workspace' });
  const days = [7, 14, 30, 60].includes(Number(req.query.days)) ? Number(req.query.days) : 30;
  res.json({ data: core.overview(getSpace(name).data, days, core.todayStr()) });
});
router.get('/ad-partnerships/reports', ...staffGate, (req, res) => {
  const name = validSpace(req.query.space); if (!name) return res.status(400).json({ error: 'Unknown workspace' });
  const days = [7, 14, 30, 60].includes(Number(req.query.days)) ? Number(req.query.days) : 30;
  res.json({ data: core.campaignReport(getSpace(name).data, days, core.todayStr()) });
});
router.get('/ad-partnerships/planner', ...staffGate, (req, res) => {
  const name = validSpace(req.query.space); if (!name) return res.status(400).json({ error: 'Unknown workspace' });
  const today = core.todayStr();
  const from = core.isValidDateStr(req.query.from) ? req.query.from : core.addDays(today, -30);
  const through = core.isValidDateStr(req.query.through) ? req.query.through : core.addDays(today, 60);
  res.json({ data: core.planner(getSpace(name).data, from, through) });
});
router.get('/ad-partnerships/payouts', ...staffGate, (req, res) => {
  const name = validSpace(req.query.space); if (!name) return res.status(400).json({ error: 'Unknown workspace' });
  res.json({ data: core.partnerBalances(getSpace(name).data) });
});
router.get('/ad-partnerships/booking-report', ...staffGate, (req, res) => {
  const name = validSpace(req.query.space); if (!name) return res.status(400).json({ error: 'Unknown workspace' });
  const days = [0, 7, 30, 90].includes(Number(req.query.days)) ? Number(req.query.days) : 0;
  res.json({ data: core.bookingReport(getSpace(name).data, { campaignId: String(req.query.campaign || ''), days, today: core.todayStr() }) });
});

// Server-side CSV import (§05): validated + duplicate-checked by core;
// added rows are written back into the stored workspace.
router.post('/ad-partnerships/import', ...staffGate, (req, res) => {
  const name = validSpace((req.body || {}).space);
  if (!name || typeof (req.body || {}).csv !== 'string') return res.status(400).json({ error: 'space and csv are required' });
  const row = getSpace(name);
  const result = core.importActivity(row.data, req.body.csv, core.todayStr(), () => 'e' + randomUUID().slice(0, 8));
  if (result.added.length) { row.data = { ...row.data, activity: [...(row.data.activity || []), ...result.added] }; row.revision += 1; }
  res.json({ data: { added: result.added.length, rejected: result.rejected, revision: row.revision } });
});

// UTM / campaign-ID matching (§09).
router.post('/ad-partnerships/match', ...staffGate, (req, res) => {
  const name = validSpace((req.body || {}).space);
  if (!name) return res.status(400).json({ error: 'Unknown workspace' });
  const found = core.matchCampaign(getSpace(name).data, (req.body || {}).input || '');
  res.json({ data: { campaign: found ? { id: found.id, name: found.name } : null } });
});

// The guide's sample training CSV (§05), date = today.
router.get('/ad-partnerships/sample-csv', ...staffGate, (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.type('text/csv').send(core.sampleCsv(core.todayStr()));
});

export default router;
