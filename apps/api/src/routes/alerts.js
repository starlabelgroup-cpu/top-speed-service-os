import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { channelHealth } from '../services/senders.js';
import { getNotificationSettings } from '../services/notifications.js';

/**
 * Book Alerts + Biz Alerts (PT-724, Owner directive 2026-12-19:
 * "Create book os customer alerts system and the business alerts
 * systems called book alerts and biz alerts for all intakes and
 * submissions by text, email, and app alerts in all management
 * platforms and systems").
 *
 * Two named systems over the Service OS notification engine
 * (services/notifications.js -> NotificationOutbox -> services/
 * senders.js: Resend email, Twilio SMS, WhatsApp, app push):
 *
 *   BOOK ALERTS — the customer alerts system (Book OS): every
 *     customer-facing alert a booking or intake produces.
 *   BIZ ALERTS — the business alerts system: every alert the
 *     business receives for intakes, submissions and operations.
 *
 *   GET /book-alerts/overview — catalog + live channel health
 *   GET /biz-alerts/overview  — catalog + live channel health
 *
 * The catalogs below name the engine's real notify functions — if a
 * function is not in services/notifications.js, it is not in the
 * catalog. Channel states come from the senders' own health check;
 * nothing here fakes a send. Staff-gated, per-route gates only.
 */
const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

const BOOK_ALERTS = [
  { event: 'Booking confirmation', fn: 'notifyBookingConfirmation', channels: ['email', 'sms', 'push'], when: 'The moment a booking is created' },
  { event: 'Booking receipt', fn: 'notifyBookingReceipt', channels: ['email'], when: 'Booking/payment receipt issued' },
  { event: 'Appointment reminder', fn: 'notifyAppointmentReminder', channels: ['email', 'sms'], when: 'Before the appointment window' },
  { event: 'Technician en route', fn: 'notifyTechEnRoute', channels: ['sms', 'email'], when: 'The tech heads to the job' },
  { event: 'Tracking updates', fn: 'notifyTrackingUpdate', channels: ['sms', 'email'], when: 'Job status changes the customer can see' },
  { event: 'Photo diagnosis', fn: 'notifyPhotoDiagnosis', channels: ['email', 'sms'], when: 'A photo diagnosis is submitted/answered' },
  { event: 'Commercial quote sent', fn: 'notifyCommercialQuoteSent', channels: ['email'], when: 'A commercial written quote goes out' },
  { event: 'Review request + follow-ups', fn: 'notifyReviewRequest / notifyReviewReminder / notifyReviewFollowUp', channels: ['email', 'sms'], when: 'After a completed job' },
  { event: 'Referral program', fn: 'notifyReferralIssued / notifyReferralInvite / notifyReferralBooked / notifyReferralCompleted / notifyReferralRewardApproved / notifyReferralCreditExpiring', channels: ['email', 'sms'], when: 'Referral lifecycle events' },
  { event: 'Winback offer', fn: 'notifyWinbackOffer', channels: ['email', 'sms'], when: 'A winback campaign sends' },
  { event: 'Account alerts', fn: 'notifyAccountCreated / notifyEmailVerification / notifyEmailSignIn / notifyPasswordReset', channels: ['email'], when: 'Account creation and security events' },
];

const BIZ_ALERTS = [
  { event: 'New booking', fn: 'notifyNewBooking', channels: ['email', 'sms', 'internal'], when: 'Every new booking, the moment it lands' },
  { event: 'New submission — any intake or form', fn: 'notifySubmission', channels: ['email', 'internal'], when: 'Every intake and web-form submission' },
  { event: 'Staff alert', fn: 'notifyStaffAlert', channels: ['internal', 'email'], when: 'Operations events staff must see, with a console link' },
  { event: 'Booking assigned', fn: 'notifyBookingAssigned', channels: ['email', 'sms', 'push'], when: 'A job is assigned to a provider/tech' },
  { event: 'Dispatch matched', fn: 'notifyDispatchMatched', channels: ['internal', 'email'], when: 'Dispatch finds candidate providers' },
  { event: 'Dispatch approved', fn: 'notifyDispatchApproved', channels: ['internal', 'email'], when: 'A dispatch decision is approved' },
  { event: 'Commercial work order received', fn: 'notifyCommercialWorkOrderReceived', channels: ['email', 'internal'], when: 'A commercial work order arrives' },
  { event: 'WhatsApp office message', fn: 'notifyWhatsAppOfficeMessage', channels: ['whatsapp'], when: 'Office WhatsApp notifications fire' },
];

function overview(system, catalog, audience) {
  return (req, res) => {
    let health = null;
    try { health = channelHealth(); } catch (e) { health = { error: 'channel health unavailable' }; }
    let settings = null;
    try { settings = getNotificationSettings(); } catch (e) { settings = null; }
    res.json({
      data: {
        system,
        audience,
        engine: 'Service OS notifications: queueNotification -> NotificationOutbox -> senders (Resend email, Twilio SMS, WhatsApp, app push)',
        channels: health,
        settings,
        catalog,
        feed: { list: '/api/v1/notifications', summary: '/api/v1/notifications/summary', settings: '/api/v1/notifications/settings' },
        generatedAt: new Date().toISOString(),
      },
    });
  };
}

router.get('/book-alerts/overview', ...staffGate, overview('Book Alerts', BOOK_ALERTS, 'Customers — alerts a customer receives for their bookings and intakes'));
router.get('/biz-alerts/overview', ...staffGate, overview('Biz Alerts', BIZ_ALERTS, 'The business — alerts staff and management receive for all intakes, submissions and operations'));

export default router;
