// Top Speed Service OS — database seed.
//
// Creates the platform tenant (Top Speed Appliance LLC) with the SAME fixed
// UUID the in-memory skeleton used (PLATFORM_COMPANY_ID), plus the three
// demo provider companies and providers the dispatch matcher was tuned
// against. Idempotent: safe to re-run (upserts by id).
//
// Run:  DATABASE_URL=... node prisma/seed.mjs     (or: npm run db:seed)
import { PrismaClient } from '@prisma/client';
import {
  MARKETING_BRANDS,
  MARKETING_CITIES,
  MARKETING_SERVICES,
  MARKETING_SYMPTOMS,
} from '../src/data/marketingTaxonomy.js';
import { buildPhase2DraftPages } from '../src/data/phase2DraftPages.js';
import { GOOGLE_ACCOUNT_SEEDS } from '../src/data/googleAccounts.js';
import { MEDIA_CONTENT_SEEDS } from '../src/data/mediaOsSeed.js';
import { NETWORK_PARTNER_COMPANIES, NETWORK_PARTNER_PROVIDERS } from '../src/data/networkPartners.js';
import { GEOSEARCH_TERRITORY_DATA } from '../src/data/geosearchTerritoryData.js';
import { PARTNER_VENDOR_SUPPLIERS } from '../src/data/partsPartners.js';
import {
  LAUNCH_BATCH_KEY,
  dailyBatchKey,
  generateDailyBatch,
  generateLaunchBatch,
} from '../src/services/campaignFactory.js';
import {
  BASELINE_CYCLE_DUE,
  BASELINE_CYCLE_KEY,
  openCycle as openUpdateCycle,
  seedOsUpdatesRegistry,
} from '../src/services/osUpdates.js';

const prisma = new PrismaClient();

const PLATFORM_COMPANY_ID = '10000000-0000-4000-8000-000000000001';
const providerCompanies = {
  alpha: '20000000-0000-4000-8000-000000000001',
  beta: '20000000-0000-4000-8000-000000000002',
  gamma: '20000000-0000-4000-8000-000000000003',
};

const companies = [
  { id: PLATFORM_COMPANY_ID, name: 'Top Speed Appliance LLC', slug: 'top-speed-appliance', type: 'PLATFORM_OWNER', isPlatformOwner: true },
  { id: providerCompanies.alpha, name: 'Broward Rapid Refrigeration', slug: 'broward-rapid-refrigeration', type: 'NETWORK_BUSINESS' },
  { id: providerCompanies.beta, name: 'Plantation Home Appliance Pros', slug: 'plantation-home-appliance-pros', type: 'NETWORK_BUSINESS' },
  { id: providerCompanies.gamma, name: 'Top Speed Field Team', slug: 'top-speed-field-team', type: 'INDEPENDENT_PROVIDER' },
];

const providers = [
  {
    // Score reset (Ramone, 2026-11-16): every provider starts at zero.
    // No rating is seeded — rating stays null ("no rating yet") until
    // real reviews from real completed jobs earn one. The invented
    // 4.9 / 4.8 / 4.8 values these records carried were removed here
    // and zeroed on existing rows by migration
    // 20261116140000_score_reset_zero.
    id: '30000000-0000-4000-8000-000000000001',
    companyId: providerCompanies.alpha,
    businessName: 'Broward Rapid Refrigeration',
    type: 'NETWORK_BUSINESS',
    specialties: ['Refrigerator', 'Freezer / Ice Maker'],
    serviceCities: ['Sunrise', 'Plantation', 'Fort Lauderdale', 'Lauderhill', 'Tamarac', 'Davie'],
    rating: null,
    active: true,
  },
  {
    id: '30000000-0000-4000-8000-000000000002',
    companyId: providerCompanies.beta,
    businessName: 'Plantation Home Appliance Pros',
    type: 'NETWORK_BUSINESS',
    specialties: ['Washer', 'Dryer', 'Dishwasher'],
    serviceCities: ['Plantation', 'Sunrise', 'Davie', 'Coral Springs', 'Fort Lauderdale'],
    rating: null,
    active: true,
  },
  {
    id: '30000000-0000-4000-8000-000000000003',
    companyId: providerCompanies.gamma,
    businessName: 'Top Speed Field Team',
    companyCrew: true,
    type: 'INDEPENDENT_PROVIDER',
    specialties: ['Refrigerator', 'Washer', 'Dryer', 'Oven / Range', 'Dishwasher', 'Freezer / Ice Maker', 'Microwave', 'Garbage Disposal', 'Installation'],
    serviceCities: ['Lauderhill', 'Plantation', 'Sunrise', 'Tamarac', 'Fort Lauderdale', 'Lauderdale Lakes', 'North Lauderdale', 'Davie', 'Coral Springs', 'Pompano Beach', 'Oakland Park', 'Margate'],
    rating: null,
    active: true,
  },
];

for (const company of companies) {
  await prisma.company.upsert({ where: { id: company.id }, update: {}, create: company });
}
for (const provider of providers) {
  await prisma.provider.upsert({ where: { id: provider.id }, update: {}, create: provider });
}

// Vendor partner businesses (2026-11-14): Cleanout Vents, the network's
// dryer-vent-cleaning partner, registered in the same Company/Provider
// tables as the trio above. Create-only by id (empty update), and the
// API's boot hydrator runs the same ensure pass — see
// src/data/networkPartners.js for the full fact sheet. No vent-cleaning
// prices and no rating exist; neither is ever seeded.
for (const company of NETWORK_PARTNER_COMPANIES) {
  await prisma.company.upsert({ where: { id: company.id }, update: {}, create: company });
}
for (const provider of NETWORK_PARTNER_PROVIDERS) {
  await prisma.provider.upsert({ where: { id: provider.id }, update: {}, create: provider });
}

// Parts Supply OS partnership vendor distributors (2026-11-14):
// Appliance Plus Parts Supply, the first supplier record in Parts
// Supply OS, registered as a partner distributor. Create-only by id
// (empty update); the API's boot hydrator runs the same ensure pass —
// see src/data/partsPartners.js for the full fact sheet. No contact
// details exist for this vendor; none are seeded.
for (const supplier of PARTNER_VENDOR_SUPPLIERS) {
  await prisma.supplier.upsert({ where: { id: supplier.id }, update: {}, create: supplier });
}

// Top Speed Marketing OS taxonomy (blueprint §3). Idempotent: upsert by
// slug with an empty update, so Studio edits survive redeploys. The API's
// cold-start hydrator runs the same seed-if-missing pass.
const marketingTaxonomy = [
  ['marketingCity', MARKETING_CITIES.map((c, i) => ({ name: c.name, slug: c.slug, state: 'FL', serviceCovered: c.serviceCovered, sortOrder: i }))],
  ['marketingBrand', MARKETING_BRANDS.map((b, i) => ({ name: b.name, slug: b.slug, sortOrder: i }))],
  ['marketingService', MARKETING_SERVICES.map((s, i) => ({ name: s.name, slug: s.slug, partOfService: s.partOfService, sortOrder: i }))],
  ['marketingSymptom', MARKETING_SYMPTOMS.map((s, i) => ({ name: s.name, slug: s.slug, sortOrder: i }))],
];
for (const [model, rows] of marketingTaxonomy) {
  for (const row of rows) {
    await prisma[model].upsert({ where: { slug: row.slug }, update: {}, create: row });
  }
}

// Top Speed Marketing OS — Phase 2 draft landing pages (Fusion absorb,
// 2026-11-12). Create-only: a page is inserted the first time its
// canonicalUrl is seen and NEVER modified by reseeding afterwards, so
// Studio edits, reviews and status changes are safe. Every seeded page
// starts IN_REVIEW — the seed cannot publish — with a v1 PageVersion
// snapshot in the same shape the Studio writes (routes/marketingOs.js).
const citiesBySlug = new Map((await prisma.marketingCity.findMany()).map((c) => [c.slug, c]));
const servicesBySlug = new Map((await prisma.marketingService.findMany()).map((s) => [s.slug, s]));
let phase2Created = 0;
let phase2Skipped = 0;
for (const spec of buildPhase2DraftPages()) {
  const existing = await prisma.landingPage.findUnique({ where: { canonicalUrl: spec.canonicalUrl } });
  if (existing) continue;
  const city = spec.citySlug ? citiesBySlug.get(spec.citySlug) : null;
  const service = spec.serviceSlug ? servicesBySlug.get(spec.serviceSlug) : null;
  if ((spec.citySlug && !city) || (spec.serviceSlug && !service)) {
    phase2Skipped += 1;
    console.warn(`Phase 2 seed: skipping ${spec.canonicalUrl} — taxonomy record missing.`);
    continue;
  }
  const page = await prisma.landingPage.create({
    data: {
      type: spec.type,
      cityId: city ? city.id : null,
      brandId: null,
      serviceId: service ? service.id : null,
      slug: spec.slug,
      canonicalUrl: spec.canonicalUrl,
      title: spec.title,
      metaDescription: spec.metaDescription,
      status: 'IN_REVIEW',
      sections: spec.sections,
      createdBy: 'phase2-seed',
      updatedBy: 'phase2-seed',
    },
  });
  await prisma.pageVersion.create({
    data: {
      pageId: page.id,
      version: 1,
      snapshot: {
        type: page.type,
        cityId: page.cityId,
        brandId: null,
        serviceId: page.serviceId,
        slug: page.slug,
        canonicalUrl: page.canonicalUrl,
        title: page.title,
        metaDescription: page.metaDescription,
        status: page.status,
        sections: spec.sections,
      },
      note: 'Phase 2 draft — Fusion absorb (2026-11-12). Awaiting Studio review; not published.',
      createdBy: 'phase2-seed',
    },
  });
  phase2Created += 1;
}

// ─── Phase 2 draft correction: Coral Springs office wording ─────────────
// The Phase 2 drafts were first seeded (commit 35185f0) with the Coral
// Springs city page claiming the office is IN Coral Springs. The source
// text was corrected in commit e69e371 — the office is 6810 N State Rd 7,
// Suite 341, Coconut Creek, FL 33073 — but the create-only seed above never
// rewrites existing records, so the already-seeded draft still carries the
// old wording. This step repairs ONLY records that are still exactly the
// seed's own output:
//   - created by the phase2 seed (createdBy 'phase2-seed'),
//   - still unpublished drafts (status DRAFT/IN_REVIEW, publishedAt null),
//   - whose version history contains NO non-seed edit — a Studio save by a
//     human writes a PageVersion under another createdBy, and any record
//     with one is skipped ENTIRELY, even if the old strings remain, and
//   - whose field values still EXACTLY equal the pre-fix seeded strings
//     (full-value match per field; diverged content is never rewritten).
// Replacement values are read from the CURRENT buildPhase2DraftPages()
// source, and the correction itself is recorded as a new PageVersion.
// Idempotent: once corrected, the old strings no longer match, so re-runs
// change nothing.
const PHASE2_SEED_AUTHORS = ['phase2-seed', 'phase2-seed-correction'];
let phase2Corrected = 0;
{
  const csSpec = buildPhase2DraftPages().find((s) => s.citySlug === 'coral-springs');
  const csHero = csSpec ? csSpec.sections.find((s) => s.type === 'hero') : null;
  const csFaq = csSpec ? csSpec.sections.find((s) => s.type === 'faq') : null;
  // [pre-fix seeded string, current source string] — full-value pairs.
  const correctionPairs = csSpec
    ? [
        [
          'Appliance repair in Coral Springs, FL, from the locally based Top Speed Appliance team. Online booking, Service Setter confirmation, live tracking — $99 diagnostic credited toward your repair.',
          csSpec.metaDescription,
        ],
        [
          'Coral Springs is a master-planned city of family neighborhoods, and many of its homes are reaching the age where the original washer, dryer, and refrigerator all start asking for attention at once. Top Speed Appliance is based right here — our office is in Coral Springs — so local bookings get the full platform: online booking, a Service Setter confirmation call, and live job tracking.',
          csHero ? csHero.body : null,
        ],
        ['Are you actually based in Coral Springs?', csFaq ? csFaq.items[0].q : null],
        [
          'Yes. Top Speed Appliance LLC operates from Coconut Creek / Coral Springs, and Coral Springs is one of our twelve covered Broward service cities.',
          csFaq ? csFaq.items[0].a : null,
        ],
      ].filter(([, next]) => typeof next === 'string')
    : [];
  const correctionMap = new Map(correctionPairs);
  const applyCorrections = (value, state) => {
    if (typeof value === 'string') {
      const next = correctionMap.get(value);
      if (next !== undefined) {
        state.hits += 1;
        return next;
      }
      return value;
    }
    if (Array.isArray(value)) return value.map((v) => applyCorrections(v, state));
    if (value && typeof value === 'object') {
      const out = {};
      for (const [k, v] of Object.entries(value)) out[k] = applyCorrections(v, state);
      return out;
    }
    return value;
  };
  if (correctionMap.size) {
    const candidates = await prisma.landingPage.findMany({
      where: { createdBy: 'phase2-seed', status: { in: ['DRAFT', 'IN_REVIEW'] }, publishedAt: null },
      include: { versions: { select: { version: true, createdBy: true } } },
    });
    for (const page of candidates) {
      const hasNonSeedEdit = page.versions.some((v) => !PHASE2_SEED_AUTHORS.includes(v.createdBy));
      if (hasNonSeedEdit) continue;
      const state = { hits: 0 };
      const nextMeta = applyCorrections(page.metaDescription, state);
      const nextSections = applyCorrections(page.sections, state);
      if (!state.hits) continue;
      const nextVersion = Math.max(0, ...page.versions.map((v) => v.version)) + 1;
      await prisma.landingPage.update({
        where: { id: page.id },
        data: { metaDescription: nextMeta, sections: nextSections, updatedBy: 'phase2-seed-correction' },
      });
      await prisma.pageVersion.create({
        data: {
          pageId: page.id,
          version: nextVersion,
          snapshot: {
            type: page.type,
            cityId: page.cityId,
            brandId: page.brandId,
            serviceId: page.serviceId,
            slug: page.slug,
            canonicalUrl: page.canonicalUrl,
            title: page.title,
            metaDescription: nextMeta,
            status: page.status,
            sections: nextSections,
          },
          note: 'Seed correction (2026-11-12): Coral Springs office wording — the office is 6810 N State Rd 7, Suite 341, Coconut Creek, FL 33073 (source fix e69e371). Exact-match repair of an unedited phase2-seed draft.',
          createdBy: 'phase2-seed-correction',
        },
      });
      phase2Corrected += 1;
      console.log(`Phase 2 correction: updated office wording on ${page.canonicalUrl} (${state.hits} field(s) replaced).`);
    }
  }
}

// ─── Phase 3 publish: the seven remaining problem pages (2026-11-23) ────
// The 2026-11-13 tri-county problem-page batch defined 36 symptom pages
// in buildPhase2DraftPages(); 29 were published through the Studio the
// same day. These seven were seeded as drafts and never published, which
// left the live count at 124 against the platform's stated 131
// (COVERAGE_AFTER_RING2.pagesBefore in data/expansionCities.js, surfaced
// by the Ads OS platforms feed). Owner directive 2026-11-23 ("Do
// everything" — publish the missing pages, do not correct the claim
// down) closes the gap by publishing exactly these seven.
//
// Guards:
//   - ONLY the seven canonicalUrls listed here are ever touched.
//   - A record is published ONLY if it has never been published before:
//     status DRAFT or IN_REVIEW and publishedAt null, with a non-empty
//     title and sections. A page that WAS published and later taken
//     down (status UNPUBLISHED, or publishedAt set) is never touched,
//     and neither is an already-PUBLISHED record. The record's current
//     content is published as-is — this step never edits title, meta
//     or sections. (The first version of this step, 52a865d, also
//     required the record to still be the seed's own untouched draft;
//     the production records turned out to carry Studio-batch
//     authorship, so that requirement skipped all seven and was
//     dropped — the never-published test above is the guard that
//     matters, and the owner's 2026-11-23 directive is the publish
//     decision for exactly these seven URLs.)
//   - v3 (2026-11-23): the e4bc63e production build log showed all
//     seven records are in fact status IN_REVIEW with publishedAt
//     ALREADY SET — a review-state leftover, not a human takedown
//     (a takedown is UNPUBLISHED, still never touched above). v3
//     flips exactly that state to PUBLISHED, keeping the record's
//     original publishedAt, and records the flip as a phase3-publish
//     PageVersion. Every other guard is unchanged: DRAFT with
//     publishedAt set still skips, UNPUBLISHED still skips, empty
//     content still skips, no other URL is ever touched.
//   - If a record does not exist at all, it is created from the current
//     Phase 2 spec first (same create-only shape as the Phase 2 seed)
//     and then published in the same step.
//   - The publish is recorded as a PageVersion (createdBy
//     'phase3-publish') in the same snapshot shape the Studio writes.
// Idempotent: once PUBLISHED, later runs skip every record.
const PHASE3_PUBLISH_URLS = [
  'https://topspeedappliance.net/services/refrigerator-repair/leaking/',
  'https://topspeedappliance.net/services/refrigerator-repair/unusual-noises/',
  'https://topspeedappliance.net/services/refrigerator-repair/error-codes/',
  'https://topspeedappliance.net/services/washer-repair/leaking/',
  'https://topspeedappliance.net/services/washer-repair/unusual-noises/',
  'https://topspeedappliance.net/services/washer-repair/error-codes/',
  'https://topspeedappliance.net/services/dryer-repair/unusual-noises/',
];
let phase3Published = 0;
{
  const specsByUrl = new Map(buildPhase2DraftPages().map((s) => [s.canonicalUrl, s]));
  for (const url of PHASE3_PUBLISH_URLS) {
    const spec = specsByUrl.get(url);
    if (!spec) {
      console.warn(`Phase 3 publish: skipping ${url} — no Phase 2 spec defines it.`);
      continue;
    }
    let page = await prisma.landingPage.findUnique({
      where: { canonicalUrl: url },
      include: { versions: { select: { version: true, createdBy: true } } },
    });
    if (!page) {
      const service = spec.serviceSlug ? servicesBySlug.get(spec.serviceSlug) : null;
      if (spec.serviceSlug && !service) {
        console.warn(`Phase 3 publish: skipping ${url} — taxonomy record missing.`);
        continue;
      }
      page = await prisma.landingPage.create({
        data: {
          type: spec.type,
          cityId: null,
          brandId: null,
          serviceId: service ? service.id : null,
          slug: spec.slug,
          canonicalUrl: spec.canonicalUrl,
          title: spec.title,
          metaDescription: spec.metaDescription,
          status: 'IN_REVIEW',
          sections: spec.sections,
          createdBy: 'phase2-seed',
          updatedBy: 'phase2-seed',
        },
      });
      await prisma.pageVersion.create({
        data: {
          pageId: page.id,
          version: 1,
          snapshot: {
            type: page.type,
            cityId: page.cityId,
            brandId: null,
            serviceId: page.serviceId,
            slug: page.slug,
            canonicalUrl: page.canonicalUrl,
            title: page.title,
            metaDescription: page.metaDescription,
            status: page.status,
            sections: spec.sections,
          },
          note: 'Phase 3 publish (2026-11-23): record created by the seed from the Phase 2 spec — no Studio draft existed for this page.',
          createdBy: 'phase2-seed',
        },
      });
      page = { ...page, versions: [{ version: 1, createdBy: 'phase2-seed' }] };
    }
    if (page.status === 'PUBLISHED') continue;
    const hasContent =
      typeof page.title === 'string' &&
      page.title.trim().length > 0 &&
      Array.isArray(page.sections) &&
      page.sections.length > 0;
    const neverPublished =
      (page.status === 'DRAFT' || page.status === 'IN_REVIEW') &&
      !page.publishedAt &&
      hasContent;
    // v3: IN_REVIEW with publishedAt already set is the actual
    // production state of all seven (e4bc63e build log) — flip it,
    // keeping the original publishedAt.
    const stuckInReview =
      page.status === 'IN_REVIEW' && Boolean(page.publishedAt) && hasContent;
    if (!neverPublished && !stuckInReview) {
      console.log(`Phase 3 publish: skipping ${url} — record is neither a never-published draft nor a stuck IN_REVIEW record with content (status ${page.status}, publishedAt ${page.publishedAt ? 'set' : 'null'}).`);
      continue;
    }
    const nextVersion = Math.max(0, ...page.versions.map((v) => v.version)) + 1;
    await prisma.landingPage.update({
      where: { id: page.id },
      data: stuckInReview
        ? { status: 'PUBLISHED', updatedBy: 'phase3-publish' }
        : { status: 'PUBLISHED', publishedAt: new Date(), updatedBy: 'phase3-publish' },
    });
    await prisma.pageVersion.create({
      data: {
        pageId: page.id,
        version: nextVersion,
        snapshot: {
          type: page.type,
          cityId: page.cityId,
          brandId: page.brandId,
          serviceId: page.serviceId,
          slug: page.slug,
          canonicalUrl: page.canonicalUrl,
          title: page.title,
          metaDescription: page.metaDescription,
          status: 'PUBLISHED',
          sections: page.sections,
        },
        note: stuckInReview
          ? 'Published by seed Phase 3 v3 (2026-11-23): record was IN_REVIEW with publishedAt already set — status flipped to PUBLISHED, original publishedAt kept. One of the seven 2026-11-13 problem pages; owner directive 2026-11-23 makes the published count the stated 131.'
          : 'Published by seed Phase 3 (2026-11-23): one of the seven 2026-11-13 problem pages seeded as drafts and never published — owner directive 2026-11-23 makes the published count the stated 131.',
        createdBy: 'phase3-publish',
      },
    });
    phase3Published += 1;
    console.log(stuckInReview ? `Phase 3 publish: published ${url} (status flip from IN_REVIEW; publishedAt kept).` : `Phase 3 publish: published ${url}.`);
  }
}

// ─── Phase 4 phone correction: the public number on the published pages ──
// The 2026-11-13 page batches (the tri-county problem pages, the
// taxonomy service / installation pages and the city pages) were
// created carrying the
// private line 954-931-7997 in their CTA and FAQ copy — the CTA
// block's phone field, the "How do I book?" FAQ answer and the CTA
// body. The phone-swap waves fixed the SOURCES (phase2DraftPages.js
// now builds every one of those strings with 844-460-7038, the
// public platform number), but the create-only seed never rewrites
// existing records, so the published pages kept the private number.
// A live scan on 2026-11-23 found '954-931-7997' — that one format
// only — on all 59 published /services/ pages (169 occurrences) and
// all 65 published /service-areas/ city pages (136 occurrences).
//
// This step repairs ONLY the listed records and ONLY the phone
// string:
//   - the URL list is exactly the 59 published /services/ pages plus
//     the seven Phase 3 problem pages (same 2026-11-13 batch; the
//     Phase 3 step above publishes their stored content as-is, so
//     they are corrected here, in the same run, after it) plus the
//     65 published /service-areas/ city pages — 131 URLs in all,
//     the full published set (59 + 7 + 65);
//   - a record is written ONLY when its title, metaDescription or
//     sections still contain the old string, and the replacement is
//     a pure substring swap to '844-460-7038' — the exact format
//     the current source builds — so no other copy can change;
//   - the correction is recorded as a PageVersion (createdBy
//     'phase4-phone-correction') in the Studio snapshot shape,
//     like the Phase 2 correction.
// Idempotent: once corrected, the old string no longer matches, so
// re-runs change nothing. (The 65 city pages were added to this list
// on 2026-11-23: the owner's full live scan showed every one of them
// carries the same string in the same CTA/FAQ pattern, so the
// correction covers the entire published set in a single run.)
const PHASE4_PHONE_URLS = [
  'https://topspeedappliance.net/services/appliance-installation/',
  'https://topspeedappliance.net/services/commercial-appliance-installation/',
  'https://topspeedappliance.net/services/commercial-appliance-repair/',
  'https://topspeedappliance.net/services/commercial-cooking-equipment-installation/',
  'https://topspeedappliance.net/services/commercial-cooking-equipment-repair/',
  'https://topspeedappliance.net/services/commercial-cooking-equipment-repair/error-codes/',
  'https://topspeedappliance.net/services/commercial-cooking-equipment-repair/not-heating/',
  'https://topspeedappliance.net/services/commercial-dishwashing-installation/',
  'https://topspeedappliance.net/services/commercial-dishwashing-repair/',
  'https://topspeedappliance.net/services/commercial-dishwashing-repair/leaking/',
  'https://topspeedappliance.net/services/commercial-dishwashing-repair/not-draining/',
  'https://topspeedappliance.net/services/commercial-laundry-installation/',
  'https://topspeedappliance.net/services/commercial-laundry-repair/',
  'https://topspeedappliance.net/services/commercial-laundry-repair/not-draining/',
  'https://topspeedappliance.net/services/commercial-laundry-repair/not-heating/',
  'https://topspeedappliance.net/services/commercial-refrigeration-installation/',
  'https://topspeedappliance.net/services/commercial-refrigeration-repair/',
  'https://topspeedappliance.net/services/commercial-refrigeration-repair/leaking/',
  'https://topspeedappliance.net/services/commercial-refrigeration-repair/not-cooling/',
  'https://topspeedappliance.net/services/commercial-trash-and-beverage-equipment-installation/',
  'https://topspeedappliance.net/services/commercial-trash-beverage-equipment-repair/',
  'https://topspeedappliance.net/services/commercial-trash-beverage-equipment-repair/leaking/',
  'https://topspeedappliance.net/services/commercial-trash-beverage-equipment-repair/not-cooling/',
  'https://topspeedappliance.net/services/cooktop-installation/',
  'https://topspeedappliance.net/services/dishwasher-installation/',
  'https://topspeedappliance.net/services/dishwasher-repair/',
  'https://topspeedappliance.net/services/dishwasher-repair/error-codes/',
  'https://topspeedappliance.net/services/dishwasher-repair/leaking/',
  'https://topspeedappliance.net/services/dishwasher-repair/not-draining/',
  'https://topspeedappliance.net/services/dishwasher-repair/unusual-noises/',
  'https://topspeedappliance.net/services/dryer-installation/',
  'https://topspeedappliance.net/services/dryer-repair/',
  'https://topspeedappliance.net/services/dryer-repair/error-codes/',
  'https://topspeedappliance.net/services/dryer-repair/not-heating/',
  'https://topspeedappliance.net/services/freezer-ice-maker-installation/',
  'https://topspeedappliance.net/services/freezer-ice-maker-repair/',
  'https://topspeedappliance.net/services/freezer-ice-maker-repair/leaking/',
  'https://topspeedappliance.net/services/freezer-ice-maker-repair/no-ice/',
  'https://topspeedappliance.net/services/freezer-ice-maker-repair/not-cooling/',
  'https://topspeedappliance.net/services/garbage-disposal-installation/',
  'https://topspeedappliance.net/services/garbage-disposal-repair/',
  'https://topspeedappliance.net/services/garbage-disposal-repair/leaking/',
  'https://topspeedappliance.net/services/garbage-disposal-repair/not-draining/',
  'https://topspeedappliance.net/services/garbage-disposal-repair/unusual-noises/',
  'https://topspeedappliance.net/services/microwave-installation/',
  'https://topspeedappliance.net/services/microwave-repair/',
  'https://topspeedappliance.net/services/microwave-repair/error-codes/',
  'https://topspeedappliance.net/services/microwave-repair/not-heating/',
  'https://topspeedappliance.net/services/microwave-repair/unusual-noises/',
  'https://topspeedappliance.net/services/oven-range-installation/',
  'https://topspeedappliance.net/services/oven-range-repair/',
  'https://topspeedappliance.net/services/oven-range-repair/error-codes/',
  'https://topspeedappliance.net/services/oven-range-repair/not-heating/',
  'https://topspeedappliance.net/services/refrigerator-installation/',
  'https://topspeedappliance.net/services/refrigerator-repair/',
  'https://topspeedappliance.net/services/refrigerator-repair/not-cooling/',
  'https://topspeedappliance.net/services/washer-installation/',
  'https://topspeedappliance.net/services/washer-repair/',
  'https://topspeedappliance.net/services/washer-repair/not-draining/',
  'https://topspeedappliance.net/services/refrigerator-repair/leaking/',
  'https://topspeedappliance.net/services/refrigerator-repair/unusual-noises/',
  'https://topspeedappliance.net/services/refrigerator-repair/error-codes/',
  'https://topspeedappliance.net/services/washer-repair/leaking/',
  'https://topspeedappliance.net/services/washer-repair/unusual-noises/',
  'https://topspeedappliance.net/services/washer-repair/error-codes/',
  'https://topspeedappliance.net/services/dryer-repair/unusual-noises/',
  // — the 65 published city (service-area) pages:
  'https://topspeedappliance.net/service-areas/fort-lauderdale/',
  'https://topspeedappliance.net/service-areas/coral-springs/',
  'https://topspeedappliance.net/service-areas/plantation/',
  'https://topspeedappliance.net/service-areas/sunrise/',
  'https://topspeedappliance.net/service-areas/lauderhill/',
  'https://topspeedappliance.net/service-areas/lauderdale-lakes/',
  'https://topspeedappliance.net/service-areas/north-lauderdale/',
  'https://topspeedappliance.net/service-areas/tamarac/',
  'https://topspeedappliance.net/service-areas/davie/',
  'https://topspeedappliance.net/service-areas/pompano-beach/',
  'https://topspeedappliance.net/service-areas/oakland-park/',
  'https://topspeedappliance.net/service-areas/margate/',
  'https://topspeedappliance.net/service-areas/hollywood/',
  'https://topspeedappliance.net/service-areas/pembroke-pines/',
  'https://topspeedappliance.net/service-areas/miramar/',
  'https://topspeedappliance.net/service-areas/deerfield-beach/',
  'https://topspeedappliance.net/service-areas/coconut-creek/',
  'https://topspeedappliance.net/service-areas/dania-beach/',
  'https://topspeedappliance.net/service-areas/cooper-city/',
  'https://topspeedappliance.net/service-areas/weston/',
  'https://topspeedappliance.net/service-areas/parkland/',
  'https://topspeedappliance.net/service-areas/hallandale-beach/',
  'https://topspeedappliance.net/service-areas/wilton-manors/',
  'https://topspeedappliance.net/service-areas/lighthouse-point/',
  'https://topspeedappliance.net/service-areas/lauderdale-by-the-sea/',
  'https://topspeedappliance.net/service-areas/southwest-ranches/',
  'https://topspeedappliance.net/service-areas/west-park/',
  'https://topspeedappliance.net/service-areas/pembroke-park/',
  'https://topspeedappliance.net/service-areas/hillsboro-beach/',
  'https://topspeedappliance.net/service-areas/sea-ranch-lakes/',
  'https://topspeedappliance.net/service-areas/lazy-lake/',
  'https://topspeedappliance.net/service-areas/west-palm-beach/',
  'https://topspeedappliance.net/service-areas/boca-raton/',
  'https://topspeedappliance.net/service-areas/boynton-beach/',
  'https://topspeedappliance.net/service-areas/delray-beach/',
  'https://topspeedappliance.net/service-areas/wellington/',
  'https://topspeedappliance.net/service-areas/jupiter/',
  'https://topspeedappliance.net/service-areas/palm-beach-gardens/',
  'https://topspeedappliance.net/service-areas/lake-worth-beach/',
  'https://topspeedappliance.net/service-areas/riviera-beach/',
  'https://topspeedappliance.net/service-areas/greenacres/',
  'https://topspeedappliance.net/service-areas/royal-palm-beach/',
  'https://topspeedappliance.net/service-areas/palm-beach/',
  'https://topspeedappliance.net/service-areas/belle-glade/',
  'https://topspeedappliance.net/service-areas/palm-springs/',
  'https://topspeedappliance.net/service-areas/north-palm-beach/',
  'https://topspeedappliance.net/service-areas/lake-park/',
  'https://topspeedappliance.net/service-areas/miami/',
  'https://topspeedappliance.net/service-areas/hialeah/',
  'https://topspeedappliance.net/service-areas/miami-gardens/',
  'https://topspeedappliance.net/service-areas/miami-beach/',
  'https://topspeedappliance.net/service-areas/north-miami/',
  'https://topspeedappliance.net/service-areas/homestead/',
  'https://topspeedappliance.net/service-areas/doral/',
  'https://topspeedappliance.net/service-areas/coral-gables/',
  'https://topspeedappliance.net/service-areas/aventura/',
  'https://topspeedappliance.net/service-areas/cutler-bay/',
  'https://topspeedappliance.net/service-areas/hialeah-gardens/',
  'https://topspeedappliance.net/service-areas/sunny-isles-beach/',
  'https://topspeedappliance.net/service-areas/north-miami-beach/',
  'https://topspeedappliance.net/service-areas/sweetwater/',
  'https://topspeedappliance.net/service-areas/florida-city/',
  'https://topspeedappliance.net/service-areas/key-biscayne/',
  'https://topspeedappliance.net/service-areas/surfside/',
  'https://topspeedappliance.net/service-areas/bal-harbour/',
];
const PHASE4_OLD_PHONE = '954-931-7997';
const PHASE4_NEW_PHONE = '844-460-7038';
let phase4Corrected = 0;
{
  const swapPhone = (value, state) => {
    if (typeof value === 'string') {
      const parts = value.split(PHASE4_OLD_PHONE);
      if (parts.length > 1) {
        state.hits += parts.length - 1;
        return parts.join(PHASE4_NEW_PHONE);
      }
      return value;
    }
    if (Array.isArray(value)) return value.map((v) => swapPhone(v, state));
    if (value && typeof value === 'object') {
      const out = {};
      for (const [k, v] of Object.entries(value)) out[k] = swapPhone(v, state);
      return out;
    }
    return value;
  };
  for (const url of PHASE4_PHONE_URLS) {
    const page = await prisma.landingPage.findUnique({
      where: { canonicalUrl: url },
      include: { versions: { select: { version: true } } },
    });
    if (!page) {
      console.log(`Phase 4 phone correction: skipping ${url} — no record exists.`);
      continue;
    }
    const state = { hits: 0 };
    const nextTitle = swapPhone(page.title, state);
    const nextMeta = swapPhone(page.metaDescription, state);
    const nextSections = swapPhone(page.sections, state);
    if (!state.hits) continue;
    const nextVersion = Math.max(0, ...page.versions.map((v) => v.version)) + 1;
    await prisma.landingPage.update({
      where: { id: page.id },
      data: { title: nextTitle, metaDescription: nextMeta, sections: nextSections, updatedBy: 'phase4-phone-correction' },
    });
    await prisma.pageVersion.create({
      data: {
        pageId: page.id,
        version: nextVersion,
        snapshot: {
          type: page.type,
          cityId: page.cityId,
          brandId: page.brandId,
          serviceId: page.serviceId,
          slug: page.slug,
          canonicalUrl: page.canonicalUrl,
          title: nextTitle,
          metaDescription: nextMeta,
          status: page.status,
          sections: nextSections,
        },
        note: 'Seed correction (2026-11-23): public phone number — CTA/FAQ copy carried the private line 954-931-7997; replaced with the public platform number 844-460-7038 (the format the current Phase 2 source builds). Phone-string replacement only; no other copy changed.',
        createdBy: 'phase4-phone-correction',
      },
    });
    phase4Corrected += 1;
    console.log(`Phase 4 phone correction: replaced ${state.hits} phone occurrence(s) on ${url}.`);
  }
}

// Top Speed Media OS — Phase 1 content library (2026-11-14).
// Create-only by slug, exactly like the Phase 2 pages above: a record
// is inserted the first time its slug is seen and NEVER modified by
// reseeding afterwards, so console edits, reviews and status changes
// are safe. Seeded statuses are the records' true starting states:
// Flywheel Ad 01 is genuinely posted on Facebook (PUBLISHED, with the
// real post URL); the other 24 ads and all 29 Training Academy modules
// are unpublished drafts.
let mediaCreated = 0;
for (const seed of MEDIA_CONTENT_SEEDS) {
  const existing = await prisma.mediaContent.findUnique({ where: { slug: seed.slug } });
  if (existing) continue;
  await prisma.mediaContent.create({
    data: {
      slug: seed.slug,
      type: seed.type,
      division: seed.division,
      title: seed.title,
      description: seed.description,
      assetUrl: seed.assetUrl,
      thumbnailUrl: seed.thumbnailUrl,
      durationSec: seed.durationSec,
      transcript: seed.transcript,
      destinationUrl: seed.destinationUrl,
      status: seed.status,
      publishAt: seed.publishAt ? new Date(seed.publishAt) : null,
      publishedAt: seed.publishedAt ? new Date(seed.publishedAt) : null,
      tags: seed.tags,
      createdBy: 'media-os-seed',
      updatedBy: 'media-os-seed',
    },
  });
  mediaCreated += 1;
}

// Multi-account Google manager registry (2026-11-13): the REAL Google
// accounts in the structure. Idempotent BY EMAIL and create-only
// (update: {}) — a redeploy must never overwrite edits the owner made
// in the registry, and statuses never auto-flip here.
for (const seed of GOOGLE_ACCOUNT_SEEDS) {
  await prisma.googleAccountLink.upsert({ where: { email: seed.email }, update: {}, create: seed });
}

// ─── Phase 5: the Campaign Engine registry (2026-11-23) ──────────
// The perpetual campaign factory's launch batch + today's daily
// batch, generated by the SAME pure factory the API service runs
// (src/services/campaignFactory.js), so the registry's contents
// are reproducible from code. Idempotent twice over: a batch row
// exists per batchKey (a batch generates exactly once) and every
// campaignKey is unique. Records are born DRAFT / STAGED (send
// lanes); the day's social selection (up to 7) is also queued
// into the Facebook OS stream as born-DRAFT posts under the
// 'campaign-engine' series, deduped by (seriesKey, linkUrl) like
// the city-posts loader. Nothing here publishes, sends, enables,
// or funds anything.
async function seedCampaignBatch(batchKey, kind, records) {
  const existingBatch = await prisma.campaignBatch.findUnique({ where: { batchKey } });
  if (existingBatch) {
    console.log(`Campaign Engine: batch ${batchKey} already generated — skipping.`);
    return { created: 0, socialQueued: 0 };
  }
  let created = 0;
  const persisted = [];
  for (const record of records) {
    const existing = await prisma.campaignRecord.findUnique({
      where: { campaignKey: record.campaignKey },
      select: { id: true },
    });
    if (existing) { persisted.push({ ...record, id: existing.id }); continue; }
    const row = await prisma.campaignRecord.create({
      data: {
        campaignKey: record.campaignKey,
        batchKey: record.batchKey,
        name: record.name,
        division: record.division,
        surface: record.surface,
        audience: record.audience ?? null,
        audienceNote: record.audienceNote ?? null,
        angle: record.angle,
        subject: record.subject ?? null,
        copy: record.copy,
        creativeSpec: record.creativeSpec ?? undefined,
        landingUrl: record.landingUrl,
        sourceTag: record.sourceTag,
        status: record.status === 'STAGED' ? 'STAGED' : 'DRAFT',
        createdById: null,
      },
    });
    persisted.push({ ...record, id: row.id });
    created += 1;
  }
  let socialQueued = 0;
  for (const record of persisted) {
    if (socialQueued >= 7) break;
    if (record.surface !== 'SOCIAL_FB') continue;
    const existingPost = await prisma.facebookStreamPost.findFirst({
      where: { seriesKey: 'campaign-engine', linkUrl: record.landingBase },
    });
    if (existingPost) {
      await prisma.campaignRecord.update({
        where: { id: record.id },
        data: { linkedRef: existingPost.id },
      });
      continue;
    }
    const post = await prisma.facebookStreamPost.create({
      data: {
        seriesKey: 'campaign-engine',
        format: record.angle === 'CITY_SPOTLIGHT' ? 'CITY_SPOTLIGHT' : 'CUSTOM',
        title: record.name.slice(0, 120),
        copy: record.copy.slice(0, 1024),
        linkUrl: record.landingBase,
        status: 'DRAFT',
        statusNote: `Campaign Engine ${record.batchKey} · ${record.campaignKey} — queued by the factory; publish only through the lifecycle + owner approval.`,
      },
    });
    await prisma.campaignRecord.update({
      where: { id: record.id },
      data: { status: 'QUEUED', linkedRef: post.id },
    });
    socialQueued += 1;
  }
  await prisma.campaignBatch.create({
    data: { batchKey, kind, campaignCount: created, socialQueued },
  });
  console.log(`Campaign Engine: batch ${batchKey} generated — ${created} campaigns, ${socialQueued} social queued.`);
  return { created, socialQueued };
}

const campaignLaunch = await seedCampaignBatch(LAUNCH_BATCH_KEY, 'LAUNCH', generateLaunchBatch());
const todayKey = dailyBatchKey(new Date());
const campaignDaily = await seedCampaignBatch(todayKey, 'DAILY', generateDailyBatch(new Date()));
const campaignRecordCount = await prisma.campaignRecord.count();

// ─── Phase 6: the OS Systems Updating System registry (2026-11-23) ─
// Ramone's directive: a database registry of EVERY OS platform and
// the tech packs each platform runs, with a 6-month update cycle.
// The inventory + installed versions live in src/services/
// osUpdates.js (read from the repos' own package files — platforms
// whose versions could not be read carry no installed rows, never a
// guess). Registration runs through the service's own repo (the
// deploy build carries DATABASE_URL, like the migrate step before
// this seed), so the seed and the API share one write path.
// Idempotent twice over: every registration is an upsert by key,
// and the baseline cycle opens by its unique key exactly once.
// The seed does NOT call the npm registry: at baseline, latest
// versions are unknown, so the cycle's tasks are born as verify /
// pending tasks with toVersion null — Refresh fills them in later.
const osRegistry = await seedOsUpdatesRegistry();
const osBaseline = await openUpdateCycle(BASELINE_CYCLE_KEY, {
  openedAt: new Date(),
  dueAt: new Date(BASELINE_CYCLE_DUE),
  note: 'Baseline cycle opened by the deploy seed (Phase 6, 2026-11-23). Latest versions were unknown at seed time; run Refresh latest versions in the OS Systems — Updates console, then work the plan. Due 2027-05-23 — the semiannual cycle cadence.',
});
console.log(`OS Updates: registry seeded — ${osRegistry.divisions} divisions, ${osRegistry.platforms} platforms, ${osRegistry.packs} tech packs, ${osRegistry.installed} installed rows; baseline cycle ${BASELINE_CYCLE_KEY} ${osBaseline.alreadyOpen ? 'already open' : `opened with ${osBaseline.created} tasks`}.`);

// ─── Intelligence HQ: the fleet properties (PT-401 follow-through;
// Ramone approvals 2026-12-08 22:50 EST flagship + 22:59 EST fleet) ───
// The first registered Intelligence HQ property is the flagship site
// itself, under the package's own example ID; the 22:59 approval
// extends the same registration to every owned site. The deploy seed
// is the production write path (no staff session exists at build
// time) and each registration is an upsert by id, so re-deploys
// never duplicate one. Each origin is the EXACT origin that site's
// pages present (scheme + host, no path), determined from live
// evidence: apex↔www redirects and canonical links — Total Home,
// the .net, Cleanout Vents and Pepper Lists serve on www (their
// apexes redirect there); Repairs serves on the apex (its www
// redirects in); the Shop serves both but canonicalises to the apex,
// so the apex is registered and www shop visitors are not tracked
// until the shop canonicalises them. Public consent/event posts
// presenting any other origin are refused at ingestion.
const INTELLIGENCE_PROPERTIES = [
  { id: 'TS-WEB-001', name: 'Top Speed Service OS — Flagship', origin: 'https://topspeedserviceos.com' },
  { id: 'TS-WEB-002', name: 'Total Home Appliance Repair', origin: 'https://www.totalhomeappliance.com' },
  { id: 'TS-WEB-003', name: 'Top Speed Repairs', origin: 'https://topspeedrepairs.com' },
  { id: 'TS-WEB-004', name: 'Top Speed Appliance (.net)', origin: 'https://www.topspeedappliance.net' },
  { id: 'TS-WEB-005', name: 'Cleanout Vents', origin: 'https://www.cleanoutvents.com' },
  { id: 'TS-WEB-006', name: 'Top Speed Appliances — Shop', origin: 'https://topspeedappliances.com' },
  { id: 'TS-WEB-007', name: 'Pepper Lists', origin: 'https://www.pepperlists.com' },
];
for (const property of INTELLIGENCE_PROPERTIES) {
  await prisma.intelligenceProperty.upsert({
    where: { id: property.id },
    update: {},
    create: property,
  });
  console.log(`Intelligence HQ: property ${property.id} registered (${property.name}, ${property.origin}).`);
}

// ─── GeoSearch territories (PT-408; Ramone directive 2026-12-09
// 01:22 EST: "Open ZIP file and read file. Build all") ───
// The Codex 62 package seeds its 12 territories INACTIVE with no
// ZIPs and no boundaries (its own activation rule: verify coverage
// before activating). The deploy seed is the production write path,
// so the territories land the same way here: upsert by slug,
// create-only — a re-deploy never resets a territory staff have
// since configured. The city set is the LOCKED original-12 matcher
// list; the package's schema.sql carried Coconut Creek and
// Deerfield Beach instead of North Lauderdale and Davie (flagged in
// the PT-408 report, not silently adopted).
const GEOSEARCH_TERRITORIES = [
  { city: 'Lauderhill', slug: 'lauderhill' },
  { city: 'Lauderdale Lakes', slug: 'lauderdale-lakes' },
  { city: 'Fort Lauderdale', slug: 'fort-lauderdale' },
  { city: 'Plantation', slug: 'plantation' },
  { city: 'Sunrise', slug: 'sunrise' },
  { city: 'Tamarac', slug: 'tamarac' },
  { city: 'North Lauderdale', slug: 'north-lauderdale' },
  { city: 'Davie', slug: 'davie' },
  { city: 'Coral Springs', slug: 'coral-springs' },
  { city: 'Pompano Beach', slug: 'pompano-beach' },
  { city: 'Oakland Park', slug: 'oakland-park' },
  { city: 'Margate', slug: 'margate' },
];
for (const territory of GEOSEARCH_TERRITORIES) {
  await prisma.geoTerritory.upsert({
    where: { slug: territory.slug },
    update: {},
    create: { ...territory, zips: [], active: false, boundary: null },
  });
  console.log(`GeoSearch: territory ${territory.slug} seeded (inactive, unverified coverage).`);
}

// ─── GeoSearch activation (operationalization; Ramone directive
// 2026-12-09 01:40 EST: "make live what's not live yet") ───
// Ramone directed activation of all 12 locked territories. The
// city set is verified — every slug sits in the canonical 65-city
// registry (~/workspace/seo-tree/cities.json, checked 2026-12-09).
// ZIP lists and GeoJSON boundaries stay UNSET: no verified source
// for them exists yet, so ZIP and GPS search honestly return no
// coverage while city-name search works. One-time transition,
// guarded by a GeoMetric marker row — a territory staff later
// deactivate is never re-activated by a re-deploy.
{
  const activationMarker = await prisma.geoMetric.findFirst({
    where: { module: 'GeoSearch', metric: 'territories_activated_2026_12_09' },
  });
  if (!activationMarker) {
    const activated = await prisma.geoTerritory.updateMany({
      where: { slug: { in: GEOSEARCH_TERRITORIES.map((t) => t.slug) } },
      data: { active: true },
    });
    await prisma.geoMetric.create({
      data: { module: 'GeoSearch', metric: 'territories_activated_2026_12_09', value: activated.count },
    });
    console.log(`GeoSearch: ${activated.count} territories activated (Ramone directive 2026-12-09; city search live, ZIP/GPS unset — no verified data).`);
  }
}

// ─── GeoSearch ZIP lists + boundaries (PT-411 addendum; Ramone
// approval 2026-12-09 01:51 EST: "Approve Geo search zip codes",
// clearing gate ⑧ of the operationalization report) ───
// Data: U.S. Census Bureau TIGER/Line 2024 — Florida Places
// (tl_2024_12_place, city boundaries keyed by Census GEOID) and
// ZCTA5 (tl_2024_us_zcta520). A ZIP belongs to a territory when
// its ZCTA polygon shares a real areal overlap (> 1 m² in NAD83 /
// UTM 17N) with the city's Place polygon; boundary touches do not
// count. The computed lists + polygons live in
// src/data/geosearchTerritoryData.js (method + provenance in its
// header). One-time transition, guarded by a GeoMetric marker —
// ZIP/boundary edits staff make later are never overwritten by a
// re-deploy.
{
  const zipBoundaryMarker = await prisma.geoMetric.findFirst({
    where: { module: 'GeoSearch', metric: 'territories_zip_boundary_2026_12_09' },
  });
  if (!zipBoundaryMarker) {
    let loaded = 0;
    let zipTotal = 0;
    for (const [slug, data] of Object.entries(GEOSEARCH_TERRITORY_DATA)) {
      await prisma.geoTerritory.update({
        where: { slug },
        data: { zips: data.zips, boundary: data.boundary },
      });
      loaded += 1;
      zipTotal += data.zips.length;
    }
    await prisma.geoMetric.create({
      data: { module: 'GeoSearch', metric: 'territories_zip_boundary_2026_12_09', value: loaded },
    });
    console.log(`GeoSearch: ZIP lists + Census boundaries loaded for ${loaded} territories (${zipTotal} ZIP assignments; U.S. Census TIGER/Line 2024).`);
  }
}

// ─── FLY pilot activation (operationalization; Ramone directive
// 2026-12-09 01:40 EST) ───
// The PT-375 pilot campaign and the DEMO FlyWall placement are
// seeded by services/fly.js seedFlyDemo() on the first staff
// console load — a session that does not exist yet, so production
// may hold neither record. This block is the deploy-path
// equivalent: find-or-create both records with the same shapes
// seedFlyDemo writes, then walk the pilot through the system's
// own lifecycle in data, exactly as services/fly.js performs it
// (submit → owner decide stamps decidedAt → activation writes the
// RESERVE ledger entry; ledger-only, no payment rails). One-time:
// the transition runs only while the campaign is an undecided
// DRAFT, so a campaign staff later pause, reject or complete is
// never re-activated by a re-deploy. Serving stays non-billable
// with the Sponsored label and the creative carries no price; the
// proposed "$25 off" line stays in the notes, unapproved and
// unserved, exactly as PT-375 recorded it.
{
  const FLY_PILOT_TITLE = 'GET TOP SPEED — Top Speed Appliance';
  const flyRef = (prefix) => `${prefix}${Math.random().toString(36).slice(2, 8).toUpperCase().padEnd(6, '0')}`;
  let flyPlacement = await prisma.flyPlacement.findUnique({ where: { placementKey: 'flywall-demo' } });
  if (!flyPlacement) {
    flyPlacement = await prisma.flyPlacement.create({
      data: {
        flyRef: flyRef('PLC-'),
        name: 'FlyWall — console demo',
        surface: 'FlyOS console preview',
        format: 'card',
        placementKey: 'flywall-demo',
        status: 'DEMO',
      },
    });
    console.log('FLY: DEMO FlyWall placement created (flywall-demo).');
  }
  let flyPilot = await prisma.flyCampaign.findFirst({ where: { title: FLY_PILOT_TITLE } });
  if (!flyPilot && (await prisma.flyCampaign.count()) === 0) {
    flyPilot = await prisma.flyCampaign.create({
      data: {
        flyRef: flyRef('CMP-'),
        title: FLY_PILOT_TITLE,
        market: 'Lauderhill',
        target: 10000,
        budgetCents: 5000,
        cpmCents: 500,
        durationDays: 7,
        creative: {
          headline: 'GET TOP SPEED',
          advertiser: 'Top Speed Appliance',
          sizes: ['728x90', '300x250', '1080x1350', '1080x1920'],
          landing: '/book',
        },
        notes: 'Blueprint §05 pilot draft. PROPOSED creative line, NOT approved, do not serve: "$25 off eligible repair" (blueprint marks it subject to approval). No actual campaign launched.',
        status: 'DRAFT',
      },
    });
    console.log('FLY: pilot campaign created (DRAFT).');
  }
  if (flyPilot && flyPilot.status === 'DRAFT' && !flyPilot.decidedAt) {
    await prisma.flyCampaign.update({
      where: { id: flyPilot.id },
      data: { status: 'ACTIVE', decidedAt: new Date() },
    });
    const reserve = await prisma.flyLedgerEntry.findFirst({
      where: { campaignId: flyPilot.id, type: 'RESERVE' },
    });
    if (!reserve) {
      await prisma.flyLedgerEntry.create({
        data: {
          campaignId: flyPilot.id,
          type: 'RESERVE',
          amountCents: flyPilot.budgetCents,
          deliveredCount: flyPilot.delivered,
          note: `Budget reserved at activation for ${flyPilot.flyRef}. Ledger-only — no payment rails. Activated via deploy seed under Ramone's 2026-12-09 operationalization directive (owner decision recorded here because no staff session exists).`,
        },
      });
    }
    console.log('FLY: pilot campaign ACTIVE (non-billable owned-network serving, Sponsored label).');
  }
}

// ─── Publishing OS first content (P-93; Ramone approval 2026-12-08
// 23:28 EST, explicit option tap) ───
// PT-399 shipped the Publishing OS with zero production content by
// design (every channel feed serves []). This pack lands the first
// real records and STOPS AT DRAFT:
//   - one first-party Everywhere partner for Top Speed itself,
//     created APPROVED (this deploy seed is the production write
//     path for the pack — no staff session exists) and flagged
//     honestly: isDemo true, so the record is labelled wherever it
//     surfaces, and its review note states plainly that it is a
//     first-party Top Speed record, NOT a recruited partner;
//   - one Publishing channel owned by that partner;
//   - three syndication items in DRAFT, each with its v1
//     PublishingItemVersion snapshot in the exact shape
//     services/publishing.js writes. Nothing here submits,
//     reviews, permits or publishes an item — the state never
//     leaves 'draft', so every public feed keeps serving [].
// Item copy is sourced solely from already-approved public
// material: the Dec 6 Washer & Dryer Repair spotlight and the
// Dec 5 Refrigerator Repair post (both published on the Google
// Business Profile with Ramone's approval; the copy below is
// verbatim from the approved packs) and a summary of the ADOPTED
// Ad Share rate card (advertising-service prices, labelled as
// such — not repair pricing). No new claims, prices or ratings.
// Create-only by fixed id, the Phase 2 discipline: re-deploys
// never duplicate or rewrite these records, so console edits
// made later are safe.
const P93_IDS = {
  partner: '40000000-0000-4000-8000-000000000001',
  channel: '40000000-0000-4000-8000-000000000002',
  items: [
    '40000000-0000-4000-8000-000000000003',
    '40000000-0000-4000-8000-000000000004',
    '40000000-0000-4000-8000-000000000005',
  ],
  versions: [
    '40000000-0000-4000-8000-000000000006',
    '40000000-0000-4000-8000-000000000007',
    '40000000-0000-4000-8000-000000000008',
  ],
  channelEvent: '40000000-0000-4000-8000-000000000009',
  itemEvents: [
    '40000000-0000-4000-8000-000000000010',
    '40000000-0000-4000-8000-000000000011',
    '40000000-0000-4000-8000-000000000012',
  ],
  audits: [
    '40000000-0000-4000-8000-000000000013',
    '40000000-0000-4000-8000-000000000014',
  ],
};
let p93Created = 0;
{
  let p93Partner = await prisma.everywherePartner.findUnique({ where: { id: P93_IDS.partner } });
  if (!p93Partner) {
    // Partner code: the service's ADS-<vertical>-##### sequence
    // (services/everywhere.js nextPartnerCode), computed the same
    // way here so the seed can never collide with a staff-created
    // partner. Vertical PUB (a publisher — it owns the channel);
    // the program defaults from the vertical, as in the service.
    let partnerCode = null;
    const pubCount = await prisma.everywherePartner.count({ where: { vertical: 'PUB' } });
    for (let attempt = 0; attempt < 5 && !partnerCode; attempt += 1) {
      const candidate = `ADS-PUB-${String(pubCount + 1 + attempt).padStart(5, '0')}`;
      const taken = await prisma.everywherePartner.findUnique({ where: { partnerCode: candidate } });
      if (!taken) partnerCode = candidate;
    }
    // Source code (the PulseStreet identity): a fixed first-party
    // code in the repo's format, claimed only if no other partner
    // holds it.
    let sourceCode = null;
    for (const candidate of ['pub-topspeed', 'pub-topspeed1', 'pub-topspeed2']) {
      const taken = await prisma.everywherePartner.findUnique({ where: { sourceCode: candidate } });
      if (!taken) { sourceCode = candidate; break; }
    }
    if (!partnerCode || !sourceCode) {
      console.warn('Publishing OS (P-93): could not allocate a partner code / source code — skipping the first-content seed.');
    } else {
      p93Partner = await prisma.everywherePartner.create({
        data: {
          id: P93_IDS.partner,
          name: 'Top Speed Appliance — first-party',
          type: 'PUBLISHER',
          contactEmail: 'service@topspeedappliance.net',
          city: 'Coconut Creek',
          status: 'APPROVED',
          sourceCode,
          partnerCode,
          vertical: 'PUB',
          program: 'Publisher Connect',
          excludedCategories: { categories: [], partnerIds: [] },
          destinationPath: '/book',
          isDemo: true,
          reviewNote: 'First-party Top Speed record — created by the P-93 seed (Ramone approval 2026-12-08) so the Publishing OS has its first channel. This is Top Speed itself, NOT a recruited partner.',
        },
      });
      await prisma.everywhereAudit.create({
        data: { id: P93_IDS.audits[0], action: 'partner_created', targetType: 'partner', targetId: p93Partner.id },
      });
      await prisma.everywhereAudit.create({
        data: { id: P93_IDS.audits[1], action: 'partner_approved', targetType: 'partner', targetId: p93Partner.id },
      });
      p93Created += 1;
      console.log(`Publishing OS (P-93): first-party partner created (${partnerCode}, ${sourceCode}).`);
    }
  }
  if (p93Partner) {
    let p93Channel = await prisma.publishingChannel.findUnique({ where: { id: P93_IDS.channel } });
    if (!p93Channel) {
      p93Channel = await prisma.publishingChannel.create({
        data: {
          id: P93_IDS.channel,
          ownerPartnerId: p93Partner.id,
          name: 'Top Speed — Spotlights & Ad Share',
          category: 'top-speed',
          blockedCategories: [],
          active: true,
        },
      });
      await prisma.publishingEvent.create({
        data: { id: P93_IDS.channelEvent, action: 'channel', channelId: p93Channel.id },
      });
      p93Created += 1;
      console.log('Publishing OS (P-93): first channel created.');
    }
    // The starter's default window (services/publishing.js):
    // release now, expiry +7 days. Drafts never serve regardless;
    // the window only matters if Ramone later moves an item
    // forward, and his console flow owns that step.
    const p93Now = new Date();
    const p93Expiry = new Date(p93Now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const p93Items = [
      {
        title: 'Washer & Dryer Repair',
        category: 'washer-dryer-repair',
        sponsored: false,
        body: "Washer not spinning, leaking, or leaving clothes soaking — or a dryer that runs but won't heat? Top Speed Appliance repairs washers and dryers across Broward, Palm Beach & Miami-Dade — diagnosis first, with a written quote before any work. Book online in about a minute — Mon–Fri, 8am–7pm.",
      },
      {
        title: 'Refrigerator Repair',
        category: 'refrigerator-repair',
        sponsored: false,
        body: "Refrigerator not cooling, running constantly, or leaking? Don't let a fridge problem turn into spoiled food. Top Speed Appliance repairs refrigerators across Broward, Palm Beach & Miami-Dade — diagnosis first, with a written quote before any work. Book online in about a minute — Mon–Fri, 8am–7pm.",
      },
      {
        title: 'Ad Share — adopted advertising rate card',
        category: 'ad-share',
        sponsored: true,
        body: "Ad Share is the Top Speed Everywhere advertising network. The prices below are the ADOPTED rate card for advertising services sold to businesses — they are advertising-service prices, not repair prices, and the repair price book is unchanged. Monthly: Listing $19/mo · Sponsored profile $49/mo · City wall $49/mo · Geographic $99/mo · Video $149/mo · Multichannel $299/mo · Regional $999+/mo · White label $199+/mo. Outcomes: qualified leads $5–40 · confirmed bookings $10–50 · transactions 3–10%. Ad Share credits (adopted schedule): 100 credits per 1,000 standard impressions · 200 per 1,000 premium impressions · 50 per qualified referral · 250 per completed booking · 500 per approved publisher referral · 2 per verified video completion · 5 per qualified interaction. Redemption: 125 credits per 1,000 impressions. Credits are nontransferable promotional units, never cash.",
      },
    ];
    for (let i = 0; i < p93Items.length; i += 1) {
      const spec = p93Items[i];
      const existing = await prisma.publishingItem.findUnique({ where: { id: P93_IDS.items[i] } });
      if (existing) continue;
      const item = await prisma.publishingItem.create({
        data: {
          id: P93_IDS.items[i],
          ownerPartnerId: p93Partner.id,
          title: spec.title,
          body: spec.body,
          category: spec.category,
          sponsored: spec.sponsored,
          state: 'draft',
          releaseAt: p93Now,
          expiryAt: p93Expiry,
          version: 1,
        },
      });
      await prisma.publishingItemVersion.create({
        data: {
          id: P93_IDS.versions[i],
          itemId: item.id,
          version: 1,
          snapshot: {
            id: item.id,
            ownerPartnerId: item.ownerPartnerId,
            title: item.title,
            body: item.body,
            category: item.category,
            sponsored: item.sponsored,
            state: item.state,
            releaseAt: item.releaseAt.toISOString(),
            expiryAt: item.expiryAt.toISOString(),
            version: item.version,
          },
        },
      });
      await prisma.publishingEvent.create({
        data: { id: P93_IDS.itemEvents[i], action: 'create', itemId: item.id },
      });
      p93Created += 1;
      console.log(`Publishing OS (P-93): draft item created — ${item.title}.`);
    }
  }
}

// ─── Publishing OS operationalization (Ramone directive
// 2026-12-09 01:40 EST: "make live what's not live yet") ───
// Takes the three P-93 first-party items through the system's own
// pipeline in data — submit → admin review (approve) → permission
// request → permit — the same transitions services/publishing.js
// performs (the feed then serves approved × permitted ×
// in-window items on the channel). The deploy seed is the
// production write path (no staff session exists). At the single
// approval transition the starter window is re-opened (release
// now, expiry +30 days) so the published state is durable rather
// than dying with the drafts' original 7-day window. One-time
// discipline: once a 'review' event exists for an item this block
// never re-approves it, and once a 'permit' event exists it never
// re-permits — an item staff later edit (the system returns it to
// draft and resets its permissions) or a permit a channel owner
// later denies stays exactly as staff left it.
{
  const pubNow = new Date();
  const pubExpiry = new Date(pubNow.getTime() + 30 * 24 * 60 * 60 * 1000);
  for (const itemId of P93_IDS.items) {
    let item = await prisma.publishingItem.findUnique({ where: { id: itemId } });
    if (!item) continue;
    const priorReview = await prisma.publishingEvent.findFirst({ where: { itemId, action: 'review' } });
    if (!priorReview && item.state === 'draft') {
      item = await prisma.publishingItem.update({ where: { id: itemId }, data: { state: 'submitted' } });
      await prisma.publishingEvent.create({ data: { action: 'submit', itemId } });
      console.log(`Publishing OS: item submitted — ${item.title}.`);
    }
    if (!priorReview && item.state === 'submitted') {
      item = await prisma.publishingItem.update({
        where: { id: itemId },
        data: {
          state: 'approved',
          reviewNote: "Approved under Ramone's 2026-12-09 operationalization directive — first-party Top Speed content from the P-93 pack he approved 2026-12-08.",
          releaseAt: pubNow,
          expiryAt: pubExpiry,
        },
      });
      await prisma.publishingEvent.create({ data: { action: 'review', itemId } });
      console.log(`Publishing OS: item approved — ${item.title}.`);
    }
    if (item.state === 'approved') {
      let permission = await prisma.publishingPermission.findUnique({
        where: { itemId_channelId: { itemId, channelId: P93_IDS.channel } },
      });
      if (!permission) {
        permission = await prisma.publishingPermission.create({
          data: { itemId, channelId: P93_IDS.channel, approved: false },
        });
        await prisma.publishingEvent.create({ data: { action: 'request', itemId, channelId: P93_IDS.channel } });
      }
      const priorPermit = await prisma.publishingEvent.findFirst({
        where: { itemId, channelId: P93_IDS.channel, action: 'permit' },
      });
      if (!permission.approved && !priorPermit) {
        await prisma.publishingPermission.update({ where: { id: permission.id }, data: { approved: true } });
        await prisma.publishingEvent.create({ data: { action: 'permit', itemId, channelId: P93_IDS.channel } });
        console.log(`Publishing OS: channel permission granted — ${item.title}.`);
      }
    }
  }
}

// ─── Top Speed 360 Care (PT-424) DEMO seed ──────────────────────────
// Clearly-labelled DEMO records only — no customer PII. The account id
// below is a seed-only demo account; SpeedCare plan prices referenced
// by these records are PROPOSED (not adopted, not sellable; Florida
// Chapter 634 legal review required before selling). Health over the
// demo appliance computes from the two seeded observation scores
// (80 and 90 → 85), exactly the domain drill.
const CARE360_DEMO_ACCOUNT = '36000000-0000-4000-8000-000000000001';
const care360DemoRecords = [
  { id: '36000000-0000-4000-8000-000000000101', careRef: 'C36-DEMOAP', kind: 'appliances', title: 'DEMO — Refrigerator (seed record)', status: 'active', notes: 'Seed demonstration appliance. Not a customer record.', meta: { brand: 'DEMO', model: 'DEMO' } },
  { id: '36000000-0000-4000-8000-000000000102', careRef: 'C36-DEMO01', kind: 'observations', title: 'DEMO — Observation (seed)', status: 'completed', notes: 'Seed demonstration observation.', assetId: '36000000-0000-4000-8000-000000000101', meta: { score: 80, provenance: 'seed demonstration', confidence: 0.5, sensorVerified: false } },
  { id: '36000000-0000-4000-8000-000000000103', careRef: 'C36-DEMO02', kind: 'observations', title: 'DEMO — Observation (seed)', status: 'completed', notes: 'Seed demonstration observation.', assetId: '36000000-0000-4000-8000-000000000101', meta: { score: 90, provenance: 'seed demonstration', confidence: 0.5, sensorVerified: false } },
  { id: '36000000-0000-4000-8000-000000000104', careRef: 'C36-DEMOMB', kind: 'memberships', title: 'DEMO — SpeedCare 360 membership record (PROPOSED plan)', status: 'active', notes: 'Seed demonstration membership record. Records only — no subscription, no charge.', meta: { planId: '360', entryType: 'membership' } },
  { id: '36000000-0000-4000-8000-000000000105', careRef: 'C36-DEMOWA', kind: 'warranty', title: 'DEMO — Warranty record (seed)', status: 'active', notes: 'Seed demonstration warranty record.', assetId: '36000000-0000-4000-8000-000000000101', meta: {} },
  { id: '36000000-0000-4000-8000-000000000106', careRef: 'C36-DEMOBK', kind: 'bookings', title: 'DEMO — 360 Care booking record (not a Book OS booking)', status: 'requested', notes: 'Seed demonstration booking record for the state-machine drill. Book OS is the single booking authority; this record dispatches no one.', meta: {} },
];
for (const record of care360DemoRecords) {
  await prisma.care360Record.upsert({
    where: { id: record.id },
    update: {},
    create: { accountId: CARE360_DEMO_ACCOUNT, notes: '', meta: {}, isDemo: true, ...record },
  });
}
await prisma.care360CreditEntry.upsert({
  where: { idempotencyKey: 'seed-360care-demo-grant' },
  update: {},
  create: {
    id: '36000000-0000-4000-8000-000000000201',
    entryRef: 'CCR-DEMO01',
    accountId: CARE360_DEMO_ACCOUNT,
    type: 'grant',
    amountCents: 5000,
    idempotencyKey: 'seed-360care-demo-grant',
    note: 'DEMO — promotional credit grant (seed). Promotional units, never money.',
    expiresAt: new Date('2027-12-31T00:00:00.000Z'),
    isDemo: true,
  },
});
console.log('360 Care: DEMO seed records in place (6 records, 1 promotional credit grant).');

// ─── Top Speed Laundromat — Commercial Division DEMO seed (PT-426) ──
// DEMO data only — no customer PII anywhere. One demo location with a
// doorman + a driver, one PERMITTED demo station (publicly listed)
// and one UNPERMITTED demo station (never publicly listed — the pair
// proves the permission filter), one PAID demo delivery order (20 lb
// at the PROPOSED delivery price → 4500¢, the source quote drill) and
// one demo expense, so the division report reads orders 1 / collected
// 4500 / expenses 1000 for the demo location. Plus a small Laundry
// Pro record set (account, location, equipment, a 'new' work order,
// an invoice) so the Pro dashboard renders with real shapes.
const LAUNDRY_DEMO_LOCATION = '7a11d000-0000-4000-8000-000000000001';
await prisma.laundryLocation.upsert({
  where: { id: LAUNDRY_DEMO_LOCATION },
  update: {},
  create: {
    id: LAUNDRY_DEMO_LOCATION,
    name: 'DEMO — Laundromat Division pilot location (seed)',
    address: 'DEMO partner address — not a real location',
    partner: 'DEMO partner laundromat (seed)',
    isDemo: true,
  },
});
const laundryDemoStaff = [
  { id: '7a11d000-0000-4000-8000-000000000011', name: 'DEMO Doorman (seed)', role: 'doorman' },
  { id: '7a11d000-0000-4000-8000-000000000012', name: 'DEMO Driver (seed)', role: 'driver' },
];
for (const member of laundryDemoStaff) {
  await prisma.laundryStaff.upsert({
    where: { id: member.id },
    update: {},
    create: { ...member, locationId: LAUNDRY_DEMO_LOCATION, isDemo: true },
  });
}
const laundryDemoStations = [
  {
    id: '7a11d000-0000-4000-8000-000000000021',
    name: 'DEMO — Approved van station (seed)',
    address: 'DEMO station address',
    van: 'DEMO-VAN-01',
    permission: true,
  },
  {
    id: '7a11d000-0000-4000-8000-000000000022',
    name: 'DEMO — Unapproved van station (seed, never published)',
    address: 'DEMO station address',
    van: 'DEMO-VAN-02',
    permission: false,
  },
];
for (const station of laundryDemoStations) {
  await prisma.laundryStation.upsert({
    where: { id: station.id },
    update: {},
    create: {
      ...station,
      locationId: LAUNDRY_DEMO_LOCATION,
      starts: new Date('2027-01-01T16:00:00-05:00'),
      ends: new Date('2027-01-01T19:00:00-05:00'),
      isDemo: true,
    },
  });
}
const LAUNDRY_DEMO_ORDER = '7a11d000-0000-4000-8000-000000000031';
await prisma.laundryOrder.upsert({
  where: { id: LAUNDRY_DEMO_ORDER },
  update: {},
  create: {
    id: LAUNDRY_DEMO_ORDER,
    locationId: LAUNDRY_DEMO_LOCATION,
    customer: 'DEMO customer (seed)',
    phone: 'DEMO',
    address: 'At laundromat',
    mode: 'delivery',
    pounds: 20,
    rush: false,
    notes: 'Seed demonstration order. Not a customer order.',
    total: 4500,
    status: 'booked',
    paid: true,
    isDemo: true,
  },
});
await prisma.laundryOrderEvent.upsert({
  where: { id: '7a11d000-0000-4000-8000-000000000032' },
  update: {},
  create: { id: '7a11d000-0000-4000-8000-000000000032', orderId: LAUNDRY_DEMO_ORDER, status: 'booked' },
});
await prisma.laundryExpense.upsert({
  where: { id: '7a11d000-0000-4000-8000-000000000041' },
  update: {},
  create: {
    id: '7a11d000-0000-4000-8000-000000000041',
    locationId: LAUNDRY_DEMO_LOCATION,
    category: 'machine costs (DEMO seed)',
    cents: 1000,
    isDemo: true,
  },
});
const laundryProDemoRecords = [
  { id: '7a11d000-0000-4000-8000-000000000101', kind: 'accounts', data: { name: 'DEMO — Commercial laundry account (seed)' } },
  { id: '7a11d000-0000-4000-8000-000000000102', kind: 'locations', data: { name: 'DEMO — Client site (seed)', accountId: '7a11d000-0000-4000-8000-000000000101', address: 'DEMO site address' } },
  { id: '7a11d000-0000-4000-8000-000000000103', kind: 'equipment', data: { name: 'DEMO — Washer extractor (seed)', locationId: '7a11d000-0000-4000-8000-000000000102', brand: 'DEMO', model: 'DEMO', serial: 'DEMO-SERIAL', status: 'active' } },
  { id: '7a11d000-0000-4000-8000-000000000104', kind: 'workorders', data: { name: 'DEMO — Inspect demo washer (seed)', equipmentId: '7a11d000-0000-4000-8000-000000000103', status: 'new', priority: 'normal', assignee: 'DEMO', description: 'Seed demonstration work order.' } },
  { id: '7a11d000-0000-4000-8000-000000000105', kind: 'invoices', data: { name: 'DEMO — Invoice (seed, manual record)', accountId: '7a11d000-0000-4000-8000-000000000101', amountCents: 9900, status: 'open' } },
];
for (const record of laundryProDemoRecords) {
  await prisma.laundryProRecord.upsert({
    where: { id: record.id },
    update: {},
    create: { ...record, isDemo: true },
  });
}
console.log('Laundromat Division: DEMO seed in place (1 location, 2 staff, 2 stations, 1 paid demo order, 1 expense, 5 Pro records).');

// ─── BookPOS DEMO seed (PT-427) ─────────────────────────────────────
// DEMO data only — SYNTHETIC customers, no real customer PII. One
// demo partner (share 20 + commission 1000 recorded as DEMO
// provisioning values — provisioning examples, never defaults or an
// adopted rate), one demo kiosk device (the DEMO plaintext token is
// 'bookpos-demo-device-token', labelled DEMO here in the seed notes
// like PulseStreet's demo device; only its SHA-256 hash is stored),
// one future demo slot, one global + one merchant-scoped demo ad,
// two demo pipeline requests and one demo terminal record.
const BOOKPOS_DEMO_PARTNER = 'b9050000-0000-4000-8000-000000000001';
await prisma.bookPosPartner.upsert({
  where: { id: BOOKPOS_DEMO_PARTNER },
  update: {},
  create: {
    id: BOOKPOS_DEMO_PARTNER,
    name: 'DEMO — Pilot partner (seed)',
    sharePercent: 20,
    commissionCents: 1000,
    isDemo: true,
  },
});
await prisma.bookPosKioskDevice.upsert({
  where: { id: 'b9050000-0000-4000-8000-000000000002' },
  update: {},
  create: {
    id: 'b9050000-0000-4000-8000-000000000002',
    partnerId: BOOKPOS_DEMO_PARTNER,
    // SHA-256 of the DEMO plaintext token 'bookpos-demo-device-token'.
    tokenHash: '5da6a4bad3571ec331c33cac115616b731a5b48ae87272041f4fc25d1fc1339f',
    model: 'Telpo K20 (DEMO label — no hardware connected)',
    vendor: 'Telpo',
    active: true,
    isDemo: true,
  },
});
await prisma.bookPosSlot.upsert({
  where: { id: 'b9050000-0000-4000-8000-000000000003' },
  update: {},
  create: {
    id: 'b9050000-0000-4000-8000-000000000003',
    service: 'Refrigerator',
    zip: '33313',
    startsAt: new Date('2027-01-01T15:00:00.000Z'),
    capacity: 2,
    isDemo: true,
  },
});
const bookposDemoAds = [
  {
    id: 'b9050000-0000-4000-8000-000000000004',
    partnerId: null,
    headline: 'DEMO — Global ad (seed): Top Speed appliance repair',
  },
  {
    id: 'b9050000-0000-4000-8000-000000000005',
    partnerId: BOOKPOS_DEMO_PARTNER,
    headline: 'DEMO — Partner-scoped ad (seed)',
  },
];
for (const ad of bookposDemoAds) {
  await prisma.bookPosAd.upsert({
    where: { id: ad.id },
    update: {},
    create: {
      ...ad,
      startsAt: new Date('2026-01-01T00:00:00.000Z'),
      endsAt: new Date('2027-12-31T23:59:59.000Z'),
      approved: true,
      isDemo: true,
    },
  });
}
const bookposDemoRequests = [
  {
    id: 'bookpos-demo-request-1',
    data: {
      customer: 'DEMO Customer One (seed)',
      issue: 'Refrigerator not cooling (DEMO)',
      address: 'DEMO address — not a real customer',
      phone: '',
      source: 'seed',
      appliance: 'Refrigerator',
    },
  },
  {
    id: 'bookpos-demo-request-2',
    data: {
      customer: 'DEMO Customer Two (seed)',
      issue: 'Washer will not drain (DEMO)',
      address: 'DEMO address — not a real customer',
      phone: '',
      source: 'seed',
      appliance: 'Washer',
    },
  },
];
for (const request of bookposDemoRequests) {
  await prisma.bookPosRequest.upsert({
    where: { id: request.id },
    update: {},
    create: { ...request, status: 'new', ownerId: 'DEMO (seed)', isDemo: true },
  });
  await prisma.bookPosAudit.upsert({
    where: { id: `b9050000-0000-4000-8000-00000000001${request.id.endsWith('1') ? '1' : '2'}` },
    update: {},
    create: {
      id: `b9050000-0000-4000-8000-00000000001${request.id.endsWith('1') ? '1' : '2'}`,
      requestId: request.id,
      actorId: 'DEMO (seed)',
      action: 'created',
    },
  });
}
await prisma.bookPosTerminal.upsert({
  where: { id: 'bookpos-demo-terminal-1' },
  update: {},
  create: {
    id: 'bookpos-demo-terminal-1',
    label: 'DEMO — Field terminal (seed, informational registry)',
    role: 'connect',
    active: true,
    isDemo: true,
  },
});
console.log('BookPOS: DEMO seed in place (1 partner, 1 kiosk device, 1 slot, 2 ads, 2 pipeline requests, 1 terminal).');

// P-105 / PT-435 (Ramone approved 2026-12-10): record the serving
// windows on the two house campaigns already in production, matched
// by their fixed source tags. updateMany only — this never creates a
// campaign, never changes copy/prices/audience/status, and is a no-op
// on a fresh database where staff have not created them yet. Dates
// are UTC instants; endsAt is inclusive (23:59:59Z on the end date,
// the seed convention already used for BookPOS demo ads).
//  - Refrigerator Repair (flywheel-visual-ad-01): extended by Ramone
//    from 2026-11-30 to 2027-03-31.
//  - Fall Refrigerator Repair Push: end date recorded as-is
//    (2026-12-31); no extension. Superseded by P-158 below.
for (const windowUpdate of [
  { sourceTag: 'adstudio-refrigerator-repair-speedy-booking-launch', endsAt: new Date('2027-03-31T23:59:59.000Z') },
]) {
  const updated = await prisma.adCampaign.updateMany({
    where: { sourceTag: windowUpdate.sourceTag },
    data: { endsAt: windowUpdate.endsAt },
  });
  console.log(`P-105 serving window: ${windowUpdate.sourceTag} endsAt=${windowUpdate.endsAt.toISOString()} rows=${updated.count}`);
}

// P-158 / PT-557 (Ramone picked Option A replace, 2026-12-15): the
// Fall slot's creative is replaced in place — same campaign, same
// sourceTag, same CTA/destination/audience/status; headline/copy
// become the locked-facts January creative and endsAt moves to
// 2027-03-31 to match Refrigerator Repair. The linked Banner row
// (what /promotions and the display feed serve) is updated to match.
// updateMany/findFirst only — never creates a campaign or banner,
// no-op on a fresh database where staff have not created it yet.
{
  const p158Headline = 'Refrigerator Not Cooling? Book a $99 Diagnostic';
  const p158Copy = '$99 diagnostic credited toward your repair. Flat $210 labor, parts separate, 90-day parts & labor warranty. Mon–Fri 8am–7pm.';
  const p158EndsAt = new Date('2027-03-31T23:59:59.000Z');
  const p158Campaign = await prisma.adCampaign.findFirst({
    where: { sourceTag: 'adstudio-fall-refrigerator-repair-push-2' },
    select: { id: true, bannerId: true },
  });
  if (p158Campaign) {
    const updated = await prisma.adCampaign.updateMany({
      where: { sourceTag: 'adstudio-fall-refrigerator-repair-push-2' },
      data: { name: p158Headline, headline: p158Headline, copy: p158Copy, endsAt: p158EndsAt },
    });
    let bannerRows = 0;
    if (p158Campaign.bannerId) {
      const bannerUpdated = await prisma.banner.updateMany({
        where: { id: p158Campaign.bannerId },
        data: { headline: p158Headline, copy: p158Copy },
      });
      bannerRows = bannerUpdated.count;
    }
    console.log(`P-158 Option A replace: campaign rows=${updated.count} banner rows=${bannerRows} endsAt=${p158EndsAt.toISOString()}`);
  } else {
    console.log('P-158 Option A replace: campaign not present, no-op');
  }
}

const companyCount = await prisma.company.count();
const providerCount = await prisma.provider.count();
const marketingCityCount = await prisma.marketingCity.count();
const landingPageCount = await prisma.landingPage.count();
const googleAccountCount = await prisma.googleAccountLink.count();
const mediaContentCount = await prisma.mediaContent.count();
console.log(`Seed complete: ${companyCount} companies, ${providerCount} providers, ${marketingCityCount} marketing cities, ${landingPageCount} landing pages (${phase2Created} Phase 2 drafts created, ${phase2Skipped} skipped, ${phase2Corrected} Phase 2 drafts corrected, ${phase3Published} Phase 3 pages published, ${phase4Corrected} Phase 4 pages phone-corrected), ${googleAccountCount} Google account links, ${mediaContentCount} media content records (${mediaCreated} created), ${campaignRecordCount} campaign records (${campaignLaunch.created} launch + ${campaignDaily.created} daily created this run).`);
await prisma.$disconnect();
