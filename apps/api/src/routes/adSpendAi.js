/**
 * Ad Spend AI (PT-727, Owner directive 2026-12-19) — the spend
 * intelligence layer over the Top Speed ads system.
 *
 * What it does: reads the registered state of every ad channel the
 * ecosystem runs (paid, owned, partner), computes waste and blocker
 * findings, break-even acquisition math on the locked price book,
 * and ranks spend recommendations.
 *
 * What it NEVER does: change a budget, a bid, a campaign state, or
 * a toggle. There are no write endpoints here by design — spend
 * decisions are the Owner's (Rule #2 owner set). Every recommendation
 * names its owner and its gate.
 *
 * Honesty contract: channel states below are the REGISTERED states on
 * file in the Service OS (with their dates). Live reads are labelled
 * per channel; Google Ads reads are HELD by the Owner's 2026-12-18
 * order, so Google rows carry registered state only, never live
 * numbers dressed up as current.
 */
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

// Locked price book (Owner-adopted).
const PRICE_BOOK = {
  residential: { diagnostic: 99, labor: 210, note: 'Diagnostic credited toward the flat labor on the same job' },
  propertyManager: { diagnostic: 45, labor: 185 },
  commercial: { note: 'Written quote first — no published flat prices' },
};
const RES_JOB_VALUE = PRICE_BOOK.residential.diagnostic + PRICE_BOOK.residential.labor; // 309

const CHANNELS = [
  {
    id: 'google-ads-flagship', name: 'Google Ads — Top Speed (flagship)', kind: 'Paid search',
    state: 'HELD', stateLabel: 'Reads held by Owner order (2026-12-18); account paused Dec 16 for unpaid balance (Owner gate)',
    dailyBudget: null, delivery: 'No live read available while held',
    feed: 'Registered state on file — NOT a live read',
  },
  {
    id: 'google-ads-totalhome', name: 'Google Ads — Total Home Appliance', kind: 'Paid search',
    state: 'ARMED_NOT_DELIVERING', stateLabel: '6 campaigns ENABLED at $143.84/day on account 1578206186, delivery $0 — payment/verification blocker (Owner gate)',
    dailyBudget: 143.84, delivery: '$0 delivered (registered 2026-12-19)',
    feed: 'Registered state on file — NOT a live read',
  },
  {
    id: 'meta-facebook', name: 'Meta — Facebook Pages + Ads', kind: 'Paid + organic social',
    state: 'ORGANIC_LIVE_PAID_GATED', stateLabel: 'Connector LIVE; both Pages branded; 36/36 Ad Updates promos published organically. Paid ads gated on Meta business verification (Owner document upload pending)',
    dailyBudget: null, delivery: 'Organic publishing live; paid delivery not started',
    feed: 'Connector state verified 2026-12-19',
  },
  {
    id: 'lsa', name: 'Google Local Services Ads', kind: 'Paid local',
    state: 'STOPPED', stateLabel: 'Stopped 2026-12-14. Budget $390/week + toggle are Owner-only — never changed without his order',
    dailyBudget: 390 / 7, delivery: 'Not delivering (stopped)',
    feed: 'Registered state on file',
  },
  {
    id: 'zillow', name: 'Zillow Elevate', kind: 'Paid placement',
    state: 'DRAFT_UNPAID', stateLabel: 'Draft $500 for Dec 21 – Jan 20 prepared; NOT paid, NOT launched, no authorization given',
    dailyBudget: 500 / 31, delivery: 'Not delivering (draft only)',
    feed: 'Registered state on file',
  },
  {
    id: 'realtor', name: 'Realtor.com', kind: 'Paid placement',
    state: 'NEGOTIATING', stateLabel: 'County avails Jan 1–31 quoted ~$5,905 (recommended $6,400); Owner-approved smaller-test reply sent Dec 18; answer pending. No commitment, no spend',
    dailyBudget: null, delivery: 'Not delivering',
    feed: 'Registered state on file',
  },
  {
    id: 'flywheel-owned', name: 'Flywheel — owned media network', kind: 'Owned media',
    state: 'LIVE_ZERO_MARGINAL_COST', stateLabel: '20 placements across the ecosystem (Media Kit); partner slots carry PROPOSED rates only. Owned inventory costs $0 marginal per impression',
    dailyBudget: 0, delivery: 'House promos live in the Ad Updates stream; partner placements 0 sold',
    feed: 'Live from the Fly Ecosystem registers (PT-722)',
  },
  {
    id: 'flyers-print', name: 'Flyers + Speed Print (550 campaigns)', kind: 'Owned print',
    state: 'READY_NOT_DISTRIBUTED', stateLabel: '550 campaigns print-ready; Circle Flyers + PulseStreet registered, 0 distributed, $0 print spend so far — distribution is a field decision',
    dailyBudget: 0, delivery: 'Print-ready; nothing distributed yet',
    feed: 'Live from the Fly Ecosystem registers (PT-722)',
  },
  {
    id: 'ryze', name: 'Ryze AI (audit layer)', kind: 'Audit tool',
    state: 'BLOCKED_PAYMENT', stateLabel: 'Connector connected, but a $747.60 Ryze charge is declining against Cash App — do NOT fund Cash App until Ryze is cancelled (Owner finance note)',
    dailyBudget: null, delivery: 'Audit reads unavailable until the payment tangle is cleared by the Owner',
    feed: 'Registered state on file',
  },
];

function findings() {
  const out = [];
  const th = CHANNELS.find((c) => c.id === 'google-ads-totalhome');
  out.push({
    severity: 'high', channel: th.id,
    title: 'Armed budget, zero delivery — Total Home Google Ads',
    detail: '$143.84/day is ENABLED against $0 of delivery. The blocker is payment/verification (Owner gate). While it stands, the budget is armed spend waiting on a fix — the moment the blocker clears, up to ~$4,315/month starts flowing. Decide deliberately: clear the blocker because the spend is wanted, or pause the campaigns first.',
    math: '30 days × $143.84 = $' + (143.84 * 30).toFixed(2) + ' of potential monthly spend.',
  });
  out.push({
    severity: 'high', channel: 'google-ads-flagship',
    title: 'Flagship Google Ads is a blind spot right now',
    detail: 'Reads are held by your Dec 18 order and the account paused Dec 16 on an unpaid balance. Ad Spend AI will not guess at its numbers — the channel shows registered state only until you lift the hold or clear the balance.',
    math: null,
  });
  out.push({
    severity: 'medium', channel: 'flywheel-owned',
    title: 'Owned media is carrying $0 of the load it could carry',
    detail: 'Flywheel placements, the 550-campaign flyer database, Ad Updates (36 promos live organically) and Speed Reviews all run at $0 marginal cost, while every paid channel is gated, stopped, or blocked. Until a paid gate clears, owned media is the only spend-free growth lever — the intelligence recommendation is to weight distribution effort there first.',
    math: null,
  });
  out.push({
    severity: 'medium', channel: 'lsa',
    title: 'LSA restart math, ready for your call',
    detail: 'LSA at $390/week needs ' + Math.ceil(390 / RES_JOB_VALUE * 10) / 10 + ' booked residential jobs per week at the $' + RES_JOB_VALUE + ' diagnostic+labor value just to break even on gross — before parts margin. The toggle and budget stay untouched until you order it.',
    math: '$390 ÷ $' + RES_JOB_VALUE + ' = ' + (390 / RES_JOB_VALUE).toFixed(2) + ' jobs/week break-even (gross, before parts and close-rate reality).',
  });
  out.push({
    severity: 'low', channel: 'meta-facebook',
    title: 'Meta paid unlock is one document away',
    detail: 'Business verification is the only gate between the current organic reach and paid Meta delivery. The document upload is yours (IRS 147c/SS-4, bank statement, or registration). Once verified, the 36 published promos become the first paid creative set — no new creative work needed.',
    math: null,
  });
  out.push({
    severity: 'low', channel: 'zillow',
    title: 'Zillow draft is priced but unauthorized',
    detail: 'The $500 Elevate draft (Dec 21 – Jan 20) is prepared and unpaid. At $' + RES_JOB_VALUE + ' per booked residential job it needs ' + Math.ceil(500 / RES_JOB_VALUE) + ' bookings across the month to cover on gross. It stays a draft until you authorize payment.',
    math: '$500 ÷ $' + RES_JOB_VALUE + ' = ' + (500 / RES_JOB_VALUE).toFixed(2) + ' bookings to break even (gross).',
  });
  return out;
}

function recommendations() {
  return [
    { rank: 1, title: 'Decide Total Home: clear the blocker or pause the campaigns', owner: 'Ramone', gate: 'Billing / account owner action', why: 'An enabled $143.84/day budget with a payment blocker is the single largest uncontrolled spend risk on the board.' },
    { rank: 2, title: 'Push owned media while paid channels are gated', owner: 'Pepper', gate: 'Already approved (PT-722 ecosystem + marketing within existing budgets)', why: 'Flywheel + flyers + Ad Updates cost $0 marginal and are live today; distribution effort there compounds without spend risk.' },
    { rank: 3, title: 'Upload the Meta verification document', owner: 'Ramone', gate: 'Owner document upload (his computer)', why: 'Unlocks paid Meta delivery against creative that already exists (36 promos).' },
    { rank: 4, title: 'Keep LSA stopped until the break-even is acceptable', owner: 'Ramone', gate: 'Owner-only toggle + budget', why: 'Needs ~1.3 booked jobs/week at locked prices to cover on gross; restart is a deliberate call, not a default.' },
    { rank: 5, title: 'Hold the Zillow draft; answer Realtor.com on the smaller test', owner: 'Ramone', gate: 'Spend authorization', why: 'Both are priced and prepared; neither is authorized. The smaller Realtor test bounds the risk while the flagship Google picture is held.' },
    { rank: 6, title: 'Lift or keep the Google Ads read hold — your call', owner: 'Ramone', gate: 'Owner order (2026-12-18 hold)', why: 'Ad Spend AI is blind on the flagship account until reads resume; the hold stands untouched until you say otherwise.' },
  ];
}

router.get('/ad-spend-ai/overview', ...staffGate, (req, res) => {
  const armedDaily = CHANNELS.reduce((a, c) => a + (c.state === 'ARMED_NOT_DELIVERING' ? (c.dailyBudget || 0) : 0), 0);
  res.json({
    data: {
      system: 'Ad Spend AI',
      purpose: 'Spend intelligence over the Top Speed ads system: channel states, waste and blocker findings, break-even math on the locked price book, ranked recommendations.',
      recommendsOnly: true,
      execution: 'NONE — this system never changes a budget, bid, campaign state, or toggle. Spend decisions stay with Ramone.',
      priceBook: PRICE_BOOK,
      residentialJobValue: RES_JOB_VALUE,
      breakEven: {
        perBookedJobGross: RES_JOB_VALUE,
        formula: 'maxCAC = jobValue × closeRate. At a 30% close rate the ceiling is $' + (RES_JOB_VALUE * 0.3).toFixed(2) + ' per lead; at 50%, $' + (RES_JOB_VALUE * 0.5).toFixed(2) + '. Parts margin is upside, never counted in the ceiling.',
        table: [0.2, 0.3, 0.4, 0.5].map((r) => ({ closeRate: r, maxCAC: Math.round(RES_JOB_VALUE * r * 100) / 100 })),
      },
      totals: { channels: CHANNELS.length, armedNotDeliveringDaily: armedDaily, findings: findings().length },
      channels: CHANNELS,
      findings: findings(),
      recommendations: recommendations(),
      adsSystemLinks: [
        { name: 'Ad Updates OS', href: '/ad-updates-os' },
        { name: 'Super Ads OS', href: '/super-ads' },
        { name: 'Flywheel Media Kit', href: '/media-kit' },
        { name: 'Fly Ecosystem', href: '/fly-ecosystem' },
        { name: 'Ad Visuals Library', href: '/ad-visuals' },
        { name: 'Facebook OS', href: '/facebook-os' },
      ],
    },
  });
});


// ── PT-728: methods of operations + strategies ─────────────────────
// Developed and registered here. Statuses are honest: READY means
// the method can run today inside existing approvals; GATED names
// the exact gate; PREP means built now, executed when its gate week
// arrives (Google execution is deferred by the Owner to next week,
// and Google reads stay HELD until he lifts the hold).
const METHODS = [
  { id: 'M-01', name: 'Spend Governance Method', scope: 'Everywhere',
    rule: 'Ad Spend AI recommends; Ramone approves every dollar. No budget, bid, state, or toggle changes without his order — in any system, including this one.',
    steps: ['Every channel state lives in one register (this system)', 'Findings computed on the locked price book only', 'Recommendations ranked with owner + gate named', 'Execution happens in the channel, by the owner or on his tap'] },
  { id: 'M-02', name: 'Owned-First Allocation', scope: 'Everywhere',
    rule: 'Owned media (Flywheel, flyers, Ad Updates, Speed Reviews) carries the base load at $0 marginal cost. Paid spend only amplifies creative and channels that already prove themselves organically.',
    steps: ['Publish organically first (36 promos are the proof set)', 'Measure bookings per piece in Book OS attribution', 'Paid budget follows proven pieces, never untested ones'] },
  { id: 'M-03', name: 'Break-Even CAC Ceiling', scope: 'Everywhere',
    rule: 'No channel may buy a lead above the ceiling the locked price book supports: maxCAC = job value × close rate ($309 residential at the stated close rate; $230 property-manager). Parts margin is upside, never justification.',
    steps: ['Ceiling computed per door from the price book', 'Any channel pacing above ceiling is flagged in Findings', 'Kill/scale rules reference the ceiling, not opinions'] },
  { id: 'M-04', name: 'Armed-Budget Safety', scope: 'Everywhere',
    rule: 'An enabled budget with zero delivery is treated as armed spend, never as free. Every armed channel is surfaced until the owner either clears its blocker deliberately or pauses it.',
    steps: ['Daily state check across channels', 'Armed-not-delivering channels flagged HIGH', 'Owner decides: fix the blocker or pause — silence is not a decision'] },
  { id: 'M-05', name: 'Deep-Link Attribution Discipline', scope: 'Everywhere',
    rule: 'Every ad lands on its own record page (city/service, piece, or booking path) with UTM attribution, and Book OS is the single booking truth. A channel that cannot attribute a booking does not get scaled.',
    steps: ['UTM on every outbound link (source/medium/campaign)', 'Landing = the exact city + service page, never the homepage', 'Bookings reconciled in Book OS before any scale decision'] },
];

const STRATEGIES = [
  { id: 'G-01', channel: 'Google Ads', name: 'Intent Matrix Structure', status: 'PREP',
    gate: 'Reads hold (Owner, 2026-12-18) + account balance (Owner) + his next-week Google start',
    method: 'Build the account as the mirror of the site: 65 cities × 6 core services, one tightly-themed ad group per city+service, every ad deep-linking to that exact city/service page (the 131-page fleet). Exact match carries the Core 12 cities first; phrase match runs discovery only in a capped sandbox campaign.',
    kpi: 'Booked jobs per city+service in Book OS attribution', killScale: 'Pause any ad group whose cost per booked job exceeds the M-03 ceiling for 2 consecutive weeks; scale budget +20%/week only into groups under ceiling.' },
  { id: 'G-02', channel: 'Google Ads', name: 'Call-First Conversion Design', status: 'PREP',
    gate: 'Same as G-01',
    method: 'Call assets on every campaign (844 number), lead-form asset as the secondary path, and the booking form as the landing conversion — three doors, one register. Ad copy states only locked facts: $99 diagnostic credited, $210 flat labor, Mon–Fri 8am–7pm, 65-city coverage.',
    kpi: 'Calls + form bookings per dollar, by campaign', killScale: 'Any asset with spend and zero conversions after the ceiling-equivalent spend is rewritten or paused.' },
  { id: 'G-03', channel: 'Google Ads', name: 'Negative Hygiene + Geo Discipline', status: 'PREP',
    gate: 'Same as G-01',
    method: 'Shared negative lists (jobs/employment, DIY parts-only, competitor-irrelevant, free-cheap seekers) applied account-wide from day one; geo targeting = the 65 service cities only, presence-only bidding, no radius spill into unserved areas.',
    kpi: 'Wasted-term share of spend (target < 5%)', killScale: 'Weekly search-term review; any term family over 2% waste joins the negative list.' },
  { id: 'G-04', channel: 'Google Ads', name: 'Total Home Separation Rule', status: 'READY',
    gate: 'Owner decision pending (Finding 1)',
    method: 'Total Home runs as its own account, budget, and register row — never blended with flagship reporting. Its armed $143.84/day is decided on its own merits: clear the payment blocker because the spend is wanted, or pause first.',
    kpi: 'Delivery > $0 within 7 days of any blocker clearing, or campaigns paused', killScale: 'If the blocker is not cleared deliberately, the recommendation stays PAUSE at every review.' },
  { id: 'F-01', channel: 'Facebook / Meta', name: 'Organic-to-Paid Ladder', status: 'READY',
    gate: 'Paid step gated on Meta business verification (Owner document upload)',
    method: 'The 36 published promos are the creative bank. Ladder: (1) organic posting rhythm continues now; (2) on verification, boost only the top organic performers (engagement first, then bookings); (3) paid creative is drawn from the Ad Visuals Library and Fly Book art — never invented on the fly, never with the Owner’s image.',
    kpi: 'Bookings attributed per boosted piece', killScale: 'A boosted piece that spends past the M-03 ceiling without a booking returns to organic only.' },
  { id: 'F-02', channel: 'Facebook / Meta', name: 'Local Proof Targeting', status: 'PREP',
    gate: 'Meta verification + first paid budget approval',
    method: 'Target the 65-city service area in tiers (Core 12 first), creative localized per city from the Fly Book city campaigns (390 ready pieces), offers stated exactly as the locked rate card. No broad-interest spraying outside the service map.',
    kpi: 'Cost per booked job by city tier vs the M-03 ceiling', killScale: 'City tiers above ceiling for 2 weeks are paused back to organic coverage.' },
  { id: 'F-03', channel: 'Facebook / Meta', name: 'Retargeting Pool Build', status: 'PREP',
    gate: 'Pixel/Conversions setup + Meta verification — NOT_CONFIGURED today, stated plainly',
    method: 'Build the pools before spending into them: site visitors, Fly Book/print-sheet openers, and Book OS customer lists (real customers only) become the retargeting audiences. Until the pixel is configured, this strategy is preparation only — no audience is claimed to exist.',
    kpi: 'Pool sizes reported honestly (0 until configured)', killScale: 'No retargeting spend is proposed until a pool reports a real, configured size.' },
  { id: 'L-01', channel: 'Google LSA', name: 'Break-Even Restart Protocol', status: 'GATED',
    gate: 'Owner-only: $390/week budget + toggle (never touched without his order)',
    method: 'Restart only as a deliberate, measured test: 4 weeks, budget exactly as set ($390/week), success line pre-registered at ~1.3 booked jobs/week on gross (M-03 math), reviewed weekly in Ad Spend AI findings. No silent renewals.',
    kpi: 'Booked jobs/week vs the 1.3 break-even line', killScale: 'Below break-even at week 4 → the recommendation is stop, with the numbers shown.' },
  { id: 'O-01', channel: 'Owned systems', name: 'Flywheel + Flyer Distribution Engine', status: 'READY',
    gate: 'None — runs inside approved PT-722 ecosystem and existing marketing approvals',
    method: 'Put the 550-campaign flyer database and the 20 Flywheel placements to work as the standing base load: Circle Flyers routes and PulseStreet placements staffed as field decisions allow, every piece UTM-attributed, bookings reconciled in Book OS. Print spend flows only through Speed Print with human approval.',
    kpi: 'Pieces distributed, bookings per play (Playbook register)', killScale: 'Plays with distribution but no bookings after a full cycle are retired in the Playbook review.' },
];

router.get('/ad-spend-ai/strategies', ...staffGate, (req, res) => {
  res.json({ data: { methods: METHODS, strategies: STRATEGIES, note: 'Methods and strategies are developed and registered. Execution respects every gate named on each row — Google execution is Owner-deferred to next week and Google reads stay HELD until he lifts the hold.' } });
});

export default router;
