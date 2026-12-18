// ─── Super Speedy AI Calendar (PT-307, slice 1) ───────────────────────────
// the Owner approved the full wave 2026-12-03 (PT-307) and directed the build
// 2026-12-04: the AI scheduling brain of the Service OS, built on the SAME
// live records as everything else — no parallel calendar store.
//
// Slice 1 is the staff calendar read: the platform's five arrival windows
// with their real appointed jobs, the live availability engine's verdict
// per window (services/availability.js — the same read every customer
// window picker uses), and the awaiting-scheduling queue (bookings with
// no SET appointment yet). Every number is computed from live booking
// records at request time; an empty day reads as empty, never decorated.
//
// NOTE on windows: the live platform windows are the APPOINTMENT_WINDOWS
// in services/bookos.js (8–10, 10–12, 12–2, 2–4, 4–6). The PT-307 spec
// named 1–3 / 3–5 / 5–7 for the back half of the day; changing the
// platform's windows is the Owner's call, so this calendar renders the
// windows bookings actually use and the console labels them as such.
//
// Google Calendar sync belongs to PT-324 and is NOT wired in this slice —
// nothing here claims otherwise.
import { PLATFORM_COMPANY_ID, store } from '../data/store.js';
import { APPOINTMENT_WINDOWS } from './bookos.js';
import { getWindowAvailability, newYorkNow } from './availability.js';

const ACTIVE_EXCLUDE = new Set(['CANCELLED']);

function jobCard(booking) {
  const c = booking.customer || {};
  const d = booking.dispatch || {};
  return {
    referenceCode: booking.referenceCode || null,
    customerName: c.name || null,
    city: booking.city || null,
    appliance: booking.appliance || null,
    issue: booking.issue || null,
    status: booking.status || null,
    preferredWindow: booking.preferredWindow || null,
    preferredDate: booking.preferredDate || null,
    assignee: d.assigneeName || d.providerName || d.technicianName || null,
    appointmentStatus: booking.appointment?.status || null,
  };
}

function platformBookings() {
  return [...store.bookings.values()].filter((b) => b.companyId === PLATFORM_COMPANY_ID);
}

/** Jobs holding a SET appointment on `date`, grouped by window id. */
function appointedJobs(date) {
  const byWindow = new Map(APPOINTMENT_WINDOWS.map(({ id }) => [id, []]));
  for (const booking of platformBookings()) {
    if (ACTIVE_EXCLUDE.has(booking.status)) continue;
    const a = booking.appointment;
    if (a?.status === 'SET' && a.date === date && byWindow.has(a.window)) {
      byWindow.get(a.window).push(jobCard(booking));
    }
  }
  return byWindow;
}

/** Bookings still waiting for a Setter to set their appointment. */
function awaitingScheduling(limit = 50) {
  return platformBookings()
    .filter((b) => !ACTIVE_EXCLUDE.has(b.status) && b.status !== 'COMPLETED' && b.appointment?.status !== 'SET')
    .sort((x, y) => String(x.createdAt || '').localeCompare(String(y.createdAt || '')))
    .slice(0, limit)
    .map(jobCard);
}

export async function calendarDay(date) {
  const availability = await getWindowAvailability(date);
  const byWindow = appointedJobs(date);
  const availById = new Map((availability.windows || []).map((w) => [w.id, w]));
  const windows = APPOINTMENT_WINDOWS.map((w) => {
    const jobs = byWindow.get(w.id) || [];
    const avail = availById.get(w.id) || {};
    return {
      id: w.id, label: w.label, start: w.start, end: w.end,
      state: avail.status || 'OPEN',
      reason: avail.reason || null,
      booked: jobs.length,
      capacity: avail.capacity ?? null,
      jobs,
    };
  });
  const jobsToday = windows.reduce((n, w) => n + w.jobs.length, 0);
  return {
    date,
    isToday: date === newYorkNow().date,
    capacityConfigured: !!availability.capacityConfigured,
    windows,
    jobsToday,
    openWindows: windows.filter((w) => w.state === 'OPEN').length,
    awaiting: awaitingScheduling(),
  };
}

function addDays(dateStr, n) {
  const d = new Date(`${dateStr}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export async function calendarWeek(startDate) {
  const days = [];
  for (let i = 0; i < 7; i += 1) {
    const date = addDays(startDate, i);
    const availability = await getWindowAvailability(date);
    const byWindow = appointedJobs(date);
    const availById = new Map((availability.windows || []).map((w) => [w.id, w]));
    days.push({
      date,
      isToday: date === newYorkNow().date,
      windows: APPOINTMENT_WINDOWS.map((w) => ({
        id: w.id,
        label: w.label,
        booked: (byWindow.get(w.id) || []).length,
        state: (availById.get(w.id) || {}).status || 'OPEN',
      })),
      jobsTotal: APPOINTMENT_WINDOWS.reduce((n, w) => n + (byWindow.get(w.id) || []).length, 0),
    });
  }
  return { start: startDate, days };
}

export function calendarStatus() {
  const today = newYorkNow().date;
  const byWindow = appointedJobs(today);
  return {
    name: 'Super Speedy AI Calendar',
    windows: APPOINTMENT_WINDOWS,
    today,
    jobsToday: APPOINTMENT_WINDOWS.reduce((n, w) => n + (byWindow.get(w.id) || []).length, 0),
    awaitingCount: awaitingScheduling(500).length,
    googleCalendarSync: 'NOT_CONNECTED', // PT-324 — stated, never dressed up
  };
}
