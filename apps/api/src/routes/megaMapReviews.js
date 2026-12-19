// Super MegaMap Pack Reviews — map-pack presence + honest review engine
// (the Owner, 2026-12-11 16:53 EST: "I need interactions from users daily
// with potential super megamap pack reviews system to build from this";
// addendum 16:54 EST: integrate Google (GBP/Search Console/Maps), Bing
// (Webmaster/Bing Places/Maps), Apple Maps (Apple Business Connect/MapKit)).
//
// Staff only: GET /megamap-reviews/console — per-route gate ONLY (shared
// /api/v1 prefix; never an unscoped router.use auth wall).
// Honesty law: real reviews only, NO invented reviews/ratings ever.
// Google review link RETIRED: GBP deleted by the Owner 2026-12-11.
// Internal Top Reviews is the only review destination now.
// $25 review credit = PRICE-06: any rating, once per completed job,
// office-applied to next invoice, never tied to a good rating or to
// posting on Google; separate from referrals (PRICE-05).
// Direct sending is GATED: review requests use approved templates only,
// consent/opt-in gated, no unsolicited SMS/email beyond approved gates.
// Response drafts are DRAFTS ONLY — Owner approval before posting.
// Public street address stays hidden on every listing (standing rule).
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { store } from '../data/store.js';
import { NOTIFICATION_TEMPLATES } from '../services/notifications.js';
import { MEGAMAP_REVIEWS_CONTENT_HTML } from '../data/megamapReviewsContent.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

export const CANONICAL_REVIEW_LINK = 'https://topspeedserviceos.com/top-reviews';
// Verified profile reading carried in the 2026-12-11 brief. Count only —
// our star average is NOT asserted here until read from the profile.
export const VERIFIED_REVIEW_COUNT = 16;
export const VERIFIED_REVIEW_SOURCE = 'Historical verified GBP count before profile deletion 2026-12-11; not a current profile reading';

// Screenshot evidence: Google "top speed appliance near me", Lauderhill,
// 2026-12-11. Top Speed ranked organic top-4 but was NOT in the map pack.
// STALE WARNING: competitor counts move daily; re-read before acting.
export const COMPETITOR_SEED = [
  { rank: 1, name: "Appliances N' Things", rating: 4.7, reviews: 178 },
  { rank: 2, name: 'CRS Appliance', rating: 4.6, reviews: 265 },
  { rank: 3, name: 'Mega Appliance Pro', rating: 4.2, reviews: 99 },
];
export const COMPETITOR_SOURCE = 'Owner screenshot, Google Places pack, Lauderhill, 2026-12-11 — re-verify before use; counts go stale daily';

function gapMath() {
  return COMPETITOR_SEED.map((c) => {
    const needed = Math.max(0, c.reviews - VERIFIED_REVIEW_COUNT);
    return {
      ...c,
      reviewsNeededToMatchCount: needed,
      // Scenarios, NOT projections or promises: honest pace only,
      // one ask per completed job, customer chooses to review or not.
      scenarios: [1, 2, 3, 5].map((perWeek) => ({
        label: `SCENARIO: ${perWeek} honest new review${perWeek > 1 ? 's' : ''}/week`,
        weeksToMatchCount: needed === 0 ? 0 : Math.ceil(needed / perWeek),
      })),
      note: 'Count parity is not pack entry: proximity, relevance, categories, photos, posts and rating also rank. No fake pace is ever manufactured.',
    };
  });
}

export const PLATFORMS = [
  {
    id: 'google',
    name: 'Google — GBP + Search Console + Maps',
    state: 'RECREATED_PENDING_VERIFICATION',
    reviewLink: CANONICAL_REVIEW_LINK,
    reviewLinkState: 'HELD — GBP recreated 2026-12-12 on the Owner\u2019s order; verification outcome unconfirmed, so no Google review link is asserted or sent (Speed Reviews Area 157 holds the Google leg; the canonical link above is the internal Speed Reviews page)',
    presence: 'Organic top-4 for "top speed appliance near me" (Lauderhill screenshot 2026-12-11); NOT in the 3-pack yet. Recreated profile not yet observed visible.',
    gates: [
      'GBP deleted by the Owner 2026-12-11, then RECREATED 2026-12-12 on his explicit new order. The Owner took over the verification step 2026-12-12; its outcome has never been observed since — verification is the Owner\u2019s move.',
      'Until a verified live review link is read from the profile, no Google review URL is sent to any customer — no placeholder stars, ever.',
      'Search Console readable in daily brief, NOT API-connected; the Owner confirms property list + read access for automation.',
      'Maps Platform APIs off, no billing linked — enabling is Owner approval step (2026-11-16 record).',
    ],
  },
  {
    id: 'bing',
    name: 'Bing — Webmaster + Bing Places + Bing Maps',
    state: 'NOT_VERIFIED',
    reviewLink: null,
    reviewLinkState: 'NOT_VERIFIED — no Bing review link asserted until the Places listing is verified and the real link is read from it. Never invent a URL.',
    presence: 'Bing Places draft for "Top Speed Appliance Network" completed steps 1-2 and mail verification PIN requested 2026-11-12; no record of PIN entry since.',
    gates: [
      'Bing Places claim state must be verified: the Owner hands Pepper the mailed PIN (or requests a fresh one) and Pepper enters it to complete verification.',
      'Bing Webmaster: IndexNow key file live, Bingbot allowed; no Webmaster API feed verified — the Owner confirms property + API access.',
    ],
  },
  {
    id: 'apple',
    name: 'Apple Maps — Apple Business Connect + MapKit',
    state: 'NOT_CLAIMED',
    reviewLink: null,
    reviewLinkState: 'NOT_CLAIMED — Apple Maps has no asserted review link; ratings surface via Apple Business Connect once claimed. Never invent a URL.',
    presence: 'No claimed Apple Business Connect listing on record; business hours unpublished there (2026-11-16 record).',
    gates: [
      'Apple Business Connect claim is a the Owner step: his personal Apple ID sign-in + organization verification, then Pepper completes the place card.',
      'MapKit JS/API needs an Apple Developer account + token — the Owner decision; no token is fabricated or embedded without it.',
    ],
  },
];

export const LISTINGS_CONSISTENCY = {
  displayName: 'Top Speed Appliance Network (all local listings, the Owner 2026-11-12); legal name Top Speed Appliance LLC where a portal asks for the legal entity',
  phone: '(844) 460-7038',
  hours: 'Mon-Fri 8am-7pm (Speedy states the same; Apple hours unpublished until claimed)',
  categories: 'Appliance repair service first; add only true services (refrigerator, washer, dryer, oven/range, dishwasher, AC where actually offered)',
  addressRule: 'Public street address HIDDEN everywhere — service-area business framing, Florida covered cities only. Directory listings still showing old city addresses are cleanup targets, never copied forward.',
  checklist: [
    'Name identical on Google / Bing Places / Apple Business Connect / directories',
    'Phone identical; website = flagship booking surface with attribution',
    'Hours identical; holiday hours set before holidays, not after complaints',
    'Categories true and minimal; services list matches the locked price book',
    'Photos real + high-resolution, Speed King marks rotated, no stock faces',
    'Review link per platform read from the verified listing only (Google canonical PEAE today; Bing/Apple NOT_VERIFIED/NOT_CLAIMED)',
  ],
};

export const REVIEW_REQUEST_FLOW = {
  trigger: 'Job reaches COMPLETED in Book OS (flywheel already queues REVIEW_REQUEST in the outbox on completion — GET /flywheel/reviews)',
  consentGate: 'Ask only customers with consent/opt-in on file for service messages; one ask per completed job; stop on opt-out, forever for that channel',
  sendingGate: 'DIRECT SENDING GATED — approved templates only, sent only through already-approved gates; no unsolicited SMS/email beyond approved gates, no new sender, no bulk blast',
  template: 'Hi {firstName}, thanks for choosing Top Speed for your {appliance} repair. If we earned it, a review helps your Florida neighbors find us: ' + CANONICAL_REVIEW_LINK + ' — any honest rating is welcome. Questions about your repair? Call (844) 460-7038.',
  creditTerms: '$25 thank-you credit (PRICE-06): customer who reviews a completed repair on the platform earns $25, any rating, once per job, applied by the office to their next invoice, never tied to a good rating or to posting on Google. Separate from referral rewards (PRICE-05).',
  antiGaming: 'No review gating (never ask only happy customers), no incentives for 5 stars, no staff/family reviews, no purchased reviews — Google policy + honesty law',
};

export const RESPONSE_DRAFTS = {
  rule: 'DRAFTS ONLY — nothing posts to any platform without Owner approval of that exact response. GBP owner-side read gate: new reviews are read from the profile/notification until owner access reconnects.',
  templates: [
    { kind: 'positive', draft: 'Thank you, {firstName} — glad the {appliance} is running right again. We appreciate you trusting a local Florida team. — Top Speed Appliance Network' },
    { kind: 'neutral', draft: 'Thanks for the honest feedback, {firstName}. If anything about the {appliance} repair still is not right, call us at (844) 460-7038 and we will make it right under warranty.' },
    { kind: 'negative', draft: '{firstName}, we are sorry we missed the mark. That is not the standard we hold. Please call (844) 460-7038 and ask for the office — we want to review your job and fix what we can. — Top Speed Appliance Network' },
  ],
};

export const DAILY_FUNNEL = {
  chain: ['Visit (Florida, real vs bot — Traffic Truth)', 'Speedy / PulseTalk / Pepper Assist interaction', 'Booking or call (Book OS, source-attributed)', 'Completed job (Field Pro / Network Pro)', 'Review ask (consent-gated, approved template)', 'Real review posted by customer choice', 'Draft response -> Owner approval -> posted'],
  ties: [
    { surface: '/traffic-truth', role: 'Bot vs real visitor verification + Speedy funnel leaks' },
    { surface: '/seo-command', role: 'Search Console + Bing mastery, indexation, GBP/reviews routine' },
    { surface: '/turbofind', role: 'Florida discovery handing intent to Speedy/Pepper Book (via=turbofind)' },
    { surface: '/megamap-reviews', role: 'This console: pack presence, review engine, platform gates' },
  ],
  coverage: 'Florida only: 12 covered cities bookable, 65 published cities page-covered, rest of Florida standby; non-Florida traffic is never counted as demand',
};

export const GBP_FLYWHEEL = {
  job: 'gbp-flywheel-daily (~09:50 ET): daily rotation item from real material only, weekly Monday main post draft, monthly 1st profile refresh audit',
  rotationRule: '14-day no-repeat rotation, logged in the marketing goal hidden_files; unused approved photo / real service spotlight / draft response to a new real review',
  approval: 'Nothing publishes to GBP (or Facebook/Instagram) without Owner approval of that item; Facebook reconnect gate still open, Meta dark',
  megamapHook: 'Each rotation item ends with the canonical review link ask where appropriate; new real reviews feed RESPONSE_DRAFTS above the same day',
};

export const DAILY_REPORTING = {
  jobs: ['daily-user-monitor-seo-social (~10:12 ET)', 'daily-customer-acquisition (~10:12 ET)', 'gbp-flywheel-daily (~09:50 ET)'],
  hook: 'Daily interaction report adds a MegaMap line: map-pack presence per engine (Google/Bing/Apple, source+date), verified review count change, review asks queued vs completed jobs, draft responses awaiting the Owner, listing-consistency defects. Real numbers only; unreadable = named gate, never estimated.',
};

// P-142 / D-122: console content behind staff auth; the public page is
// a shell. Per-route gate only (shared /api/v1 prefix).
router.get('/megamap-reviews/content', ...staffGate, (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ data: { html: MEGAMAP_REVIEWS_CONTENT_HTML } });
});

router.get('/megamap-reviews/console', ...staffGate, async (req, res) => {
  const bookings = [...store.bookings.values()];
  const reviewRequestsQueued = store.notificationOutbox.filter(
    (entry) => entry.template === NOTIFICATION_TEMPLATES.REVIEW_REQUEST,
  ).length;
  return res.json({
    data: {
      system: 'Super MegaMap Pack Reviews',
      area: 117,
      canonicalReviewLink: CANONICAL_REVIEW_LINK,
      verified: { reviewCount: VERIFIED_REVIEW_COUNT, source: VERIFIED_REVIEW_SOURCE, ratingAsserted: false },
      competitors: { source: COMPETITOR_SOURCE, staleWarning: true, seed: COMPETITOR_SEED, gap: gapMath() },
      platforms: PLATFORMS,
      listingsConsistency: LISTINGS_CONSISTENCY,
      reviewRequestFlow: REVIEW_REQUEST_FLOW,
      responseDrafts: RESPONSE_DRAFTS,
      dailyFunnel: DAILY_FUNNEL,
      gbpFlywheel: GBP_FLYWHEEL,
      dailyReporting: DAILY_REPORTING,
      liveStore: {
        completedJobs: bookings.filter((b) => b.status === 'COMPLETED').length,
        reviewRequestsQueued,
        note: 'Live store counts only; review count above is the verified profile reading, not derived from the store.',
      },
      gates: [
        'GBP name pending Google since 2026-12-04',
        'GBP owner-side read / Facebook reconnect (the Owner tap)',
        'Review response posting: Owner approval per response',
        'Direct review-request sending: approved templates + consent/opt-in only',
        'Bing Places PIN entry (the Owner hands over PIN)',
        'Apple Business Connect claim (the Owner Apple ID + org verification)',
      ],
      generatedAt: new Date().toISOString(),
    },
  });
});

export default router;
