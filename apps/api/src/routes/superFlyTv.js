/**
 * Super Fly Video Player — the Super Fly video platform (PT-792, Ramone
 * directives 2026-12-23/24: build the 24-hour programmed video platform
 * where the old Fly Stream used to be; the live-stream screen sits on the
 * flagship homepage under the Engage Overdrive TV logo; the player is
 * named "Super Fly Video Player"; the platform is integrated with Super
 * Fly Stream by AdStream — AdStream fills the commercial breaks).
 *
 * Flagship-served half (the standalone platform with its own database
 * `superflytv` is built locally; public hosting rides the PT-776 gate
 * family and is reported honestly, never faked):
 *
 *   GET /super-fly-tv/health    public — descriptor.
 *   GET /super-fly-tv/summary   STAFF — channels, the published 24-hour
 *                               rundown with NOW/NEXT, and the AdStream
 *                               break-fill integration state.
 *
 * Commercial breaks: the break inventory is the Super Fly Stream by
 * AdStream catalog (SUPER_FLY_ADS — the same playlist served at
 * /api/v1/super-fly/playlist). Break clicks go through
 * /api/v1/super-fly/go/<slug>, which records the click in Ad GPS before
 * redirecting to the ad's landing page. No separate ad inventory lives
 * here — one stream, one catalog, one tracking pipe.
 */
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { SUPER_FLY_ADS } from '../data/superFlyAds.js';
import { SUPER_FLY_FILMS } from '../assets/superFlyFilmsAll.js';

const router = Router();
const STAFF_ROLES = ['COMPANY_OWNER', 'ADMIN', 'MANAGER', 'DISPATCHER', 'CSR', 'TECH'];
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

const CHANNELS = [
  { number: 100, name: 'Fly TV One', about: 'General entertainment — the main Super Fly channel.' },
  { number: 101, name: 'Fly News 101', about: 'Top Speed news, offers and announcements.' },
  { number: 102, name: 'Fly Entertainment 102', about: 'Shows and features from the Top Speed network.' },
  { number: 103, name: 'Fly Home 103', about: 'Home appliance care, repair and know-how.' },
  { number: 104, name: 'Fly Music 104', about: 'Music programming on the Super Fly network.' },
  { number: 105, name: 'Fly Shopping 105', about: 'Appliances, parts and Top Speed offers.' },
  { number: 106, name: 'Engaged Overdrive TV', about: 'Overdrive programming channel.' },
];

// Published 24-hour rundown for Fly TV One (linear only; start hours EST).
const RUNDOWN = [
  { h: 0, t: 'Super Fly Video', d: 'Overnight programming on the Super Fly network.', film: 'ident.mp4' },
  { h: 1, t: 'Top Speed Anthem', d: 'The Top Speed Appliance anthem — everything for appliances, everything connected.', film: 'promo-anthem.mp4' },
  { h: 2, t: 'Fly Home: Appliance Care Basics', d: 'Keep your appliances running — care tips from Top Speed Appliance.', film: 'care-basics.mp4' },
  { h: 4, t: 'Super Fly Video', d: 'Overnight programming on the Super Fly network.', film: 'ident.mp4' },
  { h: 5, t: 'Top Speed Service Area: 65 Cities', d: 'Sixty-five South Florida cities, one Top Speed standard.', film: 'service-area.mp4' },
  { h: 6, t: 'Good Morning Top Speed', d: 'Start the day with Top Speed — services, offers and know-how.', film: 'morning.mp4' },
  { h: 8, t: 'Top Speed Service Show', d: 'Refrigerator, washer, dryer and oven repair know-how. $99 diagnostic credited toward $210 flat labor.', film: 'service-show.mp4' },
  { h: 9, t: 'Demo: Fridge Not Cooling', d: 'Demonstration — how a Top Speed technician tracks down a warm refrigerator: coils, fan, sensors.', film: 'demo-fridge.mp4' },
  { h: 10, t: 'Fly Home: Refrigerator & Ice Maker', d: 'Fridge and ice maker problems explained — and how Top Speed fixes them.', film: 'fridge-ice.mp4' },
  { h: 11, t: 'Fly Home: 10-Minute Appliance Care', d: 'Maintenance tutorial — ten minutes a month keeps appliances alive longer.', film: 'tutorial-care.mp4' },
  { h: 12, t: 'Top Speed Service Show', d: 'Midday repair programming from Top Speed Appliance. Book Mon–Fri 8am–7pm at (844) 460-7038.', film: 'service-show.mp4' },
  { h: 13, t: 'How Top Speed Pricing Works', d: 'Educational — the $99 credited diagnostic, $210 flat labor, and parts quoted in writing.', film: 'edu-pricing.mp4' },
  { h: 14, t: 'Fly Home: Washer & Dryer', d: 'Washer and dryer repair know-how from the Top Speed team.', film: 'washer-dryer.mp4' },
  { h: 15, t: 'Before & After: Range Restoration', d: 'Demonstration — a dead-igniter range restored, backed by the 90-day parts and labor warranty.', film: 'before-after.mp4' },
  { h: 16, t: 'Top Speed Service Show', d: 'Afternoon repair programming — book service at topspeedserviceos.com/book.', film: 'service-show.mp4' },
  { h: 17, t: 'Meet the Top Speed Team', d: 'Technician introductions — field pros, network pros, commercial specialists and the service center.', film: 'meet-the-team.mp4' },
  { h: 18, t: 'Fly Entertainment: Prime Time', d: 'Evening entertainment on Fly TV One.', film: 'ident.mp4' },
  { h: 19, t: 'Product Demo: French-Door Refrigerator', d: 'Product demonstration — twin cooling, door-in-door and smart diagnostics explained.', film: 'product-demo.mp4' },
  { h: 20, t: 'Engaged Overdrive TV', d: 'Overdrive programming on the Super Fly network.', film: 'overdrive' },
  { h: 22, t: 'Fly Music: Night Session', d: 'Music programming to close the day on Fly TV One.', film: 'ident.mp4' },
  { h: 23, t: 'Top Speed Commercial', d: 'Commercial appliance service for restaurants, laundromats, hotels and property portfolios.', film: 'commercial.mp4' },
];

// The Overdrive block cycles the six published Overdrive films (10s each).
const OVERDRIVE_FILMS = [
  'https://topspeedserviceos.com/overdrive/overdrive-film.mp4',
  'https://topspeedserviceos.com/overdrive/overdrive-film-v2.mp4',
  'https://topspeedserviceos.com/overdrive/overdrive-film-v3.mp4',
  'https://topspeedserviceos.com/overdrive/overdrive-film-v4.mp4',
  'https://topspeedserviceos.com/overdrive/overdrive-film-v5.mp4',
  'https://topspeedserviceos.com/overdrive/overdrive-film-v6.mp4',
];
const BREAK_SECONDS = 12; // branded break bumper at the start of every block

function guideNow() {
  const n = estNow();
  const hour = n.getHours();
  let idx = 0;
  for (let i = 0; i < RUNDOWN.length; i++) if (RUNDOWN[i].h <= hour) idx = i;
  const cur = RUNDOWN[idx];
  const nxt = RUNDOWN[(idx + 1) % RUNDOWN.length];
  let endH = nxt.h; if (endH <= cur.h) endH += 24;
  const elapsed = (hour - cur.h) * 3600 + n.getMinutes() * 60 + n.getSeconds();
  const blockDuration = (endH - cur.h) * 3600;
  const block = { startH: cur.h, endH: endH % 24, elapsedSeconds: elapsed, durationSeconds: blockDuration };
  if (elapsed < BREAK_SECONDS) {
    const b = SUPER_FLY_FILMS['break.mp4'];
    return { state: 'break', program: cur, next: nxt, block,
      film: { name: 'break.mp4', url: '/api/v1/super-fly-tv/film/break.mp4', durationSeconds: b.durationSeconds },
      offsetSeconds: elapsed };
  }
  const t = elapsed - BREAK_SECONDS;
  if (cur.film === 'overdrive') {
    const k = Math.floor(t / 10) % OVERDRIVE_FILMS.length;
    return { state: 'program', program: cur, next: nxt, block,
      film: { name: 'overdrive-' + (k + 1), url: OVERDRIVE_FILMS[k], durationSeconds: 10 },
      offsetSeconds: t % 10 };
  }
  const f = SUPER_FLY_FILMS[cur.film];
  return { state: 'program', program: cur, next: nxt, block,
    film: { name: cur.film, url: '/api/v1/super-fly-tv/film/' + cur.film, durationSeconds: f.durationSeconds },
    offsetSeconds: t % f.durationSeconds };
}

function estNow() {
  return new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' }));
}

function nowNext() {
  const hour = estNow().getHours();
  let idx = 0;
  for (let i = 0; i < RUNDOWN.length; i++) if (RUNDOWN[i].h <= hour) idx = i;
  return { now: RUNDOWN[idx], next: RUNDOWN[(idx + 1) % RUNDOWN.length] };
}

function adstreamState() {
  return {
    integratedWith: 'Super Fly Stream by AdStream Technologies',
    breakFill: 'Commercial breaks are filled from the Super Fly Stream playlist — one catalog, one tracking pipe.',
    playlistUrl: '/api/v1/super-fly/playlist',
    clickPath: '/api/v1/super-fly/go/<slug> (records the click in Ad GPS, then 302 to the ad landing page)',
    adsInCatalog: SUPER_FLY_ADS.length,
    ads: SUPER_FLY_ADS.map((a) => ({
      slug: a.slug,
      headline: a.headline,
      campaign: a.campaign,
      durationSec: a.durationSec,
      clickUrl: `/api/v1/super-fly/go/${a.slug}`,
      landingUrl: `/api/v1/super-fly/ad/${a.slug}`,
    })),
  };
}

router.get('/super-fly-tv/health', (_req, res) => {
  const nn = nowNext();
  res.json({
    ok: true,
    service: 'super-fly-video-player',
    name: 'Super Fly Video Player',
    viewer: 'https://topspeedserviceos.com/#sf-live-screen',
    homepageScreen: 'Flagship homepage, directly under the Engage Overdrive TV logo',
    channels: CHANNELS.length,
    nowPlaying: nn.now.t,
    nextProgram: nn.next.t,
    adstream: { integrated: true, system: 'Super Fly Stream by AdStream Technologies', ads: SUPER_FLY_ADS.length },
    playout: 'LIVE programmed playout on the flagship homepage video screen: GET /super-fly-tv/guide is the broadcast clock (program, film, offset); films serve at /super-fly-tv/film/:name with Range support; the screen joins at the live offset. The standalone platform HLS origin remains on the PT-776 hosting gate.',
  });
});

router.get('/super-fly-tv/guide', (_req, res) => {
  const g = guideNow();
  res.json({
    data: {
      channel: { number: 100, name: 'Fly TV One' },
      state: g.state,
      program: g.program,
      next: g.next,
      block: g.block,
      film: g.film,
      offsetSeconds: Math.round(g.offsetSeconds * 10) / 10,
      break: { atBlockStartSeconds: BREAK_SECONDS, filledBy: 'Super Fly Stream by AdStream', playlistUrl: '/api/v1/super-fly/playlist' },
      mode: 'programmed-linear — the schedule controls what plays; no on-demand selection',
    },
  });
});

router.get('/super-fly-tv/film/:name', (req, res) => {
  const f = SUPER_FLY_FILMS[req.params.name];
  if (!f) return res.status(404).json({ error: 'film not found' });
  const buf = f.buffer;
  res.set('Content-Type', 'video/mp4');
  res.set('Cross-Origin-Resource-Policy', 'cross-origin');
  res.set('Cache-Control', 'public, max-age=86400');
  const range = req.headers.range;
  if (range) {
    const m = /bytes=(\d*)-(\d*)/.exec(range);
    if (m) {
      let start = m[1] === '' ? 0 : parseInt(m[1], 10);
      let end = m[2] === '' ? buf.length - 1 : parseInt(m[2], 10);
      if (Number.isNaN(start) || start < 0) start = 0;
      if (Number.isNaN(end) || end >= buf.length) end = buf.length - 1;
      if (start > end) return res.status(416).end();
      res.status(206);
      res.set('Content-Range', 'bytes ' + start + '-' + end + '/' + buf.length);
      res.set('Accept-Ranges', 'bytes');
      res.set('Content-Length', String(end - start + 1));
      return res.end(buf.subarray(start, end + 1));
    }
  }
  res.set('Accept-Ranges', 'bytes');
  res.set('Content-Length', String(buf.length));
  return res.end(buf);
});

router.get('/super-fly-tv/summary', staffGate, (_req, res) => {
  const nn = nowNext();
  res.json({
    data: {
      name: 'Super Fly Video Player',
      platform: 'Super Fly video platform (PT-792) — 24-hour programmed broadcast, linear only, no on-demand library.',
      viewer: 'https://topspeedserviceos.com/#sf-live-screen',
      console: 'https://topspeedserviceos.com/super-fly-tv-console',
      channels: CHANNELS,
      rundown: RUNDOWN,
      nowPlaying: nn.now,
      nextProgram: nn.next,
      adstream: adstreamState(),
      hosting: {
        standalone: 'Built locally with its own database (superflytv) — API, broadcast engine, scheduler, playout, media and ads services.',
        publicHosting: 'The flagship homepage video screen plays the programmed channel live (guide + film routes in this router). The standalone platform (own database) public hosting rides the PT-776 gate family (owner step).',
      },
    },
  });
});

export default router;
