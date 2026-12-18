// ─── Recovery connections (PT-319, the Owner 2026-12-04) ──────────────────────
// The recovery system connected: every source that feeds recovery
// candidates and every channel recovery outreach can travel — each with
// its TRUE state in the platform today and the exact gate where one
// exists. A source shows CONNECTED only when the platform really reads
// or sends through it; lead sources that arrive by intake/email are
// MANUAL, never dressed as API integrations.

export const RECOVERY_CONNECTIONS = [
  { id: 'gbp', name: 'Google Business Profile', kind: 'SOURCE', state: 'CONNECTED', feeds: 'Review signals, profile discovery and the captured Google review link; the Flywheel keeps the profile publishing behind the Owner\u2019s approval.', gate: null },
  { id: 'google-ads', name: 'Google Ads', kind: 'SOURCE', state: 'CONNECTED', feeds: 'Paid-search lead attribution (gclid + UTM) lands on the same CRM connection the recovery board scores.', gate: null },
  { id: 'lsa', name: 'Google Local Services Ads', kind: 'SOURCE', state: 'NOT_CONNECTED', feeds: 'LSA leads would land as recovery/intake connections with LSA attribution.', gate: 'No Local Services Ads account is set up for Top Speed yet — setup is an owner step (license + insurance verification with Google).' },
  { id: 'lead-providers', name: 'Lead generation providers (Angi & marketplaces)', kind: 'SOURCE', state: 'MANUAL', feeds: 'Provider leads arrive through intake and email and are worked from the Lead Center; the recovery board scores the same connections.', gate: 'No provider API is connected; leads are ingested as they arrive, never scraped or auto-pulled.' },
  { id: 'invoices', name: 'Invoices', kind: 'DATA', state: 'LIVE', feeds: 'Invoice totals feed lifetime value in the recovery score (the platform\u2019s own billing records).', gate: null },
  { id: 'estimates', name: 'Estimates', kind: 'DATA', state: 'LIVE', feeds: 'Open estimates add the open-estimate part of the recovery score and mark the warmest candidates.', gate: null },
  { id: 'phones', name: 'Phone numbers', kind: 'DATA', state: 'LIVE', feeds: 'The phone timeline (current / historical / disconnected / reassigned) from customer records; voice eligibility requires a number verified current and not reassigned.', gate: null },
  { id: 'email', name: 'Email', kind: 'CHANNEL', state: 'CONNECTED', feeds: 'Recovery email rides the notifications queue on templates the Owner has approved (Resend transport).', gate: null },
  { id: 'whatsapp', name: 'WhatsApp', kind: 'CHANNEL', state: 'CONNECTED', feeds: 'WhatsApp is connected for the business line; recovery outreach still requires recorded consent + the Owner\u2019s approval per lead.', gate: null },
  { id: 'facebook', name: 'Facebook profiles & Page', kind: 'CHANNEL', state: 'CONNECTED', feeds: 'The official Page is connected; Marketplace and Page conversations surface past customers for the recovery board.', gate: null },
  { id: 'sms', name: 'SMS', kind: 'CHANNEL', state: 'NOT_CONNECTED', feeds: 'Recovery SMS would ride the same eligibility gate (consent + suppression) before any send.', gate: 'Twilio ISV steps are Owner-owned (master account + billing, Trust Hub Primary Profile + ISV classification, per-company A2P) plus the TCPA legal review.' },
];

export function recoveryConnections() {
  return {
    generatedAt: new Date().toISOString(),
    connections: RECOVERY_CONNECTIONS,
    rule: 'Outreach on any channel requires recorded consent, a clear suppression check, and the Owner\u2019s approval per lead — the connection being live never makes a send automatic.',
  };
}
