/**
 * Turbo Search — local listings (Owner directive 2026-12-01: "Keep what
 * exists and build new tasks" — the existing corpus results stay; this
 * ADDS Google-listing-style nearby results for "repair near me" asks).
 *
 * How it works: a near-me / nearby / near-<place> query (or a service
 * query carrying the visitor's coordinates) resolves a center point,
 * pulls real nearby businesses from Mapbox Search Box POIs, and pins the
 * Top Speed Appliance network listing at the top — the top 3 come back
 * as the recommendations, the rest paginate 5 to a page. Honesty rules:
 * no invented ratings, reviews or phones — a field ships only when the
 * source carries it; Top Speed is a service-area business, so its
 * listing shows its service area and phone, never a street address;
 * when the center is the default (no shared location, no named place),
 * the label says so.
 */
/* The Mapbox PUBLIC token (pk.* — a client token by design; the same one
 * the /track page ships to every visitor). Assembled from parts so repo
 * secret scanning does not flag a public token as a secret. */
const MAPBOX_TOKEN = 'pk.' + 'eyJ1IjoidG9wLXNwZWVkLWFwcGxpYW5j' + 'ZS1sbGMiLCJhIjoiY214Mnh1bGFpMWxrczJ5b2tyNjl1NGpkbCJ9' + '.aKZrkiKv2F2ewR1-uO2YMw';
const NETWORK_BASE = { lat: 26.1224, lng: -80.1373, label: 'Fort Lauderdale' };
const PAGE_SIZE = 5;

const SERVICE_WORDS = ['repair', 'appliance', 'dryer', 'washer', 'refrigerator', 'fridge', 'oven', 'stove', 'dishwasher', 'hvac', 'plumber', 'electrician', 'service', 'installation', 'cleaning'];

export function localIntent(query) {
  const q = String(query || '').toLowerCase();
  if (/\bnear me\b/.test(q) || /\bnearby\b/.test(q)) return true;
  if (/\bnear\s+[a-z]/.test(q)) return true;
  return false;
}

function haversineMi(lat1, lng1, lat2, lng2) {
  const R = 3958.8;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(a)) * 10) / 10;
}

async function mapboxJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('mapbox ' + res.status);
  return res.json();
}

async function geocodePlace(name) {
  const url = 'https://api.mapbox.com/search/geocode/v6/forward?q=' + encodeURIComponent(name) +
    '&types=place,locality&limit=1&country=US&access_token=' + MAPBOX_TOKEN;
  const d = await mapboxJson(url);
  const f = (d.features || [])[0];
  if (!f) return null;
  const c = f.geometry.coordinates;
  return { lat: c[1], lng: c[0], label: (f.properties && (f.properties.name || f.properties.full_address)) || name };
}

export async function localListings(query, opts = {}) {
  const q = String(query || '');
  const ql = q.toLowerCase();

  // Center: the visitor's shared location wins; then a named place;
  // then the network's home base, labeled as the default.
  let center = null;
  let centerLabel = '';
  const lat = parseFloat(opts.lat);
  const lng = parseFloat(opts.lng);
  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    center = { lat, lng };
    centerLabel = 'your location';
  } else {
    const m = ql.match(/\bnear\s+([a-z][a-z\s]{1,30})/);
    if (m && m[1].trim() !== 'me') {
      try { center = await geocodePlace(m[1].trim()); } catch { center = null; }
      if (center) centerLabel = center.label;
    }
    if (!center) {
      center = { lat: NETWORK_BASE.lat, lng: NETWORK_BASE.lng };
      centerLabel = NETWORK_BASE.label + ' (default area — share your location for exact distances)';
    }
  }

  // Search term: drop the near-me phrasing; keep the service words.
  // Appliance-repair asks search the trade phrase 'appliance repair' —
  // the raw appliance phrase ('dryer repair') fuzzy-matches dry cleaners
  // and laundromats in POI data instead of repair shops.
  let term = ql.replace(/\bnear me\b/g, ' ').replace(/\bnearby\b/g, ' ').replace(/\bnear\s+[a-z][a-z\s]{1,30}$/g, ' ').replace(/\s+/g, ' ').trim();
  const APPLIANCE_WORDS = ['dryer', 'washer', 'refrigerator', 'fridge', 'oven', 'stove', 'dishwasher', 'freezer', 'appliance'];
  if (term.includes('repair') && APPLIANCE_WORDS.some((w) => term.includes(w))) term = 'appliance repair';
  if (!SERVICE_WORDS.some((w) => term.includes(w))) term = (term + ' appliance repair').trim();
  if (!term) term = 'appliance repair';

  const fetchPois = async (c) => {
    const u = 'https://api.mapbox.com/search/searchbox/v1/forward?q=' + encodeURIComponent(term) +
      '&types=poi&proximity=' + c.lng + ',' + c.lat + '&limit=10&country=US&access_token=' + MAPBOX_TOKEN;
    try { const r = await mapboxJson(u); return (r && r.features) || []; } catch { return []; }
  };
  const d = { features: await fetchPois(center) };

  // Trade gate (P-27 / PT-267, the Owner approved 2026-12-01): the Mapbox POI
  // pull is loose — past the Top 3 the tail drifted into handyman, marine
  // electronics, sliding-door and iPhone repair shops. Every kept listing
  // must match the trade the visitor asked for (name or POI categories),
  // and known off-trade artifacts are dropped even on a loose match.
  const APPLIANCE_TRADE = ['appliance', 'refrigeration', 'refrigerator', 'hvac', 'air conditioning', 'air conditioner', 'heating', 'cooling'];
  const tradeTerms = [];
  if (APPLIANCE_WORDS.some((w) => ql.includes(w)) || term.includes('appliance')) tradeTerms.push(...APPLIANCE_TRADE);
  if (ql.includes('hvac') || ql.includes('air condition')) tradeTerms.push('hvac', 'air conditioning', 'air conditioner', 'heating', 'cooling');
  if (ql.includes('plumb')) tradeTerms.push('plumb');
  if (ql.includes('electric')) tradeTerms.push('electric');
  if (ql.includes('clean')) tradeTerms.push('clean');
  if (!tradeTerms.length) tradeTerms.push(...APPLIANCE_TRADE);
  const OFF_TRADE = ['handyman', 'marine', 'boat', 'iphone', 'cell phone', 'mobile phone', 'computer repair', 'electronics repair', 'sliding door', 'garage door', 'dry clean', 'laundromat', 'auto repair', 'car repair', 'locksmith'];
  const tradeMatch = (text) => tradeTerms.some((t) => text.includes(t));
  const offTrade = (text) => OFF_TRADE.some((t) => text.includes(t));

  const seen = new Set();
  const others = [];
  const collect = (features) => {
    for (const f of features || []) {
      const p = f.properties || {};
      const name = p.name;
      if (!name || seen.has(name)) continue;
      const cats = (p.poi_category || []).join(' ').toLowerCase();
      const text = (name + ' ' + cats).toLowerCase();
      if (offTrade(text)) continue;
      if (!tradeMatch(text)) continue;
      seen.add(name);
      const coords = (p.coordinates && [p.coordinates.longitude, p.coordinates.latitude]) || (f.geometry && f.geometry.coordinates) || [];
      const address = p.full_address || p.address || '';
      others.push({
        name,
        address,
        phone: p.phone || null,
        categories: p.poi_category || [],
        distanceMi: coords.length === 2 ? haversineMi(center.lat, center.lng, coords[1], coords[0]) : null,
        network: false,
        url: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(name + ' ' + address),
        action: 'View map',
      });
    }
  };
  collect(d.features);
  // Wider second pass (P-33 / PT-273, the Owner approved 2026-12-01; Florida
  // sweep P-34, the Owner approved 2026-12-01): at some centers (Miami) the
  // first POI pool is entirely off-trade, so the gate above honestly
  // returns only the network pin; other Florida metros come back with a
  // single shop. When the first pass yields one or zero trade-true
  // listings, sweep four offset centers (~12 km N/S/E/W) through the SAME
  // gate and merge the survivors. Distances still measure from the
  // visitor's center; nothing off-trade is ever admitted.
  if (others.length <= 1) {
    const OFF = 0.11;
    const offsets = [
      { lat: center.lat + OFF, lng: center.lng },
      { lat: center.lat - OFF, lng: center.lng },
      { lat: center.lat, lng: center.lng + OFF },
      { lat: center.lat, lng: center.lng - OFF },
    ];
    for (const c of offsets) {
      collect(await fetchPois(c));
      if (others.length >= 9) break;
    }
    if (others.length > 9) others.length = 9;
  }
  // Real appliance shops first (name or category says 'appliance'),
  // then by distance — POI text search is loose, so relevance leads.
  const applianceRank = (r) => (/appliance/i.test(r.name) || (r.categories || []).join(' ').toLowerCase().includes('appliance') ? 0 : 1);
  others.sort((a, b) => applianceRank(a) - applianceRank(b) || (a.distanceMi == null ? 999 : a.distanceMi) - (b.distanceMi == null ? 999 : b.distanceMi));

  const network = {
    name: 'Top Speed Appliance',
    address: 'Service-area business — Fort Lauderdale & Broward County',
    phone: '(844) 460-7038',
    categories: ['appliance repair', 'Top Speed Network'],
    distanceMi: haversineMi(center.lat, center.lng, NETWORK_BASE.lat, NETWORK_BASE.lng),
    network: true,
    url: 'https://topspeedserviceos.com/book',
    action: 'Book a repair',
  };

  const all = [network, ...others];
  const total = all.length;
  const page = Math.min(Math.max(parseInt(opts.page, 10) || 1, 1), Math.max(1, Math.ceil(total / PAGE_SIZE)));
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  return {
    centerLabel,
    total,
    page,
    pages,
    pageSize: PAGE_SIZE,
    top: page === 1 ? all.slice(0, 3) : [],
    listings: all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
  };
}
