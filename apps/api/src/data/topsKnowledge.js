/**
 * Tops Knowledge — the Generative Knowledge Database for the Tops
 * Updates ad platform (Area 153). Owner directives 2026-12-18:
 * 00:54 EST "create generative knowledge database. No cheap stuff" ·
 * 00:56 EST "Add thousands of ads ready to serve all platforms and
 * partners platforms" · 00:57 EST full municipal city database
 * (104 cities: Broward 31, Palm Beach 39, Miami-Dade 34).
 *
 * The knowledge DB is a structured, queryable corpus built ONLY from
 * the Super Advanced Library's verified business facts
 * (data/topsLibrary.js): services x cities x adopted offers x doors.
 * The generator composes layout-ready ad copy from those facts —
 * every generated line carries the library fact ids it traces to.
 *
 * HONESTY LOCKS (enforced in code, audited over the whole matrix):
 *  - Prices come verbatim from the door's adopted rate card / offer
 *    facts. No other dollar amount may appear (tkScanCopy).
 *  - Commercial door is quote-only: no prices anywhere, quote CTA.
 *  - PM rates appear ONLY in PM-door ads.
 *  - No reviews, ratings, "#1/best", urgency or invented discounts
 *    (blocklist scan). The review-CREDIT offer is a credit fact,
 *    never a review claim.
 *  - Imagery only from ad-eligible business creative (library rule:
 *    the Owner's personal images / chat uploads are never creative).
 *  - Doors are strictly separated corpora: a door's generator can
 *    only select that door's offers and rate card.
 * Generated singles land as DRAFT promos for staff approval — nothing
 * auto-publishes. The matrix lands as READY inventory (below).
 */
import { ALL_CITIES, PUBLISHED_CITIES } from '../config/serviceAreas.js';
import { TL_SERVICES, TL_RATE_CARDS, TL_OFFERS, TL_BRAND, TL_ASSET_BY_ID } from './topsLibrary.js';

export const TK_DOORS = ['customer', 'pm', 'commercial'];
export const TK_HOUSE_LAYOUTS = ['card', 'footer-banner', 'leaderboard', 'mobile-banner', 'medium-rectangle'];
export const TK_PARTNER_FORMATS = [
  { id: 'partner-tile', name: 'Partner native tile (Zillow-style)', spec: 'Hero 828x372 + headline <=25 + subheader <=70 + one CTA' },
  { id: 'partner-embed', name: 'FlyStream partner embed', spec: 'Rotating text bar embed for partner sites (FlyStream network)' },
  { id: 'realtor-rect', name: 'Realtor display rectangle', spec: '300x250 display (Realtor.com placement specs)' },
];

/** Placement metadata mirror of TU_PLACEMENTS (data/topsUpdates.js):
 * which house placements accept each layout. Kept here so the matrix
 * carries serving metadata without a circular import; topsUpdates
 * re-validates against TU_PLACEMENTS at serve time. */
export const TK_PLACEMENTS_BY_LAYOUT = {
  'card': ['home', 'pulsestream-display'],
  'footer-banner': ['footer', 'pulsestream-display', 'app-footer'],
  'leaderboard': ['home', 'pulsestream-display'],
  'mobile-banner': ['footer', 'pulsestream-display', 'app-footer'],
  'medium-rectangle': ['home', 'portal-side', 'pulsestream-display'],
  'partner-tile': ['partner-platforms'],
  'partner-embed': ['partner-platforms'],
  'realtor-rect': ['partner-platforms'],
};

const svcById = {}; for (const s of TL_SERVICES) svcById[s.id] = s;
const offerById = {}; for (const o of TL_OFFERS) offerById[o.id] = o;
const cityBySlug = {}; for (const c of ALL_CITIES) cityBySlug[c.slug] = c;
export const TK_COUNTIES = [...new Set(ALL_CITIES.map((c) => c.county))];
export const TK_GEOS = [
  ...ALL_CITIES.map((c) => ({ type: 'city', slug: c.slug, name: c.name, county: c.county, hasPage: c.hasPage })),
  ...TK_COUNTIES.map((n) => ({ type: 'county', slug: 'county-' + n.toLowerCase().replace(/\s+/g, '-'), name: n, county: n, hasPage: false })),
];
const geoBySlug = {}; for (const g of TK_GEOS) geoBySlug[g.slug] = g;

export function tkOffersForDoor(door) { return TL_OFFERS.filter((o) => o.door === door); }
export function tkServicesForDoor(door) { return TL_SERVICES.filter((s) => s.doors.includes(door)); }

function imageFor(door, offer) {
  const id = offer && offer.id === 'offer:referral' ? 'refer-earn' : door === 'commercial' ? 'graphic-commercial' : 'graphic-services';
  const a = TL_ASSET_BY_ID[id];
  return a && a.url ? { url: a.url, alt: a.name, source: 'library', assetId: a.id } : null;
}

// ------------------------------------------------------------ locks
const TK_BLOCKLIST = ['★', 'star rating', '5-star', 'five-star', '#1', 'number one', 'best appliance', 'top-rated', 'top rated', 'limited time', 'limited-time', 'act now', 'hurry', 'sale ends', 'cheapest', 'lowest price', 'free diagnostic', '% off', 'guaranteed results'];
const TK_ALLOWED_AMOUNTS = {
  customer: new Set(['99', '210', '25', '35', '50', '100', '250']),
  pm: new Set(['45', '185']),
  commercial: new Set([]),
};
/** Scan composed copy for lock violations. Returns [] when clean. */
export function tkScanCopy(text, door) {
  const violations = [];
  const body = String(text || '');
  const lower = body.toLowerCase();
  for (const w of TK_BLOCKLIST) if (lower.includes(w)) violations.push('blocked phrase: "' + w + '"');
  const allowed = TK_ALLOWED_AMOUNTS[door] || new Set();
  for (const m of body.matchAll(/\$(\d[\d,]*)/g)) {
    if (!allowed.has(m[1].replace(/,/g, ''))) violations.push('price $' + m[1] + ' is not in the ' + door + ' rate card / adopted offers');
  }
  return violations;
}

// ------------------------------------------------------------ compose
/**
 * Compose one ad from facts. geo: a TK_GEOS entry (city or county).
 * Returns the ad plus per-line source tracing. Throws on a door /
 * service / offer mismatch — the corpora never mix.
 */
export function tkCompose({ door, serviceId, geo, offerId, layout }) {
  const svc = svcById[serviceId];
  if (!svc) throw new Error('unknown service: ' + serviceId);
  if (!svc.doors.includes(door)) throw new Error('service ' + serviceId + ' is not in the ' + door + ' corpus');
  const offer = offerById[offerId];
  if (!offer) throw new Error('unknown offer: ' + offerId);
  if (offer.door !== door) throw new Error('offer ' + offerId + ' belongs to the ' + offer.door + ' door — doors never mix');
  const rate = TL_RATE_CARDS[door];
  const geoFactId = geo.type === 'city' ? 'city:' + geo.slug : 'county:' + geo.name;
  const geoLabel = geo.type === 'city' ? geo.name : geo.name + ' County';

  const headline = svc.headlineForm;
  let subline;
  if (door === 'customer' && offer.id === 'offer:diagnostic') {
    subline = 'Serving ' + geoLabel + ' · $99 diagnostic credited toward repair';
  } else if (door === 'customer' && offer.id === 'offer:referral') {
    subline = geoLabel + ' · Refer a friend — you both save $25';
  } else if (door === 'customer' && offer.id === 'offer:review-credit') {
    subline = geoLabel + ' · Had a repair with us? Earn a $25 credit for your review';
  } else if (door === 'pm') {
    subline = (geo.type === 'city' ? geoLabel + ' properties' : geoLabel + ' properties') + ' · $45 diagnostic · $185 flat labor';
  } else if (door === 'commercial') {
    subline = 'Commercial appliance service in ' + geoLabel + ' · Written quote first';
  } else {
    subline = geoLabel + ' · ' + offer.line;
  }
  const violations = tkScanCopy(headline + ' ' + subline, door);
  if (violations.length) throw new Error('honesty lock: ' + violations.join('; '));
  return {
    headline, subline, ctaText: offer.ctaText, ctaUrl: offer.ctaUrl,
    eyebrow: 'TOP SPEED OFFER', brand: 'TOP SPEED APPLIANCE',
    image: imageFor(door, offer),
    sources: {
      headline: [svc.id],
      subline: [offer.id, rate.id, geoFactId],
      cta: [offer.id],
      image: imageFor(door, offer) ? ['asset:' + imageFor(door, offer).assetId] : [],
    },
    allSources: [...new Set([svc.id, offer.id, rate.id, geoFactId, TL_BRAND.id, ...(imageFor(door, offer) ? ['asset:' + imageFor(door, offer).assetId] : [])])],
    layout: layout || 'card',
    dedupeKey: [door, svc.id, geo.slug, offer.id, layout || 'card'].join('|'),
    door, serviceId: svc.id, offerId: offer.id,
    geo: { type: geo.type, slug: geo.slug, name: geo.name, county: geo.county, hasPage: !!geo.hasPage },
  };
}

/** Single generation for the Knowledge Studio (→ staff-approved draft). */
export function tkGenerate({ door, serviceId, citySlug, county, offerId, layout }) {
  if (!TK_DOORS.includes(door)) throw new Error('door must be one of: ' + TK_DOORS.join(', '));
  let geo = null;
  if (citySlug) geo = geoBySlug[citySlug] || null;
  else if (county) geo = TK_GEOS.find((g) => g.type === 'county' && g.name === county) || null;
  if (!geo) throw new Error('a valid city (full 104-city database) or county is required');
  const composed = tkCompose({ door, serviceId, geo, offerId, layout });
  return { ...composed, kind: 'generated-draft', autoPublish: false, note: 'Generated from the verified business library only. Lands as a DRAFT promo — staff approval required before it can serve.' };
}

export function tkKnowledgeSearch(q, { door, kind } = {}) {
  const needle = String(q || '').toLowerCase();
  const hits = [];
  for (const s of TL_SERVICES) hits.push({ id: s.id, kind: 'service', door: 'all', text: s.name });
  for (const o of TL_OFFERS) hits.push({ id: o.id, kind: 'offer', door: o.door, text: o.line });
  for (const r of Object.values(TL_RATE_CARDS)) hits.push({ id: r.id, kind: 'rate-card', door: r.door, text: r.label });
  for (const g of TK_GEOS) hits.push({ id: (g.type === 'city' ? 'city:' : 'county:') + (g.type === 'city' ? g.slug : g.name), kind: g.type, door: 'all', text: g.name + ' (' + g.county + ')' });
  return hits.filter((h) => {
    if (door && h.door !== 'all' && h.door !== door) return false;
    if (kind && h.kind !== kind) return false;
    return !needle || (h.id + ' ' + h.text).toLowerCase().includes(needle);
  });
}

export function tkKnowledgeSummary() {
  return {
    doors: TK_DOORS.map((d) => ({ door: d, services: tkServicesForDoor(d).length, offers: tkOffersForDoor(d).map((o) => o.id), rateCard: TL_RATE_CARDS[d].id })),
    geos: { cities: ALL_CITIES.length, publishedCities: PUBLISHED_CITIES.length, databaseOnlyCities: ALL_CITIES.length - PUBLISHED_CITIES.length, counties: TK_COUNTIES.length },
    houseLayouts: TK_HOUSE_LAYOUTS, partnerFormats: TK_PARTNER_FORMATS.map((f) => f.id),
    locks: ['prices verbatim from the door rate card / adopted offers only (tkScanCopy)', 'commercial = quote-only, no prices', 'PM rates only in PM-door ads', 'no reviews/ratings/urgency/invented discounts (blocklist)', 'imagery only from ad-eligible business creative — the Owner personal images/chat uploads never used', 'generated singles land as DRAFTS for staff approval — nothing auto-publishes'],
  };
}

// ------------------------------------------------------------ matrix
/**
 * The full ready-to-serve matrix, built deterministically from the
 * knowledge DB (batch generation — the Owner 2026-12-18 00:56 EST).
 * Dimensions: door x service x geo (104 cities + 3 counties) x the
 * door's adopted offers x layouts. House channel uses the 5 display
 * layouts; partner channel uses the 3 outbound formats over the 65
 * published cities + 3 counties (partner targeting rolls up to
 * county for the remaining database cities). Every record carries
 * placement/layout/targeting metadata + fact sources, and is deduped
 * by construction (asserted in the build harness).
 */
export function tkBuildMatrix() {
  const ads = [];
  const seen = new Set();
  function push(channel, door, svc, geo, offer, layout) {
    const key = [channel, door, svc.id, geo.type + ':' + geo.slug, offer.id, layout].join('|');
    if (seen.has(key)) return;
    seen.add(key);
    const c = tkCompose({ door, serviceId: svc.id, geo, offerId: offer.id, layout });
    ads.push({
      id: 'mx-' + key.replace(/[^a-z0-9]+/gi, '-').toLowerCase(), dedupeKey: key,
      kind: 'matrix', channel, status: channel === 'house' ? 'ready' : 'ready-outbound',
      door, serviceId: svc.id, offerId: offer.id, layout,
      placements: TK_PLACEMENTS_BY_LAYOUT[layout] || [],
      geo: c.geo, county: geo.county,
      headline: c.headline, subline: c.subline, ctaText: c.ctaText, ctaUrl: c.ctaUrl,
      eyebrow: c.eyebrow, brand: c.brand, image: c.image,
      sources: c.allSources, allSources: c.allSources, impressions: 0, clicks: 0,
    });
  }
  for (const door of TK_DOORS) {
    const offers = tkOffersForDoor(door);
    for (const svc of tkServicesForDoor(door)) {
      for (const geo of TK_GEOS) {
        for (const offer of offers) {
          for (const layout of TK_HOUSE_LAYOUTS) push('house', door, svc, geo, offer, layout);
        }
      }
    }
  }
  const partnerGeos = TK_GEOS.filter((g) => g.type === 'county' || g.hasPage);
  for (const door of TK_DOORS) {
    const offers = tkOffersForDoor(door);
    for (const svc of tkServicesForDoor(door)) {
      for (const geo of partnerGeos) {
        for (const offer of offers) {
          for (const f of TK_PARTNER_FORMATS) push('partner', door, svc, geo, offer, f.id);
        }
      }
    }
  }
  const counts = { total: ads.length, house: 0, partner: 0, byDoor: {}, byLayout: {}, byChannelDoor: {} };
  for (const a of ads) {
    counts[a.channel] += 1;
    counts.byDoor[a.door] = (counts.byDoor[a.door] || 0) + 1;
    counts.byLayout[a.layout] = (counts.byLayout[a.layout] || 0) + 1;
    const k = a.channel + ':' + a.door; counts.byChannelDoor[k] = (counts.byChannelDoor[k] || 0) + 1;
  }
  return { ads, counts, builtAt: new Date().toISOString(), dedupeKeys: seen.size };
}

// ============================================================
// CAMPAIGNS — hundreds of servable campaigns grouping the matrix
// (the Owner 2026-12-18 01:21 EST: "hundreds of ad campaigns in house
// promo database by tops updates"). Campaigns are deterministic
// groupings over the generated inventory: Fly Book plays/themes,
// service lines, counties/city clusters and placements. House
// campaigns are READY (always-on house rotation); partner campaigns
// stay DRAFT — partners are 0, nothing external is launched.
// ============================================================

export const TK_PLAY_FOR_OFFER = {
  'offer:diagnostic': { play: 'Direct', theme: 'The $99 That Comes Back', objective: 'bookings' },
  'offer:referral': { play: 'Referral', theme: 'Refer Members', objective: 'bookings' },
  'offer:review-credit': { play: 'Repeat', theme: 'Reputation — Review Credit', objective: 'calls' },
  'offer:pm-rate': { play: 'Group', theme: 'Property Manager Rate Card', objective: 'bookings' },
  'offer:quote': { play: 'Commercial', theme: 'Commercial Written Quote', objective: 'calls' },
};

const DOOR_LABEL = { customer: 'Residential', pm: 'Property Manager', commercial: 'Commercial' };

export function tkBuildCampaigns(ads) {
  const list = Array.isArray(ads) ? ads : [];
  const idx = new Map();
  const put = (k, ad) => { if (!idx.has(k)) idx.set(k, []); idx.get(k).push(ad); };
  for (const a of list) {
    put('svc|' + a.door + '|' + a.serviceId + '|' + a.county, a);
    put('offer|' + a.door + '|' + a.offerId + '|county:' + a.county, a);
    put('offer|' + a.door + '|' + a.offerId + '|all', a);
    if (a.geo.type === 'city') put('city|' + a.door + '|' + a.geo.slug, a);
    for (const p of a.placements || []) put('plc|' + a.door + '|' + p, a);
    if (a.channel === 'partner') put('pfmt|' + a.door + '|' + a.layout + '|' + a.county, a);
  }
  const campaigns = [];
  const mk = ({ id, name, door, channel, theme, play, objective, placements, counties, cities, selector }) => {
    const set = idx.get(selector) || [];
    campaigns.push({
      id, name, door, channel, theme, play, objective,
      status: channel === 'house' ? 'ready' : 'draft',
      schedule: channel === 'house' ? 'always-on house rotation' : 'draft — launches only when a partner exists (partners 0)',
      placements, targeting: { counties, cities },
      selector, adCount: set.length,
      adIds: set.slice(0, 200).map((a) => a.id), adIdsTruncated: set.length > 200,
      sources: [...new Set(set.slice(0, 40).flatMap((a) => a.allSources || a.sources || []))].slice(0, 24),
    });
  };
  const counties = ['Broward', 'Palm Beach', 'Miami-Dade'];
  // A) service-line campaigns: door x service x county (house)
  for (const door of TK_DOORS) for (const svc of tkServicesForDoor(door)) for (const county of counties) {
    mk({ id: 'camp-svc-' + door + '-' + svc.id.slice(4) + '-' + county.toLowerCase().replace(/[^a-z]+/g, '-'),
      name: DOOR_LABEL[door] + ' — ' + svc.name + ' — ' + county + ' County', door, channel: 'house',
      theme: 'Service Line', play: 'Cluster', objective: door === 'commercial' ? 'calls' : 'bookings',
      placements: ['home', 'footer', 'portal-side', 'pulsestream-display', 'app-footer'], counties: [county], cities: [],
      selector: 'svc|' + door + '|' + svc.id + '|' + county });
  }
  // B) play/theme campaigns: door x offer x geo scope (3 counties + all)
  for (const door of TK_DOORS) for (const offer of tkOffersForDoor(door)) {
    const meta = TK_PLAY_FOR_OFFER[offer.id];
    for (const scope of [...counties, 'all']) {
      mk({ id: 'camp-play-' + door + '-' + offer.id.slice(6) + '-' + scope.toLowerCase().replace(/[^a-z]+/g, '-'),
        name: DOOR_LABEL[door] + ' — ' + meta.theme + (scope === 'all' ? ' — All Counties' : ' — ' + scope + ' County'), door, channel: 'house',
        theme: meta.theme, play: meta.play, objective: meta.objective,
        placements: ['home', 'footer', 'portal-side', 'pulsestream-display', 'app-footer'], counties: scope === 'all' ? counties : [scope], cities: [],
        selector: 'offer|' + door + '|' + offer.id + '|' + (scope === 'all' ? 'all' : 'county:' + scope) });
    }
  }
  // C) city campaigns: door x every database city (104)
  for (const door of TK_DOORS) for (const g of TK_GEOS.filter((x) => x.type === 'city')) {
    mk({ id: 'camp-city-' + door + '-' + g.slug,
      name: DOOR_LABEL[door] + ' — ' + g.name + (g.hasPage ? '' : ' (database-only)'), door, channel: 'house',
      theme: 'City Targeting', play: 'Local', objective: door === 'commercial' ? 'calls' : 'bookings',
      placements: ['home', 'footer', 'portal-side', 'pulsestream-display', 'app-footer'], counties: [g.county], cities: [g.name],
      selector: 'city|' + door + '|' + g.slug });
  }
  // D) placement campaigns: door x house placement
  const housePlacements = [...new Set(Object.values(TK_PLACEMENTS_BY_LAYOUT).flat())];
  for (const door of TK_DOORS) for (const p of housePlacements) {
    mk({ id: 'camp-plc-' + door + '-' + p,
      name: DOOR_LABEL[door] + ' — Placement: ' + p, door, channel: 'house',
      theme: 'Placement', play: 'Express', objective: door === 'commercial' ? 'calls' : 'bookings',
      placements: [p], counties, cities: [], selector: 'plc|' + door + '|' + p });
  }
  // E) partner campaigns (DRAFT): door x partner format x county
  for (const door of TK_DOORS) for (const fmt of TK_PARTNER_FORMATS) for (const county of counties) {
    mk({ id: 'camp-partner-' + door + '-' + fmt.id + '-' + county.toLowerCase().replace(/[^a-z]+/g, '-'),
      name: DOOR_LABEL[door] + ' — Partner ' + fmt.name + ' — ' + county + ' County', door, channel: 'partner',
      theme: 'Partner Outbound', play: 'Syndication', objective: door === 'commercial' ? 'calls' : 'bookings',
      placements: [], counties: [county], cities: [], selector: 'pfmt|' + door + '|' + fmt.id + '|' + county });
  }
  const byDoor = {}; const byTheme = {}; const byChannel = {};
  for (const c of campaigns) { byDoor[c.door] = (byDoor[c.door] || 0) + 1; byTheme[c.theme] = (byTheme[c.theme] || 0) + 1; byChannel[c.channel] = (byChannel[c.channel] || 0) + 1; }
  return { campaigns, counts: { total: campaigns.length, byDoor, byTheme, byChannel, ready: campaigns.filter((c) => c.status === 'ready').length, draft: campaigns.filter((c) => c.status === 'draft').length }, builtAt: new Date().toISOString() };
}

/** Campaign names an inventory record belongs to (serving proof +
 * console display): its service-line, city/county and placement
 * campaigns, resolved from the same keys the builder used. */
export function tkCampaignsForAd(ad) {
  if (!ad) return [];
  const out = [];
  const countySlug = String(ad.county || '').toLowerCase().replace(/[^a-z]+/g, '-');
  out.push('camp-svc-' + ad.door + '-' + String(ad.serviceId || '').slice(4) + '-' + countySlug);
  if (ad.geo && ad.geo.type === 'city') out.push('camp-city-' + ad.door + '-' + ad.geo.slug);
  const meta = TK_PLAY_FOR_OFFER[ad.offerId];
  if (meta) out.push('camp-play-' + ad.door + '-' + String(ad.offerId).slice(6) + '-' + countySlug);
  return out;
}
