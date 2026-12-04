// ─── Super Speedy AI Calendar routes (PT-307, slice 1) ────────────────────
// Staff-gated reads over the live booking records: day view (windows +
// appointed jobs + availability), week view, and the awaiting-scheduling
// queue. Every route carries the staff gate individually — this router is
// mounted at the shared /api/v1 prefix, so no router-level gate is used.
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { isValidDateString } from '../services/bookos.js';
import { newYorkNow } from '../services/availability.js';
import { calendarDay, calendarWeek, calendarStatus } from '../services/aiCalendar.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

function dateParam(req, name) {
  const v = req.query[name];
  if (v === undefined || v === '') return newYorkNow().date;
  if (!isValidDateString(v)) return null;
  return v;
}

// GET /ai-calendar/status — windows, today's counts, honest sync state.
router.get('/ai-calendar/status', ...staffGate, (req, res) => {
  res.json(calendarStatus());
});

// GET /ai-calendar/day?date=YYYY-MM-DD — one day, windows + jobs + queue.
router.get('/ai-calendar/day', ...staffGate, async (req, res) => {
  const date = dateParam(req, 'date');
  if (!date) return res.status(400).json({ error: 'Invalid date — use YYYY-MM-DD' });
  return res.json(await calendarDay(date));
});

// GET /ai-calendar/week?start=YYYY-MM-DD — seven days of window summaries.
router.get('/ai-calendar/week', ...staffGate, async (req, res) => {
  const start = dateParam(req, 'start');
  if (!start) return res.status(400).json({ error: 'Invalid date — use YYYY-MM-DD' });
  return res.json(await calendarWeek(start));
});

export default router;
