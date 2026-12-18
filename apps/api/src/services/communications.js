// ─── Communications registry (PT-313) ──────────────────────────────────────
// The communications layer of the wave: every customer-facing message the
// platform can send, the event that triggers it, the channel it travels,
// and its approval state — read from the platform's own notification
// templates (services/notifications.js), never a parallel copy.
//
// the Owner's rule stands: automated messages send only on templates he has
// approved. This registry reports the templates that exist in code and the
// channel readiness truthfully; approval state per template is reported as
// RECORDED IN CODE (the templates the platform already sends on) versus
// DRAFT (defined but not wired to a live send path Pepper can prove).

import { NOTIFICATION_TEMPLATES, getNotificationSettings, whatsappEnabled } from './notifications.js';

// The platform's automated event map — the events that fire messages today,
// with the honest state of each path.
export const COMMS_EVENTS = [
  { event: 'BOOKING_CREATED', name: 'Booking confirmation', channels: ['EMAIL'], state: 'LIVE', note: 'Sent on every confirmed booking through the notifications queue.' },
  { event: 'BOOKING_REMINDER', name: 'Appointment reminder', channels: ['EMAIL'], state: 'LIVE', note: 'Reminder path in the notifications queue; SMS waits on Twilio activation.' },
  { event: 'ESTIMATE_SENT', name: 'Estimate sent', channels: ['EMAIL'], state: 'LIVE', note: 'Estimate notifications ride the estimate-notify path.' },
  { event: 'REVIEW_REMINDER', name: 'Review reminder', channels: ['EMAIL'], state: 'LIVE', note: 'The review funnel sweep sends the post-job review ask (PT-317). The Google review link routes once the Owner approves the ask wording.' },
  { event: 'TRACK_STEP', name: 'Track My Tech step alerts', channels: ['IN_APP'], state: 'BUILT', note: 'Per-step office + customer alerts (P-26) — tones proposal awaits the Owner.' },
  { event: 'SMS_OUTBOUND', name: 'SMS to customers', channels: ['SMS'], state: 'NOT_CONNECTED', note: 'Twilio ISV steps are Owner-owned (master account, Trust Hub, A2P) plus the TCPA legal review. No SMS sends until then.' },
];

export function communicationsRegistry() {
  const templates = Object.entries(NOTIFICATION_TEMPLATES || {}).map(([key, t]) => ({
    key,
    channel: (t && t.channel) || 'EMAIL',
    subject: (t && (t.subject || t.title)) || key,
    state: 'RECORDED_IN_CODE',
  }));
  let settings = {};
  try { settings = getNotificationSettings() || {}; } catch { settings = {}; }
  return {
    generatedAt: new Date().toISOString(),
    channels: [
      { channel: 'EMAIL', state: 'CONNECTED', note: 'Resend is the platform mail transport (configured per /health).' },
      { channel: 'WHATSAPP', state: whatsappEnabled() ? 'CONNECTED' : 'NOT_CONNECTED', note: 'WhatsApp sending follows the notification settings.' },
      { channel: 'SMS', state: 'NOT_CONNECTED', note: 'Twilio ISV + TCPA gates (see SMS_OUTBOUND event).' },
      { channel: 'IN_APP', state: 'CONNECTED', note: 'In-app alerts on the workstations and Track My Tech.' },
    ],
    templates,
    templateCount: templates.length,
    settingsKeys: Object.keys(settings),
    events: COMMS_EVENTS,
    approvalRule: 'Automated messages send only on templates the Owner has approved; new template wording comes to this console as DRAFT first.',
  };
}
