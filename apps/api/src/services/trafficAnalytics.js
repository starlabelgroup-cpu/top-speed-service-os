/**
 * First-party website traffic analytics (PT-702, 2026-12-27) — the
 * readout half of Ramone's Satellite Website Tracking Number System.
 *
 * Counts REAL page views and key interactions collected by the
 * first-party beacon (apps/web/shared/traffic-beacon.js) into the
 * durable platform-event feed (traffic.pageview / traffic.interaction
 * events, written by routes/traffic.js through appendEvent). No
 * third-party analytics, no invented numbers: a site that has not
 * loaded the beacon simply does not appear.
 *
 * Privacy: events carry page path, host, referrer HOST and campaign
 * tags only — never names, phones, emails, addresses or form contents
 * (the platform-event repo also scrubs contact-shaped keys on write).
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const WINDOW_DAYS = 28;

function dayKey(value) {
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

const SOUTH_FLORIDA_CITIES = new Set(["aventura", "bal harbour", "belle glade", "boca raton", "boynton beach", "coconut creek", "cooper city", "coral gables", "coral springs", "cutler bay", "dania beach", "davie", "deerfield beach", "delray beach", "doral", "florida city", "fort lauderdale", "greenacres", "hallandale beach", "hialeah", "hialeah gardens", "hillsboro beach", "hollywood", "homestead", "jupiter", "key biscayne", "lake park", "lake worth beach", "lauderdale lakes", "lauderdale-by-the-sea", "lauderhill", "lazy lake", "lighthouse point", "margate", "miami", "miami beach", "miami gardens", "miramar", "north lauderdale", "north miami", "north miami beach", "north palm beach", "oakland park", "palm beach", "palm beach gardens", "palm springs", "parkland", "pembroke park", "pembroke pines", "plantation", "pompano beach", "riviera beach", "royal palm beach", "sea ranch lakes", "southwest ranches", "sunny isles beach", "sunrise", "surfside", "sweetwater", "tamarac", "wellington", "west palm beach", "west park", "weston", "wilton manors"]);

function groupCounts(rows, pick, limit = 25) {
  const map = new Map();
  for (const row of rows) {
    const key = pick(row) || '(not captured)';
    map.set(key, (map.get(key) || 0) + 1);
  }
  return [...map.entries()]
    .map(([key, count]) => ({ key, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

/** Pure aggregation over platform-event-shaped rows. Unit-drilled. */
export function summarizeTraffic(rows, now = new Date()) {
  const days = [];
  for (let i = WINDOW_DAYS - 1; i >= 0; i -= 1) {
    days.push(dayKey(new Date(now.getTime() - i * DAY_MS)));
  }
  const daySet = new Set(days);
  const inWindow = (row) => {
    const key = dayKey(row.at || row.createdAt);
    return key !== null && daySet.has(key);
  };
  const pageviews = rows.filter((r) => r.type === 'traffic.pageview' && inWindow(r));
  const interactions = rows.filter((r) => r.type === 'traffic.interaction' && inWindow(r));
  const details = (r) => (r && typeof r.details === 'object' && r.details) || {};
  // Florida-only reporting (Ramone's standing rule): Florida is the
  // headline; everything else is counted separately as excluded, and
  // events with no geo signal are labelled unknown — never silently
  // folded into Florida.
  const isFlorida = (r) => {
    const d = details(r);
    return d.country === 'US' && d.region === 'FL';
  };
  // South Florida = Ramone's tri-county service area: the 65 cities
  // (Broward / Palm Beach / Miami-Dade). A Florida event whose city
  // is outside that list — or carries no city — is NOT South Florida
  // and never folds into the headline.
  const isSouthFlorida = (r) => {
    if (!isFlorida(r)) return false;
    const city = details(r).city;
    return typeof city === 'string' && SOUTH_FLORIDA_CITIES.has(city.trim().toLowerCase());
  };
  const hasGeo = (r) => Boolean(details(r).country);
  const flPv = pageviews.filter(isSouthFlorida);
  const flIx = interactions.filter(isSouthFlorida);
  return {
    window: { from: days[0], to: days[days.length - 1], days: WINDOW_DAYS },
    totals: { pageviews: pageviews.length, interactions: interactions.length },
    southFlorida: {
      pageviews: flPv.length,
      interactions: flIx.length,
      byDay: days.map((date) => ({
        date,
        pageviews: flPv.filter((r) => dayKey(r.at || r.createdAt) === date).length,
        interactions: flIx.filter((r) => dayKey(r.at || r.createdAt) === date).length,
      })),
      topPages: groupCounts(flPv, (r) => details(r).page),
      topCities: groupCounts(flPv, (r) => details(r).city),
    },
    floridaOther: {
      pageviews: pageviews.filter((r) => isFlorida(r) && !isSouthFlorida(r)).length,
      interactions: interactions.filter((r) => isFlorida(r) && !isSouthFlorida(r)).length,
      topCities: groupCounts(pageviews.filter((r) => isFlorida(r) && !isSouthFlorida(r)), (r) => details(r).city),
    },
    excluded: {
      pageviews: pageviews.filter((r) => hasGeo(r) && !isFlorida(r)).length,
      interactions: interactions.filter((r) => hasGeo(r) && !isFlorida(r)).length,
      byCountry: groupCounts(pageviews.filter((r) => hasGeo(r) && !isFlorida(r)), (r) => details(r).country),
      byCity: groupCounts(pageviews.filter((r) => hasGeo(r) && !isFlorida(r)), (r) => details(r).city),
    },
    unknownGeo: {
      pageviews: pageviews.filter((r) => !hasGeo(r)).length,
      interactions: interactions.filter((r) => !hasGeo(r)).length,
    },
    byDay: days.map((date) => ({
      date,
      pageviews: pageviews.filter((r) => dayKey(r.at || r.createdAt) === date).length,
      interactions: interactions.filter((r) => dayKey(r.at || r.createdAt) === date).length,
    })),
    bySite: groupCounts(pageviews, (r) => details(r).host || r.source),
    topPages: groupCounts(pageviews, (r) => details(r).page),
    topSources: groupCounts(pageviews, (r) => details(r).utmSource),
    topReferrers: groupCounts(pageviews, (r) => details(r).referrer),
    interactionsByAction: groupCounts(interactions, (r) => details(r).action),
  };
}

/**
 * Read the last 28 days of traffic events from the durable feed
 * (Prisma platformEvent) when the database is connected; otherwise
 * fall back to the in-memory event list from data/store.js.
 */
export async function buildTrafficSummary(prisma, storeEvents) {
  let rows = [];
  if (prisma) {
    const since = new Date(Date.now() - WINDOW_DAYS * DAY_MS);
    const dbRows = await prisma.platformEvent.findMany({
      where: {
        type: { in: ['traffic.pageview', 'traffic.interaction'] },
        createdAt: { gte: since },
      },
      orderBy: { createdAt: 'asc' },
      take: 50000,
    });
    rows = dbRows.map((r) => ({
      type: r.type,
      source: r.source ?? null,
      at: r.createdAt,
      details: r.details && typeof r.details === 'object' ? r.details : {},
    }));
  } else if (Array.isArray(storeEvents)) {
    rows = storeEvents.filter(
      (r) => r.type === 'traffic.pageview' || r.type === 'traffic.interaction',
    );
  }
  return summarizeTraffic(rows);
}
