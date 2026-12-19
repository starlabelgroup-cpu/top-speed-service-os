import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { SYSTEM, STACK, CATEGORIES, SECTIONS, DECISION_LAYER, ASK, COORDINATION, INSTALLATION_CHANNELS, FOUNDING_DOCUMENTS, INTAKE, GATES, HONESTY } from '../applianceMaster/registry.js';

/**
 * APPLIANCE MASTER (Area 160) — staff API.
 *
 * Appliance Master is the industry-oversight brain of the Top Speed
 * ecosystem — "the crown jewel of the AI" (the Owner, 2026-12-19
 * 00:53 EST). OPERATOR = Pepper; BRAIN = Muse (top of the AI stack:
 * Muse → Perplexity / Claude / ChatGPT (OpenAI) / Gemini).
 *
 * CREATE (Owner, 2026-12-19 00:53–00:57 EST): the Appliance Master OS
 * (this API + the /appliance-master staff console) and the Appliance
 * Master app are built FROM the Owner's founding documents (Master AI
 * system prompt 2026-11-25 + batch mates, BLUEPRINT_10, MASTER_BLUEPRINT_17,
 * SPEC_32, SPEC_41, Network Master Blueprint). Where those documents
 * require data or connections that do not exist yet, the payload says
 * so plainly (NOT_CONFIGURED / PLANNED) — no invented statistics,
 * prices, quotes or laws (system prompt rules 1–3, 6). The Owner's
 * production code files land behind these same boundaries (INTAKE).
 *
 * Discipline: every staff route below sits behind the path-scoped
 * staff gate inside THIS router (the shared /api/v1 prefix rule);
 * only /appliance-master/health is public.
 */

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

function overviewPayload() {
  return {
    ok: true,
    system: SYSTEM.id,
    area: SYSTEM.area,
    name: SYSTEM.name,
    fullName: SYSTEM.fullName,
    crownLine: SYSTEM.crownLine,
    operator: SYSTEM.operator,
    brain: SYSTEM.brain,
    side: SYSTEM.side,
    focus: SYSTEM.focus,
    console: SYSTEM.console,
    stack: STACK,
    categories: CATEGORIES,
    sections: SECTIONS,
    decisions: DECISION_LAYER,
    ask: ASK,
    gates: GATES,
    honesty: HONESTY,
  };
}

function systemPayload() {
  return {
    ok: true,
    system: SYSTEM.id,
    area: SYSTEM.area,
    directive: SYSTEM.directive,
    coordination: COORDINATION,
    channels: INSTALLATION_CHANNELS,
    documents: FOUNDING_DOCUMENTS,
    intake: INTAKE,
    gates: GATES,
    honesty: HONESTY,
  };
}

router.get('/appliance-master/health', (req, res) => {
  res.json({ ok: true, system: SYSTEM.id, area: SYSTEM.area, name: SYSTEM.name });
});

router.use('/appliance-master', ...staffGate);

router.get('/appliance-master/overview', (req, res) => res.json(overviewPayload()));
router.get('/appliance-master/system', (req, res) => res.json(systemPayload()));
router.get('/appliance-master/sections', (req, res) => res.json({ ok: true, categories: CATEGORIES, sections: SECTIONS }));
router.get('/appliance-master/decisions', (req, res) => res.json({ ok: true, decisions: DECISION_LAYER }));

export default router;
