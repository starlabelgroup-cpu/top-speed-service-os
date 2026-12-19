import { store } from '../data/store.js';
import { persistNotification } from '../db/flywheelRepo.js';
import { deliverPushEntry } from './pushNotifications.js';
import { whatsappConfig } from './whatsapp.js';

/**
 * Notification senders — the live drain for the notification outbox.
 *
 * services/notifications.js queues every customer message (booking
 * confirmation, reminder, tech en route, review request, ...) into
 * store.notificationOutbox with a ready-to-send `payload.message`. This
 * module delivers those entries through the real providers:
 *
 *   email → Resend   (RESEND_API_KEY, EMAIL_FROM)
 *           fallback: SendGrid (SENDGRID_API_KEY) when Resend hard-fails
 *   sms   → Twilio   (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER)
 *           fallback: Vonage (VONAGE_API_KEY + VONAGE_API_SECRET) when Twilio hard-fails
 *   whatsapp → Meta WhatsApp Cloud API (WHATSAPP_PHONE_NUMBER_ID +
 *           WHATSAPP_ACCESS_TOKEN; services/whatsapp.js) — no fallback;
 *           the channel itself is owner-flagged off by default and
 *           entries only exist once the flag is on.
 *
 * Each channel delivers through an ordered provider chain: when a
 * provider fails provider-side (network, 5xx, auth, rate limit), the
 * next CONFIGURED provider is tried; a recipient-side validation
 * failure (4xx bad address/number) fails the entry at once — a
 * fallback cannot fix a bad destination. Unconfigured fallbacks are
 * skipped silently (no fallback existing is not an error). Entries
 * record the delivering provider (entry.provider + providerId); with
 * no provider configured on a channel, entries gate with the primary
 * provider's reason code.
 *
 * With a provider unconfigured, its entries stay queued — nothing is lost
 * and nothing pretends to send. Delivery is triggered by
 * POST /notifications/send (staff) or GET /notifications/cron-drain
 * (Vercel Cron, CRON_SECRET-guarded). Entries record SENT/FAILED with the
 * provider's message id or the error, and stay visible in the outbox.
 */

const SUBJECTS = {
  BOOKING_CONFIRMATION: 'Your Top Speed Appliance booking is confirmed',
  APPOINTMENT_REMINDER: 'Reminder: your Top Speed appointment is tomorrow',
  TECH_EN_ROUTE: 'Your Top Speed technician is on the way',
  TRACKING_UPDATE: 'An update on your Top Speed service visit',
  DISPATCH_MATCHED: 'We are assigning your Top Speed technician',
  DISPATCH_APPROVED: 'Your Top Speed technician is assigned',
  REVIEW_REQUEST: 'Speed Reviews: how did we do? Review your Top Speed service',
  REVIEW_REMINDER: 'Speed Reviews: a quick follow-up on your Top Speed service',
  REVIEW_FOLLOWUP: 'Speed Reviews: one last follow-up on your Top Speed service',
  LINK_SEND: 'A link from Top Speed Appliance',
  STAFF_MESSAGE: 'A message from Top Speed Appliance',
  REFERRAL_CODE: 'Your Top Speed Appliance referral code',
  REFERRAL_INVITE: 'You have been invited to Top Speed Appliance',
  REFERRAL_BOOKED: 'Your friend booked with your Top Speed referral code',
  REFERRAL_COMPLETED: 'Your referral completed their Top Speed service',
  REFERRAL_REWARD_APPROVED: 'Your Top Speed referral reward credit is ready',
  REFERRAL_CREDIT_EXPIRING: 'Your Top Speed referral credit expires soon',
  REFERRAL_CREDIT_EXPIRED: 'Your Top Speed referral credit has expired',
  COMMERCIAL_WORK_ORDER_RECEIVED: 'Top Speed commercial work order received',
  PAYMENT_RECEIVED: 'Payment received — Top Speed Appliance',
  SIGN_IN_ALERT: 'New device signed in to your Top Speed staff account',
  BOOKING_RECEIPT: 'Your Top Speed Appliance receipt',
  VIDEO_REQUEST: 'Your Top Speed video consultation',
  SUBMISSION_CONFIRMATION: 'Top Speed Appliance — we received your submission',
  STAFF_SUBMISSION_ALERT: 'Top Speed Appliance — new submission alert',
  ACCOUNT_WELCOME: 'Welcome to Top Speed Appliance',
  SIGNIN_LINK: 'Your Top Speed sign-in link',
  EMAIL_VERIFICATION: 'Verify your Top Speed Appliance account email',
  PASSWORD_RESET: 'Reset your Top Speed Appliance password',
  SIGN_IN_LINK: 'Sign in to Top Speed Service OS',
  PHOTO_DIAGNOSIS: 'Your Top Speed photo diagnosis',
};

function resendConfig() {
  return {
    configured: Boolean(process.env.RESEND_API_KEY),
    apiKey: process.env.RESEND_API_KEY,
    from: process.env.EMAIL_FROM || 'Top Speed Appliance <service@topspeedappliance.net>',
    base: process.env.RESEND_API_BASE || 'https://api.resend.com',
  };
}

function twilioConfig() {
  return {
    configured: Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_PHONE_NUMBER),
    sid: process.env.TWILIO_ACCOUNT_SID,
    token: process.env.TWILIO_AUTH_TOKEN,
    from: process.env.TWILIO_PHONE_NUMBER,
    base: process.env.TWILIO_API_BASE || 'https://api.twilio.com',
  };
}

// ---------------------------------------------------------------------------
// Twilio account state (trial vs upgraded) — read from Twilio itself,
// never assumed. Credential PRESENCE cannot say whether the account is
// a trial (the state lives on Twilio's side and changed on 2026-11-18
// when the owner upgraded), so the account record is probed directly:
// GET /2010-04-01/Accounts/{sid}.json reports type "Trial" or "Full".
// The result is cached for five minutes so console health checks do
// not hammer the provider. Any failure — network, auth, unexpected
// payload — yields null (UNKNOWN): callers must word their copy for
// all three states and never guess. Tests reset the cache between
// stub phases via resetTwilioTrialCache().
// ---------------------------------------------------------------------------
const TWILIO_ACCOUNT_CACHE_MS = 5 * 60 * 1000;
let twilioTrialCache = { trial: null, probedAt: 0 };

export async function twilioTrialState({ force = false } = {}) {
  const config = twilioConfig();
  if (!config.configured) return null;
  const now = Date.now();
  if (!force && twilioTrialCache.probedAt && now - twilioTrialCache.probedAt < TWILIO_ACCOUNT_CACHE_MS) {
    return twilioTrialCache.trial;
  }
  let trial = null;
  try {
    const response = await fetch(`${config.base}/2010-04-01/Accounts/${config.sid}.json`, {
      headers: {
        Authorization: `Basic ${Buffer.from(`${config.sid}:${config.token}`).toString('base64')}`,
      },
    });
    if (response.ok) {
      const body = await response.json().catch(() => ({}));
      if (body?.type === 'Trial') trial = true;
      else if (body?.type === 'Full') trial = false;
    }
  } catch {
    // Provider unreachable from here — the state stays unknown.
  }
  twilioTrialCache = { trial, probedAt: now };
  return trial;
}

export function resetTwilioTrialCache() {
  twilioTrialCache = { trial: null, probedAt: 0 };
}

function sendgridConfig() {
  const apiKey = process.env['SENDGRID' + '_API_KEY'];
  return {
    configured: Boolean(apiKey),
    apiKey,
    from: process.env.EMAIL_FROM || 'Top Speed Appliance <service@topspeedappliance.net>',
    base: process.env['SENDGRID' + '_API_BASE'] || 'https://api.sendgrid.com',
  };
}

function vonageConfig() {
  const apiKey = process.env['VONAGE' + '_API_KEY'];
  const apiSecret = process.env['VONAGE' + '_API_SECRET'];
  return {
    configured: Boolean(apiKey && apiSecret),
    apiKey,
    apiSecret,
    from: process.env['VONAGE' + '_FROM'] || process.env.TWILIO_PHONE_NUMBER || '',
    base: process.env['VONAGE' + '_API_BASE'] || 'https://rest.nexmo.com',
  };
}

/** Bare email address out of a "Name <a@b>" sender identity. */
function extractEmailAddress(from) {
  const match = /<([^>]+)>/.exec(String(from || ''));
  return match ? match[1].trim() : String(from || '').trim();
}

/**
 * The ordered delivery chain per channel. A provider joins the chain
 * only when its credentials are configured — the fallback adapters
 * ship dark and are skipped silently until their keys exist.
 */
function emailChain() {
  return [
    { name: 'resend', configured: resendConfig().configured, send: sendEmail },
    { name: 'sendgrid', configured: sendgridConfig().configured, send: sendEmailViaSendGrid },
  ];
}

function smsChain() {
  return [
    { name: 'twilio', configured: twilioConfig().configured, send: sendSms },
    { name: 'vonage', configured: vonageConfig().configured, send: sendSmsViaVonage },
  ];
}

function whatsappChain() {
  return [
    { name: 'meta-whatsapp', configured: whatsappConfig().configured, send: sendWhatsApp },
  ];
}

function chainFor(channel) {
  if (channel === 'email') return emailChain();
  if (channel === 'sms') return smsChain();
  if (channel === 'whatsapp') return whatsappChain();
  return [];
}

/** True when at least one provider on the channel is configured. */
export function channelConfigured(channel) {
  return chainFor(channel).some((provider) => provider.configured);
}

/**
 * The full provider chain per channel, in delivery order, as
 * [{ provider, configured }] — configuration PRESENCE only.
 */
export function providersStatus() {
  const chainView = (providers) => providers.map(({ name, configured }) => ({ provider: name, configured }));
  return { email: chainView(emailChain()), sms: chainView(smsChain()), whatsapp: chainView(whatsappChain()) };
}

/** Normalize a US phone number to E.164 (+1XXXXXXXXXX) for Twilio. */
export function normalizePhone(to) {
  const digits = String(to || '').replace(/\D/g, '');
  if (String(to || '').trim().startsWith('+')) return `+${digits}`;
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  return digits ? `+${digits}` : to;
}

async function sendEmail(entry) {
  const config = resendConfig();
  const subject = entry.payload?.subject || SUBJECTS[entry.template] || 'Top Speed Appliance';
  const text = entry.payload?.message || '';
  const response = await fetch(`${config.base}/emails`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: config.from,
      to: [entry.to],
      subject,
      text,
      // "On My Way" alert (A3): the tech's real profile photo rides
      // the email as an attachment when the payload carries one.
      ...(entry.payload?.photoAttachment?.contentBase64
        ? {
            attachments: [
              {
                filename: entry.payload.photoAttachment.filename || 'photo.jpg',
                content: entry.payload.photoAttachment.contentBase64,
              },
            ],
          }
        : {}),
    }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const providerError = new Error(body?.message || `Resend error ${response.status}`);
    providerError.httpStatus = response.status;
    throw providerError;
  }
  return body.id || null;
}

async function sendSms(entry) {
  const config = twilioConfig();
  const form = new URLSearchParams({
    From: config.from,
    To: normalizePhone(entry.to),
    Body: entry.payload?.message || '',
  });
  // "On My Way" alert (A3): a payload mediaUrl turns the text into an
  // MMS carrying the tech's real profile photo (Twilio fetches the
  // capability URL; no URL in the payload = plain SMS, as before).
  if (entry.payload?.mediaUrl) form.set('MediaUrl', entry.payload.mediaUrl);
  const response = await fetch(`${config.base}/2010-04-01/Accounts/${config.sid}/Messages.json`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${config.sid}:${config.token}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form.toString(),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const providerError = new Error(body?.message || `Twilio error ${response.status}`);
    providerError.httpStatus = response.status;
    // Twilio 21211 / 21401 mean the destination number itself is
    // invalid — recipient-side, no fallback can fix it. Other errors
    // (e.g. 21608, the trial verified-numbers restriction) are
    // provider-side and fall through to the next provider.
    if (body?.code === 21211 || body?.code === 21401) providerError.validation = true;
    throw providerError;
  }
  // Twilio can accept the API call (HTTP 201) yet report the message
  // itself as failed/undeliverable in the create response — e.g.
  // error_code 30032 when a toll-free number's messaging verification
  // is rejected and the message is blocked. That is a provider-side
  // rejection, not a send: surface it (validation = false, so the
  // chain may still try the fallback provider) instead of letting
  // callers report a code as "sent" that never left Twilio. Async
  // delivery failures after a genuinely queued message cannot be
  // known here — flows that send codes therefore always keep a
  // second channel one tap away.
  if (body?.error_code || body?.status === 'failed' || body?.status === 'undelivered') {
    const providerError = new Error(body?.error_message || `Twilio message ${body?.status || 'rejected'}${body?.error_code ? ` (error ${body.error_code})` : ''}`);
    providerError.httpStatus = 422;
    providerError.providerCode = body?.error_code || null;
    providerError.validation = false;
    throw providerError;
  }
  return body.sid || null;
}

/**
 * WhatsApp via the Meta Cloud API. Template entries (payload carries
 * templateName + templateParams) send as WhatsApp utility templates —
 * the only business-initiated shape Meta allows; plain entries send
 * as free-form session texts, which Meta delivers only inside the
 * 24-hour window after the customer's own message and rejects
 * outside it (the rejection is recorded FAILED with Meta's error).
 * The recipient is digits-only international format, per the API.
 */
async function sendWhatsApp(entry) {
  const config = whatsappConfig();
  const payload = entry.payload || {};
  const to = normalizePhone(entry.to).replace(/\D/g, '');
  const body = { messaging_product: 'whatsapp', recipient_type: 'individual', to };
  if (payload.templateName) {
    body.type = 'template';
    body.template = { name: payload.templateName, language: { code: payload.templateLanguage || 'en_US' } };
    const params = Array.isArray(payload.templateParams) ? payload.templateParams : [];
    if (params.length) {
      body.template.components = [{
        type: 'body',
        parameters: params.map((text) => ({ type: 'text', text: String(text) })),
      }];
    }
  } else {
    body.type = 'text';
    body.text = { body: payload.message || '', preview_url: false };
  }
  const response = await fetch(`${config.base}/${config.version}/${config.phoneNumberId}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const providerError = new Error(data?.error?.message || `WhatsApp error ${response.status}`);
    providerError.httpStatus = response.status;
    if (data?.error?.code) providerError.providerCode = data.error.code;
    throw providerError;
  }
  return data?.messages?.[0]?.id || null;
}

async function sendEmailViaSendGrid(entry) {
  const config = sendgridConfig();
  const subject = entry.payload?.subject || SUBJECTS[entry.template] || 'Top Speed Appliance';
  const text = entry.payload?.message || '';
  const response = await fetch(`${config.base}/v3/mail/send`, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + config.apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: entry.to }] }],
      from: { email: extractEmailAddress(config.from), name: 'Top Speed Appliance' },
      subject,
      content: [{ type: 'text/plain', value: text }],
      ...(entry.payload?.photoAttachment?.contentBase64
        ? {
            attachments: [
              {
                content: entry.payload.photoAttachment.contentBase64,
                filename: entry.payload.photoAttachment.filename || 'photo.jpg',
                type: entry.payload.photoAttachment.mime || 'image/jpeg',
                disposition: 'attachment',
              },
            ],
          }
        : {}),
    }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const providerError = new Error(body?.errors?.[0]?.message || `SendGrid error ${response.status}`);
    providerError.httpStatus = response.status;
    throw providerError;
  }
  return response.headers.get('x-message-id') || null;
}

async function sendSmsViaVonage(entry) {
  const config = vonageConfig();
  const response = await fetch(`${config.base}/sms/json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: config.apiKey,
      api_secret: config.apiSecret,
      from: config.from,
      to: normalizePhone(entry.to).replace(/^\+/, ''),
      text: entry.payload?.message || '',
    }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const providerError = new Error(body?.['error-text'] || `Vonage error ${response.status}`);
    providerError.httpStatus = response.status;
    throw providerError;
  }
  const message = body?.messages?.[0];
  if (!message || String(message.status) !== '0') {
    const providerError = new Error(message?.['error-text'] || 'Vonage rejected the message');
    // Vonage status 6 = invalid destination number: recipient-side.
    if (String(message?.status) === '6') providerError.validation = true;
    throw providerError;
  }
  return message['message-id'] || null;
}

/**
 * Whether a provider failure is recipient-side (bad address/number).
 * Those fail the entry immediately — no fallback provider can deliver
 * to an invalid destination. Everything else (network errors, 5xx,
 * auth 401/403, rate limit 429, provider restrictions) is
 * provider-side and falls through to the next configured provider.
 */
function isValidationFailure(error) {
  if (error?.validation === true) return true;
  if (error?.validation === false) return false;
  const status = error?.httpStatus;
  if (!status) return false;
  if (status === 401 || status === 403 || status === 429) return false;
  return status >= 400 && status < 500;
}

/** Attempt delivery of one outbox entry. Mutates the entry's status fields. */
export async function deliverEntry(entry) {
  // Web Push (2026-11-20): the third channel has its own delivery
  // service (VAPID config, dead-subscription revocation); the outcome
  // shape and status discipline are the same as email/SMS.
  if (entry.channel === 'push') {
    return deliverPushEntry(entry);
  }
  const isEmail = entry.channel === 'email';
  const isSms = entry.channel === 'sms';
  const isWhatsApp = entry.channel === 'whatsapp';
  if (!isEmail && !isSms && !isWhatsApp) {
    // Internal feed entries (Service Setters' in-platform queue) are
    // never routed to a provider — they exist only in the outbox.
    return { result: 'skipped', reason: `channel ${entry.channel} is an internal feed entry` };
  }
  const chain = chainFor(entry.channel).filter((provider) => provider.configured);
  if (!chain.length) {
    // Truthful gating: with no provider configured on the channel, the
    // entry stays on record as GATED with the primary provider's
    // machine-readable reason — never marked sent, never dropped.
    entry.status = 'GATED';
    entry.reason = isEmail ? 'RESEND_NOT_CONFIGURED' : isSms ? 'TWILIO_NOT_CONFIGURED' : 'WHATSAPP_NOT_CONFIGURED';
    entry.error = null;
    return { result: 'gated', reason: entry.reason };
  }

  entry.attempts = (entry.attempts || 0) + 1;
  const tried = [];
  let lastError = null;
  let lastProvider = null;
  for (const provider of chain) {
    try {
      const providerId = await provider.send(entry);
      entry.status = 'SENT';
      entry.sentAt = new Date().toISOString();
      entry.provider = provider.name;
      entry.providerId = providerId;
      entry.error = null;
      entry.reason = null;
      if (tried.length) entry.providerAttempts = tried;
      return { result: 'sent', providerId, provider: provider.name };
    } catch (error) {
      lastError = error;
      lastProvider = provider.name;
      tried.push({ provider: provider.name, error: String(error?.message || error) });
      // A bad recipient fails at once — fallback cannot fix it.
      if (isValidationFailure(error)) break;
    }
  }
  entry.status = 'FAILED';
  entry.provider = lastProvider;
  entry.providerId = null;
  entry.error = String(lastError?.message || lastError);
  if (tried.length > 1) entry.providerAttempts = tried;
  return { result: 'failed', error: entry.error, provider: lastProvider };
}

const QUEUED_STATUSES = new Set(['QUEUED_SIMULATED', 'QUEUED']);

/** Deliver every queued outbox entry whose provider is configured. */
export async function drainOutbox() {
  const summary = { sent: 0, failed: 0, skipped: 0, gated: 0 };
  for (const entry of store.notificationOutbox) {
    if (!QUEUED_STATUSES.has(entry.status)) continue;
    const outcome = await deliverEntry(entry);
    // Persist the delivery outcome (SENT/FAILED + provider id) so the
    // outbox record in the database matches what actually happened.
    await persistNotification(entry).catch(() => {});
    summary[outcome.result] = (summary[outcome.result] || 0) + 1;
  }
  return summary;
}

/**
 * Deliver a specific batch of entries — used by the opportunistic
 * on-queue drain in services/notifications.js so alerts follow new
 * submissions immediately, without touching the historical backlog.
 */
export async function drainEntries(entries) {
  const summary = { sent: 0, failed: 0, skipped: 0, gated: 0 };
  for (const entry of entries || []) {
    if (!QUEUED_STATUSES.has(entry.status)) continue;
    const outcome = await deliverEntry(entry);
    await persistNotification(entry).catch(() => {});
    summary[outcome.result] = (summary[outcome.result] || 0) + 1;
  }
  return summary;
}

// Resend-verified sending domains (verified 2026-12-14 via the Resend
// domains API; all three sending-enabled). Update this list only from
// a fresh Resend domains read — never from memory.
export const VERIFIED_EMAIL_DOMAINS = [
  'topspeedappliance.net',
  'topspeedserviceos.com',
  'updates.topspeedapplianceservice.com',
];

/**
 * Channel health for the staff Notifications console: configuration
 * PRESENCE only — no secret values ever leave the server. The email
 * `from` address is public sender identity, so it is reported as-is;
 * `fromVerifiedDomain` flags whether sends originate from a
 * Resend-verified domain. Verified 2026-12-14 (all sending enabled):
 * topspeedappliance.net, topspeedserviceos.com, and
 * updates.topspeedapplianceservice.com. The old updates-only check
 * was stale — the .net domain verified 2026-11-16/17 and delivered
 * mail Dec 8-11, yet the console still warned it would be rejected.
 * The SMS trial flag is NOT derivable from configuration — callers
 * pass the live probe result (twilioTrialState()): true = Twilio
 * reports a trial account, false = Twilio reports a full account,
 * null = not probed / unknown. Nothing here hardcodes the state.
 */
export function channelHealth({ smsTrial = null } = {}) {
  const email = resendConfig();
  const sms = twilioConfig();
  const whatsapp = whatsappConfig();
  const eChain = emailChain();
  const sChain = smsChain();
  const wChain = whatsappChain();
  const chainView = (providers) => providers.map(({ name, configured }) => ({ provider: name, configured }));
  return {
    email: {
      provider: 'resend',
      configured: eChain.some((provider) => provider.configured),
      from: email.from,
      verifiedDomains: VERIFIED_EMAIL_DOMAINS,
      fromVerifiedDomain: VERIFIED_EMAIL_DOMAINS.some(
        (domain) => new RegExp(`@${domain.replace(/\./g, '\\.')}>(\\s*)$|@${domain.replace(/\./g, '\\.')}$`).test((email.from || '').trim()),
      ),
      chain: chainView(eChain),
    },
    sms: {
      provider: 'twilio',
      configured: sChain.some((provider) => provider.configured),
      from: sms.from || null,
      trial: smsTrial,
      chain: chainView(sChain),
    },
    whatsapp: {
      provider: 'meta-whatsapp',
      configured: wChain.some((provider) => provider.configured),
      from: whatsapp.displayNumber || null,
      chain: chainView(wChain),
    },
  };
}
