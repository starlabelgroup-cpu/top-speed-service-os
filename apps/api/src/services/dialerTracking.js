// ─── Dialer tracking (Speedy.io tracking system, added 2026-12-04) ────────
// the Owner sent the dialer.io "Leads dialed instantly" board and directed:
// "Add tracking system in dialer." This is that board, on real records:
//
//   Lead · Arrived · Status (attempt state) · Next attempt
//
// Attempts live in the platform event log (DIALER_ATTEMPT events on the
// lead connection), the same durable log the speed-to-lead clock reads —
// no parallel tracking store. Today staff log attempts by hand (the
// office calls from its own phones; the dialer itself is DISABLED until
// the Twilio ISV + legal gates clear). When the dialer activates, it
// writes the same events automatically and this board needs no change.
//
// Cadence (platform default, the Owner can change it):
//   attempt 1 — due the moment the lead arrives
//   attempt 2 — 2 hours after attempt 1
//   attempt 3 — next day at 11:00 AM ET
//   Contact made (or a wrong number) stops the cadence at any point.
import { store } from '../data/store.js';
import { pipelineBoard } from './crmPipeline.js';

export const ATTEMPT_OUTCOMES = ['NO_ANSWER', 'LEFT_MESSAGE', 'CONTACTED', 'WRONG_NUMBER'];
const MAX_ATTEMPTS = 3;

function nextDayElevenAmET(fromIso) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', year: 'numeric', month: 'numeric', day: 'numeric',
  }).formatToParts(new Date(fromIso));
  const get = (t) => Number(parts.find((p) => p.type === t).value);
  // 11:00 ET the NEXT day: build via a UTC guess then correct by the ET offset.
  const guess = new Date(Date.UTC(get('year'), get('month') - 1, get('day') + 1, 11 + 5, 0, 0));
  const etHour = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', hour12: false }).format(guess));
  guess.setUTCHours(guess.getUTCHours() + (11 - etHour));
  return guess.toISOString();
}

export function nextAttemptAt(attemptCount, arrivedAt, lastAttemptAt) {
  if (attemptCount <= 0) return arrivedAt || null;
  if (attemptCount === 1) {
    const t = new Date(lastAttemptAt).getTime() + 2 * 60 * 60 * 1000;
    return Number.isFinite(t) ? new Date(t).toISOString() : null;
  }
  if (attemptCount === 2) return nextDayElevenAmET(lastAttemptAt);
  return null;
}

function attemptsFor(connectionId) {
  return (store.events || [])
    .filter((e) => e.type === 'DIALER_ATTEMPT' && e.entityId === connectionId)
    .sort((a, b) => (a.at < b.at ? -1 : 1));
}

function statusFor(attempts, arrivedAt) {
  const last = attempts[attempts.length - 1];
  if (last?.details?.outcome === 'CONTACTED') return { id: 'CONTACTED', label: 'Contacted — cadence stopped' };
  if (last?.details?.outcome === 'WRONG_NUMBER') return { id: 'WRONG_NUMBER', label: 'Wrong number — cadence stopped' };
  if (!attempts.length) return { id: 'QUEUED', label: 'In queue — 1st attempt due' };
  if (attempts.length >= MAX_ATTEMPTS) return { id: 'COMPLETE', label: attempts.length + 'rd attempt completed — cadence complete' };
  const n = attempts.length;
  const ord = n === 1 ? '1st' : '2nd';
  const next = nextAttemptAt(n, arrivedAt, last.at);
  return { id: 'SCHEDULED', label: ord + ' attempt completed — ' + (n + 1 === 2 ? '2nd' : '3rd') + ' attempt scheduled', nextAttemptAt: next };
}

export function dialerTrackingBoard() {
  const board = pipelineBoard();
  const rows = [];
  for (const col of board.columns) {
    for (const lead of col.leads) {
      const attempts = attemptsFor(lead.id);
      const status = statusFor(attempts, lead.createdAt);
      rows.push({
        id: lead.id,
        name: lead.name,
        reference: lead.reference,
        source: lead.source,
        via: lead.via,
        city: lead.city,
        service: lead.service,
        arrivedAt: lead.createdAt,
        attempts: attempts.map((a) => ({
          n: a.details?.attempt ?? null,
          outcome: a.details?.outcome ?? null,
          at: a.at,
          actor: a.actor || null,
          note: a.details?.note ?? null,
        })),
        attemptCount: attempts.length,
        status: status.id,
        statusLabel: status.label,
        nextAttemptAt: status.nextAttemptAt || (attempts.length ? null : lead.createdAt),
      });
    }
  }
  // Due first: anything with a next attempt time, earliest first; contacted last.
  rows.sort((a, b) => {
    const ax = a.status === 'CONTACTED' || a.status === 'WRONG_NUMBER' ? '9999' : (a.nextAttemptAt || '9999');
    const bx = b.status === 'CONTACTED' || b.status === 'WRONG_NUMBER' ? '9999' : (b.nextAttemptAt || '9999');
    return ax < bx ? -1 : ax > bx ? 1 : 0;
  });
  return { cadence: { maxAttempts: MAX_ATTEMPTS, attempt2AfterHours: 2, attempt3: 'next day 11:00 AM ET' }, rows };
}

export function recordAttempt(connection, { outcome, note }, actor) {
  const attempts = attemptsFor(connection.id);
  const attempt = attempts.length + 1;
  const at = new Date().toISOString();
  const stopped = outcome === 'CONTACTED' || outcome === 'WRONG_NUMBER' || attempt >= MAX_ATTEMPTS;
  return {
    attempt,
    outcome,
    note: note || null,
    nextAttemptAt: stopped ? null : nextAttemptAt(attempt, connection.createdAt, at),
    at,
    actor: actor || 'staff',
  };
}
