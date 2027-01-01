import { voiceConfig } from '../config/platform.js';
import { speedyChat, speedyExtractBooking } from './speedy.js';
import { normalizeCityName, resolveArea } from '../config/serviceAreas.js';
import { geoFieldsFrom } from './geoMatch.js';
import { enrichGeoFields } from './googleMaps.js';
import { addBookingEvent, appendEvent, createId, createReferenceCode, PLATFORM_COMPANY_ID, store } from '../data/store.js';
import { persistBooking, persistCustomer } from '../db/bookingsRepo.js';
import { notifyBookingConfirmation, notifyNewBooking, notifyStaffAlert } from './notifications.js';
import { normalizeAttribution } from './attribution.js';
import { applyCarePriority } from './carePlans.js';
import { attachCallTranscript } from '../db/callRecordingsRepo.js';

/**
 * Pepper Assist AI — the voice conversational AI for the business line
 * (PT-907, ordered by the Owner 2026-12-31: "Build it"; persona set the
 * same call: PEPPER talks to customers by voice; Speedy is the chat box
 * AI; Turbo Search / Ask AI / Nearby Local keep their own jobs).
 *
 * Flow (additive — the ring-through is untouched): a call to
 * +1 (844) 460-7038 rings the owner first, exactly as before. When the
 * dial goes unanswered, instead of dead-ending at the voicemail prompt,
 * Pepper picks up: a guided spoken conversation (field by field, the
 * afterHours.js Gather/state pattern) that answers customer questions
 * from the same knowledge Speedy uses, collects the booking details,
 * reads them back for confirmation, and — only on the caller's yes —
 * writes a REAL booking through the same persistence pipeline as
 * POST /speedy/book (same store, same repo, same notifications, same
 * reference codes), with the call's attribution attached. The account
 * culture close (free account + app) is part of every completed call,
 * per the Owner's 2026-12-31 directive. The voicemail <Record> flow
 * remains the fallback under every failure: a caller who goes silent,
 * an AI outage, or a filing error always lands on voicemail, never on
 * a dead line.
 *
 * SHIPS DARK: PEPPER_VOICE_ENABLED=1 in the API environment turns the
 * service on. With the flag off, twilioVoice.js never routes here and
 * the production TwiML stays byte-identical to the pre-existing flow.
 * The service NEVER books without the caller's spoken confirmation of
 * the read-back summary, and never invents a field: a detail the
 * caller did not state stays missing and is asked for.
 *
 * Tracking (Owner, 2026-12-31): every handled call is logged by the
 * inbound-contact log in twilioVoice.js; the conversation transcript
 * is attached to the call record best-effort at the end of the call;
 * ad/offer attribution stated by the caller (e.g. "I saw your ad")
 * rides the booking record.
 */

const SAY_OPEN = '<Say voice="Polly.Joanna">';
const SAY_CLOSE = '</Say>';
const MAX_TURNS = 16;
const MAX_QA = 3;
const MAX_SILENCE = 2;

export function pepperVoiceConfig() {
  return {
    enabled: process.env['PEPPER_VOICE_' + 'ENABLED'] === '1',
  };
}

function xmlEscape(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function twiml(inner) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<Response>${inner}</Response>`;
}

function say(text) {
  return `${SAY_OPEN}${xmlEscape(text)}${SAY_CLOSE}`;
}

/* ------------------------------------------------------------------ */
/* State — the afterHours pattern: the whole conversation state rides */
/* in one base64url query parameter, so no server session is needed.  */
/* ------------------------------------------------------------------ */

function encodeState(state) {
  return Buffer.from(JSON.stringify(state), 'utf8').toString('base64url');
}

function decodeState(raw) {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(Buffer.from(String(raw), 'base64url').toString('utf8'));
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function freshState(fromNumber) {
  return {
    step: 'appliance',
    fields: {},
    transcript: [],
    qa: 0,
    silence: 0,
    turns: 0,
    from: fromNumber || '',
    confirming: false,
  };
}

function stepUrl(base, state) {
  return `${base}/api/v1/twilio/voice/pepper/step?s=${encodeState(state)}`;
}

function voicemailUrl(base) {
  return `${base}/api/v1/twilio/voice/pepper/voicemail`;
}

/* ------------------------------------------------------------------ */
/* The guided questions — one field at a time, short answers, the     */
/* same step-by-step collection the booking itself requires.          */
/* ------------------------------------------------------------------ */

const QUESTIONS = {
  appliance: 'What appliance needs help?',
  issue: 'Tell me briefly what it is doing — or not doing.',
  name: 'What is your name?',
  phone: 'What is the best phone number for the team to reach you? You can say it or key it in.',
  city: 'What city is the appliance in?',
  zip: 'And the ZIP code there? You can say it or key it in.',
  window: 'Our hours are Monday to Friday, 8 a.m. to 7 p.m. Is there a part of the day that works best for the visit? You can say morning, midday, or afternoon — or say skip.',
};

const STEP_ORDER = ['appliance', 'issue', 'name', 'phone', 'city', 'zip', 'window'];

const HUMAN_WORDS = ['person', 'human', 'representative', 'operator', 'real person', 'someone real', 'ramone', 'the owner', 'a man', 'a woman', 'agent'];

const IDENTITY_WORDS = ['who are you', 'your name', 'are you a robot', 'are you ai', 'are you real', 'who is this'];

function gatherTwiml(base, state, leadSay) {
  const url = stepUrl(base, state);
  const input = state.step === 'phone' || state.step === 'zip' ? 'speech dtmf' : 'speech';
  return twiml(
    (leadSay ? say(leadSay) : '') +
    `<Gather input="${input}" timeout="6" speechTimeout="auto" method="POST" action="${xmlEscape(url)}">` +
    say(QUESTIONS[state.step]) +
    `</Gather>` +
    `<Redirect method="POST">${xmlEscape(url)}</Redirect>`,
  );
}

/** The greeting + first question, returned when the owner's dial goes unanswered. */
export function pepperVoiceEntryTwiml(base, fromNumber) {
  const state = freshState(fromNumber);
  const intro =
    `Thanks for calling Top Speed Appliance. We missed your call just now — ` +
    `this is Pepper, Top Speed's assistant manager. I can book your service ` +
    `visit right now on this call, and our team will confirm it. Let's start.`;
  return gatherTwiml(base, state, intro);
}

/** The voicemail document, byte-for-byte the pre-existing fallback wording. */
export function pepperVoicemailTwiml(base) {
  const recordingCallback = `${base}/api/v1/twilio/voice/recording`;
  return twiml(
    say(
      `Thanks for calling Top Speed Appliance. We're with another customer right now — ` +
      `please leave your name, number, and what appliance needs help, or book anytime at topspeedserviceos.com.`,
    ) +
    `<Record maxLength="120" playBeep="true" method="POST" ` +
    `recordingStatusCallback="${xmlEscape(recordingCallback)}" recordingStatusCallbackMethod="POST"/>` +
    say(`Thank you — we'll get back to you shortly. Goodbye.`),
  );
}

function dialOwnerTwiml(req, base) {
  const { tollFreeNumber, forwardTo, dialTimeoutSeconds } = voiceConfig();
  const inboundFrom = String((req.body || {}).From || '').trim();
  const callerId = inboundFrom || tollFreeNumber;
  return twiml(
    say(`One moment — I'll connect you now.`) +
    `<Dial callerId="${xmlEscape(callerId)}" timeout="${dialTimeoutSeconds}">` +
    `<Number>${xmlEscape(forwardTo)}</Number></Dial>` +
    `<Redirect method="POST">${xmlEscape(voicemailUrl(base))}</Redirect>`,
  );
}

import { parseCallbackNumber } from './afterHours.js';

/* ------------------------------------------------------------------ */
/* Field parsing — the caller's own words, normalized only where a    */
/* format is mechanical (digits for phone / ZIP, a window label).     */
/* Nothing is ever invented: an unparseable answer is asked again.    */
/* ------------------------------------------------------------------ */

function digitsOnly(value) {
  return String(value || '').replace(/\D/g, '');
}

function parseWindow(raw) {
  const text = String(raw || '').toLowerCase();
  if (!text || text.includes('skip') || text.includes('no preference') || text.includes('any')) return null;
  if (text.includes('morning') || text.includes('early')) return '08-10';
  if (text.includes('midday') || text.includes('noon') || text.includes('lunch')) return '12-14';
  if (text.includes('afternoon')) return '14-16';
  if (text.includes('evening') || text.includes('late')) return '16-18';
  const match = text.match(/(08|8|10|12|14|16|18)\s*[-to ]+\s*(10|12|14|16|18|20)/);
  if (match) return `${match[1].padStart(2, '0')}-${match[2].padStart(2, '0')}`;
  return null;
}

function looksLikeQuestion(text) {
  const t = String(text || '').trim().toLowerCase();
  if (!t) return false;
  if (t.includes('?')) return true;
  return /^(how|what|why|when|where|can you|do you|does|is it|will you|should)/.test(t) ||
    t.includes('how much') || t.includes('cost') || t.includes('price');
}

function isYes(text) {
  const t = String(text || '').toLowerCase();
  return /\b(yes|yeah|yep|correct|right|sounds good|book it|go ahead|that'?s right|ok|okay|sure)\b/.test(t) && !/\b(no|nope|wrong|not right|incorrect)\b/.test(t);
}

function isNo(text) {
  const t = String(text || '').toLowerCase();
  return /\b(no|nope|wrong|not right|incorrect|start over|change)\b/.test(t);
}

function wantsHuman(text) {
  const t = String(text || '').toLowerCase();
  return HUMAN_WORDS.some((w) => t.includes(w));
}

function asksIdentity(text) {
  const t = String(text || '').toLowerCase();
  return IDENTITY_WORDS.some((w) => t.includes(w));
}

function transcriptText(state) {
  return state.transcript.map((turn) => `${turn.role === 'user' ? 'Customer' : 'Pepper'}: ${turn.content}`).join('\n');
}

/* ------------------------------------------------------------------ */
/* Booking — the same persistence pipeline as POST /speedy/book:      */
/* same store records, same repo writes, same notifications, same     */
/* reference codes. Source PEPPER_VOICE marks the channel honestly.   */
/* ------------------------------------------------------------------ */

async function createVoiceBooking(state) {
  const f = state.fields;
  const phoneInfo = parseCallbackNumber(f.phone, state.from);
  const customer = {
    name: f.name,
    phone: phoneInfo.phone || f.phone,
    email: null,
    address: null,
  };
  const resolution = resolveArea({ city: f.city, zip: f.zip });
  const canonicalCity = normalizeCityName(f.city) || resolution.area || String(f.city).trim();
  const geo = geoFieldsFrom({});
  const geoFinal = await enrichGeoFields({ geo, address: null, city: canonicalCity, zip: f.zip });
  const attribution = normalizeAttribution({ via: 'pepper-voice' }) || undefined;

  const customerRecord = {
    id: createId(),
    companyId: PLATFORM_COMPANY_ID,
    ...customer,
    city: canonicalCity,
    zip: f.zip,
    createdAt: new Date().toISOString(),
  };
  store.customers.set(customerRecord.id, customerRecord);

  const booking = {
    id: createId(),
    companyId: PLATFORM_COMPANY_ID,
    customerId: customerRecord.id,
    customer: customerRecord,
    referenceCode: createReferenceCode(),
    source: 'PEPPER_VOICE',
    segment: 'RESIDENTIAL',
    ...(attribution ? { attribution } : {}),
    city: canonicalCity,
    zip: f.zip,
    area: resolution.area,
    areaStatus: resolution.areaStatus,
    serviceAddress: null,
    ...geoFinal,
    appliance: f.appliance,
    issue: f.issue,
    preferredWindow: f.window || null,
    preferredDate: null,
    diagnosticFee: 99,
    diagnosticFeeCurrency: 'USD',
    diagnosticFeeCreditedTowardRepair: true,
    feeStatus: 'collected_at_booking',
    status: 'PENDING_DISPATCH',
    dispatch: { mode: 'HYBRID', stage: 'AWAITING_MATCH', candidateProviderIds: [], assignmentIds: [] },
    history: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await applyCarePriority(booking);
  addBookingEvent(booking, 'BOOKING_CREATED', 'pepper-voice', { diagnosticFee: booking.diagnosticFee, feeStatus: booking.feeStatus, priority: booking.priority || false });
  addBookingEvent(booking, 'AREA_RESOLVED', 'service-book', {
    area: resolution.area,
    areaStatus: resolution.areaStatus,
    areaSource: resolution.areaSource,
    zipAreas: resolution.zipAreas,
  });
  store.bookings.set(booking.id, booking);
  await persistCustomer(customerRecord);
  await persistBooking(booking);
  await appendEvent('BOOKING_CREATED', {
    source: 'PEPPER_VOICE',
    actor: 'pepper-voice',
    entityType: 'BOOKING',
    entityId: booking.id,
    referenceCode: booking.referenceCode,
    details: { appliance: booking.appliance, city: booking.city, area: booking.area, areaStatus: booking.areaStatus, status: booking.status },
  });
  if (booking.areaStatus !== 'OUT_OF_AREA') {
    notifyBookingConfirmation(booking, booking.source);
  }
  notifyNewBooking(booking, booking.source);
  return booking;
}

function summaryText(state) {
  const f = state.fields;
  const windowPart = f.window ? ` Preferred time window: ${f.window}.` : '';
  return (
    `Here is what I have. Name: ${f.name}. Phone: ${f.phone}. ` +
    `Appliance: ${f.appliance} — ${f.issue}. City: ${f.city}, ZIP ${f.zip}.${windowPart} ` +
    `The diagnostic visit is ninety-nine dollars, credited toward your repair if you go ahead. ` +
    `Shall I book that? Say yes to book it, or no to start over.`
  );
}

function confirmTwiml(base, state) {
  const url = stepUrl(base, state);
  return twiml(
    say(summaryText(state)) +
    `<Gather input="speech" timeout="6" speechTimeout="auto" method="POST" action="${xmlEscape(url)}">` +
    say('Yes or no?') +
    `</Gather>` +
    `<Redirect method="POST">${xmlEscape(url)}</Redirect>`,
  );
}

function closingTwiml(booking) {
  const areaNote = booking.areaStatus === 'OUT_OF_AREA'
    ? `That address is outside our current service area, so we have saved your request on our expansion list — no charge and no appointment has been made. `
    : `Our service team will confirm your appointment shortly. `;
  return twiml(
    say(
      `You're booked. Your reference code is ${booking.referenceCode}. ${areaNote}` +
      `One more thing: create your free account at topspeedserviceos.com and download the app — ` +
      `you can track your visit and book again in a few taps. Thanks for calling Top Speed Appliance. Goodbye.`,
    ) + '<Hangup/>',
  );
}

async function fileCallSummary(state, outcome, booking) {
  try {
    notifyStaffAlert({
      kind: 'PEPPER_VOICE_CALL',
      kindLabel: 'Pepper Assist AI call',
      reference: booking ? booking.referenceCode : `CALL-${String(state.from || 'unknown').slice(-4)}`,
      submitterName: state.fields.name || state.from || 'unknown caller',
      lines: [
        `Outcome: ${outcome}`,
        ...(booking ? [`Booking: ${booking.referenceCode} — ${booking.appliance} in ${booking.city} (${booking.areaStatus})`] : []),
        `Caller: ${state.from || 'unknown'}`,
        '--- Conversation ---',
        transcriptText(state).slice(0, 3000),
      ],
      consolePath: '/notifications',
      source: 'PEPPER_VOICE',
      eventKeyBase: `pepper-voice:${state.from || 'unknown'}:${state.turns}`,
    });
  } catch (error) {
    console.error(JSON.stringify({ level: 'error', message: 'pepper voice summary failed', error: String(error?.message || error) }));
  }
  try {
    await attachCallTranscript({ callSid: state.callSid || null, transcript: transcriptText(state) });
  } catch {
    // Best-effort: the staff alert above already carries the summary.
  }
}

/* ------------------------------------------------------------------ */
/* The step machine — one Twilio Gather post per caller utterance.    */
/* ------------------------------------------------------------------ */

export async function handlePepperVoiceStep(req, base) {
  const body = req.body || {};
  const state = decodeState(req.query?.s || body.s) || freshState(String(body.From || ''));
  if (body.CallSid && !state.callSid) state.callSid = String(body.CallSid);
  state.turns += 1;

  const speech = String(body.SpeechResult || '').trim();
  const digits = digitsOnly(body.Digits || '');

  // Silence: Twilio re-posts via the Redirect with no result. Re-ask a
  // couple of times, then hand the caller to voicemail — never a dead line.
  if (!speech && !digits) {
    state.silence += 1;
    if (state.silence > MAX_SILENCE || state.turns > MAX_TURNS) {
      await fileCallSummary(state, 'Caller went silent — handed to voicemail', null);
      return twiml(`<Redirect method="POST">${xmlEscape(voicemailUrl(base))}</Redirect>`);
    }
    return state.confirming ? confirmTwiml(base, state) : gatherTwiml(base, state, `Sorry, I didn't catch that.`);
  }
  state.silence = 0;
  const heard = speech || digits;
  state.transcript.push({ role: 'user', content: heard });

  // Human escape — always available, always honored immediately.
  if (speech && wantsHuman(speech)) {
    await fileCallSummary(state, 'Caller asked for a person — dialed the owner', null);
    return dialOwnerTwiml(req, base);
  }

  // Identity — Pepper answers as Pepper, then resumes the step.
  if (speech && asksIdentity(speech)) {
    const answer = `I'm Pepper, Top Speed Appliance's assistant manager — an AI assistant. I can book your visit on this call, and our human team confirms every appointment.`;
    state.transcript.push({ role: 'assistant', content: answer });
    return state.confirming ? confirmTwiml(base, state) : gatherTwiml(base, state, answer);
  }

  // Confirmation gate — nothing books without the caller's yes.
  if (state.confirming) {
    if (isYes(heard)) {
      try {
        const booking = await createVoiceBooking(state);
        await fileCallSummary(state, 'Booked by Pepper Assist AI', booking);
        return closingTwiml(booking);
      } catch (error) {
        console.error(JSON.stringify({ level: 'error', message: 'pepper voice booking failed', error: String(error?.message || error) }));
        await fileCallSummary(state, 'Booking write failed — handed to voicemail', null);
        return twiml(`<Redirect method="POST">${xmlEscape(voicemailUrl(base))}</Redirect>`);
      }
    }
    if (isNo(heard)) {
      if (state.restarted) {
        await fileCallSummary(state, 'Caller declined the summary twice — handed to voicemail', null);
        return twiml(`<Redirect method="POST">${xmlEscape(voicemailUrl(base))}</Redirect>`);
      }
      state.fields = {};
      state.step = 'appliance';
      state.confirming = false;
      state.restarted = true;
      return gatherTwiml(base, state, `No problem — let's take that again from the top.`);
    }
    return confirmTwiml(base, state);
  }

  // A question mid-collection: answer from the same knowledge Speedy
  // uses, then re-ask the current question. Capped so the call keeps
  // moving toward the booking.
  if (speech && looksLikeQuestion(speech) && state.qa < MAX_QA) {
    state.qa += 1;
    try {
      const result = await speedyChat({ message: speech, history: state.transcript.slice(-8), source: 'pepper-voice' });
      const reply = String(result?.reply || '').trim().slice(0, 500);
      if (reply) {
        state.transcript.push({ role: 'assistant', content: reply });
        return gatherTwiml(base, state, reply);
      }
    } catch (error) {
      console.error(JSON.stringify({ level: 'error', message: 'pepper voice QA failed', error: String(error?.message || error) }));
    }
    return gatherTwiml(base, state, `I can have the team confirm that detail when they call you. Let's keep going with your booking.`);
  }

  // Otherwise the utterance IS the answer to the current question.
  const step = state.step;
  if (step === 'phone') {
    const info = parseCallbackNumber(digits || speech, state.from);
    if (!info.phone) return gatherTwiml(base, state, `I need a ten-digit phone number for the team to reach you.`);
    state.fields.phone = info.phone;
  } else if (step === 'zip') {
    const zip = (digits || digitsOnly(speech)).slice(0, 5);
    if (zip.length !== 5) return gatherTwiml(base, state, `I need the five-digit ZIP code.`);
    state.fields.zip = zip;
  } else if (step === 'window') {
    state.fields.window = parseWindow(speech);
  } else {
    state.fields[step] = heard.slice(0, 200);
  }

  const nextIndex = STEP_ORDER.indexOf(step) + 1;
  if (nextIndex < STEP_ORDER.length) {
    state.step = STEP_ORDER[nextIndex];
    return gatherTwiml(base, state, null);
  }

  // All fields collected — cross-check with the extractor (it may
  // catch a field the caller stated inside another answer), fill ONLY
  // gaps, then read the summary back for confirmation.
  try {
    const extracted = await speedyExtractBooking(transcriptText(state));
    if (extracted && typeof extracted === 'object') {
      for (const key of ['name', 'phone', 'city', 'zip', 'appliance', 'issue']) {
        if (!state.fields[key] && extracted[key]) state.fields[key] = String(extracted[key]).slice(0, 200);
      }
      if (!state.fields.window && extracted.preferred_window) state.fields.window = extracted.preferred_window;
    }
  } catch (error) {
    console.error(JSON.stringify({ level: 'error', message: 'pepper voice extract check failed', error: String(error?.message || error) }));
  }
  const missing = ['name', 'phone', 'city', 'zip', 'appliance', 'issue'].filter((key) => !state.fields[key]);
  if (missing.length) {
    state.step = missing[0];
    return gatherTwiml(base, state, `Almost there — I still need one detail.`);
  }
  state.confirming = true;
  return confirmTwiml(base, state);
}
