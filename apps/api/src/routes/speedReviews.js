import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { store } from '../data/store.js';
import {
  listSpeedReviewCases,
  markGoogleReviewLanded,
  recordSpeedReviewClick,
  speedReviewLanding,
  speedReviewsOverview,
  stopSpeedReviewCase,
} from '../services/speedReviews.js';

/**
 * SPEED REVIEWS — API (System Map Area 157; the Owner's directive
 * 2026-12-18: "Upgrade all reviews systems. Call it speed reviews").
 *
 *   GET  /speed-reviews/health                       public probe
 *   GET  /speed-reviews/overview                     staff console data
 *   GET  /speed-reviews/cases                        staff case list
 *   POST /speed-reviews/cases/:bookingId/google-landed  staff: record a
 *        Google review seen on the live profile for this job
 *   POST /speed-reviews/cases/:bookingId/stop        staff: stop the
 *        follow-up sequence for this case
 *   GET  /speed-reviews/go/:ref                      PUBLIC tracked
 *        link — records the click, then 302s to the best live
 *        destination (the Google review page when a verified link
 *        is configured, else the Pepper Lists review wall; an
 *        unknown reference lands on /top-reviews). Never a dead
 *        link. The flagship serves this as /review/:ref.
 *
 * Auth is per-route (never a router-wide gate under the shared
 * /api/v1 prefix): staff routes require a signed-in company staff
 * session; the health probe and the customer redirect stay public.
 */

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

function findBooking(bookingId) {
  return store.bookings.get(bookingId) || null;
}

router.get('/speed-reviews/health', (req, res) => {
  res.json({ ok: true, system: 'speed-reviews', area: 157, console: '/speed-reviews' });
});

router.get('/speed-reviews/overview', ...staffGate, async (req, res) => {
  try {
    res.json(await speedReviewsOverview());
  } catch (error) {
    res.status(500).json({ error: 'SPEED_REVIEWS_OVERVIEW_FAILED', message: String(error?.message || error) });
  }
});

router.get('/speed-reviews/cases', ...staffGate, async (req, res) => {
  try {
    const state = typeof req.query.state === 'string' ? req.query.state.toUpperCase() : null;
    const cases = await listSpeedReviewCases();
    res.json({ cases: state ? cases.filter((c) => c.state === state) : cases });
  } catch (error) {
    res.status(500).json({ error: 'SPEED_REVIEWS_CASES_FAILED', message: String(error?.message || error) });
  }
});

router.post('/speed-reviews/cases/:bookingId/google-landed', ...staffGate, async (req, res) => {
  const booking = findBooking(req.params.bookingId);
  if (!booking) return res.status(404).json({ error: 'BOOKING_NOT_FOUND' });
  const ratingRaw = req.body?.rating;
  const rating = ratingRaw == null || ratingRaw === '' ? null : Number(ratingRaw);
  if (rating != null && (!Number.isInteger(rating) || rating < 1 || rating > 5)) {
    return res.status(400).json({ error: 'INVALID_RATING', message: 'rating must be an integer 1-5 when given' });
  }
  const clean = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
  try {
    const event = await markGoogleReviewLanded(
      booking,
      { rating, reviewerName: clean(req.body?.reviewerName, 120), note: clean(req.body?.note, 500) },
      req.user?.id || 'staff',
    );
    return res.status(201).json({ recorded: true, eventId: event.id, bookingId: booking.id, referenceCode: booking.referenceCode || null });
  } catch (error) {
    return res.status(500).json({ error: 'SPEED_REVIEWS_RECORD_FAILED', message: String(error?.message || error) });
  }
});

router.post('/speed-reviews/cases/:bookingId/stop', ...staffGate, async (req, res) => {
  const booking = findBooking(req.params.bookingId);
  if (!booking) return res.status(404).json({ error: 'BOOKING_NOT_FOUND' });
  try {
    const event = await stopSpeedReviewCase(booking, req.user?.id || 'staff');
    return res.status(201).json({ stopped: true, eventId: event.id, bookingId: booking.id, referenceCode: booking.referenceCode || null });
  } catch (error) {
    return res.status(500).json({ error: 'SPEED_REVIEWS_STOP_FAILED', message: String(error?.message || error) });
  }
});

router.get('/speed-reviews/go/:ref', async (req, res) => {
  const ref = String(req.params.ref || '').trim().toUpperCase();
  const booking = ref
    ? [...store.bookings.values()].find((b) => String(b.referenceCode || '').toUpperCase() === ref) || null
    : null;
  res.set('Cache-Control', 'no-store');
  if (!booking) return res.redirect(302, 'https://topspeedserviceos.com/top-reviews');
  try {
    await recordSpeedReviewClick(booking);
  } catch {
    /* the click record is best-effort — the customer still lands */
  }
  return res.redirect(302, speedReviewLanding().url);
});

export default router;
