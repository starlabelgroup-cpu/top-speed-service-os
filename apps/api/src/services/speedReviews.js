import { appendEvent, store } from '../data/store.js';
import { reviewFunnelLinks } from '../config/platform.js';
import { listReviews } from '../db/reviewsRepo.js';
import { platformEventsRepo } from '../db/platformEventsRepo.js';
import { googleReviewUrl, topReviewsSummary } from './topReviews.js';
import { gbpConnectionState } from './googleReviews.js';
import { providersStatus } from './senders.js';
import { notifyReviewFollowUp } from './notifications.js';

/**
 * SPEED REVIEWS — the unified review system for the Top Speed
 * ecosystem (the Owner's directive, 2026-12-18 20:03 EST: "Upgrade
 * all reviews systems. Call it speed reviews", APR-20261218-036 /
 * PT-658). System Map Area 157; staff console at /speed-reviews.
 *
 * Speed Reviews is ONE named system over the pieces the platform
 * already runs — it adds no second store of customer records and
 * invents nothing:
 *
 *   ASK        the review funnel (services/notifications.js
 *              notifyReviewRequest) fires at job completion on BOTH
 *              completion routes — email + SMS + push through the
 *              real outbox (Resend / Twilio), eventKey-deduped.
 *   REMIND     one reminder at +3 days (services/reviewFunnel.js).
 *   FOLLOW UP  one last friendly follow-up at +10 days
 *              (notifyReviewFollowUp, swept from here) — then the
 *              sequence STOPS. No step ever fires after a review is
 *              recorded or staff stop the case.
 *   TRACK      every ask carries ONE tracked link —
 *              https://topspeedserviceos.com/review/<reference> —
 *              which records the click as a SPEED_REVIEW_CLICK
 *              platform event and lands the customer on the best
 *              live destination: the Google review page when a
 *              verified link exists, otherwise the Pepper Lists
 *              review wall. Never a dead link.
 *   RECORD     a case per completed job, DERIVED at request time
 *              from recorded facts only — the bookings store, the
 *              notification outbox, the reviews repo and platform
 *              events. On-platform reviews land through Pepper
 *              Lists Reviews; Google reviews are recorded by staff
 *              from the live Google profile (SPEED_REVIEW_GOOGLE_
 *              LANDED) until the GBP API connection exists.
 *   REWARD     the $25 thank-you credit (services/topReviews.js)
 *              is unchanged: any rating, once per completed job,
 *              never tied to a positive rating or to Google.
 *
 * THE GOOGLE GATE (recorded plainly, never papered over): the
 * Google Business Profile was DELETED 2026-12-11 on the Owner's
 * order and RECREATED 2026-12-12 on the Owner's order; the Owner
 * then took over the verification step and its outcome has never
 * been observed since. Google issues the review link inside the
 * verified profile, so until a verified live link is configured
 * (GOOGLE_REVIEW_URL or GOOGLE_PLACE_ID) the profile state is
 * HELD_PENDING_VERIFICATION: the Google leg of every ask HOLDS —
 * no Google URL is ever emitted — while the working destinations
 * (Pepper Lists wall + the office feedback page) continue. The
 * moment a real link is configured, the same tracked link starts
 * landing customers on Google with no code change.
 */

export const SPEED_REVIEWS_AREA = 157;

export const SPEED_REVIEW_CLICK_EVENT = 'SPEED_REVIEW_CLICK';
export const SPEED_REVIEW_GOOGLE_LANDED_EVENT = 'SPEED_REVIEW_GOOGLE_LANDED';
export const SPEED_REVIEW_STOPPED_EVENT = 'SPEED_REVIEW_STOPPED';

/** The tracked review link for one booking reference. */
export function speedReviewTrackedUrl(referenceCode) {
  if (!referenceCode) return null;
  return `https://topspeedserviceos.com/review/${encodeURIComponent(referenceCode)}`;
}

/**
 * The one review profile Speed Reviews sends to today. State is
 * derived live from configuration + the GBP connection — never
 * asserted. `gate` carries the plain-language hold reason whenever
 * the link is not live.
 */
export function speedReviewProfile() {
  const reviewUrl = googleReviewUrl();
  const gbp = gbpConnectionState();
  const linkLive = Boolean(reviewUrl);
  return {
    id: 'top-speed-appliance-google',
    name: 'Top Speed Appliance — Google Business Profile',
    destination: 'google',
    reviewUrl: reviewUrl || null,
    linkState: linkLive ? 'LIVE' : 'HELD_PENDING_VERIFICATION',
    gbpConnection: { connected: Boolean(gbp.connected), status: gbp.status || 'not_connected' },
    gate: linkLive
      ? null
      : 'Google Business Profile recreated 2026-12-12 on the Owner\u2019s order; verification outcome unconfirmed \u2014 the Owner took over the verification step and it has not been observed since. Google issues the review link inside the verified profile, so until a verified live link is configured (GOOGLE_REVIEW_URL or GOOGLE_PLACE_ID) the Google leg of every Speed Reviews ask HOLDS: no Google URL is sent, so no customer can be sent to a dead link. The working destinations \u2014 the Pepper Lists review wall and the office feedback page \u2014 continue on every ask, and the tracked link starts landing on Google automatically the moment a real link is configured.',
  };
}

/** Where the tracked link lands a customer right now. */
export function speedReviewLanding() {
  const links = reviewFunnelLinks();
  const google = googleReviewUrl();
  if (google) return { destination: 'google', url: google };
  return { destination: 'pepper-lists', url: links.pepperListsReviewUrl };
}

async function eventsOfType(type) {
  try {
    const rows = await platformEventsRepo.listRecent({ type, limit: 500 });
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

function indexEventsByBooking(events) {
  const map = new Map();
  for (const event of events || []) {
    const bookingId = event?.details?.bookingId || event?.entityId || null;
    if (!bookingId) continue;
    const list = map.get(bookingId) || [];
    list.push(event);
    map.set(bookingId, list);
  }
  return map;
}

const STEP_TEMPLATES = ['REVIEW_REQUEST', 'REVIEW_REMINDER', 'REVIEW_FOLLOWUP'];

/**
 * Derive the Speed Reviews case list from recorded facts. A case
 * exists for every completed booking the funnel has asked (or that
 * has a recorded review) — the case is a VIEW over the single
 * authority records, never a copy of the customer.
 */
export async function listSpeedReviewCases() {
  const [reviews, clickEvents, landedEvents, stopEvents] = await Promise.all([
    listReviews({}),
    eventsOfType(SPEED_REVIEW_CLICK_EVENT),
    eventsOfType(SPEED_REVIEW_GOOGLE_LANDED_EVENT),
    eventsOfType(SPEED_REVIEW_STOPPED_EVENT),
  ]);

  const platformReviewByBooking = new Map();
  for (const review of reviews) {
    if (review?.bookingId && !platformReviewByBooking.has(review.bookingId)) {
      platformReviewByBooking.set(review.bookingId, review);
    }
  }
  const clicksByBooking = indexEventsByBooking(clickEvents);
  const landedByBooking = indexEventsByBooking(landedEvents);
  const stopsByBooking = indexEventsByBooking(stopEvents);

  // Outbox steps per booking, in queue order.
  const stepsByBooking = new Map();
  for (const entry of store.notificationOutbox || []) {
    const bookingId = entry?.payload?.bookingId;
    if (!bookingId || !STEP_TEMPLATES.includes(entry.template)) continue;
    const list = stepsByBooking.get(bookingId) || [];
    list.push({
      template: entry.template,
      channel: entry.channel,
      status: entry.status,
      reason: entry.reason || null,
      to: entry.to || null,
      createdAt: entry.createdAt || null,
      sentAt: entry.sentAt || null,
    });
    stepsByBooking.set(bookingId, list);
  }

  const profile = speedReviewProfile();
  const cases = [];
  for (const booking of store.bookings.values()) {
    if (booking.status !== 'COMPLETED') continue;
    const steps = stepsByBooking.get(booking.id) || [];
    const platformReview = platformReviewByBooking.get(booking.id) || null;
    if (!steps.length && !platformReview) continue;

    const clicks = clicksByBooking.get(booking.id) || [];
    const landed = (landedByBooking.get(booking.id) || [])[0] || null;
    const stopped = (stopsByBooking.get(booking.id) || []).length > 0;

    let review = null;
    if (platformReview) {
      review = {
        source: 'platform',
        rating: platformReview.rating ?? null,
        status: platformReview.status || null,
        title: platformReview.title || null,
        at: platformReview.createdAt || null,
      };
    } else if (landed) {
      review = {
        source: 'google',
        rating: landed.details?.rating ?? null,
        status: 'RECORDED_BY_STAFF',
        title: landed.details?.reviewerName || null,
        at: landed.at || landed.createdAt || null,
      };
    }

    const templates = new Set(steps.map((s) => s.template));
    let state = 'ASKED';
    if (stopped && !review) state = 'STOPPED';
    else if (review) state = 'REVIEWED';
    else if (clicks.length) state = 'CLICKED';
    else if (templates.has('REVIEW_FOLLOWUP')) state = 'FOLLOWED_UP';
    else if (templates.has('REVIEW_REMINDER')) state = 'REMINDED';

    cases.push({
      bookingId: booking.id,
      referenceCode: booking.referenceCode || null,
      customerName: booking.customer?.name || null,
      appliance: booking.appliance || null,
      city: booking.city || null,
      completedAt: booking.completedAt || null,
      trackedUrl: speedReviewTrackedUrl(booking.referenceCode),
      steps,
      clicks: clicks.length,
      lastClickAt: clicks.length ? clicks[0].at || clicks[0].createdAt || null : null,
      review,
      state,
      stopped,
      googleLeg: profile.linkState === 'LIVE' ? 'LINK_LIVE' : 'HELD_PENDING_VERIFICATION',
    });
  }
  cases.sort((a, b) => String(b.completedAt || '').localeCompare(String(a.completedAt || '')));
  return cases;
}

/** Console overview: profile + gate, funnel counts, rewards, channels. */
export async function speedReviewsOverview() {
  const [cases, summary] = await Promise.all([listSpeedReviewCases(), topReviewsSummary()]);
  const counts = { total: cases.length, asked: 0, reminded: 0, followedUp: 0, clicked: 0, reviewed: 0, stopped: 0, heldGoogleLeg: 0 };
  let clicks = 0;
  for (const c of cases) {
    clicks += c.clicks || 0;
    if (c.googleLeg === 'HELD_PENDING_VERIFICATION') counts.heldGoogleLeg += 1;
    if (c.state === 'ASKED') counts.asked += 1;
    if (c.state === 'REMINDED') counts.reminded += 1;
    if (c.state === 'FOLLOWED_UP') counts.followedUp += 1;
    if (c.state === 'CLICKED') counts.clicked += 1;
    if (c.state === 'REVIEWED') counts.reviewed += 1;
    if (c.state === 'STOPPED') counts.stopped += 1;
  }
  return {
    system: 'speed-reviews',
    area: SPEED_REVIEWS_AREA,
    name: 'Speed Reviews',
    console: '/speed-reviews',
    profile: speedReviewProfile(),
    landing: speedReviewLanding(),
    destinations: reviewFunnelLinks(),
    sequence: [
      { step: 0, name: 'Ask', template: 'REVIEW_REQUEST', when: 'At job completion (both completion routes)', channels: ['email', 'sms', 'push'] },
      { step: 1, name: 'Reminder', template: 'REVIEW_REMINDER', when: '+3 days, when no review is recorded', channels: ['email', 'sms'] },
      { step: 2, name: 'Follow-up', template: 'REVIEW_FOLLOWUP', when: '+10 days, when the reminder went out and still no review', channels: ['email', 'sms'] },
      { step: 3, name: 'Stop', template: null, when: 'After the follow-up, or the moment a review is recorded, or when staff stop the case \u2014 no further messages, ever', channels: [] },
    ],
    counts,
    clicks,
    cases: cases.slice(0, 25),
    platformReviews: summary.platformReviews,
    googleDisplay: summary.google,
    rewards: summary.rewards,
    channels: providersStatus(),
    honesty: [
      'Real reviews only \u2014 every count above is folded from recorded bookings, outbox entries, platform events and the reviews repo. Nothing is seeded or projected.',
      'The ask goes to EVERY completed job equally \u2014 no satisfaction signal anywhere suppresses it; the private feedback path is offered alongside, never instead.',
      'The $25 thank-you credit is for reviewing a completed repair on this platform \u2014 any rating, once per job, never tied to a positive rating or to posting on Google.',
      'A Google review is recorded only from the real profile: staff enter it in this console from the live Google page, or the GBP API feed carries it once connected.',
    ],
  };
}

/** Record a Google review landed for a booking (staff, from the live profile). */
export async function markGoogleReviewLanded(booking, { rating = null, reviewerName = null, note = null } = {}, actor = 'staff') {
  return appendEvent(SPEED_REVIEW_GOOGLE_LANDED_EVENT, {
    source: 'speed-reviews',
    actor,
    entityType: 'BOOKING',
    entityId: booking.id,
    referenceCode: booking.referenceCode || null,
    details: {
      bookingId: booking.id,
      referenceCode: booking.referenceCode || null,
      rating,
      reviewerName,
      note,
      via: 'staff-recorded from the live Google profile',
    },
  });
}

/** Stop a case's follow-up sequence (staff). Recorded as an event. */
export async function stopSpeedReviewCase(booking, actor = 'staff') {
  return appendEvent(SPEED_REVIEW_STOPPED_EVENT, {
    source: 'speed-reviews',
    actor,
    entityType: 'BOOKING',
    entityId: booking.id,
    referenceCode: booking.referenceCode || null,
    details: { bookingId: booking.id, referenceCode: booking.referenceCode || null },
  });
}

/** Record a tracked-link click for a booking. */
export async function recordSpeedReviewClick(booking) {
  return appendEvent(SPEED_REVIEW_CLICK_EVENT, {
    source: 'speed-reviews',
    actor: 'customer',
    entityType: 'BOOKING',
    entityId: booking.id,
    referenceCode: booking.referenceCode || null,
    details: { bookingId: booking.id, referenceCode: booking.referenceCode || null },
  });
}

/** The second (last) follow-up fires 10 days after completion. */
export const REVIEW_FOLLOWUP_DELAY_MS = 10 * 24 * 3600 * 1000;

/**
 * The Speed Reviews follow-up sweep — the funnel's step 2. Rides
 * the same outbox drains as the reminder sweep (staff POST
 * /notifications/send and the CRON_SECRET-guarded cron-drain, both
 * in routes/integrations.js). A booking is followed up exactly
 * once, only when: it completed at least REVIEW_FOLLOWUP_DELAY_MS
 * ago, the ask AND the reminder both went out, no review is
 * recorded (platform or Google), and staff have not stopped the
 * case. Exactly-once rides the outbox eventKey, like every step.
 */
export async function sweepSpeedReviewFollowUps(now = Date.now()) {
  const [reviews, landedEvents, stopEvents] = await Promise.all([
    listReviews({}),
    eventsOfType(SPEED_REVIEW_GOOGLE_LANDED_EVENT),
    eventsOfType(SPEED_REVIEW_STOPPED_EVENT),
  ]);
  const answered = new Set(reviews.map((r) => r.bookingId).filter(Boolean));
  for (const map of [indexEventsByBooking(landedEvents), indexEventsByBooking(stopEvents)]) {
    for (const bookingId of map.keys()) answered.add(bookingId);
  }
  const asked = new Set();
  const reminded = new Set();
  const followed = new Set();
  for (const entry of store.notificationOutbox || []) {
    const bookingId = entry?.payload?.bookingId;
    if (!bookingId) continue;
    if (entry.template === 'REVIEW_REQUEST') asked.add(bookingId);
    if (entry.template === 'REVIEW_REMINDER') reminded.add(bookingId);
    if (entry.template === 'REVIEW_FOLLOWUP') followed.add(bookingId);
  }

  let queued = 0;
  for (const booking of store.bookings.values()) {
    if (booking.status !== 'COMPLETED' || !booking.completedAt) continue;
    const completedMs = new Date(booking.completedAt).getTime();
    if (Number.isNaN(completedMs) || now - completedMs < REVIEW_FOLLOWUP_DELAY_MS) continue;
    if (!asked.has(booking.id) || !reminded.has(booking.id)) continue;
    if (followed.has(booking.id) || answered.has(booking.id)) continue;
    const entries = notifyReviewFollowUp(booking, booking.source || null);
    if (Array.isArray(entries) && entries.length) queued += 1;
  }
  return { followedUp: queued, scannedAt: new Date(now).toISOString() };
}
