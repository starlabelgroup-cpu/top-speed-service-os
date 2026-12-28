import { Router } from 'express';
import { z } from 'zod';
import { speedyChat, speedyDiagnose, speedyExtractBooking, speedyExtractBulk, speedyStatus } from '../services/speedy.js';
import { logAiActivity } from '../services/aiSearchActivity.js';
import { governanceGate } from '../services/speedyPolicy.js';
import { composeFallbackAnswer } from '../knowledge/index.js';
import { normalizeCityName, resolveArea } from '../config/serviceAreas.js';
import { geoFieldsFrom } from '../services/geoMatch.js';
import { enrichGeoFields } from '../services/googleMaps.js';
import { addBookingEvent, appendEvent, createId, createReferenceCode, PLATFORM_COMPANY_ID, store } from '../data/store.js';
import { grantConsent } from '../services/consentRegistry.js';
import { persistBooking, persistCustomer } from '../db/bookingsRepo.js';
import { notifyBookingConfirmation, notifyBookingReceipt, notifyNewBooking, notifyPhotoDiagnosis } from '../services/notifications.js';
import { attributionFields, normalizeAttribution } from '../services/attribution.js';
import { recordAdEvent } from '../services/adTracking.js';
import { attachReferralToBooking } from '../services/referrals.js';
import { applyCarePriority } from '../services/carePlans.js';
import { channelConfigured, twilioTrialState } from '../services/senders.js';
import { optionalAuthenticate } from '../middleware/auth.js';
import { intakeRateLimit } from '../middleware/intakeShield.js';
import { honeypotTripped } from '../services/intakeShield.js';
import { getWindowAvailability, newYorkNow } from '../services/availability.js';
import { pulseTalkOptions } from '../services/everywhere.js';
import { isValidDateString } from '../services/bookos.js';
import {
  captureBookingConversion,
  captureChatDiagnosis,
  captureChatExchange,
  captureSafely,
  normalizeChatSessionId,
} from '../services/chatCapture.js';

/**
 * Speedy AI endpoints — public on purpose: the website's Ask Speedy chat
 * serves signed-out customers. Guardrails: the global rate limit, strict
 * input caps, no account data is ever returned, and the OpenAI key stays
 * on the server. The CHAT endpoint always answers (2026-11-15): when the
 * provider is down or unconfigured, the knowledge fallback composes a
 * grounded answer locally and says which layer answered in
 * data.answeredBy. The diagnose/extract endpoints still say so honestly
 * (503) when OPENAI_API_KEY is not configured, instead of faking a read.
 */
const router = Router();

const historyTurn = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1).max(2000),
});

const chatSchema = z.object({
  message: z.string().trim().min(1, 'Message is required').max(2000),
  history: z.array(historyTurn).max(10).optional(),
  // Language hint (2026-11-20, A5): the /es/ pages pass 'es'. Optional —
  // Speedy also detects Spanish from the message itself, and English
  // stays the default when neither signal is present.
  language: z.enum(['en', 'es']).optional(),
  // Chat capture (services/chatCapture.js): a client-issued session id
  // + surface tag so the conversation lands in the database for staff
  // analysis. Both optional — a chat is never rejected over them.
  sessionId: z.string().trim().max(64).optional(),
  source: z.string().trim().max(40).optional(),
});

const diagnoseSchema = z.object({
  imageDataUrl: z
    .string()
    .regex(/^data:image\/(jpeg|jpg|png|webp);base64,/, 'imageDataUrl must be a base64 image data URL')
    .max(4_500_000)
    .optional(),
  imageUrl: z.string().url().max(2000).optional(),
  note: z.string().trim().max(500).optional(),
  sessionId: z.string().trim().max(64).optional(),
  source: z.string().trim().max(40).optional(),
  // Optional customer contact + booking linkage, supplied when the
  // diagnosis is invoked from a signed-in or booking-linked context.
  // The diagnosis alerts fan out to these contacts; without them the
  // customer entries record honestly as NO_RECIPIENT.
  customerName: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(40).optional(),
  email: z.string().email().max(200).optional(),
  bookingReference: z.string().trim().max(40).optional(),
}).refine((data) => data.imageDataUrl || data.imageUrl, {
  message: 'Provide imageDataUrl or imageUrl',
});

function notConfigured(res) {
  return res.status(503).json({
    error: 'Speedy is not configured yet',
    hint: 'Set OPENAI_API_KEY on the API server to enable the AI assistant.',
  });
}

router.get('/speedy/status', (req, res) => {
  return res.json({ data: speedyStatus() });
});

/**
 * Live arrival-window availability (2026-11-20, recommendation A1):
 * the public read behind every customer window picker — the booking
 * form, the homepage wizard, the /app Book step, and Speedy's
 * post-summary window offer. ?date=YYYY-MM-DD (default: today on the
 * business clock). Per-window OPEN/CLOSED only — see
 * services/availability.js for the capacity semantics; nothing here
 * ever blocks a booking.
 */
router.get('/speedy/availability', async (req, res) => {
  const raw = typeof req.query.date === 'string' ? req.query.date : '';
  const date = raw || newYorkNow().date;
  if (!isValidDateString(date)) {
    return res.status(400).json({ error: 'A valid date query (?date=YYYY-MM-DD) is required' });
  }
  const availability = await getWindowAvailability(date);
  return res.json({ data: availability });
});

// PulseTalk (PT-395): labelled sponsored options from the Everywhere
// network, appended to a chat reply only when a PUBLISHED placement
// matches the customer's message. Best-effort by construction — a
// placement lookup failure or no match leaves the reply exactly as
// it was; Speedy's answer itself is never altered by a placement.
async function withPulseTalk(data, message) {
  try {
    const sponsored = await pulseTalkOptions(message);
    if (Array.isArray(sponsored) && sponsored.length) return { ...data, sponsored };
  } catch {
    // Sponsored options must never break or delay the chat contract.
  }
  return data;
}

router.post('/speedy/chat', optionalAuthenticate, async (req, res) => {
  const parsed = chatSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid chat message', details: parsed.error.flatten() });
  }
  const { message, sessionId, source } = parsed.data;
  const userId = req.user?.id || null;

  // ALWAYS-ANSWER (owner rule, 2026-11-15): a customer chat never
  // ends in the 502 "connection snag" because the AI provider failed.
  // The generative path runs when configured; the governance
  // pre-screen answers policy/safety messages deterministically with
  // no provider at all; and ANY provider failure — or Speedy being
  // unconfigured — falls to the knowledge fallback, which composes a
  // grounded answer locally. The snag text now survives only for
  // true browser↔API network failures, which never reach this route.
  let result = null;
  if (speedyStatus().configured) {
    try {
      result = await speedyChat({ ...parsed.data, userId });
    } catch (error) {
      console.error(JSON.stringify({
        level: 'error',
        message: 'speedy chat provider failed — knowledge fallback engaged',
        error: String(error?.message || error),
      }));
    }
  } else {
    result = governanceGate(message, source);
  }

  if (result) {
    logAiActivity({ engine: 'speedy', kind: 'chat', query: message, source: source || 'speedy-chat', provider: result.model || null });
    // Capture AFTER the reply is composed, bounded + error-swallowed:
    // a capture failure can never break or noticeably slow the chat.
    const session = await captureSafely(() =>
      captureChatExchange({ sessionId, source, userId, userMessage: message, assistantReply: result.reply, answeredBy: 'ai' }),
    );
    return res.json({
      data: await withPulseTalk(
        { ...result, answeredBy: 'ai', sessionId: session?.id || normalizeChatSessionId(sessionId) || undefined },
        message,
      ),
    });
  }

  const fallback = composeFallbackAnswer(message, source);
  const session = await captureSafely(() =>
    captureChatExchange({ sessionId, source, userId, userMessage: message, assistantReply: fallback.reply, answeredBy: 'knowledge-fallback' }),
  );
  return res.json({
    data: await withPulseTalk(
      {
        reply: fallback.reply,
        model: null,
        answeredBy: 'knowledge-fallback',
        sessionId: session?.id || normalizeChatSessionId(sessionId) || undefined,
      },
      message,
    ),
  });
});

router.post('/speedy/diagnose', optionalAuthenticate, async (req, res) => {
  if (!speedyStatus().configured) return notConfigured(res);
  const parsed = diagnoseSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid diagnosis request', details: parsed.error.flatten() });
  }
  try {
    const result = await speedyDiagnose({
      imageUrl: parsed.data.imageDataUrl || parsed.data.imageUrl,
      note: parsed.data.note || '',
      source: parsed.data.source,
    });
    // Record that a diagnosis happened in this chat session (+ the
    // note text). The image itself is never stored.
    const session = await captureSafely(() =>
      captureChatDiagnosis({
        sessionId: parsed.data.sessionId,
        source: parsed.data.source,
        userId: req.user?.id || null,
        note: parsed.data.note || '',
        reply: result.reply,
      }),
    );
    // Automated alerts (the Owner's matrix): staff alert + the customer's
    // own copy of the diagnosis result. Contact details come from the
    // payload (signed-in / booking-linked contexts) or the caller's
    // account token; absent details record as NO_RECIPIENT. Alert
    // failures must NEVER affect the diagnosis response.
    try {
      const bookingReference = parsed.data.bookingReference || null;
      const linkedBooking = bookingReference
        ? [...store.bookings.values()].find((b) => String(b.referenceCode || '').toUpperCase() === bookingReference.toUpperCase())
        : null;
      notifyPhotoDiagnosis({
        submitter: {
          name: parsed.data.customerName || linkedBooking?.customer?.name || null,
          phone: parsed.data.phone || linkedBooking?.customer?.phone || null,
          email: parsed.data.email || linkedBooking?.customer?.email || req.user?.email || null,
        },
        diagnosis: result.diagnosis || null,
        reply: result.reply || null,
        note: parsed.data.note || null,
        bookingReference: linkedBooking ? linkedBooking.referenceCode : bookingReference,
        source: 'SPEEDY_PHOTO_DIAGNOSIS',
      });
    } catch (notifyError) {
      console.error(JSON.stringify({ level: 'error', message: 'photo diagnosis notify failed', error: String(notifyError?.message || notifyError) }));
    }
    return res.json({
      data: { ...result, sessionId: session?.id || normalizeChatSessionId(parsed.data.sessionId) || undefined },
    });
  } catch (error) {
    return res.status(502).json({ error: parsed.data.source === 'cleanoutvents' ? 'Speedy could not read that photo — try again, or call 954-931-7997' : 'Speedy could not read that photo — try again, or call (844) 460-7038', detail: String(error?.message || error) });
  }
});

export default router;

/* ------------- Conversation-first booking (customers only) -------------
 * The chat collects the details; the extractor structures them; the
 * customer taps confirm; THIS endpoint creates the real booking — the
 * same record, queue and notifications as the form path. Signed-in app
 * customers book through POST /bookings; this is the guest twin.
 */

const extractSchema = z.object({
  text: z.string().trim().min(3).max(8000),
});

router.post('/speedy/extract-booking', async (req, res) => {
  if (!speedyStatus().configured) return notConfigured(res);
  const parsed = extractSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid extraction request' });
  try {
    const data = await speedyExtractBooking(parsed.data.text);
    return res.json({ data });
  } catch (error) {
    return res.status(502).json({ error: 'Speedy could not read that yet — keep chatting, or call (844) 460-7038', detail: String(error?.message || error) });
  }
});

router.post('/speedy/extract-bulk', async (req, res) => {
  if (!speedyStatus().configured) return notConfigured(res);
  const parsed = extractSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid extraction request' });
  try {
    const data = await speedyExtractBulk(parsed.data.text);
    return res.json({ data });
  } catch (error) {
    return res.status(502).json({ error: 'Speedy could not sort that list yet — try splitting it into shorter lines', detail: String(error?.message || error) });
  }
});

const guestBookingSchema = z.object({
  customer: z.object({
    name: z.string().trim().min(2),
    phone: z.string().trim().min(7),
    email: z.string().email().optional(),
    address: z.string().trim().min(5).optional(),
  }),
  city: z.string().trim().min(2),
  zip: z.string().regex(/^\d{5}$/),
  appliance: z.string().trim().min(2),
  issue: z.string().trim().min(3),
  preferredWindow: z.string().trim().optional(),
  // Live arrival-window picker (2026-11-20, A1): the service day the
  // customer picked with their window (YYYY-MM-DD). A stated
  // preference beside preferredWindow — never an appointment; the
  // office still sets the appointment through Book OS.
  preferredDate: z.string().refine(isValidDateString, { message: 'preferredDate must be a valid YYYY-MM-DD date' }).optional(),
  // Which coordinated booking surface created this: the Speedy chat or
  // the five-step Smart Booking form. Attribution only — same pipeline.
  source: z.enum(['SPEEDY_CHAT', 'WEB_FORM', 'FLAGSHIP_NET', 'APPLIANCE_PLUS']).optional(),
  // ApplianceReferral: the referrer's personal TS-REF-XXXX code, when the
  // guest arrived through a referral link/invite. Normalized (trim +
  // uppercase) and resolved after the booking is created — an unknown
  // code never blocks a booking.
  referralCode: z.string().trim().max(32).transform((value) => value.toUpperCase()).optional(),
  // PT-837 follow-on (APR-20261228-001): optional marketing opt-in given
  // during booking. Recorded in the Consent Registry with evidence when
  // present; absent = no record, no behaviour change.
  marketingConsent: z.object({
    sms: z.boolean().optional(),
    email: z.boolean().optional(),
    statement: z.string().trim().max(300).optional(),
  }).optional(),
  // Chat capture: when this booking came out of a Speedy conversation,
  // the client passes the chat sessionId so the session is marked
  // converted in Chat Insights. Optional; never blocks a booking.
  sessionId: z.string().trim().max(64).optional(),
  // Book by Location (2026-11-23): the optional device-verified geo
  // fields the shared location card / ZIP wizard attach when the
  // customer tapped "Use my location". Every field degrades to
  // undefined on ANY malformed value (.catch) — geo metadata can
  // never fail a booking — and the stored values are re-derived
  // server-side by geoFieldsFrom, never trusted as sent.
  geoCity: z.string().trim().max(80).optional().catch(undefined),
  geoTier: z.string().trim().max(24).optional().catch(undefined),
  geoLat: z.number().min(-90).max(90).optional().catch(undefined),
  geoLng: z.number().min(-180).max(180).optional().catch(undefined),
  // Finer-grained attribution (Fusion absorb Stage 3): landing page,
  // [via:] surface tag, UTM campaign fields. Optional — see
  // services/attribution.js for the accepted shapes.
  ...attributionFields,
});

router.post('/speedy/book', intakeRateLimit('booking'), async (req, res) => {
  const parsed = guestBookingSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid booking', details: parsed.error.flatten() });
  }
  const { customer, city, zip, appliance, issue, preferredWindow, preferredDate, source } = parsed.data;
  const attribution = normalizeAttribution(parsed.data);
  // P-110 Cleanout Vents: a booking attributed via cleanoutvents.com is
  // a dryer vent cleaning — it carries NO $99 diagnostic fee and no vent
  // price is stated anywhere. diagnosticFee 0 + not_collected (null
  // would be coerced back to 99 by the persistence layer).
  const isCleanout = attribution?.via === 'cleanoutvents.com';
  // The success body, shared by the real booking at the bottom of
  // this handler and the intake shield's honeypot discard below —
  // the discard must be indistinguishable from a real success.
  const bookingResponseData = (b) => ({
    referenceCode: b.referenceCode,
    status: b.status,
    city: b.city,
    area: b.area,
    areaStatus: b.areaStatus,
    appliance: b.appliance,
    preferredWindow: b.preferredWindow,
    preferredDate: b.preferredDate ?? null,
    diagnosticFee: isCleanout ? null : 99,
    ...(b.areaStatus === 'OUT_OF_AREA'
      ? {
          areaMessage:
            'That address is outside our current service area, so we have not booked a visit. We saved your request on our expansion list and will reach out if we start serving your area — no charge and no appointment has been made.',
        }
      : {}),
    ...(b.areaStatus === 'AREA_REVIEW'
      ? {
          areaMessage:
            'We have your request. A Service Setter will confirm the exact service area for your address when they call to set your appointment.',
        }
      : {}),
  });
  // Service Book book-by-area: resolve the address into the area model
  // instead of rejecting at the border. Out-of-area requests are
  // recorded on the expansion waitlist — flagged, honestly messaged,
  // never promised service and never sent a booking confirmation with
  // service terms.
  const resolution = resolveArea({ city, zip });
  const canonicalCity = normalizeCityName(city) || resolution.area || city.trim();
  // Book by Location: server-derived geo fields (nulls when the
  // customer never tapped "Use my location"). The area model above
  // stays authoritative for coverage — geo is dispatch metadata.
  const geo = geoFieldsFrom(parsed.data);

  // Intake shield (2026-11-19): honeypot — a filled hidden field is
  // an automated form-filler. Answer with the same 201 shape a real
  // booking gets, but create NO customer, NO booking, and queue NO
  // notification.
  if (honeypotTripped(req.body)) {
    return res.status(201).json({
      data: bookingResponseData({
        referenceCode: createReferenceCode(),
        status: 'PENDING_DISPATCH',
        city: canonicalCity,
        area: resolution.area,
        areaStatus: resolution.areaStatus,
        appliance,
        preferredWindow: preferredWindow || null,
        preferredDate: preferredDate || null,
      }),
    });
  }

  // Google Maps enrichment (2026-11-23): with the Maps key set, the
  // street address is geocoded and the real coordinates + place id
  // ride the booking for dispatch and Track My Tech. Runs after the
  // honeypot check so a discarded bot submission never spends a
  // Google call; with no key (or any Google failure) geoFinal IS
  // geo, unchanged.
  const geoFinal = await enrichGeoFields({
    geo,
    address: customer.address,
    city: canonicalCity,
    zip,
  });

  const customerRecord = {
    id: createId(),
    companyId: PLATFORM_COMPANY_ID,
    ...customer,
    city: canonicalCity,
    zip,
    createdAt: new Date().toISOString(),
  };
  store.customers.set(customerRecord.id, customerRecord);

  const booking = {
    id: createId(),
    companyId: PLATFORM_COMPANY_ID,
    customerId: customerRecord.id,
    customer: customerRecord,
    referenceCode: createReferenceCode(),
    source: source || 'SPEEDY_CHAT',
    segment: 'RESIDENTIAL',
    ...(attribution ? { attribution } : {}),
    city: canonicalCity,
    zip,
    area: resolution.area,
    areaStatus: resolution.areaStatus,
    serviceAddress: customer.address || null,
    ...geoFinal,
    appliance,
    issue,
    preferredWindow: preferredWindow || null,
    preferredDate: preferredDate || null,
    diagnosticFee: isCleanout ? 0 : 99,
    diagnosticFeeCurrency: 'USD',
    diagnosticFeeCreditedTowardRepair: !isCleanout,
    feeStatus: isCleanout ? 'not_collected' : 'collected_at_booking',
    status: 'PENDING_DISPATCH',
    dispatch: { mode: 'HYBRID', stage: 'AWAITING_MATCH', candidateProviderIds: [], assignmentIds: [] },
    history: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  // Care Plan priority (2026-11-20): a member's booking is stamped
  // priority before it is stored, so the setter queue shows the flag
  // from the first read. Fail-soft by design (the referral idiom).
  await applyCarePriority(booking);
  addBookingEvent(booking, 'BOOKING_CREATED', booking.source === 'SPEEDY_CHAT' ? 'speedy-chat' : 'web-form', { diagnosticFee: booking.diagnosticFee, feeStatus: booking.feeStatus, priority: booking.priority || false });
  // PT-837: marketing opt-ins given with this booking land in the
  // Consent Registry (evidence: this booking), never silently.
  const mc = parsed.data.marketingConsent;
  if (mc && (mc.sms || mc.email)) {
    const statement = mc.statement || 'Customer opted in to marketing messages during booking';
    if (mc.sms) {
      const rec = grantConsent({ subject: customer.phone, type: 'MARKETING_SMS', channel: 'BOOKING', evidence: { source: 'speedy-book', statement } });
      await appendEvent('consent.granted', { source: 'consent-registry', actor: 'speedy-book', entityType: 'consent', entityId: rec.subject, referenceCode: booking.referenceCode, details: { type: rec.type, channel: rec.channel } });
    }
    if (mc.email && customer.email) {
      const rec = grantConsent({ subject: customer.email, type: 'MARKETING_EMAIL', channel: 'BOOKING', evidence: { source: 'speedy-book', statement } });
      await appendEvent('consent.granted', { source: 'consent-registry', actor: 'speedy-book', entityType: 'consent', entityId: rec.subject, referenceCode: booking.referenceCode, details: { type: rec.type, channel: rec.channel } });
    }
  }
  addBookingEvent(booking, 'AREA_RESOLVED', 'service-book', {
    area: resolution.area,
    areaStatus: resolution.areaStatus,
    areaSource: resolution.areaSource,
    zipAreas: resolution.zipAreas,
  });
  if (geoFinal.geoCity || geoFinal.geoSource === 'GOOGLE_GEOCODE') {
    addBookingEvent(booking, 'GEO_VERIFIED', 'book-by-location', {
      geoCity: geoFinal.geoCity,
      geoTier: geoFinal.geoTier,
      geoLat: geoFinal.geoLat,
      geoLng: geoFinal.geoLng,
      // Coordinate provenance: GOOGLE_GEOCODE (Maps verified the
      // street address) vs CENTROID_MATCH (device position matched
      // to the internal centroids) vs STATED (city/tier only).
      geoSource:
        geoFinal.geoSource ||
        (geoFinal.geoLat != null && geoFinal.geoLng != null ? 'CENTROID_MATCH' : 'STATED'),
      ...(geoFinal.geoPlaceId ? { geoPlaceId: geoFinal.geoPlaceId } : {}),
    });
  }
  store.bookings.set(booking.id, booking);
  await persistCustomer(customerRecord);
  await persistBooking(booking);
  await appendEvent('BOOKING_CREATED', {
    source: booking.source,
    actor: booking.source === 'SPEEDY_CHAT' ? 'speedy-chat' : 'web-form',
    entityType: 'BOOKING',
    entityId: booking.id,
    referenceCode: booking.referenceCode,
    details: { appliance: booking.appliance, city: booking.city, area: booking.area, areaStatus: booking.areaStatus, status: booking.status },
  });
  if (booking.areaStatus !== 'OUT_OF_AREA') {
    notifyBookingConfirmation(booking, booking.source);
  }
  notifyNewBooking(booking, booking.source);
  // Precise ad tracking: booking conversion against the ad token.
  if (attribution?.adService && attribution?.adId) {
    await recordAdEvent('booking', { service: attribution.adService, adId: attribution.adId, token: attribution.adToken }, { bookingRef: booking.referenceCode, appliance: booking.appliance, city: booking.city });
  }
  // ApplianceReferral attribution: tag the booking + open the reward
  // track. Wrapped so a referral problem can never fail a booking.
  if (parsed.data.referralCode) {
    try {
      const result = await attachReferralToBooking({
        code: parsed.data.referralCode,
        booking,
        refereeCustomer: customerRecord,
        source: booking.source,
      });
      if (!result.attached) {
        console.error(JSON.stringify({ level: 'warn', message: 'referral attach skipped', reason: result.reason, code: parsed.data.referralCode }));
      }
    } catch (error) {
      console.error(JSON.stringify({ level: 'error', message: 'referral attach failed', error: String(error?.message || error) }));
    }
  }

  // Chat Insights conversion: mark the originating Speedy session as
  // converted to this booking. Best-effort like every capture step.
  if (parsed.data.sessionId) {
    await captureSafely(() =>
      captureBookingConversion({ sessionId: parsed.data.sessionId, referenceCode: booking.referenceCode }),
    );
  }

  return res.status(201).json({ data: bookingResponseData(booking) });
});

/* ------------- Booking receipt / details by message (Phase D+) -------------
 * Verified exactly like public tracking: reference + the phone on the
 * booking. Email is real today (Resend via the outbox). SMS queues
 * through Twilio — the response NEVER claims a text was delivered; it
 * says queued, adds a not-guaranteed caveat only while Twilio itself
 * reports the account as a trial, or plainly unavailable when Twilio
 * is not configured.
 */
const receiptSchema = z.object({
  reference: z.string().trim().min(4).max(24),
  phone: z.string().trim().min(7).max(24),
  channel: z.enum(['email', 'sms']),
});

router.post('/speedy/send-receipt', async (req, res) => {
  const parsed = receiptSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid receipt request', details: parsed.error.flatten() });
  }
  const ref = parsed.data.reference.toUpperCase();
  const digits = (v) => String(v || '').replace(/\D/g, '').slice(-10);
  const booking = [...store.bookings.values()].find((b) => String(b.referenceCode || '').toUpperCase() === ref);
  if (!booking || digits(booking.customer?.phone) !== digits(parsed.data.phone)) {
    return res.status(404).json({ error: 'No booking found for that reference and phone number' });
  }
  const { channel } = parsed.data;
  if (channel === 'email') {
    if (!booking.customer?.email) {
      return res.status(422).json({ error: 'No email address is on file for this booking', canSms: Boolean(booking.customer?.phone) });
    }
    const entry = notifyBookingReceipt(booking, 'email', 'speedy-receipt');
    const masked = booking.customer.email.replace(/^(.).*(@.*)$/, '$1***$2');
    return res.status(202).json({
      data: { queued: Boolean(entry), channel: 'email', to: masked, status: 'queued', message: `Receipt queued to ${masked} \u2014 it should arrive within a few minutes.` },
    });
  }
  // SMS
  if (!channelConfigured('sms')) {
    return res.status(200).json({
      data: { queued: false, channel: 'sms', unavailable: true, message: 'Texting isn\'t available yet \u2014 email is the reliable option for your receipt and tracking details.' },
    });
  }
  const entry = notifyBookingReceipt(booking, 'sms', 'speedy-receipt');
  const trial = await twilioTrialState();
  return res.status(202).json({
    data: {
      queued: Boolean(entry),
      channel: 'sms',
      status: 'queued',
      message: trial === true
        ? 'Your text is queued \u2014 texting is still in limited trial mode, so delivery isn\'t guaranteed yet. If it doesn\'t arrive shortly, email always works.'
        : 'Your text is queued \u2014 it should arrive within a few minutes. If it doesn\'t, email always works.',
    },
  });
});
