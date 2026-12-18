/**
 * Estimate approval — the AUTOMATIC send (the Owner, voice call
 * 2026-12-01: "when an estimate is saved, the customer approval link
 * must go out AUTOMATICALLY three ways — SMS, email, and in-app").
 *
 * Until now the approval link existed only as a manual send from the
 * Book OS Link Center. This module is the automatic path, fired from
 * the ONE estimate save (services/jobMoney.js saveEstimateForJob), so
 * every surface that saves an estimate — Tech App, Book OS — sends
 * the same way, with the same message the Link Center composes.
 *
 * How: issue a fresh approval link for the booking's current estimate
 * (issuing supersedes any older outstanding link, so exactly one live
 * link exists), queue it on the notification outbox for the customer's
 * email and phone, and fan out an in-app push to the customer's
 * account devices. Sends dedupe per estimate version via the outbox
 * eventKey, so a repeated save of the same estimate never double-sends;
 * a NEW estimate version is a new send, as the rule states.
 *
 * Failure honesty: this helper NEVER throws — a notification problem
 * must not break the estimate save. Channels with no destination
 * (no email on file, no phone, no app account) are simply not queued,
 * and the returned summary says exactly what went out.
 */
import { issueEstimateApprovalLink } from './estimateApproval.js';
import { LINK_TYPES, composeLinkMessage } from './linkCenter.js';
import { NOTIFICATION_TEMPLATES, queueNotification, queueBookingPushes } from './notifications.js';

export async function notifyEstimateApproval(booking, { actor = null } = {}) {
  const sent = [];
  try {
    const issued = await issueEstimateApprovalLink(booking, { createdBy: actor || 'estimate-save' });
    const recipientName = booking.customer?.name || null;
    const eventBase = `estimate-approval:${booking.id}:${issued.estimateId}`;

    const channels = [];
    if (booking.customer?.phone) channels.push({ channel: 'sms', to: booking.customer.phone });
    if (booking.customer?.email) channels.push({ channel: 'email', to: booking.customer.email });

    for (const { channel, to } of channels) {
      const { subject, message } = composeLinkMessage({
        linkType: LINK_TYPES.ESTIMATE,
        channel,
        recipientName,
        url: issued.url,
        booking,
      });
      const entry = queueNotification({
        channel,
        template: NOTIFICATION_TEMPLATES.LINK_SEND,
        to,
        source: 'estimate-auto-send',
        eventType: 'ESTIMATE_APPROVAL',
        eventKey: `${eventBase}:${channel}`,
        payload: {
          linkType: LINK_TYPES.ESTIMATE,
          linkUrl: issued.url,
          bookingRef: booking.referenceCode || null,
          bookingId: booking.id,
          recipientName,
          sentBy: actor,
          subject,
          message,
        },
      });
      sent.push({ channel, to, entryId: entry.id, status: entry.status });
    }

    // In-app: a push to the customer's account devices (honest no-op
    // when the booking has no linked account or no subscriptions).
    const pushes = queueBookingPushes(booking, {
      template: NOTIFICATION_TEMPLATES.LINK_SEND,
      title: 'Your Top Speed estimate is ready',
      body: 'Your written estimate is ready to review — tap to see it and approve or decline. No work begins without your approval.',
      source: 'estimate-auto-send',
      eventKeyBase: eventBase,
    }) || [];
    if (pushes.length) sent.push({ channel: 'push', count: pushes.length });

    return { ok: true, estimateId: issued.estimateId, sent };
  } catch (error) {
    console.error(JSON.stringify({
      level: 'error',
      message: 'estimate approval auto-send failed (estimate save unaffected)',
      bookingId: booking?.id || null,
      error: String(error?.message || error),
    }));
    return { ok: false, error: String(error?.message || error), sent };
  }
}
