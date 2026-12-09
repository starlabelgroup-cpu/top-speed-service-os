// ─── Top Speed Intelligence 360 / Intelligence HQ registry (PT-401, 2026-12-08) ───
// The vocabulary of the Codex 56 port (top-speed-intelligence,
// read as reference, never run). Kept as data so the service, the
// console and the drill all read the same truth.

// Every event type the collector accepts (the starter's set).
export const INTELLIGENCE_EVENT_TYPES = [
  'page.viewed',
  'search.submitted',
  'booking.started',
  'booking.confirmed',
  'booking.error',
  'video.completed',
  'chat.started',
  'lead.created',
  'service.completed',
  'payment.paid',
  'email.clicked',
  'sms.replied',
  'partner.referred',
  'app.opened',
  'estimate.accepted',
  'payment.refunded',
];

// The types a browser may send after consent (the starter's public
// set). Everything else — booking.confirmed, lead.created,
// service.completed, payment.paid, payment.refunded, email.clicked,
// sms.replied, partner.referred, estimate.accepted — is server-only:
// forwarded by a trusted server producer, never by a browser.
export const INTELLIGENCE_PUBLIC_EVENT_TYPES = [
  'page.viewed',
  'search.submitted',
  'booking.started',
  'booking.error',
  'video.completed',
  'chat.started',
  'app.opened',
];

// Financial types: the only types that carry an amount, integer
// cents, server path only (the starter's rule).
export const INTELLIGENCE_FINANCIAL_EVENT_TYPES = ['payment.paid', 'payment.refunded'];

// The starter's field rule: a string of word characters, spaces and
// . : - only, capped (100 by default, 200 for a property name).
export const INTELLIGENCE_FIELD_PATTERN = /^[\w .:-]+$/;
export const INTELLIGENCE_FIELD_MAX = 100;
export const INTELLIGENCE_NAME_MAX = 200;

// The starter's ingestion rate limit: public posts per IP per minute.
// In-memory per instance, exactly as in the starter; persistent,
// distributed rate limits are ROADMAP specification (group 1/2).
export const INTELLIGENCE_RATE_LIMIT_PER_MINUTE = 120;

// The starter's caps: recent event feed and journey reads.
export const INTELLIGENCE_RECENT_LIMIT = 200;
export const INTELLIGENCE_JOURNEY_LIMIT = 1000;
export const INTELLIGENCE_CUSTOMER_LIMIT = 500;
export const INTELLIGENCE_OVERVIEW_DAYS = [1, 7, 30];

export const INTELLIGENCE_HQ_NOTE =
  'Intelligence HQ is the live data layer of Top Speed Intelligence 360, ported from the Codex 56 reference implementation: first-party, consent-first event collection. A browser SDK tracks only after affirmative analytics consent, and withdrawing consent deletes that session’s anonymous events. Financial events are server-only. No external account is connected and no production property is registered until staff register one.';

export const INTELLIGENCE_HONESTY_RULES = [
  'Counts are EVENTS, not unique leads or jobs — the same person can produce many events.',
  'Revenue here is recorded payments less recorded refunds from forwarded server events — it is not accounting revenue.',
  'Never ingest raw search terms, contact details, or sensitive form fields — events carry only the typed fields (city, appliance, channel, amount).',
  'Origin headers are a check, not authentication — they can be spoofed by non-browser clients (the starter’s own caveat).',
  'There is no automatic identity linking: a customer journey is only the events a server producer explicitly attached to that customer record.',
];

// The Codex 56 ROADMAP (docs/ROADMAP.md): the 117-section enterprise
// vision in ten groups. Recorded as SPECIFICATION — none of this is
// built in this pass and none of it is claimed.
export const INTELLIGENCE_ROADMAP_BACKLOG = [
  { group: 1, name: 'Foundation', status: 'SPECIFICATION', scope: 'OIDC/MFA replacing the shared key, RBAC, tenant isolation, audit logs, data vault, verified identity and reversible merges, persistent consent, data export/deletion, retention and schema registry, encrypted backups.' },
  { group: 2, name: 'Digital Interaction OS', status: 'SPECIFICATION', scope: 'Property/page registry hierarchy, mobile/server SDKs, cross-page sessions with consent, event gateway, queue, dead-letter handling, outbox, warehouse (ClickHouse), real-time WebSockets, data quality, observability, network health and developer console.' },
  { group: 3, name: 'Intelligence HQ (enterprise)', status: 'SPECIFICATION', scope: 'Speed Pulse/Radar/Observatory/Watchtower/Universe, page/app/city/territory dashboards, timelines, graph, heatmaps with masking, cohorts, funnels, friction and experiment analysis, report builder, CSV/PDF exports, scheduled reporting, authorized search navigator.' },
  { group: 4, name: 'Acquisition', status: 'SPECIFICATION', scope: 'Speed Source/Link/QR, Google Ads, GA4, Search Console, GBP, Meta, Flywall/Flystream/Flywheel, Ad Share and media integrations; signed webhooks, OAuth, campaign costs, first/last/multi-touch attribution, partner commission and portal. No attribution double counting.' },
  { group: 5, name: 'Customer', status: 'SPECIFICATION', scope: 'Appliance Connect, household, commercial, property portfolios, equipment lifecycle, support, reputation, customer experience, digital passport, customer digital twin, audience segmentation, retention, maintenance, LTV and customer value indices.' },
  { group: 6, name: 'Service', status: 'SPECIFICATION', scope: 'Ignition, Service Book 2.0, Service Setters, Dispatchers, Field Pro, Network Pro, Appliance Pro, SpeedStock Pro; booking state machines, availability, capacity, technician skills, work orders, warranty, parts, demand and recovery queues.' },
  { group: 7, name: 'Communications', status: 'SPECIFICATION', scope: 'Twilio, Resend, inbox, conversation intelligence, approved templates, consent and suppression, quiet hours, frequency caps, delivery receipts, retries, human escalation. No live sending until configured and tested.' },
  { group: 8, name: 'Financial', status: 'SPECIFICATION', scope: 'Stripe and accounting reconciliation, invoices, refunds, direct costs, profitability, contribution, ROAS, revenue recovery, business scenario simulation.' },
  { group: 9, name: 'Speedy AI Cortex', status: 'SPECIFICATION', scope: 'Grounded business search, specialist agents, forecasts with uncertainty, intent calibration, recommendations, approval queue, automation rules, action audit, budget limits, kill switch; smart appliance telemetry only through authorized supported APIs; business digital twin.' },
  { group: 10, name: 'Enterprise SaaS', status: 'SPECIFICATION', scope: 'Partner and customer portals, billing, subscriptions, white label, API marketplace, mobile command, multi-company isolation, SLA/load/security tests, disaster recovery. Proposed performance targets are not achieved or verified.' },
];
