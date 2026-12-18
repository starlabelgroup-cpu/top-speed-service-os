// ─── BookPOS (PT-427, 2026-12-10) ───────────────────────────────────
// Three of the Owner's packages integrated as ONE system on the Service
// OS backend:
//   1. BookPOS Mobile (~/workspace/bookpos/bookpos) — the request
//      pipeline: five roles, an exact transition machine, optimistic
//      versioning, exact-slot reservation, an informational terminal
//      registry and an admin-only audit trail.
//   2. Top Speed BookPOS Codex (~/workspace/bookpos-full/bookpos) —
//      the kiosk/merchant layer: merchants, token-authenticated
//      devices, capacity slots, device ads and a per-device report.
//   3. BookPOS partner/device baseline (~/workspace/bookpos-v3/bookpos)
//      — partners with flat commissions stamped onto bookings, slots
//      with ZIP + a fixed service list, (device, request_key) booking
//      idempotency, the reserved→confirmed→completed/cancelled status
//      machine with the paid-cancellation guard, an outbox, device
//      revocation and the hardware capability boundary.
//
// Reconciliations (per the Owner's integration directives):
//  - Packages 2 + 3 describe ONE partner/device registry: a partner
//    (merchant) carries BOTH compensation attributes — share percent
//    (package 2) and flat commission cents (package 3, integer
//    0..8900) — each recorded per partner at provisioning, NEVER
//    defaulted; both are stamped onto each kiosk booking at creation
//    (package 3's copy-from-partner semantics).
//  - Kiosk bookings follow the package-3 status machine (it
//    supersedes package 2's PATCH list): created 'reserved';
//    reserved → confirmed/cancelled; confirmed → completed/cancelled;
//    cancelling a PAID booking is refused ('Refund required before
//    cancellation') — the guard ships even though payments are
//    NOT_CONNECTED.
//  - PRICE CONFLICT: package 3 fixed a pilot diagnostic fee at
//    8900¢ ($89). The locked Top Speed price book ($99 residential
//    diagnostic) governs — every fee BookPOS records or shows is
//    9900¢. The 8900 figure is a superseded pilot value and appears
//    nowhere in this build.
//  - Deposits: package 2's $25 deposit is ILLUSTRATIVE and Stripe is
//    NOT_CONNECTED in the fleet (the owner's Stripe step is
//    outstanding), so kiosk bookings record depositCents 0 /
//    depositStatus NOT_REQUIRED. The Stripe checkout + webhook exist
//    only as a documented NOT_CONNECTED contract (see
//    BOOKPOS_INTEGRATIONS): signature-verified webhook (package 2:
//    Stripe signature verification; package 3: HMAC with a
//    300-second tolerance), idempotent payment_events, paid only on
//    amount + currency + payment-status match with payment_id
//    consistency, and a payment return URL is NEVER proof of
//    payment. No keys are wired, no payment is ever processed here.
//
// Standing honesty rules for this module:
//  - BookPOS itself processes NO payments today. Square is the
//    chosen planned device/payment front end (the Owner, 2026-12-10),
//    but it is NOT_CONNECTED and NOT_CERTIFIED IN BOOKPOS until the
//    owner gates and a test transaction are complete.
//  - Book OS remains the single booking authority. BookPOS creates
//    NO Book OS bookings: a confirmed BookPOS request or kiosk
//    booking carries an optional Book OS booking reference as a
//    RECORDED LINK only, entered by staff.
//  - The hardware capability registry is a capability boundary:
//    Square is primary and PLANNED / NOT_CONNECTED / NOT_CERTIFIED
//    IN BOOKPOS; secondary vendors read UNAVAILABLE / NOT_CERTIFIED.
//    There is no vendor bridge, SDK or certified hardware support
//    in this build, and no SDK method is invented.
//  - Ad impression/click counts are DEVICE-REPORTED, NOT VERIFIED
//    audience counts, wherever they are shown.
//  - Kiosk ads are the BookPOS device surface of the PulseStreet
//    inventory — linked by reference; PulseStreet stays the
//    campaign authority.
//  - Duration-overlap and territory checks are NOT implemented
//    (documented source gaps); exact (tech, slot) conflicts ARE
//    blocked. No offline queue, no push, no SMS/voice.

import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { bookposRepo } from '../db/bookposRepo.js';
import { db } from '../db/client.js';

function fail(status, code, message) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

// ─── Package 1 domain core — exact port of src/domain.js ───────────

export const BOOKPOS_ROLES = ['connect', 'setter', 'tech', 'dispatcher', 'admin'];

export const BOOKPOS_TRANSITIONS = {
  new: { processing: ['connect', 'setter', 'tech'] },
  processing: { routed: ['connect'], qualified: ['setter', 'tech'] },
  routed: { processing: ['setter', 'tech'] },
  qualified: { reserved: ['setter', 'tech'] },
  reserved: { confirmed: ['setter', 'tech'], qualified: ['setter', 'tech'] },
  confirmed: { assigned: ['dispatcher'] },
  assigned: { in_progress: ['tech'] },
  in_progress: { completed: ['tech'] },
};

export function bookposAllowed(from, to, role) {
  return (
    (BOOKPOS_TRANSITIONS[from]?.[to] || []).includes(role) ||
    (role === 'admin' && !!BOOKPOS_TRANSITIONS[from]?.[to])
  );
}

export function validateBookposRequest(b) {
  if (
    !b ||
    typeof b.customer !== 'string' ||
    !b.customer.trim() ||
    typeof b.issue !== 'string' ||
    !b.issue.trim() ||
    typeof b.address !== 'string' ||
    !b.address.trim()
  ) {
    throw fail(400, 'VALIDATION', 'Customer, issue and address required');
  }
  return {
    customer: b.customer.trim(),
    issue: b.issue.trim(),
    address: b.address.trim(),
    phone: String(b.phone || ''),
    source: String(b.source || 'terminal'),
    appliance: String(b.appliance || ''),
  };
}

// ─── Package 2 validation core — exact port of src/core.js ─────────

export const bookposHash = (s) => createHash('sha256').update(s).digest('hex');

export function bookposEqual(a, b) {
  return (
    typeof a === 'string' &&
    typeof b === 'string' &&
    timingSafeEqual(Buffer.from(bookposHash(a)), Buffer.from(bookposHash(b)))
  );
}

export function bookposRequired(s, max = 200) {
  if (typeof s !== 'string' || !s.trim() || s.length > max) {
    throw fail(400, 'INVALID_INPUT', 'Invalid input');
  }
  return s.trim();
}

export function bookposHttpsUrl(s) {
  if (!s) return null;
  const u = new URL(s);
  if (u.protocol !== 'https:') throw fail(400, 'HTTPS_REQUIRED', 'HTTPS required');
  return u.href;
}

export const bookposShare = (cents, percent) => Math.round((cents * percent) / 100);

// ─── Package 3 domain core — ports of core.mjs / hardware.mjs ──────

export const BOOKPOS_SERVICES = [
  'Refrigerator',
  'Washer',
  'Dryer',
  'Oven & Range',
  'Dishwasher',
  'Laundry Service',
  'Air Conditioning',
  'Other Services',
];

// The locked Top Speed price book governs (see header): the
// residential diagnostic fee BookPOS records is $99 (9900¢).
export const BOOKPOS_DIAGNOSTIC_FEE_CENTS = 9900;

export const BOOKPOS_KIOSK_TRANSITIONS = {
  reserved: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
};

export const BOOKPOS_HARDWARE_VENDORS = [
  'SUNMI',
  'PAX',
  'Clover',
  'Square',
  'Elo',
  'Stripe',
  'Telpo',
  'NEXGO',
  'Ingenico',
  'Verifone',
];

export const BOOKPOS_HARDWARE_CAPABILITIES = ['print', 'scan', 'tap', 'pay'];

// the Owner's chosen hardware direction (2026-12-10): Square Stand +
// compatible iPad for customer / partner locations, and Square
// handheld/terminal devices for Top Connect field reps. This is a
// provisioning and planning registry only — no Square account,
// credentials, SDK, hardware bridge or payment rail is connected.
export const BOOKPOS_SQUARE_STATUS =
  'PLANNED / NOT_CONNECTED / NOT_CERTIFIED IN BOOKPOS';

export const BOOKPOS_DEVICE_PRESETS = [
  {
    id: 'square-stand',
    vendor: 'Square',
    model: 'Square Stand',
    role: 'Customer / partner kiosk or counter',
    use: 'Compatible iPad required; Square Appointments is the planned booking front end and Square the planned service-call payment front end.',
    status: BOOKPOS_SQUARE_STATUS,
  },
  {
    id: 'square-handheld',
    vendor: 'Square',
    model: 'Square Handheld',
    role: 'Top Connect field rep',
    use: 'Planned pocketable field device for canvass booking and payment.',
    status: BOOKPOS_SQUARE_STATUS,
  },
  {
    id: 'square-terminal',
    vendor: 'Square',
    model: 'Square Terminal',
    role: 'Top Connect field rep / portable counter',
    use: 'Planned portable terminal for field booking, payment and receipts.',
    status: BOOKPOS_SQUARE_STATUS,
  },
];

export const BOOKPOS_SQUARE_HARDWARE = {
  vendor: 'Square',
  direction: 'PRIMARY — CHOSEN HARDWARE DIRECTION',
  status: BOOKPOS_SQUARE_STATUS,
  summary:
    'Square Stand + compatible iPad for customer / partner locations; Square Appointments planned as the booking front end; Square planned as the service-call payment front end; Square handheld/terminal devices planned for Top Connect field reps.',
  gates:
    'Not live until the Owner completes the Square account, banking/payment setup, hardware purchase, iPad compatibility check, credentials/OAuth or API access, and a test transaction.',
  devices: BOOKPOS_DEVICE_PRESETS,
};

// Port of adapters/hardware.mjs invoke() with NO bridge supplied:
// the source throws `${vendor}: ${capability} unavailable`, and
// every capability in this build takes exactly that path.
export function bookposHardwareInvoke(vendor, capability) {
  throw fail(501, 'HARDWARE_UNAVAILABLE', `${vendor}: ${capability} unavailable`);
}

export function bookposHardwareRegistry() {
  const orderedVendors = [
    'Square',
    ...BOOKPOS_HARDWARE_VENDORS.filter((vendor) => vendor !== 'Square'),
  ];
  return orderedVendors.map((vendor) => {
    const isSquare = vendor === 'Square';
    return {
      vendor,
      direction: isSquare
        ? BOOKPOS_SQUARE_HARDWARE.direction
        : 'SECONDARY — NOT CHOSEN',
      status: isSquare ? BOOKPOS_SQUARE_STATUS : 'UNAVAILABLE / NOT_CERTIFIED',
      ...(isSquare
        ? {
            summary: BOOKPOS_SQUARE_HARDWARE.summary,
            gates: BOOKPOS_SQUARE_HARDWARE.gates,
            devices: BOOKPOS_DEVICE_PRESETS,
          }
        : {}),
      capabilities: Object.fromEntries(
        BOOKPOS_HARDWARE_CAPABILITIES.map((capability) => [
          capability,
          isSquare ? BOOKPOS_SQUARE_STATUS : 'UNAVAILABLE / NOT_CERTIFIED',
        ]),
      ),
    };
  });
}

// ─── Fleet role mapping ─────────────────────────────────────────────
// The packages' token-map auth is NOT implemented. BookPOS runs on
// the Service OS's existing session auth; an actor's BookPOS "hats"
// derive from their fleet roles (req.user.roles):
//   admin      ← PLATFORM_ADMIN / COMPANY_OWNER / COMPANY_ADMIN
//                (the Master and the manager tier)
//   connect    ← DISPATCHER tier (see note below)
//   setter     ← DISPATCHER — the Service Setters ARE the fleet's
//                DISPATCHER tier (Book OS gate precedent)
//   dispatcher ← DISPATCHER
//   tech       ← TECHNICIAN / PROVIDER_TECH / PROVIDER_OWNER
//                (technicians and network providers)
// Top Connect field reps hold no Service OS role yet — their own
// platform authenticates reps by badge ID — so until the planned
// Top Connect identity bridge (INTEGRATIONS.md, NOT_CONNECTED)
// lands, the connect hat is carried by the DISPATCHER tier, the
// fleet's intake organization. No parallel account system exists.

export const BOOKPOS_FLEET_ROLES = [
  'PLATFORM_ADMIN',
  'COMPANY_OWNER',
  'COMPANY_ADMIN',
  'DISPATCHER',
  'TECHNICIAN',
  'PROVIDER_TECH',
  'PROVIDER_OWNER',
];

export const BOOKPOS_ADMIN_FLEET_ROLES = ['PLATFORM_ADMIN', 'COMPANY_OWNER', 'COMPANY_ADMIN'];

const TECH_FLEET_ROLES = ['TECHNICIAN', 'PROVIDER_TECH', 'PROVIDER_OWNER'];

export function bookposHatsFor(fleetRoles) {
  const roles = new Set(fleetRoles || []);
  const hats = new Set();
  if (BOOKPOS_ADMIN_FLEET_ROLES.some((role) => roles.has(role))) hats.add('admin');
  if (roles.has('DISPATCHER')) {
    hats.add('connect');
    hats.add('setter');
    hats.add('dispatcher');
  }
  if (TECH_FLEET_ROLES.some((role) => roles.has(role))) hats.add('tech');
  return [...hats];
}

export function bookposActorOf(user) {
  if (!user) return null;
  return { id: user.id, email: user.email || null, hats: bookposHatsFor(user.roles) };
}

// ─── Technician directory ───────────────────────────────────────────
// Reservation requires a REAL technician identity: a Service OS user
// holding a technician/provider role. Production reads the User
// table; local drills inject a synthetic directory instead.

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function techName(user) {
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ').trim();
  return name || user.email || user.id;
}

export const bookposUserDirectory = {
  async findTech(id) {
    if (!id || !UUID_RE.test(id)) return null;
    const client = db();
    if (!client) return null;
    const user = await client.user.findFirst({
      where: { id, active: true, roles: { hasSome: TECH_FLEET_ROLES } },
    });
    return user ? { id: user.id, name: techName(user) } : null;
  },
  async listTechs() {
    const client = db();
    if (!client) return [];
    const users = await client.user.findMany({
      where: { active: true, roles: { hasSome: TECH_FLEET_ROLES } },
      orderBy: { email: 'asc' },
      take: 200,
    });
    return users.map((user) => ({ id: user.id, name: techName(user) }));
  },
};

// ─── Shared labels / contract notes ────────────────────────────────

export const BOOKPOS_LABELS = {
  payments:
    'BookPOS itself processes NO payments today. Square is the planned device/payment front end and is NOT_CONNECTED / NOT_CERTIFIED IN BOOKPOS; no card, NFC or terminal payment can be taken here yet.',
  square:
    'Square is the chosen primary hardware direction: Square Stand + compatible iPad for customer / partner locations, Square Appointments as the planned booking front end, Square as the planned service-call payment front end, and Square handheld/terminal devices for Top Connect field reps. Status: PLANNED / NOT_CONNECTED / NOT_CERTIFIED IN BOOKPOS.',
  bookOs:
    'Book OS is the single booking authority. BookPOS creates no Book OS bookings — a confirmed BookPOS request or kiosk booking carries an optional Book OS booking reference as a recorded link only, entered by staff.',
  slotGaps:
    'Exact (technician, slot) conflicts are blocked. Duration-overlap and territory checks are NOT implemented (documented source gaps).',
  techVisibility:
    'Technicians see requests they own, requests assigned to them, and requests in new or routed status (source visibility rule).',
  terminalRegistry:
    'The mobile terminal registry is INFORMATIONAL, NOT ENFORCEMENT (the source’s own words).',
  adCounts: 'Ad impression and click counts are DEVICE-REPORTED, NOT VERIFIED audience counts.',
  receipt: 'A BookPOS receipt is a RESERVATION receipt — never a payment receipt.',
  outbox:
    'Outbox consumers (Book OS / Dispatch, by reference) must deduplicate on the event id. No live dispatch is fabricated — events wait here until a consumer acks them sent.',
  fee: 'The diagnostic fee BookPOS records is the locked Top Speed price book: $99 residential diagnostic (9900¢).',
};

export const BOOKPOS_INTEGRATIONS = [
  {
    label:
      'Square Stand + compatible iPad / Square Appointments / Square service-call payments / Square handheld-terminal field devices',
    status:
      'PLANNED / NOT_CONNECTED / NOT_CERTIFIED IN BOOKPOS — chosen primary hardware direction; owner account, banking, hardware, iPad, credential and test-transaction gates outstanding',
  },
  {
    label: 'Top Connect ingest (verified voice/SMS/web events → BookPOS requests, stable source IDs)',
    status: 'NOT_CONNECTED — planned contract (BookPOS Mobile INTEGRATIONS.md)',
  },
  {
    label: 'Service Book capacity API (authoritative capacity + expiring holds replacing local exact-slot reservation)',
    status: 'NOT_CONNECTED — planned contract',
  },
  {
    label: 'Service Dispatchers outbox (confirmed booking events via transactional outbox)',
    status: 'PLANNED — the outbox is built here; consumers poll and ack, dedupe on event id',
  },
  {
    label: 'Field Pro / Network Pro technician identity mapping + territory/contractor scopes',
    status: 'NOT_CONNECTED — planned contract (technician identities resolve against Service OS users today)',
  },
  {
    label: 'Secondary Telpo / SUNMI / PAX / Clover / Elo / Stripe / NEXGO / Ingenico / Verifone hardware (vendor SDKs, printer/display/NFC)',
    status: 'UNAVAILABLE / NOT_CERTIFIED — capability boundary only; no secondary capability is live in this build',
  },
  {
    label:
      'Stripe hosted Checkout deposit + webhook (signature-verified — Stripe signature, or HMAC with 300-second tolerance; idempotent payment_events; paid only on amount + currency + payment-status match with payment_id consistency; return URL never proof of payment)',
    status: 'NOT_CONNECTED — no keys wired; deposits record NOT_REQUIRED in this build',
  },
  {
    label: 'Speedy AI qualification proposals (human review required before confirmation)',
    status: 'NOT_CONNECTED — planned contract',
  },
  {
    label: 'PulseStreet advertising (kiosk ads are the BookPOS device surface of the PulseStreet inventory)',
    status: 'LINKED BY REFERENCE — PulseStreet stays the campaign authority',
  },
];

// ─── Mobile pipeline service ───────────────────────────────────────

function requestVisible(request, actor) {
  const techOnly = actor.hats.length > 0 && actor.hats.every((hat) => hat === 'tech');
  if (!techOnly) return true;
  return (
    request.ownerId === actor.id ||
    request.techId === actor.id ||
    ['new', 'routed'].includes(request.status)
  );
}

export async function createBookposRequest(actor, body) {
  const data = validateBookposRequest(body);
  const id = body?.id != null ? String(body.id) : randomUUID();
  if (!/^[a-zA-Z0-9-]{8,80}$/.test(id)) throw fail(400, 'INVALID_ID', 'Invalid ID');
  return bookposRepo.createRequestIdempotent({ id, data, ownerId: actor.id }, actor);
}

export async function listBookposRequests(actor) {
  const rows = await bookposRepo.listRequests();
  return rows.filter((row) => requestVisible(row, actor));
}

export async function transitionBookposRequest(actor, id, body, directory = bookposUserDirectory) {
  const request = await bookposRepo.getRequest(id);
  if (!request || !requestVisible(request, actor)) {
    throw fail(404, 'NOT_FOUND', 'Request not found');
  }
  if (request.version !== body?.version) {
    throw fail(400, 'STALE_VERSION', 'Stale version; refresh');
  }
  const to = body?.status;
  const candidateHats = actor.hats.filter((hat) => bookposAllowed(request.status, to, hat));
  if (!candidateHats.length) throw fail(400, 'FORBIDDEN', 'Transition forbidden');
  // Source guard: a technician acting outside new/routed must own the
  // request or be its assigned technician.
  if (
    candidateHats.every((hat) => hat === 'tech') &&
    request.status !== 'new' &&
    request.status !== 'routed' &&
    request.ownerId !== actor.id &&
    request.techId !== actor.id
  ) {
    throw fail(400, 'NOT_ASSIGNED', 'Not assigned');
  }
  const actingHat = candidateHats[0];
  let slot = request.slot;
  let techId = request.techId;
  let ownerId = request.ownerId;
  if (to === 'processing') ownerId = actor.id;
  if (to === 'reserved') {
    const parsed = new Date(body?.slot);
    if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
      throw fail(400, 'FUTURE_SLOT', 'Future slot required');
    }
    slot = parsed.toISOString();
    techId = String(body?.tech || '');
    const tech = await directory.findTech(techId);
    if (!tech) throw fail(400, 'UNKNOWN_TECH', 'Unknown technician');
    if (actingHat === 'tech' && techId !== actor.id) {
      throw fail(400, 'TECH_SELF_ONLY', 'Technicians may reserve only themselves');
    }
  }
  if (to === 'qualified') {
    slot = null;
    techId = null;
  }
  if (to === 'confirmed' && body?.authorized !== true) {
    throw fail(400, 'AUTHORIZATION_REQUIRED', 'Customer authorization required');
  }
  const updated = await bookposRepo.applyTransition(
    { id, status: to, ownerId, slot, techId, expectedVersion: request.version },
    { ...actor, hat: actingHat },
  );
  return updated;
}

export async function setBookposRequestBookOsRef(actor, id, body) {
  if (!actor.hats.some((hat) => ['setter', 'dispatcher', 'admin'].includes(hat))) {
    throw fail(403, 'FORBIDDEN', 'Transition forbidden');
  }
  const request = await bookposRepo.getRequest(id);
  if (!request || !requestVisible(request, actor)) {
    throw fail(404, 'NOT_FOUND', 'Request not found');
  }
  if (!['confirmed', 'assigned', 'in_progress', 'completed'].includes(request.status)) {
    throw fail(
      400,
      'NOT_CONFIRMED',
      'A Book OS reference is recorded on a confirmed request',
    );
  }
  const ref = String(body?.bookOsRef || '').trim().slice(0, 120);
  if (!ref) throw fail(400, 'VALIDATION', 'Book OS reference required');
  return bookposRepo.setRequestBookOsRef(id, ref, actor);
}

// ─── Mobile terminal registry (informational, admin only) ─────────

export async function listBookposTerminals() {
  return bookposRepo.listTerminals();
}

export async function upsertBookposTerminal(body) {
  if (!body?.id || !body?.label || !BOOKPOS_ROLES.includes(body?.role)) {
    throw fail(400, 'INVALID_DEVICE', 'Invalid device');
  }
  return bookposRepo.upsertTerminal({
    id: String(body.id).slice(0, 120),
    label: String(body.label).slice(0, 200),
    role: body.role,
    active: body.active !== false,
  });
}

export async function listBookposAudit() {
  return bookposRepo.listAudit();
}

// ─── Partner registry (merged packages 2 + 3) ──────────────────────

export async function createBookposPartner(body) {
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const share = body?.share;
  const commission = body?.commission;
  if (
    !name ||
    typeof share !== 'number' ||
    !Number.isFinite(share) ||
    share < 0 ||
    share > 100 ||
    !Number.isInteger(commission) ||
    commission < 0 ||
    commission > 8900
  ) {
    throw fail(400, 'INVALID_PARTNER', 'Invalid partner');
  }
  return bookposRepo.createPartner({ name, sharePercent: share, commissionCents: commission });
}

export async function listBookposPartners() {
  return bookposRepo.listPartners();
}

// ─── Kiosk devices ──────────────────────────────────────────────────

export async function provisionBookposDevice(body) {
  const partner = await bookposRepo.getPartner(String(body?.merchant_id || body?.partner || ''));
  if (!partner) throw fail(400, 'UNKNOWN_PARTNER', 'Unknown partner');
  const model = bookposRequired(body?.model);
  const vendor = String(body?.vendor || 'web').slice(0, 80);
  const token = randomBytes(32).toString('hex');
  const device = await bookposRepo.createKioskDevice({
    partnerId: partner.id,
    tokenHash: bookposHash(token),
    model,
    vendor,
  });
  // The plaintext token is returned ONCE, at provisioning — only its
  // SHA-256 hash is ever stored.
  return { id: device.id, token };
}

export async function listBookposDevices() {
  return bookposRepo.listKioskDevices();
}

export async function revokeBookposDevice(id) {
  const device = await bookposRepo.setKioskDeviceActive(id, false);
  if (!device) throw fail(404, 'NOT_FOUND', 'Not found');
  return { ok: true };
}

export async function authenticateBookposDevice(token) {
  if (!token || typeof token !== 'string') return null;
  const device = await bookposRepo.findKioskDeviceByTokenHash(bookposHash(token));
  if (!device || !device.active) return null;
  await bookposRepo.touchKioskDevice(device.id);
  return device;
}

// ─── Capacity slots (merged packages 2 + 3) ────────────────────────

export async function createBookposSlot(body) {
  const starts = new Date(body?.starts_at ?? body?.start);
  if (
    !BOOKPOS_SERVICES.includes(body?.service) ||
    !/^\d{5}$/.test(String(body?.zip || '')) ||
    Number.isNaN(starts.getTime()) ||
    starts.getTime() <= Date.now() ||
    !Number.isInteger(body?.capacity) ||
    body.capacity <= 0
  ) {
    throw fail(400, 'INVALID_SLOT', 'Invalid slot');
  }
  return bookposRepo.createSlot({
    service: body.service,
    zip: String(body.zip),
    startsAt: starts.toISOString(),
    capacity: body.capacity,
  });
}

export async function listBookposSlots() {
  return bookposRepo.listSlotsWithRemaining();
}

export async function listBookposDeviceSlots(device, query = {}) {
  // Package-3 availability semantics: remaining = capacity − active
  // (non-cancelled) bookings; only remaining > 0, future only,
  // ordered by start (the repo returns start order).
  const now = new Date().toISOString();
  const rows = await bookposRepo.listSlotsWithRemaining();
  return rows.filter(
    (row) =>
      row.startsAt > now &&
      row.remaining > 0 &&
      (!query.service || row.service === query.service) &&
      (!query.zip || row.zip === String(query.zip)),
  );
}

// ─── Ads to devices (package 2) ─────────────────────────────────────

export async function createBookposAd(body) {
  let partnerId = null;
  if (body?.merchant_id) {
    const partner = await bookposRepo.getPartner(String(body.merchant_id));
    if (!partner) throw fail(400, 'UNKNOWN_PARTNER', 'Unknown partner');
    partnerId = partner.id;
  }
  const headline = bookposRequired(body?.headline);
  const imageUrl = bookposHttpsUrl(body?.image_url);
  const linkUrl = bookposHttpsUrl(body?.link_url);
  const startsAt = new Date(body?.starts_at);
  const endsAt = new Date(body?.ends_at);
  if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
    throw fail(400, 'INVALID_AD', 'Invalid ad window');
  }
  return bookposRepo.createAd({
    partnerId,
    headline,
    imageUrl,
    linkUrl,
    startsAt: startsAt.toISOString(),
    endsAt: endsAt.toISOString(),
    approved: body?.approved === true,
  });
}

export async function listBookposAds() {
  return bookposRepo.listAds();
}

export async function listBookposDeviceAds(device) {
  const rows = await bookposRepo.listServableAds(device.partnerId);
  return rows.map((row) => ({
    id: row.id,
    headline: row.headline,
    image_url: row.imageUrl,
    link_url: row.linkUrl,
  }));
}

export async function recordBookposAdEvent(device, body) {
  if (!['impression', 'click'].includes(body?.kind)) {
    throw fail(400, 'INVALID_EVENT', 'Invalid event kind');
  }
  const inserted = await bookposRepo.insertAdEventIfServable(device, String(body?.ad_id || ''), body.kind);
  if (!inserted) throw fail(404, 'NOT_SERVABLE', 'Ad not servable');
  return { ok: true };
}

// ─── Kiosk bookings (merged packages 2 + 3) ────────────────────────

export async function createBookposKioskBooking(device, body) {
  // Package-3 idempotency first: the key is validated, then an
  // existing (device, request_key) returns the SAME booking before
  // any customer validation runs.
  if (typeof body?.key !== 'string' || body.key.length < 8 || body.key.length > 128) {
    throw fail(400, 'INVALID_KEY', 'Invalid request key');
  }
  const existing = await bookposRepo.findKioskBookingByKey(device.id, body.key);
  if (existing) return { booking: existing, created: false };
  if (
    typeof body?.name !== 'string' ||
    !body.name.trim() ||
    typeof body?.phone !== 'string' ||
    !/^\+?[\d ()-]{10,20}$/.test(body.phone) ||
    typeof body?.address !== 'string' ||
    !body.address.trim()
  ) {
    throw fail(400, 'INVALID_CUSTOMER', 'Invalid customer');
  }
  const partner = await bookposRepo.getPartner(device.partnerId);
  if (!partner) throw fail(400, 'UNKNOWN_PARTNER', 'Unknown partner');
  const booking = await bookposRepo.bookKioskSlot(device, String(body?.slot || ''), {
    name: body.name.trim(),
    phone: body.phone,
    address: body.address.trim(),
    contact: String(body?.contact || ''),
    feeCents: BOOKPOS_DIAGNOSTIC_FEE_CENTS,
    commissionCents: partner.commissionCents,
    sharePercent: partner.sharePercent,
    requestKey: body.key,
  });
  return { booking, created: true };
}

export async function listBookposKioskBookings() {
  return bookposRepo.listKioskBookings();
}

export async function transitionBookposKioskBooking(actor, id, body) {
  const booking = await bookposRepo.getKioskBooking(id);
  if (!booking) throw fail(404, 'NOT_FOUND', 'Not found');
  const to = body?.status;
  if (!(BOOKPOS_KIOSK_TRANSITIONS[booking.status] || []).includes(to)) {
    throw fail(400, 'INVALID_TRANSITION', 'Invalid transition');
  }
  if (to === 'cancelled' && booking.paymentStatus === 'paid') {
    throw fail(400, 'REFUND_REQUIRED', 'Refund required before cancellation');
  }
  const bookOsRef =
    to === 'confirmed' && body?.bookOsRef
      ? String(body.bookOsRef).trim().slice(0, 120)
      : undefined;
  return bookposRepo.applyKioskBookingStatus(id, to, bookOsRef);
}

export async function getBookposReceipt(device, id) {
  const row = await bookposRepo.getKioskReceipt(device.id, String(id || ''));
  if (!row) throw fail(404, 'NOT_FOUND', 'Not found');
  return { ...row, label: BOOKPOS_LABELS.receipt };
}

export function bookposCheckoutUnavailable() {
  throw fail(
    503,
    'PAYMENTS_NOT_CONNECTED',
    'Payments are NOT_CONNECTED in BookPOS — Square is the planned device/payment front end but is not connected or certified here; Stripe remains a documented secondary contract only. No payment can be taken here.',
  );
}

// ─── Admin report + outbox ──────────────────────────────────────────

export async function bookposDeviceReport() {
  return bookposRepo.deviceReport();
}

export async function listBookposOutbox() {
  return bookposRepo.listUnsentOutbox();
}

export async function ackBookposOutbox(id) {
  const row = await bookposRepo.ackOutbox(String(id || ''));
  if (!row) throw fail(404, 'NOT_FOUND', 'Not found');
  return { ok: true };
}

// ─── Console payload ────────────────────────────────────────────────

export async function bookposConsole(actor) {
  const requests = await bookposRepo.listRequests();
  const counts = {};
  for (const request of requests) counts[request.status] = (counts[request.status] || 0) + 1;
  return {
    me: actor,
    roles: BOOKPOS_ROLES,
    transitions: BOOKPOS_TRANSITIONS,
    services: BOOKPOS_SERVICES,
    diagnosticFeeCents: BOOKPOS_DIAGNOSTIC_FEE_CENTS,
    pipelineCounts: counts,
    labels: BOOKPOS_LABELS,
    integrations: BOOKPOS_INTEGRATIONS,
    hardware: bookposHardwareRegistry(),
    squareHardware: BOOKPOS_SQUARE_HARDWARE,
    devicePresets: BOOKPOS_DEVICE_PRESETS,
  };
}

export { fail as bookposFail };
