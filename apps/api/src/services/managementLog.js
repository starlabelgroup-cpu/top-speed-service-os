import { randomUUID } from 'node:crypto';
import { db, DATABASE_ENABLED } from '../db/client.js';

/**
 * Management Verification Log — shared writer/reader (APR-20261219-002 /
 * PT-671, the Owner 2026-12-19: "create a database log where we can
 * verify as management of all Pepper's and Speedy work").
 *
 * One append-only record per check, find, fix, escalation or customer
 * event across the two super systems:
 *   PEPPER_TASK — the professional side (Pepper's verification work)
 *   SPEEDY_TASK — the customer side (Speedy's customer-facing work)
 *
 * Agents and crons write with ONE line:
 *   import { writeManagementLog } from '<relative path>/services/managementLog.js';
 *   await writeManagementLog({ system: 'PEPPER_TASK', agent: 'pepper-availability-sweep', category: 'Availability', eventType: 'CHECK', summary: '…', status: 'OK' });
 *
 * The HTTP door (routes/managementLog.js, POST/GET /management-log) is
 * staff-authenticated; this helper is for trusted in-process callers
 * only (API services, agents, crons running inside the API process).
 * When DATABASE_URL is not set the write is honestly reported as not
 * recorded — nothing is silently dropped or faked into memory.
 */

export const MANAGEMENT_LOG_SYSTEMS = ['PEPPER_TASK', 'SPEEDY_TASK'];

export const PEPPER_TASK_CATEGORIES = [
  'Availability',
  'BookingPath',
  'Layout',
  'Security',
  'Facts',
  'Regression',
  'DataCRM',
  'Comms',
  'FinanceSignals',
  'SEO',
  'AppsBuild',
  'DomainsRenewals',
  'MarketingSystems',
  'Integrations',
  'Performance',
];

export const SPEEDY_TASK_CATEGORIES = [
  'Visits',
  'Funnel',
  'Conversations',
  'CallsContact',
  'Friction',
  'Reviews',
];

export const MANAGEMENT_LOG_CATEGORIES = {
  PEPPER_TASK: PEPPER_TASK_CATEGORIES,
  SPEEDY_TASK: SPEEDY_TASK_CATEGORIES,
};

export const MANAGEMENT_LOG_EVENT_TYPES = ['CHECK', 'FIND', 'FIX', 'ESCALATION', 'CUSTOMER_EVENT'];

export const MANAGEMENT_LOG_STATUSES = ['OK', 'OPEN', 'FIXED', 'ESCALATED', 'INFO'];

/**
 * Validate + normalize one entry. Returns { entry } or { error }.
 * Category must belong to the named system's category list so the two
 * lanes never blur into each other.
 */
export function normalizeManagementLogEntry(input = {}) {
  const system = String(input.system || '').trim();
  if (!MANAGEMENT_LOG_SYSTEMS.includes(system)) {
    return { error: `system must be one of: ${MANAGEMENT_LOG_SYSTEMS.join(', ')}` };
  }
  const agent = String(input.agent || '').trim();
  if (!agent) return { error: 'agent is required' };
  if (agent.length > 120) return { error: 'agent is too long (max 120 characters)' };
  const category = String(input.category || '').trim();
  const allowedCategories = MANAGEMENT_LOG_CATEGORIES[system];
  if (!allowedCategories.includes(category)) {
    return { error: `category must be one of the ${system} categories: ${allowedCategories.join(', ')}` };
  }
  const eventType = String(input.eventType || '').trim();
  if (!MANAGEMENT_LOG_EVENT_TYPES.includes(eventType)) {
    return { error: `eventType must be one of: ${MANAGEMENT_LOG_EVENT_TYPES.join(', ')}` };
  }
  const summary = String(input.summary || '').trim();
  if (!summary) return { error: 'summary is required' };
  if (summary.length > 4000) return { error: 'summary is too long (max 4000 characters)' };
  const status = String(input.status || 'INFO').trim();
  if (!MANAGEMENT_LOG_STATUSES.includes(status)) {
    return { error: `status must be one of: ${MANAGEMENT_LOG_STATUSES.join(', ')}` };
  }
  const surface = input.surface == null || String(input.surface).trim() === '' ? null : String(input.surface).trim();
  if (surface && surface.length > 200) return { error: 'surface is too long (max 200 characters)' };
  const evidenceRef = input.evidenceRef == null || String(input.evidenceRef).trim() === '' ? null : String(input.evidenceRef).trim();
  if (evidenceRef && evidenceRef.length > 500) return { error: 'evidenceRef is too long (max 500 characters)' };
  return { entry: { system, agent, category, surface, eventType, summary, evidenceRef, status } };
}

/**
 * Write one record. Returns { recorded: true, record } on success, or
 * { recorded: false, reason } when the database is not connected.
 * Throws on a validation error so callers never believe a bad entry
 * was logged.
 */
export async function writeManagementLog(input) {
  const { entry, error } = normalizeManagementLogEntry(input);
  if (error) throw new Error(`managementLog: ${error}`);
  if (!DATABASE_ENABLED) return { recorded: false, reason: 'database-not-connected' };
  const record = await db().managementVerificationLog.create({
    data: { id: randomUUID(), ...entry },
  });
  return { recorded: true, record };
}

/**
 * Filtered read for the staff endpoint. Filters: system, category,
 * surface (exact match), eventType, status, from/to (dates, inclusive
 * range on createdAt), limit (default 100, max 500), offset.
 */
export async function listManagementLogs(filters = {}) {
  if (!DATABASE_ENABLED) return { storage: 'database-not-connected', total: 0, records: [] };
  const where = {};
  if (filters.system) where.system = filters.system;
  if (filters.category) where.category = filters.category;
  if (filters.surface) where.surface = filters.surface;
  if (filters.eventType) where.eventType = filters.eventType;
  if (filters.status) where.status = filters.status;
  const from = filters.from ? new Date(filters.from) : null;
  const to = filters.to ? new Date(filters.to) : null;
  if (from || to) {
    where.createdAt = {};
    if (from && !Number.isNaN(from.getTime())) where.createdAt.gte = from;
    if (to && !Number.isNaN(to.getTime())) where.createdAt.lte = to;
    if (!Object.keys(where.createdAt).length) delete where.createdAt;
  }
  const limit = Math.min(Math.max(Number.parseInt(filters.limit, 10) || 100, 1), 500);
  const offset = Math.max(Number.parseInt(filters.offset, 10) || 0, 0);
  const [total, records] = await Promise.all([
    db().managementVerificationLog.count({ where }),
    db().managementVerificationLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    }),
  ]);
  return { storage: 'database', total, limit, offset, records };
}
