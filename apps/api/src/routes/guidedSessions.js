/**
 * Guided Sessions routes (PT-232) — cobrowsing for the Ecosystem.
 *
 * Mounted at /api/v1 by server.js. Per the shared-prefix rule, this
 * router applies NO router-wide middleware: staff routes carry
 * `authenticate` individually; visitor routes verify purpose-scoped
 * relay tokens (never login sessions).
 *
 * Staff model: STAFF_ROLES create and work sessions. A session's mirror
 * is visible to its creating staff member and to admin roles
 * (COMPANY_OWNER / PLATFORM_ADMIN / COMPANY_ADMIN) — the Oversight
 * audit view. The Master is never locked out of the audit list.
 */
import { Router } from 'express';
import { db } from '../db/client.js';
import { authenticate } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import {
  createSession, joinSession, consentSession, pushSnapshot, pushEvent,
  getMirror, endSession, listSessions, verifyRelay,
} from '../services/guidedSessions.js';

const router = Router();
const ADMIN_ROLES = ['COMPANY_OWNER', 'PLATFORM_ADMIN', 'COMPANY_ADMIN'];

function hasRole(req, set) {
  // The platform session carries roles as an ARRAY (req.user.roles,
  // middleware/auth.js) — there is no singular req.user.role.
  return Boolean(req.user && Array.isArray(req.user.roles) && req.user.roles.some((r) => set.includes(r)));
}

function isStaff(req) {
  return hasRole(req, STAFF_ROLES);
}

function isAdmin(req) {
  return hasRole(req, ADMIN_ROLES);
}

function relayFrom(req) {
  const header = req.get('authorization') || '';
  const token = (header.startsWith('Bearer ') ? header.slice(7) : null) || req.body?.token || null;
  return verifyRelay(token);
}

async function staffOwnsOrAdmin(req, sessionId) {
  const mirror = await getMirror({ sessionId });
  if (!mirror) return null;
  if (mirror.staffId && mirror.staffId !== req.user.id && !isAdmin(req)) return null;
  return mirror;
}

// Create (staff only) → returns the 6-digit code ONCE, to staff.
router.post('/guided-sessions', authenticate, async (req, res, next) => {
  try {
    if (!isStaff(req)) return res.status(403).json({ error: 'Staff only' });
    // The session token carries no display name (middleware/auth.js) —
    // look it up so the visitor's consent card names a person, not just
    // an email. Cosmetic only: never block a session on it.
    let staffUser = req.user;
    try {
      const prisma = db();
      const profile = prisma?.user
        ? await prisma.user.findUnique({ where: { id: req.user.id }, select: { firstName: true, lastName: true, email: true } })
        : null;
      if (profile) {
        const displayName = [profile.firstName, profile.lastName].filter(Boolean).join(' ').trim();
        staffUser = { ...req.user, name: displayName || req.user.name, email: profile.email || req.user.email };
      }
    } catch { /* keep the token identity */ }
    const { session, code } = await createSession({ staffUser });
    return res.status(201).json({ ok: true, data: { ...session, code } });
  } catch (error) { return next(error); }
});

// My sessions (staff); admins/Master see all (Oversight audit).
router.get('/guided-sessions', authenticate, async (req, res, next) => {
  try {
    if (!isStaff(req)) return res.status(403).json({ error: 'Staff only' });
    const all = isAdmin(req);
    const rows = await listSessions({ staffId: req.user.id, all });
    return res.json({ ok: true, data: rows });
  } catch (error) { return next(error); }
});

// Join (public): exchange a code for the consent view + a visitor
// relay token. No page data moves until consent.
router.post('/guided-sessions/join', async (req, res, next) => {
  try {
    const joined = await joinSession({ code: req.body?.code });
    if (!joined) return res.status(404).json({ error: 'That code is not active. Check the code or ask for a new one.' });
    return res.json({ ok: true, data: joined });
  } catch (error) { return next(error); }
});

// Consent (visitor relay token): the Allow tap. Starts the live window.
router.post('/guided-sessions/:id/consent', async (req, res, next) => {
  try {
    const relay = relayFrom(req);
    if (!relay || relay.sid !== req.params.id || relay.role !== 'visitor') {
      return res.status(401).json({ error: 'Invalid session token' });
    }
    if (req.body?.accept !== true) return res.status(400).json({ error: 'Consent not given' });
    const out = await consentSession({
      sessionId: req.params.id,
      visitorKind: String(req.body?.visitorKind || 'customer').slice(0, 24),
      pageUrl: String(req.body?.pageUrl || '').slice(0, 500),
    });
    if (!out) return res.status(410).json({ error: 'This session is no longer waiting for consent.' });
    return res.json({ ok: true, data: out });
  } catch (error) { return next(error); }
});

// Snapshot (visitor relay token): sanitized + masked on the client
// BEFORE it is sent; the server only stores what it receives.
router.post('/guided-sessions/:id/snapshot', async (req, res, next) => {
  try {
    const relay = relayFrom(req);
    if (!relay || relay.sid !== req.params.id || relay.role !== 'visitor') {
      return res.status(401).json({ error: 'Invalid session token' });
    }
    const out = await pushSnapshot({
      sessionId: req.params.id,
      snapshot: req.body?.snapshot,
      pageUrl: String(req.body?.pageUrl || '').slice(0, 500),
    });
    if (!out) return res.status(410).json({ error: 'Session is not live.' });
    if (out.error) return res.status(413).json({ error: 'Snapshot too large.' });
    return res.json({ ok: true });
  } catch (error) { return next(error); }
});

// Mirror (staff: owner or admin).
router.get('/guided-sessions/:id/mirror', authenticate, async (req, res, next) => {
  try {
    if (!isStaff(req)) return res.status(403).json({ error: 'Staff only' });
    const mirror = await staffOwnsOrAdmin(req, req.params.id);
    if (!mirror) return res.status(404).json({ error: 'Session not found' });
    return res.json({ ok: true, data: mirror });
  } catch (error) { return next(error); }
});

// Pointer / highlight (staff: owner or admin) → event for the visitor.
router.post('/guided-sessions/:id/pointer', authenticate, async (req, res, next) => {
  try {
    if (!isStaff(req)) return res.status(403).json({ error: 'Staff only' });
    const mirror = await staffOwnsOrAdmin(req, req.params.id);
    if (!mirror) return res.status(404).json({ error: 'Session not found' });
    const { x, y, label, clear } = req.body || {};
    const events = await pushEvent({
      sessionId: req.params.id,
      event: clear
        ? { type: 'pointer-clear', by: req.user.id }
        : { type: 'pointer', x: Number(x) || 0, y: Number(y) || 0, label: String(label || '').slice(0, 80), by: req.user.id },
    });
    if (!events) return res.status(410).json({ error: 'Session is not live.' });
    return res.json({ ok: true });
  } catch (error) { return next(error); }
});

// Events for the visitor (pointer moves, staff-ended notice).
router.get('/guided-sessions/:id/events', async (req, res, next) => {
  try {
    const relay = relayFrom(req);
    if (!relay || relay.sid !== req.params.id || relay.role !== 'visitor') {
      return res.status(401).json({ error: 'Invalid session token' });
    }
    const mirror = await getMirror({ sessionId: req.params.id });
    if (!mirror) return res.status(404).json({ error: 'Session not found' });
    const since = Number(req.query.since || 0);
    const events = (mirror.events || []).filter((e) => e.t > since && (e.type === 'pointer' || e.type === 'pointer-clear' || e.type === 'end'));
    return res.json({ ok: true, data: { status: mirror.status, events } });
  } catch (error) { return next(error); }
});

// End (either side): staff owner/admin, or the visitor's relay token.
router.post('/guided-sessions/:id/end', async (req, res, next) => {
  try {
    const relay = relayFrom(req);
    if (relay && relay.sid === req.params.id && relay.role === 'visitor') {
      const out = await endSession({ sessionId: req.params.id, reason: 'visitor-ended' });
      return res.json({ ok: true, data: out });
    }
    return res.status(401).json({ error: 'Staff end uses the console route with a login session.' });
  } catch (error) { return next(error); }
});

router.post('/guided-sessions/:id/end-staff', authenticate, async (req, res, next) => {
  try {
    if (!isStaff(req)) return res.status(403).json({ error: 'Staff only' });
    const mirror = await staffOwnsOrAdmin(req, req.params.id);
    if (!mirror) return res.status(404).json({ error: 'Session not found' });
    const out = await endSession({ sessionId: req.params.id, reason: 'staff-ended' });
    return res.json({ ok: true, data: out });
  } catch (error) { return next(error); }
});

export default router;
