import { createHash, randomBytes } from 'node:crypto';
import { waitUntil } from '@vercel/functions';
import { appendEvent, createId, store } from '../data/store.js';
import { PLATFORM_CONSTANTS, reviewFunnelLinks } from '../config/platform.js';
import { DATABASE_ENABLED, db } from '../db/client.js';
import { persistNotification } from '../db/flywheelRepo.js';
import { activeSubscriptionsForUser } from '../db/pushSubscriptionsRepo.js';
import { pushAvailable } from './pushNotifications.js';
import { persistTrackingToken } from '../db/trackingRepo.js';
import { windowById } from './bookos.js';
import { drainEntries } from './senders.js';
import { DEPARTMENT_FOR_INTERNAL_TEMPLATE, DEPARTMENT_FOR_STAFF_KIND, emitReport } from './managementReports.js';
import { appointmentReminderWhatsApp, bookingConfirmationWhatsApp } from './whatsapp.js';

/**
 * Notification pipeline — ONE system for every email/SMS alert and
 * update on the network and platform (the Owner's directive, 2026-11-11:
 * "a system for Top Speed service OS email and sms messages alerts and
 * updates following any submissions from network and platform").
 *
 * How it works:
 *  - Every entry point calls one of the notify* functions below with an
 *    EVENT (a submission, a booking lifecycle change, a payment…). The
 *    event fans out into outbox entries: customer confirmation/update
 *    (email + SMS), and staff alerts (email to the business inbox + SMS
 *    to the business line).
 *  - Every entry lands in the notification outbox (GET
 *    /api/v1/notifications) and is written through to the database
 *    (db/flywheelRepo) so messages survive cold starts.
 *  - Delivery runs through services/senders.js (Resend email, Twilio
 *    SMS): opportunistically right after queueing (this process, new
 *    entries only), plus the staff-triggered POST /notifications/send
 *    and the CRON_SECRET-guarded GET /notifications/cron-drain.
 *  - TRUTHFUL STATUSES: QUEUED → SENT / FAILED / GATED. GATED carries a
 *    machine-readable `reason` (RESEND_NOT_CONFIGURED,
 *    TWILIO_NOT_CONFIGURED, NO_RECIPIENT, SETTING_DISABLED). An entry
 *    is only SENT when the provider accepted it — nothing pretends.
 *  - IDEMPOTENCY: one-shot events carry an `eventKey`; queueing the
 *    same key twice returns the existing entry instead of a duplicate.
 *  - GOVERNANCE: messages are composed ONLY from recorded data —
 *    references, names, service, city, windows, real statuses. No
 *    invented prices, ETAs, or statuses; a receipt states paid only
 *    when the recorded payment status is PAID.
 */
export const NOTIFICATION_TEMPLATES = {
  BOOKING_CONFIRMATION: 'BOOKING_CONFIRMATION',
  TECH_EN_ROUTE: 'TECH_EN_ROUTE',
  TRACKING_UPDATE: 'TRACKING_UPDATE',
  DISPATCH_MATCHED: 'DISPATCH_MATCHED',
  DISPATCH_APPROVED: 'DISPATCH_APPROVED',
  REVIEW_REQUEST: 'REVIEW_REQUEST',
  REVIEW_REMINDER: 'REVIEW_REMINDER',
  REVIEW_FOLLOWUP: 'REVIEW_FOLLOWUP',
  REBOOK_REMINDER: 'REBOOK_REMINDER',
  APPOINTMENT_REMINDER: 'APPOINTMENT_REMINDER',
  REFERRAL_CODE: 'REFERRAL_CODE',
  REFERRAL_INVITE: 'REFERRAL_INVITE',
  REFERRAL_BOOKED: 'REFERRAL_BOOKED',
  REFERRAL_COMPLETED: 'REFERRAL_COMPLETED',
  REFERRAL_REWARD_APPROVED: 'REFERRAL_REWARD_APPROVED',
  REFERRAL_CREDIT_EXPIRING: 'REFERRAL_CREDIT_EXPIRING',
  REFERRAL_CREDIT_EXPIRED: 'REFERRAL_CREDIT_EXPIRED',
  COMMERCIAL_WORK_ORDER_RECEIVED: 'COMMERCIAL_WORK_ORDER_RECEIVED',
  COMMERCIAL_QUOTE: 'COMMERCIAL_QUOTE',
  REFUND_REQUEST: 'REFUND_REQUEST',
  SAFETY_ESCALATION: 'SAFETY_ESCALATION',
  VIDEO_REQUEST: 'VIDEO_REQUEST',
  PAYMENT_RECEIVED: 'PAYMENT_RECEIVED',
  SIGN_IN_ALERT: 'SIGN_IN_ALERT',
  BOOKING_RECEIPT: 'BOOKING_RECEIPT',
  SUBMISSION_CONFIRMATION: 'SUBMISSION_CONFIRMATION',
  STAFF_SUBMISSION_ALERT: 'STAFF_SUBMISSION_ALERT',
  ACCOUNT_WELCOME: 'ACCOUNT_WELCOME',
  SIGNIN_LINK: 'SIGNIN_LINK',
  EMAIL_VERIFICATION: 'EMAIL_VERIFICATION',
  PASSWORD_RESET: 'PASSWORD_RESET',
  SIGN_IN_LINK: 'SIGN_IN_LINK',
  EMAIL_CHANGE_CONFIRM: 'EMAIL_CHANGE_CONFIRM',
  EMAIL_CHANGE_REQUESTED: 'EMAIL_CHANGE_REQUESTED',
  EMAIL_CHANGE_COMPLETE: 'EMAIL_CHANGE_COMPLETE',
  // Pepper Lists buyer–seller messaging (2026-11-20, C18): "you
  // have a new message about your listing" — composed in
  // routes/pepperListsGrowth.js with an explicit subject + body.
  PEPPER_LISTS_MESSAGE: 'PEPPER_LISTS_MESSAGE',
  PHOTO_DIAGNOSIS: 'PHOTO_DIAGNOSIS',
  LINK_SEND: 'LINK_SEND',
  GIFT_CARD_ISSUED: 'GIFT_CARD_ISSUED',
  GIFT_CARD_ACTIVE: 'GIFT_CARD_ACTIVE',
  PEPPER_LISTS_ORDER_PAID: 'PEPPER_LISTS_ORDER_PAID',
  STAFF_MESSAGE: 'STAFF_MESSAGE',
  OFFICE_MESSAGE: 'OFFICE_MESSAGE',
  WINBACK_OFFER: 'WINBACK_OFFER',
};

/* ------------------------------------------------------------------ */
/* Customer reach — universal-reach rule (the Owner, 2026-11-15): from   */
/* every direct-marketing touch (email or text), a customer reaches   */
/* Top Speed Service OS in ONE click — Book, Call, or Tell Speedy.    */
/*                                                                    */
/* Emails on this platform are plain text (services/senders.js sends  */
/* text-only via Resend/SendGrid), so the "button row" is a labeled   */
/* action block: CUSTOMER_REACH_FOOTER, appended CENTRALLY in         */
/* queueNotification for customer-facing email templates only — staff */
/* alerts and internal entries never get it, and a message that       */
/* already carries it is never doubled. The footer also carries the   */
/* one-line ecosystem note (book / track / referral credits /         */
/* appliances in one place) so every email informs, not just routes.  */
/*                                                                    */
/* SMS stays short: exactly one action link per message, added at     */
/* each composer below. A message that already carries a tracking,    */
/* join, or referral link already satisfies one-click reach and is    */
/* left untouched; the ecosystem line is intentionally NOT added to   */
/* SMS (the action link is the ecosystem door, and length matters).   */
/* ------------------------------------------------------------------ */
export const REACH_LINKS = {
  home: 'https://topspeedserviceos.com',
  book: 'https://topspeedserviceos.com/book',
  speedy: 'https://topspeedserviceos.com/speedy',
  track: 'https://topspeedserviceos.com/track',
  refer: 'https://topspeedserviceos.com/refer',
  call: 'tel:+18444607038',
};

export const CUSTOMER_REACH_FOOTER =
  `\n\n— — —\n` +
  `Book a repair: ${REACH_LINKS.book}\n` +
  `Tell Speedy (our AI assistant): ${REACH_LINKS.speedy}\n` +
  `Call us: ${REACH_LINKS.call} (${PLATFORM_CONSTANTS.phoneDisplay})\n` +
  `Part of the Top Speed ecosystem — book, track your tech live, earn $25 referral credits, and manage your appliances in one place: ${REACH_LINKS.home}\n` +
  `House promo — Tops Updates: $99 diagnostic, credited in full toward your repair when you book with us. Book: https://topspeedserviceos.com/super-booking\n` +
  `— Top Speed Appliance · ${PLATFORM_CONSTANTS.slogan}`;

/** Customer-facing email templates that receive the reach footer. */
const CUSTOMER_EMAIL_TEMPLATES = new Set([
  NOTIFICATION_TEMPLATES.BOOKING_CONFIRMATION,
  NOTIFICATION_TEMPLATES.APPOINTMENT_REMINDER,
  NOTIFICATION_TEMPLATES.TECH_EN_ROUTE,
  NOTIFICATION_TEMPLATES.TRACKING_UPDATE,
  NOTIFICATION_TEMPLATES.DISPATCH_APPROVED,
  NOTIFICATION_TEMPLATES.REVIEW_REQUEST,
  NOTIFICATION_TEMPLATES.REVIEW_REMINDER,
  NOTIFICATION_TEMPLATES.REVIEW_FOLLOWUP,
  NOTIFICATION_TEMPLATES.REBOOK_REMINDER,
  NOTIFICATION_TEMPLATES.REFERRAL_CODE,
  NOTIFICATION_TEMPLATES.REFERRAL_INVITE,
  NOTIFICATION_TEMPLATES.REFERRAL_BOOKED,
  NOTIFICATION_TEMPLATES.REFERRAL_COMPLETED,
  NOTIFICATION_TEMPLATES.REFERRAL_REWARD_APPROVED,
  NOTIFICATION_TEMPLATES.REFERRAL_CREDIT_EXPIRING,
  NOTIFICATION_TEMPLATES.REFERRAL_CREDIT_EXPIRED,
  NOTIFICATION_TEMPLATES.PAYMENT_RECEIVED,
  NOTIFICATION_TEMPLATES.BOOKING_RECEIPT,
  NOTIFICATION_TEMPLATES.SUBMISSION_CONFIRMATION,
  NOTIFICATION_TEMPLATES.ACCOUNT_WELCOME,
  NOTIFICATION_TEMPLATES.EMAIL_VERIFICATION,
  NOTIFICATION_TEMPLATES.PASSWORD_RESET,
  NOTIFICATION_TEMPLATES.SIGN_IN_LINK,
  NOTIFICATION_TEMPLATES.PHOTO_DIAGNOSIS,
  NOTIFICATION_TEMPLATES.LINK_SEND,
  NOTIFICATION_TEMPLATES.GIFT_CARD_ISSUED,
  NOTIFICATION_TEMPLATES.GIFT_CARD_ACTIVE,
  NOTIFICATION_TEMPLATES.PEPPER_LISTS_ORDER_PAID,
  NOTIFICATION_TEMPLATES.PEPPER_LISTS_MESSAGE,
  // Staff-composed messages (Book OS + CRM composer, 2026-11-20) are
  // customer-facing email too: they carry the same Book / Call /
  // Tell Speedy footer as every other customer touch.
  NOTIFICATION_TEMPLATES.STAFF_MESSAGE,
  NOTIFICATION_TEMPLATES.WINBACK_OFFER,
  'SIGNIN_LINK', // composed in routes/handoff.js with a literal template name
]);

function withCustomerReachFooter(channel, template, payload) {
  if (channel !== 'email' || !CUSTOMER_EMAIL_TEMPLATES.has(template)) return payload;
  if (!payload || typeof payload.message !== 'string') return payload;
  if (payload.message.includes('Part of the Top Speed ecosystem')) return payload;
  return { ...payload, message: payload.message + CUSTOMER_REACH_FOOTER, reachFooter: true };
}

/* ------------------------------------------------------------------ */
/* Settings — staff toggles, persisted via db/notificationsRepo.       */
/* Defaults are ALL ON; the store copy is hydrated at cold start.      */
/* The one exception is whatsappEnabled: the WhatsApp channel's       */
/* OWNER flag (2026-11-20, F7) — default OFF, owner-only to change    */
/* (routes/notifications.js enforces the role), and even ON it sends  */
/* only once the Owner's Meta WhatsApp config exists in the environment. */
/* ------------------------------------------------------------------ */
export const NOTIFICATION_SETTING_DEFAULTS = {
  staffEmailAlerts: true,
  staffSmsAlerts: true,
  customerEmailConfirmations: true,
  customerSmsConfirmations: true,
  whatsappEnabled: false,
};
export const NOTIFICATION_SETTING_KEYS = Object.keys(NOTIFICATION_SETTING_DEFAULTS);

export function getNotificationSettings() {
  return { ...NOTIFICATION_SETTING_DEFAULTS, ...(store.notificationSettings || {}) };
}

/* ------------------------------------------------------------------ */
/* Outbox core                                                         */
/* ------------------------------------------------------------------ */

const pendingDrain = new Set();
let drainTimer = null;

/**
 * Hand a promise to the hosting platform so the function instance
 * stays alive until it settles. On Vercel this is waitUntil: without
 * it, the instance can freeze the moment the HTTP response returns
 * and the unref'd drain timer below never fires — the 2026-11-18
 * password-reset emails sat QUEUED forever for exactly this reason.
 * Off Vercel (local dev, drills) there is no request context and
 * waitUntil is a no-op; the call is wrapped regardless, because a
 * keep-alive failure must never break queueing — the fire-and-forget
 * timer remains the fallback delivery path.
 */
function keepAliveUntil(promise) {
  try {
    waitUntil(promise);
  } catch {
    /* no platform keep-alive available — the timer drain stands */
  }
}

/**
 * Opportunistic delivery: entries queued by THIS process get one drain
 * attempt shortly after queueing, so alerts follow submissions without
 * waiting for a staff member to press "send". Only the new entries are
 * attempted — the historical backlog is never touched implicitly; the
 * staff drain (POST /notifications/send) and the cron drain remain the
 * explicit full-queue processors.
 */
function scheduleEntryDrain(entry) {
  pendingDrain.add(entry);
  if (drainTimer) return;
  // The keeper settles only when this batch's drain has finished, so
  // registering it now (synchronously, inside the request) covers the
  // whole batching window plus delivery — the platform cannot freeze
  // the instance out from under either.
  let settleKeeper;
  const keeper = new Promise((resolve) => { settleKeeper = resolve; });
  keepAliveUntil(keeper);
  drainTimer = setTimeout(() => {
    drainTimer = null;
    const batch = [...pendingDrain];
    pendingDrain.clear();
    void drainEntries(batch).catch((error) => {
      console.error(JSON.stringify({ level: 'error', message: 'opportunistic drain failed', error: String(error?.message || error) }));
    }).finally(() => settleKeeper());
  }, 1200);
  if (typeof drainTimer.unref === 'function') drainTimer.unref();
}

export function queueNotification({ channel, template, to, payload = {}, source = null, eventKey = null, eventType = null, status = null, reason = null }) {
  if (eventKey) {
    const existing = store.notificationOutbox.find((entry) => entry.eventKey === eventKey);
    if (existing) return existing;
  }
  // Universal reach: customer-facing emails carry the shared Book /
  // Call / Tell Speedy action block + ecosystem footer (see above).
  const outPayload = withCustomerReachFooter(channel, template, payload);
  const entry = {
    id: createId(),
    channel,
    template,
    to,
    payload: outPayload,
    status: status || 'QUEUED',
    createdAt: new Date().toISOString(),
  };
  if (eventKey) entry.eventKey = eventKey;
  if (eventType) entry.eventType = eventType;
  if (reason) entry.reason = reason;
  store.notificationOutbox.push(entry);
  // Write-through so the outbox survives cold starts. Fire-and-forget:
  // the in-memory push above is what this response is built from.
  void persistNotification(entry).catch((error) => {
    console.error(JSON.stringify({ level: 'error', message: 'notification persist failed', error: String(error?.message || error) }));
  });
  appendEvent('NOTIFICATION_QUEUED', {
    source,
    entityType: 'NOTIFICATION',
    entityId: entry.id,
    details: { channel, template, to },
  });
  // Management reporting (2026-11-14): internal notices ARE management
  // events (dispatch matched/approved, commercial work orders). They
  // emit exactly one department report, deduped on the outbox eventKey
  // when one exists, else on template + booking.
  if (channel === 'internal' && DEPARTMENT_FOR_INTERNAL_TEMPLATE[template]) {
    emitReport({
      department: DEPARTMENT_FOR_INTERNAL_TEMPLATE[template],
      type: template,
      title: payload?.message ? String(payload.message).slice(0, 300) : template,
      detail: { ...(payload || {}) },
      source,
      reference: payload?.referenceCode || payload?.workOrderReference || null,
      eventKey: eventKey || `internal:${template}:${payload?.bookingId || entry.id}`,
    });
  }
  if ((channel === 'email' || channel === 'sms' || channel === 'push' || channel === 'whatsapp') && entry.status === 'QUEUED') {
    scheduleEntryDrain(entry);
  }
  return entry;
}

/** The WhatsApp owner flag — the ONLY gate the fan-out consults. */
export function whatsappEnabled() {
  return getNotificationSettings().whatsappEnabled === true;
}

/** A notification that cannot be attempted, recorded honestly as GATED. */
function queueGated({ channel, template, to, payload, source, eventKey, eventType, reason }) {
  return queueNotification({ channel, template, to, payload, source, eventKey, eventType, status: 'GATED', reason });
}

function customerChannels(booking) {
  const channels = [];
  if (booking.customer?.phone) channels.push({ channel: 'sms', to: booking.customer.phone });
  if (booking.customer?.email) channels.push({ channel: 'email', to: booking.customer.email });
  return channels;
}

/**
 * Web Push fan-out (2026-11-20, approved recommendation B1): the
 * third channel of this same outbox. For a booking lifecycle event,
 * queue one channel:'push' entry per ACTIVE push subscription of the
 * booking's account, carrying the notification title/body the device
 * will show. Delivery runs through the ordinary drain
 * (services/senders.js → services/pushNotifications.js).
 *
 * Honest no-ops: no linked account on the booking (guest checkout
 * without an account), no subscriptions, or push not configured
 * (VAPID unset) → nothing is queued. The lifecycle callers' email/SMS
 * entries are never affected by anything push does — this helper is
 * wrapped so a push-side failure cannot break the booking flow.
 */
const digits10 = (value) => String(value || '').replace(/\D/g, '').slice(-10);

/**
 * Which account does this booking belong to? The same linkage the
 * rest of the platform agrees on (routes/bookings.js
 * bookingBelongsToUser): the customer record's userId when linked,
 * else the account whose email or phone matches the booking's
 * contact details. Synchronous over the store first; the database
 * fallback below covers cold instances where the account record has
 * not been mirrored into this process.
 */
function resolveBookingUserIdSync(booking) {
  const customer = booking.customer || {};
  if (customer.userId) return customer.userId;
  const linked = booking.customerId ? store.customers.get(booking.customerId) : null;
  if (linked?.userId) return linked.userId;
  const email = String(customer.email || '').toLowerCase();
  const phone = digits10(customer.phone || booking.phone || '');
  if (email) {
    for (const user of store.users.values()) {
      if (String(user.email || '').toLowerCase() === email) return user.id;
    }
  }
  if (phone) {
    for (const user of store.users.values()) {
      if (digits10(user.phone || '') === phone) return user.id;
    }
  }
  for (const record of store.customers.values()) {
    if (!record.userId) continue;
    if (email && String(record.email || '').toLowerCase() === email) return record.userId;
    if (phone && digits10(record.phone || '') === phone) return record.userId;
  }
  return null;
}

async function resolveBookingUserIdDb(booking) {
  const customer = booking.customer || {};
  const email = String(customer.email || '').toLowerCase();
  const phone = digits10(customer.phone || booking.phone || '');
  if (email) {
    const user = await db().user.findFirst({ where: { email } });
    if (user) return user.id;
    const linked = await db().customer.findFirst({ where: { email, userId: { not: null } } });
    if (linked) return linked.userId;
  }
  if (phone) {
    const candidates = await db().customer.findMany({ where: { userId: { not: null } }, take: 500 });
    const match = candidates.find((record) => digits10(record.phone || '') === phone);
    if (match) return match.userId;
  }
  return null;
}

function queuePushesForUser(booking, userId, { template, title, body, source = null, eventKeyBase }) {
  const subscriptions = activeSubscriptionsForUser(userId);
  if (!subscriptions.length) return [];
  const referenceCode = booking.referenceCode || null;
  return subscriptions.map((subscription) =>
    queueNotification({
      channel: 'push',
      template,
      to: subscription.endpoint,
      source,
      eventKey: `${eventKeyBase}:push:${subscription.id}`,
      eventType: 'BOOKING',
      payload: {
        bookingId: booking.id,
        referenceCode,
        customerName: booking.customer?.name,
        title,
        body,
        url: `/app?view=track&ref=${encodeURIComponent(referenceCode || '')}`,
        tag: referenceCode || booking.id,
        subscriptionId: subscription.id,
        userId,
      },
    }),
  );
}

export function queueBookingPushes(booking, { template, title, body, source = null, eventKeyBase }) {
  try {
    if (!pushAvailable()) return [];
    const options = { template, title, body, source, eventKeyBase };
    const userId = resolveBookingUserIdSync(booking);
    if (userId) return queuePushesForUser(booking, userId, options);
    if (DATABASE_ENABLED) {
      // Cold-instance path: resolve against the database and queue
      // when the account is found. Fire-and-forget by design — the
      // booking response never waits on push bookkeeping.
      void resolveBookingUserIdDb(booking)
        .then((dbUserId) => {
          if (dbUserId) queuePushesForUser(booking, dbUserId, options);
        })
        .catch((error) => {
          console.error(JSON.stringify({ level: 'error', message: 'booking push account resolution failed (booking flow unaffected)', error: String(error?.message || error) }));
        });
    }
    return [];
  } catch (error) {
    console.error(JSON.stringify({ level: 'error', message: 'booking push queue failed (booking flow unaffected)', error: String(error?.message || error) }));
    return [];
  }
}

/* ------------------------------------------------------------------ */
/* Staff alerts — real email + SMS to the business, per submission.    */
/* ------------------------------------------------------------------ */

export const STAFF_ALERT_EMAIL = 'service@topspeedappliance.net';
export const STAFF_ALERT_PHONE = '+19549317997'; // the owner's cell — pinned on purpose: staff alerts must keep landing on the owner's own phone even though the public platform number (PLATFORM_CONSTANTS.phone) is now the toll-free line, which forwards to this same cell

/* ------------------------------------------------------------------ */
/* Rule 1 deep links (2026-11-23): a staff alert email's "Review it   */
/* here" link lands on the record the alert announces — never a bare  */
/* console home. Each receiving console honors its parameter on load  */
/* (opens, highlights or scrolls to the record). Kinds whose record   */
/* has no per-record console view — provider applications and PM      */
/* leads (their /intake list endpoints have no console consumer),     */
/* advertiser and agency intakes, account registrations, and PM      */
/* batch requests (the alert's reference is the batch, not any one    */
/* unit's record) — link to the alert's management-report twin in     */
/* the Manager feed, whose detail view carries the full recorded      */
/* detail for that exact event.                                       */
/* ------------------------------------------------------------------ */
const STAFF_LINK_CRM_LEAD_KINDS = new Set([
  'SERVICE_REQUEST',
  'COMMERCIAL_ACCOUNT_REQUEST',
  'COMMERCIAL_WORK_ORDER',
  'PM_WALKTHROUGH_REQUEST',
  'PEPPER_LISTS_SCAN',
  'PEPPER_LISTS_LIVE_VIDEO',
]);
const STAFF_LINK_REPORT_KINDS = new Set([
  'PROVIDER_APPLICATION',
  'PM_LEAD',
  'ADVERTISER_CONTACT',
  'MARKETING_AGENCY_INTAKE',
  'ACCOUNT_REGISTRATION',
  'PM_SERVICE_REQUEST',
]);

export function staffAlertConsoleLink({ kind, reference, consolePath = '/portal', reportId = null, submission = false }) {
  const ref = reference != null && reference !== '' ? encodeURIComponent(String(reference)) : null;
  if (ref) {
    if (kind === 'BOOKING' || kind === 'TERMINAL_PAYMENT') return `/book-os?booking=${ref}`;
    if (kind === 'AFTER_HOURS_MESSAGE' || kind === 'PEPPER_LISTS_SELL') return `/book-os?intake=${ref}`;
    if (kind === 'VIDEO_REQUEST') return `/book-os?video=${ref}`;
    if (kind === 'REFERRAL_REWARD' || kind === 'REFERRAL_REWARD_REJECTED') return `/book-os?ref=${ref}`;
    if (kind === 'VOICEMAIL') return `/notifications?ref=${ref}`;
    if (kind === 'JOB_APPLICATION') return `/jobs-os?application=${ref}`;
    if (kind === 'COCOCANE_ORDER' || kind === 'COCOCANE_WHOLESALE') return `/cococane-express?order=${ref}`;
    if (STAFF_LINK_CRM_LEAD_KINDS.has(kind)) return `/crm?ref=${ref}`;
  }
  if (reportId && (STAFF_LINK_REPORT_KINDS.has(kind) || !ref)) {
    return `/manager?report=${encodeURIComponent(String(reportId))}`;
  }
  // Any other submission kind is a connection record (the public
  // intake accepts free-form types); every connection record is
  // listed, with its reference, in the Book OS intake panel.
  if (submission && ref) return `/book-os?intake=${ref}`;
  if (reportId) return `/manager?report=${encodeURIComponent(String(reportId))}`;
  return consolePath;
}

/**
 * Alert the business about a submission. Respects the staff toggles:
 * when a channel is off, a GATED (SETTING_DISABLED) entry is recorded
 * instead so the console shows what was suppressed and why.
 */
export function notifyStaffAlert({ kind, kindLabel, reference, submitterName = null, city = null, lines = [], consolePath = '/portal', source = null, eventKeyBase = null, reportDetail = null, reportTitle = null, submission = false }) {
  const settings = getNotificationSettings();
  const label = kindLabel || kind;
  const keyBase = eventKeyBase || `submission:${reference || kind}`;
  // Management reporting (2026-11-14): this staff alert is the central
  // choke point — EVERY event that alerts staff emits exactly ONE
  // department report here, routed by kind, carrying the exact facts
  // staff were told (plus any structured reportDetail the caller had).
  // Deduped on the same keyBase as the alert entries themselves.
  // The report is emitted FIRST (2026-11-23) so report-linked alert
  // emails can carry its id; emitReport never throws and dedupes on
  // the event key, so a re-fired event reuses the first report and
  // the link lands on the same record either way.
  const report = emitReport({
    department: DEPARTMENT_FOR_STAFF_KIND[kind] || undefined,
    type: kind,
    title: reportTitle || `New ${label}${reference ? ` — ${reference}` : ''}`,
    detail: {
      kind,
      reference: reference || null,
      submitterName: submitterName || null,
      city: city || null,
      lines: (lines || []).filter(Boolean),
      ...(reportDetail || {}),
    },
    source,
    reference: reference || null,
    eventKey: `${keyBase}:report`,
  });
  const consoleLink = staffAlertConsoleLink({ kind, reference, consolePath, reportId: report?.id || null, submission });
  const emailBody =
    `New ${label} submission on the Top Speed platform.\n` +
    `Reference: ${reference || '(none)'}\n` +
    (submitterName ? `From: ${submitterName}\n` : '') +
    (city ? `City: ${city}\n` : '') +
    lines.map((line) => `${line}\n`).join('') +
    `Review it here: https://topspeedserviceos.com${consoleLink}\n` +
    `— Top Speed Service OS notifications`;
  const smsBody =
    `Top Speed alert: new ${label} ${reference || ''}`.trimEnd() +
    (submitterName ? ` — ${submitterName}` : '') +
    (city ? `, ${city}` : '') +
    '. Details in the console.';
  const entries = [];
  const emailPayload = { kind, reference: reference || null, message: emailBody, subject: `New ${label} — ${reference || 'submission'}` };
  if (settings.staffEmailAlerts) {
    entries.push(queueNotification({ channel: 'email', template: NOTIFICATION_TEMPLATES.STAFF_SUBMISSION_ALERT, to: STAFF_ALERT_EMAIL, payload: emailPayload, source, eventKey: `${keyBase}:staff:email`, eventType: 'SUBMISSION' }));
  } else {
    entries.push(queueGated({ channel: 'email', template: NOTIFICATION_TEMPLATES.STAFF_SUBMISSION_ALERT, to: STAFF_ALERT_EMAIL, payload: emailPayload, source, eventKey: `${keyBase}:staff:email`, eventType: 'SUBMISSION', reason: 'SETTING_DISABLED' }));
  }
  const smsPayload = { kind, reference: reference || null, message: smsBody };
  if (settings.staffSmsAlerts) {
    entries.push(queueNotification({ channel: 'sms', template: NOTIFICATION_TEMPLATES.STAFF_SUBMISSION_ALERT, to: STAFF_ALERT_PHONE, payload: smsPayload, source, eventKey: `${keyBase}:staff:sms`, eventType: 'SUBMISSION' }));
  } else {
    entries.push(queueGated({ channel: 'sms', template: NOTIFICATION_TEMPLATES.STAFF_SUBMISSION_ALERT, to: STAFF_ALERT_PHONE, payload: smsPayload, source, eventKey: `${keyBase}:staff:sms`, eventType: 'SUBMISSION', reason: 'SETTING_DISABLED' }));
  }
  return entries;
}

/* ------------------------------------------------------------------ */
/* Submission confirmations — every public intake, one event API.      */
/* ------------------------------------------------------------------ */

/**
 * How each submission type is presented to the person who sent it.
 * Copy is written from the type alone — never from invented facts.
 */
export const SUBMISSION_TYPES = {
  PEPPER_LISTS_SELL: {
    label: 'Pepper Lists listing',
    next: 'Pepper posts your confirmed listing to Facebook Marketplace and sends you the live link.',
    consolePath: '/crm',
  },
  SERVICE_REQUEST: {
    label: 'service request',
    next: 'A Service Setter will review your request and reach out to confirm your appointment window.',
    consolePath: '/crm',
  },
  PROVIDER_APPLICATION: {
    label: 'provider application',
    next: 'Our network team reviews every application and will contact you about the next steps to join the Top Speed network.',
    consolePath: '/crm',
  },
  COMMERCIAL_ACCOUNT_REQUEST: {
    label: 'commercial account request',
    next: 'Our commercial team will contact you to set up your Appliance Pro Commercial account.',
    consolePath: '/crm',
  },
  COMMERCIAL_WORK_ORDER: {
    label: 'commercial work order',
    next: 'Your work order is in the Service Setters queue; we will update you as it is scheduled.',
    consolePath: '/crm',
  },
  PM_WALKTHROUGH_REQUEST: {
    label: 'property walkthrough request',
    next: 'Our property team will contact you to schedule the walkthrough.',
    consolePath: '/crm',
  },
  PM_LEAD: {
    label: 'property manager inquiry',
    next: 'Our property team will contact you to talk through your portfolio and how Top Speed can help.',
    consolePath: '/crm',
  },
  PM_SERVICE_REQUEST: {
    label: 'property service request batch',
    next: 'Your requests are with the Service Setters. Each unit problem carries its own reference, and we will update you as they are scheduled.',
    consolePath: '/crm',
  },
  ADVERTISER_CONTACT: {
    label: 'advertiser inquiry',
    next: 'Our advertising team will reach out shortly about placements on the Top Speed network.',
    consolePath: '/crm',
  },
  MARKETING_AGENCY_INTAKE: {
    label: 'marketing agency intake',
    next: 'The Top Speed Marketing OS agency team will review your intake and reach out.',
    consolePath: '/crm',
  },
  VIDEO_REQUEST: {
    label: 'Speedy Live Video request',
    next: 'Service Setters will arrange your video consultation and text you the join link when the room is ready.',
    consolePath: '/book-os',
  },
  ACCOUNT_REGISTRATION: {
    label: 'account registration',
    next: 'Your account is ready — sign in any time to book service, track your technician, and manage your appliances.',
    consolePath: '/portal',
  },
};

function submissionPresentation(kind) {
  return SUBMISSION_TYPES[kind] || {
    label: 'submission',
    next: 'We have your submission and the team will follow up.',
    consolePath: '/crm',
  };
}

/**
 * The single event entry point for submissions. Fans out to:
 *  - customer confirmation email + SMS (when the contact details were
 *    provided; a GATED/NO_RECIPIENT entry is recorded when they were
 *    not, so staff can see the gap),
 *  - staff alerts (email + SMS to the business) via notifyStaffAlert.
 *
 * `lines` are extra recorded facts (service, property, unit count…)
 * rendered verbatim into the confirmation — pass only real data.
 */
export function notifySubmission({ kind, reference, submitter = {}, lines = [], source = null, consolePath = null }) {
  const presentation = submissionPresentation(kind);
  const label = presentation.label;
  const path = consolePath || presentation.consolePath;
  const keyBase = `submission:${reference || `${kind}:${submitter.phone || submitter.email || 'unknown'}`}`;
  // UUIDs key the event but never print in customer copy.
  const displayRef = reference && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(reference) ? reference : null;
  const settings = getNotificationSettings();
  const entries = [];

  const detailLines = (lines || []).filter(Boolean);
  const emailBody =
    `Hi ${submitter.name || 'there'},\n\n` +
    `Thank you — Top Speed Appliance received your ${label}.\n` +
    `Your reference: ${displayRef || 'on file'}\n` +
    (detailLines.length ? `\n${detailLines.join('\n')}\n` : '') +
    `\nWhat happens next: ${presentation.next}\n` +
    `Questions? Call ${PLATFORM_CONSTANTS.phoneDisplay}.\n\n` +
    `— Top Speed Appliance · ${PLATFORM_CONSTANTS.slogan}`;
  const smsBody =
    `Top Speed Appliance: we received your ${label} — ref ${displayRef || 'on file'}. ${presentation.next} ` +
    `Questions? Call ${PLATFORM_CONSTANTS.phoneDisplay}. Ask Speedy any time: ${REACH_LINKS.speedy}`;

  const emailPayload = {
    kind,
    reference: reference || null,
    customerName: submitter.name || null,
    message: emailBody,
    subject: displayRef ? `We received your ${label} — ref ${displayRef}` : `We received your ${label}`,
  };
  if (submitter.email) {
    if (settings.customerEmailConfirmations) {
      entries.push(queueNotification({ channel: 'email', template: NOTIFICATION_TEMPLATES.SUBMISSION_CONFIRMATION, to: submitter.email, payload: emailPayload, source, eventKey: `${keyBase}:customer:email`, eventType: 'SUBMISSION' }));
    } else {
      entries.push(queueGated({ channel: 'email', template: NOTIFICATION_TEMPLATES.SUBMISSION_CONFIRMATION, to: submitter.email, payload: emailPayload, source, eventKey: `${keyBase}:customer:email`, eventType: 'SUBMISSION', reason: 'SETTING_DISABLED' }));
    }
  } else {
    entries.push(queueGated({ channel: 'email', template: NOTIFICATION_TEMPLATES.SUBMISSION_CONFIRMATION, to: '(no email on file)', payload: emailPayload, source, eventKey: `${keyBase}:customer:email`, eventType: 'SUBMISSION', reason: 'NO_RECIPIENT' }));
  }

  const smsPayload = { kind, reference: reference || null, customerName: submitter.name || null, message: smsBody };
  if (submitter.phone) {
    if (settings.customerSmsConfirmations) {
      entries.push(queueNotification({ channel: 'sms', template: NOTIFICATION_TEMPLATES.SUBMISSION_CONFIRMATION, to: submitter.phone, payload: smsPayload, source, eventKey: `${keyBase}:customer:sms`, eventType: 'SUBMISSION' }));
    } else {
      entries.push(queueGated({ channel: 'sms', template: NOTIFICATION_TEMPLATES.SUBMISSION_CONFIRMATION, to: submitter.phone, payload: smsPayload, source, eventKey: `${keyBase}:customer:sms`, eventType: 'SUBMISSION', reason: 'SETTING_DISABLED' }));
    }
  } else {
    entries.push(queueGated({ channel: 'sms', template: NOTIFICATION_TEMPLATES.SUBMISSION_CONFIRMATION, to: '(no phone on file)', payload: smsPayload, source, eventKey: `${keyBase}:customer:sms`, eventType: 'SUBMISSION', reason: 'NO_RECIPIENT' }));
  }

  entries.push(...notifyStaffAlert({
    kind,
    kindLabel: label,
    reference,
    submitterName: submitter.name || null,
    lines: [
      ...(submitter.phone ? [`Phone: ${submitter.phone}`] : []),
      ...(submitter.email ? [`Email: ${submitter.email}`] : []),
      ...detailLines,
    ],
    consolePath: path,
    source,
    eventKeyBase: keyBase,
    submission: true,
    reportDetail: {
      submitter: { name: submitter.name || null, phone: submitter.phone || null, email: submitter.email || null },
    },
  }));
  return entries;
}

/** Welcome message for a newly registered account (+ staff alert). */
export function notifyAccountCreated(user, source = null) {
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || null;
  const entries = [];
  if (user.email) {
    const settings = getNotificationSettings();
    const payload = {
      userId: user.id,
      customerName: name,
      message:
        `Hi ${name ? name.split(' ')[0] : 'there'},\n\n` +
        `Welcome to Top Speed Appliance — your account is ready. Sign in any time to book service, ` +
        `track your technician live, and keep your appliances and service history in one place.\n` +
        `Questions? Call ${PLATFORM_CONSTANTS.phoneDisplay}.\n\n` +
        `— Top Speed Appliance · ${PLATFORM_CONSTANTS.slogan}`,
      subject: 'Welcome to Top Speed Appliance',
    };
    if (settings.customerEmailConfirmations) {
      entries.push(queueNotification({ channel: 'email', template: NOTIFICATION_TEMPLATES.ACCOUNT_WELCOME, to: user.email, payload, source, eventKey: `account:${user.id}:welcome:email`, eventType: 'ACCOUNT' }));
    } else {
      entries.push(queueGated({ channel: 'email', template: NOTIFICATION_TEMPLATES.ACCOUNT_WELCOME, to: user.email, payload, source, eventKey: `account:${user.id}:welcome:email`, eventType: 'ACCOUNT', reason: 'SETTING_DISABLED' }));
    }
  }
  entries.push(...notifyStaffAlert({
    kind: 'ACCOUNT_REGISTRATION',
    kindLabel: 'account registration',
    reference: user.email,
    submitterName: name,
    lines: [`Email: ${user.email}`, ...(user.phone ? [`Phone: ${user.phone}`] : []), `Role: ${(user.roles || []).join(', ') || 'CUSTOMER'}`],
    consolePath: '/portal',
    source,
    eventKeyBase: `account:${user.id}`,
    reportDetail: {
      email: user.email || null,
      phone: user.phone || null,
      roles: user.roles || [],
      signupSource: user.signupSource || null,
      signupOfferSlug: user.signupOfferSlug || null,
      signupAudience: user.signupAudience || null,
    },
  }));
  return entries;
}

/**
 * The email-verification message for a new (or re-sent) account
 * verification link. The link carries the one-time token; the outbox
 * entry is the record of the send and its payload is composed only
 * from the account's own data. eventKey is unique per issuance (the
 * token record id), so a resend is its own entry while the register
 * hook stays idempotent per token.
 */
export function notifyEmailVerification(user, { tokenId, verifyUrl, expiresAt }, source = null) {
  const entries = [];
  if (!user?.email) return entries;
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || null;
  const settings = getNotificationSettings();
  const payload = {
    userId: user.id,
    customerName: name,
    verifyUrl,
    message:
      `Hi ${name ? name.split(' ')[0] : 'there'},\n\n` +
      `Welcome to Top Speed Appliance — one quick step to verify this email address for your account:\n\n` +
      `${verifyUrl}\n\n` +
      `The link works once and expires in 24 hours. Verifying confirms that booking confirmations, ` +
      `tracking updates and receipts reach you. Your account already works — you can book and sign in ` +
      `before verifying; this just confirms the address.\n` +
      `If you did not create a Top Speed account, you can ignore this email.\n\n` +
      `Questions? Call ${PLATFORM_CONSTANTS.phoneDisplay}.\n\n` +
      `— Top Speed Appliance · ${PLATFORM_CONSTANTS.slogan}`,
    subject: 'Verify your Top Speed Appliance account email',
  };
  const eventKey = `account:${user.id}:email-verify:${tokenId}`;
  if (settings.customerEmailConfirmations) {
    entries.push(queueNotification({ channel: 'email', template: NOTIFICATION_TEMPLATES.EMAIL_VERIFICATION, to: user.email, payload, source, eventKey, eventType: 'ACCOUNT' }));
  } else {
    entries.push(queueGated({ channel: 'email', template: NOTIFICATION_TEMPLATES.EMAIL_VERIFICATION, to: user.email, payload, source, eventKey, eventType: 'ACCOUNT', reason: 'SETTING_DISABLED' }));
  }
  return entries;
}

/**
 * The password-reset message for a forgot-password request. The link
 * carries the one-time token; the outbox entry is the record of the
 * send and its payload is composed only from the account's own data.
 * eventKey is unique per issuance (the token record id), so each
 * request is its own entry. Copy never confirms anything beyond the
 * request itself — the endpoint that queues this answers generically
 * whether or not the account exists.
 */
export function notifyPasswordReset(user, { tokenId, resetUrl, expiresAt }, source = null) {
  const entries = [];
  if (!user?.email) return entries;
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || null;
  const settings = getNotificationSettings();
  const payload = {
    userId: user.id,
    customerName: name,
    resetUrl,
    message:
      `Hi ${name ? name.split(' ')[0] : 'there'},\n\n` +
      `We received a request to reset the password for your Top Speed Appliance account. ` +
      `Choose a new password here:\n\n` +
      `${resetUrl}\n\n` +
      `The link works once and expires in 30 minutes. If you did not request a password ` +
      `reset, you can ignore this email — your password will not change.\n\n` +
      `Questions? Call ${PLATFORM_CONSTANTS.phoneDisplay}.\n\n` +
      `— Top Speed Appliance · ${PLATFORM_CONSTANTS.slogan}`,
    subject: 'Reset your Top Speed Appliance password',
  };
  const eventKey = `account:${user.id}:password-reset:${tokenId}`;
  if (settings.customerEmailConfirmations) {
    entries.push(queueNotification({ channel: 'email', template: NOTIFICATION_TEMPLATES.PASSWORD_RESET, to: user.email, payload, source, eventKey, eventType: 'ACCOUNT' }));
  } else {
    entries.push(queueGated({ channel: 'email', template: NOTIFICATION_TEMPLATES.PASSWORD_RESET, to: user.email, payload, source, eventKey, eventType: 'ACCOUNT', reason: 'SETTING_DISABLED' }));
  }
  return entries;
}

/**
 * The email sign-in link message (2026-11-20, the Owner's approved
 * verification method). The link carries the one-time token;
 * tapping it signs the holder in — no password, no access code.
 * Mirrors notifyPasswordReset exactly: the outbox entry is the
 * record of the send, eventKey is unique per issuance (the token
 * record id), and the copy never confirms anything beyond the
 * request itself — the endpoint that queues this answers
 * generically whether or not the account exists.
 */
export function notifyEmailSignIn(user, { tokenId, signInUrl, expiresAt }, source = null) {
  const entries = [];
  if (!user?.email) return entries;
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || null;
  const settings = getNotificationSettings();
  const payload = {
    userId: user.id,
    customerName: name,
    signInUrl,
    message:
      `Hi ${name ? name.split(' ')[0] : 'there'},\n\n` +
      `Here is your one-time sign-in link for Top Speed Service OS:\n\n` +
      `${signInUrl}\n\n` +
      `Tap it and you are signed in on this device for 30 days — no password and no ` +
      `access code needed. The link works once and expires in 30 minutes, and asking ` +
      `for a new link replaces this one. If you did not request a sign-in link, you ` +
      `can ignore this email — nobody can use it without access to this inbox.\n\n` +
      `Questions? Call ${PLATFORM_CONSTANTS.phoneDisplay}.\n\n` +
      `— Top Speed Appliance · ${PLATFORM_CONSTANTS.slogan}`,
    subject: 'Sign in to Top Speed Service OS',
  };
  const eventKey = `account:${user.id}:email-sign-in:${tokenId}`;
  if (settings.customerEmailConfirmations) {
    entries.push(queueNotification({ channel: 'email', template: NOTIFICATION_TEMPLATES.SIGN_IN_LINK, to: user.email, payload, source, eventKey, eventType: 'ACCOUNT' }));
  } else {
    entries.push(queueGated({ channel: 'email', template: NOTIFICATION_TEMPLATES.SIGN_IN_LINK, to: user.email, payload, source, eventKey, eventType: 'ACCOUNT', reason: 'SETTING_DISABLED' }));
  }
  return entries;
}

/**
 * Username (email) change — the confirmation email to the NEW
 * address (2026-11-20). The link carries the one-time token; tapping
 * it proves the holder controls the new inbox and completes the
 * change. Sent by services/emailChange.js, which drains this batch
 * awaited inside the request lifecycle (the password-reset lesson:
 * an opportunistic drain can die with the response on serverless).
 * eventKey is unique per issuance (the token record id).
 */
export function notifyEmailChangeConfirm(user, { tokenId, newEmail, confirmUrl, expiresAt }, source = null) {
  const entries = [];
  if (!user?.id || !newEmail) return entries;
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || null;
  const settings = getNotificationSettings();
  const payload = {
    userId: user.id,
    customerName: name,
    confirmUrl,
    newEmail,
    message:
      `Hi ${name ? name.split(' ')[0] : 'there'},\n\n` +
      `You asked to make this email address the username for your Top Speed Appliance account. ` +
      `Confirm the change here:\n\n` +
      `${confirmUrl}\n\n` +
      `The link works once and expires in 30 minutes. After you tap it, sign in with this ` +
      `email address — your old one will no longer sign you in. If you did not request this ` +
      `change, you can ignore this email — nothing will change.\n\n` +
      `Questions? Call ${PLATFORM_CONSTANTS.phoneDisplay}.\n\n` +
      `— Top Speed Appliance · ${PLATFORM_CONSTANTS.slogan}`,
    subject: 'Confirm your new Top Speed Appliance username',
  };
  const eventKey = `account:${user.id}:email-change-confirm:${tokenId}`;
  if (settings.customerEmailConfirmations) {
    entries.push(queueNotification({ channel: 'email', template: NOTIFICATION_TEMPLATES.EMAIL_CHANGE_CONFIRM, to: newEmail, payload, source, eventKey, eventType: 'ACCOUNT' }));
  } else {
    entries.push(queueGated({ channel: 'email', template: NOTIFICATION_TEMPLATES.EMAIL_CHANGE_CONFIRM, to: newEmail, payload, source, eventKey, eventType: 'ACCOUNT', reason: 'SETTING_DISABLED' }));
  }
  return entries;
}

/**
 * Username (email) change — the security notice to the OLD address
 * (2026-11-20), queued alongside the confirmation email. The holder
 * learns immediately that a change away from this address was
 * requested, with the support path if it was not them. Carries no
 * token and no link that changes anything.
 */
export function notifyEmailChangeRequested(user, { tokenId, newEmail }, source = null) {
  const entries = [];
  if (!user?.email || !newEmail) return entries;
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || null;
  const settings = getNotificationSettings();
  const payload = {
    userId: user.id,
    customerName: name,
    newEmail,
    message:
      `Hi ${name ? name.split(' ')[0] : 'there'},\n\n` +
      `A request was made to change the username (email) on your Top Speed Appliance account ` +
      `from this address to ${newEmail}. The change only takes effect when the confirmation ` +
      `link sent to the new address is tapped, and that link expires in 30 minutes.\n\n` +
      `If this was you, no action is needed here. If it was NOT you, your account password ` +
      `may have been used by someone else — change your password right away and call us at ` +
      `${PLATFORM_CONSTANTS.phoneDisplay}.\n\n` +
      `— Top Speed Appliance · ${PLATFORM_CONSTANTS.slogan}`,
    subject: 'A username change was requested for your Top Speed Appliance account',
  };
  const eventKey = `account:${user.id}:email-change-requested:${tokenId}`;
  if (settings.customerEmailConfirmations) {
    entries.push(queueNotification({ channel: 'email', template: NOTIFICATION_TEMPLATES.EMAIL_CHANGE_REQUESTED, to: user.email, payload, source, eventKey, eventType: 'ACCOUNT' }));
  } else {
    entries.push(queueGated({ channel: 'email', template: NOTIFICATION_TEMPLATES.EMAIL_CHANGE_REQUESTED, to: user.email, payload, source, eventKey, eventType: 'ACCOUNT', reason: 'SETTING_DISABLED' }));
  }
  return entries;
}

/**
 * Username (email) change — completion notices (2026-11-20): one to
 * the OLD address (this address no longer signs you in) and one to
 * the NEW address (this is now your username), queued after the swap
 * lands in services/emailChange.js. Neither carries a token.
 */
export function notifyEmailChangeComplete(user, { tokenId, oldEmail, newEmail }, source = null) {
  const entries = [];
  if (!user?.id || !oldEmail || !newEmail) return entries;
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || null;
  const settings = getNotificationSettings();
  const first = name ? name.split(' ')[0] : 'there';
  const base = { userId: user.id, customerName: name, oldEmail, newEmail };
  const oldPayload = {
    ...base,
    message:
      `Hi ${first},\n\n` +
      `The username (email) on your Top Speed Appliance account was changed from this address ` +
      `to ${newEmail}. This address no longer signs you in — use ${newEmail} from now on.\n\n` +
      `If you did not make this change, call us right away at ${PLATFORM_CONSTANTS.phoneDisplay}.\n\n` +
      `— Top Speed Appliance · ${PLATFORM_CONSTANTS.slogan}`,
    subject: 'Your Top Speed Appliance username was changed',
  };
  const newPayload = {
    ...base,
    message:
      `Hi ${first},\n\n` +
      `Your Top Speed Appliance username is now this email address (${newEmail}). Sign in with ` +
      `it from now on — your password and everything on your account are unchanged.\n\n` +
      `Questions? Call ${PLATFORM_CONSTANTS.phoneDisplay}.\n\n` +
      `— Top Speed Appliance · ${PLATFORM_CONSTANTS.slogan}`,
    subject: 'Your Top Speed Appliance username is now this address',
  };
  const oldKey = `account:${user.id}:email-change-complete:old:${tokenId}`;
  const newKey = `account:${user.id}:email-change-complete:new:${tokenId}`;
  if (settings.customerEmailConfirmations) {
    entries.push(queueNotification({ channel: 'email', template: NOTIFICATION_TEMPLATES.EMAIL_CHANGE_COMPLETE, to: oldEmail, payload: oldPayload, source, eventKey: oldKey, eventType: 'ACCOUNT' }));
    entries.push(queueNotification({ channel: 'email', template: NOTIFICATION_TEMPLATES.EMAIL_CHANGE_COMPLETE, to: newEmail, payload: newPayload, source, eventKey: newKey, eventType: 'ACCOUNT' }));
  } else {
    entries.push(queueGated({ channel: 'email', template: NOTIFICATION_TEMPLATES.EMAIL_CHANGE_COMPLETE, to: oldEmail, payload: oldPayload, source, eventKey: oldKey, eventType: 'ACCOUNT', reason: 'SETTING_DISABLED' }));
    entries.push(queueGated({ channel: 'email', template: NOTIFICATION_TEMPLATES.EMAIL_CHANGE_COMPLETE, to: newEmail, payload: newPayload, source, eventKey: newKey, eventType: 'ACCOUNT', reason: 'SETTING_DISABLED' }));
  }
  return entries;
}

/**
 * Photo diagnosis fan-out (Speedy photo requests & diagnostics).
 *
 * Fired after every successful POST /speedy/diagnose:
 *  - customer copy of their diagnosis result — email carries the full
 *    rendered read; SMS carries the short summary — on whichever
 *    channels the request provided contact details for. When a channel
 *    has no recipient, an honest GATED/NO_RECIPIENT entry is recorded
 *    (exactly like submissions), so the gap is visible, never silent.
 *  - staff alert (email + SMS to the business) with the diagnosis
 *    essentials and the booking linkage: the reference of the booking
 *    the diagnosis is attached to, or "not linked" when it is not.
 *
 * Copy is composed ONLY from the recorded diagnosis output — the
 * structured read Speedy returned (appliance, findings, likely
 * causes, safety flag) and the rendered reply verbatim for email.
 */
export function notifyPhotoDiagnosis({ submitter = {}, diagnosis = null, reply = null, note = null, bookingReference = null, source = null }) {
  const settings = getNotificationSettings();
  const entries = [];
  const keyBase = `photo-diagnosis:${createId()}`;
  const appliance = diagnosis?.appliance || 'appliance (photo read)';
  const findings = (diagnosis?.visible_findings || []).filter(Boolean);
  const causes = (diagnosis?.likely_causes || []).filter(Boolean);
  const safetyCritical = Boolean(diagnosis?.safety_critical);
  const safetyActions = (diagnosis?.safety_actions || []).filter(Boolean);

  // RULE 1: when the diagnosis is attached to a booking, its track
  // link is that booking's own dedicated /track?t= page.
  const linkedBooking = bookingReference
    ? [...store.bookings.values()].find((b) => b.referenceCode === bookingReference) || null
    : null;
  const diagTrackLink = linkedBooking ? trackLinkForBooking(linkedBooking, 'PHOTO_DIAGNOSIS') : REACH_LINKS.track;
  const summaryLines = [
    `Appliance: ${appliance}`,
    ...(findings.length ? [`Visible findings: ${findings.slice(0, 4).join('; ')}`] : []),
    ...(causes.length ? [`Most likely causes: ${causes.slice(0, 3).join('; ')}`] : []),
    ...(safetyCritical ? ['SAFETY-CRITICAL: flagged for a human professional'] : []),
    ...(bookingReference ? [`Booking: ${bookingReference}`] : ['Booking: not linked yet']),
  ];

  const emailBody =
    `Hi ${submitter.name || 'there'},\n\n` +
    `Here is the photo diagnosis Speedy gave you, kept for your records:\n\n` +
    `${reply || summaryLines.join('\n')}\n\n` +
    (bookingReference
      ? `This diagnosis is attached to your booking ${bookingReference}.\n`
      : `Want a technician to confirm it in person? The $99 diagnostic visit is credited toward your repair — book any time at topspeedserviceos.com/book or just reply to Speedy.\n`) +
    `\nQuestions? Call ${PLATFORM_CONSTANTS.phoneDisplay}.\n\n` +
    `— Top Speed Appliance · ${PLATFORM_CONSTANTS.slogan}`;
  const smsBody =
    `Top Speed Appliance photo diagnosis: ${appliance}` +
    (causes.length ? ` — most likely: ${causes[0]}` : '') +
    (safetyCritical ? '. SAFETY: follow the safety steps Speedy gave you and do not use the appliance.' : '.') +
    (bookingReference ? ` Attached to booking ${bookingReference}. Track it: ${diagTrackLink}` : ' Book the $99 diagnostic (credited toward repair): topspeedserviceos.com/book') +
    ` Questions? Call ${PLATFORM_CONSTANTS.phoneDisplay}.`;

  const emailPayload = {
    kind: 'PHOTO_DIAGNOSIS',
    reference: bookingReference || null,
    customerName: submitter.name || null,
    appliance,
    safetyCritical,
    message: emailBody,
    subject: 'Your Top Speed photo diagnosis',
  };
  if (submitter.email) {
    if (settings.customerEmailConfirmations) {
      entries.push(queueNotification({ channel: 'email', template: NOTIFICATION_TEMPLATES.PHOTO_DIAGNOSIS, to: submitter.email, payload: emailPayload, source, eventKey: `${keyBase}:customer:email`, eventType: 'DIAGNOSIS' }));
    } else {
      entries.push(queueGated({ channel: 'email', template: NOTIFICATION_TEMPLATES.PHOTO_DIAGNOSIS, to: submitter.email, payload: emailPayload, source, eventKey: `${keyBase}:customer:email`, eventType: 'DIAGNOSIS', reason: 'SETTING_DISABLED' }));
    }
  } else {
    entries.push(queueGated({ channel: 'email', template: NOTIFICATION_TEMPLATES.PHOTO_DIAGNOSIS, to: '(no email on file)', payload: emailPayload, source, eventKey: `${keyBase}:customer:email`, eventType: 'DIAGNOSIS', reason: 'NO_RECIPIENT' }));
  }

  const smsPayload = { kind: 'PHOTO_DIAGNOSIS', reference: bookingReference || null, customerName: submitter.name || null, appliance, message: smsBody };
  if (submitter.phone) {
    if (settings.customerSmsConfirmations) {
      entries.push(queueNotification({ channel: 'sms', template: NOTIFICATION_TEMPLATES.PHOTO_DIAGNOSIS, to: submitter.phone, payload: smsPayload, source, eventKey: `${keyBase}:customer:sms`, eventType: 'DIAGNOSIS' }));
    } else {
      entries.push(queueGated({ channel: 'sms', template: NOTIFICATION_TEMPLATES.PHOTO_DIAGNOSIS, to: submitter.phone, payload: smsPayload, source, eventKey: `${keyBase}:customer:sms`, eventType: 'DIAGNOSIS', reason: 'SETTING_DISABLED' }));
    }
  } else {
    entries.push(queueGated({ channel: 'sms', template: NOTIFICATION_TEMPLATES.PHOTO_DIAGNOSIS, to: '(no phone on file)', payload: smsPayload, source, eventKey: `${keyBase}:customer:sms`, eventType: 'DIAGNOSIS', reason: 'NO_RECIPIENT' }));
  }

  entries.push(...notifyStaffAlert({
    kind: 'PHOTO_DIAGNOSIS',
    kindLabel: 'photo diagnosis',
    reference: bookingReference,
    submitterName: submitter.name || null,
    lines: [
      ...(submitter.phone ? [`Phone: ${submitter.phone}`] : []),
      ...(submitter.email ? [`Email: ${submitter.email}`] : []),
      ...summaryLines,
      ...(note ? [`Customer note: ${String(note).slice(0, 200)}`] : []),
    ],
    consolePath: '/book-os',
    source,
    eventKeyBase: keyBase,
  }));
  return entries;
}

/* ------------------------------------------------------------------ */
/* Booking lifecycle (existing pipeline, now with event keys).         */
/* ------------------------------------------------------------------ */

export function notifyBookingConfirmation(booking, source = null) {
  // P-110 Cleanout Vents: bookings attributed via cleanoutvents.com
  // confirm with the Cleanout phone and NO $99 diagnostic terms.
  const isCleanout = booking.attribution?.via === 'cleanoutvents.com';
  const appointment = booking.appointment?.status === 'SET' ? booking.appointment : null;
  const appointmentText = appointment
    ? ` Your appointment is ${appointment.date}, ${appointment.windowLabel || appointment.window}.`
    : '';
  // The confirmation legitimately re-sends when an appointment is set
  // or moved, so the key carries the appointment's setAt stamp; the
  // initial booking confirmation keys on the booking itself.
  const keyStamp = appointment?.setAt || 'initial';
  const trackLink = trackLinkForBooking(booking, 'BOOKING_CONFIRMATION');
  const entries = customerChannels(booking).map(({ channel, to }) =>
    queueNotification({
      channel,
      template: NOTIFICATION_TEMPLATES.BOOKING_CONFIRMATION,
      to,
      source,
      eventKey: `booking:${booking.id}:confirmation:${channel}:${keyStamp}`,
      eventType: 'BOOKING',
      payload: {
        bookingId: booking.id,
        referenceCode: booking.referenceCode || null,
        customerName: booking.customer?.name,
        appliance: booking.appliance,
        city: booking.city,
        appointment: appointment ? { date: appointment.date, window: appointment.window } : null,
        diagnosticFee: isCleanout ? null : PLATFORM_CONSTANTS.diagnosticFee,
        feeTerms: isCleanout ? null : PLATFORM_CONSTANTS.feeTerms,
        businessPhone: isCleanout ? '+19549317997' : PLATFORM_CONSTANTS.phone,
        message: isCleanout
          ? `Cleanout Vents: your ${booking.appliance} service in ${booking.city} is booked.${appointmentText} ` +
            `The team will confirm your appointment by text. Questions? Call 954-931-7997. Track your visit: ${trackLink}`
          : `Top Speed Appliance: your ${booking.appliance} service in ${booking.city} is booked.${appointmentText} ` +
            `${PLATFORM_CONSTANTS.feeTerms} Questions? Call ${PLATFORM_CONSTANTS.phoneDisplay}. Track your visit: ${trackLink}`,
      },
    }),
  );
  // Push rides the same event (third channel): same facts as the
  // email/SMS copy above, in notification title/body form.
  queueBookingPushes(booking, {
    template: NOTIFICATION_TEMPLATES.BOOKING_CONFIRMATION,
    title: 'Booking confirmed',
    body: `Your ${booking.appliance} service in ${booking.city} is booked.${appointmentText} Tap to track your visit.`,
    source,
    eventKeyBase: `booking:${booking.id}:confirmation:${keyStamp}`,
  });
  // WhatsApp (F7, 2026-11-20): a third customer channel on the same
  // event, ONLY when the owner flag is on — flag off queues nothing,
  // so the channel's absence is total until the Owner activates it. The
  // payload carries the Meta utility-template shape plus the rendered
  // text twin the console shows.
  if (whatsappEnabled() && booking.customer?.phone) {
    const wa = bookingConfirmationWhatsApp(booking);
    entries.push(queueNotification({
      channel: 'whatsapp',
      template: NOTIFICATION_TEMPLATES.BOOKING_CONFIRMATION,
      to: booking.customer.phone,
      source,
      eventKey: `booking:${booking.id}:confirmation:whatsapp:${keyStamp}`,
      eventType: 'BOOKING',
      payload: {
        bookingId: booking.id,
        referenceCode: booking.referenceCode || null,
        customerName: booking.customer?.name,
        templateName: wa.templateName,
        templateParams: wa.templateParams,
        message: wa.text,
      },
    }));
  }
  return entries;
}

/**
 * Staff alert for a new booking, fired beside the customer
 * confirmation at every booking creation path.
 */
export function notifyNewBooking(booking, source = null) {
  return notifyStaffAlert({
    kind: 'BOOKING',
    kindLabel: 'booking',
    reference: booking.referenceCode,
    submitterName: booking.customer?.name || null,
    city: booking.city || null,
    lines: [
      `Service: ${booking.appliance}${booking.issue ? ` — ${booking.issue}` : ''}`,
      ...(booking.geoCity ? [`Location-verified: ${booking.geoCity} · ${booking.geoTier}`] : []),
      ...(booking.customer?.phone ? [`Phone: ${booking.customer.phone}`] : []),
      ...(booking.preferredWindow ? [`Preferred window: ${booking.preferredWindow}`] : []),
      `Status: ${booking.status}`,
      ...(booking.attribution?.page ? [`Landing page: ${booking.attribution.page}`] : []),
      ...(booking.attribution?.via ? [`Arrived via: ${booking.attribution.via}`] : []),
      ...(booking.attribution?.utmSource
        ? [`Campaign: ${booking.attribution.utmSource}${booking.attribution.utmMedium ? ` / ${booking.attribution.utmMedium}` : ''}${booking.attribution.utmCampaign ? ` / ${booking.attribution.utmCampaign}` : ''}`]
        : []),
    ],
    consolePath: '/book-os',
    source,
    eventKeyBase: `booking:${booking.id}`,
    reportDetail: {
      bookingId: booking.id,
      customer: { name: booking.customer?.name || null, phone: booking.customer?.phone || null, email: booking.customer?.email || null },
      service: booking.appliance || null,
      issue: booking.issue || null,
      areaStatus: booking.areaStatus || null,
      preferredWindow: booking.preferredWindow || null,
      bookingStatus: booking.status || null,
      attribution: booking.attribution || null,
    },
  });
}

/**
 * Day-before reminder queued by the Book OS reminder run for every
 * booking with an appointment set on the target date.
 */
export function notifyAppointmentReminder(booking, source = null) {
  const appointment = booking.appointment || {};
  const trackLink = trackLinkForBooking(booking, 'APPOINTMENT_REMINDER');
  const entries = customerChannels(booking).map(({ channel, to }) =>
    queueNotification({
      channel,
      template: NOTIFICATION_TEMPLATES.APPOINTMENT_REMINDER,
      to,
      source,
      eventKey: `booking:${booking.id}:reminder:${channel}:${appointment.date || 'unset'}`,
      eventType: 'BOOKING',
      payload: {
        bookingId: booking.id,
        referenceCode: booking.referenceCode || null,
        customerName: booking.customer?.name,
        appliance: booking.appliance,
        city: booking.city,
        appointment: { date: appointment.date || null, window: appointment.window || null },
        businessPhone: PLATFORM_CONSTANTS.phone,
        message:
          `Top Speed Appliance reminder: your ${booking.appliance} appointment in ${booking.city} is ` +
          `${appointment.date}, ${appointment.windowLabel || appointment.window}. ` +
          `Need a different time? Call ${PLATFORM_CONSTANTS.phoneDisplay}. Track your visit: ${trackLink}`,
      },
    }),
  );
  // WhatsApp twin of the reminder (F7) — owner flag on only, same
  // event key family as the SMS/email legs.
  if (whatsappEnabled() && booking.customer?.phone) {
    const wa = appointmentReminderWhatsApp(booking);
    entries.push(queueNotification({
      channel: 'whatsapp',
      template: NOTIFICATION_TEMPLATES.APPOINTMENT_REMINDER,
      to: booking.customer.phone,
      source,
      eventKey: `booking:${booking.id}:reminder:whatsapp:${appointment.date || 'unset'}`,
      eventType: 'BOOKING',
      payload: {
        bookingId: booking.id,
        referenceCode: booking.referenceCode || null,
        customerName: booking.customer?.name,
        templateName: wa.templateName,
        templateParams: wa.templateParams,
        message: wa.text,
      },
    }));
  }
  return entries;
}

/**
 * Controlled email pipe test (APR-20261214-014): queues ONE test email
 * to the signed-in staff member's own address only — the route never
 * accepts a recipient, so this cannot be used to mail anyone else.
 * Delivery runs through the real production chain (Resend via the
 * API environment key), so SENT + providerId proves the live pipe and
 * FAILED carries the exact provider error.
 */
export function notifyEmailTest({ to, source = null }) {
  return queueNotification({
    channel: 'email',
    template: 'EMAIL_TEST',
    to,
    source,
    eventKey: `email-test:${createId()}`,
    eventType: 'EMAIL_TEST',
    payload: {
      kind: 'EMAIL_TEST',
      subject: 'Top Speed email test — notification pipe check',
      message: 'This is the controlled email test the Owner approved on 2026-12-14. If you received it, the production email pipe (Resend, verified domain) is delivering. No action needed.',
    },
  });
}

/**
 * An office reply to a customer over WhatsApp (F7, 2026-11-20) —
 * queued by the staff compose endpoint (POST
 * /notifications/whatsapp/send), which owns the flag check. The
 * entry is a free-form session text: WhatsApp delivers those only
 * inside the 24-hour window after the customer's own message, and a
 * Meta rejection lands here as FAILED with the provider's error.
 */
export function notifyWhatsAppOfficeMessage({ to, body, reference = null, source = null }) {
  return queueNotification({
    channel: 'whatsapp',
    template: NOTIFICATION_TEMPLATES.OFFICE_MESSAGE,
    to,
    source,
    eventKey: `office-whatsapp:${createId()}`,
    eventType: 'MESSAGE',
    payload: {
      kind: 'OFFICE_MESSAGE',
      reference: reference || null,
      message: body,
    },
  });
}

/**
 * Reply-able appointment reminders (2026-11-20, Wave 1 setter comms
 * D2): the day-before and morning-of reminders run by the reminder
 * sweep (services/reminders.js). Same APPOINTMENT_REMINDER template
 * as the original Book OS reminder run, but the copy asks the
 * customer to text back — "Reply C to confirm or R to reschedule" —
 * and the inbound SMS path acts on that reply (routes/twilioSms.js →
 * services/messageThreads.js). The event key carries the reminder
 * KIND, so a booking can receive its day-before AND its morning-of
 * reminder, each exactly once, and re-running the sweep never
 * duplicates either (queueNotification dedupes on the key; `created`
 * tells the caller whether this call actually queued a new entry,
 * so the thread record is appended once too). The legacy run's keys
 * (`booking:<id>:reminder:<channel>:<date>`) are untouched.
 */
export function notifyAppointmentReminderWithReply(booking, kind, source = null) {
  const appointment = booking.appointment || {};
  const trackLink = trackLinkForBooking(booking, 'APPOINTMENT_REMINDER');
  const whenText = kind === 'MORNING_OF'
    ? `today, ${appointment.date}`
    : `tomorrow, ${appointment.date}`;
  const windowText = appointment.windowLabel || appointment.window || '';
  return customerChannels(booking).map(({ channel, to }) => {
    const eventKey = `booking:${booking.id}:reminder:${kind}:${channel}:${appointment.date || 'unset'}`;
    const created = !store.notificationOutbox.some((entry) => entry.eventKey === eventKey);
    const message = channel === 'sms'
      ? `Top Speed Appliance reminder: your ${booking.appliance} appointment in ${booking.city} is ${whenText}, ${windowText}. ` +
        `Reply C to confirm or R to reschedule. Track your visit: ${trackLink}`
      : `Hi ${booking.customer?.name || 'there'},\n\n` +
        `A reminder from Top Speed Appliance: your ${booking.appliance} appointment in ${booking.city} is ${whenText}, ${windowText}.\n\n` +
        `Everything set? Just text us back C to confirm. Need a different time? Text back R and a ` +
        `Service Setter will call you to reschedule — your appointment stays as it is until you ` +
        `agree on a new time with us. You can also call ${PLATFORM_CONSTANTS.phoneDisplay}.\n\n` +
        `Track your visit: ${trackLink}\n\n` +
        `— Top Speed Appliance · ${PLATFORM_CONSTANTS.slogan}`;
    const entry = queueNotification({
      channel,
      template: NOTIFICATION_TEMPLATES.APPOINTMENT_REMINDER,
      to,
      source,
      eventKey,
      eventType: 'BOOKING',
      payload: {
        bookingId: booking.id,
        referenceCode: booking.referenceCode || null,
        customerName: booking.customer?.name,
        appliance: booking.appliance,
        city: booking.city,
        appointment: { date: appointment.date || null, window: appointment.window || null },
        reminderKind: kind,
        businessPhone: PLATFORM_CONSTANTS.phone,
        subject: kind === 'MORNING_OF'
          ? 'Reminder: your Top Speed appointment is today'
          : 'Reminder: your Top Speed appointment is tomorrow',
        message,
      },
    });
    return { channel, to, entry, created };
  });
}

/**
 * Win-back offer (2026-11-20, D6): ONE campaign message to ONE lapsed
 * customer, queued only because a Service Setter pressed send on the
 * CRM win-back tool for a segment this customer was evaluated into.
 * The segment evaluation (services/winback.js) has already excluded
 * opted-out, open-complaint, no-contact and recently-contacted
 * customers before this is ever called — this function composes and
 * queues; it never decides recipients.
 *
 * Copy discipline: the offer text is the PUBLISHED benefit string
 * from the offers catalog, verbatim — no discount or term is
 * invented here. The elapsed time is the customer's real months
 * since their last completed job. Every message carries its opt-out
 * path (SMS: reply STOP — the inbound handler records it; email:
 * call the business number and staff record it).
 *
 * Channel toggles: the customer email/SMS settings gate marketing
 * sends exactly like other customer messages — a disabled channel
 * records an honest GATED (SETTING_DISABLED) entry instead of
 * sending. The campaign eventKey makes a re-send of the same
 * campaign to the same customer a no-op.
 */
export function notifyWinbackOffer({ customer, offer, campaignId, segment, monthsSince = null, lastAppliance = null, sentBy = null, source = null }) {
  const settings = getNotificationSettings();
  const first = firstNameOf(customer?.name);
  const appliance = lastAppliance || 'appliance';
  const elapsed = monthsSince ? ` It has been about ${monthsSince} months since we serviced your ${appliance}.` : '';
  const offerLine = `${offer.title} — ${offer.benefit}`;
  const entries = [];
  const channels = [];
  if (customer?.phone) channels.push({ channel: 'sms', to: customer.phone, enabled: settings.customerSmsConfirmations });
  if (customer?.email) channels.push({ channel: 'email', to: customer.email, enabled: settings.customerEmailConfirmations });
  for (const { channel, to, enabled } of channels) {
    const message =
      channel === 'sms'
        ? `Top Speed Appliance: Hi ${first}, we miss you!${elapsed} ${offerLine} Book your visit: ${REACH_LINKS.book} Reply STOP to opt out of offers.`
        : `Hi ${first},\n\nThis is Top Speed Appliance — thanks again for trusting us with your ${appliance}.${elapsed}\n\nWe would love to earn your business again: ${offerLine}\n\nBook your visit any time: ${REACH_LINKS.book}\nOr call us at ${PLATFORM_CONSTANTS.phoneDisplay}.\n\nDon't want offers like this? Call ${PLATFORM_CONSTANTS.phoneDisplay} and we will take you off the list — no hard feelings.`;
    entries.push(
      queueNotification({
        channel,
        template: NOTIFICATION_TEMPLATES.WINBACK_OFFER,
        to,
        source,
        eventKey: `winback:${campaignId}:${customer.id}:${channel}`,
        eventType: 'WINBACK',
        status: enabled ? undefined : 'GATED',
        reason: enabled ? undefined : 'SETTING_DISABLED',
        payload: {
          customerId: customer.id,
          customerName: customer.name || null,
          campaignId,
          segment,
          offerSlug: offer.slug,
          sentBy,
          monthsSince,
          lastAppliance: appliance,
          subject: `We miss you, ${first} — ${offer.title} at Top Speed Appliance`,
          message,
        },
      }),
    );
  }
  return entries;
}

/**
 * Sent when a job completes: the customer receives their personal
 * referral code — the "refer" stage of the flywheel.
 */
export function notifyReferralIssued(booking, referral, source = null) {
  return customerChannels(booking).map(({ channel, to }) =>
    queueNotification({
      channel,
      template: NOTIFICATION_TEMPLATES.REFERRAL_CODE,
      to,
      source,
      eventKey: `referral:${referral.code}:${channel}`,
      eventType: 'BOOKING',
      payload: {
        bookingId: booking.id,
        referenceCode: booking.referenceCode || null,
        referralCode: referral.code,
        customerName: booking.customer?.name,
        message:
          `Top Speed Appliance: thanks for choosing us! Know a neighbor with a broken appliance? ` +
          `Share your referral code ${referral.code} — when they book, we will know you sent them. ` +
          `Share your link: ${REACH_LINKS.refer}?c=${referral.code}`,
      },
    }),
  );
}

/* ------------------------------------------------------------------ */
/* ApplianceReferral program (Phase 1, 2026-11-12).                    */
/*                                                                     */
/* GOVERNANCE: no referrer-reward figure appears in any copy below     */
/* except a value read from the program settings at runtime (the       */
/* journey's reward snapshot / an issued credit's amount). The $25 in  */
/* the invite is the PUBLISHED new-customer welcome offer, not the     */
/* referrer reward. SMS entries queue through the same outbox as       */
/* everything else — a provider rejection fails them honestly in the */
/* sender drain; nothing here claims a text was delivered.             */
/* ------------------------------------------------------------------ */

function firstNameOf(name) {
  const first = String(name || '').trim().split(/\s+/)[0];
  return first || 'Your neighbor';
}

function formatCents(cents) {
  return `$${(Number(cents) / 100).toFixed(2)}`;
}

/** Contact channels for a referral's owner (the referrer). */
function referrerChannels(referral) {
  const customer = referral?.customerId ? store.customers.get(referral.customerId) : null;
  const channels = [];
  const phone = customer?.phone || referral?.customerPhone || null;
  const email = customer?.email || null;
  if (phone) channels.push({ channel: 'sms', to: phone });
  if (email) channels.push({ channel: 'email', to: email });
  return channels;
}

/**
 * Invite to the friend, one entry per contact channel they provided.
 * eventKey is per journey + channel, so re-sending an invite for the
 * same journey never duplicates.
 */
export function notifyReferralInvite({ referral, journey, source = null }) {
  const referrerFirstName = firstNameOf(referral.customerName || store.customers.get(referral.customerId || '')?.name);
  const link = `https://topspeedserviceos.com/refer?c=${referral.code}`;
  const message =
    `${referrerFirstName} invited you to try Top Speed Appliance — new customers get $25 off a first eligible repair. Book: ${link}`;
  const channels = [];
  if (journey.refereePhone) channels.push({ channel: 'sms', to: journey.refereePhone });
  if (journey.refereeEmail) channels.push({ channel: 'email', to: journey.refereeEmail });
  return channels.map(({ channel, to }) =>
    queueNotification({
      channel,
      template: NOTIFICATION_TEMPLATES.REFERRAL_INVITE,
      to,
      source,
      eventKey: `referral-invite:${journey.id}:${channel}`,
      eventType: 'REFERRAL',
      payload: {
        journeyId: journey.id,
        referralCode: referral.code,
        referrerName: referral.customerName || null,
        refereeName: journey.refereeName || null,
        link,
        message,
        subject: `${referrerFirstName} invited you to Top Speed Appliance`,
      },
    }),
  );
}

/** The referrer hears that their friend booked — no amounts, ever. */
export function notifyReferralBooked(referral, journey, source = null) {
  const refereeName = journey.refereeName || 'Your friend';
  return referrerChannels(referral).map(({ channel, to }) =>
    queueNotification({
      channel,
      template: NOTIFICATION_TEMPLATES.REFERRAL_BOOKED,
      to,
      source,
      eventKey: `referral-journey:${journey.id}:booked:${channel}`,
      eventType: 'REFERRAL',
      payload: {
        journeyId: journey.id,
        referralCode: referral.code,
        customerName: referral.customerName || null,
        refereeName: journey.refereeName || null,
        bookingReference: journey.bookingReference || null,
        message:
          `Top Speed Appliance: good news — ${refereeName} booked service with your referral code ${referral.code}` +
          (journey.bookingReference ? ` (ref ${journey.bookingReference})` : '') +
          `. We'll keep you posted as their job progresses. Your referral home: ${REACH_LINKS.refer}`,
      },
    }),
  );
}

/**
 * The referrer hears that their friend's job completed. The reward
 * amount is included ONLY when the journey carries a snapshot copied
 * from the configured program settings — otherwise the copy says the
 * reward is under review and states no figure.
 */
export function notifyReferralCompleted(referral, journey, source = null) {
  const refereeName = journey.refereeName || 'Your friend';
  const amountLine = journey.rewardAmountCents != null
    ? ` Your referral reward of ${formatCents(journey.rewardAmountCents)} is pending staff approval.`
    : ' Your referral reward is being reviewed by our team.';
  return referrerChannels(referral).map(({ channel, to }) =>
    queueNotification({
      channel,
      template: NOTIFICATION_TEMPLATES.REFERRAL_COMPLETED,
      to,
      source,
      eventKey: `referral-journey:${journey.id}:completed:${channel}`,
      eventType: 'REFERRAL',
      payload: {
        journeyId: journey.id,
        referralCode: referral.code,
        customerName: referral.customerName || null,
        refereeName: journey.refereeName || null,
        bookingReference: journey.bookingReference || null,
        rewardAmountCents: journey.rewardAmountCents ?? null,
        message:
          `Top Speed Appliance: ${refereeName}'s service (booked with your referral code ${referral.code}) is complete.` +
          amountLine +
          ` Your referral home: ${REACH_LINKS.refer}`,
      },
    }),
  );
}

/**
 * The referrer hears a reward credit was issued. The amount comes from
 * the issued credit record itself — a real ledger fact, never copy.
 */
export function notifyReferralRewardApproved(referral, journey, credit, bonusCredit = null, source = null) {
  const bonusLine = bonusCredit
    ? ` Plus a milestone bonus credit of ${formatCents(bonusCredit.amountCents)}.`
    : '';
  const expiryLine = credit.expiresAt
    ? ` Use it by ${String(credit.expiresAt).slice(0, 10)}.`
    : '';
  return referrerChannels(referral).map(({ channel, to }) =>
    queueNotification({
      channel,
      template: NOTIFICATION_TEMPLATES.REFERRAL_REWARD_APPROVED,
      to,
      source,
      eventKey: `referral-credit:${credit.id}:approved:${channel}`,
      eventType: 'REFERRAL',
      payload: {
        journeyId: journey.id,
        creditId: credit.id,
        referralCode: referral.code,
        customerName: referral.customerName || null,
        amountCents: credit.amountCents,
        bonusAmountCents: bonusCredit?.amountCents ?? null,
        expiresAt: credit.expiresAt || null,
        message:
          `Top Speed Appliance: your referral reward credit of ${formatCents(credit.amountCents)} has been issued ` +
          `for ${journey.refereeName || 'your friend'}'s completed service.${bonusLine}${expiryLine} ` +
          `Mention it when you book your next service and we'll apply it. Book: ${REACH_LINKS.book}`,
      },
    }),
  );
}

/** Contact channels for a credit's owner, resolved by customer id. */
function creditOwnerChannels(credit) {
  const customer = credit?.customerId ? store.customers.get(credit.customerId) : null;
  const channels = [];
  if (customer?.phone) channels.push({ channel: 'sms', to: customer.phone });
  if (customer?.email) channels.push({ channel: 'email', to: customer.email });
  return { customer, channels };
}

/**
 * Pre-expiry reminder (Phase 2): an AVAILABLE credit inside its final
 * 30 days. The eventKey is per credit + channel, and queueNotification
 * dedupes on it — the reminder is queued exactly once, however often
 * the expiry sweep runs. The amount and date come from the credit
 * record itself (a real issued ledger fact).
 */
export function notifyReferralCreditExpiring(credit, source = null) {
  const { customer, channels } = creditOwnerChannels(credit);
  if (!channels.length) return [];
  const expiryDate = String(credit.expiresAt || '').slice(0, 10);
  return channels.map(({ channel, to }) =>
    queueNotification({
      channel,
      template: NOTIFICATION_TEMPLATES.REFERRAL_CREDIT_EXPIRING,
      to,
      source,
      eventKey: `referral-credit:${credit.id}:expiring:${channel}`,
      eventType: 'REFERRAL',
      payload: {
        creditId: credit.id,
        customerName: customer?.name || null,
        amountCents: credit.amountCents,
        expiresAt: credit.expiresAt || null,
        message:
          `Top Speed Appliance: a quick heads-up — your referral reward credit of ${formatCents(credit.amountCents)} ` +
          `expires on ${expiryDate}. Book your next service before then and mention the credit so we can apply it. Book: ${REACH_LINKS.book}`,
      },
    }),
  );
}

/** Sent when the expiry sweep lapses an AVAILABLE credit (Phase 2). */
export function notifyReferralCreditExpired(credit, source = null) {
  const { customer, channels } = creditOwnerChannels(credit);
  if (!channels.length) return [];
  const expiryDate = String(credit.expiresAt || '').slice(0, 10);
  return channels.map(({ channel, to }) =>
    queueNotification({
      channel,
      template: NOTIFICATION_TEMPLATES.REFERRAL_CREDIT_EXPIRED,
      to,
      source,
      eventKey: `referral-credit:${credit.id}:expired:${channel}`,
      eventType: 'REFERRAL',
      payload: {
        creditId: credit.id,
        customerName: customer?.name || null,
        amountCents: credit.amountCents,
        expiresAt: credit.expiresAt || null,
        message:
          `Top Speed Appliance: your referral reward credit of ${formatCents(credit.amountCents)} expired on ${expiryDate} ` +
          `before it was used. Your referral code still works — friends you send us can still earn you new credit. Your referral home: ${REACH_LINKS.refer}`,
      },
    }),
  );
}

/* ------------------------------------------------------------------ */
/* "On My Way" alert (A3, 2026-11-20): when the assigned tech taps     */
/* En route, the customer hears WHO is coming (first name), WHEN (the  */
/* set appointment's window, or the window the customer picked), and   */
/* sees the tech's photo when the tech has a real one on their profile */
/* — never a placeholder. The photo rides the alert itself: MMS on     */
/* SMS (a capability URL on the tracking-token pattern: raw token      */
/* only in the message, SHA-256 hash at rest, 7-day expiry) and an     */
/* email attachment. One alert per departure: the eventKey carries the */
/* departure number, where consecutive En route events with no other   */
/* stage between them count as ONE departure (a double-tap), and a     */
/* later departure (back after parts, say) alerts again.               */
/* ------------------------------------------------------------------ */
const API_PUBLIC_BASE = 'https://top-speed-service-os.vercel.app/api/v1';

function enRouteDepartureIndex(booking) {
  const history = Array.isArray(booking?.history) ? booking.history : [];
  let departures = 0;
  let inDeparture = false;
  for (const event of history) {
    if (event?.type === 'TECH_EN_ROUTE') {
      if (!inDeparture) departures += 1;
      inDeparture = true;
    } else if (['TECH_ARRIVED', 'DIAGNOSIS_STARTED', 'ESTIMATE_APPROVED', 'TECH_WORK_STARTED', 'JOB_AWAITING_PARTS', 'JOB_AWAITING_DIAGNOSIS'].includes(event?.type)) {
      inDeparture = false;
    }
  }
  return Math.max(1, departures);
}

/** The arrival window the customer can be told about — the SET
 * appointment first, then the window picked at booking. Null when the
 * booking carries neither (the alert then simply omits the window). */
function arrivalWindowFor(booking) {
  const appointment = booking?.appointment;
  if (appointment?.status === 'SET' && appointment.window) {
    const label = windowById(appointment.window)?.label || null;
    if (label) {
      let dateBit = null;
      if (appointment.date) {
        const today = new Date();
        const todayStr = today.toISOString().slice(0, 10);
        const tomorrowStr = new Date(today.getTime() + 24 * 3600 * 1000).toISOString().slice(0, 10);
        if (appointment.date === todayStr) dateBit = 'today';
        else if (appointment.date === tomorrowStr) dateBit = 'tomorrow';
        else {
          const parsed = new Date(`${appointment.date}T12:00:00Z`);
          if (!Number.isNaN(parsed.getTime())) {
            dateBit = `on ${parsed.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })}`;
          }
        }
      }
      return { label, dateBit };
    }
  }
  const preferred = booking?.preferredWindow;
  if (preferred) {
    const label = windowById(preferred)?.label
      || (typeof preferred === 'string' && preferred.length <= 40 ? preferred : null);
    if (label) return { label, dateBit: null };
  }
  return null;
}

function parseDataUrl(dataUrl) {
  const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/.exec(String(dataUrl || ''));
  if (!match) return null;
  return { mime: match[1] === 'image/jpg' ? 'image/jpeg' : match[1], base64: match[2].replace(/\s+/g, '') };
}

/** Mint a tracking token for the en-route photo link (hash at rest,
 * same 7-day expiry as staff-issued tracking links). The raw token is
 * returned for the message only — it is never stored. */
function mintEnRouteTrackToken(booking, issuedBy = 'EN_ROUTE_ALERT') {
  const raw = randomBytes(32).toString('base64url');
  const record = {
    id: createId(),
    tokenHash: createHash('sha256').update(raw).digest('hex'),
    bookingId: booking.id,
    issuedBy,
    expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
    revokedAt: null,
    createdAt: new Date().toISOString(),
  };
  store.trackingTokens.set(record.tokenHash, record);
  void persistTrackingToken(record).catch((error) => {
    console.error(JSON.stringify({ level: 'error', message: 'en-route tracking token persist failed', error: String(error?.message || error) }));
  });
  return raw;
}

/** RULE 1 (the Owner, 2026-11-22): a link about one booking must land on
 * THAT booking's own page. Every customer message that says "track"
 * carries a dedicated /track?t= link that loads this booking's live
 * job — never the bare /track homepage-style entry. Mints a fresh
 * token per message (same store, hash-at-rest, 7-day expiry as the
 * en-route and staff-issued links); falls back to the plain /track
 * entry only when there is no booking to mint for. */
function trackLinkForBooking(booking, issuedBy) {
  if (!booking?.id) return REACH_LINKS.track;
  return `${REACH_LINKS.track}?t=${mintEnRouteTrackToken(booking, issuedBy)}`;
}

export function notifyTechEnRoute(booking, source = null, options = {}) {
  const firstName = String(options.techFirstName || '').trim() || null;
  const photo = options.techPhotoDataUrl ? parseDataUrl(options.techPhotoDataUrl) : null;
  const etaMinutes = Number.isFinite(options.etaMinutes) ? options.etaMinutes : null;
  const window = arrivalWindowFor(booking);
  const departure = enRouteDepartureIndex(booking);

  let trackLink = REACH_LINKS.track;
  let mediaUrl = null;
  if (photo) {
    const raw = mintEnRouteTrackToken(booking);
    trackLink = `${REACH_LINKS.track}?t=${raw}`;
    mediaUrl = `${API_PUBLIC_BASE}/tracking/by-token/${raw}/tech-photo`;
  }

  const who = firstName ? `${firstName} is on the way` : 'your technician is on the way';
  let message = `Top Speed Appliance: ${who}`;
  if (window) message += ` — arriving in your ${window.label} window${window.dateBit ? ` ${window.dateBit}` : ''}`;
  if (etaMinutes) message += ` · about ${etaMinutes} min away`;
  message += `. Track the visit live: ${trackLink}`;

  return customerChannels(booking).map(({ channel, to }) =>
    queueNotification({
      channel,
      template: NOTIFICATION_TEMPLATES.TECH_EN_ROUTE,
      to,
      source,
      eventKey: `booking:${booking.id}:enroute:${departure}:${channel}`,
      eventType: 'BOOKING',
      payload: {
        bookingId: booking.id,
        referenceCode: booking.referenceCode || null,
        techFirstName: firstName,
        arrivalWindow: window?.label || null,
        etaMinutes,
        message,
        ...(channel === 'sms' && mediaUrl ? { mediaUrl } : {}),
        ...(channel === 'email' && photo
          ? { photoAttachment: { filename: 'your-technician.jpg', mime: photo.mime, contentBase64: photo.base64 } }
          : {}),
      },
    }),
  );
}

/** A Track My Tech status update, queued from the staff tracking console. */
export function notifyTrackingUpdate(booking, stageLabel, source = null, eventKey = null) {
  const trackLink = trackLinkForBooking(booking, 'TRACKING_UPDATE');
  return customerChannels(booking).map(({ channel, to }) =>
    queueNotification({
      channel,
      template: NOTIFICATION_TEMPLATES.TRACKING_UPDATE,
      to,
      source,
      eventKey: eventKey ? `${eventKey}:${channel}` : null,
      eventType: 'BOOKING',
      payload: {
        bookingId: booking.id,
        referenceCode: booking.referenceCode || null,
        message: `Top Speed Appliance: update on your service visit (${booking.referenceCode || ''}) — current status: ${stageLabel}. Track your technician any time: ${trackLink}`,
      },
    }),
  );
}

/** Customer notice that a technician has been assigned to their job. */
export function notifyBookingAssigned(booking, assignment, source = null) {
  const trackLink = trackLinkForBooking(booking, 'BOOKING_ASSIGNED');
  const entries = customerChannels(booking).map(({ channel, to }) =>
    queueNotification({
      channel,
      template: NOTIFICATION_TEMPLATES.DISPATCH_APPROVED,
      to,
      source,
      eventKey: `booking:${booking.id}:assigned:${assignment?.id || 'none'}:${channel}`,
      eventType: 'BOOKING',
      payload: {
        bookingId: booking.id,
        referenceCode: booking.referenceCode || null,
        customerName: booking.customer?.name,
        appliance: booking.appliance,
        city: booking.city,
        assignmentId: assignment?.id || null,
        message:
          `Top Speed Appliance: a technician has been assigned to your ${booking.appliance} service in ${booking.city} ` +
          `(ref ${booking.referenceCode || ''}). We will update you as the visit progresses — track any time: ${trackLink} ` +
          `Questions? Call ${PLATFORM_CONSTANTS.phoneDisplay}.`,
      },
    }),
  );
  // Push rides the same event (third channel).
  queueBookingPushes(booking, {
    template: NOTIFICATION_TEMPLATES.DISPATCH_APPROVED,
    title: 'Technician assigned',
    body: `A technician has been assigned to your ${booking.appliance} service in ${booking.city} (ref ${booking.referenceCode || ''}). Tap to track your visit.`,
    source,
    eventKeyBase: `booking:${booking.id}:assigned:${assignment?.id || 'none'}`,
  });
  return entries;
}

/** Internal notice to Service Setters: a match is waiting for their approval. */
export function notifyDispatchMatched(booking, candidateCount, source = null) {
  return [
    queueNotification({
      channel: 'internal',
      template: NOTIFICATION_TEMPLATES.DISPATCH_MATCHED,
      to: 'service-setters',
      source,
      payload: {
        bookingId: booking.id,
        referenceCode: booking.referenceCode || null,
        candidateCount,
        message: `Booking ${booking.id} (${booking.appliance}, ${booking.city}) auto-matched ${candidateCount} provider candidate(s). Service Setters approval required before the booking is confirmed.`,
      },
    }),
  ];
}

/** Internal message to the dispatch team when Service Setters approve a match. */
export function notifyDispatchApproved(booking, assignment, source = null) {
  return [
    queueNotification({
      channel: 'internal',
      template: NOTIFICATION_TEMPLATES.DISPATCH_APPROVED,
      to: 'service-setters',
      source,
      eventKey: `booking:${booking.id}:dispatch-approved:${assignment?.id || 'none'}`,
      eventType: 'BOOKING',
      payload: {
        bookingId: booking.id,
        referenceCode: booking.referenceCode || null,
        assignmentId: assignment?.id || null,
        providerId: booking.dispatch?.providerId || assignment?.providerId || null,
        approvedBy: booking.dispatch?.approvedBy || null,
        message: `Dispatch approved for booking ${booking.id} (${booking.appliance}, ${booking.city}). Provider notified through the provider channel once live.`,
      },
    }),
  ];
}

/**
 * Commercial quote — the approval email to the account contact
 * (2026-11-20, B8). The link carries the one-time approval token;
 * the amounts in the message are the quote's own recorded line items
 * and server-computed total, quoted verbatim — commercial work is
 * priced by this written quote only. Sent by routes/commercial.js,
 * which drains this batch awaited inside the request lifecycle (the
 * password-reset lesson). eventKey is unique per issuance (the token
 * record id), so a re-send never duplicates the first email.
 */
export function notifyCommercialQuoteSent(account, quote, { tokenId, approvalUrl }, source = null) {
  const entries = [];
  if (!account?.email) return entries;
  const settings = getNotificationSettings();
  const itemLines = (quote.lineItems || [])
    .map((item) => `  • ${item.description} ×${item.quantity} — ${formatCents(item.totalCents)}`)
    .join('\n');
  const payload = {
    accountId: account.id,
    quoteId: quote.id,
    referenceCode: quote.referenceCode,
    message:
      `Hi ${account.contactName ? String(account.contactName).split(' ')[0] : 'there'},\n\n` +
      `Your written quote from Top Speed Appliance is ready — ${quote.title} (${quote.referenceCode}) ` +
      `for ${account.companyName}:\n\n` +
      `${itemLines}\n\n` +
      `Total: ${formatCents(quote.totalCents)}\n\n` +
      `Review the full quote and approve it here:\n\n` +
      `${approvalUrl}\n\n` +
      (quote.validUntil ? `This quote is valid until ${quote.validUntil}. ` : '') +
      `Approving it creates your work order with exactly these line items and this total — ` +
      `no work begins without your approval.\n\n` +
      `Questions? Call ${PLATFORM_CONSTANTS.phoneDisplay}.\n\n` +
      `— Top Speed Appliance · ${PLATFORM_CONSTANTS.slogan}`,
    subject: `Your Top Speed Appliance quote ${quote.referenceCode} — review & approve`,
  };
  const eventKey = `commercial-quote:${quote.id}:sent:${tokenId}`;
  if (settings.customerEmailConfirmations) {
    entries.push(queueNotification({ channel: 'email', template: NOTIFICATION_TEMPLATES.COMMERCIAL_QUOTE, to: account.email, payload, source, eventKey, eventType: 'COMMERCIAL_QUOTE' }));
  } else {
    entries.push(queueGated({ channel: 'email', template: NOTIFICATION_TEMPLATES.COMMERCIAL_QUOTE, to: account.email, payload, source, eventKey, eventType: 'COMMERCIAL_QUOTE', reason: 'SETTING_DISABLED' }));
  }
  return entries;
}

/**
 * Internal notice to Service Setters: a commercial work order arrived
 * and its linked booking is in the setter queue. Priority work orders
 * (critical equipment or a PRIORITY / TOTAL_CARE account) are flagged
 * so the queue is worked in the right order.
 */
export function notifyCommercialWorkOrderReceived(workOrder, booking, account, facility, source = null) {
  return [
    queueNotification({
      channel: 'internal',
      template: NOTIFICATION_TEMPLATES.COMMERCIAL_WORK_ORDER_RECEIVED,
      to: 'service-setters',
      source,
      eventKey: `workorder:${workOrder.referenceCode}:received`,
      eventType: 'COMMERCIAL',
      payload: {
        workOrderId: workOrder.id,
        workOrderReference: workOrder.referenceCode,
        bookingId: booking.id,
        bookingReference: booking.referenceCode || null,
        accountId: account.id,
        accountReference: account.referenceCode,
        companyName: account.companyName,
        slaTier: account.slaTier,
        facilityId: facility.id,
        facilityName: facility.name,
        city: facility.city,
        priority: workOrder.priority,
        priorityReasons: workOrder.priorityReasons,
        message:
          `Commercial work order ${workOrder.referenceCode} from ${account.companyName} (${facility.name}, ${facility.city}) ` +
          `is in the setter queue as booking ${booking.referenceCode || booking.id}.` +
          (workOrder.priority ? ` PRIORITY (${workOrder.priorityReasons.join('; ')}).` : ''),
      },
    }),
  ];
}

/**
 * The review funnel's link set for one booking (recommendations F1,
 * 2026-11-20). Every completed job asks EVERY customer the same way —
 * there is no satisfaction signal anywhere in this funnel and no code
 * path that suppresses the ask: the private feedback path below is
 * offered ALONGSIDE the public ask, never instead of it.
 *  - Pepper Lists review wall: the Link Center REVIEW catalog URL
 *    (config/platform.js reviewFunnelLinks mirrors it).
 *  - Google review: a real link ONLY when GOOGLE_REVIEW_URL is set
 *    (Google issues it inside the Business Profile); until then the
 *    ask names Google without a URL — never an invented link.
 *  - Feedback: the private "tell the office first" page, carrying the
 *    booking reference so the office sees which job it belongs to.
 */
export function reviewAskLinks(booking) {
  const links = reviewFunnelLinks();
  const reference = booking?.referenceCode || null;
  return {
    pepperListsReviewUrl: links.pepperListsReviewUrl,
    googleReviewUrl: links.googleReviewUrl,
    // SPEED REVIEWS (Area 157): the ONE tracked link every ask
    // carries. It records the click, then lands the customer on the
    // Google review page when a verified link is configured — or on
    // the Pepper Lists review wall until then. Never a dead link.
    speedReviewsUrl: reference
      ? `https://topspeedserviceos.com/review/${encodeURIComponent(reference)}`
      : links.pepperListsReviewUrl,
    feedbackUrl: reference
      ? `${links.feedbackUrl}?ref=${encodeURIComponent(reference)}`
      : links.feedbackUrl,
  };
}

function reviewAskMessage(booking, channel, { reminder = false, followUp = false } = {}) {
  const links = reviewAskLinks(booking);
  const lead = followUp
    ? `Top Speed Appliance: one last friendly follow-up on your ${booking.appliance} service`
    : reminder
      ? `Top Speed Appliance: a quick follow-up on your ${booking.appliance} service`
      : `Top Speed Appliance: thanks for your ${booking.appliance} service`;
  if (channel === 'sms') {
    // SMS rule (see the reach block above): exactly one action link —
    // the tracked Speed Reviews link.
    return `${lead}. If we earned it, a short review helps neighbors find us: ${links.speedReviewsUrl}`;
  }
  // Email: when a verified Google review URL is configured the
  // Google line carries the tracked link (clicks count, landing is
  // Google); until then the tracked link rides the Pepper Lists
  // line (it lands on the wall) and the Google line stays the
  // honest search instruction — a dead link is never sent.
  const googleLine = links.googleReviewUrl
    ? `Review us on Google: ${links.speedReviewsUrl}\n`
    : 'If we earned it, a Google review helps neighbors find us — search "Top Speed Appliance" on Google and tap Reviews.\n';
  const pepperLine = links.googleReviewUrl
    ? `Review us on Pepper Lists: ${links.pepperListsReviewUrl}\n`
    : `Review us on Pepper Lists: ${links.speedReviewsUrl}\n`;
  return (
    `${lead}. If we earned it, a short review helps neighbors find us:\n` +
    googleLine +
    pepperLine +
    `Something not right? Tell the office first — a person reads every note and we will make it right: ${links.feedbackUrl}\n` +
    `You can also call us at ${PLATFORM_CONSTANTS.phoneDisplay}.`
  );
}

/** Sent when a job is completed — the review engine's trigger point. */
export function notifyReviewRequest(booking, source = null) {
  const links = reviewAskLinks(booking);
  const entries = customerChannels(booking).map(({ channel, to }) =>
    queueNotification({
      channel,
      template: NOTIFICATION_TEMPLATES.REVIEW_REQUEST,
      to,
      source,
      eventKey: `booking:${booking.id}:review:${channel}`,
      eventType: 'BOOKING',
      payload: {
        bookingId: booking.id,
        referenceCode: booking.referenceCode || null,
        customerName: booking.customer?.name,
        appliance: booking.appliance,
        reviewLinks: links,
        message: reviewAskMessage(booking, channel),
      },
    }),
  );
  // This fan-out fires exactly when a job completes (both completion
  // routes call it), so the completion push rides it — third channel,
  // same recorded facts.
  queueBookingPushes(booking, {
    template: NOTIFICATION_TEMPLATES.REVIEW_REQUEST,
    title: 'Job completed',
    body: `Your ${booking.appliance} service in ${booking.city} is complete (ref ${booking.referenceCode || ''}). Thanks for choosing Top Speed Appliance — tap to see your visit.`,
    source,
    eventKeyBase: `booking:${booking.id}:review`,
  });
  return entries;
}

/**
 * The funnel's ONE reminder (recommendations F1): queued by
 * services/reviewFunnel.js's sweep when a completed booking has no
 * Pepper Lists review after REVIEW_REMINDER_DELAY_MS. The eventKey
 * makes it exactly-once per channel however often the sweep runs.
 */
export function notifyReviewReminder(booking, source = null) {
  const links = reviewAskLinks(booking);
  return customerChannels(booking).map(({ channel, to }) =>
    queueNotification({
      channel,
      template: NOTIFICATION_TEMPLATES.REVIEW_REMINDER,
      to,
      source,
      eventKey: `booking:${booking.id}:review-reminder:${channel}`,
      eventType: 'BOOKING',
      payload: {
        bookingId: booking.id,
        referenceCode: booking.referenceCode || null,
        customerName: booking.customer?.name,
        appliance: booking.appliance,
        reviewLinks: links,
        message: reviewAskMessage(booking, channel, { reminder: true }),
      },
    }),
  );
}

/**
 * SPEED REVIEWS step 2 — the funnel's second and LAST follow-up
 * (Area 157). Queued by services/speedReviews.js's sweep when a
 * completed booking was asked AND reminded and still has no review
 * recorded REVIEW_FOLLOWUP_DELAY_MS (10 days) after completion.
 * After this one the sequence stops — nothing queues a third.
 * The eventKey makes it exactly-once per channel however often
 * the sweep runs.
 */
export function notifyReviewFollowUp(booking, source = null) {
  const links = reviewAskLinks(booking);
  return customerChannels(booking).map(({ channel, to }) =>
    queueNotification({
      channel,
      template: NOTIFICATION_TEMPLATES.REVIEW_FOLLOWUP,
      to,
      source,
      eventKey: `booking:${booking.id}:review-followup:${channel}`,
      eventType: 'BOOKING',
      payload: {
        bookingId: booking.id,
        referenceCode: booking.referenceCode || null,
        customerName: booking.customer?.name,
        appliance: booking.appliance,
        reviewLinks: links,
        message: reviewAskMessage(booking, channel, { followUp: true }),
      },
    }),
  );
}

/**
 * Customer-requested booking receipt (Phase D+, via Speedy): composed
 * ONLY from recorded booking fields. If a payment is recorded PAID it
 * says so; otherwise it states the $99 diagnostic terms as booked —
 * never an invented paid state. One channel per call, queued through
 * the same outbox as every other platform message.
 */
/**
 * The completion loop's rebook reminder (PT-857): queued by
 * services/rebookReminder.js's sweep when a completed job reaches the
 * rebook delay with no later booking from the customer. Copy is
 * composed only from the recorded job — appliance, city, and the real
 * elapsed months — with no invented prices or offers; the way back in
 * is the booking link and the business number. The eventKey makes it
 * exactly-once per channel however often the sweep runs.
 */
function rebookReminderMessage(booking, channel, monthsSince) {
  const first = firstNameOf(booking.customer?.name);
  const appliance = booking.appliance || 'appliance';
  const elapsed = monthsSince
    ? `it has been about ${monthsSince} month${monthsSince === 1 ? '' : 's'} since we serviced your ${appliance}`
    : `thanks again for trusting us with your ${appliance}`;
  if (channel === 'sms') {
    return `Top Speed Appliance: Hi ${first}, ${elapsed}. A seasonal check keeps it running strong \u2014 book any time: ${REACH_LINKS.book} Reply STOP to opt out.`;
  }
  return (
    `Hi ${first},\n\n${elapsed.charAt(0).toUpperCase() + elapsed.slice(1)} in ${booking.city || 'your home'}. Appliances run best with a periodic check \u2014 if anything sounds off, feels off, or just needs a look, we are here.\n\nBook your visit any time: ${REACH_LINKS.book}\nOr call us at ${PLATFORM_CONSTANTS.phoneDisplay}.`
  );
}

export function notifyRebookReminder(booking, source = null) {
  const completedMs = booking.completedAt ? new Date(booking.completedAt).getTime() : NaN;
  const monthsSince = Number.isNaN(completedMs)
    ? null
    : Math.max(1, Math.round((Date.now() - completedMs) / (30 * 24 * 3600 * 1000)));
  return customerChannels(booking).map(({ channel, to }) =>
    queueNotification({
      channel,
      template: NOTIFICATION_TEMPLATES.REBOOK_REMINDER,
      to,
      source,
      eventKey: `booking:${booking.id}:rebook-reminder:${channel}`,
      eventType: 'BOOKING',
      payload: {
        bookingId: booking.id,
        referenceCode: booking.referenceCode || null,
        customerName: booking.customer?.name,
        appliance: booking.appliance,
        monthsSince,
        message: rebookReminderMessage(booking, channel, monthsSince),
      },
    }),
  );
}

export function notifyBookingReceipt(booking, channel, source = null) {
  const paid = booking.payment?.status === 'PAID';
  const isCleanout = booking.attribution?.via === 'cleanoutvents.com';
  const diagnosticLine = isCleanout
    ? 'Dryer vent cleaning — the team confirms pricing with your appointment.'
    : paid
      ? 'Diagnostic: $99 — PAID.'
      : 'Diagnostic: $99 — collected at booking, credited toward your repair.';
  const appointment = booking.appointment?.status === 'SET' ? booking.appointment : null;
  const when = appointment
    ? `${appointment.date}, ${appointment.windowLabel || appointment.window}`
    : booking.preferredWindow || 'Window to be confirmed by Service Setters';
  const trackingUrl = trackLinkForBooking(booking, 'BOOKING_RECEIPT');
  const to = channel === 'email' ? booking.customer?.email : booking.customer?.phone;
  if (!to) return null;
  const message =
    channel === 'email'
      ? `${isCleanout ? 'Cleanout Vents' : 'Top Speed Appliance'} — booking receipt\nReference: ${booking.referenceCode}\nService: ${booking.appliance} — ${booking.issue}\nCity: ${booking.city}\nWhen: ${when}\nStatus: ${booking.status}\n${diagnosticLine}\nTrack your job live: ${trackingUrl}\nQuestions? Call ${isCleanout ? '954-931-7997' : PLATFORM_CONSTANTS.phoneDisplay}.`
      : `${isCleanout ? 'Cleanout Vents' : 'Top Speed Appliance'} receipt: ${booking.appliance} in ${booking.city}, ref ${booking.referenceCode}. ${diagnosticLine} Track live: ${trackingUrl}.`;
  return queueNotification({
    channel,
    template: NOTIFICATION_TEMPLATES.BOOKING_RECEIPT,
    to,
    source,
    payload: {
      bookingId: booking.id,
      referenceCode: booking.referenceCode || null,
      customerName: booking.customer?.name,
      appliance: booking.appliance,
      city: booking.city,
      when,
      paid,
      diagnosticLine,
      trackingUrl,
      businessPhone: isCleanout ? '+19549317997' : PLATFORM_CONSTANTS.phone,
      message,
    },
  });
}
