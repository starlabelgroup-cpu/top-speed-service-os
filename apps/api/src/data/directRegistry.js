// ─── Top Speed Direct registry (PT-400, 2026-12-08) ──────────────
// The vocabulary of the Codex 57 Direct port (server.mjs + schema.sql,
// read as reference, never run). Kept as data so the console, the
// service and the drill all read the same truth.

// The starter's two campaign channels. Consent is per channel: an
// email consent never implies an SMS consent (the package's own
// consent test).
export const DIRECT_CHANNELS = ['email', 'sms'];

// Campaign lifecycle: create (draft) → approve → queue → simulate.
// There is no live-send state — simulation is the terminal state
// until the Owner separately authorises live sending (see gates).
export const DIRECT_CAMPAIGN_STATES = ['draft', 'approved', 'queued', 'simulated'];

// Message lifecycle: queued → simulated | suppressed. Suppression
// cancels queued messages, and simulate re-checks eligibility, so a
// message whose contact was suppressed after queueing lands in
// 'suppressed', never 'simulated'.
export const DIRECT_MESSAGE_STATES = ['queued', 'simulated', 'suppressed'];

// The starter's rolling frequency limits. All messages are treated
// as promotional: at most 2 email campaigns per rolling 7 days and
// at most 2 SMS campaigns per rolling 30 days — enforced at the
// campaign level (a third queue inside the window is refused) AND
// at the contact level (a contact already carrying 2 messages on
// the channel inside the window is skipped), the starter's rule.
export const DIRECT_FREQUENCY_LIMITS = {
  email: { maxCampaigns: 2, windowDays: 7 },
  sms: { maxCampaigns: 2, windowDays: 30 },
};

// Delivery is SIMULATION ONLY. The providers exist as separate
// platform pieces (Resend for email, Twilio for SMS) but Direct is
// wired to NEITHER send path: both read NOT_CONNECTED here until
// the Owner separately authorises live sending per campaign system.
export const DIRECT_DELIVERY_MODE = 'SIMULATION_ONLY';
export const DIRECT_PROVIDERS = [
  { channel: 'email', provider: 'Resend', state: 'NOT_CONNECTED' },
  { channel: 'sms', provider: 'Twilio', state: 'NOT_CONNECTED' },
];

// The package AGENTS.md production gates, recorded as the go-live
// checklist. None of these is silently skipped: live sending stays
// off until every gate is satisfied AND the Owner approves it.
export const DIRECT_GO_LIVE_GATES = [
  'STOP / HELP processing for SMS and a public preference center with signed unsubscribe links',
  'Verified inbound provider webhooks (delivery / bounce / complaint reconciliation)',
  'Quiet hours, DNC screening, and Florida / TCPA / CAN-SPAM legal review with A2P registration',
  'Resend and Twilio adapters behind durable queues with idempotency, retry/backoff and dead-letter handling',
  'Tenant-scoped RBAC, MFA and encrypted PII with audit integrity',
  'Independent legal / security review before any live messaging',
  'Explicit operator approval (the Owner) for live sending, per campaign system',
];

export const DIRECT_LIMITS = {
  shortText: 200,
  bodyText: 20000,
};

export const DIRECT_NOTE =
  'Top Speed Direct 5.0 is a consent-first direct-marketing foundation running in SIMULATION ONLY, ported from the Codex 57 reference implementation: contacts carry channel-specific consent (email and SMS are separate) with recorded consent evidence, campaigns move create → approve → queue → simulate, and NO real message is ever sent from here — both providers read NOT_CONNECTED for Direct until the Owner separately authorises live sending. Unknown or absent consent is always ineligible; suppression cancels queued messages and is re-checked at simulate time; suppressions written for outbound lists are stored only as SHA-256 hashes (the PT-319 pattern), while the Direct contact record itself is an internal staff record whose consent evidence stays visible to staff.';

export const DIRECT_ELIGIBILITY_NOTE =
  'A contact can be queued on a channel only when the contact is not suppressed, holds consent for THAT channel, has a destination on that channel, and carries consent evidence on the record. The rolling caps — 2 email campaigns per 7 days, 2 SMS campaigns per 30 days, all messages treated as promotional — are enforced when a campaign queues and again per contact.';
