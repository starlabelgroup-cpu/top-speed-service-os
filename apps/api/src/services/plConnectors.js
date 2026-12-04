// ─── Pepper Lists — API Connector Setup per Category ──────────────────────
// Ramone directive 2026-12-03: "Add API connectors setup for each categories
// for future integration with providers."
//
// This is the connector REGISTRY: for every catalog category, the provider
// connectors that belong to it, what each is for, how it will authenticate,
// and which environment variables will carry its credentials when a provider
// account exists. It is a setup layer for future integrations.
//
// Honesty rules (same as the rest of the platform):
//  - A connector's status is computed from reality: CONFIGURED only when
//    its credential env vars are actually present; CONNECTED only where a
//    live integration is already proven elsewhere on the platform (the
//    Google Shopping feed and the platform Facebook connection, both
//    verified 2026-12-03); MANUAL where the provider has no public API;
//    APPLICATION_REQUIRED where the provider gates access behind an
//    application; otherwise NOT_CONNECTED. Nothing here performs a live
//    provider call, and no status claims one happened.
//  - Credential VALUES never live in code — only env var NAMES.

const CHANNEL_SET = [
  { id: 'google-shopping', name: 'Google Shopping / Merchant Center', type: 'channel', auth: 'feed', env: [], provenConnected: true,
    purpose: 'Product feed to Google Shopping (the Pepper Lists feed is live and the product is Approved).' },
  { id: 'facebook-marketplace', name: 'Facebook Marketplace & Pages', type: 'channel', auth: 'platform-account', env: [], provenConnected: true,
    purpose: 'Distribution through the platform\u2019s connected Facebook account — sellers never connect directly.' },
  { id: 'instagram', name: 'Instagram Shopping', type: 'channel', auth: 'oauth', env: ['PL_CONN_INSTAGRAM_CLIENT_ID', 'PL_CONN_INSTAGRAM_CLIENT_SECRET'], purpose: 'Product tags and posts on Instagram.' },
  { id: 'ebay', name: 'eBay', type: 'channel', auth: 'oauth', env: ['PL_CONN_EBAY_CLIENT_ID', 'PL_CONN_EBAY_CLIENT_SECRET'], purpose: 'Listings syndication to eBay.' },
  { id: 'etsy', name: 'Etsy', type: 'channel', auth: 'oauth', env: ['PL_CONN_ETSY_API_KEY'], purpose: 'Listings syndication to Etsy (handmade/vintage fit).' },
  { id: 'walmart', name: 'Walmart Marketplace', type: 'channel', auth: 'api-key', env: ['PL_CONN_WALMART_CLIENT_ID', 'PL_CONN_WALMART_CLIENT_SECRET'], purpose: 'Listings syndication to Walmart Marketplace (seller approval required by Walmart).' },
  { id: 'tiktok-shop', name: 'TikTok Shop', type: 'channel', auth: 'oauth', env: ['PL_CONN_TIKTOK_APP_KEY', 'PL_CONN_TIKTOK_APP_SECRET'], purpose: 'Listings and video commerce on TikTok Shop.' },
  { id: 'youtube', name: 'YouTube', type: 'channel', auth: 'oauth', env: ['PL_CONN_YOUTUBE_CLIENT_ID', 'PL_CONN_YOUTUBE_CLIENT_SECRET'], purpose: 'Product features on video content.' },
  { id: 'pinterest', name: 'Pinterest', type: 'channel', auth: 'oauth', env: ['PL_CONN_PINTEREST_APP_ID', 'PL_CONN_PINTEREST_APP_SECRET'], purpose: 'Product pins and catalog feed.' },
];

const SUPPLIER_SET_APPLIANCE = [
  { id: 'marcone', name: 'Marcone', type: 'supplier', auth: 'manual', env: [], manual: true,
    purpose: 'OEM appliance parts ordering. No public API — manual access on the platform by standing design.' },
  { id: 'encompass', name: 'Encompass', type: 'supplier', auth: 'application', env: ['PL_CONN_ENCOMPASS_ACCOUNT'], applicationRequired: true,
    purpose: 'OEM appliance parts. Access requires a business application and a Florida sales tax certificate.' },
  { id: 'parts-town', name: 'Parts Town', type: 'supplier', auth: 'account', env: ['PL_CONN_PARTSTOWN_ACCOUNT'], purpose: 'OEM parts ordering on the platform\u2019s account.' },
  { id: 'sears-marketplace', name: 'Sears Marketplace (seller)', type: 'channel', auth: 'seller-account', env: ['PL_CONN_SEARS_SELLER_KEY'], applicationRequired: true,
    purpose: 'The parts SELLING division\u2019s channel — seller application is the owner\u2019s step (EIN + banking).' },
];

const SERVICE_SET = [
  { id: 'google-business-profile', name: 'Google Business Profile', type: 'leads', auth: 'oauth', env: ['PL_CONN_GBP_CLIENT_ID', 'PL_CONN_GBP_CLIENT_SECRET'], purpose: 'Local discovery, reviews and lead actions for service businesses.' },
  { id: 'bing-places', name: 'Bing Places', type: 'leads', auth: 'account', env: ['PL_CONN_BINGPLACES_ACCOUNT'], purpose: 'Local discovery on Bing for service businesses.' },
  { id: 'twilio', name: 'Twilio (ISV)', type: 'communications', auth: 'api-key', env: ['PL_CONN_TWILIO_ACCOUNT_SID', 'PL_CONN_TWILIO_AUTH_TOKEN'],
    purpose: 'Platform-grade phone and SMS — ISV architecture decided 2026-12-03; per-company subaccounts when the master account exists.' },
  { id: 'zapier', name: 'Zapier', type: 'automation', auth: 'platform-account', env: [], provenConnected: true,
    purpose: 'Workflow automation — the account is connected; lead workflows wire per business.' },
];

const DATA_SET = [
  { id: 'product-data', name: 'Product Data Provider (to be selected)', type: 'data', auth: 'api-key', env: ['PL_CONN_PRODUCTDATA_API_KEY'], setupOnly: true,
    purpose: 'Barcode/UPC and product-attribute enrichment for the AI catalog — provider slot reserved; selection is the owner\u2019s call.' },
  { id: 'openai', name: 'OpenAI', type: 'ai', auth: 'platform-account', env: [], provenConnected: true,
    purpose: 'AI identification, descriptions and search embeddings — connected platform-wide.' },
];

// Category → connector set. Retail-style categories share the commerce
// channel set + the data/AI set; appliances add the parts suppliers;
// services use the service set; wholesale adds the Sears seller channel.
export const CATEGORY_CONNECTORS = {
  'appliances': [...SUPPLIER_SET_APPLIANCE, ...CHANNEL_SET, ...DATA_SET],
  'electronics': [...CHANNEL_SET, ...DATA_SET],
  'furniture': [...CHANNEL_SET, ...DATA_SET],
  'home-garden': [...CHANNEL_SET, ...DATA_SET],
  'clothing': [...CHANNEL_SET, ...DATA_SET],
  'tools': [...CHANNEL_SET, ...DATA_SET],
  'auto': [...CHANNEL_SET, ...DATA_SET],
  'sporting': [...CHANNEL_SET, ...DATA_SET],
  'toys': [...CHANNEL_SET, ...DATA_SET],
  'health-beauty': [...CHANNEL_SET, ...DATA_SET],
  'wholesale': [
    { id: 'sears-marketplace', name: 'Sears Marketplace (seller)', type: 'channel', auth: 'seller-account', env: ['PL_CONN_SEARS_SELLER_KEY'], applicationRequired: true, purpose: 'Wholesale and parts selling channel — seller application is the owner\u2019s step.' },
    ...CHANNEL_SET, ...DATA_SET,
  ],
  'rentals': [...CHANNEL_SET, ...SERVICE_SET],
  'services': [...SERVICE_SET, ...CHANNEL_SET],
};

export function connectorStatus(connector) {
  if (connector.manual) return 'MANUAL';
  if (connector.provenConnected) return 'CONNECTED';
  if (connector.setupOnly) return 'SETUP_ONLY';
  const env = connector.env || [];
  if (env.length && env.every((k) => String(process.env[k] || '').trim())) return 'CONFIGURED';
  if (connector.applicationRequired) return 'APPLICATION_REQUIRED';
  return 'NOT_CONNECTED';
}

export function connectorsByCategory() {
  return Object.entries(CATEGORY_CONNECTORS).map(([category, list]) => ({
    category,
    connectors: list.map((c) => ({
      id: c.id, name: c.name, type: c.type, auth: c.auth, purpose: c.purpose,
      envRequired: c.env || [], status: connectorStatus(c),
    })),
  }));
}

export function allConnectors() {
  const seen = new Map();
  for (const list of Object.values(CATEGORY_CONNECTORS)) {
    for (const c of list) if (!seen.has(c.id)) seen.set(c.id, c);
  }
  return [...seen.values()].map((c) => ({
    id: c.id, name: c.name, type: c.type, auth: c.auth, purpose: c.purpose,
    envRequired: c.env || [], status: connectorStatus(c),
    categories: Object.entries(CATEGORY_CONNECTORS).filter(([, l]) => l.some((x) => x.id === c.id)).map(([k]) => k),
  }));
}
