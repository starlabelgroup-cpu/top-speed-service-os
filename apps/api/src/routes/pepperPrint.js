import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { FLYER_CAMPAIGNS, FLYER_META } from '../data/flyerCampaigns.js';
import { AD_VISUALS } from '../data/adVisuals.js';

/**
 * Pepper Print Agent — the agent system that manages ALL printing
 * (PT-722, Owner directive 2026-12-19: "Create the pepper print agent
 * system to manage all printing").
 *
 *   GET /pepper-print/overview — the management picture: the flyer
 *     database and its print readiness, the visuals library, and the
 *     Speed Print pipeline pointers, plus the agent's rule-based
 *     checks (computed from real data, never invented).
 *
 * The agent manages and prepares; it never approves or releases a
 * print job — approvals stay human and recorded inside Speed Print
 * (its own rule). Staff-gated exactly like Speed Print. Mounted at
 * the shared /api/v1 prefix; every route carries its own gate.
 */
const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

router.get('/pepper-print/overview', ...staffGate, (req, res) => {
  const withFiles = FLYER_CAMPAIGNS.filter((p) => p.pdf || p.png).length;
  const byDoor = {};
  const byPlay = {};
  for (const p of FLYER_CAMPAIGNS) {
    byDoor[p.door] = (byDoor[p.door] || 0) + 1;
    byPlay[p.play] = (byPlay[p.play] || 0) + 1;
  }
  const checks = [];
  checks.push({ level: 'ok', text: `${FLYER_CAMPAIGNS.length} flyer campaigns are print-ready through their print sheets (QR included); ${withFiles} also carry produced PDF/PNG files.` });
  checks.push({ level: 'info', text: 'Print production runs in Speed Print: requests are created from any Fly Book piece and approved by a person before a job exists. The agent never approves or releases a job.' });
  checks.push({ level: 'info', text: 'Speed Print pipeline counts (requests, jobs, inventory) live in its dashboard endpoint — the Pepper Print console reads them live. Note: the Speed Print port keeps its working store in memory, so its queues reset on redeploy; the Fly Book register and this database are the durable record.' });
  if (!withFiles) checks.push({ level: 'warn', text: 'No produced PDF/PNG files yet — print sheets are the print path until files are produced.' });
  res.json({
    data: {
      agent: 'Pepper Print Agent',
      role: 'Manages all printing across Top Speed: Fly Book campaigns, Speed Print production, print readiness and the visuals library.',
      flyers: {
        total: FLYER_META.total, originals: FLYER_META.originals, generated: FLYER_META.generated,
        withProducedFiles: withFiles, printSheetReady: FLYER_CAMPAIGNS.length,
        byDoor, byPlay, printed: FLYER_META.printed, distributed: FLYER_META.distributed, spend: FLYER_META.spend,
      },
      visuals: { total: AD_VISUALS.length },
      speedPrint: {
        console: '/speed-print',
        endpoints: {
          dashboard: '/api/v1/speed-print/dashboard',
          flyBook: '/api/v1/speed-print/fly-book',
          requests: '/api/v1/speed-print/requests',
          fromFlyBook: '/api/v1/speed-print/requests/from-fly-book/:pieceId',
          jobs: '/api/v1/speed-print/jobs',
          inventory: '/api/v1/speed-print/inventory',
          reports: '/api/v1/speed-print/reports/costs',
        },
      },
      branding: {
        remit: 'Speed Print — Internal Branding & Print Production Operations (Area 151)',
        covers: ['Brands', 'Templates', 'Assets & versions', 'Uniform issues', 'Vehicle branding', 'Print requests', 'Production jobs', 'Inventory & movements', 'Vendors', 'Campaigns & QR tests'],
        endpoints: {
          brands: '/api/v1/speed-print/brands',
          templates: '/api/v1/speed-print/templates',
          assets: '/api/v1/speed-print/assets',
          uniformIssues: '/api/v1/speed-print/uniform-issues',
          vehicles: '/api/v1/speed-print/vehicles',
          vendors: '/api/v1/speed-print/vendors',
          reports: '/api/v1/speed-print/reports/turnaround',
        },
        note: 'Branding and production records live in Speed Print (staff-gated); the Pepper Print console reads them live. The Fly Book templates feed Speed Print automatically — every flyer campaign is a producible template there.',
      },
      checks,
      generatedAt: new Date().toISOString(),
    },
  });
});

export default router;
