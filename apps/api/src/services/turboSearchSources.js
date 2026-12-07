/**
 * Turbo AI Powered Search — Super Search federation
 * (Ramone directive 2026-11-28: "Create a super ai search that searches
 * everything from everywhere").
 *
 * One search across every Top Speed source that can honestly be
 * searched today:
 *   platform — services, symptoms, 65 cities, FAQs, key pages (LIVE)
 *   parts    — the genuine OEM parts catalog (LIVE, staff only)
 *   shop     — Sales OS ACTIVE products at topspeedappliances.com (LIVE)
 *   listings — Pepper Lists marketplace listings (LIVE since P-44,
 *              2026-12-07: read from the platform's own listing records —
 *              the same store the Pepper Lists site and feeds read; the
 *              dedicated-database flip stays an owner move and was never
 *              a read blocker, plDb() falls back to the main database)
 * Registered but NOT_CONNECTED, with the exact unblock named — never
 * faked, never silently empty:
 *   videos   — Overdrive TV (catalog lives in that app, not the Service OS)
 *   web      — the open web (runs on Perplexity when its key lands)
 *
 * Every live source fails soft: a source error returns no results from
 * that source and is reported in the response, never failing the whole
 * search.
 */
import { turboSearch } from './turboSearch.js';
import { providerStatus, webAnswer } from './turboSearchProviders.js';
import { localListings, localIntent } from './localListings.js';
import { listPublicListings, listingViewUrl } from './pepperListings.js';
import { salesProductsRepo } from '../db/salesOsRepo.js';
import { PRODUCT_CATEGORIES, SALES_CATEGORY_INFO } from './salesOs.js';

const SHOP_BASE = 'https://topspeedappliances.com';

export function turboSourceStatus() {
  const providers = providerStatus();
  const perplexity = providers.find((p) => p.id === 'perplexity');
  const openai = providers.find((p) => p.id === 'openai');
  const webLive = (openai && openai.status === 'CONNECTED') || (perplexity && perplexity.status === 'CONNECTED');
  return [
    { id: 'platform', name: 'Top Speed platform — services, symptoms, cities, FAQs, pages', status: 'LIVE' },
    { id: 'parts', name: 'Genuine OEM parts catalog (staff only)', status: 'LIVE' },
    { id: 'shop', name: 'Top Speed Appliances shop — used appliances for sale', status: 'LIVE' },
    {
      id: 'listings',
      name: 'Pepper Lists marketplace listings',
      status: 'LIVE',
      note: 'Live via the platform\u2019s own listing records (P-44, 2026-12-07) — the same store the Pepper Lists site and merchant feeds read, no data copy. The dedicated Pepper Lists database flip (PL_DATABASE_URL) remains an owner move; it changes where the records live, not whether search can read them.',
    },
    {
      id: 'videos',
      name: 'Overdrive TV video library',
      status: 'NOT_CONNECTED',
      note: 'The video catalog lives in the Overdrive TV app; it joins when that app exposes its search to the Service OS.',
    },
    {
      id: 'web',
      name: 'The open web — anything, anywhere',
      status: webLive ? 'LIVE' : 'NOT_CONNECTED',
      note: openai && openai.status === 'CONNECTED'
        ? 'Live via OpenAI web search: questions and searches beyond the Top Speed corpus get accurate, cited answers from the open web. Perplexity Sonar joins as a second web engine when its key lands.'
        : 'Activates when a web-capable AI key (OpenAI or Perplexity) is in the server environment.',
    },
  ];
}

// ---- Shop source (Sales OS ACTIVE products) -----------------------------------
let shopCache = { at: 0, products: null };
async function activeProducts() {
  if (shopCache.products && Date.now() - shopCache.at < 30000) return shopCache.products;
  const products = await salesProductsRepo.list({ status: 'ACTIVE', limit: 500 });
  shopCache = { at: Date.now(), products: Array.isArray(products) ? products : [] };
  return shopCache.products;
}

function money(cents) {
  const n = Number(cents || 0);
  return n > 0 ? `$${(n / 100).toFixed(2)}` : null;
}

export async function shopSearch(query, limit = 5) {
  const products = await activeProducts();
  const terms = String(query || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2);
  const scored = [];
  for (const product of products) {
    const haystack = [product.title, product.brand, product.model, product.category]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    let score = 0;
    for (const t of terms) if (haystack.includes(t)) score += 1;
    if (score > 0) scored.push({ product, score });
  }
  scored.sort((a, b) => b.score - a.score);
  const productResults = scored.slice(0, limit).map(({ product }) => {
    const price = money(product.priceCents);
    const grade = product.conditionGrade || product.grade || 'inspected and tested';
    return {
      id: `shop:${product.id}`,
      type: 'product',
      source: 'shop',
      title: product.title,
      snippet: `${product.title} — used appliance (${grade})${price ? `, ${price}` : ''} at Top Speed Appliances. Inspected and tested by Top Speed technicians; nationwide shipping is a flat $35.`,
      url: `${SHOP_BASE}/product.html?id=${encodeURIComponent(product.id)}`,
      score: 0,
    };
  });

  // Sales categories (Ramone directive, 2026-12-01): the appliance sales
  // categories themselves are searchable in Turbo Search, so a shopping
  // query lands on the shop category page even between inventory arrivals.
  const catResults = [];
  for (const key of PRODUCT_CATEGORIES) {
    if (key === 'OTHER') continue;
    const info = SALES_CATEGORY_INFO[key];
    if (!info) continue;
    const hay = (info.label + ' ' + info.words.join(' ')).toLowerCase();
    let score = 0;
    for (const term of terms) if (hay.includes(term)) score += 1;
    if (score > 0) catResults.push({ key, info, score });
  }
  catResults.sort((a, b) => b.score - a.score);
  const categoryDocs = catResults.slice(0, 2).map(({ key, info }) => ({
    id: `shop-category:${key}`,
    type: 'category',
    source: 'shop',
    title: `Used ${info.label} for Sale — Top Speed Appliances`,
    snippet: `Shop used ${info.label.toLowerCase()} at Top Speed Appliances — every unit inspected and tested by Top Speed technicians, with flat $35 nationwide shipping. Live inventory changes as units arrive — see what is on the floor today.`,
    url: `${SHOP_BASE}/category.html?c=${key}`,
    score: 0,
  }));
  return [...productResults, ...categoryDocs];
}

// ---- Listings source (Pepper Lists marketplace listings, P-44) -----------------
// Same records, no data copy: reads listPublicListings() — the exact
// store the Pepper Lists site, Speedy PL tools and merchant feeds read.
export function listingsSearch(query, limit = 5) {
  const listings = listPublicListings();
  const terms = String(query || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2);
  const scored = [];
  for (const listing of listings) {
    const haystack = [listing.title, listing.description, listing.category, listing.condition]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    let score = 0;
    for (const t of terms) if (haystack.includes(t)) score += 1;
    if (score > 0) scored.push({ listing, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map(({ listing }) => {
    const price = money(listing.priceCents);
    return {
      id: `listings:${listing.reference}`,
      type: 'listing',
      source: 'listings',
      title: listing.title,
      snippet: `${listing.title}${listing.condition ? ` — ${listing.condition}` : ''}${price ? `, ${price}` : ''} on Pepper Lists, Top Speed\u2019s marketplace.`,
      url: listingViewUrl(listing.reference),
      score: 0,
    };
  });
}

// ---- Super Search ---------------------------------------------------------------
export async function turboSuperSearch(query, opts = {}) {
  const limit = Math.min(Math.max(parseInt(opts.limit, 10) || 10, 1), 25);
  const sources = [];
  const platform = await turboSearch(query, { limit, staff: !!opts.staff, embedding: opts.embedding, audience: opts.audience });
  for (const r of platform.results) r.source = r.type === 'part' ? 'parts' : 'platform';
  sources.push({ id: 'platform', status: 'LIVE', returned: platform.results.filter((r) => r.source === 'platform').length });
  if (opts.staff) {
    sources.push({ id: 'parts', status: 'LIVE', returned: platform.results.filter((r) => r.source === 'parts').length });
  }

  let shopResults = [];
  try {
    shopResults = await shopSearch(query, 5);
    sources.push({ id: 'shop', status: 'LIVE', returned: shopResults.length });
  } catch (err) {
    sources.push({ id: 'shop', status: 'ERROR', returned: 0, error: 'shop source unavailable for this query' });
  }
  for (const s of turboSourceStatus()) {
    if (s.status === 'NOT_CONNECTED') sources.push({ id: s.id, status: 'NOT_CONNECTED', returned: 0 });
  }

  let listingsResults = [];
  try {
    listingsResults = listingsSearch(query, 5);
    sources.push({ id: 'listings', status: 'LIVE', returned: listingsResults.length });
  } catch (err) {
    sources.push({ id: 'listings', status: 'ERROR', returned: 0, error: 'listings source unavailable for this query' });
  }

  // Merge: platform ranking leads; matching shop products slot in right
  // after the first two platform results (real inventory beats prose
  // when a customer is clearly shopping).
  const merged = [...platform.results];
  shopResults.forEach((r, i) => {
    merged.splice(Math.min(2 + i * 2, merged.length), 0, r);
  });
  listingsResults.forEach((r, i) => {
    merged.splice(Math.min(4 + i * 2, merged.length), 0, r);
  });

  let webCardCount = 0;
  // Anything/anywhere (Ramone directive 2026-12-01): Turbo Search covers
  // ALL knowledge, not just the Top Speed corpus — the open web runs on
  // every super search and its pages ride along labeled as web results,
  // never blended in silently.
  {
    try {
      const web = await webAnswer(query);
      if (web && web.citations.length) {
        const cards = web.citations.slice(0, 3).map((c, i) => ({
          id: `web:${i}:${c.url}`,
          type: 'web',
          source: 'web',
          title: c.title,
          snippet: 'From the open web — Turbo searched beyond Top Speed for this one. Open the page to read more.',
          url: c.url,
          score: 0,
        }));
        // Slot web cards into the visible window (after the first few
        // platform results) instead of appending past the slice cutoff.
        webCardCount = cards.length;
        cards.forEach((card, i) => {
          merged.splice(Math.min(4 + i * 3, merged.length), 0, card);
        });
        sources.push({ id: 'web', status: 'LIVE', returned: cards.length });
      } else {
        sources.push({ id: 'web', status: 'LIVE', returned: 0 });
      }
    } catch (err) {
      sources.push({ id: 'web', status: 'ERROR', returned: 0, error: 'web source unavailable for this query' });
    }
  }
  // Local listings (Ramone directive 2026-12-01): near-me asks also get
  // Google-listing-style nearby businesses — Top Speed network pinned,
  // top 3 as recommendations, the rest paginated. A local failure never
  // breaks the search itself.
  let local = null;
  const hasCoords = Number.isFinite(parseFloat(opts.lat)) && Number.isFinite(parseFloat(opts.lng));
  if (localIntent(query) || hasCoords) {
    try {
      local = await localListings(query, opts);
      sources.push({ id: 'local', status: 'LIVE', returned: local ? local.total : 0 });
    } catch (err) {
      sources.push({ id: 'local', status: 'ERROR', returned: 0, error: 'local listings unavailable for this query' });
    }
  }

  return {
    query,
    mode: platform.mode,
    super: true,
    sources,
    count: merged.length,
    results: merged.slice(0, limit + shopResults.length + listingsResults.length + webCardCount),
    recommendations: platform.recommendations || [],
    local,
  };
}
