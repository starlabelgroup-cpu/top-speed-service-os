import { randomUUID } from 'node:crypto';
import { nearbyStore } from './store.js';
import { emitEvent } from './events.js';

/**
 * NEARBY — ALERT AI: alert types, the automation rules engine, and
 * the notification delivery channels.
 *
 * ALERT_TYPES — the Owner's registry from his design screenshots
 * (2026-12-18). The screenshot list is cut off above "Dishwasher
 * alert", so further types may exist in his full design; the ten
 * below are the ones in the record, and the registry is data so
 * his code files extend it exactly.
 *
 * ALERT_RULES — the recorded automation rules (design screenshots),
 * plus the framework they require: quiet hours, user preferences,
 * duplicate suppression, delivery receipts, escalation, opt-outs.
 *
 * CHANNELS — the six recorded delivery channels with HONEST states:
 * a channel delivers only where a real path exists today.
 *   Dashboard — LIVE: alerts render in the staff console.
 *   In-App — LIVE: the console's alert inbox (same records).
 *   Webhooks — LIVE internally: every alert emits its
 *     nearby.alert.created envelope onto the Service OS spine,
 *     which is how "Connected Top Speed systems" receive it.
 *   Email — NOT_CONFIGURED until a staff recipient is set in
 *     Nearby preferences (then daily/weekly summaries can send
 *     through the platform's real outbox).
 *   SMS — NOT_CONFIGURED: "urgent authorized alerts" require a
 *     configured authorized recipient; none is set.
 *   Mobile Push — NOT_CONFIGURED: no Nearby mobile app exists.
 *
 * Compliance (SPEC §13): an alert is an internal staff
 * notification. No alert, rule, or score ever contacts a member of
 * the public.
 */

export const ALERT_TYPES = [
  { id: 'dishwasher', label: 'Dishwasher alert', description: 'Dishwasher malfunction' },
  { id: 'commercial', label: 'Commercial alert', description: 'Restaurant equipment service request' },
  { id: 'property', label: 'Property alert', description: 'Property manager maintenance request' },
  { id: 'partner', label: 'Partner alert', description: 'New partner referral' },
  { id: 'website', label: 'Website alert', description: 'New service request submitted' },
  { id: 'directory', label: 'Directory alert', description: 'New relevant directory opportunity' },
  { id: 'competitor', label: 'Competitor alert', description: 'Public business listing or advertising change' },
  { id: 'campaign', label: 'Campaign alert', description: 'Local demand trend' },
  { id: 'technician', label: 'Technician alert', description: 'New approved dispatch opportunity' },
  { id: 'territory', label: 'Territory alert', description: 'New relevant opportunity in territory' },
];

export const ALERT_RULES = [
  { id: 'R1', trigger: 'A qualified opportunity matches an active service territory', action: 'Notify the Nearby review team', recipients: ['NEARBY_REVIEW_TEAM'] },
  { id: 'R2', trigger: 'A property manager submits a service request', action: 'Notify the assigned account manager', recipients: ['ASSIGNED_ACCOUNT_MANAGER'] },
  { id: 'R3', trigger: 'An approved opportunity is converted to a CRM lead', action: 'Notify the appointment-setting team', recipients: ['APPOINTMENT_SETTING_TEAM'] },
  { id: 'R4', trigger: 'An appointment is confirmed', action: 'Notify Service OS', recipients: ['SERVICE_OS'], note: 'Satisfied by the booking.confirmed envelope on the spine — the envelope IS the notification to connected Top Speed systems.' },
  { id: 'R5', trigger: 'A job is completed', action: 'Update Nearby attribution analytics', recipients: [], note: 'Satisfied by the ingest translator (nearby/ingest.js) recording the job.completed event against the opportunity\'s attribution.' },
  { id: 'R6', trigger: 'A source stops working', action: 'Alert the system administrator', recipients: ['SYSTEM_ADMINISTRATOR'] },
];

export const CHANNELS = [
  { id: 'dashboard', label: 'Dashboard', description: 'Command center alerts', state: 'LIVE' },
  { id: 'in-app', label: 'In-App', description: 'Live notification inbox', state: 'LIVE' },
  { id: 'webhook', label: 'Webhooks', description: 'Connected Top Speed systems', state: 'LIVE', note: 'Delivered as the nearby.alert.created envelope on the Service OS event spine.' },
  { id: 'email', label: 'Email', description: 'Daily and weekly summaries', state: 'NOT_CONFIGURED', gate: 'No staff summary recipient is set in Nearby preferences.' },
  { id: 'sms', label: 'SMS', description: 'Urgent authorized alerts', state: 'NOT_CONFIGURED', gate: 'No authorized staff recipient is configured.' },
  { id: 'mobile-push', label: 'Mobile Push', description: 'Nearby mobile app', state: 'NOT_CONFIGURED', gate: 'No Nearby mobile app exists.' },
];

function inQuietHours(prefs, now = new Date()) {
  const qh = prefs.quietHours;
  if (!qh?.enabled) return false;
  const parts = new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: qh.timezone || 'America/New_York' }).formatToParts(now);
  const hh = Number(parts.find((p) => p.type === 'hour')?.value || 0) % 24;
  const mm = Number(parts.find((p) => p.type === 'minute')?.value || 0);
  const cur = hh * 60 + mm;
  const [sh, sm] = String(qh.start).split(':').map(Number);
  const [eh, em] = String(qh.end).split(':').map(Number);
  const start = sh * 60 + (sm || 0);
  const end = eh * 60 + (em || 0);
  return start > end ? cur >= start || cur < end : cur >= start && cur < end;
}

function optedOut(prefs, role) {
  return (prefs.optOuts || []).some((o) => o.scope === 'role' && o.value === role);
}

/**
 * Create an alert under the rules engine: duplicate suppression
 * (same opportunity + type inside the suppression window), opt-out
 * filtering, quiet-hours hold for non-immediate alerts, delivery
 * receipts per channel, then the nearby.alert.created envelope.
 */
export async function createAlert({ opportunity = null, type, ruleId, title, body, recipients, correlationId, actor = 'nearby' }) {
  const prefs = nearbyStore.preferences;
  const now = new Date();

  if (opportunity) {
    const windowMs = (prefs.duplicateSuppressionHours || 24) * 60 * 60 * 1000;
    for (const existing of nearbyStore.alerts.values()) {
      if (existing.opportunityId === opportunity.id && existing.type === type && now.getTime() - new Date(existing.createdAt).getTime() < windowMs && existing.status !== 'SUPPRESSED') {
        return { alert: existing, suppressed: true, reason: `Duplicate suppressed: an alert of this type for this opportunity was created within ${prefs.duplicateSuppressionHours}h.` };
      }
    }
  }

  const immediate = opportunity ? opportunity.score >= 90 : false;
  const held = !immediate && inQuietHours(prefs, now);
  const liveRecipients = (recipients || []).filter((r) => !optedOut(prefs, r));

  const receipts = CHANNELS.map((c) => {
    if (c.state !== 'LIVE') return { channel: c.id, state: 'NOT_CONFIGURED', at: null };
    if (held) return { channel: c.id, state: 'HELD_QUIET_HOURS', at: null };
    return { channel: c.id, state: 'DELIVERED', at: now.toISOString() };
  });

  const alert = {
    id: randomUUID(),
    opportunityId: opportunity?.id || null,
    signalId: opportunity?.signalId || null,
    type,
    typeLabel: ALERT_TYPES.find((t) => t.id === type)?.label || type,
    alertClass: ALERT_TYPES.some((t) => t.id === type) ? 'OPPORTUNITY' : 'SYSTEM',
    ruleId: ruleId || null,
    title,
    body,
    priority: opportunity?.priority || null,
    recipients: liveRecipients,
    channels: receipts,
    status: held ? 'HELD_QUIET_HOURS' : 'NEW',
    escalation: { mode: prefs.escalation?.mode || 'MANUAL', afterMinutes: prefs.escalation?.afterMinutes ?? null, escalatedAt: null },
    correlationId: correlationId || opportunity?.correlationId || null,
    createdAt: now.toISOString(),
    acknowledgedBy: null,
    acknowledgedAt: null,
  };
  nearbyStore.alerts.set(alert.id, alert);

  await emitEvent('nearby.alert.created', {
    source: 'nearby.alerts',
    correlationId: alert.correlationId,
    actor,
    payload: {
      alertId: alert.id,
      alertType: alert.type,
      ruleId: alert.ruleId,
      opportunityId: alert.opportunityId,
      recipients: alert.recipients,
      status: alert.status,
    },
  });
  return { alert, suppressed: false };
}

export function listAlerts({ status = null, limit = 200 } = {}) {
  const cap = Math.min(Math.max(Number(limit) || 200, 1), 1000);
  return [...nearbyStore.alerts.values()]
    .filter((a) => !status || a.status === status)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    .slice(0, cap);
}
