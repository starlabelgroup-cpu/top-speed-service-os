// ─── AI Search Database Manager (workstation, staff) ──────────────────────
// Ramone directive 2026-12-03: "Create the super turbo AI powered search
// engine database manager integrated with turbo.ai powered search engine
// and super speedy Ai database manager for all ai searches in Top Speed
// service OS under workstation."
//
// One staff console over the whole AI-search estate:
//  - Turbo AI Powered Search: corpus status (documents, embeddings,
//    per-type counts), the provider roster with TRUE statuses, corpus
//    browsing, and live test search / test ask.
//  - Super Speedy AI: engine status, the knowledge-base stats, the
//    Pepper Lists selling/task knowledge, and a live chat test.
//  - Pepper Lists: the AI catalog totals and the connector registry
//    summary that feed the same searches.
// Read + test only: the corpus is code-defined (data/turboSearchDocs.js
// and services/plCatalog.js), so this manager reports and exercises it —
// it never pretends to edit records that live in code.
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { TURBO_SEARCH_DOCS, turboDocText } from '../data/turboSearchDocs.js';
import { turboSearch, turboAsk, turboStatus } from '../services/turboSearch.js';
import { speedyStatus, speedyChat } from '../services/speedy.js';
import { speedyKnowledgeSections } from '../services/speedyKnowledge.js';
import { knowledgeStats } from '../knowledge/index.js';
import { categoryTree } from '../services/plCatalog.js';
import { allConnectors } from '../services/plConnectors.js';
import { recentAiActivity, aiActivityCounts } from '../services/aiSearchActivity.js';
import { listUploadedDocs, addUploadedDocs, removeUploadedDoc, uploadCounts, uploadedAsCorpusDocs, UPLOAD_KINDS } from '../services/aiOverlay.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

// GET /ai-search/status — the whole estate in one read.
router.get('/ai-search/status', ...staffGate, (req, res) => {
  const turbo = turboStatus();
  const speedy = speedyStatus();
  const catalog = categoryTree();
  const connectors = allConnectors();
  res.json({
    turbo: {
      name: turbo.name, documents: turbo.documents, byType: turbo.byType,
      embeddingModel: turbo.embeddingModel, embeddedDocuments: turbo.embeddedDocuments,
      embeddingCoverage: turbo.documents ? Math.round((turbo.embeddedDocuments / turbo.documents) * 100) : 0,
      providers: turbo.providers, models: turbo.models, agents: turbo.agents,
    },
    speedy: {
      configured: !!speedy.configured, model: speedy.model || null,
      knowledgeSections: speedyKnowledgeSections().length,
      knowledge: knowledgeStats(),
      tools: ['pepper_lists_search', 'pepper_lists_draft_listing', 'pepper_lists_create_listing', 'pepper_lists_my_listings', 'search_knowledge', 'send_referral_invite', 'get_referral_status', 'get_job_departments', 'request_refund_approval', 'escalate_to_human_professional'],
    },
    activity: aiActivityCounts(),
    uploads: { ...uploadCounts(), kinds: UPLOAD_KINDS },
    pepperListsCatalog: catalog.totals,
    connectors: {
      total: connectors.length,
      connected: connectors.filter((c) => c.status === 'CONNECTED').length,
      notConnected: connectors.filter((c) => c.status === 'NOT_CONNECTED').length,
      applicationRequired: connectors.filter((c) => c.status === 'APPLICATION_REQUIRED').length,
      manual: connectors.filter((c) => c.status === 'MANUAL').length,
      setupOnly: connectors.filter((c) => c.status === 'SETUP_ONLY').length,
    },
  });
});

// GET /ai-search/corpus — browse the Turbo Search corpus.
// Params: type, visibility, q (title/body substring), limit, offset.
router.get('/ai-search/corpus', ...staffGate, (req, res) => {
  const type = String(req.query.type || '').trim();
  const visibility = String(req.query.visibility || '').trim();
  const q = String(req.query.q || '').trim().toLowerCase();
  const limit = Math.min(200, Math.max(1, Number(req.query.limit || 50)));
  const offset = Math.max(0, Number(req.query.offset || 0));
  let docs = [...TURBO_SEARCH_DOCS, ...uploadedAsCorpusDocs()];
  if (type) docs = docs.filter((d) => d.type === type);
  if (visibility) docs = docs.filter((d) => d.visibility === visibility);
  if (q) docs = docs.filter((d) => turboDocText(d).toLowerCase().includes(q));
  const total = docs.length;
  const page = docs.slice(offset, offset + limit).map((d) => ({
    id: d.id, type: d.type, visibility: d.visibility, title: d.title,
    url: d.url || null, snippet: String(d.body || '').slice(0, 220),
    source: d.uploaded ? 'upload' : 'database',
  }));
  res.json({ total, limit, offset, docs: page });
});

// ─── Upload connectors ────────────────────────────────────────────────────
// POST /ai-search/upload { docs: [{ target, type, title, body, category,
// market, url, keywords, visibility }] } — upload database information
// for products, services, businesses, places, people, things, parts and
// more. Corpus uploads flow into Turbo AI Search on every surface;
// catalog uploads flow into Pepper Lists search. Staff only.
router.post('/ai-search/upload', ...staffGate, (req, res) => {
  const docs = Array.isArray(req.body?.docs) ? req.body.docs : null;
  if (!docs || !docs.length) return res.status(400).json({ error: 'docs array is required' });
  if (docs.length > 200) return res.status(400).json({ error: 'At most 200 records per upload' });
  const clean = [];
  const rejected = [];
  docs.forEach((d, i) => {
    const title = String(d?.title || '').trim();
    const body = String(d?.body || '').trim();
    if (title.length < 3 || body.length < 10) { rejected.push({ index: i, reason: 'title (3+ chars) and body (10+ chars) are required' }); return; }
    clean.push({
      target: d.target, type: d.type, title, body,
      category: d.category, market: d.market, url: d.url,
      keywords: d.keywords, visibility: d.visibility,
    });
  });
  if (!clean.length) return res.status(400).json({ error: 'No valid records in this upload', rejected });
  const added = addUploadedDocs(clean, req.user?.email || req.user?.id || 'staff');
  logAiActivity({ engine: 'turbo', kind: 'upload', query: `${added.length} records uploaded`, source: 'ai-search-manager', results: added.length });
  res.status(201).json({ added: added.length, rejected, uploads: uploadCounts() });
});

// GET /ai-search/uploads — the uploaded records, newest last.
router.get('/ai-search/uploads', ...staffGate, (req, res) => {
  res.json({ uploads: listUploadedDocs(), counts: uploadCounts(), kinds: UPLOAD_KINDS });
});

// DELETE /ai-search/uploads/:id — remove one uploaded record.
router.delete('/ai-search/uploads/:id', ...staffGate, (req, res) => {
  const ok = removeUploadedDoc(String(req.params.id || ''));
  if (!ok) return res.status(404).json({ error: 'Upload not found' });
  res.json({ removed: true, uploads: uploadCounts() });
});

// GET /ai-search/activity — the flow-back feed both managers read:
// every Turbo search/ask, Pepper Lists search and Speedy chat on this
// deployment, newest first. Live deployment activity (resets on
// redeploy) — labeled that way in the console.
router.get('/ai-search/activity', ...staffGate, (req, res) => {
  res.json({ counts: aiActivityCounts(), events: recentAiActivity(req.query.limit) });
});

// POST /ai-search/test-search { q, limit } — ranked Turbo Search results.
router.post('/ai-search/test-search', ...staffGate, async (req, res) => {
  const q = String(req.body?.q || '').trim();
  if (!q) return res.status(400).json({ error: 'q is required' });
  const out = await turboSearch(q, { limit: Math.min(20, Math.max(1, Number(req.body?.limit || 8))) });
  const results = (out.results || []).map((r) => ({
    id: r.id || r.doc?.id || null, type: r.type || r.doc?.type || null,
    title: r.title || r.doc?.title || null, url: r.url || r.doc?.url || null,
    score: r.score ?? null,
  }));
  res.json({ query: q, results });
});

// POST /ai-search/test-ask { q } — the grounded Turbo AI answer.
router.post('/ai-search/test-ask', ...staffGate, async (req, res) => {
  const q = String(req.body?.q || '').trim();
  if (!q) return res.status(400).json({ error: 'q is required' });
  const out = await turboAsk(q, {});
  res.json({ query: q, answer: out?.answer || null, provider: out?.provider || null });
});

// POST /ai-search/test-speedy { message } — a live Speedy chat test.
router.post('/ai-search/test-speedy', ...staffGate, async (req, res) => {
  const message = String(req.body?.message || '').trim();
  if (!message) return res.status(400).json({ error: 'message is required' });
  if (!speedyStatus().configured) return res.status(503).json({ error: 'Speedy is not configured on this deployment' });
  const out = await speedyChat({ message });
  res.json({ message, reply: out.reply, model: out.model || null });
});

export default router;
