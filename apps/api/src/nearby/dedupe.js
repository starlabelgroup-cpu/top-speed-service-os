import { createHash } from 'node:crypto';
import { nearbyStore } from './store.js';

/**
 * NEARBY — DUPLICATE AI.
 *
 * Two checks, per the escalation workflow (SPEC §7):
 *  - step 3/6: "Check for duplicates" / "Suppress duplicate posts"
 *    — the same normalized text from the same source inside 7 days
 *    is the same signal, not a new opportunity.
 *  - step 4: "Check whether the person already exists in the CRM"
 *    — when a signal carries a phone number, compare it against
 *    the CRM's connection records so a person the business already
 *    serves is never treated as a fresh prospect.
 */

export function textHash(text) {
  const normalized = String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  return createHash('sha256').update(normalized).digest('hex');
}

export function findDuplicateSignal({ sourceId, hash, withinDays = 7 }) {
  const cutoff = Date.now() - withinDays * 24 * 60 * 60 * 1000;
  for (const signal of nearbyStore.signals.values()) {
    if (signal.sourceId === sourceId && signal.textHash === hash && new Date(signal.detectedAt).getTime() >= cutoff && signal.status !== 'DUPLICATE') {
      return signal;
    }
  }
  return null;
}

export function findExistingCrmContact({ phone }, crmConnections) {
  if (!phone || !Array.isArray(crmConnections)) return null;
  const digits = String(phone).replace(/\D/g, '');
  if (!digits) return null;
  return crmConnections.find((c) => String(c.phone || '').replace(/\D/g, '') === digits) || null;
}
