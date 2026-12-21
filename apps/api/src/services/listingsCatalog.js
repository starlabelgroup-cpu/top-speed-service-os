/**
 * Live Service Listings — catalog (PT-228, Owner directive 2026-11-29).
 *
 * The public listings exchange layer of the Top Speed Ecosystem
 * (Live Search 3.0 blueprint §02/§13, Broward pilot first). Everything
 * here is a REAL record: the service catalog the business actually
 * offers (the same services indexed by Turbo AI Powered Search), the
 * coverage the booking matcher actually serves (config/serviceAreas.js),
 * and the price book the Owner set (2026-11-26/27). No invented prices,
 * ratings, providers, or coverage — provider cards are read live from
 * the Provider table by the route, never seeded here.
 */

export const LISTINGS_META = {
  exchange: 'Top Speed Live Service Listings',
  pilot: 'Broward County, FL',
  business: 'Top Speed Appliance LLC',
  phoneDisplay: '(844) 460-7038',
  phoneHref: 'tel:+18444607038',
  hours: 'Mon–Fri 8am–7pm',
  warranty: '90-day parts & labor warranty on completed repairs',
  bookingUrl: 'https://topspeedserviceos.com/book',
  siteBase: 'https://topspeedserviceos.com',
};

export const PRICE_BOOK = {
  residential:
    '$99 diagnostic, credited toward the approved repair. Flat $210 repair labor. Parts priced separately at the written quote.',
  propertyManagers:
    '$45 service call per unit + $185 labor per unit. Parts priced separately at the written quote.',
  commercial:
    'Commercial service is priced by custom written quote — no work without an approved quote.',
  installation:
    'Installation labor priced in the written quote. Parts and materials priced separately at the written quote.',
};

/**
 * The 11 services Top Speed actually offers. Slugs match the Turbo
 * Search corpus service ids (service:<slug>) so listings, search and
 * booking all speak the same identifiers.
 */
export const SERVICE_CATALOG = [
  {
    slug: 'refrigerator-repair',
    name: 'Refrigerator Repair',
    blurb:
      'Refrigerator repair: not cooling, warm fridge, freezer cold but fridge warm, leaking water, ice buildup, loud noises, ice maker and water dispenser problems. All major brands serviced.',
    segment: 'residential',
  },
  {
    slug: 'freezer-ice-maker-repair',
    name: 'Freezer / Ice Maker Repair',
    blurb:
      'Freezer and ice maker repair: freezer not freezing, frost buildup, ice maker not making ice, slow ice production, leaking, strange tastes or odors in ice. All major brands serviced.',
    segment: 'residential',
  },
  {
    slug: 'washer-repair',
    name: 'Washer Repair',
    blurb:
      'Washer repair: not spinning, not draining, not agitating, leaking, loud banging, error codes, will not start. Front-load and top-load, all major brands serviced.',
    segment: 'residential',
  },
  {
    slug: 'dryer-repair',
    name: 'Dryer Repair',
    blurb:
      'Dryer repair: no heat, takes too long to dry, drum not turning, loud squealing or thumping, will not start, error codes. Gas and electric, all major brands serviced.',
    segment: 'residential',
  },
  {
    slug: 'dishwasher-repair',
    name: 'Dishwasher Repair',
    blurb:
      'Dishwasher repair: not draining, not cleaning, leaking, will not start, stuck cycles, error codes, racks and door latch problems. All major brands serviced.',
    segment: 'residential',
  },
  {
    slug: 'oven-range-repair',
    name: 'Oven / Range Repair',
    blurb:
      'Oven and range repair: oven not heating, uneven temperatures, burners not lighting, self-clean problems, door and hinge issues, error codes. Gas and electric, all major brands serviced.',
    segment: 'residential',
  },
  {
    slug: 'cooktop-repair',
    name: 'Cooktop Repair',
    blurb:
      'Cooktop repair: elements not heating, cracked glass, induction errors, controls not responding, burners cycling wrong. All major brands serviced.',
    segment: 'residential',
  },
  {
    slug: 'microwave-repair',
    name: 'Microwave Repair',
    blurb:
      'Microwave repair: not heating, sparking, turntable not spinning, door switch problems, keypad and display failures. Countertop and over-the-range, all major brands serviced.',
    segment: 'residential',
  },
  {
    slug: 'garbage-disposal-repair',
    name: 'Garbage Disposal Repair',
    blurb:
      'Garbage disposal repair: jammed, humming but not grinding, leaking, will not turn on, reset trips. Repair or replacement quoted in writing before work starts.',
    segment: 'residential',
  },
  {
    slug: 'appliance-installation',
    name: 'Appliance Installation',
    blurb:
      'Appliance installation: delivery-day installs and swaps for washers, dryers, dishwashers, ranges, cooktops, microwaves and disposals, leveled, connected and tested before we leave.',
    segment: 'installation',
  },
  {
    slug: 'commercial-appliance-repair',
    name: 'Commercial Appliance Repair',
    blurb:
      'Commercial appliance repair for restaurants, property portfolios and facilities across Broward: refrigeration, cooking and laundry equipment, priced by custom written quote.',
    segment: 'commercial',
  },
];

export function serviceBySlug(slug) {
  return SERVICE_CATALOG.find((s) => s.slug === slug) || null;
}

export function citySlug(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function priceTermsFor(segment) {
  if (segment === 'commercial') return PRICE_BOOK.commercial;
  if (segment === 'installation') return PRICE_BOOK.installation;
  return PRICE_BOOK.residential;
}
