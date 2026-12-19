/**
 * NEARBY — the top_speed_platform architecture registry.
 *
 * The Owner's supplied module tree (2026-12-18 22:31 EST):
 *
 *   top_speed_platform/
 *     identity, organizations, customers, appliances, geography,
 *     nearby/ { sources, signals, opportunities, alerts },
 *     crm, bookings, dispatch, technicians, inventory, marketing,
 *     referrals, partners, payments, notifications, analytics,
 *     audit
 *
 * Nearby implements the nearby/ branch. Every other module in the
 * tree ALREADY EXISTS as a live Service OS system — this registry
 * is the integration surface that maps his tree onto those systems
 * (with their System Map areas), so the architecture is honored
 * without duplicating a single live record. Nearby emits events
 * and hands off; the owning systems keep their records.
 */

export const ARCHITECTURE_MODULES = [
  { module: 'identity', status: 'LIVE_EXISTING', home: 'Service OS auth (staff accounts, roles)', map: 'Core platform' },
  { module: 'organizations', status: 'LIVE_EXISTING', home: 'Service OS companies / tenants', map: 'Core platform' },
  { module: 'customers', status: 'LIVE_EXISTING', home: 'CRM customers (connections store)', map: 'Book OS / CRM' },
  { module: 'appliances', status: 'LIVE_EXISTING', home: 'Customer appliance records (garage / connections)', map: 'Book OS / CRM' },
  { module: 'geography', status: 'LIVE_EXISTING_PLUS_NEARBY', home: 'Service OS service areas + Nearby territories (nearby/territories.js)', map: 'Area 158 (Nearby zones)' },
  { module: 'nearby.sources', status: 'NEW_THIS_BUILD', home: 'nearby/sources.js — the six-channel source registry with honest gates', map: 'Area 158' },
  { module: 'nearby.signals', status: 'NEW_THIS_BUILD', home: 'nearby/opportunities.js (pipeline) + nearby/classify.js + nearby/geo.js + nearby/scoring.js + nearby/dedupe.js', map: 'Area 158' },
  { module: 'nearby.opportunities', status: 'NEW_THIS_BUILD', home: 'nearby/opportunities.js — the unified opportunity record (SPEC §6)', map: 'Area 158' },
  { module: 'nearby.alerts', status: 'NEW_THIS_BUILD', home: 'nearby/alerts.js — alert types, automation rules, delivery channels', map: 'Area 158' },
  { module: 'crm', status: 'LIVE_EXISTING', home: 'Lead Center / connections — Nearby converts approved opportunities through createConnectionRecord (nearby/handoff.js)', map: 'Book OS / CRM' },
  { module: 'bookings', status: 'LIVE_EXISTING', home: 'Book OS — bookings are created by the CRM lead flow, never by Nearby', map: 'Book OS' },
  { module: 'dispatch', status: 'LIVE_EXISTING', home: 'Service OS dispatch', map: 'Dispatch' },
  { module: 'technicians', status: 'LIVE_EXISTING', home: 'Providers / Field Pro / Network Pro', map: 'Pro Tech' },
  { module: 'inventory', status: 'LIVE_EXISTING', home: 'Parts OS', map: 'Parts OS' },
  { module: 'marketing', status: 'LIVE_EXISTING', home: 'Marketing systems incl. Ad Updates OS (Area 156) and Speed Reviews (Area 157)', map: 'Areas 156–157' },
  { module: 'referrals', status: 'LIVE_EXISTING', home: 'ApplianceReferral / referral credits', map: 'Referral systems' },
  { module: 'partners', status: 'LIVE_EXISTING', home: 'Partner systems (partners live: 0 today)', map: 'Partner systems' },
  { module: 'payments', status: 'LIVE_EXISTING', home: 'Service OS payments', map: 'Payments' },
  { module: 'notifications', status: 'LIVE_EXISTING', home: 'Platform outbox (email/SMS/push) — Nearby alert email/SMS channels stay NOT_CONFIGURED until staff recipients are set', map: 'Communications' },
  { module: 'analytics', status: 'LIVE_EXISTING_PLUS_NEARBY', home: 'Platform analytics + Nearby attribution (opportunity.attribution, fed by nearby/ingest.js)', map: 'Area 158' },
  { module: 'audit', status: 'LIVE_EXISTING', home: 'The platform event feed — every Nearby envelope is mirrored there through appendEvent', map: 'Core platform' },
];
