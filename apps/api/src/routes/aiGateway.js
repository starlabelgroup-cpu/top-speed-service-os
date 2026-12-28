/**
 * AI Gateway — routes (PT-855 production merge; see services/aiGateway.js
 * for provenance). Mounts at the shared /api/v1 prefix, so auth is
 * PER-ROUTE only, never router-wide (the shared-prefix rule). Every route
 * lives under /ai-gateway/*.
 *
 * Public: GET /ai-gateway/health — provider + adapter status summary only.
 * Staff:  GET  /ai-gateway/engines
 *         POST /ai-gateway/ask            — the governed ChatGPT chat box API
 *         GET  /ai-gateway/actions        — action policy catalog
 *         POST /ai-gateway/actions        — AUTO executes; consequential
 *                                           actions become PENDING approvals
 *         GET  /ai-gateway/approvals
 *         POST /ai-gateway/approvals
 *         PATCH /ai-gateway/approvals/:id — deciders per APR-20261228-012
 *                                           (OWNER/MANAGER/OPERATIONS/STAFF
 *                                           tiers; CUSTOMER never decides)
 *         POST /ai-gateway/events         — idempotent event ingestion
 *         GET  /ai-gateway/summary
 * Identity comes from the OS session (req.user), never from headers.
 */
import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import {
  ENGINES, CUSTOMER_RELATIONS_POLICY, ACTIONS, policyFor,
  providerStatus, providerAsk, adapterStatuses,
  gatewayTierFor, DECIDER_TIERS,
  createConversation, getConversation, addMessage,
  createApproval, listApprovals, decideApproval, markApprovalExecuted,
  executeAction, recordEvent, summary
} from '../services/aiGateway.js';

const router = Router();
const staffOnly = [authenticate, requireRole(STAFF_ROLES)];

function actorOf(req) {
  return { id: req.user?.id || null, email: req.user?.email || null, roles: req.user?.roles || [] };
}

router.get('/ai-gateway/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'top-speed-service-os-ai-gateway',
    role: 'general customer relations manager layer',
    provider: providerStatus(),
    adapters: adapterStatuses(),
    store: 'in-memory working store + durable platform event feed write-through',
    identity: 'OS session (authenticate + STAFF_ROLES); decider tiers per APR-20261228-012'
  });
});

router.get('/ai-gateway/engines', staffOnly, (req, res) => {
  res.json({
    engines: Object.values(ENGINES).map(e => ({
      id: e.id, name: e.name, responsibility: e.responsibility,
      boundary: e.boundary, customerFacing: e.customerFacing
    }))
  });
});

router.post('/ai-gateway/ask', staffOnly, async (req, res) => {
  const actor = actorOf(req);
  const { engine, message, conversationId } = req.body || {};
  if (!ENGINES[engine] || typeof message !== 'string' || !message.trim() || message.length > 12000) {
    return res.status(400).json({ error: 'Invalid engine or message' });
  }
  let convId = conversationId || null;
  if (convId) {
    const conv = getConversation(convId);
    if (!conv) return res.status(404).json({ error: 'Conversation not found in this workspace' });
    if (conv.engine !== engine) return res.status(409).json({ error: 'Conversation belongs to engine ' + conv.engine });
  } else {
    convId = await createConversation(engine, actor.id);
  }
  addMessage(convId, 'user', message, null, null);
  const instructions = CUSTOMER_RELATIONS_POLICY + '\n\n' + ENGINES[engine].instructions;
  let out;
  try {
    out = await providerAsk({ instructions, input: message });
  } catch (err) {
    console.error('AI Gateway error:', err && err.message ? err.message : err);
    return res.status(500).json({ error: 'AI service temporarily unavailable' });
  }
  const msgId = addMessage(convId, 'assistant', out.text, out.provider, out.model);
  res.json({ engine, answer: out.text, provider: out.provider, model: out.model, conversationId: convId, messageId: msgId });
});

router.get('/ai-gateway/actions', staffOnly, (req, res) => {
  res.json({ actions: Object.entries(ACTIONS).map(([type, a]) => ({ type, mode: a.mode, adapter: a.adapter, label: a.label })) });
});

router.post('/ai-gateway/actions', staffOnly, async (req, res) => {
  const actor = actorOf(req);
  const { type, payload, reason } = req.body || {};
  const pol = policyFor(type);
  if (!pol) return res.status(400).json({ error: 'Unknown action type' });
  if (payload !== undefined && (typeof payload !== 'object' || payload === null || Array.isArray(payload))) {
    return res.status(400).json({ error: 'payload must be an object' });
  }
  if (pol.mode === 'AUTO') {
    const result = await executeAction(type, payload, 'direct');
    return res.status(201).json({ status: 'EXECUTED', actionType: type, ...result });
  }
  const approvalId = await createApproval(type, payload || {}, reason || pol.label, actor.id);
  return res.status(202).json({ status: 'PENDING_APPROVAL', actionType: type, approvalId, label: pol.label });
});

router.post('/ai-gateway/approvals', staffOnly, async (req, res) => {
  const actor = actorOf(req);
  const { actionType, payload, reason } = req.body || {};
  if (!policyFor(actionType)) return res.status(400).json({ error: 'Unknown action type' });
  const id = await createApproval(actionType, payload || {}, reason || null, actor.id);
  res.status(201).json({ approvalId: id, status: 'PENDING' });
});

router.get('/ai-gateway/approvals', staffOnly, (req, res) => {
  res.json({ approvals: listApprovals(req.query.status || null) });
});

router.patch('/ai-gateway/approvals/:id', staffOnly, async (req, res) => {
  const actor = actorOf(req);
  const { decision } = req.body || {};
  if (!['APPROVED', 'REJECTED'].includes(decision)) return res.status(400).json({ error: 'decision must be APPROVED or REJECTED' });
  const tier = gatewayTierFor(actor.roles);
  if (!tier || !DECIDER_TIERS.includes(tier)) {
    return res.status(403).json({ error: 'Your role may not decide approvals (OWNER, MANAGER, OPERATIONS or STAFF tier required)' });
  }
  const decided = await decideApproval(req.params.id, decision, actor.id || tier);
  if (decided.error === 'not_found') return res.status(404).json({ error: 'Approval not found in this workspace' });
  if (decided.error === 'already_decided') return res.status(409).json({ error: 'Approval already decided', status: decided.status });
  const appr = decided.approval;
  if (decision === 'REJECTED') {
    await recordEvent('action.rejected:' + appr.id, 'action.rejected', { approvalId: appr.id, actionType: appr.action_type });
    return res.json({ status: 'REJECTED', approvalId: appr.id });
  }
  const result = await executeAction(appr.action_type, appr.payload, 'approval:' + appr.id);
  markApprovalExecuted(appr.id);
  res.json({ status: 'EXECUTED', approvalId: appr.id, actionType: appr.action_type, ...result });
});

router.post('/ai-gateway/events', staffOnly, async (req, res) => {
  const { eventId, type, payload } = req.body || {};
  if (!eventId || typeof eventId !== 'string' || !type || typeof type !== 'string') {
    return res.status(400).json({ error: 'eventId and type are required strings' });
  }
  const r = await recordEvent(eventId, type, payload || {});
  res.status(r.deduplicated ? 200 : 201).json({ id: r.id, deduplicated: r.deduplicated });
});

router.get('/ai-gateway/summary', staffOnly, (req, res) => {
  res.json({ ...summary(), provider: providerStatus(), adapters: adapterStatuses() });
});

export default router;
