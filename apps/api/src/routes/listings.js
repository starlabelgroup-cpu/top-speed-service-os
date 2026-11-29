/**
 * Live Service Listings — public routes (PT-228, Ramone directive
 * 2026-11-29; Live Search 3.0 blueprint §02/§07 target contracts on the
 * Service OS stack).
 *
 * Public:  GET /listings                 — the exchange index: every
 *                                           service listing, every
 *                                           bookable coverage city, and
 *                                           live public provider cards
 *          GET /listings/services/:slug  — one service listing + the
 *                                           cities it can be booked in
 *          GET /listings/cities/:slug    — one city listing + the
 *                                           services bookable there
 *          GET /listings/providers       — public provider cards read
 *                                           live from the Provider table
 *
 * Honesty rules: records come only from the real catalog
 * (services/listingsCatalog.js), the real matcher coverage
 * (config/serviceAreas.js) and the live Provider table. Ratings are
 * never published from a stored field — review aggregation is a
 * separate step, so no rating appears here yet. This router mounts at
 * the shared /api/v1 prefix, so NO router-wide middleware is applied;
 * every route here is intentionally public.
 */
import { Router } from 'express';
import { SERVICE_AREAS } from '../config/serviceAreas.js';
import {
  LISTINGS_META,
  PRICE_BOOK,
  SERVICE_CATALOG,
  serviceBySlug,
  citySlug,
  priceTermsFor,
} from '../services/listingsCatalog.js';
import { db } from '../db/client.js';

const router = Router();

function serviceCard(s) {
  return {
    id: 'service:' + s.slug,
    slug: s.slug,
    name: s.name,
    blurb: s.blurb,
    segment: s.segment,
    priceTerms: priceTermsFor(s.segment),
    url: LISTINGS_META.siteBase + '/listings/services/' + s.slug,
    bookingUrl: LISTINGS_META.bookingUrl,
  };
}

function cityCard(c) {
  return {
    slug: citySlug(c.city),
    city: c.city,
    state: 'FL',
    zips: c.zips,
    url: LISTINGS_META.siteBase + '/listings/cities/' + citySlug(c.city),
    bookingUrl: LISTINGS_META.bookingUrl,
  };
}

/**
 * Public provider cards from the live Provider table. Public-safe
 * projection only (business name, type, specialties, cities served).
 * Any database problem degrades to an empty list with an honest
 * source note — the exchange never 500s and never invents a provider.
 */
async function publicProviders() {
  try {
    const prisma = db();
    if (!prisma) return { providers: [], source: 'database-not-connected' };
    const rows = await prisma.provider.findMany({
      where: { active: true },
      select: {
        businessName: true,
        type: true,
        specialties: true,
        serviceCities: true,
        companyCrew: true,
      },
      orderBy: { businessName: 'asc' },
      take: 100,
    });
    return {
      providers: rows.map((p) => ({
        name: p.businessName,
        type: p.type,
        crew: p.companyCrew ? 'company' : 'network',
        specialties: Array.isArray(p.specialties) ? p.specialties : [],
        cities: Array.isArray(p.serviceCities) ? p.serviceCities : [],
      })),
      source: 'live-provider-table',
    };
  } catch {
    return { providers: [], source: 'provider-table-unavailable' };
  }
}

router.get('/listings', async (req, res) => {
  const { providers, source } = await publicProviders();
  res.json({
    ok: true,
    data: {
      meta: {
        ...LISTINGS_META,
        providersSource: source,
        counts: {
          services: SERVICE_CATALOG.length,
          cities: SERVICE_AREAS.length,
          providers: providers.length,
        },
      },
      priceBook: PRICE_BOOK,
      services: SERVICE_CATALOG.map(serviceCard),
      cities: SERVICE_AREAS.map(cityCard),
      providers,
    },
  });
});

router.get('/listings/services/:slug', (req, res) => {
  const s = serviceBySlug(req.params.slug);
  if (!s) return res.status(404).json({ ok: false, error: 'service-not-found' });
  res.json({
    ok: true,
    data: {
      ...serviceCard(s),
      hours: LISTINGS_META.hours,
      warranty: LISTINGS_META.warranty,
      phoneDisplay: LISTINGS_META.phoneDisplay,
      phoneHref: LISTINGS_META.phoneHref,
      cities: SERVICE_AREAS.map(cityCard),
    },
  });
});

router.get('/listings/cities/:slug', (req, res) => {
  const c = SERVICE_AREAS.find((x) => citySlug(x.city) === req.params.slug);
  if (!c) return res.status(404).json({ ok: false, error: 'city-not-found' });
  res.json({
    ok: true,
    data: {
      ...cityCard(c),
      hours: LISTINGS_META.hours,
      warranty: LISTINGS_META.warranty,
      phoneDisplay: LISTINGS_META.phoneDisplay,
      phoneHref: LISTINGS_META.phoneHref,
      services: SERVICE_CATALOG.map(serviceCard),
    },
  });
});

router.get('/listings/providers', async (req, res) => {
  const { providers, source } = await publicProviders();
  res.json({ ok: true, data: { providers, source } });
});

export default router;
