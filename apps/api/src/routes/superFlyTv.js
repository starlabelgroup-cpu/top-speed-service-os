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
  { h: 0, t: 'Super Fly Night Stream' },
  { h: 2, t: 'Fly Home: Appliance Care Basics' },
  { h: 4, t: 'Super Fly Night Stream' },
  { h: 6, t: 'Good Morning Top Speed' },
  { h: 8, t: 'Top Speed Service Show' },
  { h: 10, t: 'Fly Home: Refrigerator & Ice Maker' },
  { h: 12, t: 'Top Speed Service Show' },
  { h: 14, t: 'Fly Home: Washer & Dryer' },
  { h: 16, t: 'Top Speed Service Show' },
  { h: 18, t: 'Fly Entertainment: Prime Time' },
  { h: 20, t: 'Engaged Overdrive TV' },
  { h: 22, t: 'Fly Music: Night Session' },
];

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
    viewer: 'https://topspeedserviceos.com/super-fly-tv',
    homepageScreen: 'Flagship homepage, directly under the Engage Overdrive TV logo',
    channels: CHANNELS.length,
    nowPlaying: nn.now.t,
    nextProgram: nn.next.t,
    adstream: { integrated: true, system: 'Super Fly Stream by AdStream Technologies', ads: SUPER_FLY_ADS.length },
    playout: 'Program board and guide run on the published 24-hour rundown; full HLS playout activates when platform hosting is connected (PT-776 gate family).',
  });
});

router.get('/super-fly-tv/summary', staffGate, (_req, res) => {
  const nn = nowNext();
  res.json({
    data: {
      name: 'Super Fly Video Player',
      platform: 'Super Fly video platform (PT-792) — 24-hour programmed broadcast, linear only, no on-demand library.',
      viewer: 'https://topspeedserviceos.com/super-fly-tv',
      console: 'https://topspeedserviceos.com/super-fly-tv-console',
      channels: CHANNELS,
      rundown: RUNDOWN,
      nowPlaying: nn.now,
      nextProgram: nn.next,
      adstream: adstreamState(),
      hosting: {
        standalone: 'Built locally with its own database (superflytv) — API, broadcast engine, scheduler, playout, media and ads services.',
        publicHosting: 'NOT_CONFIGURED — rides the PT-776 hosting gate family (owner step). The flagship-served viewer, homepage screen and this console are live now.',
      },
    },
  });
});

export default router;
