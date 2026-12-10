// BookNex Super Codex registry (PT-430).
//
// BookNex is an architecture and operations layer over the live
// BookPOS/Service OS records. This file deliberately contains no
// second customer, partner, device, slot, booking or outbox store.
// A registry entry is evidence of placement and status only: it does
// not connect a vendor, certify hardware, create an SDK, send a
// dispatch event or process a payment.

export const BOOKNEX_PAYMENT_STATUS = 'NOT_CONNECTED';
export const BOOKNEX_SQUARE_STATUS =
  'PLANNED / NOT_CONNECTED / NOT_CERTIFIED IN BOOKPOS';

const item = (id, status, mappedTo, note, unblock = null) => ({
  id,
  status,
  mappedTo,
  note,
  unblock,
});

export const BOOKNEX_ARCHITECTURE = {
  apps: [
    item('terminal-ios', 'PLANNED / GATED', 'No native BookNex iOS app', 'The browser BookPOS surface is live; a certified native iOS terminal is not.', 'Ramone-approved native build, Apple distribution, Square account/credentials, compatible hardware and physical-device certification tests.'),
    item('terminal-android', 'PLANNED / GATED', 'No native BookNex Android app', 'No vendor-approved Android terminal or hardware bridge is connected.', 'Ramone-approved native build, vendor SDK and approvals, sample hardware, secure keystore/MDM and physical-device tests.'),
    item('terminal-web', 'LIVE BY REFERENCE', '/bookpos', 'The staff browser terminal and token-authenticated BookPOS device API are live in the Service OS.'),
    item('self-service-kiosk', 'PLANNED / GATED', 'BookPOS device API only', 'Capacity, booking-record and ad APIs exist; no certified unattended kiosk app or card acceptance is live.', 'Exact Square Stand/iPad or other kiosk hardware, kiosk-mode/session controls, accessibility review, account/credentials and unattended-flow certification.'),
    item('merchant-portal', 'PLANNED / GATED', 'BookPOS partner registry', 'Staff can administer partners; merchants do not yet have a tenant-scoped self-service portal.', 'Tenant identity and permissions, partner onboarding terms, payout policy, privacy review and Ramone-approved portal build.'),
    item('partner-portal', 'PLANNED / GATED', 'BookPOS partner registry', 'Partner records and stamped commissions exist; no partner login or payout portal is live.', 'Tenant-scoped auth, partner agreements, payout rail and reconciliation, privacy review and Ramone-approved portal build.'),
    item('customer-portal', 'PLANNED / GATED', 'Existing Service OS customer surfaces by reference', 'There is no separate BookNex customer portal or duplicate customer file.', 'Customer identity/tracking contract against Book OS, consent and retention rules, and Ramone-approved portal build.'),
    item('admin-console', 'LIVE', '/booknex and /bookpos', 'BookNex gives the architecture/admin overview; BookPOS remains the operational staff console.'),
    item('fleet-console', 'LIVE BY REFERENCE', '/booknex device overview and BookPOS device report', 'Device identity, partner, active state and last-seen are visible. This is not MDM, OTA or remote control.', 'MDM vendor/account, enrolled hardware, device certificates and tested OTA/remote-management policies.'),
    item('developer-portal', 'PLANNED / GATED', 'Integration spec only', 'No public API keys, SDK downloads or developer accounts are issued.', 'Published API contract, tenant-scoped developer identity, key rotation/rate limits, legal terms and Ramone-approved launch.'),
  ],
  services: [
    item('booking-engine', 'LIVE BY REFERENCE', 'Book OS authority + BookPOS records', 'Book OS remains the single booking authority; BookPOS records link by staff-entered reference and never create a parallel booking book.'),
    item('availability-engine', 'LIVE BY REFERENCE', 'BookPOS capacity slots + Book OS', 'BookPOS enforces slot capacity transactionally. Technician/travel-zone capacity and expiring Service Book holds are not connected.', 'Actual Service Book capacity contract and credentials, travel-zone rules and reconciliation tests.'),
    item('payment-engine', 'NOT_CONNECTED', 'Recorded BookPOS payment fields only', 'BookNex and BookPOS process no payments and store no card data.', 'Ramone-owned Square or Stripe account, banking/payment approval, Secure Vault credentials, webhook signing, refund/reconciliation tests and explicit go-live.'),
    item('dispatch-engine', 'LIVE OUTBOX / RECEIVER NOT_CONNECTED', 'BookPOS outbox + Service Setters/Dispatchers by reference', 'Events wait in the outbox; no external receiver is called by this build.', 'Actual receiver contract, authenticated endpoint and credentials, idempotency tests and Ramone-approved enablement.'),
    item('customer-engine', 'LIVE BY REFERENCE', 'Service OS CRM', 'No duplicate BookNex customer store exists.'),
    item('partner-engine', 'LIVE BY REFERENCE', 'BookPOS merged partner registry', 'Share percent and flat commission cents are recorded per partner and never defaulted.'),
    item('commission-engine', 'LIVE RECORDS / PAYOUTS NOT_CONNECTED', 'BookPOS stamped booking commissions', 'Completed commission cents can be reported; no payout or settlement is processed.', 'Partner agreements, payout account/rail, tax and reconciliation rules and Ramone-approved settlement.'),
    item('advertising-engine', 'LIVE BY REFERENCE', 'PulseStreet + BookPOS device ads', 'PulseStreet stays campaign authority; device counts are device-reported, not verified audience counts.'),
    item('intelligence-engine', 'LIVE BY REFERENCE', 'Intelligence HQ', 'BookNex does not create a second analytics or AI store.'),
    item('notification-engine', 'CONSENT-GATED / NOT_CONNECTED FOR BOOKNEX', 'Service OS notification contracts', 'This build sends no customer message.', 'Approved templates, consent/opt-out evidence, provider credentials and channel-specific legal review.'),
    item('device-management', 'LIVE REGISTRY / MDM NOT_CONNECTED', 'BookPOS devices, revocation and heartbeat', 'Tokens are hashed and never returned by BookNex; OTA and remote control are absent.', 'Enrolled hardware, MDM account/certificates and tested fleet policies.'),
  ],
  integrations: [
    item('square', BOOKNEX_SQUARE_STATUS, 'Chosen primary BookPOS hardware direction', 'Square Stand + compatible iPad for customer/partner locations; Handheld/Terminal planned for Top Connect field reps.', 'Square account, banking/payment approval, plan decision, exact hardware and iPad, Secure Vault credentials, webhooks and physical tests.'),
    item('stripe', 'NOT_CONNECTED', 'Documented secondary hosted-checkout contract', 'Test-only ZIP code was not deployed or credentialed.', 'Ramone-owned Stripe account/banking, Secure Vault keys, webhook signing and refund/reconciliation tests.'),
    item('sunmi', 'UNAVAILABLE / NOT_CERTIFIED', 'Hardware capability boundary', 'No SDK, bridge or sample device is connected.', 'Vendor SDK/approval, sample hardware and certification tests.'),
    item('pax', 'UNAVAILABLE / NOT_CERTIFIED', 'Hardware capability boundary', 'No SDK, bridge or sample device is connected.', 'Vendor SDK/approval, sample hardware and certification tests.'),
    item('telpo', 'UNAVAILABLE / NOT_CERTIFIED', 'Hardware capability boundary', 'No SDK, bridge or sample device is connected.', 'Vendor SDK/approval, sample hardware and certification tests.'),
    item('clover', 'UNAVAILABLE / NOT_CERTIFIED', 'Hardware capability boundary', 'No SDK, bridge or sample device is connected.', 'Vendor SDK/approval, sample hardware and certification tests.'),
    item('elo', 'UNAVAILABLE / NOT_CERTIFIED', 'Hardware capability boundary', 'No SDK, bridge or sample device is connected.', 'Vendor SDK/approval, sample hardware and certification tests.'),
    item('top-speed-service-os', 'LIVE', 'This backend and staff session auth', 'BookNex reads the existing BookPOS records in the Service OS.'),
    item('service-book', 'BY REFERENCE / API NOT_CONNECTED', 'Book OS references and BookPOS outbox', 'No fabricated Service Book endpoint is called.', 'Actual Service Book API contract, credentials and capacity/dispatch reconciliation tests.'),
    item('pulsestreet', 'LIVE BY REFERENCE', '/pulsestreet', 'PulseStreet remains campaign authority for kiosk advertising.'),
  ],
  packages: [
    item('universal-sdk', 'CONTRACT ONLY / NOT BUILT', 'Integration spec', 'No working SDK is published.', 'Versioned API contract, auth model, client builds, tests and developer launch approval.'),
    item('hardware-adapters', 'CAPABILITY CONTRACT ONLY', 'BookPOS hardware registry', 'Print, scan, tap and pay remain unavailable or planned/not connected by vendor.', 'Vendor SDKs, bridges, sample hardware and certification.'),
    item('security', 'LIVE SERVICE OS CONTROLS / BOOKNEX GATES OPEN', 'Service OS session auth and hashed device tokens', 'BookNex adds no parallel identity system and returns no token hashes.', 'Tenant-scoped portals, secret rotation, kiosk session controls, rate-limit and security testing before external rollout.'),
    item('database', 'LIVE SERVICE OS DATABASE', 'Existing BookPOS Prisma records', 'The ZIP SQLite database was not deployed or copied.'),
    item('ui', 'LIVE WEB CONSOLE', '/booknex', 'One staff architecture console; native and portal UIs remain gated.'),
    item('shared-types', 'CONTRACT ONLY', 'Registry and integration spec', 'No published shared-types package exists.', 'Versioned API schema and generated clients after the external contract is approved.'),
  ],
  platform: [
    item('infrastructure', 'LIVE SERVICE OS / NO SEPARATE STACK', 'Existing Service OS deployment', 'No BookNex server, SQLite volume or reverse proxy was deployed.'),
    item('tests', 'SERVICE OS DRILLS', 'Registry and overview drills', 'ZIP scripts were reference data and were not executed.'),
    item('docs', 'LIVE SPEC', 'BookNex integration spec', 'Actual ZIP contents, target tree and gates are documented separately.'),
    item('docker-compose.yml', 'CONTRACT ONLY / NOT DEPLOYED', 'No separate compose stack', 'The target tree names it; the actual ZIP did not contain it and this build does not need it.', 'A separate deployment decision, hardened images, secrets, monitoring and backup/restore proof.'),
    item('AGENTS.md', 'REFERENCE ONLY', 'Source package guidance', 'Package instructions did not override Service OS rules or authorize execution.'),
    item('README.md', 'REFERENCE ONLY', 'Source package description', 'Standalone run and credential instructions were not followed.'),
  ],
};

export const BOOKNEX_PRODUCT_FAMILIES = [
  item('One', 'PLANNED / NOT_CERTIFIED', 'Square Stand + compatible iPad counter role', 'Proposed mapping only; no hardware is purchased or certified.', 'Exact SKU/iPad, Square account and physical tests.'),
  item('Go', 'PLANNED / NOT_CERTIFIED', 'Square Handheld field role', 'Proposed mapping only; custom integration path remains to verify.', 'Exact device, Square access and physical tests.'),
  item('Wall', 'PLANNED / NOT_CERTIFIED', 'Square Stand wall-mount role', 'Mount variant and site permission are not verified.', 'Exact mount/SKU, iPad, site approval and kiosk tests.'),
  item('Station', 'PLANNED / NOT_CERTIFIED', 'Square Stand counter/kiosk role', 'No unattended station is live.', 'Hardware, kiosk session/accessibility controls and certification.'),
  item('Pro', 'PLANNED / NOT_CERTIFIED', 'Square Terminal portable-counter role', 'Proposed mapping only.', 'Exact device, account/credentials and physical tests.'),
  item('Tap', 'NOT_CONNECTED / NOT_CERTIFIED', 'Planned Square payment capability', 'No card or NFC payment can be taken in BookNex/BookPOS today.', 'Payment account/banking, credentials, certified hardware and transaction/refund tests.'),
  item('Vision', 'PLANNED / UNASSIGNED', 'No certified device role', 'The source names the family but supplies no camera, AI or hardware implementation.', 'Ramone-approved product definition, privacy review, hardware and tested software.'),
  item('Field', 'PLANNED / NOT_CERTIFIED', 'Square Handheld/Terminal for Top Connect field reps', 'Field reps have no connected BookNex device yet.', 'Identity bridge, devices, account/credentials and field tests.'),
];

export const BOOKNEX_DISPATCH_CONTRACT = {
  status: 'NOT_CONNECTED',
  source: 'Existing BookPOS outbox',
  idempotencyKey: 'event.id',
  acknowledgement: 'Ack only after the receiver returns success.',
  consumerRule: 'Consumers must deduplicate event IDs.',
  note: 'This build sends no event to any external URL and contains no receiver credential.',
  unblock:
    'Actual receiver contract and authenticated endpoint, Secure Vault credential, replay/idempotency tests and Ramone-approved enablement.',
};

export const BOOKNEX_LABELS = {
  authority:
    'Book OS remains the single booking authority. BookNex is an architecture and operations layer over BookPOS/Service OS records, not a parallel database.',
  payments:
    'Payments are NOT_CONNECTED. BookNex and BookPOS process no payments, store no card data, and paid figures below are recorded-only fields, never proof of live processing.',
  fee:
    'The locked Top Speed price book governs: $99 residential diagnostic where applicable; commercial work never uses the residential diagnostic.',
  brand:
    'BookNex brand trademark and domain are NOT cleared. The editable SVG is used only inside this staff console; generated concept artwork was not deployed.',
  devices:
    'Device token hashes and credentials are never returned. Square is planned and not connected or certified in BookPOS.',
};

function countByStatus(rows) {
  const counts = {};
  for (const row of rows || []) counts[row.status] = (counts[row.status] || 0) + 1;
  return counts;
}

export function buildBooknexOverview({ partners = [], devices = [], slots = [], aggregates = {} } = {}) {
  return {
    partners: partners.map((partner) => ({
      id: partner.id,
      name: partner.name,
      sharePercent: partner.sharePercent,
      commissionCents: partner.commissionCents,
      isDemo: Boolean(partner.isDemo),
    })),
    devices: devices.map((device) => ({
      id: device.id,
      partner: device.partnerId ?? device.partner ?? null,
      vendor: device.vendor,
      model: device.model,
      active: Boolean(device.active),
      last_seen: device.lastSeen ?? device.last_seen ?? null,
    })),
    slots: slots.map((slot) => ({
      id: slot.id,
      service: slot.service,
      zip: slot.zip,
      startsAt: slot.startsAt ?? slot.starts_at ?? slot.start ?? null,
      capacity: slot.capacity,
      remaining: slot.remaining ?? null,
      isDemo: Boolean(slot.isDemo),
    })),
    totals: {
      partners: partners.length,
      devices: devices.length,
      activeDevices: devices.filter((device) => device.active).length,
      slots: slots.length,
      bookings: aggregates.bookings || 0,
      recordedPaidCents: aggregates.recordedPaidCents || 0,
      completedCommissionCents: aggregates.completedCommissionCents || 0,
      pendingOutbox: aggregates.pendingOutbox || 0,
      requestsByStatus: aggregates.requestsByStatus || {},
      bookingsByStatus: aggregates.bookingsByStatus || {},
    },
    paymentStatus: BOOKNEX_PAYMENT_STATUS,
    paidFigures: 'RECORDED ONLY — NOT LIVE PAYMENT PROCESSING',
  };
}

export function booknexAggregatesFromRows({ bookings = [], outbox = [], requests = [] } = {}) {
  return {
    bookings: bookings.length,
    recordedPaidCents: bookings
      .filter((booking) => booking.paid || booking.paymentStatus === 'paid')
      .reduce((sum, booking) => sum + (booking.feeCents || 0), 0),
    completedCommissionCents: bookings
      .filter((booking) => booking.status === 'completed')
      .reduce((sum, booking) => sum + (booking.commissionCents || 0), 0),
    pendingOutbox: outbox.filter((event) => !event.sent).length,
    requestsByStatus: countByStatus(requests),
    bookingsByStatus: countByStatus(bookings),
  };
}
