// ─── Pepper Lists — AI Catalog + Universal Turbo AI Search ────────────────
// Ramone directives 2026-12-03:
//  - Super advanced AI product catalog database by categories with
//    placeholder images (services/plCatalog.js + plCatalogImages.js).
//  - Super advanced search engine database by categories for ALL products,
//    businesses, services, information and more, with Turbo AI Search:
//    the Pepper Lists local index (catalog + real businesses + real
//    services + platform info + REAL seller listings first) plus the
//    Turbo AI online/information leg on the shared multi-engine backbone
//    (Claude, OpenAI, Google, Perplexity — services/turboSearch.js), whose
//    true per-engine status is reported, never dressed up.
//  - Search by location: ZIP or city, resolved from the query or params.
//
// Public read routes only — no auth gates in this router (it mounts at the
// shared /api/v1 prefix; see the scoped-auth rule in AGENTS.md).
import { Router } from 'express';
import { store } from '../data/store.js';
import { listPublicListings, listingPhotoUrl } from '../services/pepperListings.js';
import { searchLocal, catalogBrowse, categoryTree, resolveLocation } from '../services/plCatalog.js';
import * as PL_IMAGES from '../services/plCatalogImages.js';
import { turboAsk, turboStatus } from '../services/turboSearch.js';
import { logAiActivity } from '../services/aiSearchActivity.js';

const router = Router();

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((resolve) => setTimeout(() => resolve(null), ms)),
  ]);
}

// Photo count per listing reference, parsed from the connection record's
// "Media attached:" line (photo entries only — listings take photos only).
function photoCounts() {
  const map = new Map();
  for (const c of store.connections || []) {
    if (!c || c.type !== 'PEPPER_LISTS_SELL' || !c.reference) continue;
    const line = String(c.message || '').split('\n').find((l) => l.startsWith('Media attached:'));
    if (!line || line.includes('none')) { map.set(c.reference, 0); continue; }
    map.set(c.reference, (line.match(/photo \(/g) || []).length);
  }
  return map;
}

function listingView(listing, counts) {
  const hasPhoto = (counts.get(listing.reference) || 0) > 0;
  return {
    id: listing.reference,
    reference: listing.reference,
    title: listing.title,
    description: listing.description || null,
    price: listing.priceCents != null ? Math.round(listing.priceCents) / 100 : null,
    condition: listing.condition || null,
    category: listing.category || null,
    city: null,
    imageUrl: hasPhoto ? listingPhotoUrl(listing.reference, 0) : null,
    sellerName: null,
    verified: false,
    status: 'active',
    kind: 'listing',
  };
}

// GET /pepper-lists/listings — the public read the Pepper Lists app and
// site call. Real seller listings only; ?q= filters title/category.
router.get('/pepper-lists/listings', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const counts = photoCounts();
  let listings = listPublicListings();
  if (q) {
    listings = listings.filter((l) =>
      String(l.title || '').toLowerCase().includes(q) || String(l.category || '').toLowerCase().includes(q));
  }
  res.json({ listings: listings.map((l) => listingView(l, counts)) });
});

// GET /pepper-lists/catalog/categories — the category tree with counts.
router.get('/pepper-lists/catalog/categories', (req, res) => {
  res.json(categoryTree());
});

// GET /pepper-lists/catalog — browse/search the AI product catalog.
// Params: category, market, q, city, zip, limit.
router.get('/pepper-lists/catalog', (req, res) => {
  const items = catalogBrowse({
    category: req.query.category, market: req.query.market,
    q: req.query.q, city: req.query.city, zip: req.query.zip, limit: req.query.limit,
  });
  res.json({ items, count: items.length });
});

// GET /pepper-lists/catalog/img/:key.png — branded placeholder art per
// category (generated images embedded in plCatalogImages.js).
router.get('/pepper-lists/catalog/img/:key.png', (req, res) => {
  const key = 'IMG_' + String(req.params.key || '').toUpperCase().replace(/-/g, '_');
  const buf = PL_IMAGES[key] || PL_IMAGES.IMG_DEFAULT;
  if (!buf) return res.status(404).json({ error: 'Image not found' });
  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.send(buf);
});

// GET /pepper-lists/search — Turbo AI Search for Pepper Lists.
// Local leg: real listings first, then the categorized index (products,
// businesses, services, information). Online leg: the shared Turbo AI
// backbone answer (turboAsk) with the engines' true status attached.
// Params: q (required), type, category, market, city, zip, limit,
//         online=0 to skip the online leg.
router.get('/pepper-lists/search', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.status(400).json({ error: 'q is required' });
  const loc = resolveLocation({ q, city: req.query.city, zip: req.query.zip });
  const counts = photoCounts();
  const qTokens = q.toLowerCase();
  const listings = listPublicListings()
    .filter((l) => !req.query.q || String(l.title || '').toLowerCase().includes(qTokens) || String(l.category || '').toLowerCase().includes(qTokens))
    .map((l) => listingView(l, counts));
  const local = searchLocal(q, {
    type: req.query.type, category: req.query.category, market: req.query.market,
    city: req.query.city, zip: req.query.zip, limit: req.query.limit,
  });

  let online = null;
  if (String(req.query.online || '1') !== '0') {
    const status = turboStatus();
    try {
      const ask = await withTimeout(turboAsk(q, {}), 15000);
      online = {
        engine: 'Turbo AI Powered Search',
        providers: status.providers,
        answer: ask?.answer || null,
        provider: ask?.provider || null,
        citations: ask?.citations || ask?.sources || [],
        status: ask ? 'ok' : 'timeout',
      };
    } catch (err) {
      online = { engine: 'Turbo AI Powered Search', providers: status.providers, answer: null, status: 'unavailable', error: String(err?.message || err) };
    }
  }

  logAiActivity({ engine: 'turbo', kind: 'pl-search', query: q, source: 'pepper-lists', results: listings.length + local.results.length, location: loc?.city || null });
  res.json({
    query: q,
    location: loc,
    listings,
    local: local.results,
    online,
    counts: { listings: listings.length, local: local.results.length },
  });
});

export default router;
