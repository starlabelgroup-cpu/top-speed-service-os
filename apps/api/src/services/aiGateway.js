/**
 * AI Gateway — Top Speed Service OS Intelligence Integration (PT-855).
 *
 * Production merge of the PT-855 package (services/ai-gateway, Pepper-authored
 * 2026-12-28 from Ramone's Integration Blueprint v1) into the Service OS API,
 * under APR-20261228-013 (production merge approved) and APR-20261228-018/019
 * (deploy everywhere / approve all). Additive only: this service + its router
 * (routes/aiGateway.js) + one import and one mount in server.js.
 *
 * What changed from the standalone package, and why:
 * - Identity: the package's header shim (x-actor-role etc., labelled local
 *   scaffold there) is REPLACED by the OS session — routes/aiGateway.js gates
 *   every route with authenticate + STAFF_ROLES, and the actor is req.user.
 *   Decider tiers map from OS roles (see GATEWAY_ROLE_BY_OS_ROLE below) per
 *   APR-20261228-012: OWNER / MANAGER / OPERATIONS / STAFF may decide
 *   approvals; CUSTOMER never decides (and never passes the staff gate).
 * - Provider: OpenAI Responses API via fetch (no new dependency), reading the
 *   same server-side OPENAI_API_KEY the Speedy routes use; model from
 *   OPENAI_MODEL, default gpt-4o (Ramone's upgrade order, 2026-12-28).
 *   Without a key the provider honestly reports OPENAI_NOT_CONFIGURED and
 *   answers are deterministic MOCK, labelled on every response.
 * - Store: the OS pattern (same as the Consent Registry, PT-837) — an
 *   in-memory working store plus write-through to the durable platform
 *   event feed (appendEvent) for every lifecycle record: conversations
 *   started, approvals requested/decided, actions executed, events ingested.
 *   Message bodies stay in the working store only.
 * - Adapters: the five Service OS engine adapters (booking, CRM, dispatch,
 *   marketing, analytics) remain NOT_CONFIGURED, exactly as in the package —
 *   an executed action is recorded on the durable event feed as a local
 *   ledger entry and labelled external:false. Flipping an adapter to a live
 *   endpoint is a separate, named step (merge checklist), never implied.
 */
import { randomUUID } from 'node:crypto';
import { appendEvent } from '../data/store.js';

// Platform surfaces registry (Ramone order 2026-12-28): the surfaces the
// search and knowledge engines must know and route to. Mirrors the INFODEX
// catalog SURFACE records (PT-848) and the flagship llms.txt AI directory.
const PLATFORM_SURFACES = ' Known Top Speed platform surfaces: Nearby Local (local discovery, topspeedserviceos.com/nearby-local); Turbo AI Powered Search (topspeedserviceos.com/turbofind); Ask Speedy (Speedy AI chat on topspeedserviceos.com); Tell Speedy (booking via Speedy, topspeedserviceos.com/book); Appliance Connect (customer app, topspeedserviceos.com/app); Appliance Pro (commercial only, appliancepro.net); Appliance Connect Pro (homeowners and property managers, applianceconnectpro.com); Appliance X (ecosystem app); Appliance Man (staff/technician app); Pepper Lists (independent marketplace partner, pepperlists.com); Doorman (ecosystem app); Laundry Pro (laundry service line); Speedy Video Network (Super Fly Video / Fly TV One on topspeedserviceos.com); Pulse Stream (Media OS advertising engine); Super Fly Stream (topspeedserviceos.com/adstream); Top Speed Service OS homepage (topspeedserviceos.com); Top Speed Appliance.net homepage (topspeedappliance.net).';

// ---------------------------------------------------------------- engines
// Engine catalog — responsibilities and boundaries are the blueprint §2,
// verbatim in substance from the PT-855 package (packages/shared-types).
export const ENGINES = {
  turbo: {
    id: 'turbo', name: 'Turbo AI',
    responsibility: 'Search and discovery',
    boundary: 'No fabricated ratings or results',
    customerFacing: true,
    instructions: 'You are Turbo AI, the intelligent search engine for Top Speed Service OS. Help customers and staff find services, service areas, and platform features. Never fabricate ratings, reviews, prices, or results — if you do not know, say so and point to the booking page or (844) 460-7038.' + PLATFORM_SURFACES
  },
  book: {
    id: 'book', name: 'Book AI',
    responsibility: 'Conversational intake',
    boundary: 'Provider confirms booking — a request is never a confirmed booking',
    customerFacing: true,
    instructions: 'You are Book AI, the booking and customer service assistant for Top Speed Appliance. Collect the customer name, phone, city, appliance, and problem, then create a booking REQUEST through the system actions. Never tell a customer a booking is confirmed — a provider/dispatcher confirms it. Hours are Mon-Fri 8am-7pm. Residential diagnostic is $99, credited toward the repair; flat labor is $210; parts are quoted in writing before work.'
  },
  guide: {
    id: 'guide', name: 'Speedy AI Guide',
    responsibility: 'Training and assistance',
    boundary: 'Use approved knowledge only',
    customerFacing: true,
    instructions: 'You are Speedy AI Guide, the platform training and knowledge assistant for Top Speed Service OS. Explain how platform features work and guide users step by step, using approved knowledge only. Direction and navigation help only — never complete a booking yourself; hand booking intent to Book AI.'
  },
  infodex: {
    id: 'infodex', name: 'Infodex',
    responsibility: 'Knowledge management',
    boundary: 'ACL-filtered retrieval — return only what the requester may see',
    customerFacing: false,
    instructions: 'You are Infodex, the knowledge management engine for Top Speed Service OS. Retrieve and organize approved knowledge. Respect access control: never surface records outside the requester workspace or role.' + PLATFORM_SURFACES
  },
  marketing: {
    id: 'marketing', name: 'Marketing AI',
    responsibility: 'Campaign strategy',
    boundary: 'Spend requires approval — drafts only until a human approves',
    customerFacing: false,
    instructions: 'You are Marketing AI, specializing in customer acquisition for Top Speed Appliance. Draft campaign strategy and copy using locked facts only ($99 diagnostic credited, $210 flat labor, referral $25/$35/$50, Mon-Fri 8am-7pm, (844) 460-7038, 65 South Florida cities). Never invent reviews, ratings, discounts, or urgency. Campaign launches and any spend require a human approval request.'
  },
  sales: {
    id: 'sales', name: 'Sales AI',
    responsibility: 'Lead qualification',
    boundary: 'Honor consent and opt-outs — a lead without consent is rejected',
    customerFacing: false,
    instructions: 'You are Sales AI, qualifying leads for Top Speed Appliance. Score and route leads using only the facts provided. Honor consent and opt-outs absolutely: never propose outreach to a contact without recorded consent.'
  },
  operations: {
    id: 'operations', name: 'Operations AI',
    responsibility: 'Dispatch and workflow assistance',
    boundary: 'Never invent operational state',
    customerFacing: false,
    instructions: 'You are Operations AI, assisting with service operations for Top Speed Service OS: dispatch preparation, workflow checklists, and status summaries. Never invent operational state — report only records the system returns, and label anything unreadable as unreadable.'
  },
  analytics: {
    id: 'analytics', name: 'Analytics AI',
    responsibility: 'Metrics and reporting',
    boundary: 'Label estimates and uncertainty',
    customerFacing: false,
    instructions: 'You are Analytics AI, producing metrics and reporting for Top Speed Service OS. Use only numbers the system provides. Label every estimate as an estimate and name any data you cannot read instead of guessing.'
  }
};

// Governance prepended to EVERY engine (blueprint §5), verbatim in substance.
export const CUSTOMER_RELATIONS_POLICY = [
  'You operate as part of the Top Speed Service OS general customer relations manager layer.',
  'Follow Top Speed security and privacy policies.',
  'Never invent customer records or booking confirmations.',
  'Request authorization before performing business actions.',
  'Refunds, safety-critical diagnosis, price or warranty commitments, contracts, bulk outreach, customer data exports, and movement of funds always require a human approval request — never promise them.',
  'Public phone: (844) 460-7038. Hours: Mon-Fri 8am-7pm Eastern. Service area: 65 cities across Broward, Palm Beach, and Miami-Dade.'
].join(' ');

// ---------------------------------------------------------------- policy
// Action policy (blueprint §5), verbatim from the PT-855 package
// (packages/permissions/policy.js).
export const ACTIONS = {
  'booking.request':        { mode: 'AUTO', adapter: 'booking-engine',    event: 'booking.requested',          label: 'Create a booking request (provider confirms)' },
  'crm.note':               { mode: 'AUTO', adapter: 'crm-engine',        event: 'crm.note.created',           label: 'Add a CRM note' },
  'dispatch.task.draft':    { mode: 'AUTO', adapter: 'dispatch-engine',   event: 'dispatch.task.drafted',      label: 'Draft a dispatch task' },
  'marketing.campaign.draft': { mode: 'AUTO', adapter: 'marketing-engine', event: 'marketing.campaign.drafted', label: 'Draft a campaign (no spend, not launched)' },
  'analytics.report.draft': { mode: 'AUTO', adapter: 'analytics-engine',  event: 'action.executed',            label: 'Draft an analytics report' },
  'booking.confirm':        { mode: 'APPROVAL_REQUIRED', adapter: 'booking-engine',   event: 'action.executed', label: 'Confirm a booking to the customer' },
  'marketing.campaign.launch': { mode: 'APPROVAL_REQUIRED', adapter: 'marketing-engine', event: 'action.executed', label: 'Launch a campaign' },
  'ad.spend.change':        { mode: 'APPROVAL_REQUIRED', adapter: 'marketing-engine', event: 'action.executed', label: 'Change ad spend or budgets' },
  'refund.issue':           { mode: 'APPROVAL_REQUIRED', adapter: 'crm-engine',       event: 'action.executed', label: 'Issue a refund' },
  'price.commitment':       { mode: 'APPROVAL_REQUIRED', adapter: 'crm-engine',       event: 'action.executed', label: 'Make a price or warranty commitment' },
  'bulk.outreach':          { mode: 'APPROVAL_REQUIRED', adapter: 'marketing-engine', event: 'action.executed', label: 'Send bulk outreach (email/SMS)' },
  'data.export':            { mode: 'APPROVAL_REQUIRED', adapter: 'analytics-engine', event: 'action.executed', label: 'Export customer data' },
  'contract.send':          { mode: 'APPROVAL_REQUIRED', adapter: 'crm-engine',       event: 'action.executed', label: 'Send a contract' },
  'funds.move':             { mode: 'APPROVAL_REQUIRED', adapter: 'analytics-engine', event: 'action.executed', label: 'Move funds' }
};

export function policyFor(actionType) {
  return ACTIONS[actionType] || null;
}

// Decider tiers (APR-20261228-012) mapped from OS session roles.
// COMPANY_OWNER -> OWNER; COMPANY_ADMIN / PLATFORM_ADMIN -> MANAGER;
// DISPATCHER -> STAFF. CUSTOMER maps to nothing and never decides.
export const GATEWAY_ROLE_BY_OS_ROLE = {
  COMPANY_OWNER: 'OWNER',
  COMPANY_ADMIN: 'MANAGER',
  PLATFORM_ADMIN: 'MANAGER',
  DISPATCHER: 'STAFF'
};
export const DECIDER_TIERS = ['OWNER', 'MANAGER', 'OPERATIONS', 'STAFF'];

export function gatewayTierFor(osRoles) {
  for (const r of osRoles || []) {
    if (GATEWAY_ROLE_BY_OS_ROLE[r]) return GATEWAY_ROLE_BY_OS_ROLE[r];
  }
  return null;
}

// ---------------------------------------------------------------- provider
const MODEL = process.env.OPENAI_MODEL || 'gpt-4o';

export function providerStatus() {
  const hasKey = Boolean(process.env.OPENAI_API_KEY);
  return {
    name: 'openai',
    platform: 'ChatGPT / OpenAI',
    api: 'responses',
    configured: hasKey,
    model: MODEL,
    note: hasKey
      ? 'Live: answers come from the OpenAI Responses API.'
      : 'OPENAI_NOT_CONFIGURED: no server-side OPENAI_API_KEY. Answers are deterministic MOCK responses, labelled as such.'
  };
}

export async function providerAsk({ instructions, input }) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    return {
      provider: 'mock',
      model: 'mock-deterministic',
      text: '[MOCK — OPENAI_NOT_CONFIGURED] No live OpenAI key is configured on the server, so this is a labelled demonstration answer, not live AI output. The gateway received the message and recorded the conversation. Set OPENAI_API_KEY in the server secrets to connect this engine directly to ChatGPT/OpenAI (Responses API, model ' + MODEL + ').'
    };
  }
  const resp = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
    body: JSON.stringify({ model: MODEL, instructions, input })
  });
  if (!resp.ok) {
    throw new Error('OpenAI Responses API returned ' + resp.status);
  }
  const json = await resp.json();
  let text = typeof json.output_text === 'string' ? json.output_text : null;
  if (!text && Array.isArray(json.output)) {
    const parts = [];
    for (const item of json.output) {
      for (const c of item.content || []) {
        if (typeof c.text === 'string') parts.push(c.text);
      }
    }
    text = parts.join('');
  }
  return { provider: 'openai', model: MODEL, text: text || '' };
}

// ---------------------------------------------------------------- adapters
// The five Service OS engine adapters remain NOT_CONFIGURED (PT-855 package
// state, merge checklist): an executed action is written to the durable
// platform event feed as a local ledger entry and labelled external:false.
const ADAPTER_NAMES = ['booking-engine', 'crm-engine', 'dispatch-engine', 'marketing-engine', 'analytics-engine'];

export function adapterStatuses() {
  const out = {};
  for (const n of ADAPTER_NAMES) out[n] = 'NOT_CONFIGURED';
  return out;
}

// ---------------------------------------------------------------- store
// In-memory working store + durable event-feed write-through (Consent
// Registry pattern). Workspace is the single OS company scope.
export const WORKSPACE_ID = 'top-speed-appliance';

const conversations = new Map();
const messages = new Map();
const approvals = new Map();
const seenEventIds = new Set();
const counters = { events: 0 };

const now = () => new Date().toISOString();

async function feed(type, details, entityId) {
  counters.events += 1;
  try {
    await appendEvent(type, {
      source: 'ai-gateway',
      actor: 'ai-gateway',
      entityType: 'ai-gateway',
      entityId: entityId || null,
      details: details || {}
    });
  } catch {
    // The durable feed must never break the gateway request path; the
    // in-memory record stands and the miss is visible in server logs only.
  }
}

export async function recordEvent(eventId, type, payload) {
  if (seenEventIds.has(eventId)) return { id: eventId, deduplicated: true };
  seenEventIds.add(eventId);
  await feed(type, { eventId, payload: payload || {} }, eventId);
  return { id: eventId, deduplicated: false };
}

export async function createConversation(engine, actorId) {
  const id = randomUUID();
  conversations.set(id, { id, workspaceId: WORKSPACE_ID, engine, actorId: actorId || null, createdAt: now(), updatedAt: now() });
  messages.set(id, []);
  await feed('ai.conversation.started', { conversationId: id, engine }, id);
  return id;
}

export function getConversation(id) {
  return conversations.get(id) || null;
}

export function addMessage(conversationId, role, content, provider, model) {
  const id = randomUUID();
  const list = messages.get(conversationId) || [];
  list.push({ id, conversationId, role, content, provider: provider || null, model: model || null, createdAt: now() });
  messages.set(conversationId, list);
  const conv = conversations.get(conversationId);
  if (conv) conv.updatedAt = now();
  return id;
}

export async function createApproval(actionType, payload, reason, requestedBy) {
  const id = randomUUID();
  approvals.set(id, {
    id, workspaceId: WORKSPACE_ID, action_type: actionType, payload: payload || {},
    reason: reason || null, status: 'PENDING', requested_by: requestedBy || null,
    decided_by: null, decided_at: null, created_at: now()
  });
  await feed('approval.requested', { approvalId: id, actionType }, id);
  return id;
}

export function getApproval(id) {
  return approvals.get(id) || null;
}

export function listApprovals(status) {
  const rows = [...approvals.values()].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  return status ? rows.filter(r => r.status === status) : rows;
}

export async function decideApproval(id, decision, decidedBy) {
  const row = approvals.get(id);
  if (!row) return { error: 'not_found' };
  if (row.status !== 'PENDING') return { error: 'already_decided', status: row.status };
  row.status = decision === 'APPROVED' ? 'APPROVED' : 'REJECTED';
  row.decided_by = decidedBy || null;
  row.decided_at = now();
  await feed(decision === 'APPROVED' ? 'approval.approved' : 'approval.rejected', { approvalId: id, actionType: row.action_type }, id);
  return { approval: row };
}

export function markApprovalExecuted(id) {
  const row = approvals.get(id);
  if (row) row.status = 'EXECUTED';
}

export async function executeAction(actionType, payload, via) {
  const pol = policyFor(actionType);
  await feed(pol.event, { actionType, payload: payload || {}, adapter: pol.adapter, adapterMode: 'NOT_CONFIGURED', via }, null);
  return { adapter: pol.adapter, adapterMode: 'NOT_CONFIGURED', external: false, eventType: pol.event };
}

export function summary() {
  const by = (s) => [...approvals.values()].filter(a => a.status === s).length;
  return {
    workspaceId: WORKSPACE_ID,
    store: 'in-memory working store + durable platform event feed write-through (Consent Registry pattern)',
    conversations: conversations.size,
    messages: [...messages.values()].reduce((n, l) => n + l.length, 0),
    events: counters.events,
    approvals: { pending: by('PENDING'), approved: by('APPROVED'), executed: by('EXECUTED'), rejected: by('REJECTED') }
  };
}
