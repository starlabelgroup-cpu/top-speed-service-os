/**
 * Turbo AI Powered Search — routes (Ramone directive 2026-11-28).
 *
 * Public:  GET  /turbo-search/status   — corpus + AI platform states
 *          GET  /turbo-search/search   — hybrid search over public docs
 *          POST /turbo-search/ask      — grounded answer with citations
 *          POST /turbo-search/mcp      — MCP endpoint so external AI
 *                                        platforms (ChatGPT, Claude, …)
 *                                        can query Top Speed's search
 * Staff:   GET  /turbo-search/parts    — parts catalog search, token +
 *                                        role gated per-route (this
 *                                        router mounts at the shared
 *                                        /api/v1 prefix, so auth is
 *                                        applied per-route only, never
 *                                        router-wide)
 */
import { Router } from 'express';
import { turboSearch, turboAsk, turboStatus } from '../services/turboSearch.js';
import { logAiActivity } from '../services/aiSearchActivity.js';
import { turboSuperSearch, turboSourceStatus } from '../services/turboSearchSources.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { ROLES } from '../config/security.js';

const router = Router();

const STAFF_ROLES = [
  ROLES.PLATFORM_ADMIN,
  ROLES.COMPANY_OWNER,
  ROLES.COMPANY_ADMIN,
  ROLES.DISPATCHER,
  ROLES.PROVIDER_OWNER,
  ROLES.PROVIDER_TECH,
  ROLES.TECHNICIAN,
];

router.get('/turbo-search/status', (req, res) => {
  res.json({ ok: true, ...turboStatus(), sources: turboSourceStatus() });
});


const COMMERCIAL_HOSTS = new Set(['appliancepro.net', 'www.appliancepro.net', 'appliancepro.app', 'www.appliancepro.app']);
function audienceForRequest(req, explicit) {
  const q = String(explicit || '').trim().toLowerCase();
  if (q === 'commercial' || q === 'residential') return q;
  const origin = String(req.headers.origin || req.headers.referer || '');
  try {
    if (COMMERCIAL_HOSTS.has(new URL(origin).hostname.toLowerCase())) return 'commercial';
  } catch { /* default audience */ }
  return undefined;
}

router.get('/turbo-search/search', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.status(400).json({ ok: false, error: 'q is required' });
  const types = String(req.query.type || '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
  try {
    if (String(req.query.sources || '') === 'super') {
      const out = await turboSuperSearch(q, { limit: req.query.limit, lat: req.query.lat, lng: req.query.lng, page: req.query.page, audience: audienceForRequest(req, req.query.audience) });
      return res.json({ ok: true, ...out });
    }
    const out = await turboSearch(q, { limit: req.query.limit, types: types.length ? types : undefined, audience: audienceForRequest(req, req.query.audience) });
    logAiActivity({ engine: 'turbo', kind: 'search', query: q, source: 'turbo-search', results: (out.results || []).length });
    res.json({ ok: true, ...out });
  } catch (err) {
    res.status(500).json({ ok: false, error: 'search failed' });
  }
});

router.post('/turbo-search/ask', async (req, res) => {
  const question = String(req.body?.question || '').trim();
  if (!question) return res.status(400).json({ ok: false, error: 'question is required' });
  try {
    const out = await turboAsk(question, {
      audience: audienceForRequest(req, req.body?.audience),
      // No provider chosen → the engine priority decides (Muse AI
      // main, OpenAI second, other AI last — Ramone directive
      // 2026-11-28). An explicit choice is honored exactly.
      provider: req.body?.provider || undefined,
      model: req.body?.model || undefined,
    });
    logAiActivity({ engine: 'turbo', kind: 'ask', query: question, source: 'turbo-ask', provider: out?.provider || null });
    res.json({ ok: true, ...out });
  } catch (err) {
    if (err.code === 'PROVIDER_NOT_CONNECTED') {
      return res.status(503).json({ ok: false, error: err.message, provider: err.provider });
    }
    if (err.code === 'MODEL_UNKNOWN') {
      return res.status(400).json({ ok: false, error: err.message, provider: err.provider, models: err.models });
    }
    res.status(500).json({ ok: false, error: 'ask failed' });
  }
});

router.get('/turbo-search/parts', authenticate, requireRole(...STAFF_ROLES), async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.status(400).json({ ok: false, error: 'q is required' });
  try {
    const out = await turboSearch(q, { limit: req.query.limit, types: ['part'], staff: true });
    res.json({ ok: true, ...out });
  } catch (err) {
    res.status(500).json({ ok: false, error: 'parts search failed' });
  }
});

// ---- MCP (Model Context Protocol) — external AI platforms query us here ----
const MCP_TOOLS = [
  {
    name: 'turbo_search',
    description:
      'Search Top Speed Appliance published information (services, symptoms, cities, FAQs) with Turbo AI Powered Search. Returns ranked results with links.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'What to search for' },
        limit: { type: 'number', description: 'Max results (default 8)' },
      },
      required: ['query'],
    },
  },
  {
    name: 'turbo_ask',
    description:
      'Ask a question about Top Speed Appliance services and get a grounded answer with citations, from Turbo AI Powered Search.',
    inputSchema: {
      type: 'object',
      properties: {
        question: { type: 'string', description: 'The question to answer' },
      },
      required: ['question'],
    },
  },
];

router.post('/turbo-search/mcp', async (req, res) => {
  const body = req.body || {};
  const { id, method, params } = body;
  const reply = (result) => res.json({ jsonrpc: '2.0', id: id ?? null, result });
  const fail = (code, message) => res.json({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });
  try {
    if (method === 'initialize') {
      return reply({
        protocolVersion: params?.protocolVersion || '2025-03-26',
        capabilities: { tools: {} },
        serverInfo: { name: 'Turbo AI Powered Search', version: '1.0.0' },
      });
    }
    if (method === 'ping') return reply({});
    if (method === 'tools/list') return reply({ tools: MCP_TOOLS });
    if (method === 'tools/call') {
      const name = params?.name;
      const args = params?.arguments || {};
      if (name === 'turbo_search') {
        const out = await turboSearch(String(args.query || ''), { limit: args.limit || 8 });
        return reply({
          content: [{ type: 'text', text: JSON.stringify(out.results, null, 2) }],
          structuredContent: out,
        });
      }
      if (name === 'turbo_ask') {
        const out = await turboAsk(String(args.question || ''));
        return reply({
          content: [{ type: 'text', text: out.answer }],
          structuredContent: out,
        });
      }
      return fail(-32602, `Unknown tool: ${name}`);
    }
    if (typeof method === 'string' && method.startsWith('notifications/')) {
      return res.status(204).end();
    }
    return fail(-32601, `Method not found: ${method}`);
  } catch (err) {
    return fail(-32603, err.message || 'internal error');
  }
});

export default router;
