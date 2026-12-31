import { store } from '../data/store.js';
import { notifyRebookReminder } from './notifications.js';

/**
 * PT-857 completion loop — the rebook reminder sweep.
 *
 * The loop's first two elements fire synchronously at the completion
 * success point (both completion routes — routes/bookings.js office
 * completion and routes/provider.js tech completion): the review
 * invite (notifyReviewRequest) and the referral offer
 * (notifyReferralIssued via flywheel's issueReferralForBooking). This
 * sweep is the third element, the delayed one: ONE rebook reminder
 * per completed job, queued when the job has been COMPLETED for
 * REBOOK_REMINDER_DELAY_MS and the customer has not booked again.
 *
 * The delay — 180 days — is the opening of Rebook AI's past-customer
 * segment (180–540 days, PT-804), so the message and the ad audience
 * agree on when a past customer is due a nudge.
 *
 * Suppression, honestly: a customer who already came back is never
 * reminded about the older job. Any later booking of theirs that was
 * not CANCELLED supersedes this one, and when a later job completed,
 * that newest completed job carries the reminder instead. The sweep
 * reads no satisfaction or review signal — every completed job is
 * treated equally, exactly like the review funnel.
 *
 * Serverless discipline mirrors services/reviewFunnel.js: the sweep
 * rides the outbox drains (staff POST /notifications/send and the
 * CRON_SECRET-guarded GET /notifications/cron-drain, both in
 * routes/integrations.js), scans the hydrated in-memory store, and
 * relies on the outbox eventKey for exactly-once queueing. Eligibility
 * also requires the completion fan-out to have actually gone out (a
 * REVIEW_REQUEST entry exists for the booking) — the same gate the
 * review reminder sweep uses.
 */
export const REBOOK_REMINDER_DELAY_MS = 180 * 24 * 3600 * 1000;

function customerKey(booking) {
  const id = booking.customerId || booking.customer?.id || null;
  if (id) return `id:${id}`;
  const email = String(booking.customer?.email || '').trim().toLowerCase();
  if (email) return `email:${email}`;
  const phone = String(booking.customer?.phone || '').replace(/\D/g, '').slice(-10);
  if (phone) return `phone:${phone}`;
  return null;
}

export async function sweepRebookReminders(now = Date.now()) {
  const askedBookingIds = new Set(
    store.notificationOutbox
      .filter((entry) => entry.template === 'REVIEW_REQUEST' && entry.payload?.bookingId)
      .map((entry) => entry.payload.bookingId),
  );
  const remindedBookingIds = new Set(
    store.notificationOutbox
      .filter((entry) => entry.template === 'REBOOK_REMINDER' && entry.payload?.bookingId)
      .map((entry) => entry.payload.bookingId),
  );
  const bookings = [...store.bookings.values()];
  let reminded = 0;
  for (const booking of bookings) {
    if (booking.status !== 'COMPLETED' || !booking.completedAt) continue;
    const completedMs = new Date(booking.completedAt).getTime();
    if (Number.isNaN(completedMs) || now - completedMs < REBOOK_REMINDER_DELAY_MS) continue;
    if (!askedBookingIds.has(booking.id)) continue;
    if (remindedBookingIds.has(booking.id)) continue;
    const key = customerKey(booking);
    if (!key) continue;
    const superseded = bookings.some((other) => {
      if (other.id === booking.id || customerKey(other) !== key) return false;
      const otherCompletedMs = other.completedAt ? new Date(other.completedAt).getTime() : NaN;
      if (other.status === 'COMPLETED' && !Number.isNaN(otherCompletedMs) && otherCompletedMs > completedMs) return true;
      if (other.status !== 'CANCELLED') {
        const createdMs = other.createdAt ? new Date(other.createdAt).getTime() : NaN;
        if (!Number.isNaN(createdMs) && createdMs > completedMs) return true;
      }
      return false;
    });
    if (superseded) continue;
    const queued = notifyRebookReminder(booking, booking.source || null);
    if (Array.isArray(queued) && queued.length) reminded += 1;
  }
  return { reminded, scannedAt: new Date(now).toISOString() };
}
