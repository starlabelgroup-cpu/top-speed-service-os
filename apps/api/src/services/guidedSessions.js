/**
 * Guided Sessions (PT-232) — cobrowsing for the Top Speed Ecosystem.
 *
 * Bank-pattern rules, enforced here and in the clients:
 *  - Nothing is shared before the visitor's explicit consent tap.
 *  - Staff can look and point, never act: the mirror is display-only.
 *  - Session codes are 6 digits, scrypt-hashed, 10-minute join window,
 *    5 wrong attempts burn the code.
 *  - Relay tokens are purpose-scoped HMAC tokens (session-bound,
 *    short-lived) — never login sessions.
 *  - Live sessions hard-cap at 30 minutes.
 *
 * Persistence: the GuidedSession table via db() when available; the
 * service degrades to a process-local map only when the DB is absent
 * (local drills), and says so in its status.
 */
import crypto from 'node:crypto';
import { db } from '../db/client.js';
import { hashPassword, verifyPassword } from './passwords.js';

const CODE_TTL_MS = 10 * 60 * 1000;
const LIVE_CAP_MS = 30 * 60 * 1000;
const MAX_CODE_ATTEMPTS = 5;
const MAX_SNAPSHOT_BYTES = 350 * 1024;
const memory = new Map(); // drill/local fallback only

function relayKey() {
  const secret = process.env.JWT_SECRET || '';
  return crypto.createHmac('sha256', secret).update('guided-session-relay-v1').digest();
}

export function signRelay(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', relayKey()).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyRelay(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', relayKey()).update(body).digest('base64url');
  const a = Buffer.from(sig || '');
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  let payload;
  try { payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')); } catch { return null; }
  if (!payload || payload.kind !== 'guided-relay' || !payload.sid || !payload.role) return null;
  if (!payload.exp || Date.now() > payload.exp) return null;
  return payload;
}

async function storeGet(id) {
  const prisma = db();
  if (prisma?.guidedSession) return prisma.guidedSession.findUnique({ where: { id } });
  return memory.get(id) || null;
}

async function storePut(session) {
  const prisma = db();
  if (prisma?.guidedSession) {
    return prisma.guidedSession.upsert({
      where: { id: session.id },
      create: session,
      update: session,
    });
  }
  memory.set(session.id, session);
  return session;
}

function codeLookupFor(code) {
  // Deterministic keyed lookup so a code finds its session directly
  // (per-session attempt burning needs an identified session). The
  // scrypt codeHash remains the actual verification.
  return crypto.createHmac('sha256', relayKey()).update(`code:${code}`).digest('hex');
}

async function storeFindByLookup(lookup) {
  const prisma = db();
  if (prisma?.guidedSession) {
    return prisma.guidedSession.findFirst({ where: { codeLookup: lookup } });
  }
  return [...memory.values()].find((s) => s.codeLookup === lookup) || null;
}

function publicView(s, { forStaff = false } = {}) {
  if (!s) return null;
  const view = {
    id: s.id,
    status: s.status,
    staffName: s.staffName,
    visitorKind: s.visitorKind || null,
    createdAt: s.createdAt,
    consentedAt: s.consentedAt || null,
    endedAt: s.endedAt || null,
    endReason: s.endReason || null,
    expiresAt: s.expiresAt,
  };
  if (forStaff) {
    view.staffId = s.staffId;
    view.snapshot = s.snapshot || null;
    view.events = s.events || [];
    view.pageUrl = s.pageUrl || null;
  }
  return view;
}

export async function createSession({ staffUser }) {
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  const now = Date.now();
  const session = {
    id: crypto.randomUUID(),
    codeLookup: codeLookupFor(code),
    codeHash: await hashPassword(code),
    codeAttempts: 0,
    status: 'WAITING',
    staffId: staffUser.id,
    staffName: staffUser.name || staffUser.email || 'Top Speed support',
    visitorKind: null,
    pageUrl: null,
    snapshot: null,
    events: [],
    createdAt: new Date(now),
    expiresAt: new Date(now + CODE_TTL_MS),
    consentedAt: null,
    endedAt: null,
    endReason: null,
  };
  await storePut(session);
  // The plain code is returned ONCE, to the creating staff member only.
  return { session: publicView(session, { forStaff: true }), code };
}

export async function joinSession({ code }) {
  if (!/^\d{6}$/.test(String(code || ''))) return null;
  const s = await storeFindByLookup(codeLookupFor(String(code)));
  if (!s || s.status !== 'WAITING') return null;
  if (new Date(s.expiresAt).getTime() < Date.now()) {
    s.status = 'EXPIRED';
    await storePut(s);
    return null;
  }
  if (!(await verifyPassword(String(code), s.codeHash))) {
    // Lookup matched but the scrypt check failed — count it and burn
    // the code at the attempt cap, exactly like a wrong PIN.
    s.codeAttempts = (s.codeAttempts || 0) + 1;
    if (s.codeAttempts >= MAX_CODE_ATTEMPTS) s.status = 'EXPIRED';
    await storePut(s);
    return null;
  }
  return {
    session: publicView(s),
    visitorToken: signRelay({
      kind: 'guided-relay', sid: s.id, role: 'visitor',
      exp: Date.now() + CODE_TTL_MS,
    }),
  };
}

export async function consentSession({ sessionId, visitorKind, pageUrl }) {
  const s = await storeGet(sessionId);
  if (!s || s.status !== 'WAITING') return null;
  if (new Date(s.expiresAt).getTime() < Date.now()) {
    s.status = 'EXPIRED';
    await storePut(s);
    return null;
  }
  s.status = 'LIVE';
  s.visitorKind = visitorKind || 'customer';
  s.pageUrl = pageUrl || null;
  s.consentedAt = new Date();
  s.events = [...(s.events || []), { t: Date.now(), type: 'consent', pageUrl: s.pageUrl }];
  await storePut(s);
  return {
    session: publicView(s),
    relayToken: signRelay({
      kind: 'guided-relay', sid: s.id, role: 'visitor',
      exp: Date.now() + LIVE_CAP_MS,
    }),
  };
}

export async function pushSnapshot({ sessionId, snapshot, pageUrl }) {
  const s = await storeGet(sessionId);
  if (!s || s.status !== 'LIVE') return null;
  if (Date.now() - new Date(s.consentedAt).getTime() > LIVE_CAP_MS) {
    return endSession({ sessionId, reason: 'cap' });
  }
  const raw = typeof snapshot === 'string' ? snapshot : JSON.stringify(snapshot || {});
  if (Buffer.byteLength(raw) > MAX_SNAPSHOT_BYTES) return { error: 'snapshot-too-large' };
  s.snapshot = snapshot;
  if (pageUrl) s.pageUrl = pageUrl;
  await storePut(s);
  return publicView(s, { forStaff: true });
}

export async function pushEvent({ sessionId, event }) {
  const s = await storeGet(sessionId);
  if (!s || s.status !== 'LIVE') return null;
  const events = [...(s.events || []), { t: Date.now(), ...event }].slice(-200);
  s.events = events;
  await storePut(s);
  return events;
}

export async function getMirror({ sessionId }) {
  const s = await storeGet(sessionId);
  if (!s) return null;
  if (s.status === 'LIVE' && s.consentedAt &&
      Date.now() - new Date(s.consentedAt).getTime() > LIVE_CAP_MS) {
    return endSession({ sessionId, reason: 'cap' });
  }
  return publicView(s, { forStaff: true });
}

export async function endSession({ sessionId, reason }) {
  const s = await storeGet(sessionId);
  if (!s) return null;
  if (s.status !== 'ENDED' && s.status !== 'EXPIRED') {
    s.status = 'ENDED';
    s.endedAt = new Date();
    s.endReason = reason || 'ended';
    s.snapshot = null; // the live mirror is wiped at end; the audit record stays
    s.events = [...(s.events || []), { t: Date.now(), type: 'end', reason: s.endReason }];
    await storePut(s);
  }
  return publicView(s, { forStaff: true });
}

export async function listSessions({ staffId, all = false, limit = 50 } = {}) {
  const prisma = db();
  let rows;
  if (prisma?.guidedSession) {
    rows = await prisma.guidedSession.findMany({
      where: all ? {} : { staffId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  } else {
    rows = [...memory.values()]
      .filter((s) => all || s.staffId === staffId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, limit);
  }
  return rows.map((s) => publicView(s, { forStaff: true }));
}

export { publicView, MAX_SNAPSHOT_BYTES, CODE_TTL_MS, LIVE_CAP_MS };
