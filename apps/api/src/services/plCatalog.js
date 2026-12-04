import { uploadedAsCatalogResults } from './aiOverlay.js';

// ─── Super Pepper Lists — AI Product Catalog + Universal Search Database ───
// Ramone directive 2026-12-03: a super advanced AI product catalog database
// by categories with placeholder images, plus a super advanced search
// engine database by categories for ALL products, businesses, services,
// information and more — searched by Turbo AI Search, including search by
// location (ZIP or city).
//
// Honesty rules baked in:
//  - Catalog records are CATALOG records (product knowledge for search, AI
//    identification and seller drafting). They are labeled kind:'catalog'
//    everywhere and are NEVER presented as seller listings.
//  - Businesses and services below are real platform businesses only.
//  - priceGuide is a labeled typical-range guide, never a seller price.
//  - Real seller listings come from services/pepperListings.js and always
//    rank ahead of catalog records in search results.

export const MARKETS = [
  { slug: 'retail-products', name: 'Retail Products' },
  { slug: 'used-goods', name: 'Used Goods' },
  { slug: 'wholesale', name: 'Wholesale' },
  { slug: 'local-services', name: 'Local Services' },
  { slug: 'rentals', name: 'Rentals' },
  { slug: 'businesses-for-sale', name: 'Businesses for Sale' },
  { slug: 'mobile-vendors', name: 'Mobile Vendors' },
  { slug: 'auctions', name: 'Auctions' },
];

export const SUBCATEGORIES = [
  { slug: 'appliances', name: 'Appliances', image: 'appliances' },
  { slug: 'electronics', name: 'Electronics', image: 'electronics' },
  { slug: 'furniture', name: 'Furniture', image: 'furniture' },
  { slug: 'home-garden', name: 'Home & Garden', image: 'home-garden' },
  { slug: 'clothing', name: 'Clothing & Fashion', image: 'clothing' },
  { slug: 'tools', name: 'Tools & Equipment', image: 'tools' },
  { slug: 'auto', name: 'Auto & Parts', image: 'auto' },
  { slug: 'sporting', name: 'Sports & Outdoors', image: 'sporting' },
  { slug: 'toys', name: 'Toys & Games', image: 'toys' },
  { slug: 'health-beauty', name: 'Health & Beauty', image: 'health-beauty' },
  { slug: 'wholesale', name: 'Wholesale & Bulk', image: 'wholesale' },
  { slug: 'rentals', name: 'Rentals', image: 'rentals' },
  { slug: 'services', name: 'Services', image: 'services' },
];

// ─── Location data: the platform's real service geography ─────────────────
// Primary ZIPs per core city (tri-county). Used for ZIP → city resolution
// and location-ranked search. Prefix fallback is approximate and labeled.
export const CITY_ZIPS = {
  'Fort Lauderdale': ['33301', '33304', '33305', '33306', '33308', '33309', '33311', '33312', '33313', '33314', '33315', '33316', '33317', '33319', '33334', '33394'],
  'Lauderhill': ['33313', '33319', '33351'],
  'Plantation': ['33317', '33322', '33323', '33324', '33325'],
  'Sunrise': ['33322', '33323', '33326', '33351'],
  'Tamarac': ['33309', '33319', '33321', '33351'],
  'Lauderdale Lakes': ['33309', '33313', '33319'],
  'North Lauderdale': ['33068', '33319'],
  'Davie': ['33024', '33314', '33317', '33324', '33325', '33326', '33328'],
  'Coral Springs': ['33065', '33067', '33071', '33073', '33076'],
  'Pompano Beach': ['33060', '33062', '33064', '33066', '33067', '33069'],
  'Oakland Park': ['33309', '33334'],
  'Margate': ['33063', '33068', '33073'],
  'Coconut Creek': ['33066', '33073', '33097'],
  'Hollywood': ['33019', '33020', '33021', '33022', '33023', '33024', '33026', '33027', '33029'],
  'Pembroke Pines': ['33023', '33024', '33025', '33026', '33027', '33028', '33029'],
  'Miramar': ['33023', '33025', '33027', '33029'],
  'Deerfield Beach': ['33064', '33441', '33442'],
  'Weston': ['33326', '33327', '33331', '33332'],
  'Cooper City': ['33024', '33328', '33330'],
  'Dania Beach': ['33004', '33312', '33313'],
  'Hallandale Beach': ['33008', '33009'],
  'Wilton Manors': ['33305', '33306', '33311', '33334'],
  'Boca Raton': ['33427', '33428', '33431', '33432', '33433', '33434', '33486', '33487', '33496', '33498'],
  'Boynton Beach': ['33424', '33425', '33426', '33435', '33436', '33437', '33472', '33473', '33474'],
  'Delray Beach': ['33444', '33445', '33446', '33447', '33448', '33482', '33483', '33484'],
  'West Palm Beach': ['33401', '33402', '33403', '33404', '33405', '33406', '33407', '33409', '33411', '33412', '33413', '33414', '33415', '33417'],
  'Wellington': ['33411', '33414', '33449'],
  'Jupiter': ['33458', '33468', '33469', '33477', '33478'],
  'Palm Beach Gardens': ['33408', '33410', '33412', '33418', '33420'],
  'Lake Worth Beach': ['33449', '33460', '33461', '33462', '33463', '33467'],
  'Miami': ['33101', '33125', '33126', '33127', '33128', '33129', '33130', '33131', '33132', '33133', '33134', '33135', '33136', '33137', '33138', '33142', '33144', '33145', '33147', '33150', '33155', '33165', '33174', '33176', '33177'],
  'Hialeah': ['33010', '33012', '33013', '33014', '33015', '33016', '33018'],
  'Miami Gardens': ['33054', '33055', '33056', '33169', '33179'],
  'Miami Beach': ['33109', '33119', '33139', '33140', '33141', '33154'],
  'North Miami': ['33161', '33162', '33167', '33168', '33169', '33181'],
  'Homestead': ['33030', '33031', '33032', '33033', '33034', '33035', '33039', '33090', '33092'],
  'Doral': ['33122', '33126', '33166', '33172', '33178', '33182'],
  'Coral Gables': ['33114', '33124', '33133', '33134', '33143', '33146', '33155', '33156', '33158'],
  'Aventura': ['33160', '33180'],
  'Cutler Bay': ['33157', '33158', '33189', '33190'],
  'North Miami Beach': ['33160', '33162', '33169', '33179', '33181'],
  'Sunny Isles Beach': ['33160'],
};

const ZIP_TO_CITY = (() => {
  const map = new Map();
  for (const [city, zips] of Object.entries(CITY_ZIPS)) {
    for (const zip of zips) if (!map.has(zip)) map.set(zip, city);
  }
  return map;
})();

const ZIP_PREFIX_AREA = { '330': 'Broward / Miami-Dade', '331': 'Miami-Dade', '333': 'Broward', '334': 'Palm Beach' };

/** Resolve a ZIP or city name out of free text or explicit params.
 *  Returns { city, zip, approximate } or null. */
export function resolveLocation({ q = '', city = '', zip = '' } = {}) {
  const zipText = String(zip || '').trim();
  const zipMatch = /^\d{5}$/.test(zipText) ? zipText : (String(q).match(/\b(\d{5})\b/) || [])[1] || '';
  if (zipMatch) {
    const known = ZIP_TO_CITY.get(zipMatch);
    if (known) return { city: known, zip: zipMatch, approximate: false };
    const area = ZIP_PREFIX_AREA[zipMatch.slice(0, 3)];
    if (area) return { city: null, zip: zipMatch, area, approximate: true };
    return { city: null, zip: zipMatch, approximate: true };
  }
  const cityText = String(city || '').trim().toLowerCase();
  const hay = cityText || String(q).toLowerCase();
  if (hay) {
    for (const name of Object.keys(CITY_ZIPS)) {
      if (hay.includes(name.toLowerCase())) return { city: name, zip: null, approximate: false };
    }
    if (cityText) return { city: String(city).trim(), zip: null, approximate: false };
  }
  return null;
}

export const SERVICE_AREA_CITIES = Object.keys(CITY_ZIPS);

// ─── Real businesses on the platform ──────────────────────────────────────
export const BUSINESSES = [
  {
    slug: 'top-speed-appliance', kind: 'business', name: 'Top Speed Appliance',
    market: 'local-services', category: 'services',
    blurb: 'Appliance repair and installation — refrigerator, washer, dryer, oven, dishwasher. Mon–Fri 8am–7pm.',
    city: 'Fort Lauderdale', zips: CITY_ZIPS['Fort Lauderdale'], area: SERVICE_AREA_CITIES,
    phone: '(844) 460-7038', url: 'https://topspeedserviceos.com', verified: true,
    keywords: ['appliance repair', 'refrigerator repair', 'washer repair', 'dryer repair', 'oven repair', 'dishwasher repair', 'installation', 'top speed'],
  },
  {
    slug: 'cleanout-vents', kind: 'business', name: 'Cleanout Vents',
    market: 'local-services', category: 'services',
    blurb: 'Dryer vent cleaning service.',
    city: 'Fort Lauderdale', zips: CITY_ZIPS['Fort Lauderdale'], area: SERVICE_AREA_CITIES,
    phone: '954-931-7997', url: 'https://cleanoutvents.com', verified: true,
    keywords: ['dryer vent cleaning', 'vent cleaning', 'cleanout vents'],
  },
  {
    slug: 'appliance-pro', kind: 'business', name: 'Appliance Pro',
    market: 'local-services', category: 'services',
    blurb: 'Commercial appliance repair for restaurants, property managers and businesses.',
    city: 'Fort Lauderdale', zips: CITY_ZIPS['Fort Lauderdale'], area: SERVICE_AREA_CITIES,
    phone: '(844) 460-7038', url: 'https://applianceprocommercial.vercel.app', verified: true,
    keywords: ['commercial appliance repair', 'restaurant equipment', 'property manager', 'appliance pro'],
  },
  {
    slug: 'cococane', kind: 'business', name: 'CocoCane',
    market: 'retail-products', category: 'home-garden',
    blurb: 'Fresh coconut water and sugarcane juice — bottled, half gallon and gallon, plus whole coconuts and cane sticks.',
    city: 'Fort Lauderdale', zips: CITY_ZIPS['Fort Lauderdale'], area: ['Fort Lauderdale', 'Coconut Creek', 'Plantation', 'Sunrise', 'Davie'],
    phone: null, url: 'https://freshroute-three.vercel.app', verified: true,
    keywords: ['coconut water', 'sugarcane juice', 'coconut', 'cane juice', 'cococane'],
  },
  {
    slug: 'freshroute', kind: 'business', name: 'FreshRoute — Fruitland Tropical Orchard & Nursery',
    market: 'retail-products', category: 'home-garden',
    blurb: 'Fresh produce ecosystem and tropical fruit trees — Mini, Small, Medium and Large trees.',
    city: 'Fort Lauderdale', zips: CITY_ZIPS['Fort Lauderdale'], area: SERVICE_AREA_CITIES,
    phone: null, url: 'https://freshroute-three.vercel.app', verified: true,
    keywords: ['fruit trees', 'tropical orchard', 'nursery', 'produce', 'freshroute', 'fruitland'],
  },
  {
    slug: 'salonexpress', kind: 'business', name: 'SalonExpress',
    market: 'local-services', category: 'services',
    blurb: 'Book independent hair stylists — booking links, SalonOS dashboard and StyleLink dispatch.',
    city: null, zips: [], area: [],
    phone: null, url: 'https://salonexpress.vercel.app', verified: true,
    keywords: ['hair stylist', 'salon', 'barber', 'haircut', 'salonexpress'],
  },
  {
    slug: 'greaterzone', kind: 'business', name: 'GreaterZone',
    market: 'retail-products', category: 'services',
    blurb: 'The hub for the GreaterZone ecosystem — commerce, services and local platforms in one place.',
    city: null, zips: [], area: [],
    phone: null, url: 'https://greaterzone.vercel.app', verified: true,
    keywords: ['greaterzone', 'ecosystem', 'hub'],
  },
];

// ─── Real services (the platform's Live Listings exchange services) ───────
const TSA = 'Top Speed Appliance';
function svc(slug, name, blurb, keywords) {
  return {
    slug, kind: 'service', name, market: 'local-services', category: 'services',
    blurb, provider: TSA, city: 'Fort Lauderdale', zips: CITY_ZIPS['Fort Lauderdale'],
    area: SERVICE_AREA_CITIES.slice(0, 12), url: 'https://topspeedserviceos.com/listings', keywords,
  };
}
export const SERVICES = [
  svc('appliance-repair', 'Appliance Repair', 'General appliance repair for homes — diagnosed on site, flat-rate labor, 90-day parts and labor warranty.', ['appliance repair', 'repair', 'fix appliance']),
  svc('refrigerator-repair', 'Refrigerator Repair', 'Refrigerators, freezers and ice makers — cooling problems, leaks, noises, door seals.', ['refrigerator', 'fridge', 'freezer', 'ice maker', 'not cooling']),
  svc('washer-repair', 'Washer Repair', 'Washing machines — not spinning, not draining, leaks, error codes.', ['washer', 'washing machine', 'laundry']),
  svc('dryer-repair', 'Dryer Repair', 'Dryers — not heating, not tumbling, long dry times, squeaks.', ['dryer', 'not heating', 'laundry']),
  svc('dishwasher-repair', 'Dishwasher Repair', 'Dishwashers — not cleaning, not draining, leaks, racks and pumps.', ['dishwasher', 'dishes']),
  svc('oven-stove-repair', 'Oven & Stove Repair', 'Ovens, ranges and cooktops — heating elements, igniters, controls, doors.', ['oven', 'stove', 'range', 'cooktop']),
  svc('home-appliance-repair', 'Home Appliance Repair', 'Whole-home appliance repair visits for any major appliance.', ['home appliance', 'repair visit']),
  svc('commercial-appliance-repair', 'Commercial Appliance Repair', 'Commercial kitchens and facilities — priced by written quote.', ['commercial', 'restaurant', 'business']),
  svc('appliance-installation', 'Appliance Installation', 'Delivery and installation of new appliances, haul-away available.', ['installation', 'install', 'delivery and install']),
  svc('appliance-delivery', 'Appliance Delivery', 'Appliance delivery across the service area.', ['delivery', 'appliance delivery']),
  svc('dryer-vent-cleaning', 'Dryer Vent Cleaning', 'Full dryer vent cleanout — faster drying, lower fire risk.', ['dryer vent', 'vent cleaning', 'cleanout']),
];

// ─── Platform information records ─────────────────────────────────────────
const PL = 'https://pepperlists.com/pepper-lists-site';
function info(slug, name, blurb, url, keywords) {
  return { slug, kind: 'info', name, market: null, category: 'services', blurb, url, keywords };
}
export const INFO = [
  info('how-it-works', 'How Pepper Lists Works', 'Discover. List. Shop. Sell. — how the marketplace, channels and bookings fit together.', `${PL}/how-it-works`, ['how it works', 'guide', 'help']),
  info('sell-on-pepper-lists', 'Sell on Pepper Lists', 'List free. Sellers pay 3% only on a completed sale; buyers never pay a fee.', `${PL}/services`, ['sell', 'seller', 'fee', '3%', 'commission', 'listing']),
  info('live-feed', 'Pepper Lists Live Feed', 'Quick grabs and discounts from sellers — the feed opens with the marketplace launch.', `${PL}/live`, ['live feed', 'quick grabs', 'discounts', 'deals']),
  info('advertising', 'Advertising on Pepper Lists', 'Promote a business inside Pepper Lists and across connected channels.', `${PL}/ads`, ['advertise', 'ads', 'promote', 'marketing']),
  info('book-a-service', 'Book a Service', 'Say what is wrong, confirm the visit, track your technician, review the service.', `${PL}/services`, ['book', 'booking', 'appointment', 'service']),
  info('channels', 'Channel Connections', 'One listing, every channel — Google Shopping, Facebook, Instagram and more, each with its true connection state.', `${PL}/commerce-os`, ['channels', 'google shopping', 'facebook', 'instagram', 'connect']),
  info('create-account', 'Create a Pepper Lists Account', 'One account for the whole marketplace — free to join, accounts complete on the spot.', `${PL}`, ['sign up', 'create account', 'join', 'register']),
  info('turbo-search-help', 'Turbo Search on Pepper Lists', 'Search products, businesses, services and information — by keyword, category, ZIP or city.', `${PL}/shop`, ['search', 'turbo search', 'find']),
];

// ─── Catalog products (product knowledge records — labeled 'catalog') ─────
function prod(title, market, category, blurb, attrs, priceGuide, keywords) {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return { slug, kind: 'catalog', title, name: title, market, category, blurb, attrs, priceGuide, keywords, aiTags: keywords };
}
const R = 'retail-products';
export const CATALOG_PRODUCTS = [
  // Appliances
  prod('French-Door Refrigerator', R, 'appliances', 'Bottom-freezer refrigerator with two top doors, ice and water in the door.', ['Counter-depth and standard sizes', 'Ice maker', 'Energy Star models exist'], '$900–$3,200 typical', ['refrigerator', 'fridge', 'french door', 'freezer']),
  prod('Side-by-Side Refrigerator', R, 'appliances', 'Fridge and freezer side by side with through-door ice and water.', ['In-door ice', 'Water filter'], '$800–$2,400 typical', ['refrigerator', 'fridge', 'side by side']),
  prod('Top-Freezer Refrigerator', R, 'appliances', 'Classic freezer-on-top refrigerator — the budget-friendly standard.', ['Garage-ready models exist'], '$450–$1,100 typical', ['refrigerator', 'fridge', 'top freezer']),
  prod('Front-Load Washer', R, 'appliances', 'High-efficiency front-load washing machine, stackable with its dryer.', ['Stackable', 'Steam cycles on many models'], '$650–$1,400 typical', ['washer', 'washing machine', 'front load', 'laundry']),
  prod('Top-Load Washer', R, 'appliances', 'Top-load washing machine with agitator or impeller wash plate.', ['Large capacity models exist'], '$500–$1,100 typical', ['washer', 'washing machine', 'top load', 'laundry']),
  prod('Electric Dryer', R, 'appliances', 'Electric clothes dryer with moisture sensing.', ['Vented', 'Stackable pairs'], '$550–$1,200 typical', ['dryer', 'electric dryer', 'laundry']),
  prod('Gas Dryer', R, 'appliances', 'Gas clothes dryer — faster heat, lower per-load cost where gas is fitted.', ['Requires gas line'], '$650–$1,300 typical', ['dryer', 'gas dryer', 'laundry']),
  prod('Dishwasher', R, 'appliances', 'Built-in dishwasher with stainless or plastic tub.', ['Third rack on many models', 'Quiet models under 45 dBA'], '$450–$1,200 typical', ['dishwasher', 'dish washer']),
  prod('Electric Range', R, 'appliances', 'Electric stove with coil, glass-top or induction cooktop and oven.', ['Convection models exist'], '$550–$1,800 typical', ['stove', 'range', 'oven', 'electric range']),
  prod('Gas Range', R, 'appliances', 'Gas stove with sealed burners and oven.', ['Requires gas line'], '$650–$2,000 typical', ['stove', 'range', 'oven', 'gas range']),
  prod('Wall Oven', R, 'appliances', 'Built-in single or double wall oven.', ['Convection models exist'], '$1,100–$3,500 typical', ['oven', 'wall oven', 'built in']),
  prod('Over-the-Range Microwave', R, 'appliances', 'Microwave with vent hood over the cooktop.', ['Sensor cooking'], '$250–$700 typical', ['microwave', 'over the range']),
  prod('Chest Freezer', R, 'appliances', 'Deep chest freezer for bulk storage.', ['Garage-ready models exist'], '$200–$700 typical', ['freezer', 'chest freezer', 'deep freezer']),
  prod('Wine Cooler', R, 'appliances', 'Small wine refrigerator with temperature zones.', ['Single and dual zone'], '$180–$900 typical', ['wine cooler', 'wine fridge', 'beverage fridge']),
  // Electronics
  prod('Smart TV 55-Inch', R, 'electronics', '4K smart television, 55-inch class.', ['4K UHD', 'Streaming apps built in'], '$300–$900 typical', ['tv', 'television', 'smart tv', '55 inch']),
  prod('Smart TV 65-Inch', R, 'electronics', '4K smart television, 65-inch class.', ['4K UHD', 'HDR'], '$450–$1,400 typical', ['tv', 'television', 'smart tv', '65 inch']),
  prod('Laptop Computer', R, 'electronics', 'Everyday laptop for work, school and browsing.', ['SSD storage', 'Windows or macOS'], '$350–$1,200 typical', ['laptop', 'computer', 'notebook']),
  prod('Tablet', R, 'electronics', 'Touchscreen tablet for media, reading and light work.', ['10–11 inch class'], '$180–$700 typical', ['tablet', 'ipad']),
  prod('Smartphone', R, 'electronics', 'Unlocked smartphone.', ['5G models common'], '$250–$1,100 typical', ['phone', 'smartphone', 'cell phone', 'iphone', 'android']),
  prod('Wireless Earbuds', R, 'electronics', 'True-wireless earbuds with charging case.', ['Noise cancelling models exist'], '$40–$250 typical', ['earbuds', 'headphones', 'airpods']),
  prod('Bluetooth Speaker', R, 'electronics', 'Portable Bluetooth speaker.', ['Water-resistant models exist'], '$30–$250 typical', ['speaker', 'bluetooth speaker']),
  prod('Soundbar', R, 'electronics', 'TV soundbar, many with a wireless subwoofer.', ['HDMI ARC / eARC'], '$80–$500 typical', ['soundbar', 'tv sound', 'speaker']),
  prod('Game Console', R, 'electronics', 'Home video game console.', ['Disc and digital editions'], '$300–$550 typical', ['console', 'playstation', 'xbox', 'nintendo', 'gaming']),
  prod('Desktop Computer', R, 'electronics', 'Tower desktop PC for home or office.', ['SSD storage'], '$400–$1,300 typical', ['desktop', 'pc', 'computer']),
  prod('Computer Monitor 27-Inch', R, 'electronics', '27-inch monitor for desk work and gaming.', ['1440p models exist'], '$150–$450 typical', ['monitor', 'screen', 'display']),
  prod('Home Security Camera', R, 'electronics', 'Wi-Fi security camera for home monitoring.', ['Night vision', 'App alerts'], '$30–$200 typical', ['security camera', 'camera', 'ring', 'surveillance']),
  // Furniture
  prod('Three-Seat Sofa', R, 'furniture', 'Standard three-seat couch in fabric or leather.', ['Removable covers on some models'], '$500–$1,800 typical', ['sofa', 'couch', 'living room']),
  prod('Sectional Sofa', R, 'furniture', 'L-shaped sectional couch, some with a chaise or sleeper.', ['Left and right facing'], '$800–$2,800 typical', ['sectional', 'sofa', 'couch']),
  prod('Loveseat', R, 'furniture', 'Two-seat sofa for smaller rooms.', [], '$350–$1,100 typical', ['loveseat', 'sofa', 'couch']),
  prod('Dining Table Set', R, 'furniture', 'Dining table with four to six chairs.', ['Wood and glass tops'], '$300–$1,500 typical', ['dining table', 'table set', 'dining room']),
  prod('Coffee Table', R, 'furniture', 'Living-room coffee table.', ['Storage models exist'], '$80–$450 typical', ['coffee table', 'table']),
  prod('Queen Bed Frame', R, 'furniture', 'Queen-size bed frame — wood, metal or upholstered.', ['Headboard included on many'], '$150–$800 typical', ['bed', 'bed frame', 'queen']),
  prod('Queen Mattress', R, 'furniture', 'Queen mattress — foam, hybrid or innerspring.', ['Firmness options'], '$250–$1,200 typical', ['mattress', 'bed', 'queen']),
  prod('Dresser', R, 'furniture', 'Six-drawer bedroom dresser.', [], '$200–$900 typical', ['dresser', 'drawers', 'bedroom']),
  prod('Office Desk', R, 'furniture', 'Home-office desk, straight or L-shaped.', ['Standing models exist'], '$120–$600 typical', ['desk', 'office desk', 'work desk']),
  prod('Office Chair', R, 'furniture', 'Ergonomic desk chair with lumbar support.', ['Adjustable arms on many'], '$100–$500 typical', ['office chair', 'desk chair', 'chair']),
  prod('Bookshelf', R, 'furniture', 'Five-shelf bookcase.', [], '$70–$350 typical', ['bookshelf', 'bookcase', 'shelf']),
  prod('TV Stand', R, 'furniture', 'Media console for TVs up to 65 inches.', ['Cable management'], '$100–$500 typical', ['tv stand', 'media console', 'entertainment center']),
  // Home & Garden
  prod('Gas Lawn Mower', R, 'home-garden', 'Self-propelled or push gas mower.', ['Mulching and bagging'], '$250–$600 typical', ['lawn mower', 'mower', 'yard']),
  prod('Pressure Washer', R, 'home-garden', 'Electric or gas pressure washer for driveways and siding.', ['2000–3000 PSI class'], '$120–$450 typical', ['pressure washer', 'power washer']),
  prod('Gas Grill', R, 'home-garden', 'Propane grill with two to four burners.', ['Side burner on many'], '$200–$800 typical', ['grill', 'bbq', 'barbecue']),
  prod('Patio Furniture Set', R, 'home-garden', 'Outdoor seating set with table.', ['Weather-resistant wicker common'], '$300–$1,500 typical', ['patio', 'outdoor furniture', 'patio set']),
  prod('Leaf Blower', R, 'home-garden', 'Cordless or gas leaf blower.', ['Battery models common'], '$80–$300 typical', ['leaf blower', 'blower', 'yard']),
  prod('Ceiling Fan', R, 'home-garden', 'Ceiling fan with light kit, 52-inch class.', ['Remote on many models'], '$90–$400 typical', ['ceiling fan', 'fan']),
  prod('Area Rug', R, 'home-garden', 'Indoor area rug, 5x7 to 8x10.', ['Low-pile easy-clean'], '$60–$400 typical', ['rug', 'carpet', 'area rug']),
  prod('Floor Lamp', R, 'home-garden', 'Standing floor lamp, arc or tripod styles.', ['LED models exist'], '$50–$250 typical', ['lamp', 'floor lamp', 'lighting']),
  prod('Storage Shed', R, 'home-garden', 'Resin or metal backyard storage shed.', ['6x4 to 10x8 sizes'], '$300–$1,500 typical', ['shed', 'storage', 'backyard']),
  prod('Garden Hose Reel', R, 'home-garden', 'Retractable garden hose reel, wall or cart mount.', ['50–100 ft hoses'], '$40–$180 typical', ['hose', 'hose reel', 'garden']),
  // Clothing
  prod("Men's Jacket", R, 'clothing', 'Casual or insulated men\u2019s jacket.', ['Sizes S–XXL'], '$40–$180 typical', ['jacket', 'mens', 'coat']),
  prod("Women's Dress", R, 'clothing', 'Casual, work or occasion dress.', ['Sizes XS–XXL'], '$30–$150 typical', ['dress', 'womens']),
  prod('Running Sneakers', R, 'clothing', 'Athletic running shoes.', ['Men\u2019s and women\u2019s'], '$50–$160 typical', ['sneakers', 'shoes', 'running shoes']),
  prod('Leather Handbag', R, 'clothing', 'Everyday handbag or tote.', [], '$40–$250 typical', ['handbag', 'purse', 'bag']),
  prod('Sunglasses', R, 'clothing', 'Polarized and fashion sunglasses.', ['UV400 common'], '$15–$150 typical', ['sunglasses', 'shades']),
  prod('Wrist Watch', R, 'clothing', 'Analog, digital and smart watches.', [], '$30–$400 typical', ['watch', 'wrist watch']),
  prod('Work Boots', R, 'clothing', 'Steel-toe and soft-toe work boots.', ['Waterproof models exist'], '$70–$200 typical', ['boots', 'work boots', 'shoes']),
  prod('Baby Clothes Set', R, 'clothing', 'Infant and toddler clothing sets.', ['0–24 months'], '$15–$60 typical', ['baby clothes', 'infant', 'toddler']),
  // Tools
  prod('Cordless Drill Set', R, 'tools', '20V cordless drill/driver kit with batteries.', ['Two-battery kits common'], '$80–$220 typical', ['drill', 'cordless drill', 'tools']),
  prod('Circular Saw', R, 'tools', 'Corded or cordless circular saw, 7-1/4 inch.', [], '$70–$200 typical', ['circular saw', 'saw', 'tools']),
  prod('Air Compressor', R, 'tools', 'Portable pancake or hot-dog air compressor.', ['6-gallon class common'], '$100–$300 typical', ['air compressor', 'compressor', 'tools']),
  prod('Rolling Tool Chest', R, 'tools', 'Rolling tool cabinet with drawers.', [], '$150–$600 typical', ['tool chest', 'tool box', 'cabinet']),
  prod('Extension Ladder', R, 'tools', 'Aluminum extension ladder, 16–28 ft.', [], '$120–$350 typical', ['ladder', 'extension ladder']),
  prod('Portable Generator', R, 'tools', 'Gas portable generator for outages and job sites.', ['Inverter models quieter'], '$350–$1,200 typical', ['generator', 'power', 'hurricane']),
  prod('Impact Wrench', R, 'tools', 'Cordless impact wrench for automotive work.', ['1/2-inch drive common'], '$120–$300 typical', ['impact wrench', 'wrench', 'tools']),
  prod('Socket Set', R, 'tools', 'Mechanics socket and ratchet set.', ['100+ piece sets common'], '$50–$250 typical', ['socket set', 'ratchet', 'tools']),
  prod('Angle Grinder', R, 'tools', '4-1/2 inch angle grinder for cutting and grinding.', [], '$40–$130 typical', ['grinder', 'angle grinder', 'tools']),
  prod('Wet/Dry Shop Vacuum', R, 'tools', 'Shop vacuum for garage and job-site cleanup.', ['5–16 gallon'], '$60–$200 typical', ['shop vac', 'vacuum', 'wet dry']),
  // Auto
  prod('Car Battery', R, 'auto', '12V automotive battery with warranty.', ['Group sizes vary'], '$100–$250 typical', ['car battery', 'battery', 'auto']),
  prod('Tire Set of Four', R, 'auto', 'Four all-season tires, common passenger sizes.', ['Mounting not included'], '$400–$1,000 typical', ['tires', 'tyre', 'wheels']),
  prod('Car Stereo Receiver', R, 'auto', 'Touchscreen car stereo with Bluetooth and CarPlay/Android Auto on many models.', [], '$100–$450 typical', ['car stereo', 'radio', 'head unit']),
  prod('Roof Rack', R, 'auto', 'Universal or vehicle-specific roof rack crossbars and cargo carriers.', [], '$80–$350 typical', ['roof rack', 'cargo', 'crossbars']),
  prod('Car Floor Mats', R, 'auto', 'All-weather floor mat set.', ['Custom-fit models exist'], '$40–$180 typical', ['floor mats', 'mats', 'auto']),
  prod('Portable Jump Starter', R, 'auto', 'Lithium jump starter pack with USB charging.', [], '$50–$150 typical', ['jump starter', 'battery booster']),
  prod('OBD2 Scanner', R, 'auto', 'Diagnostic code reader for check-engine lights.', ['Bluetooth models pair with a phone'], '$25–$150 typical', ['obd', 'scanner', 'diagnostic', 'check engine']),
  prod('Child Car Seat', R, 'auto', 'Convertible or booster child car seat.', ['Check expiry dates on used seats'], '$80–$300 typical', ['car seat', 'baby', 'child seat']),
  // Sporting
  prod('Mountain Bicycle', R, 'sporting', 'Trail-ready mountain bike.', ['Aluminum frame common'], '$250–$900 typical', ['bike', 'bicycle', 'mountain bike']),
  prod('Treadmill', R, 'sporting', 'Folding home treadmill.', ['Incline models exist'], '$300–$1,200 typical', ['treadmill', 'fitness', 'exercise']),
  prod('Adjustable Dumbbell Set', R, 'sporting', 'Space-saving adjustable dumbbells.', ['5–52.5 lb class common'], '$150–$400 typical', ['dumbbells', 'weights', 'fitness']),
  prod('Kayak', R, 'sporting', 'Sit-on-top recreational kayak.', ['10–12 ft class'], '$250–$700 typical', ['kayak', 'paddle', 'water sports']),
  prod('Camping Tent 4-Person', R, 'sporting', 'Four-person dome camping tent.', ['Rainfly included'], '$80–$300 typical', ['tent', 'camping']),
  prod('Fishing Rod and Reel Combo', R, 'sporting', 'Spinning rod and reel combo for fresh and salt water.', [], '$40–$180 typical', ['fishing rod', 'fishing', 'reel']),
  prod('Golf Club Set', R, 'sporting', 'Complete golf club set with bag.', ['Right and left handed'], '$250–$900 typical', ['golf', 'golf clubs']),
  prod('Basketball Hoop', R, 'sporting', 'Portable or in-ground basketball system.', ['Adjustable height'], '$150–$600 typical', ['basketball hoop', 'basketball']),
  // Toys
  prod('Building Block Set', R, 'toys', 'Interlocking building block sets for kids and collectors.', ['Age graded'], '$20–$120 typical', ['blocks', 'building set', 'lego', 'toys']),
  prod('Board Game', R, 'toys', 'Family and strategy board games.', ['2–6 players typical'], '$15–$60 typical', ['board game', 'games', 'family game']),
  prod('Remote Control Car', R, 'toys', 'RC car or truck, hobby and toy grades.', ['Rechargeable'], '$30–$200 typical', ['rc car', 'remote control', 'toys']),
  prod('Doll House', R, 'toys', 'Wooden or plastic doll house with furniture on many models.', [], '$50–$250 typical', ['doll house', 'dollhouse', 'toys']),
  prod('Backyard Trampoline', R, 'sporting', 'Trampoline with safety enclosure, 12–15 ft.', ['Weight limits apply'], '$250–$600 typical', ['trampoline', 'backyard']),
  prod('Jigsaw Puzzle Set', R, 'toys', '500–2000 piece jigsaw puzzles.', [], '$10–$35 typical', ['puzzle', 'jigsaw']),
  // Health & Beauty
  prod('Professional Hair Dryer', R, 'health-beauty', 'Salon-grade hair dryer.', ['Ionic models exist'], '$30–$150 typical', ['hair dryer', 'blow dryer', 'salon']),
  prod('Electric Toothbrush', R, 'health-beauty', 'Rechargeable electric toothbrush.', ['Replacement heads available'], '$30–$150 typical', ['toothbrush', 'electric toothbrush', 'dental']),
  prod('Massage Gun', R, 'health-beauty', 'Percussion massage gun for muscle recovery.', ['Multiple heads'], '$50–$250 typical', ['massage gun', 'massager', 'recovery']),
  prod('Skincare Gift Set', R, 'health-beauty', 'Curated skincare sets — cleanser, serum, moisturizer.', [], '$25–$120 typical', ['skincare', 'beauty', 'gift set']),
  prod('Perfume and Cologne', R, 'health-beauty', 'Designer and everyday fragrances.', ['1.7–3.4 oz typical'], '$30–$150 typical', ['perfume', 'cologne', 'fragrance']),
  prod('Makeup Brush Set', R, 'health-beauty', 'Full-face makeup brush sets with case on many models.', [], '$15–$60 typical', ['makeup brushes', 'makeup', 'beauty']),
  // Wholesale
  prod('Whole Coconuts — Bulk Case', 'wholesale', 'wholesale', 'Bulk cases of whole coconuts for juice bars, markets and events.', ['Sold by the case'], 'Case pricing varies by size', ['coconuts', 'bulk', 'wholesale', 'case']),
  prod('Paper Towels — Wholesale Case', 'wholesale', 'wholesale', 'Commercial paper towel cases for restaurants and offices.', ['Case packs'], '$25–$60 per case typical', ['paper towels', 'bulk', 'restaurant supplies']),
  prod('Bottled Water — Pallet', 'wholesale', 'wholesale', 'Pallet of bottled drinking water for events and resale.', ['Pallet quantities'], 'Pallet pricing varies', ['water', 'bottled water', 'pallet', 'bulk']),
  prod('Wholesale T-Shirt Pack', 'wholesale', 'wholesale', 'Blank t-shirts in bulk packs for printing and resale.', ['Mixed sizes'], '$3–$7 per shirt typical', ['t-shirts', 'blanks', 'wholesale clothing']),
  prod('Commercial Cleaning Supplies Kit', 'wholesale', 'wholesale', 'Janitorial chemicals and supplies kit for businesses.', [], '$80–$250 typical', ['cleaning supplies', 'janitorial', 'commercial']),
  prod('Restaurant Food Warmer', 'wholesale', 'wholesale', 'Countertop commercial food warmer for restaurants and food trucks.', ['NSF models exist'], '$150–$600 typical', ['food warmer', 'restaurant equipment', 'commercial']),
  // Rentals (catalog records for rental types)
  prod('Party Tent Rental 20x20', 'rentals', 'rentals', '20x20 party tent rental for events — delivery and setup vary by provider.', ['Per-day rental'], '$150–$350 per day typical', ['tent rental', 'party rental', 'event']),
  prod('Folding Tables and Chairs Rental', 'rentals', 'rentals', 'Event tables and chairs rental bundles.', ['Per-day rental'], '$50–$200 per day typical', ['table rental', 'chair rental', 'party rental']),
  prod('Bounce House Rental', 'rentals', 'rentals', 'Inflatable bounce house rental for parties.', ['Per-day rental'], '$150–$300 per day typical', ['bounce house', 'inflatable', 'party rental']),
  prod('Carpet Cleaner Rental', 'rentals', 'rentals', 'Carpet and upholstery cleaner machine rental.', ['Per-day rental'], '$30–$60 per day typical', ['carpet cleaner rental', 'rug doctor']),
  prod('Pickup Truck Rental', 'rentals', 'rentals', 'Pickup truck rental by the day for moves and hauling.', ['Per-day rental'], '$60–$120 per day typical', ['truck rental', 'pickup rental', 'moving']),
  // Businesses for sale (catalog record types)
  prod('Turnkey Car Wash Business', 'businesses-for-sale', 'services', 'Operating car wash businesses listed for sale — financials vary by listing.', ['Business sale'], 'Varies by business', ['car wash', 'business for sale', 'turnkey']),
  prod('Coffee Shop Business', 'businesses-for-sale', 'services', 'Coffee shop and café businesses listed for sale.', ['Business sale'], 'Varies by business', ['coffee shop', 'cafe', 'business for sale']),
  prod('Laundromat Business', 'businesses-for-sale', 'services', 'Laundromat businesses listed for sale — equipment included on many listings.', ['Business sale'], 'Varies by business', ['laundromat', 'business for sale']),
  // Mobile vendors (catalog record types)
  prod('Food Truck Booking', 'mobile-vendors', 'services', 'Food trucks available for events and regular stops — menus and schedules vary by truck.', [], 'Varies by vendor', ['food truck', 'mobile food', 'catering']),
  prod('Mobile Car Wash', 'mobile-vendors', 'services', 'Mobile car wash and detailing that comes to the customer.', [], '$40–$150 typical', ['mobile car wash', 'detailing', 'car wash']),
  prod('Mobile Pet Grooming', 'mobile-vendors', 'services', 'Pet grooming vans serving homes by appointment.', [], '$60–$120 typical', ['pet grooming', 'mobile grooming', 'dog grooming']),
  // Auctions (catalog record types)
  prod('Estate Auction Lots', 'auctions', 'services', 'Estate sale auction lots — furniture, collectibles and household goods.', ['Auction format'], 'Bidding varies', ['auction', 'estate sale', 'estate auction']),
  prod('Surplus Equipment Auction', 'auctions', 'services', 'Surplus and liquidation equipment auctions for businesses.', ['Auction format'], 'Bidding varies', ['auction', 'surplus', 'liquidation']),
];

// ─── Search engine ────────────────────────────────────────────────────────
const ALL_RECORDS = [...BUSINESSES, ...SERVICES, ...INFO, ...CATALOG_PRODUCTS];

function tokens(text) {
  return String(text || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((t) => t.length > 1);
}

function scoreRecord(rec, queryTokens, rawQuery) {
  const title = String(rec.name || rec.title || '').toLowerCase();
  const kw = (rec.keywords || []).join(' ').toLowerCase();
  const cat = String(rec.category || '').toLowerCase();
  const blurb = String(rec.blurb || '').toLowerCase();
  let score = 0;
  if (rawQuery && title.includes(rawQuery)) score += 12;
  if (rawQuery && kw.includes(rawQuery)) score += 10;
  for (const t of queryTokens) {
    if (title.split(/\s+/).includes(t)) score += 5;
    else if (title.includes(t)) score += 3;
    if (kw.includes(t)) score += 3;
    if (cat.includes(t)) score += 2;
    if (blurb.includes(t)) score += 1;
  }
  return score;
}

function locationBoost(rec, loc) {
  if (!loc) return 0;
  const cities = [rec.city, ...(rec.area || [])].filter(Boolean).map((c) => c.toLowerCase());
  const zips = rec.zips || [];
  if (loc.zip && zips.includes(loc.zip)) return 8;
  if (loc.city && cities.includes(loc.city.toLowerCase())) return 6;
  if (loc.city && rec.city && rec.city.toLowerCase() === loc.city.toLowerCase()) return 6;
  return 0;
}

/** Universal local search across products, businesses, services, info and
 *  the product catalog. Location (ZIP or city) is resolved from the query
 *  text itself or from explicit params, and local matches rank first. */
export function searchLocal(rawQ, opts = {}) {
  const q = String(rawQ || '').trim();
  const loc = resolveLocation({ q, city: opts.city, zip: opts.zip });
  const locWords = new Set();
  if (loc?.city) for (const t of tokens(loc.city)) locWords.add(t);
  if (loc?.zip) locWords.add(loc.zip);
  const queryTokens = tokens(q).filter((t) => !locWords.has(t));
  const typeFilter = opts.type ? new Set(String(opts.type).split(',')) : null;
  const catFilter = opts.category ? String(opts.category).toLowerCase() : null;
  const marketFilter = opts.market ? String(opts.market).toLowerCase() : null;
  const limit = Math.min(Math.max(parseInt(opts.limit, 10) || 20, 1), 60);

  const scored = [];
  for (const rec of ALL_RECORDS) {
    if (typeFilter && !typeFilter.has(rec.kind)) continue;
    if (catFilter && String(rec.category || '').toLowerCase() !== catFilter) continue;
    if (marketFilter && String(rec.market || '').toLowerCase() !== marketFilter) continue;
    const base = queryTokens.length ? scoreRecord(rec, queryTokens, q.toLowerCase()) : 1;
    if (queryTokens.length && base <= 0) continue;
    const boost = locationBoost(rec, loc);
    // With an explicit location, businesses/services outside it drop out;
    // products and info are location-neutral and stay.
    if (loc && (rec.kind === 'business' || rec.kind === 'service') && boost === 0 && (rec.area || []).length) continue;
    scored.push({ rec, score: base + boost });
  }
  // Uploaded catalog records (AI Search Manager upload connectors) join
  // the same ranking — labeled source 'upload' in the result view below.
  for (const rec of uploadedAsCatalogResults()) {
    if (typeFilter && !typeFilter.has(rec.kind)) continue;
    if (catFilter && String(rec.category || '').toLowerCase() !== catFilter) continue;
    if (marketFilter && String(rec.market || '').toLowerCase() !== marketFilter) continue;
    const base = queryTokens.length ? scoreRecord(rec, queryTokens, q.toLowerCase()) : 1;
    if (queryTokens.length && base <= 0) continue;
    scored.push({ rec, score: base + locationBoost(rec, loc) });
  }
  scored.sort((a, b) => b.score - a.score);
  return {
    location: loc,
    results: scored.slice(0, limit).map(({ rec, score }) => ({
      kind: rec.kind,
      slug: rec.slug,
      title: rec.name || rec.title,
      blurb: rec.blurb || null,
      market: rec.market || null,
      category: rec.category || null,
      city: rec.city || null,
      priceGuide: rec.priceGuide || null,
      attrs: rec.attrs || null,
      provider: rec.provider || null,
      phone: rec.phone || null,
      url: rec.url || null,
      verified: rec.verified || false,
      image: `/pepper-lists/catalog/img/${(SUBCATEGORIES.find((s) => s.slug === rec.category) || {}).image || 'default'}.png`,
      source: rec.source || 'database',
      score,
    })),
  };
}

export function catalogBrowse(opts = {}) {
  const catFilter = opts.category ? String(opts.category).toLowerCase() : null;
  const marketFilter = opts.market ? String(opts.market).toLowerCase() : null;
  const q = String(opts.q || '').trim();
  if (q) {
    const { results } = searchLocal(q, { ...opts, type: 'catalog' });
    return results;
  }
  return CATALOG_PRODUCTS
    .filter((p) => (!catFilter || p.category === catFilter) && (!marketFilter || p.market === marketFilter))
    .map((p) => ({
      kind: 'catalog', slug: p.slug, title: p.title, blurb: p.blurb, market: p.market,
      category: p.category, priceGuide: p.priceGuide, attrs: p.attrs,
      image: `/pepper-lists/catalog/img/${(SUBCATEGORIES.find((s) => s.slug === p.category) || {}).image || 'default'}.png`,
    }));
}

export function categoryTree() {
  const counts = {};
  for (const p of CATALOG_PRODUCTS) counts[p.category] = (counts[p.category] || 0) + 1;
  return {
    markets: MARKETS.map((m) => ({
      ...m,
      count: CATALOG_PRODUCTS.filter((p) => p.market === m.slug).length
        + BUSINESSES.filter((b) => b.market === m.slug).length
        + SERVICES.filter((s) => s.market === m.slug).length,
    })),
    subcategories: SUBCATEGORIES.map((s) => ({ ...s, count: counts[s.slug] || 0 })),
    totals: {
      catalogProducts: CATALOG_PRODUCTS.length,
      businesses: BUSINESSES.length,
      services: SERVICES.length,
      info: INFO.length,
    },
  };
}
