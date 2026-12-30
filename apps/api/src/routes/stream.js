import { Router } from 'express';
import * as ART1 from '../assets/racingAds1.js';
import * as ART2 from '../assets/racingAds2.js';
import * as ART3 from '../assets/racingAds3.js';
import * as ART4 from '../assets/racingAds4.js';
import { flywheelAds } from '../data/flywheelOverlay.js';

const RACING_ART = { ...ART1, ...ART2, ...ART3, ...ART4 };

/**
 * Streaming Placement Platform (PT-770, APR-20261222-002).
 *
 *   GET  /stream/playlist — the active rotation set (Racing Ads)
 *   GET  /stream/current  — the ad for the current 60-second slot.
 *        ?engaged=1&converted=1 carry the visitor's first-party state from
 *        the embed: engaged-but-not-booked visitors are served the
 *        retargeting pool (RA-08 $90 special, RA-04 referral, RA-02 Speedy).
 *   GET  /stream/art/:id  — the artwork bytes (WebP), cross-origin.
 *   POST /stream/events   — engagement telemetry from embeds (best-effort;
 *        the server-side audience database lives in Ad Visuals OS and
 *        merges with this surface — nothing here fakes a stored record).
 *
 * Public reads (published marketing assets). Mounted at the shared
 * /api/v1 prefix; this router applies NO unscoped auth gate.
 */
const router = Router();

const SLOT_MS = 60_000;
const RETARGET_POOL = ['RA-08', 'RA-04', 'RA-02'];

const ADS = [
  { id: 'RA-01', name: 'Pit-Crew Speed', link: 'https://topspeedserviceos.com/book', cta: 'Book Your Repair' },
  { id: 'RA-02', name: 'Meet Speedy', link: 'https://topspeedserviceos.com/connect', cta: 'Chat with Speedy' },
  { id: 'RA-03', name: '65 Cities. One Call.', link: 'https://topspeedserviceos.com/book', cta: 'Book in Your City' },
  { id: 'RA-04', name: 'Referral Finish Line', link: 'https://appliancereferral.com', cta: 'Start Earning — Give $25, Get $25' },
  { id: 'RA-05', name: 'Fridge Down? Back on Track.', link: 'https://topspeedserviceos.com/book', cta: 'Book Fridge Repair' },
  { id: 'RA-06', name: 'Washer Out of the Race?', link: 'https://topspeedserviceos.com/book', cta: 'Book Washer Repair' },
  { id: 'RA-07', name: 'Oven Cold? Back in the Race.', link: 'https://topspeedserviceos.com/book', cta: 'Book Oven Repair' },
  { id: 'RA-08', name: '$90 Diagnostic Special — holiday racer', link: 'https://topspeedserviceos.com/book', cta: 'Book the $90 Diagnostic Special' },
  // Real repair photo ads (Owner directive 2026-12-22: "Use real repairs
  // images") — the library's real-work master photos, already served by
  // Ads OS, rotating alongside the Racing brand artwork.
  { id: 'PHOTO-FRIDGE', name: 'Refrigerator Repair — real repair photo', link: 'https://topspeedserviceos.com/book', cta: 'Book Fridge Repair', artAbs: 'https://top-speed-service-os.vercel.app/api/v1/ads-os/img/photo-refrigerator-repair-master.jpg' },
  { id: 'PHOTO-WASHER', name: 'Washer Repair — real repair photo', link: 'https://topspeedserviceos.com/book', cta: 'Book Washer Repair', artAbs: 'https://top-speed-service-os.vercel.app/api/v1/ads-os/img/photo-washer-repair-master.jpg' },
  { id: 'PHOTO-DRYER', name: 'Dryer Repair — real repair photo', link: 'https://topspeedserviceos.com/book', cta: 'Book Dryer Repair', artAbs: 'https://top-speed-service-os.vercel.app/api/v1/ads-os/img/photo-dryer-repair-master.jpg' },
  { id: 'PHOTO-OVEN', name: 'Oven & Range Repair — real repair photo', link: 'https://topspeedserviceos.com/book', cta: 'Book Oven Repair', artAbs: 'https://top-speed-service-os.vercel.app/api/v1/ads-os/img/photo-oven-range-repair-master.jpg' },
  // PT-881 (Ramone, 2026-12-29): Nearby Local sponsored spot in the stream rotation.
  { id: 'RA-13', name: 'Nearby Local — Find Local Services Near You', link: 'https://topspeedserviceos.com/nearby-local', cta: 'Explore Nearby', artAbs: 'https://topspeedserviceos.com/api/v1/app/logo-images/nearby-local-badge' },
].map((a) => ({
  ...a,
  callLink: 'tel:+18444607038',
  callCta: 'Call (844) 460-7038',
  artUrl: a.artAbs || `/api/v1/stream/art/${a.id}`,
}));

const slotOf = (now) => Math.floor(now / SLOT_MS);
const pick = (list, slot) => list[((slot % list.length) + list.length) % list.length];

router.get('/stream/playlist', (req, res) => {
  // Flywheel Bridge overlay (APR-20261222): ads published from the
  // Flywheel platform join the rotation additively; ADS is untouched.
  const all = [...ADS, ...flywheelAds];
  res.json({ data: { rotationSeconds: SLOT_MS / 1000, count: all.length, ads: all } });
});

router.get('/stream/current', (req, res) => {
  const now = Date.now();
  const slot = slotOf(now);
  const engaged = req.query.engaged === '1';
  const converted = req.query.converted === '1';
  const retargeting = engaged && !converted;
  const all = [...ADS, ...flywheelAds];
  const pool = retargeting ? ADS.filter((a) => RETARGET_POOL.includes(a.id)) : all;
  const ad = pick(pool.length ? pool : all, slot);
  res.set('Cache-Control', 'no-store');
  res.json({
    data: {
      ad, slot, mode: retargeting ? 'retargeting' : 'standard',
      rotationSeconds: SLOT_MS / 1000,
      nextChangeInSec: Math.ceil((SLOT_MS - (now % SLOT_MS)) / 1000),
      surface: req.query.surface || null,
    },
  });
});

router.get('/stream/art/:id', (req, res) => {
  const key = `${String(req.params.id || '').replace('-', '_')}_B64`;
  const b64 = RACING_ART[key];
  if (!b64) return res.status(404).json({ error: 'Art not found', code: 'ART_NOT_FOUND' });
  const buf = Buffer.from(b64, 'base64');
  res.set('Content-Type', 'image/webp');
  res.set('Cross-Origin-Resource-Policy', 'cross-origin');
  res.set('Cache-Control', 'public, max-age=86400');
  return res.send(buf);
});

router.post('/stream/events', (req, res) => {
  // Telemetry intake: accepted for funnel counting at the edge. The
  // authoritative audience store is Ad Visuals OS (PT-770 local system);
  // this endpoint never claims a database write it did not make.
  res.status(202).json({ data: { accepted: true } });
});

export default router;

