// Two-Way Marketing System (Area 154) — Owner directives 2026-12-18
// 00:29 EST (create the 2-way marketing system), 00:30 EST (all
// interconnect with AdStream by Ad Share and Flywheel Advertising) and
// 00:34 EST (universal placement set across every Top Speed surface).
//
// This module is a UNIFICATION registry. It owns no second copy of any
// other system's data: inbound inventory is read live from the Flywheel
// Advertiser Platform placements (data/superAds.js SA_FLYWHEEL_ADS) and
// the Media Kit catalog (data/mediaKit.js MK_CATALOG); the value layer
// reads the Ad Share Enterprise catalog (data/adShare.js AD_SHARE);
// creative counts read the Fly Book registry (data/flyBook.js).
// Delivery/streaming = AdStream OS (Area 139). Value exchange = Ad Share
// credits (Area 138) — promotional credits, never cash, nontransferable,
// not cryptocurrency. Campaign engine = Flywheel Advertising (Area 145).
// Booking proof = Book OS only. Honest zeros throughout: advertisers 0,
// partners live 0, spend $0, booking proof 0.
import { SA_FLYWHEEL_ADS } from './superAds.js';
import { MK_CATALOG } from './mediaKit.js';
import { AD_SHARE } from './adShare.js';
import { FLY_BOOK_PIECES } from './flyBook.js';

export const TW_META = {
  name: 'Two-Way Marketing System',
  version: '1.0.0',
  area: 154,
  console: '/two-way-marketing',
  apiBase: '/api/v1/two-way-marketing',
  tagline: 'Advertisers on Top Speed. Top Speed on the world. One system, both directions.',
  lockedFacts: '$99 diagnostic credited / $210 flat labor / 90-day parts+labor / Mon-Fri 8am-7pm / (844) 460-7038',
  honestState: 'System built and interconnected. Advertisers active 0, partners live 0, outbound placements live 0, spend $0, Ad Share credit balances 0, booking proof 0. Nothing outreach, sent, bought or launched by this build.',
};

// ---------------------------------------------------------------------
// THE INTERCONNECT — three layers every placement and campaign rides.
// ---------------------------------------------------------------------
export const TW_LAYERS = [
  {
    id: 'adstream',
    role: 'DELIVERY / STREAMING LAYER',
    system: 'AdStream OS by Ad Share',
    area: 139,
    console: '/adstream-os',
    health: '/api/v1/adstream-os/health',
    catalog: '/api/v1/adstream-os/catalog',
    serves: 'Every placement in both directions: Fly Stream text rotation, PulseStream display/video, opaque-token click redirect, impression/viewable dedup, call-click + booking attribution into Book OS / Super Booking.',
    channels: { fly: 'Fly Stream by AdStream (text)', pulse: 'PulseStream by AdStream (display/video)', flywheel: 'Flywheel AI Advertising (referral/review loop)' },
    status: 'CONNECTED — registry read live; events endpoint public; console/reports staff-gated in AdStream OS itself.',
  },
  {
    id: 'adshare',
    role: 'VALUE-EXCHANGE LAYER',
    system: 'Ad Share Enterprise',
    area: 138,
    console: '/ad-share',
    health: '/api/v1/ad-share/health',
    catalog: '/api/v1/ad-share/catalog',
    serves: 'House/partner value exchange denominated in Ad Share credits: reciprocal campaigns, the FlyStream 70/30 partner share accounting, credit wallet/earn/spend/boost bookkeeping. Credits are promotional — never cash, nontransferable, not cryptocurrency.',
    status: 'CONNECTED — catalog read live from data/adShare.js (AD_SHARE). Agreements 0, campaigns 0, balances 0.',
  },
  {
    id: 'flywheel',
    role: 'ADVERTISER ENGINE',
    system: 'Flywheel Advertiser Platform (inside Super Ads OS)',
    area: 145,
    console: '/super-ads',
    publicPage: '/flywheel-ads',
    health: '/api/v1/super-ads/health',
    catalog: '/api/v1/super-ads/flywheel-ads/catalog',
    serves: 'The campaign engine both directions launch into: objective -> placement -> targeting (65 FL cities) -> budget/schedule -> creative to spec -> live preview -> DRAFT -> submit-for-office-approval. Drafts only; the office approves before anything runs.',
    status: 'CONNECTED — placements/objectives read live from data/superAds.js (SA_FLYWHEEL_ADS). Drafts 0 from this console; create them in Flywheel.',
  },
];

// Every connected system the console links/reads — the status strip.
export const TW_SYSTEMS = [
  { id: 'adstream-os', name: 'AdStream OS', area: 139, console: '/adstream-os', health: '/api/v1/adstream-os/health', role: 'Delivery/streaming + tracking for both directions' },
  { id: 'ad-share', name: 'Ad Share Enterprise', area: 138, console: '/ad-share', health: '/api/v1/ad-share/health', role: 'Credit value exchange (promotional, never cash)' },
  { id: 'flywheel-ads', name: 'Flywheel Advertiser Platform', area: 145, console: '/flywheel-ads', health: '/api/v1/super-ads/health', role: 'Advertiser campaign engine (draft -> office approval)' },
  { id: 'super-ads', name: 'Super Ads OS', area: 145, console: '/super-ads', health: '/api/v1/super-ads/health', role: 'Location campaign manager + Zillow management' },
  { id: 'flystream-os', name: 'FlyStream OS by AdStream', area: 143, console: '/flystream-os', health: '/api/v1/flystream-os/health', role: 'Text-ad distribution network (outbound carrier)' },
  { id: 'pulsestream', name: 'PulseStream', area: 133, console: '/pulsestream', health: '/api/v1/pulsestream/health', role: 'Display/video inventory (inbound + house)' },
  { id: 'media-kit', name: 'Top Speed Media Kit', area: 144, console: '/media-kit', health: '/api/v1/super-ads/catalog', role: 'Rate card (PROPOSED) + placement/partner directory' },
  { id: 'ad-partnerships', name: 'Top Speed Ad Partnerships', area: 149, console: '/ad-partnerships', health: '/api/v1/ad-partnerships/health', role: 'Partner management, approvals, payouts, booking attribution' },
  { id: 'tops-updates', name: 'Tops Updates — Inner Promotions', area: 153, console: '/tops-updates', health: null, role: 'House promos + footer stream embed + banner/Zillow layout set (build in flight 2026-12-18; serves as day-one creative on every placement)' },
  { id: 'fly-book', name: 'Fly Book — Flyer Campaigns Playbook', area: 147, console: '/fly-book', health: '/api/v1/fly-book', role: 'Print creative registry (14 pieces) feeding outbound field distribution' },
  { id: 'book-os', name: 'Book OS', area: null, console: '/book-os', health: '/api/v1/health', role: 'Single authority — the only booking proof either direction counts' },
];

// ---------------------------------------------------------------------
// DIRECTION 1 — INBOUND: advertisers advertising ON Top Speed.
// Inventory is READ from Flywheel placements + Media Kit placements —
// never copied. Rates are the Media Kit PROPOSED card, labelled.
// ---------------------------------------------------------------------
function adstreamChannel(p) {
  const c = String(p.channel || '');
  if (/video/i.test(c)) return { channel: 'pulse', format: 'video' };
  if (/PulseStream/i.test(c)) return { channel: 'pulse', format: 'display' };
  if (/Book OS|Super Booking/i.test(c)) return { channel: 'flywheel', format: 'conversion' };
  return { channel: 'fly', format: 'text' };
}
export function twInboundInventory() {
  const seen = new Set();
  const rows = [];
  for (const p of SA_FLYWHEEL_ADS.placements || []) {
    seen.add(p.id);
    rows.push({
      id: p.id, name: p.name, channel: p.channel, spec: p.spec,
      proposedMonthly: p.proposedMonthly, rateStatus: 'PROPOSED — Media Kit (Area 144) rate card, not adopted pricing',
      source: 'Flywheel Advertiser Platform (Area 145)',
      ...adstreamChannel(p),
      servedBy: 'AdStream OS (Area 139)',
      valueLayer: 'Ad Share credits (Area 138) — promotional, never cash',
      engine: 'Flywheel Advertiser Platform (Area 145) — draft -> office approval',
      status: 'REGISTERED — no signed advertiser; house fill only; nothing serving commercially',
    });
  }
  for (const p of MK_CATALOG.placements || []) {
    if (seen.has(p.id)) continue;
    seen.add(p.id);
    rows.push({
      id: p.id, name: p.name, channel: p.surface || '', spec: p.spec || '',
      proposedMonthly: p.proposedMonthly, rateStatus: 'PROPOSED — Media Kit (Area 144) rate card, not adopted pricing',
      source: 'Media Kit (Area 144)',
      ...adstreamChannel({ channel: p.surface || '' }),
      servedBy: 'AdStream OS (Area 139)',
      valueLayer: 'Ad Share credits (Area 138) — promotional, never cash',
      engine: 'Flywheel Advertiser Platform (Area 145) — draft -> office approval',
      status: 'REGISTERED — no signed advertiser; house fill only; nothing serving commercially',
    });
  }
  return rows;
}

// ---------------------------------------------------------------------
// UNIVERSAL PLACEMENT SET (the Owner 2026-12-18 00:34 EST) — one registry
// entry per surface class, all access. Layouts reference the Tops
// Updates banner/Zillow set + PulseStream video/display where the
// surface carries them. Door separation is a targeting rule, enforced
// in the registry: PM inventory never appears in customer doors,
// commercial inventory never in residential doors, and staff
// workstations carry NO third-party advertising (the Owner standing rule:
// ads only where they attract customers, never staff workstations).
// ---------------------------------------------------------------------
const L = {
  footerBanner: 'Footer Banner (full-width slim, Zillow-tile composition stretched wide)',
  leaderboard: 'Leaderboard 728x90',
  mobileBanner: 'Mobile Banner 320x50 / 320x100',
  rectangle: 'Medium Rectangle 300x250',
  nativeTile: 'Zillow-style Native Tile (hero 828x372, headline <=25, subheader <=70, one CTA)',
  announcementBar: 'Announcement Bar (full width x 40px)',
  videoSpot: 'PulseStream Video Spot 6/15/30/60s (16:9 + 9:16, captions required)',
  display: 'PulseStream Display (728x90 / 300x250 / 320x50 / 600x600 / 1200x628)',
  textBar: 'FlyStream Text Bar (headline 90 chars + offer + Book/Call)',
  feedNative: 'In-feed Native Card 1200x628',
};
const SERVED = 'AdStream OS (Area 139)';
function placement(id, name, surfaceClass, surface, layouts, channel, door, geography, installPath, status) {
  return {
    id, name, surfaceClass, surface, layouts, channel,
    servedBy: SERVED, valueLayer: 'Ad Share credits (Area 138)', engine: 'Flywheel Advertiser Platform (Area 145)',
    targeting: { surface, geography, door },
    tracking: 'AdStream OS events by placement id + opaque token (impression/viewable dedup, click, call-click, booking into Book OS)',
    installPath, status,
    dayOneCreative: 'Tops Updates house promos (Area 153)',
    advertisers: 0,
  };
}
export const TW_PLACEMENTS = [
  // Flagship shared shell — one install covers every flagship page.
  placement('tsos-footer-stream', 'Flagship Footer Stream', 'flagship-shell', 'topspeedserviceos.com — every page via shared shell', [L.footerBanner, L.leaderboard, L.mobileBanner], 'fly+pulse', 'customer', 'all surfaces / city-matched', 'Tops Updates footer embed in the shared shell (Area 153 build)', 'REGISTERED — embed lands with the Tops Updates build (in flight); registry live now'),
  placement('tsos-announcement-bar', 'Flagship Announcement Bar', 'flagship-shell', 'topspeedserviceos.com — above fold', [L.announcementBar, L.textBar], 'fly', 'customer', 'all surfaces', 'Shared shell top-text placement via Ad Share player', 'REGISTERED — Ad Share top-text placement exists (Area 138)'),
  placement('tsos-native-card', 'Flagship Native Card', 'flagship-shell', 'topspeedserviceos.com — homepage + service pages', [L.nativeTile, L.rectangle], 'pulse', 'customer', 'city/service matched', 'In-page slot served by AdStream (Pulse display)', 'REGISTERED'),
  placement('tsos-video-spot', 'Flagship Video Spot', 'flagship-shell', 'topspeedserviceos.com — PulseStream player surfaces', [L.videoSpot], 'pulse', 'customer', 'all surfaces', 'PulseStream player (Area 133)', 'REGISTERED — PulseStream advertiser placements registered by the Tops Updates build'),
  // City pages — inherited from the shared shell, per-city targeting keys.
  placement('city-footer-stream', 'City Page Footer Stream (x65 cities)', 'city-pages', '131 landing pages / 65 cities (Broward 31, Palm Beach 16, Miami-Dade 18)', [L.footerBanner, L.mobileBanner], 'fly+pulse', 'customer', 'ONE city, ONE county, or ALL cities', 'Inherited from the flagship shared shell — no per-page install', 'REGISTERED — inherits tsos-footer-stream install'),
  placement('city-page-sponsor', 'City Page Sponsor', 'city-pages', 'City-matched headline slot on covered city pages', [L.nativeTile, L.textBar], 'fly+pulse', 'customer', 'ONE city, ONE county, or ALL cities', 'City-matched slot in the shared city-page template', 'REGISTERED — Media Kit/Flywheel product live as registry product; sponsors 0'),
  // Portals — door-separated.
  placement('connect-native', 'Appliance Connect Portal Native', 'portal-customer', '/connect + /app (customer door)', [L.nativeTile, L.footerBanner], 'pulse', 'customer', 'all', 'Portal slot fed by the Two-Way API', 'REGISTERED — customer door only'),
  placement('connectpro-pm-native', 'Connect Pro PM Native', 'portal-pm', '/connect-pro + /connect-pro-app (PM door, business login)', [L.nativeTile, L.footerBanner], 'pulse', 'property-manager', 'all', 'Portal slot fed by the Two-Way API — PM session only', 'REGISTERED — PM inventory; never rendered in customer doors'),
  placement('appliancepro-commercial', 'Appliance Pro Commercial Slot', 'portal-commercial', '/appliance-pro (commercial door)', [L.nativeTile, L.rectangle], 'pulse', 'commercial', 'all', 'Portal slot fed by the Two-Way API — commercial door only', 'REGISTERED — commercial door only; quote-only copy rule holds'),
  // Expo apps — in-app slots fed by the API.
  placement('app-connect-footer', 'Appliance Connect App — Home Footer Banner', 'app-customer', 'Expo: Appliance Connect', [L.footerBanner, L.mobileBanner], 'pulse', 'customer', 'all', 'In-app slot fed by GET /api/v1/two-way-marketing/placements', 'REGISTERED — app slot coded against this API; fresh EAS build is a separate gate'),
  placement('app-connect-feed', 'Appliance Connect App — Feed Native', 'app-customer', 'Expo: Appliance Connect', [L.feedNative], 'pulse', 'customer', 'all', 'In-app slot fed by the Two-Way API', 'REGISTERED — app slot coded against this API; fresh EAS build is a separate gate'),
  placement('app-connectpro-footer', 'Connect Pro App — Home Footer Banner', 'app-pm', 'Expo: Appliance Connect Pro', [L.footerBanner, L.mobileBanner], 'pulse', 'property-manager', 'all', 'In-app slot fed by the Two-Way API — PM session only', 'REGISTERED — PM inventory only; app build pending (storage gate noted in Area 153 build)'),
  placement('app-pro-footer', 'Appliance Pro App — Home Footer Banner', 'app-commercial', 'Expo: Appliance Pro', [L.footerBanner, L.mobileBanner], 'pulse', 'commercial', 'all', 'In-app slot fed by the Two-Way API — commercial session only', 'REGISTERED'),
  placement('app-staff-none', 'Staff Apps — No Advertising', 'app-staff', 'Expo: Field Pro / Network Pro + staff workstations', [], 'none', 'staff', 'n/a', 'No install — excluded by policy', 'EXCLUDED BY POLICY — ads never run on staff workstations (the Owner standing rule)'),
  // Satellite websites — fleet embed per domain.
  ...[
    ['topspeedappliance.com', 'flagship satellite'], ['topspeedappliances.com', 'satellite'], ['topspeedappliance.net', 'satellite (.net)'],
    ['topspeedappliancerepair.com', 'satellite'], ['topspeedrepairs.com', 'satellite'], ['totalhomeappliance.com', 'satellite'],
    ['floridappliancerepair.com', 'satellite (one-a domain)'], ['appliancepro.net', 'satellite'], ['browardapplianceservice.com', 'Broward satellite'],
    ['browardappliancepros.com', 'Broward satellite'], ['us1appliance.com', 'satellite'], ['us1appliances.com', 'satellite'],
    ['applianceprocommercial.com', 'commercial satellite'], ['topspeed360.com', '360 satellite'],
  ].map(([d, kind]) => placement('sat-' + d.replace(/[^a-z0-9]+/g, '-'), 'Satellite Footer + Banner — ' + d, 'satellite-website', d + ' (' + kind + ')', [L.footerBanner, L.leaderboard, L.mobileBanner], 'fly+pulse', 'customer', 'all / city-matched', 'Fleet embed (FlyStream rotation embed pattern) per repo', 'REGISTERED — fleet embed verified for the FlyStream rotation on this domain class; Tops Updates footer creative rides the same embed')),
  placement('sat-cleanoutvents', 'Cleanout Vents — Partner Surface', 'satellite-partner', 'cleanoutvents.com (registered vendor partner)', [L.footerBanner], 'fly', 'customer', 'all', 'Fleet embed (already on the domain for FlyStream)', 'REGISTERED — partner surface: Top Speed house promos only; vent bookings route to 954-931-7997, never Book OS appliance intake'),
  placement('sat-pepperlists', 'Pepper Lists — Promotional Link Only', 'satellite-partner', 'pepperlists.com (independent partner, 2026-12-16)', [L.nativeTile], 'fly', 'customer', 'all', 'Promotional link/page only — no woven-in inventory (independence rule)', 'RESTRICTED — Service OS reached by promotional link/page only; no placement sold or woven in'),
  // Media surfaces.
  placement('pulsestream-display', 'PulseStream Display', 'media', 'PulseStream surfaces (Area 133)', [L.display, L.rectangle, L.leaderboard], 'pulse', 'customer', 'all', 'PulseStream advertiser registry (registered by the Tops Updates build)', 'REGISTERED — house promos serve today; advertisers 0'),
  placement('pulsestream-video', 'PulseStream Video', 'media', 'PulseStream video surfaces (Area 133)', [L.videoSpot], 'pulse', 'customer', 'all', 'PulseStream advertiser registry (registered by the Tops Updates build)', 'REGISTERED — slot renders nothing until a real Top Speed video spot exists; no fake footage'),
  placement('flystream-partner-embed', 'FlyStream Partner Embed (outbound carrier)', 'partner-embed', 'Partner websites via one-script FlyStream embed', [L.textBar, L.footerBanner], 'fly', 'customer', 'partner-site / city', 'One-script embed; signed agreement + verified domain before serving', 'REGISTERED — mechanism live (139-campaign rotation); partner sites live 0'),
  placement('ts360-inapp', 'Top Speed 360 In-App Placements', 'media', 'Top Speed 360 nine flagship apps (Area 150)', [L.feedNative, L.videoSpot, L.display], 'pulse', 'customer', 'all', 'In-app slots in the 360 apps, fed by the Two-Way API', 'REGISTERED — catalog starts empty in 360 itself; nothing invented'),
];

// ---------------------------------------------------------------------
// DIRECTION 2 — OUTBOUND: Top Speed advertising ON partner channels.
// Statuses are the recorded truth per channel. Spend $0 everywhere.
// ---------------------------------------------------------------------
export const TW_OUTBOUND = [
  { id: 'flystream-partner-embeds', name: 'FlyStream Partner Embed Network', kind: 'Partner websites (embed)', status: 'MECHANISM LIVE — PARTNERS 0', detail: 'One-script FlyStream embed carries Top Speed text promos in rotation on partner sites; 70/30 revenue share (70% partner) accounted in Ad Share credits. Signed agreement + verified domain required before any site serves. Partner sites live: 0.', creative: 'FlyStream rotation (139 house campaigns) + Tops Updates house promos', utm: 'utm_source=<partner>&utm_medium=flystream + ad_token (AdStream opaque token)', tracking: 'AdStream OS events; bookings proven in Book OS only', spend: 0 },
  { id: 'zillow-elevate', name: 'Zillow Elevate', kind: 'Partner platform (paid display)', status: 'DRAFT — UNPAID, NOT LAUNCHED', detail: 'Draft 2656868 (Broward Native Search $8 CPM, $500 minimum / 62,500 impressions, Dec 21 2026 – Jan 20 2027), checkout order 996469 reached — not paid. Second draft 2656869 untouched. Funding/launch is Owner-only.', creative: 'Zillow-spec creative (flag + native) from Media Kit/Flywheel specs', utm: 'Destination Super Booking (UTM to be appended at launch)', tracking: 'Zillow reports impressions/clicks; bookings proven our side via UTM into Book OS', spend: 0 },
  { id: 'realtor-com', name: 'Realtor.com', kind: 'Partner platform (paid display)', status: 'REPLY SENT — AWAITING INVENTORY RESPONSE', detail: 'Inquiry sent 2026-12-17; Realtor replied (paid display only, county/DMA targeting, Tile $6 CPM / Premium $8 CPM, $5,000 one-time test possible). Our inventory-check reply was SENT 2026-12-18 00:33 EST exactly as the Owner approved (APR-20261218-002, delivered) — inventory check only, no commitment, no spend authorized.', creative: 'Tile/native per Realtor specs (from Flywheel creative specs)', utm: 'utm_source=realtor&utm_medium=display + campaign key', tracking: 'Realtor reports impressions/clicks/CTR; bookings proven via UTM into Book OS', spend: 0 },
  { id: 'slickdeals', name: 'Slickdeals', kind: 'Partner platform (deals)', status: 'PARKED — NEEDS AFFILIATE NETWORK FIRST', detail: 'Slickdeals replied 2026-12-17: partnering requires a live affiliate program in a major network (CJ, Rakuten, Impact, Awin). No prices, no Florida data. Parked unless the Owner approves an affiliate program.', creative: 'Deal creative from Media Kit storefront deals', utm: 'utm_source=slickdeals&utm_medium=affiliate', tracking: 'Affiliate network + Book OS', spend: 0 },
  { id: 'publisher-outreach', name: 'Local Publisher Partners (FlyStream research)', kind: 'Local publishers / community sites', status: 'HELD BY THE OWNER — NOT SENT', detail: 'Embed offer (70% share) drafted and approved 2026-12-17 for Our City, Broward Mom, Sun Times, Fort Lauderdale Journal, Today in Fort Lauderdale, SEFAA, Master Landlord; send failed on Gmail reauthorization and the Owner then held it. No resend without new direction.', creative: 'FlyStream embed + Media Kit partner one-pager', utm: 'utm_source=<publisher>&utm_medium=flystream', tracking: 'AdStream OS events; Book OS bookings', spend: 0 },
  { id: 'hoa-outreach', name: 'HOA / Community Partners', kind: 'HOA + community websites', status: 'OUTREACH SENT 2026-12-17 — REPLIES UNKNOWN', detail: 'FlyStream 70%-share embed offer sent from starlabelgroup@gmail.com to Royale Management, Folio, A-Smart CAM, MMT, SEFAA, Master Landlord. No follow-up without approval.', creative: 'FlyStream embed + Fly Book PM/HOA flyer (FB piece, $45/$185 door)', utm: 'utm_source=<hoa>&utm_medium=flystream', tracking: 'AdStream OS events; Book OS bookings', spend: 0 },
  { id: 'pulsestreet-physical', name: 'PulseStreet / Street Pulse Physical Placements', kind: 'Physical stations + locations', status: 'REGISTERED — LOCATIONS 0', detail: 'SpeedStations, Street Pulse Market/Mall and partner counters registered in PulseStreet (Area 141) + Super Ads Location Expansion. Real sites/permissions: 0. Nothing placed.', creative: 'Fly Book print pieces (ready to print — not printed) + PulseStream screens', utm: 'Per-piece QR with utm_campaign (Fly Book registry)', tracking: 'QR scans -> Super Booking -> Book OS', spend: 0 },
  { id: 'circle-flyers-field', name: 'Circle Flyers Field Distribution', kind: 'Field workforce distribution', status: 'BUILT — NOT OPERATING', detail: 'Circle Flyers (Area 152) distributes Fly Book pieces door-to-door under the permission-record rule. Reps assigned 0, territories approved 0, pieces distributed 0.', creative: 'Fly Book 14 pieces (FB-01..FB-14)', utm: 'Per-piece QR utm_campaign', tracking: 'FieldOS milestone chain: receipt -> assignment -> distribution -> reconciliation -> QR lead -> Book OS reference', spend: 0 },
  { id: 'search-organic', name: 'Search + AI Visibility (organic)', kind: 'Google / Bing / AI answers', status: 'SUBMITTED — NOT INDEXED (no ranking claimed)', detail: 'SEO-only per the Owner (2026-12-11): 194 sitemap URLs submitted via IndexNow + Bing; FAQ schema 77/77. Submitted is not indexed; Pepper controls no search database.', creative: '131 landing pages / 65 city pages + FAQ schema', utm: 'Organic — page-level attribution', tracking: 'Search Console / Bing (when readable) + Book OS', spend: 0 },
];

// ---------------------------------------------------------------------
// ONE PIPELINE, BOTH DIRECTIONS + THE BRIDGE.
// ---------------------------------------------------------------------
export const TW_PIPELINE = [
  { stage: 'inquiry', name: 'Inquiry / Opportunity', where: 'Two-Way console register + Ad Partnerships (Area 149) Opportunities', count: 0 },
  { stage: 'draft', name: 'Draft campaign', where: 'Flywheel Advertiser Platform (Area 145) — drafts only', count: 0 },
  { stage: 'approval', name: 'Office approval', where: 'Flywheel submit-for-office-approval + Ad Partnerships Approvals', count: 0 },
  { stage: 'agreement', name: 'Agreement signed', where: 'Ad Partnerships partners + Ad Share agreements (Area 138)', count: 0 },
  { stage: 'live', name: 'Live / serving', where: 'AdStream OS (Area 139) serving + tracking', count: 0 },
  { stage: 'reporting', name: 'Reporting + booking proof', where: 'AdStream reports; bookings proven in Book OS only', count: 0 },
];
export const TW_CREDITS = {
  label: 'Ad Share credits — PROMOTIONAL, never cash. Nontransferable, not cryptocurrency.',
  wallet: { houseCreditsEarned: 0, houseCreditsSpent: 0, partnerCreditsOwed: 0, partnerCreditsPaid: 0 },
  partnerShare: 'FlyStream partner share 70/30 — 70% to the partner, accounted in Ad Share credits',
  illustrativeExample: AD_SHARE.exchange && AD_SHARE.exchange.creditExample ? AD_SHARE.exchange.creditExample : '10,000 impressions earns 1,000 service credits at illustrative rate.',
  illustrativeLabel: 'ILLUSTRATIVE example from the Ad Share Master — not a balance, not a rate adoption',
  cashRevenue: 0, cashSpend: 0,
};
export const TW_BRIDGE = {
  loop: [
    'OUTBOUND: Top Speed promos ride partner channels (FlyStream embeds, partner platforms, field/print) at $0 spend until the Owner approves per placement',
    'TRACKED RESPONSE: every click/call/QR carries UTM + an AdStream opaque token into Super Booking',
    'BOOKINGS: real jobs land in Book OS — the single authority and the only booking proof either direction counts',
    'FLYWHEEL LOOP: completed jobs feed reviews + referral codes (Flywheel), growing the owned audience',
    'AUDIENCE VALUE: 131 pages / 65 cities, portals, apps and 360 surfaces become worth more to advertisers',
    'INBOUND: advertisers buy that audience through Flywheel drafts -> office approval -> AdStream serving, settled in Ad Share credits / approved cash terms',
    'REINVEST: inbound value funds more outbound reach — the two directions turn one flywheel',
  ],
  sharedCreative: 'One creative library: Media Kit (Area 144) assets + Fly Book (Area 147) 14 print pieces + Tops Updates (Area 153) banner/Zillow layouts + Flywheel creative specs',
  sharedAttribution: 'utm_source / utm_medium / utm_campaign on every destination + AdStream opaque ad_token; call taps counted as taps, never completed calls',
  bookingProofRule: 'Bookings are proven ONLY from Book OS records. Playback, impressions and partner reports are measurement, never booking proof.',
};
export const TW_GATES = [
  'Owner approval per outbound placement before any spend, launch, outreach or send — the console tracks and reports only',
  'Signed advertiser/partner agreement + verified domain before external serving (Ad Share / Ad Partnerships rule)',
  'Office approval on every Flywheel campaign before anything runs',
  'SUPER_ADS_DATABASE_URL / ADSTREAM_OS_DATABASE_URL / TWO_WAY_MARKETING_DATABASE_URL persistence — records are in-memory until set (stated, not hidden)',
  'Verified viewability + fraud prevention before impression billing; Stripe/settlement before paid campaigns or payouts',
  'All rates PROPOSED (Media Kit Area 144) until the Owner adopts them',
  'Facebook disconnected since 2026-12-05 — social placements gated',
  'Tops Updates (Area 153) build in flight — footer embed + layout set land with that build; this registry is live ahead of it',
];
export const TW_COUNTS = {
  advertisersActive: 0, advertisersSigned: 0, partnersLive: 0, outboundLive: 0,
  spend: 0, cashRevenue: 0, bookingProof: 0,
  flyBookPieces: FLY_BOOK_PIECES.length,
  inboundProducts: 0, // filled by twInboundInventory().length at serve time
  placementsRegistered: TW_PLACEMENTS.length,
};
