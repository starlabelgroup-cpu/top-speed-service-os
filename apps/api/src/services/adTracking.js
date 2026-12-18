// Precise ad-service tracking (the Owner 2026-12-16): every ad service
// (FlyStream text / PulseStream display-video / Ad Share campaigns)
// issues an attribution token per delivery; book clicks, call clicks
// and the resulting Book OS booking all carry that token, so staff
// can count exactly which ad produced which booking/call. Events
// land in the durable PlatformEvent feed (type AD_TRACK); bookings
// also persist service/ad/token in the ServiceRequest utm columns
// (see services/attribution.js). No PII in details.
import { randomBytes } from 'node:crypto';
import { appendEvent } from '../data/store.js';
import { DATABASE_ENABLED, db } from '../db/client.js';

export const AD_SERVICES = ['flystream', 'pulsestream', 'adshare', 'adstream'];
const KINDS = ['impression', 'click', 'book_click', 'call_click', 'booking'];
const clean = (v, max = 120) => {
  if (typeof v !== 'string') return null;
  const t = v.trim().slice(0, max);
  return /^[A-Za-z0-9._:\/-]+$/.test(t) ? t : null;
};
export function cleanAdRef({ service, adId, token, placement, host } = {}) {
  const s = clean(String(service || '').toLowerCase(), 40);
  return {
    service: AD_SERVICES.includes(s) ? s : null,
    adId: clean(adId, 120),
    token: clean(token, 200),
    placement: clean(placement, 80),
    host: clean(host, 200),
  };
}
export const newAdToken = () => 'ad_' + randomBytes(18).toString('base64url');

export async function recordAdEvent(kind, ref = {}, extra = {}) {
  if (!KINDS.includes(kind)) return null;
  const r = cleanAdRef(ref);
  if (!r.service || !r.adId) return null;
  const token = r.token || newAdToken();
  try {
    await appendEvent('AD_TRACK', {
      source: r.service, actor: 'ad-tracking', entityType: 'AD',
      entityId: r.adId, referenceCode: token,
      details: { kind, placement: r.placement, host: r.host, ...extra },
    });
  } catch { /* tracking never breaks booking/call */ }
  return token;
}

/** Staff report: per service+ad impressions/clicks/book/call/booking. */
export async function adTrackingReport(limit = 5000) {
  const rows = new Map();
  const row = (service, adId) => {
    const k = service + '|' + adId;
    if (!rows.has(k)) rows.set(k, { service, adId, impressions: 0, clicks: 0, bookClicks: 0, callClicks: 0, bookings: 0, lastAt: null });
    return rows.get(k);
  };
  if (DATABASE_ENABLED) {
    try {
      const events = await db().platformEvent.findMany({
        where: { type: 'AD_TRACK' }, orderBy: { createdAt: 'desc' },
        take: Math.min(limit, 5000),
        select: { source: true, entityId: true, details: true, createdAt: true },
      });
      for (const e of events) {
        if (!e.source || !e.entityId) continue;
        const r = row(e.source, e.entityId);
        const kind = e.details?.kind;
        if (kind === 'impression') r.impressions += 1;
        else if (kind === 'click') r.clicks += 1;
        else if (kind === 'book_click') r.bookClicks += 1;
        else if (kind === 'call_click') r.callClicks += 1;
        else if (kind === 'booking') r.bookings += 1;
        if (!r.lastAt) r.lastAt = e.createdAt?.toISOString?.() || null;
      }
      // Precise booking count from Book OS records themselves
      // (utmSource=service, utmCampaign=adId) — authoritative even if
      // an event write was lost. Take the max, never double-count.
      const grouped = await db().serviceRequest.groupBy({
        by: ['utmSource', 'utmCampaign'],
        where: { utmSource: { in: AD_SERVICES }, utmCampaign: { not: null } },
        _count: { _all: true },
      });
      for (const g of grouped) {
        const r = row(g.utmSource, g.utmCampaign);
        r.bookings = Math.max(r.bookings, g._count._all);
        r.bookingsInBookOs = g._count._all;
      }
    } catch (error) {
      return { rows: [], error: String(error?.message || error), note: 'Tracking report read failed; no counts invented.' };
    }
  }
  return {
    rows: [...rows.values()].sort((a, b) => b.bookings - a.bookings || b.callClicks - a.callClicks || b.clicks - a.clicks),
    note: 'Precise per-ad counts from attribution tokens: impression/book-click/call-click events + Book OS bookings carrying the ad token. Call clicks are taps on Call, not completed calls (no call-recording claim).',
  };
}
