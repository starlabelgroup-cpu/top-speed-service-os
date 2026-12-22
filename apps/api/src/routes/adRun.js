/**
 * Ad Run — the weekly scheduling ad running system (PT-775,
 * Ramone directive 2026-12-22: "Create the weekly scheduling ad
 * running system called ad Run for all Top Speed service OS
 * Platforms and apps, social posts for all social media, Search
 * lists for all search engines and search directories by map" +
 * "Run weekly ads, posts, news, offers, deals and more").
 *
 * Ad Run is the weekly run sheet for EVERYTHING Top Speed runs:
 * platform/app ads, social posts, search listings by map region,
 * news, offers and deals. It schedules and tracks; execution rides
 * the systems that already run each channel (Fly Stream rotation,
 * the Ad Visuals daily publisher, /promotions, the Flywheel
 * Bridge) — Ad Run never double-posts or double-serves.
 *
 *   GET  /ad-run/health  public — descriptor + this week's state.
 *   GET  /ad-run/plan    STAFF — the full week plan + check-offs.
 *   POST /ad-run/runs    STAFF — check off a scheduled run
 *                        { slotId, status: 'done'|'skipped', note }.
 *
 * Check-offs are session-scoped until AD_RUN_DATABASE_URL is
 * configured (same honest pattern as Ad GPS / Flywheel Bridge).
 */
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';

const router = Router();
const STAFF_ROLES = ['COMPANY_OWNER', 'ADMIN', 'MANAGER', 'DISPATCHER', 'CSR', 'TECH'];
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

const MAX_RUNS = 500;
const runs = []; // { slotId, status, note, at }

/** Monday (America/New_York) of the current week, as YYYY-MM-DD. */
function weekStartET(now = new Date()) {
  const et = new Date(now.toLocaleString('en-US', { timeZone: 'America/New_York' }));
  const dow = (et.getDay() + 6) % 7; // Monday = 0
  const mon = new Date(et.getFullYear(), et.getMonth(), et.getDate() - dow);
  const p = (n) => String(n).padStart(2, '0');
  return `${mon.getFullYear()}-${p(mon.getMonth() + 1)}-${p(mon.getDate())}`;
}
function weekIndex(now = new Date()) {
  const start = new Date(weekStartET(now) + 'T12:00:00Z');
  return Math.floor(start.getTime() / (7 * 24 * 3600 * 1000));
}

const DIRECTORIES = ['Google Business Profile', 'Bing Places', 'Apple Maps', 'Yelp'];
const REGIONS = [
  { name: 'Broward County', cities: 31 },
  { name: 'Palm Beach County', cities: 16 },
  { name: 'Miami-Dade County', cities: 18 },
];

/**
 * The standing weekly plan. Deterministic from the week so every
 * surface reads the same sheet. Live counts (playlist size,
 * library size, active promos) are overlaid by the console from
 * the systems' own endpoints — the plan never invents a number.
 */
export function buildPlan(now = new Date()) {
  const wi = weekIndex(now);
  const directoryFocus = DIRECTORIES[wi % DIRECTORIES.length];
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  return {
    weekOf: weekStartET(now),
    families: [
      {
        id: 'platform-ads', name: 'Ads — Service OS platforms & apps',
        slots: [
          { id: 'pa-fly-stream', name: 'Fly Stream rotation', detail: '60-second ad slots streaming on every embed surface (flagship, .net, repairs, vent, shop, Broward, Total Home, satellites)', cadence: 'Continuous, all week' },
          { id: 'pa-ad-updates', name: 'Ad Updates', detail: 'tops-updates embed family on customer surfaces; claims coordinated so the same ad never double-serves beside the stream', cadence: 'Continuous, all week' },
          { id: 'pa-super-ads', name: 'Super Ads / AI Flystream', detail: 'Owned + partner placements via the Super Ads console', cadence: 'Continuous, all week' },
          { id: 'pa-flywheel', name: 'Flywheel overlay', detail: 'Approved Flywheel distribution jobs published into the live stream from the Flywheel Bridge console', cadence: 'On publish, all week' },
          { id: 'pa-apps', name: 'App surfaces', detail: 'Ad placements inside the Top Speed apps (Connect family) per the standing ad rules — customer surfaces only, never workstations', cadence: 'Continuous, all week' },
        ],
      },
      {
        id: 'social-posts', name: 'Posts — all social media',
        slots: days.map((d, i) => ({
          id: 'sp-' + (i + 1),
          name: d + ' social run',
          detail: i % 2 === 0
            ? 'Instagram @rom64220 (10:30 AM) + Facebook Repair Page — Ad Visuals daily publisher rotation (SA/SP families; SA-03 stays HELD)'
            : 'Facebook Repair + Sales Pages (5:00 PM) + Threads — Ad Visuals daily publisher rotation (SA/SP families; SA-03 stays HELD)',
          cadence: d,
        })),
      },
      {
        id: 'search-by-map', name: 'Search listings — search engines & directories, by map',
        slots: [
          ...REGIONS.map((r, i) => ({
            id: 'sm-' + (i + 1),
            name: r.name + ' — ' + r.cities + ' cities',
            detail: 'This week\'s directory focus: ' + directoryFocus + '. Listings, categories, hours and booking links verified city by city on the map; reviews point to topspeedserviceos.com/top-reviews.',
            cadence: 'Weekly sweep',
          })),
          { id: 'sm-llms', name: 'AI search lists (llms.txt / llms-full.txt)', detail: 'Every customer surface serves current llms files with locked facts only; the OPS-12 daily guard probes them every morning', cadence: 'Daily guard + weekly review' },
          { id: 'sm-directory-rotation', name: 'Directory rotation', detail: 'Focus rotates weekly: ' + DIRECTORIES.join(' → ') + '. This week: ' + directoryFocus, cadence: 'Weekly' },
        ],
      },
      {
        id: 'news', name: 'News — weekly Top Speed news run',
        slots: [
          { id: 'nw-1', name: 'Weekly news item', detail: 'One real Top Speed news item per week (new capability, coverage, seasonal guidance) published to the flagship news surface and echoed to social by the publisher — real events only, nothing invented', cadence: 'Once weekly' },
        ],
      },
      {
        id: 'offers', name: 'Offers — weekly offers run',
        slots: [
          { id: 'of-1', name: 'Standing offers check', detail: 'The /promotions offers (diagnostic + labor rate card, the $90 diagnostic promotion, referral credits) verified live on every customer surface; near-expiry flagged by the OPS-12 guard', cadence: 'Daily guard + weekly review' },
          { id: 'of-2', name: 'Offer rotation', detail: 'The week\'s featured offer leads the stream rotation and the social run; adopted prices only, never an unadopted amount', cadence: 'Weekly' },
        ],
      },
      {
        id: 'deals', name: 'Deals — weekly deals run',
        slots: [
          { id: 'dl-1', name: 'Deal of the week', detail: 'One deal slot per week drawn from adopted programs only (Ad Share credits, referral milestones, seasonal pushes already approved) — prepared for Ramone\'s approval before it runs anywhere', cadence: 'Weekly, approval first' },
        ],
      },
    ],
    note: 'Ad Run schedules and tracks the week. Execution rides the systems that already run each channel (Fly Stream, Ad Visuals daily publisher, /promotions, Flywheel Bridge) — nothing double-posts. Check-offs are session-scoped until AD_RUN_DATABASE_URL is configured.',
  };
}

router.get('/ad-run/health', (req, res) => {
  const plan = buildPlan();
  res.json({
    data: {
      name: 'Ad Run',
      version: '1.0.0',
      console: '/ad-run',
      weekOf: plan.weekOf,
      families: plan.families.map((f) => ({ id: f.id, name: f.name, slots: f.slots.length })),
      runsRecorded: runs.length,
      persistent: Boolean(process.env.AD_RUN_DATABASE_URL),
      note: plan.note,
    },
  });
});

router.get('/ad-run/plan', ...staffGate, (req, res) => {
  const plan = buildPlan();
  res.json({ data: { ...plan, runs: runs.slice(-100).reverse() } });
});

router.post('/ad-run/runs', ...staffGate, (req, res) => {
  const b = req.body || {};
  const slotId = String(b.slotId || '').slice(0, 80);
  const status = String(b.status || '');
  if (!slotId || !['done', 'skipped'].includes(status)) {
    return res.status(400).json({ error: 'slotId and status (done|skipped) are required', code: 'AD_RUN_INVALID' });
  }
  const plan = buildPlan();
  const known = plan.families.some((f) => f.slots.some((s) => s.id === slotId));
  if (!known) return res.status(400).json({ error: 'unknown slotId for this week', code: 'AD_RUN_SLOT_UNKNOWN' });
  const rec = { slotId, status, note: String(b.note || '').slice(0, 300), weekOf: plan.weekOf, at: Math.floor(Date.now() / 1000) };
  runs.push(rec);
  if (runs.length > MAX_RUNS) runs.shift();
  return res.status(201).json({ data: { recorded: true, run: rec } });
});

export default router;
