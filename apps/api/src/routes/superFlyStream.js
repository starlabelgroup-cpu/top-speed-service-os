/**
 * Super Fly Stream by AdStream Technologies (PT-779, Ramone directives
 * 2026-12-22: upgrade Fly Stream to Super Fly Stream; create the Google
 * ad system to replace Fly Stream on all platforms, apps, websites,
 * landing pages and city pages; clickable links for every ad; the
 * Google Search Ads system interconnected with Google Ads across
 * Service OS and Google Search, Maps and apps).
 *
 * This router is the flagship-served half of Super Fly Stream: the
 * rotating sponsored player that replaces the Fly Stream rotation in
 * the flagship header, one clickable landing page per ad, and event
 * flow into Ad GPS. The standalone Super Fly Stream platform (own
 * database, campaigns, Google Ads adapter) runs the same catalog; its
 * public hosting is gated on the PT-776 hosting family, so this served
 * player goes live first.
 *
 *   GET /super-fly/health    public — descriptor.
 *   GET /super-fly/playlist  public — the rotating ad catalog; every ad
 *                            carries clickUrl + landingUrl.
 *   GET /super-fly/go/:slug  public — records the click in Ad GPS,
 *                            then 302 to the ad's landing page.
 *   GET /super-fly/ad/:slug  public — the ad's own landing page
 *                            (Google Ads destination layout).
 *   GET /super-fly/summary   STAFF — catalog + Google interconnect state.
 *
 * Google Ads interconnect: NOT_CONFIGURED until the owner completes
 * the developer-token + OAuth steps (adapter state is reported, never
 * faked). Campaign on/off and spend remain owner-only.
 */
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { recordEvent as recordAdGpsEvent } from './adGps.js';
import { SUPER_FLY_ADS, findSuperFlyAd } from '../data/superFlyAds.js';

const router = Router();
const STAFF_ROLES = ['COMPANY_OWNER', 'ADMIN', 'MANAGER', 'DISPATCHER', 'CSR', 'TECH'];
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

const FACTS = {
  phoneDisplay: '(844) 460-7038',
  phoneHref: 'tel:+18444607038',
  bookUrl: 'https://topspeedserviceos.com/book',
  speedyUrl: 'https://topspeedserviceos.com/',
  line: '$99 diagnostic credited toward $210 labor · 90-day parts & labor warranty · Mon–Fri 8am–7pm',
};

function adPayload(ad) {
  return {
    slug: ad.slug,
    headline: ad.headline,
    body: ad.body,
    city: ad.city,
    service: ad.service,
    campaign: ad.campaign,
    durationSec: ad.durationSec,
    label: 'Sponsored',
    clickUrl: `/api/v1/super-fly/go/${ad.slug}`,
    landingUrl: `/api/v1/super-fly/ad/${ad.slug}`,
    url: ad.url || null,
  };
}

router.get('/super-fly/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'super-fly-stream',
    by: 'AdStream Technologies',
    ads: SUPER_FLY_ADS.length,
    replaces: 'Fly Stream rotation (fleet header player)',
    googleAds: 'NOT_CONFIGURED',
  });
});

router.get('/super-fly/playlist', (_req, res) => {
  res.json({ data: { ads: SUPER_FLY_ADS.map(adPayload), rotationSeconds: 30 } });
});

router.get('/super-fly/go/:slug', (req, res) => {
  const ad = findSuperFlyAd(req.params.slug);
  if (!ad) return res.status(404).json({ error: 'AD_NOT_FOUND' });
  try {
    recordAdGpsEvent({
      stream: 'super-fly-stream',
      type: 'click',
      adId: ad.slug,
      link: ad.url || `/api/v1/super-fly/ad/${ad.slug}`,
      surface: 'super-fly/go',
      ts: new Date().toISOString(),
    });
  } catch { /* tracking never breaks the click */ }
  if (ad.url) return res.redirect(302, ad.url);
  return res.redirect(302, `/api/v1/super-fly/ad/${ad.slug}`);
});

function esc(t) {
  return String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

router.get('/super-fly/ad/:slug', (req, res) => {
  const ad = findSuperFlyAd(req.params.slug);
  if (!ad) return res.status(404).send('Ad not found');
  if (ad.url) return res.redirect(302, ad.url);
  try {
    recordAdGpsEvent({
      stream: 'super-fly-stream',
      type: 'impression',
      adId: ad.slug,
      link: `/api/v1/super-fly/ad/${ad.slug}`,
      surface: 'super-fly/landing',
      ts: new Date().toISOString(),
    });
  } catch { /* tracking never breaks the page */ }
  res.type('html').send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(ad.headline)} — Top Speed Appliance</title></head>
<body style="margin:0;background:#0b0b10;color:#fff;font-family:system-ui,sans-serif">
<main style="max-width:560px;margin:0 auto;padding:20px">
<p style="color:#35d07f;font-size:12px;letter-spacing:.12em"><svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true" style="width:15px;height:15px;vertical-align:-3px;margin-right:5px"><circle cx="32" cy="10" r="4.2"/><path d="M30.2 14h3.6l1 14-1.2 24.5c-.1 2.2-3.1 2.2-3.2 0L29.2 28z"/><path d="M29 20C20 12 8 10 3.5 14.5 8 21 20 24 29.6 23.4z"/><path d="M35 20c9-8 21-10 25.5-5.5C56 21 44 24 34.4 23.4z"/><path d="M29.4 30c-7.5-5.5-17-6.5-20.5-3 3.5 5.5 13 8 20.9 6.6z"/><path d="M34.6 30c7.5-5.5 17-6.5 20.5-3-3.5 5.5-13 8-20.9 6.6z"/></svg>GOOGLE ADS DESTINATION · SUPER FLY STREAM BY ADSTREAM</p>
<h1 style="font-size:30px;line-height:1.15;margin:16px 0 8px">${esc(ad.headline)}</h1>
<p style="color:#cfd2dc;font-size:17px;line-height:1.5">${esc(ad.body)}</p>
<p style="color:#9aa0ae;font-size:14px">${FACTS.line}</p>
<div style="margin:20px 0">
<a href="${FACTS.bookUrl}" style="display:block;background:linear-gradient(180deg,#f04438,#b91c1c);color:#fff;text-decoration:none;text-align:center;font-size:17px;font-weight:800;padding:15px 16px;border-radius:12px;margin:0 0 10px">Book Appliance Repair</a>
<a href="${FACTS.phoneHref}" style="display:block;background:#17171f;border:1.5px solid #3a4a6b;color:#fff;text-decoration:none;text-align:center;font-size:17px;font-weight:800;padding:15px 16px;border-radius:12px;margin:0 0 10px">Call Top Speed — ${FACTS.phoneDisplay}</a>
<a href="${FACTS.speedyUrl}" style="display:block;background:#1d4ed8;color:#fff;text-decoration:none;text-align:center;font-size:17px;font-weight:800;padding:15px 16px;border-radius:12px">Ask Speedy AI</a>
</div>
<p style="color:#6d7280;font-size:12px">Sponsored · ${esc(ad.campaign)}. Only verified availability, pricing, guarantees and credentials are advertised.</p>
</main></body></html>`);
});

router.get('/super-fly/summary', staffGate, (_req, res) => {
  res.json({
    data: {
      ads: SUPER_FLY_ADS.map(adPayload),
      googleAds: {
        status: 'NOT_CONFIGURED',
        surfaces: ['Google Search', 'Google Maps', 'Google apps'],
        missing: ['GOOGLE_ADS_CLIENT_ID', 'GOOGLE_ADS_CLIENT_SECRET', 'GOOGLE_ADS_DEVELOPER_TOKEN', 'GOOGLE_ADS_LOGIN_CUSTOMER_ID', 'OAuth authorization (owner)'],
        note: 'Native Super Fly Stream delivery is live; the Google interconnect activates when the owner steps complete. No Google data is faked and no campaign state is changed here.',
      },
    },
  });
});

export default router;
