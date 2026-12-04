/**
 * Turbo AI Powered Search — document corpus (Ramone directive 2026-11-28:
 * "build it", "Call it turbo ai powered search", "Add it to all my
 * platforms", integrate with all AI platforms).
 *
 * Every document is built from the platform's own source data — the
 * Marketing OS taxonomy (services, symptoms), the service-area config
 * (cities), the genuine OEM parts catalog, and PLATFORM_CONSTANTS — plus
 * a small set of FAQ documents whose facts are the owner's locked
 * policies (hours, diagnostic terms, warranty, Cleanout Vents routing).
 * No invented facts, no prices for parts (real prices come from the
 * distributor at order time), no ratings or review counts.
 *
 * Each doc: { id, type, visibility ('public' | 'staff'), title, body,
 * url, keywords }. Embeddings for these docs live in
 * data/turboSearchVectors.js (generated offline; see services/
 * turboSearch.js). Retrieval merges vector similarity with keyword
 * scoring, so search still works when no AI provider key is present.
 */
import { MARKETING_SERVICES, MARKETING_SYMPTOMS, MARKETING_BRANDS } from './marketingTaxonomy.js';
import { PUBLISHED_CITIES, SERVICE_CITIES } from '../config/serviceAreas.js';
import { CATALOG_PARTS } from './partsCatalog.js';
import { PLATFORM_CONSTANTS } from '../config/platform.js';

const P = PLATFORM_CONSTANTS;
const NET = 'https://topspeedappliance.net';
const OS = 'https://topspeedserviceos.com';
const PHONE = P.phoneDisplay || '(844) 460-7038';

const docs = [];
const add = (doc) => docs.push(doc);

// ---- Services -------------------------------------------------------------
const SERVICE_BLURBS = {
  'refrigerator-repair': 'Refrigerator repair: not cooling, warm fridge, freezer cold but fridge warm, leaking water, ice buildup, loud noises, ice maker and water dispenser problems. All major brands serviced.',
  'washer-repair': 'Washing machine repair: not draining, not spinning, leaking, will not start, shaking, loud banging, error codes. Front-load and top-load washers.',
  'dryer-repair': 'Dryer repair: not heating, takes too long to dry, drum not tumbling, squealing or thumping noises, will not start. Electric and gas dryers.',
  'oven-range-repair': 'Oven and range repair: oven not heating, uneven baking, burner not lighting, cooktop problems, error codes, temperature off. Gas and electric.',
  'dishwasher-repair': 'Dishwasher repair: not draining, dishes still dirty, leaking, will not start, standing water, error codes.',
  'freezer-ice-maker-repair': 'Freezer and ice maker repair: no ice, slow ice production, freezer not cold enough, frost buildup, ice tastes bad, ice maker jammed.',
  'microwave-repair': 'Microwave repair: not heating, sparking, turntable not spinning, door latch problems, keypad not responding.',
  'garbage-disposal-repair': 'Garbage disposal repair: jammed, humming but not grinding, leaking, will not turn on, bad odors from the disposal.',
  'appliance-installation': 'Appliance installation: professional install of refrigerators, washers, dryers, dishwashers, ovens, ranges and microwaves, including hookups and leveling.',
  'commercial-appliance-repair': 'Commercial appliance repair for restaurants, property managers and businesses: commercial refrigerators, freezers, ovens and laundry. Priced by custom quote.',
  'cooktop-repair': 'Cooktop repair: burners not heating, cracked glass cooktop, ignition problems. Part of oven and range service.',
};
for (const svc of MARKETING_SERVICES) {
  const target = svc.partOfService || svc.slug;
  add({
    id: `service:${svc.slug}`,
    type: 'service',
    visibility: 'public',
    title: `${svc.name} Repair`.replace(' Repair Repair', ' Repair'),
    body: SERVICE_BLURBS[svc.slug] || `${svc.name} service by Top Speed Appliance.`,
    url: `${NET}/services/${target}/`,
    keywords: `${svc.name} repair service fix broken appliance`,
  });
}

// ---- Symptom guides ---------------------------------------------------------
const SYMPTOM_SERVICES = {
  'not-cooling': ['refrigerator-repair', 'freezer-ice-maker-repair'],
  'not-draining': ['washer-repair', 'dishwasher-repair'],
  'not-heating': ['dryer-repair', 'oven-range-repair'],
  'leaking': ['washer-repair', 'dishwasher-repair', 'refrigerator-repair'],
  'error-codes': ['washer-repair', 'dishwasher-repair', 'oven-range-repair', 'refrigerator-repair'],
  'unusual-noises': ['washer-repair', 'dryer-repair', 'refrigerator-repair'],
  'no-ice': ['freezer-ice-maker-repair', 'refrigerator-repair'],
};
for (const sym of MARKETING_SYMPTOMS) {
  for (const svcSlug of SYMPTOM_SERVICES[sym.slug] || []) {
    const svc = MARKETING_SERVICES.find((s) => s.slug === svcSlug);
    if (!svc) continue;
    add({
      id: `symptom:${svcSlug}:${sym.slug}`,
      type: 'symptom',
      visibility: 'public',
      title: `${svc.name} ${sym.name.toLowerCase()}`,
      body: `Is your ${svc.name.toLowerCase()} ${sym.name.toLowerCase()}? Common causes include worn or failed components that a technician confirms with an on-site diagnostic. Top Speed repairs this — book a diagnostic visit and the ${PHONE} team will get you scheduled. Only the technician's diagnostic confirms the actual cause on your appliance.`,
      url: `${NET}/services/${svcSlug}/${sym.slug}/`,
      keywords: `${svc.name} ${sym.name} problem trouble issue broken`,
    });
  }
}

// ---- Cities -----------------------------------------------------------------
const coreCities = new Set(SERVICE_CITIES.map((c) => c.toLowerCase()));
for (const city of PUBLISHED_CITIES) {
  add({
    id: `city:${city.slug}`,
    type: 'city',
    visibility: 'public',
    title: `Appliance Repair in ${city.name}`,
    body: `Top Speed Appliance provides appliance repair in ${city.name}, ${city.county} County — refrigerator, washer, dryer, oven, dishwasher, freezer, ice maker and microwave repair at your location.${coreCities.has(city.name.toLowerCase()) ? ' One of our core crew cities with regular technician coverage.' : ''} Book online or call ${PHONE}.`,
    url: `${NET}/service-areas/${city.slug}/`,
    keywords: `appliance repair ${city.name} near me local technician ${city.county}`,
  });
}

// ---- Company FAQs (owner-locked facts only) ---------------------------------
const FAQS = [
  ['hours', 'What are your hours?', `Top Speed Appliance is open Monday to Friday, 8:00 AM to 7:00 PM. Closed Saturday and Sunday. Call ${PHONE} or book online anytime.`, 'open hours when open close weekend saturday sunday hours of operation'],
  ['diagnostic', 'How much is the diagnostic fee?', 'The residential diagnostic is $99, collected at booking and credited toward the repair when you approve it. If you decline the repair, the $99 diagnostic is still due. Residential repair labor is a $210 flat rate; parts are separate.', 'cost price fee charge how much look at check visit service call estimate diagnostic fee cost to have someone look'],
  ['warranty', 'Do you offer a warranty?', 'Yes — repairs carry a 90-day parts and labor warranty.', 'warranty guarantee covered repair warranty 90 day'],
  ['booking', 'How do I book a repair?', `Book online at ${OS}/book, chat with Speedy AI on our site for questions and photo diagnosis, or call ${PHONE}. You pick a window inside our Monday–Friday 8 AM–7 PM hours.`, 'book booking schedule appointment make an appointment reserve visit'],
  ['service-area', 'Where do you provide service?', 'We are a service-area business serving 65 cities across Broward and the surrounding area — repairs happen at your location, at your home or business. There is no public walk-in address.', 'where located service area coverage areas serve come to my home address location'],
  ['commercial', 'Do you repair commercial appliances?', 'Yes — commercial appliance repair for restaurants and businesses, priced by custom quote. No work is done without an approved written quote.', 'commercial business restaurant office industrial quote'],
  ['property-managers', 'Do you work with property managers and HOAs?', 'Yes — property managers get per-unit pricing ($45 service call and $185 labor per unit) and portfolio handling through our property manager program.', 'property manager property management hoa landlord rental units portfolio pricing per unit'],
  ['parts', 'Do you sell or install genuine parts?', 'We install genuine OEM parts. Part prices come from the distributor at order time, so we never quote a part price before confirming it — fitment is always verified by model number.', 'parts genuine oem original manufacturer replacement parts install'],
  ['brands', 'What brands do you service?', `We service all major appliance brands, including ${MARKETING_BRANDS.slice(0, 8).map((b) => b.name).join(', ')} and more.`, 'brands service repair samsung lg whirlpool ge frigidaire bosch maytag kitchenaid'],
  ['dryer-vent', 'Do you clean dryer vents?', `Dryer vent cleaning is handled by our network partner Cleanout Vents — call 954-931-7997 for vent cleaning.`, 'dryer vent cleaning cleanout vents lint vent'],
  ['referral', 'How does the referral program work?', 'Refer a friend and they get $25 off their first repair. When their job completes, you earn referral credit — $25 per completed referral, more at higher tiers. Details are on our offers and rewards page.', 'refer referral friend program rewards credit refer a friend'],
  ['payment', 'How do I pay?', 'Payment is collected through the Service OS when your job is done — your booking, estimate, invoice and receipt all live in one place so you never have to repeat yourself.', 'pay payment how do i pay card invoice billing charge pay for the repair'],
];
for (const [slug, q, a, kw] of FAQS) {
  add({
    id: `faq:${slug}`,
    type: 'faq',
    visibility: 'public',
    title: q,
    body: a,
    url: slug === 'booking' ? `${OS}/book` : slug === 'referral' ? `${OS}/offers-rewards` : slug === 'property-managers' ? `${OS}/property-managers` : slug === 'commercial' ? `${OS}/commercial` : `${OS}/service`,
    keywords: `${q.replace(/[?]/g, '')} ${kw || ''}`,
  });
}

// ---- Key pages ----------------------------------------------------------------
const PAGES = [
  ['book', 'Book a Repair Online', `Book your appliance repair online in minutes at ${OS}/book — pick your appliance, describe the problem, choose a window.`, `${OS}/book`],
  ['speedy', 'Speedy AI — Questions and Photo Diagnosis', 'Chat with Speedy AI: ask questions, send a photo of the problem for a preliminary read, and book when you are ready. Speedy summarizes for your confirmation before anything is sent.', `${OS}/speedy`],
  ['offers', 'Offers and Rewards', 'Current offers, the referral program and rewards for Top Speed Appliance customers.', `${OS}/offers-rewards`],
  ['memberships', 'Memberships and Care Plans', 'Membership and care plan options for homeowners who want priority scheduling and covered maintenance.', `${OS}/memberships`],
  ['commercial-page', 'Commercial Services', 'Commercial appliance repair and service programs for restaurants, offices and multi-unit properties.', `${OS}/commercial`],
  ['local', 'Local Service Areas', 'The cities and neighborhoods Top Speed Appliance serves across Broward and the surrounding area.', `${OS}/local`],
];
for (const [slug, title, body, url] of PAGES) {
  add({ id: `page:${slug}`, type: 'page', visibility: 'public', title, body, url, keywords: title });
}

// ---- Parts catalog (staff/provider visibility) --------------------------------
const CATEGORY_SYMPTOMS = {
  'Refrigerator': 'not cooling warm fridge leaking ice buildup noisy water filter ice maker dispenser',
  'Ice Maker': 'no ice ice maker not working slow ice ice tastes bad jammed',
  'Washer': 'not draining not spinning leaking wont start shaking loud banging',
  'Dryer': 'not heating takes too long noisy wont tumble squealing',
  'Oven/Range': 'not heating uneven baking burner not lighting temperature off',
  'Dishwasher': 'not draining dishes dirty leaking wont start standing water',
  'Freezer': 'not cold frost buildup no ice noisy',
  'Microwave': 'not heating sparking turntable door latch',
};
for (const part of CATALOG_PARTS) {
  if (part.active === false) continue;
  add({
    id: `part:${part.sku}`,
    type: 'part',
    visibility: 'staff',
    title: `${part.name} — ${part.sku}`,
    body: `Genuine OEM ${part.brand} part. ${part.name} (${part.category}). Part number ${part.sku}. Common for: ${CATEGORY_SYMPTOMS[part.category] || 'appliance repair'}. Fitment is verified by model number before ordering; price comes from the distributor at order time.`,
    url: `${OS}/appliance-plug-app`,
    keywords: `${part.sku} ${part.brand} ${part.name} ${part.category} oem part replacement`,
  });
}

// ---- Pepper Lists: ALL products, services, businesses, information ------
// Ramone directive 2026-12-03: every Pepper Lists catalog product, service,
// business and information record joins the Turbo AI Search engine database
// for all sections, so Turbo Search on every platform, app, website,
// landing page and city page finds them. Source of truth stays
// services/plCatalog.js; these docs are its search-corpus projection.
// Catalog docs are labeled as catalog records in their body text — they
// are product knowledge, never seller listings.
import { CATALOG_PRODUCTS as PL_PRODUCTS, BUSINESSES as PL_BUSINESSES, SERVICES as PL_SERVICES, INFO as PL_INFO } from '../services/plCatalog.js';
const PL_SITE = 'https://pepperlists.com/pepper-lists-site';
for (const p of PL_PRODUCTS) {
  add({
    id: `pl-product:${p.slug}`,
    type: 'product',
    visibility: 'public',
    title: p.title,
    body: `${p.blurb} Pepper Lists catalog record (product knowledge for search and AI identification — not a seller listing). Typical price guide: ${p.priceGuide}. Find live listings and sellers on Pepper Lists.`,
    url: `${PL_SITE}/shop`,
    keywords: `${(p.keywords || []).join(' ')} pepper lists marketplace buy sell ${p.category}`,
  });
}
for (const b of PL_BUSINESSES) {
  add({
    id: `pl-business:${b.slug}`,
    type: 'business',
    visibility: 'public',
    title: b.name,
    body: `${b.blurb}${b.city ? ` Based in ${b.city}.` : ''} Listed on Pepper Lists.`,
    url: b.url || PL_SITE,
    keywords: `${(b.keywords || []).join(' ')} pepper lists business ${b.city || ''}`,
  });
}
for (const s of PL_SERVICES) {
  add({
    id: `pl-service:${s.slug}`,
    type: 'service',
    visibility: 'public',
    title: s.name,
    body: `${s.blurb} Offered by ${s.provider || 'Top Speed Appliance'} — book through Pepper Lists or Top Speed Appliance.`,
    url: s.url || PL_SITE,
    keywords: `${(s.keywords || []).join(' ')} pepper lists service book`,
  });
}
for (const i of PL_INFO) {
  add({
    id: `pl-info:${i.slug}`,
    type: 'page',
    visibility: 'public',
    title: i.name,
    body: `${i.blurb} Pepper Lists platform information.`,
    url: i.url || PL_SITE,
    keywords: `${(i.keywords || []).join(' ')} pepper lists`,
  });
}

export const TURBO_SEARCH_DOCS = docs;
export const TURBO_SEARCH_DOC_BY_ID = new Map(docs.map((d) => [d.id, d]));
export function turboDocText(doc) {
  return `${doc.title}. ${doc.body} ${doc.keywords || ''}`;
}
