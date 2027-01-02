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
import { FLY_TV_ONE_TIPS, NETWORK_TIPS, NETWORK_REPAIR } from '../data/flyLiveVideos.js';

const router = Router();
const STAFF_ROLES = ['COMPANY_OWNER', 'ADMIN', 'MANAGER', 'DISPATCHER', 'CSR', 'TECH'];
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

const CHANNELS = [
  { number: 100, name: 'Fly TV One', about: 'Appliance and appliance-repair programming around the clock — the main Super Fly channel.' },
  { number: 101, name: 'Fly News 101', about: 'Top Speed news, offers and announcements.' },
  { number: 102, name: 'Fly Entertainment 102', about: 'Shows and features from the Top Speed network.' },
  { number: 103, name: 'Fly Home 103', about: 'Home appliance care, repair and know-how.' },
  { number: 104, name: 'Fly Music 104', about: 'Music programming on the Super Fly network.' },
  { number: 105, name: 'Fly Shopping 105', about: 'Appliances, parts and Top Speed offers.' },
  { number: 106, name: 'Engaged Overdrive TV', about: 'Overdrive programming channel.' },
];

// Published 24-hour rundown for Fly TV One (linear only; start hours EST).
// PT-874 (Ramone, 2026-12-29): Fly TV One linear carries ONLY appliance and
// appliance-repair programming, rotating all day. Top Speed Appliance videos
// are NOT in this rundown — they are on demand by viewer choice (ON_DEMAND).
const RUNDOWN = [
  { h: 0, t: 'Fly Home: Appliance Care Basics', d: 'Keep your appliances running — care tips from Top Speed Appliance.', film: 'care-basics.mp4' },
  { h: 1, t: 'Demo: Fridge Not Cooling', d: 'Demonstration — how a Top Speed technician tracks down a warm refrigerator: coils, fan, sensors.', film: 'demo-fridge.mp4' },
  { h: 2, t: 'Fly Home: Refrigerator & Ice Maker', d: 'Fridge and ice maker problems explained — and how Top Speed fixes them.', film: 'fridge-ice.mp4' },
  { h: 3, t: 'Fly Home: 10-Minute Appliance Care', d: 'Maintenance tutorial — ten minutes a month keeps appliances alive longer.', film: 'tutorial-care.mp4' },
  { h: 4, t: 'Fly Home: Washer & Dryer', d: 'Washer and dryer repair know-how from the Top Speed team.', film: 'washer-dryer.mp4' },
  { h: 5, t: 'Before & After: Range Restoration', d: 'Demonstration — a dead-igniter range restored, backed by the 90-day parts and labor warranty.', film: 'before-after.mp4' },
  { h: 6, t: 'Product Demo: French-Door Refrigerator', d: 'Product demonstration — twin cooling, door-in-door and smart diagnostics explained.', film: 'product-demo.mp4' },
  { h: 7, t: 'Fly Home: Appliance Care Basics', d: 'Keep your appliances running — care tips from Top Speed Appliance.', film: 'care-basics.mp4' },
  { h: 8, t: 'Demo: Fridge Not Cooling', d: 'Demonstration — how a Top Speed technician tracks down a warm refrigerator: coils, fan, sensors.', film: 'demo-fridge.mp4' },
  { h: 9, t: 'Fly Home: Refrigerator & Ice Maker', d: 'Fridge and ice maker problems explained — and how Top Speed fixes them.', film: 'fridge-ice.mp4' },
  { h: 10, t: 'Fly Home: 10-Minute Appliance Care', d: 'Maintenance tutorial — ten minutes a month keeps appliances alive longer.', film: 'tutorial-care.mp4' },
  { h: 11, t: 'Fly Home: Washer & Dryer', d: 'Washer and dryer repair know-how from the Top Speed team.', film: 'washer-dryer.mp4' },
  { h: 12, t: 'Before & After: Range Restoration', d: 'Demonstration — a dead-igniter range restored, backed by the 90-day parts and labor warranty.', film: 'before-after.mp4' },
  { h: 13, t: 'Product Demo: French-Door Refrigerator', d: 'Product demonstration — twin cooling, door-in-door and smart diagnostics explained.', film: 'product-demo.mp4' },
  { h: 14, t: 'Fly Home: Appliance Care Basics', d: 'Keep your appliances running — care tips from Top Speed Appliance.', film: 'care-basics.mp4' },
  { h: 15, t: 'Demo: Fridge Not Cooling', d: 'Demonstration — how a Top Speed technician tracks down a warm refrigerator: coils, fan, sensors.', film: 'demo-fridge.mp4' },
  { h: 16, t: 'Fly Home: Refrigerator & Ice Maker', d: 'Fridge and ice maker problems explained — and how Top Speed fixes them.', film: 'fridge-ice.mp4' },
  { h: 17, t: 'Fly Home: 10-Minute Appliance Care', d: 'Maintenance tutorial — ten minutes a month keeps appliances alive longer.', film: 'tutorial-care.mp4' },
  { h: 18, t: 'Fly Home: Washer & Dryer', d: 'Washer and dryer repair know-how from the Top Speed team.', film: 'washer-dryer.mp4' },
  { h: 19, t: 'Before & After: Range Restoration', d: 'Demonstration — a dead-igniter range restored, backed by the 90-day parts and labor warranty.', film: 'before-after.mp4' },
  { h: 20, t: 'Product Demo: French-Door Refrigerator', d: 'Product demonstration — twin cooling, door-in-door and smart diagnostics explained.', film: 'product-demo.mp4' },
  { h: 21, t: 'Fly Home: Appliance Care Basics', d: 'Keep your appliances running — care tips from Top Speed Appliance.', film: 'care-basics.mp4' },
  { h: 22, t: 'Demo: Fridge Not Cooling', d: 'Demonstration — how a Top Speed technician tracks down a warm refrigerator: coils, fan, sensors.', film: 'demo-fridge.mp4' },
  { h: 23, t: 'Fly Home: Refrigerator & Ice Maker', d: 'Fridge and ice maker problems explained — and how Top Speed fixes them.', film: 'fridge-ice.mp4' },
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
// PT-874 (Ramone, 2026-12-29): Top Speed Appliance videos are ON DEMAND ONLY —
// they play when a viewer chooses one, never in the Fly TV One linear rundown.
const ON_DEMAND = [
  { t: 'Top Speed Anthem', d: 'The Top Speed Appliance anthem — everything for appliances, everything connected.', film: 'promo-anthem.mp4' },
  { t: 'Good Morning Top Speed', d: 'Start the day with Top Speed — services, offers and know-how.', film: 'morning.mp4' },
  { t: 'Top Speed Service Show', d: 'Refrigerator, washer, dryer and oven repair know-how. $99 diagnostic credited toward $210 flat labor.', film: 'service-show.mp4' },
  { t: 'How Top Speed Pricing Works', d: 'Educational — the $99 credited diagnostic, $210 flat labor, and parts quoted in writing.', film: 'edu-pricing.mp4' },
  { t: 'Top Speed Service Area: 65 Cities', d: 'Sixty-five South Florida cities, one Top Speed standard.', film: 'service-area.mp4' },
  { t: 'Meet the Top Speed Team', d: 'Technician introductions — field pros, network pros, commercial specialists and the service center.', film: 'meet-the-team.mp4' },
  { t: 'Top Speed Commercial', d: 'Commercial appliance service for restaurants, laundromats, hotels and property portfolios.', film: 'commercial.mp4' },
  { t: 'Engaged Overdrive TV', d: 'Overdrive programming on the Super Fly network.', film: null, url: 'https://topspeedserviceos.com/overdrive/overdrive-film-v2.mp4', durationSeconds: 10 },
];

// PT-874 (Ramone, 2026-12-29): FLY LIVE — the programmed stream of appliance
// and appliance-repair videos from the YouTube library. Every entry was
// verified live through YouTube oEmbed on 2026-12-29 (title + author as
// returned by YouTube). Fly TV One plays this library all day; the pick
// rotates hourly. Top Speed Appliance videos are never in this library —
// they are on demand only (ON_DEMAND above).
const YOUTUBE_LIBRARY = [
  { id: '45fPPzee364', category: 'Refrigerator', title: 'Refrigerator Isn’t Cooling — Refrigerator Troubleshooting', author: 'RepairClinic.com' },
  { id: 'GJH498BtqR0', category: 'Washer', title: 'Washer Won’t Spin/Drain? Two Terminal Switch Testing, Repair', author: 'RepairClinic.com' },
  { id: '6gWVmk2eyUE', category: 'Washer', title: 'Mastering Bosch classixx washing machine, Dismantling and Troubleshooting on WAE24364 To Take Apart', author: 'how-2-repair.com' },
  { id: 'QFIh7Dng8XE', category: 'Washer', title: '🔧 Samsung EcoBubble Washing Machine Repair Guide 🔧 Dismantling To Take Apart', author: 'how-2-repair.com' },
  { id: '2LK6mbsp2uc', category: 'Dryer', title: 'Dryer Maintenance Tips', author: 'RepairClinic.com' },
  { id: 'bEgjUyB3vng', category: 'Dryer', title: 'How To Repair A GE Gas Dryer That Has No Heat', author: 'TheDIYGuyDOTnet' },
  { id: 'I7kVsp4GduM', category: 'Oven & Range', title: 'Oven Not Heating? Igniter Testing – Gas Oven Troubleshooting', author: 'RepairClinic.com' },
  { id: '5iGsEb4gQIM', category: 'Oven & Range', title: 'GE OVEN BAKE NOT WORKING (FIXED) 🔥', author: 'Quick and Easy - 5 Minute Appliance Fixes' },
  { id: 'ULjcb13vhvQ', category: 'Oven & Range', title: '✨ Gas Oven Won’t Heat Up - Save $$$ By Fixing It Yourself ✨', author: 'Scott The Fix-It Guy' },
  { id: '1uATa6kjNe0', category: 'Dishwasher', title: 'How to Fix Bosch Dishwasher Error E61 03 - Water Not Draining, Reset and Fix Steps', author: 'Checkmark Tutorial' },
  // PT-895 (Ramone, 2026-12-30): 1,000 appliance tips + maintenance videos
  // ordered for Fly TV One — data module apps/api/src/data/flyLiveVideos.js.
  ...FLY_TV_ONE_TIPS,
];

// PT-874 categories (Ramone, 2026-12-29): the Fly Live category system,
// powered by Speedy AI on OpenAI GPT-4o, designed to upgrade to OpenAI 6 at
// the AI Gateway (PT-855) without changing the categories. Speedy curates
// which library videos sit in each category, writes the on-air descriptions,
// and answers viewer questions about every category in Ask Speedy.
const POWERED_BY = {
  engine: 'Speedy AI',
  provider: 'OpenAI',
  model: 'GPT-4o',
  upgradePath: 'OpenAI 6',
  note: 'Category curation, descriptions and rotation are powered by Speedy AI (OpenAI GPT-4o today). The model upgrades at the AI Gateway; the category system does not change. Curation standard (Ramone, 2026-12-29): videos must be playing for viewer attraction — appliance videos that show offers, ideas, techniques, tips, deals, info, sales, training, education, business, skills and more.',
};
const VIDEO_CATEGORIES = [
  { name: 'Refrigerator & Ice Maker', kind: 'appliance', about: 'Cooling, ice, frost and airflow repairs.', videoIds: ['45fPPzee364'], feeds: [] },
  { name: 'Washer', kind: 'appliance', about: 'Spin, drain, agitate, bearings and seals.', videoIds: ['GJH498BtqR0', '6gWVmk2eyUE', 'QFIh7Dng8XE'], feeds: [] },
  { name: 'Dryer', kind: 'appliance', about: 'No-heat, no-start, belts, vents and maintenance.', videoIds: ['2LK6mbsp2uc', 'bEgjUyB3vng'], feeds: [] },
  { name: 'Oven & Range', kind: 'appliance', about: 'Igniters, bake and broil elements, temperature faults.', videoIds: ['I7kVsp4GduM', '5iGsEb4gQIM', 'ULjcb13vhvQ'], feeds: [] },
  { name: 'Dishwasher', kind: 'appliance', about: 'Draining, leaks, racks, pumps and error codes.', videoIds: ['1uATa6kjNe0'], feeds: [] },
  { name: 'Appliance Repair — Full Library Feed', kind: 'feed', about: 'The Appliance Repair Videos playlist: refrigerators, washers, dryers, stoves, dishwashers and microwaves.', videoIds: [], feeds: [{ title: 'Appliance Repair Videos', url: 'https://www.youtube.com/playlist?list=PLzMQZSxC-ydsJxsbJSYWQ-65gK6Sh9Lgj', playlistId: 'PLzMQZSxC-ydsJxsbJSYWQ-65gK6Sh9Lgj', videoCount: 72, countVerified: 'Enumerated on the playlist page, 2026-12-29' }] },
  { name: 'Speedy Quick Fix', kind: 'speedy', about: 'NEW — fixes that take five minutes or less, picked by Speedy AI.', videoIds: [], feeds: [] },
  { name: 'Not Cooling — Fridge Emergencies', kind: 'speedy', about: 'NEW — symptom-first programming for warm refrigerators and freezers.', videoIds: ['45fPPzee364'], feeds: [] },
  { name: 'No Heat — Dryers & Ovens', kind: 'speedy', about: 'NEW — igniters, elements, fuses and gas valves, by symptom.', videoIds: ['bEgjUyB3vng', 'I7kVsp4GduM', 'ULjcb13vhvQ'], feeds: [] },
  { name: 'Won’t Spin, Won’t Drain', kind: 'speedy', about: 'NEW — washer and dishwasher drain and spin faults.', videoIds: ['GJH498BtqR0', '1uATa6kjNe0'], feeds: [] },
  { name: 'Error Codes Decoded', kind: 'speedy', about: 'NEW — what the code on the display actually means and what to check first.', videoIds: ['1uATa6kjNe0'], feeds: [] },
  { name: 'Know Your Appliance', kind: 'speedy', about: 'NEW — how compressors, igniters, pumps and motors actually work.', videoIds: ['6gWVmk2eyUE', 'QFIh7Dng8XE'], feeds: [] },
  { name: 'Test It Like a Tech', kind: 'speedy', about: 'NEW — multimeter and continuity testing, the way technicians diagnose.', videoIds: ['GJH498BtqR0', 'I7kVsp4GduM'], feeds: [] },
  { name: 'Before You Call', kind: 'speedy', about: 'NEW — the checks to run before booking a technician, chosen by Speedy AI.', videoIds: ['2LK6mbsp2uc', '45fPPzee364'], feeds: [] },
  { name: 'Commercial Appliances', kind: 'speedy', about: 'NEW — restaurant, laundromat and property-portfolio appliance programming.', videoIds: [], feeds: [] },
  { name: 'Smart Appliance Diagnostics', kind: 'speedy', about: 'NEW — connected appliances, sensors and smart error reporting.', videoIds: [], feeds: [] },
  { name: 'Seasonal Ready — South Florida', kind: 'speedy', about: 'NEW — hurricane season, heat waves and holiday loads: keep appliances ready.', videoIds: ['2LK6mbsp2uc'], feeds: [] },
  { name: 'Offers & Deals', kind: 'speedy', about: 'NEW — appliance offers, deals and money-saving ideas for viewers.', videoIds: [], feeds: [] },
  { name: 'Tips & Techniques', kind: 'speedy', about: 'NEW — the techniques and tips that make repairs faster and safer.', videoIds: ['2LK6mbsp2uc', 'GJH498BtqR0'], feeds: [] },
  { name: 'Training, Education & Skills', kind: 'speedy', about: 'NEW — training and education that build real appliance-repair skills and business know-how.', videoIds: ['6gWVmk2eyUE', 'QFIh7Dng8XE'], feeds: [] },
];
// PT-895 (Ramone, 2026-12-30): programme the tips & maintenance expansion
// into the Fly Live category system — each video joins its appliance
// category and the Tips & Maintenance collection. Repair videos are NOT
// here: they live in the Speedy Video Network library only (portal + app).
const PT895_CAT_BY_LABEL = { Refrigerator: 'Refrigerator & Ice Maker', Washer: 'Washer', Dryer: 'Dryer', 'Oven & Range': 'Oven & Range', Dishwasher: 'Dishwasher', Microwave: 'Microwave' };
(function programmePt895() {
  const byName = new Map(VIDEO_CATEGORIES.map((c) => [c.name, c]));
  const ensure = (name, kind, about) => {
    if (!byName.has(name)) { const c = { name, kind, about, videoIds: [], feeds: [] }; VIDEO_CATEGORIES.push(c); byName.set(name, c); }
    return byName.get(name);
  };
  ensure('Microwave', 'appliance', 'NEW — PT-895: microwave care, tips and maintenance.');
  const tips = ensure('Tips & Maintenance', 'speedy', 'NEW — PT-895: the appliance tips and maintenance collection Ramone ordered for Fly TV One — every video verified via YouTube oEmbed.');
  for (const v of FLY_TV_ONE_TIPS) {
    const catName = PT895_CAT_BY_LABEL[v.category];
    if (catName) byName.get(catName).videoIds.push(v.id);
    tips.videoIds.push(v.id);
  }
})();

function libraryTotals() {
  const feedVideos = VIDEO_CATEGORIES.reduce((n, c) => n + c.feeds.reduce((m, f) => m + (f.videoCount || 0), 0), 0);
  return { individualVideos: YOUTUBE_LIBRARY.length, feedVideos, totalVideos: YOUTUBE_LIBRARY.length + feedVideos, targetVideos: 1500 };
}

function youtubePick() {
  const idx = Math.floor(Date.now() / 3600000) % YOUTUBE_LIBRARY.length;
  const v = YOUTUBE_LIBRARY[idx];
  return {
    stream: 'Fly Live',
    videoId: v.id,
    title: v.title,
    author: v.author,
    category: v.category,
    embedUrl: 'https://www.youtube-nocookie.com/embed/' + v.id,
    playlist: YOUTUBE_LIBRARY.map((x) => x.id).join(','),
    librarySize: YOUTUBE_LIBRARY.length,
  };
}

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

// ------------------------------------------------------------------
// PT-918 SPEED DRIVE AI ADS (Ramone's order, 2027-01-02): the Speedy Video
// Platform's OWN video ad system — "Speed Drive". It serves ONLY the Speedy
// Video Platform surface. It is a separate system from Super Fly Stream by
// AdStream (which fills the flagship broadcast breaks and is untouched by
// this block): no Fly Stream or AdStream code, catalog or playlist is used
// here. Spots carry locked facts only ($90 diagnostic special; $99 diagnostic
// credited toward repair / $210 flat labor; Mon-Fri 8am-7pm; (844) 460-7038).
const SPEED_DRIVE_SPOTS = [
  {
    slug: 'diagnostic-special',
    headline: '$90 Diagnostic Special',
    body: 'Appliance trouble? Book a diagnostic for $90, credited toward your repair. Mon-Fri 8am-7pm.',
    durationSec: 12,
  },
  {
    slug: 'rate-card',
    headline: '$99 Diagnostic - $210 Flat Labor',
    body: 'Our standard rate card: $99 diagnostic credited toward repair, $210 flat labor, parts separate. 90-day parts and labor warranty.',
    durationSec: 12,
  },
  {
    slug: 'refer-earn',
    headline: 'Refer & Earn',
    body: 'Tell a neighbor about Top Speed Appliance and earn credit toward future service when they book.',
    durationSec: 12,
  },
];

function speedDriveState() {
  return {
    system: 'Speed Drive AI Ads',
    platform: 'Speedy Video Platform',
    about: 'The Speedy Video Platform\'s own video ad system (PT-918, Ramone 2027-01-02). Breaks on the platform are filled by Speed Drive only - no Fly Stream, no AdStream.',
    playlistUrl: '/api/v1/super-fly-tv/speed-drive',
    spots: SPEED_DRIVE_SPOTS.map((s) => ({
      slug: s.slug,
      headline: s.headline,
      body: s.body,
      durationSec: s.durationSec,
      bookUrl: 'https://topspeedserviceos.com/book',
      callUrl: 'tel:+18444607038',
      phone: '(844) 460-7038',
    })),
  };
}

router.get('/super-fly-tv/speed-drive', (_req, res) => {
  res.json({ data: speedDriveState() });
});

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
    speedDrive: { system: 'Speed Drive AI Ads', platform: 'Speedy Video Platform', spots: SPEED_DRIVE_SPOTS.length, playlistUrl: '/api/v1/super-fly-tv/speed-drive' },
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
      stream: { name: 'Fly Live', about: 'Program streaming of all videos — the appliance and appliance-repair YouTube library, playing all day on Fly TV One.' },
      youtube: youtubePick(),
      mode: 'programmed-linear — Fly TV One plays appliance and appliance-repair programming only; Top Speed Appliance videos are on demand by viewer choice at /api/v1/super-fly-tv/on-demand',
    },
  });
});

router.get('/super-fly-tv/youtube-library', (_req, res) => {
  res.json({
    data: {
      stream: 'Fly Live',
      about: 'Program streaming of all videos — appliance and appliance-repair videos from the YouTube library, verified via YouTube oEmbed (PT-874, 2026-12-29; PT-895 tips & maintenance expansion, 2026-12-30).',
      nowPlaying: youtubePick(),
      library: YOUTUBE_LIBRARY.map((v) => ({
        videoId: v.id, title: v.title, author: v.author, category: v.category,
        watchUrl: 'https://www.youtube.com/watch?v=' + v.id,
        embedUrl: 'https://www.youtube-nocookie.com/embed/' + v.id,
      })),
    },
  });
});

// PT-895 (Ramone, 2026-12-30): the Speedy Video Network library — BOTH
// categories (appliance tips & maintenance AND appliance repair) for the
// Speedy Video Network portal and the Speedy Video app ONLY. Repair videos
// served here never enter the Fly TV One linear rotation above.
router.get('/super-fly-tv/network-library', (_req, res) => {
  const shape = (v) => ({
    videoId: v.id, title: v.title, author: v.author, category: v.category, group: v.group,
    watchUrl: 'https://www.youtube.com/watch?v=' + v.id,
    embedUrl: 'https://www.youtube-nocookie.com/embed/' + v.id,
  });
  res.json({
    data: {
      network: 'Speedy Video Network',
      about: 'Appliance tips, maintenance and repair videos for the Speedy Video Network portal and app — every video verified via YouTube oEmbed on 2026-12-30, English only, appliance only.',
      totals: { tipsMaintenance: NETWORK_TIPS.length, repair: NETWORK_REPAIR.length, total: NETWORK_TIPS.length + NETWORK_REPAIR.length },
      videos: [...NETWORK_TIPS.map(shape), ...NETWORK_REPAIR.map(shape)],
    },
  });
});

router.get('/super-fly-tv/categories', (_req, res) => {
  res.json({
    data: {
      stream: 'Fly Live',
      platform: 'Super Fly Video — 24-hour super advanced video and ads streaming platform',
      poweredBy: POWERED_BY,
      totals: libraryTotals(),
      categories: VIDEO_CATEGORIES.map((c) => ({
        name: c.name, kind: c.kind, about: c.about,
        videos: c.videoIds.map((id) => {
          const v = YOUTUBE_LIBRARY.find((x) => x.id === id);
          return v ? { videoId: v.id, title: v.title, author: v.author, watchUrl: 'https://www.youtube.com/watch?v=' + v.id } : { videoId: id };
        }),
        feeds: c.feeds,
      })),
    },
  });
});

router.get('/super-fly-tv/sources', (_req, res) => {
  res.json({
    data: {
      stream: 'Fly Live',
      platform: 'Super Fly Video — 24-hour super advanced video and ads streaming platform (video: Fly Live library + Top Speed films; ads: Super Fly Stream by AdStream)',
      links: {
        guide: '/api/v1/super-fly-tv/guide',
        youtubeLibrary: '/api/v1/super-fly-tv/youtube-library',
        categories: '/api/v1/super-fly-tv/categories',
        topSpeedOnDemand: '/api/v1/super-fly-tv/on-demand',
        adsPlaylist: '/api/v1/super-fly/playlist',
        adsClickPath: '/api/v1/super-fly/go/<slug>',
      },
      videoSources: YOUTUBE_LIBRARY.map((v) => ({ title: v.title, author: v.author, category: v.category, watchUrl: 'https://www.youtube.com/watch?v=' + v.id })),
      feedSources: VIDEO_CATEGORIES.flatMap((c) => c.feeds.map((f) => ({ title: f.title, url: f.url, videoCount: f.videoCount }))),
      filmSources: ON_DEMAND.map((it) => ({ title: it.t, url: it.url || ('https://topspeedserviceos.com/api/v1/super-fly-tv/film/' + it.film) })),
      totals: libraryTotals(),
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

router.get('/super-fly-tv/on-demand', (_req, res) => {
  res.json({
    data: {
      channel: { number: 100, name: 'Fly TV One' },
      mode: 'on-demand — Top Speed Appliance videos play only when a viewer chooses one; they never interrupt the Fly TV One appliance rundown',
      items: ON_DEMAND.map((it) => {
        const f = it.film ? SUPER_FLY_FILMS[it.film] : null;
        return {
          t: it.t, d: it.d, film: it.film,
          url: it.url || ('/api/v1/super-fly-tv/film/' + it.film),
          durationSeconds: it.durationSeconds || (f ? f.durationSeconds : null),
        };
      }),
    },
  });
});

router.get('/super-fly-tv/summary', staffGate, (_req, res) => {
  const nn = nowNext();
  res.json({
    data: {
      name: 'Super Fly Video Player',
      platform: 'Super Fly video platform (PT-792) — 24-hour programmed broadcast of appliance and appliance-repair programming on Fly TV One (PT-874); Top Speed Appliance videos are on demand by viewer choice, never in the linear rundown.',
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
