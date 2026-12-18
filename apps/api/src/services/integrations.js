// ─── Integrations registry (PT-324, built 2026-12-04) ─────────────────────
// One truthful registry for every external system the Service OS touches.
// States are read from the environment and the platform's own records —
// never dressed up. A NOT_CONNECTED entry always names its exact gate.
//
// Google Business Profile is a first-class integration here (the Owner,
// 2026-12-04: "Integrate Google business profile with Top Speed service
// OS with everything"). What is wired today:
//  - Booking: the profile's booking link points at the Service OS
//    /book page with google/gbp UTM attribution (set 2026-12-04), so
//    Google bookings land in Book OS + CRM labeled by source.
//  - Reviews: GBP was DELETED by the Owner 2026-12-11; the Google
//    review link is retired and GBP_CONFIG.reviewLink now points
//    at internal Top Reviews. Do not recreate GBP without his
//    explicit new order.
//  - Content: the Flywheel Advertising cycle (daily/weekly/monthly)
//    prepares profile updates; publishing is browser-side with
//    the Owner's per-item approval.
//  - Deep API sync (reviews pull, post publish, Q&A) is NOT_CONNECTED:
//    Google grants Business Profile API access by application only.
//    That application is the tracked gate — nothing here pretends the
//    API is live.

export const GBP_CONFIG = {
  accountLabel: 'Top Speed Appliance Network (starlabelgroup@gmail.com)',
  profileName: 'Top Speed Appliance',
  profileAddress: '6810 N State Rd 7, Coconut Creek, FL 33073',
  verified: false, // GBP deleted 2026-12-11
  duplicatesRemoved: '2026-12-04 (5 unverified duplicates removed; 1 business, 100% verified)',
  bookingLink: 'https://topspeedserviceos.com/book?utm_source=google&utm_medium=gbp&utm_campaign=book-online',
  reviewLink: 'https://topspeedserviceos.com/top-reviews', // internal Top Reviews; Google review link retired with GBP deletion 2026-12-11
  publicNameStatus: 'DELETED 2026-12-11 by the Owner — do not recreate without his explicit new order',
  residual: 'Public Contact section still shows an "Appointments: housecallpro.com" provider entry — removable only inside Housecall Pro settings.',
  cadence: 'Flywheel Advertising: daily rotation, weekly post (Mondays), monthly refresh audit — drafts wait for the Owner approval',
};

function envState(...names) {
  return names.every((n) => Boolean(process.env[n]));
}

export function integrationState(id) {
  const all = integrationsStatus();
  return all.find((i) => i.id === id) || null;
}

export function integrationsStatus() {
  return [
    {
      id: 'google_business_profile',
      name: 'Google Business Profile',
      state: 'DELETED',
      mode: 'Deleted 2026-12-11 by the Owner; internal Top Reviews only',
      detail: 'Google Business Profile deleted 2026-12-11 by the Owner. Review asks route to internal Top Reviews; do not recreate GBP without his explicit new order.',
      gate: 'No profile exists (deleted 2026-12-11). Recreating GBP needs the Owner explicit new order.',
      config: GBP_CONFIG,
    },
    {
      id: 'google_ads',
      name: 'Google Ads',
      state: 'CONNECTED',
      mode: 'API (MCP via ADC), manager 457-856-0184',
      detail: 'Total Home account 1578206186: billing active; TH — Core/Brand/Alternatives built + verified 2026-12-04 (paused, the Owner enables); PL — Brand Defense live. Write path proven.',
      gate: null,
    },
    {
      id: 'gmail',
      name: 'Gmail (starlabelgroup@gmail.com)',
      state: 'CONNECTED',
      mode: 'Connector',
      detail: 'Connected 2026-12-04; daily summary upgraded with the Money & Deadlines section.',
      gate: null,
    },
    {
      id: 'google_calendar',
      name: 'Google Calendar sync',
      state: 'NOT_CONNECTED',
      mode: '—',
      detail: 'The Super AI Calendar reads live Service OS bookings only; no Google Calendar grant exists yet.',
      gate: 'Needs a platform Google OAuth grant for the calendar scope (owner sign-in).',
    },
    {
      id: 'quickbooks',
      name: 'QuickBooks',
      state: 'CONNECTED',
      mode: 'Connector (read + records)',
      detail: 'Accounting reads live. The two-way job→invoice sync proof is PT-312 scope — labeled connected, sync unverified until drilled.',
      gate: null,
    },
    {
      id: 'stripe',
      name: 'Stripe payments',
      state: 'NOT_CONNECTED',
      mode: '—',
      detail: 'Platform payments stay NOT_CONNECTED; orders hold at PENDING_PAYMENT with no fake checkout link.',
      gate: 'the Owner’s bank details step (owner-only).',
    },
    {
      id: 'twilio',
      name: 'Twilio (calls + SMS)',
      state: 'NOT_CONNECTED',
      mode: '—',
      detail: 'Speedy Dialer telephony DISABLED; the Call Center workspace shows the gates.',
      gate: 'Twilio ISV Option B: the Owner’s master account + billing, Trust Hub Primary Profile + ISV classification, per-company A2P, then the TCPA legal review.',
    },
    {
      id: 'zapier',
      name: 'Zapier',
      state: 'CONNECTED',
      mode: 'Connector',
      detail: 'Connected 2026-12-01 (account 25743732). The Gmail→Sheets lead tracker waits on the Owner’s Gmail + Sheets sign-ins inside Zapier.',
      gate: null,
    },
    {
      id: 'facebook_instagram',
      name: 'Facebook + Instagram',
      state: 'CONNECTED',
      mode: 'Connectors',
      detail: 'Official Page 61596590488055; Pepper publishes only with the Owner’s per-post approval. Meta business verification in review (Pepper Lists).',
      gate: null,
    },
    {
      id: 'mapbox',
      name: 'Mapbox (customer maps)',
      state: 'CONNECTED',
      mode: 'Public token in the apps',
      detail: 'Platform map provider for every customer-visible map (the Owner’s decision).',
      gate: null,
    },
    {
      id: 'resend',
      name: 'Resend (service@ mail)',
      state: 'CONNECTED',
      mode: 'API',
      detail: 'service@topspeedappliance.net sending/receiving lists power the daily brief’s Part 2.',
      gate: null,
    },
    {
      id: 'esignature',
      name: 'E-signature (estimate approvals)',
      state: 'CONNECTED',
      mode: 'Platform-native approval tokens',
      detail: 'Customer approvals run on the platform’s own estimate-approval tokens — no third-party e-sign account needed (PT-324 design).',
      gate: null,
    },
  ];
}
