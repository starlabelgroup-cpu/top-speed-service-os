/**
 * NEARBY — record store (foundation, 2026-12-18).
 *
 * Nearby's own operational records: detected signals, unified
 * opportunity records, alerts, the event-envelope log, and staff
 * notification preferences. These are OPPORTUNITY records only —
 * per the Owner's own ecosystem distinction (SPEC §9): "Nearby
 * discovers potential demand. The CRM manages qualified leads.
 * Service OS manages actual appointments and jobs." Nothing here is
 * a customer, lead, or booking record; conversion hands off to the
 * CRM through db/connectionsRepo.createConnectionRecord and the
 * booking then lives in Book OS, never here.
 *
 * Persistence follows the flagship in-memory pattern (the same
 * stated limitation as Areas 146/148/149/151 and Tops Updates Area
 * 153): records live for the life of the instance, and every
 * mutation is ALSO mirrored into the durable platform event feed
 * through appendEvent (data/store.js), so the audit trail survives
 * instance turnover even though the working set does not. The
 * Owner's production code files, when they arrive, replace this
 * layer behind the same module boundary.
 */

export const nearbyStore = {
  signals: new Map(),
  opportunities: new Map(),
  alerts: new Map(),
  eventLog: [],
  preferences: {
    // Alert delivery framework (design screenshots, 2026-12-18):
    // quiet hours, user preferences, duplicate suppression, delivery
    // receipts, escalation and opt-out management. Values below are
    // BASELINE CONFIG — staff-editable at runtime, and replaced by
    // the Owner's code files when they land.
    quietHours: { enabled: true, start: '21:00', end: '07:00', timezone: 'America/New_York' },
    duplicateSuppressionHours: 24,
    escalation: { mode: 'MANUAL', afterMinutes: null },
    recipients: {
      // No staff email/SMS recipient is configured for Nearby yet:
      // email and SMS alert channels stay NOT_CONFIGURED (honest
      // dark) until a recipient is set here by staff.
      reviewTeamEmail: null,
      reviewTeamSms: null,
      adminEmail: null,
    },
    optOuts: [], // [{ scope: 'role'|'channel', value, at, by }]
  },
};

export function resetNearbyStoreForTest() {
  nearbyStore.signals.clear();
  nearbyStore.opportunities.clear();
  nearbyStore.alerts.clear();
  nearbyStore.eventLog.length = 0;
}
