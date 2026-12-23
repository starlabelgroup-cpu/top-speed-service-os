/**
 * Low Fly Stream (PT-786, Ramone directives 2026-12-23: take the OLD
 * Fly Stream setup and create a separate ad stream system for
 * low-visibility partner websites — "we're going to call it Low Fly
 * Stream" — featured on news outlets, news websites and local
 * websites; "Create that Low Fly Stream system and have it available
 * in the workstation only for me to access, or for my marketers";
 * add it to the partnership website and integrate it with the
 * partnership network; "brand everything so we recognize everything
 * with tracking — every platform, everything has to have tracking";
 * Super Fly Stream stays separate as the flagship / Google Ads tier).
 *
 *   GET /low-fly/health          public — descriptor.
 *   GET /low-fly/playlist        public — the Low Fly rotation; every
 *                                ad carries partner-tagged click +
 *                                landing links (?p=<partnerCode>).
 *   GET /low-fly/go/:slug        public — records the click in Ad GPS
 *                                (stream low-fly-stream, partner +
 *                                placement attached), 302 to landing.
 *   GET /low-fly/ad/:slug        public — the ad's own landing page,
 *                                Low Fly branded, impression recorded.
 *   GET /low-fly/convert/:slug   public — records the booking event
 *                                in Ad GPS, 302 to booking carrying
 *                                UTM attribution for the partner.
 *   GET /low-fly/summary         STAFF — partner registry, placements,
 *                                embed snippets, tracking state.
 *
 * Tracking: every event flows into Ad GPS (the unified tracking
 * intake) tagged stream=low-fly-stream with the partner code and
 * placement, so Low Fly is tracked exactly like every other Top Speed
 * ad system. Event persistence inherits the Ad GPS gate: session-
 * scoped until AD_GPS_DATABASE_URL is configured — reported, never
 * faked. No spend, no campaign state lives here.
 */
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { recordEvent as recordAdGpsEvent } from './adGps.js';
import { LOW_FLY_ADS, findLowFlyAd } from '../data/lowFlyAds.js';
import { LOW_FLY_PARTNERS, findLowFlyPartner, lowFlyEmbedSnippet } from '../data/lowFlyPartners.js';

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

function partnerOf(req) {
  const code = String(req.query.p || '').trim();
  return findLowFlyPartner(code) || null;
}

function adPayload(ad, partner) {
  const q = partner ? `?p=${encodeURIComponent(partner.code)}` : '';
  return {
    slug: ad.slug,
    headline: ad.headline,
    body: ad.body,
    city: ad.city,
    service: ad.service,
    campaign: ad.campaign,
    durationSec: ad.durationSec,
    label: 'Sponsored · Low Fly Stream',
    partner: partner ? partner.code : null,
    clickUrl: `/api/v1/low-fly/go/${ad.slug}${q}`,
    landingUrl: `/api/v1/low-fly/ad/${ad.slug}${q}`,
    convertUrl: `/api/v1/low-fly/convert/${ad.slug}${q}`,
  };
}

function track(req, type, ad) {
  const partner = partnerOf(req);
  try {
    recordAdGpsEvent({
      stream: 'low-fly-stream',
      type,
      adId: ad.slug,
      link: `/api/v1/low-fly/ad/${ad.slug}`,
      surface: partner ? `low-fly/${partner.code}` : 'low-fly',
      placement: String(req.query.pl || ''),
      partner: partner ? partner.code : '',
      ts: new Date().toISOString(),
    });
  } catch { /* tracking never breaks the click or the page */ }
  return partner;
}

router.get('/low-fly/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'low-fly-stream',
    by: 'AdStream Technologies',
    tier: 'low-visibility partner websites — local news outlets, local websites',
    ads: LOW_FLY_ADS.length,
    partners: LOW_FLY_PARTNERS.length,
    tracking: 'ad-gps (stream=low-fly-stream, per-partner, per-placement)',
    separateFrom: 'super-fly-stream (flagship / Google Ads tier)',
  });
});

router.get('/low-fly/playlist', (req, res) => {
  const partner = partnerOf(req);
  res.json({ data: { ads: LOW_FLY_ADS.map((a) => adPayload(a, partner)), rotationSeconds: 30, partner: partner ? partner.code : null } });
});

router.get('/low-fly/go/:slug', (req, res) => {
  const ad = findLowFlyAd(req.params.slug);
  if (!ad) return res.status(404).json({ error: 'AD_NOT_FOUND' });
  const partner = track(req, 'click', ad);
  const q = partner ? `?p=${encodeURIComponent(partner.code)}` : '';
  return res.redirect(302, `/api/v1/low-fly/ad/${ad.slug}${q}`);
});

function esc(t) {
  return String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

router.get('/low-fly/ad/:slug', (req, res) => {
  const ad = findLowFlyAd(req.params.slug);
  if (!ad) return res.status(404).send('Ad not found');
  const partner = track(req, 'impression', ad);
  const q = partner ? `?p=${encodeURIComponent(partner.code)}` : '';
  res.type('html').send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(ad.headline)} — Top Speed Appliance</title></head>
<body style="margin:0;background:#0b0b10;color:#fff;font-family:system-ui,sans-serif">
<main style="max-width:560px;margin:0 auto;padding:20px">
<p style="color:#ffd23f;font-size:12px;letter-spacing:.12em">LOW FLY STREAM · PARTNER NETWORK${partner ? ' · ' + esc(partner.name.toUpperCase()) : ''}</p>
<h1 style="font-size:30px;line-height:1.15;margin:16px 0 8px">${esc(ad.headline)}</h1>
<p style="color:#cfd2dc;font-size:17px;line-height:1.5">${esc(ad.body)}</p>
<p style="color:#9aa0ae;font-size:14px">${FACTS.line}</p>
<div style="background:#17171f;border-radius:14px;padding:8px 16px;margin:18px 0">
<p style="font-size:18px"><a href="${FACTS.phoneHref}" style="color:#fff;text-decoration:none">Call Top Speed — ${FACTS.phoneDisplay}</a></p>
<p style="font-size:18px"><a href="/api/v1/low-fly/convert/${ad.slug}${q}" style="color:#fff;text-decoration:none">Book Appliance Repair</a></p>
<p style="font-size:18px"><a href="${FACTS.speedyUrl}" style="color:#fff;text-decoration:none">Ask Speedy AI</a></p>
</div>
<p style="color:#6d7280;font-size:12px">Sponsored · ${esc(ad.campaign)} · Low Fly Stream by AdStream Technologies. Only verified availability, pricing, guarantees and credentials are advertised.</p>
</main></body></html>`);
});

router.get('/low-fly/convert/:slug', (req, res) => {
  const ad = findLowFlyAd(req.params.slug);
  if (!ad) return res.status(404).json({ error: 'AD_NOT_FOUND' });
  const partner = track(req, 'booking', ad);
  const utm = new URLSearchParams({
    utm_source: 'lowfly',
    utm_medium: 'partner',
    utm_campaign: ad.campaign.toLowerCase().replace(/\s+/g, '-'),
    utm_content: ad.slug,
  });
  if (partner) utm.set('partner', partner.code);
  return res.redirect(302, `${FACTS.bookUrl}?${utm.toString()}`);
});

router.get('/low-fly/summary', staffGate, (_req, res) => {
  res.json({
    data: {
      ads: LOW_FLY_ADS.map((a) => adPayload(a, null)),
      partners: LOW_FLY_PARTNERS.map((p) => ({
        code: p.code,
        name: p.name,
        type: p.type,
        site: p.site,
        status: p.status,
        placements: p.placements.map((pl) => ({
          code: pl.code,
          label: pl.label,
          format: pl.format,
          embed: lowFlyEmbedSnippet(p.code, pl.code),
          playlistUrl: `/api/v1/low-fly/playlist?p=${encodeURIComponent(p.code)}`,
        })),
      })),
      tracking: {
        intake: 'ad-gps',
        stream: 'low-fly-stream',
        events: ['impression', 'click', 'booking'],
        perPartner: true,
        perPlacement: true,
        persistence: 'session-scoped until AD_GPS_DATABASE_URL is configured (Ad GPS gate) — reported, never faked',
      },
      note: 'Low Fly Stream serves the low-visibility partner tier only (local news outlets, local websites). Super Fly Stream remains the flagship / Google Ads tier. No spend and no campaign state lives here.',
    },
  });
});

export default router;
