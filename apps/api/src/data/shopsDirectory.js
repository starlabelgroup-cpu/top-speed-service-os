// Appliance Express — Shops & Stores directory (Area 155, the Owner
// 2026-12-18 02:31-02:32 EST: "Connect all shop to appliance plus store
// and appliance Express by Top Speed Appliances" — decision: BOTH;
// expansions: all apps, all websites, all platforms, all landing pages
// and city pages).
//
// The single registry of the ecosystem's REAL shops. Every entry below
// was verified against a live surface on 2026-12-18 before it was
// written here — no shop is invented, no inventory, price or stock is
// claimed that the shop itself does not publish. Shops with no live
// inventory say so in their status line, in their own words as closely
// as the surface states them.
//
// THE CONNECTION (what "connected" means, per shop):
//   1. The shop is listed in this directory, served at
//      GET /api/v1/appliance-express and rendered at /appliance-express.
//   2. The shop is listed in the Connected Shops directory inside the
//      Appliance Plus store (appliance-plus-app.vercel.app).
//   3. Each shop card links to the shop's OWN page (deep-link rule —
//      never a generic home), and shop surfaces that are ours to edit
//      carry an "Also at Appliance Plus / Appliance Express" entry.
//   Payments and checkout stay wherever they already live — this is a
//   connection + storefront layer, not a checkout migration.
//
// Appliance Plus Air LLC stays a separate company: this directive
// connects SHOPS into its store at the shop/store level only. Nothing
// here merges companies or puts Appliance Plus branding across Top
// Speed surfaces. Appliance Express is a Top Speed Appliances
// storefront.

export const SHOPS_AREA = 155;

export const APPLIANCE_PLUS = {
  id: 'appliance-plus',
  name: 'Appliance Plus — Store + Parts Supply',
  role: 'anchor-store',
  sells: 'Appliances and parts — store, parts supply, pro wholesale, trade, rental and care, from the Top Speed network store.',
  category: 'Appliances & Parts',
  url: 'https://appliance-plus-app.vercel.app',
  door: 'customer + trade',
  status: 'Store live — the catalog is empty until real, verified stock loads; Appliance Plus publishes no fabricated inventory, prices or reviews.',
  cities: ['Lauderhill', 'Lauderdale Lakes', 'Coral Springs', 'Pompano Beach'],
  cityNote: 'Florida rollout cities named by the store itself (rollout planned).',
};

export const APPLIANCE_EXPRESS = {
  id: 'appliance-express',
  name: 'Appliance Express by Top Speed Appliances',
  role: 'anchor-storefront',
  sells: 'Every connected Top Speed shop in one store directory — appliances, parts, marketplace sellers, live shopping, video shopping, local hubs and partner shops.',
  category: 'All Shops',
  url: 'https://topspeedserviceos.com/appliance-express',
  door: 'customer',
  status: 'Live — this directory.',
  cities: [],
  cityNote: '',
};

export const SHOPS = [
  {
    id: 'livesphere',
    name: 'LiveSphere — Live Shopping',
    sells: 'Live shopping sessions, stores and auctions — watch live and shop the stores.',
    category: 'Live Shopping',
    url: 'https://livesphere-bay.vercel.app',
    door: 'customer',
    status: 'Live — already linked from Appliance Plus and the Appliance Pro network; now listed in both store directories.',
    cities: [],
  },
  {
    id: 'pepper-lists',
    name: 'Pepper Lists',
    sells: 'Marketplace shops and sellers — products, services and businesses; Sell, Post and Book from one account.',
    category: 'Marketplace',
    url: 'https://pepperlists.com',
    door: 'customer',
    status: 'Marketplace live — the live feed opens with the marketplace launch; sellers post through Pepper, nothing lists without the seller\u2019s yes.',
    cities: [],
  },
  {
    id: 'speedy-video-shop',
    name: 'Speedy Video Shop',
    sells: 'Shopping inside Speedy Video — parts and products from real repair, restoration and smart-home videos.',
    category: 'Video Shopping',
    url: 'https://topspeedserviceos.com/speedy-video',
    door: 'customer',
    status: 'Live surface — the catalogue launched empty on purpose: no fake views, no padded numbers, no invented products.',
    cities: [],
  },
  {
    id: 'marketplace-tv',
    name: 'Appliance Marketplace TV',
    sells: 'The marketplace channel of Top Speed 360 — shop programming and marketplace features.',
    category: 'Video Shopping',
    url: 'https://topspeedserviceos.com/appliance-marketplace-tv',
    door: 'customer',
    status: 'Channel live — catalogue starts empty; licensed content only, nothing fabricated.',
    cities: [],
  },
  {
    id: 'speedstation',
    name: 'SpeedStation Hubs',
    sells: 'Physical hub shops — Square kiosk, flyer display, PulseStream screen and BookPOS point at partner locations.',
    category: 'Local Hubs',
    url: 'https://topspeedserviceos.com/speedstation',
    door: 'customer',
    status: 'System live — locations open: 0. No hub is listed as open until a real site and permission exist.',
    cities: [],
  },
  {
    id: 'pulsestreet-shops',
    name: 'PulseStreet Partner Shops',
    sells: 'Street-level partner shops and displays on the PulseStreet network.',
    category: 'Partner Shops',
    url: 'https://topspeedserviceos.com/pulsestreet-marketing',
    door: 'customer',
    status: 'Network live — partner shops live: 0, locations: 0, spend $0.',
    cities: [],
  },
  {
    id: 'flystream-shops',
    name: 'FlyStream Partner Shops',
    sells: 'Partner shops carrying the FlyStream embed network — Top Speed offers on partner surfaces, 70/30 partner share.',
    category: 'Partner Shops',
    url: 'https://topspeedserviceos.com/flystream-os',
    door: 'customer',
    status: 'Network live — partners live: 0. Partner stock is ready; nothing has been sent or launched to a partner.',
    cities: [],
  },
];

export const SHOP_CATEGORIES = [
  'Appliances & Parts',
  'Marketplace',
  'Live Shopping',
  'Video Shopping',
  'Local Hubs',
  'Partner Shops',
];

export const SHOPS_DIRECTORY = {
  area: SHOPS_AREA,
  name: 'Appliance Express by Top Speed Appliances',
  tagline: 'Every Top Speed shop. One store.',
  stores: [APPLIANCE_PLUS, APPLIANCE_EXPRESS],
  shops: SHOPS,
  categories: SHOP_CATEGORIES,
  counts: {
    anchorStores: 2,
    connectedShops: SHOPS.length,
    shopsWithLiveInventory: 0,
    partnerShopsLive: 0,
    hubLocationsOpen: 0,
    spend: 0,
  },
  honestNote:
    'Directory state at build (2026-12-18): the Appliance Plus catalog and the video-shopping catalogues are empty until real, verified stock loads — that is the shops\u2019 own published state, carried here unchanged. No product, price, stock level or review is invented anywhere in this directory.',
  connectionRule:
    'Every card lands on the shop\u2019s own page. Checkout stays where it already lives. Pepper Lists keeps its independence: it is connected by directory listing and promotional links, never woven into Top Speed menus.',
};
