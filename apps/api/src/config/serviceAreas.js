export const SERVICE_AREAS = [
  { city: 'Lauderhill', zips: ['33313', '33319', '33351'] },
  { city: 'Plantation', zips: ['33313', '33317', '33322', '33323', '33324', '33325', '33388'] },
  { city: 'Sunrise', zips: ['33313', '33322', '33323', '33326', '33351'] },
  { city: 'Tamarac', zips: ['33309', '33319', '33321', '33351', '33359'] },
  {
    city: 'Fort Lauderdale',
    zips: ['33301', '33302', '33303', '33304', '33305', '33306', '33307', '33308', '33309', '33311', '33312', '33313', '33314', '33315', '33316', '33317', '33319', '33334'],
  },
  { city: 'Lauderdale Lakes', zips: ['33309', '33311', '33313', '33319'] },
  { city: 'North Lauderdale', zips: ['33068', '33319'] },
  { city: 'Davie', zips: ['33312', '33314', '33317', '33324', '33325', '33326', '33328', '33329', '33330', '33331', '33332'] },
  { city: 'Coral Springs', zips: ['33065', '33067', '33071', '33073', '33075', '33076', '33077'] },
  { city: 'Pompano Beach', zips: ['33060', '33061', '33062', '33063', '33064', '33066', '33067', '33068', '33069', '33072', '33073', '33074'] },
  { city: 'Oakland Park', zips: ['33309', '33311', '33334'] },
  { city: 'Margate', zips: ['33063', '33068', '33073', '33093'] },
];

export const SERVICE_CITIES = SERVICE_AREAS.map(({ city }) => city);
export const SERVICE_ZIPS = new Set(SERVICE_AREAS.flatMap(({ zips }) => zips));

/**
 * The 65 PUBLISHED service cities (2026-11-20) — every city with a
 * published Top Speed landing page in the Service Areas directory
 * (Broward 31, Palm Beach 16, Miami-Dade 18). This list is the
 * directory's own city index, transcribed into the area model when
 * booking auto-match widened from the 12 core cities to all 65
 * published cities (the Owner's approved recommendation A6). The 12 core
 * cities above remain the ZIP-resolved crew areas; the other 53 are
 * matched by stated city name (no ZIP table is published for them, so
 * ZIP-only resolution still runs on the core table).
 */
export const PUBLISHED_CITIES = [
  // Broward (31) — the 12 core crew cities first.
  { name: 'Lauderhill', slug: 'lauderhill', county: 'Broward' },
  { name: 'Plantation', slug: 'plantation', county: 'Broward' },
  { name: 'Sunrise', slug: 'sunrise', county: 'Broward' },
  { name: 'Tamarac', slug: 'tamarac', county: 'Broward' },
  { name: 'Fort Lauderdale', slug: 'fort-lauderdale', county: 'Broward' },
  { name: 'Lauderdale Lakes', slug: 'lauderdale-lakes', county: 'Broward' },
  { name: 'North Lauderdale', slug: 'north-lauderdale', county: 'Broward' },
  { name: 'Davie', slug: 'davie', county: 'Broward' },
  { name: 'Coral Springs', slug: 'coral-springs', county: 'Broward' },
  { name: 'Pompano Beach', slug: 'pompano-beach', county: 'Broward' },
  { name: 'Oakland Park', slug: 'oakland-park', county: 'Broward' },
  { name: 'Margate', slug: 'margate', county: 'Broward' },
  { name: 'Hollywood', slug: 'hollywood', county: 'Broward' },
  { name: 'Pembroke Pines', slug: 'pembroke-pines', county: 'Broward' },
  { name: 'Miramar', slug: 'miramar', county: 'Broward' },
  { name: 'Deerfield Beach', slug: 'deerfield-beach', county: 'Broward' },
  { name: 'Coconut Creek', slug: 'coconut-creek', county: 'Broward' },
  { name: 'Dania Beach', slug: 'dania-beach', county: 'Broward' },
  { name: 'Cooper City', slug: 'cooper-city', county: 'Broward' },
  { name: 'Weston', slug: 'weston', county: 'Broward' },
  { name: 'Parkland', slug: 'parkland', county: 'Broward' },
  { name: 'Hallandale Beach', slug: 'hallandale-beach', county: 'Broward' },
  { name: 'Wilton Manors', slug: 'wilton-manors', county: 'Broward' },
  { name: 'Lighthouse Point', slug: 'lighthouse-point', county: 'Broward' },
  { name: 'Lauderdale-by-the-Sea', slug: 'lauderdale-by-the-sea', county: 'Broward' },
  { name: 'Southwest Ranches', slug: 'southwest-ranches', county: 'Broward' },
  { name: 'West Park', slug: 'west-park', county: 'Broward' },
  { name: 'Pembroke Park', slug: 'pembroke-park', county: 'Broward' },
  { name: 'Hillsboro Beach', slug: 'hillsboro-beach', county: 'Broward' },
  { name: 'Sea Ranch Lakes', slug: 'sea-ranch-lakes', county: 'Broward' },
  { name: 'Lazy Lake', slug: 'lazy-lake', county: 'Broward' },
  // Palm Beach (16).
  { name: 'West Palm Beach', slug: 'west-palm-beach', county: 'Palm Beach' },
  { name: 'Boca Raton', slug: 'boca-raton', county: 'Palm Beach' },
  { name: 'Boynton Beach', slug: 'boynton-beach', county: 'Palm Beach' },
  { name: 'Delray Beach', slug: 'delray-beach', county: 'Palm Beach' },
  { name: 'Wellington', slug: 'wellington', county: 'Palm Beach' },
  { name: 'Jupiter', slug: 'jupiter', county: 'Palm Beach' },
  { name: 'Palm Beach Gardens', slug: 'palm-beach-gardens', county: 'Palm Beach' },
  { name: 'Lake Worth Beach', slug: 'lake-worth-beach', county: 'Palm Beach' },
  { name: 'Riviera Beach', slug: 'riviera-beach', county: 'Palm Beach' },
  { name: 'Greenacres', slug: 'greenacres', county: 'Palm Beach' },
  { name: 'Royal Palm Beach', slug: 'royal-palm-beach', county: 'Palm Beach' },
  { name: 'Palm Beach', slug: 'palm-beach', county: 'Palm Beach' },
  { name: 'Belle Glade', slug: 'belle-glade', county: 'Palm Beach' },
  { name: 'Palm Springs', slug: 'palm-springs', county: 'Palm Beach' },
  { name: 'North Palm Beach', slug: 'north-palm-beach', county: 'Palm Beach' },
  { name: 'Lake Park', slug: 'lake-park', county: 'Palm Beach' },
  // Miami-Dade (18).
  { name: 'Miami', slug: 'miami', county: 'Miami-Dade' },
  { name: 'Hialeah', slug: 'hialeah', county: 'Miami-Dade' },
  { name: 'Miami Gardens', slug: 'miami-gardens', county: 'Miami-Dade' },
  { name: 'Miami Beach', slug: 'miami-beach', county: 'Miami-Dade' },
  { name: 'North Miami', slug: 'north-miami', county: 'Miami-Dade' },
  { name: 'Homestead', slug: 'homestead', county: 'Miami-Dade' },
  { name: 'Doral', slug: 'doral', county: 'Miami-Dade' },
  { name: 'Coral Gables', slug: 'coral-gables', county: 'Miami-Dade' },
  { name: 'Aventura', slug: 'aventura', county: 'Miami-Dade' },
  { name: 'Cutler Bay', slug: 'cutler-bay', county: 'Miami-Dade' },
  { name: 'Hialeah Gardens', slug: 'hialeah-gardens', county: 'Miami-Dade' },
  { name: 'Sunny Isles Beach', slug: 'sunny-isles-beach', county: 'Miami-Dade' },
  { name: 'North Miami Beach', slug: 'north-miami-beach', county: 'Miami-Dade' },
  { name: 'Sweetwater', slug: 'sweetwater', county: 'Miami-Dade' },
  { name: 'Florida City', slug: 'florida-city', county: 'Miami-Dade' },
  { name: 'Key Biscayne', slug: 'key-biscayne', county: 'Miami-Dade' },
  { name: 'Surfside', slug: 'surfside', county: 'Miami-Dade' },
  { name: 'Bal Harbour', slug: 'bal-harbour', county: 'Miami-Dade' },
];

export const PUBLISHED_CITY_NAMES = PUBLISHED_CITIES.map(({ name }) => name);

/** Case/space-insensitive match of a stated city against all 65 published cities. */
export function normalizePublishedCityName(city) {
  const wanted = String(city || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!wanted) return null;
  return PUBLISHED_CITY_NAMES.find((c) => c.toLowerCase() === wanted) || null;
}

export function findServiceArea({ city, zip }) {
  return SERVICE_AREAS.find((area) => area.zips.includes(zip) && (!city || area.city === city));
}

export function areasForZip(zip) {
  return SERVICE_AREAS.filter((area) => area.zips.includes(zip)).map(({ city }) => city);
}

/**
 * Top Speed CRM — Service Book area resolution (2026-11-12).
 *
 * Every booking resolves its service address into the platform's area
 * model at intake, and the area rides the record end-to-end (queue,
 * dispatch board, slot capacity). Resolution is deterministic and
 * honest — it never invents coverage:
 *
 * - A customer-stated city that names one of the 65 published cities
 *   (the 12 core crew cities, or any other city with a published
 *   landing page — auto-match widened 2026-11-20, recommendation A6)
 *   is authoritative → that area, IN_AREA, source CITY. (If the ZIP is
 *   not in that city's known ZIP list the booking still belongs to the
 *   named city; the mismatch is flagged for the setter, not rejected.)
 * - No covered city named, but the ZIP maps to exactly one covered
 *   area → that area, IN_AREA, source ZIP.
 * - No covered city named and the ZIP is shared by several covered
 *   areas → no area guessed: AREA_REVIEW, source ZIP_AMBIGUOUS. A
 *   Service Setter resolves it (POST /bookos/bookings/:id/resolve-area)
 *   before an appointment can be set.
 * - Anything else → OUT_OF_AREA. The lead is still recorded (it is the
 *   expansion/waitlist signal), but it is never promised service, never
 *   enters the setter queue or slot capacity, and no booking
 *   confirmation with service terms is sent for it.
 */
export const AREA_STATUSES = ['IN_AREA', 'AREA_REVIEW', 'OUT_OF_AREA'];

export function normalizeCityName(city) {
  const wanted = String(city || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!wanted) return null;
  return SERVICE_CITIES.find((c) => c.toLowerCase() === wanted) || null;
}

export function resolveArea({ city, zip } = {}) {
  const zipAreas = areasForZip(String(zip || '').trim());
  const canonicalCity = normalizeCityName(city);
  if (canonicalCity) {
    return {
      area: canonicalCity,
      areaStatus: 'IN_AREA',
      areaSource: 'CITY',
      zipAreas,
      zipMismatch: zipAreas.length > 0 && !zipAreas.includes(canonicalCity),
    };
  }
  // Widened auto-match (2026-11-20, A6): a stated city that names any
  // other published city (the 53 beyond the core 12) is also IN_AREA —
  // the booking goes straight to the setter queue like a core booking.
  // ZIP-only resolution below still runs on the core ZIP table (no ZIP
  // list is published for the 53), and anything outside the 65 keeps
  // the AREA_REVIEW / OUT_OF_AREA fallbacks exactly as before.
  const publishedCity = normalizePublishedCityName(city);
  if (publishedCity) {
    return {
      area: publishedCity,
      areaStatus: 'IN_AREA',
      areaSource: 'CITY',
      zipAreas,
      zipMismatch: zipAreas.length > 0 && !zipAreas.includes(publishedCity),
    };
  }
  if (zipAreas.length === 1) {
    return { area: zipAreas[0], areaStatus: 'IN_AREA', areaSource: 'ZIP', zipAreas, zipMismatch: false };
  }
  if (zipAreas.length > 1) {
    return { area: null, areaStatus: 'AREA_REVIEW', areaSource: 'ZIP_AMBIGUOUS', zipAreas, zipMismatch: false };
  }
  return { area: null, areaStatus: 'OUT_OF_AREA', areaSource: 'NONE', zipAreas, zipMismatch: false };
}

/**
 * The area a booking operationally belongs to. New bookings carry an
 * explicit `area`; records created before the area model hydrate with
 * one derived from their city, so every surface can rely on this.
 */
export function effectiveArea(booking) {
  if (booking?.area) return booking.area;
  return normalizePublishedCityName(booking?.city);
}

export function effectiveAreaStatus(booking) {
  if (booking?.areaStatus) return booking.areaStatus;
  return effectiveArea(booking) ? 'IN_AREA' : 'OUT_OF_AREA';
}

/**
 * FULL MUNICIPAL CITY DATABASE (Owner directive 2026-12-18 00:57 EST:
 * "Add all palm beach county, Broward county, Miami Dade county cities
 * in databases every where."). Every database/registry in the ecosystem
 * carries the COMPLETE municipal lists for the three counties — not
 * just the 65 landing-page cities:
 *   Broward    31 municipalities (== PUBLISHED_CITIES, complete)
 *   Palm Beach 39 municipalities (16 published + 23 database-only)
 *   Miami-Dade 34 municipalities (18 published + 16 database-only)
 * Total database: 104 municipalities; 65 with landing pages, 39
 * database-only. HONESTY BOUNDARY: database presence is NOT landing
 * pages — the 131 landing pages / 65 cities coverage claim is
 * unchanged. Database-only cities are targeting/service/territory
 * records (ads can target them, Speedy knows them, FieldOS
 * territories can be created for them) and are labelled
 * status 'database-only', hasPage false wherever a surface
 * distinguishes. ZIPs: no ZIP table is published for the
 * database-only cities (the core ZIP table above covers the 12 core
 * crew cities); zips are therefore empty here rather than invented.
 *
 * Official sources (verified 2026-12-18):
 *   Broward    — Broward County municipal directory (broward.org), 31.
 *   Palm Beach — Palm Beach County municipalities page
 *                (discover.pbc.gov) + Palm Beach County Property
 *                Appraiser municipal directory, 39.
 *   Miami-Dade — Miami-Dade County municipalities page
 *                (miamidade.gov/global/management/municipalities.page), 34.
 */
export const CITY_DB_SOURCES = {
  Broward: { count: 31, source: 'Broward County municipal directory (broward.org)', verified: '2026-12-18' },
  'Palm Beach': { count: 39, source: 'Palm Beach County municipalities page (discover.pbc.gov) + Palm Beach County Property Appraiser municipal directory', verified: '2026-12-18' },
  'Miami-Dade': { count: 34, source: 'Miami-Dade County municipalities page (miamidade.gov/global/management/municipalities.page)', verified: '2026-12-18' },
};

export const DATABASE_ONLY_CITIES = [
  // Palm Beach (+23 of 39) — municipalities without a Top Speed landing page.
  { name: 'Atlantis', slug: 'atlantis', county: 'Palm Beach' },
  { name: 'Briny Breezes', slug: 'briny-breezes', county: 'Palm Beach' },
  { name: 'Cloud Lake', slug: 'cloud-lake', county: 'Palm Beach' },
  { name: 'Glen Ridge', slug: 'glen-ridge', county: 'Palm Beach' },
  { name: 'Golf', slug: 'golf', county: 'Palm Beach' },
  { name: 'Gulf Stream', slug: 'gulf-stream', county: 'Palm Beach' },
  { name: 'Haverhill', slug: 'haverhill', county: 'Palm Beach' },
  { name: 'Highland Beach', slug: 'highland-beach', county: 'Palm Beach' },
  { name: 'Hypoluxo', slug: 'hypoluxo', county: 'Palm Beach' },
  { name: 'Juno Beach', slug: 'juno-beach', county: 'Palm Beach' },
  { name: 'Jupiter Inlet Colony', slug: 'jupiter-inlet-colony', county: 'Palm Beach' },
  { name: 'Lake Clarke Shores', slug: 'lake-clarke-shores', county: 'Palm Beach' },
  { name: 'Lantana', slug: 'lantana', county: 'Palm Beach' },
  { name: 'Loxahatchee Groves', slug: 'loxahatchee-groves', county: 'Palm Beach' },
  { name: 'Manalapan', slug: 'manalapan', county: 'Palm Beach' },
  { name: 'Mangonia Park', slug: 'mangonia-park', county: 'Palm Beach' },
  { name: 'Ocean Ridge', slug: 'ocean-ridge', county: 'Palm Beach' },
  { name: 'Pahokee', slug: 'pahokee', county: 'Palm Beach' },
  { name: 'Palm Beach Shores', slug: 'palm-beach-shores', county: 'Palm Beach' },
  { name: 'South Bay', slug: 'south-bay', county: 'Palm Beach' },
  { name: 'South Palm Beach', slug: 'south-palm-beach', county: 'Palm Beach' },
  { name: 'Tequesta', slug: 'tequesta', county: 'Palm Beach' },
  { name: 'Westlake', slug: 'westlake', county: 'Palm Beach' },
  // Miami-Dade (+16 of 34) — municipalities without a Top Speed landing page.
  { name: 'Bay Harbor Islands', slug: 'bay-harbor-islands', county: 'Miami-Dade' },
  { name: 'Biscayne Park', slug: 'biscayne-park', county: 'Miami-Dade' },
  { name: 'El Portal', slug: 'el-portal', county: 'Miami-Dade' },
  { name: 'Golden Beach', slug: 'golden-beach', county: 'Miami-Dade' },
  { name: 'Indian Creek', slug: 'indian-creek', county: 'Miami-Dade' },
  { name: 'Medley', slug: 'medley', county: 'Miami-Dade' },
  { name: 'Miami Lakes', slug: 'miami-lakes', county: 'Miami-Dade' },
  { name: 'Miami Shores', slug: 'miami-shores', county: 'Miami-Dade' },
  { name: 'Miami Springs', slug: 'miami-springs', county: 'Miami-Dade' },
  { name: 'North Bay Village', slug: 'north-bay-village', county: 'Miami-Dade' },
  { name: 'Opa-locka', slug: 'opa-locka', county: 'Miami-Dade' },
  { name: 'Palmetto Bay', slug: 'palmetto-bay', county: 'Miami-Dade' },
  { name: 'Pinecrest', slug: 'pinecrest', county: 'Miami-Dade' },
  { name: 'South Miami', slug: 'south-miami', county: 'Miami-Dade' },
  { name: 'Virginia Gardens', slug: 'virginia-gardens', county: 'Miami-Dade' },
  { name: 'West Miami', slug: 'west-miami', county: 'Miami-Dade' },
].map((c) => ({ ...c, status: 'database-only', hasPage: false, zips: [] }));

/** The complete city database: 104 municipalities. Published entries
 * keep their shape and gain hasPage true / status 'published'. */
export const ALL_CITIES = [
  ...PUBLISHED_CITIES.map((c) => ({ ...c, status: 'published', hasPage: true })),
  ...DATABASE_ONLY_CITIES,
];

export const ALL_CITY_NAMES = ALL_CITIES.map(({ name }) => name);

/** Case/space-insensitive match against the FULL 104-city database. */
export function normalizeAnyCityName(city) {
  const wanted = String(city || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!wanted) return null;
  return ALL_CITY_NAMES.find((c) => c.toLowerCase() === wanted) || null;
}

export function cityDbSummary() {
  const byCounty = {};
  for (const c of ALL_CITIES) {
    byCounty[c.county] = byCounty[c.county] || { total: 0, published: 0, databaseOnly: 0 };
    byCounty[c.county].total += 1;
    if (c.hasPage) byCounty[c.county].published += 1; else byCounty[c.county].databaseOnly += 1;
  }
  return { total: ALL_CITIES.length, published: PUBLISHED_CITIES.length, databaseOnly: DATABASE_ONLY_CITIES.length, byCounty, sources: CITY_DB_SOURCES };
}
