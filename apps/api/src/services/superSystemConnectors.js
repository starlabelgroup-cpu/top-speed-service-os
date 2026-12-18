// ─── Super System upload connectors (the Owner, 2026-12-04) ──────────────────
// An upload connector is how a brand's data flows INTO the one system:
// its ads account (Pepper's MCP/Ryze pipe), its Gmail, its website booking
// feed, its product/listing feed, its social profiles, its GBP profile
// and its reviews. Every brand row carries every connector with its TRUE
// state — CONNECTED only where the pipe really works today,
// ACCOUNT_EXISTS where the account is real but the pipe is not wired,
// TO_CREATE everywhere else. Nothing is dressed up.

export const CONNECTOR_TYPES = [
  { id: 'ads', name: 'Google Ads account', note: 'Campaigns, budgets and results through the Ads API MCP connector + Ryze.' },
  { id: 'gmail', name: 'Gmail inbox', note: 'The brand mailbox — leads, verifications and provider mail.' },
  { id: 'booking', name: 'Website booking feed', note: 'The brand site books into the one Service OS (Book OS + CRM) with attribution.' },
  { id: 'productFeed', name: 'Product / listing feed', note: 'Catalog and listing uploads (Merchant Center, Sales OS, Pepper Lists feeds).' },
  { id: 'facebook', name: 'Facebook', note: 'The brand Page/profile for posts, Marketplace and recovery conversations.' },
  { id: 'instagram', name: 'Instagram', note: 'The brand Instagram for posts and reels.' },
  { id: 'gbp', name: 'Google Business Profile', note: 'The brand\u2019s Maps/Search profile — posts, photos, reviews, booking link.' },
  { id: 'reviews', name: 'Reviews feed', note: 'Review capture and responses wired to the review platform.' },
];

const C = 'CONNECTED', E = 'ACCOUNT_EXISTS', T = 'TO_CREATE';

// Per-brand connector states, from the platform's verified facts (2026-12-04).
export const BRAND_CONNECTORS = {
  'Total Home Appliance Repair': { ads: C, gmail: E, booking: C, productFeed: T, facebook: T, instagram: T, gbp: T, reviews: T },
  'Top Speed Appliance (flagship)': { ads: E, gmail: C, booking: C, productFeed: C, facebook: C, instagram: E, gbp: C, reviews: C },
  'US1 Appliance (Repair)': { ads: T, gmail: T, booking: C, productFeed: T, facebook: T, instagram: T, gbp: T, reviews: T },
  'US1 Appliances (Sales)': { ads: T, gmail: T, booking: C, productFeed: E, facebook: T, instagram: T, gbp: T, reviews: T },
  'Appliance Pro': { ads: T, gmail: T, booking: C, productFeed: T, facebook: T, instagram: T, gbp: T, reviews: T },
  'Appliance Connect': { ads: T, gmail: T, booking: C, productFeed: T, facebook: T, instagram: T, gbp: T, reviews: T },
  'Appliance Referral': { ads: T, gmail: T, booking: T, productFeed: T, facebook: T, instagram: T, gbp: T, reviews: T },
  'Broward Appliance Source': { ads: T, gmail: T, booking: T, productFeed: T, facebook: T, instagram: T, gbp: T, reviews: T },
  'Florida Appliance Repair': { ads: T, gmail: T, booking: T, productFeed: T, facebook: T, instagram: T, gbp: T, reviews: T },
  'Max Appliance': { ads: T, gmail: T, booking: T, productFeed: T, facebook: T, instagram: T, gbp: T, reviews: T },
  'Appliance Fix': { ads: T, gmail: T, booking: T, productFeed: T, facebook: T, instagram: T, gbp: T, reviews: T },
  'Appliance Man': { ads: T, gmail: T, booking: T, productFeed: T, facebook: T, instagram: T, gbp: T, reviews: T },
  'Appliance Plug': { ads: T, gmail: T, booking: T, productFeed: T, facebook: T, instagram: T, gbp: T, reviews: T },
  'Fix My Appliance FL': { ads: T, gmail: T, booking: T, productFeed: T, facebook: T, instagram: T, gbp: T, reviews: T },
};

export function superSystemConnectors() {
  const rows = Object.entries(BRAND_CONNECTORS).map(([brand, states]) => ({
    brand,
    connectors: CONNECTOR_TYPES.map((t) => ({ id: t.id, name: t.name, state: states[t.id] || T })),
    connectedCount: Object.values(states).filter((s) => s === C).length,
  }));
  return {
    generatedAt: new Date().toISOString(),
    types: CONNECTOR_TYPES,
    rows,
    rule: 'A connector shows CONNECTED only when data really flows through it today. Creating the missing accounts is the per-brand sequence on the Super System console — Gmail and verifications are the Owner\u2019s steps; Pepper wires and verifies each pipe after.',
  };
}
