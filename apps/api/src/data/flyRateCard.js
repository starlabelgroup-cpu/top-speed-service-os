// ─── FLY proposed rate card (PT-375, 2026-12-08) ─────────────────────────
// The FLY Master Blueprint's pricing tables, stored as data ONLY.
// Every table is labeled PROPOSED: the blueprint states all prices are
// hypothetical, that competing proposals require validation and final
// selection, and that no value here has been selected by the Owner.
// NO value from this file is used in any computation — serving, ledger
// and reconciliation math uses only the per-campaign inputs
// (target / budgetCents / cpmCents) recorded on the campaign itself.

export const FLY_RATE_CARD_STATUS = 'PROPOSED';
export const FLY_RATE_CARD_SOURCE = 'FLY Master Blueprint §04 — hypothetical, competing proposals, not selected';

export const FLY_RATE_CARD = {
  status: FLY_RATE_CARD_STATUS,
  source: FLY_RATE_CARD_SOURCE,
  usedInComputation: false,
  tables: {
    cpmTiers: {
      note: 'Standard test CPM $5. Typical durations 3/7/14/30 days; capacity dependent.',
      standardCpmCents: 500,
      tiers: [
        { name: 'Mini', impressions: 1000, priceCents: 500 },
        { name: 'Starter', impressions: 5000, priceCents: 2500 },
        { name: 'City', impressions: 10000, priceCents: 5000 },
        { name: 'Boost', impressions: 25000, priceCents: 12500 },
        { name: 'Pro', impressions: 50000, priceCents: 25000 },
        { name: 'Max', impressions: 100000, priceCents: 50000 },
        { name: 'Mega', impressions: 500000, priceCents: 250000 },
        { name: 'Ultra', impressions: 1000000, priceCents: 500000 },
      ],
    },
    serviceClasses10k: {
      note: 'Per 10,000-impression service classes.',
      classes: [
        { name: 'Economy', duration: '14d', priceCents: 3500 },
        { name: 'Standard', duration: '7d', priceCents: 5000 },
        { name: 'Express', duration: '3d', priceCents: 7500 },
        { name: 'Rush', duration: '48h', priceCents: 8500 },
        { name: 'Priority', duration: '24h', priceCents: 10000 },
        { name: 'Premium', duration: null, priceCents: 15000 },
        { name: 'Exclusive', duration: null, priceCents: null, note: 'custom' },
      ],
    },
    wholesale: {
      note: 'Wholesale $3.50 CPM; retail spread $1.50 CPM before costs.',
      cpmCents: 350,
      retailSpreadCpmCents: 150,
      tiers: [
        { impressions: 100000, priceCents: 35000 },
        { impressions: 500000, priceCents: 175000 },
        { impressions: 1000000, priceCents: 350000 },
        { impressions: 5000000, priceCents: 1750000 },
        { impressions: 10000000, priceCents: 3500000 },
        { impressions: 100000000, priceCents: 35000000 },
      ],
    },
    placementWeeklyTests: {
      note: 'Weekly placement test prices; takeover priced per day.',
      placements: [
        { name: 'tile', priceCents: 1000 },
        { name: 'ribbon', priceCents: 2000 },
        { name: 'panel', priceCents: 3500 },
        { name: 'banner', priceCents: 5000 },
        { name: 'hero', priceCents: 10000 },
        { name: 'cover', priceCents: 15000 },
        { name: 'takeover', priceCents: 25000, per: 'day' },
        { name: 'spotlight', priceCents: 7500 },
        { name: 'stream prime', priceCents: 12500 },
        { name: 'wall feature', priceCents: 5000 },
        { name: 'search top', priceCents: 10000 },
        { name: 'box', priceCents: 5000 },
        { name: 'screen prime', priceCents: 15000 },
      ],
    },
    subscriptionFamilies: {
      flyAlwaysDaily: {
        note: 'FlyAlways daily price points, shown per 30 days.',
        tiers: [
          { dailyCents: 100, per30DaysCents: 3000 },
          { dailyCents: 300, per30DaysCents: 9000 },
          { dailyCents: 500, per30DaysCents: 15000 },
          { dailyCents: 1000, per30DaysCents: 30000 },
          { dailyCents: 2500, per30DaysCents: 75000 },
          { dailyCents: 5000, per30DaysCents: 150000 },
        ],
      },
      standardMonthly: [
        { name: 'Starter', priceCents: 2500, impressions: 5000 },
        { name: 'Local', priceCents: 5000, impressions: 10000 },
        { name: 'Growth', priceCents: 10000, impressions: 20000 },
        { name: 'Business', priceCents: 25000, impressions: 50000 },
        { name: 'Pro', priceCents: 50000, impressions: 100000 },
        { name: 'Elite', priceCents: 100000, impressions: 200000 },
        { name: 'Enterprise', priceCents: 250000, impressions: 500000 },
        { name: 'Corporate', priceCents: 500000, impressions: 1000000 },
      ],
      earlierAlternativesMonthly: [
        { priceCents: 4900, impressions: 9800 },
        { priceCents: 9900, impressions: 19800 },
        { priceCents: 19900, impressions: 39800 },
        { priceCents: 49900, impressions: 99800 },
        { priceCents: 99900, impressions: 199800 },
        { priceCents: 249900, impressions: 499800 },
      ],
      flyPass: [
        { name: 'Consumer', priceCents: 0 },
        { name: 'Plus', priceCents: 499 },
        { name: 'Premium', priceCents: 999 },
        { name: 'Family', priceCents: 1499 },
        { name: 'Business', priceCents: 2900 },
        { name: 'Pro', priceCents: 4900 },
      ],
      flyCloudMonthly: [
        { name: 'starter', priceCents: 4900 },
        { name: 'business', priceCents: 9900 },
        { name: 'agency', priceCents: 29900 },
        { name: 'publisher', priceCents: 39900 },
        { name: 'distributor', priceCents: 49900 },
        { name: 'enterprise', priceCents: 99900 },
        { name: 'white label', priceCents: 149900 },
        { name: 'global', priceCents: 299900, note: '2999+; inventory separate' },
      ],
      industryTestsMonthly: [
        { industry: 'appliance', priceCents: 9900 },
        { industry: 'restaurant', priceCents: 14900 },
        { industry: 'grocery', priceCents: 19900 },
        { industry: 'auto', priceCents: 14900 },
        { industry: 'property', priceCents: 19900 },
        { industry: 'retail', priceCents: 14900 },
        { industry: 'contractor', priceCents: 19900 },
        { industry: 'recruitment', priceCents: 9900 },
        { industry: 'fashion', priceCents: 14900 },
        { industry: 'enterprise', priceCents: 99900, note: '999+' },
      ],
    },
    creativeStartingPrices: {
      note: 'Creative starting prices; earlier creator alternatives listed separately as competing proposals.',
      items: [
        { name: 'card', priceCents: 1000 },
        { name: 'poster', priceCents: 2000 },
        { name: 'banner', priceCents: 2500 },
        { name: 'motion', priceCents: 5000 },
        { name: 'reel', priceCents: 7500 },
        { name: 'video', priceCents: 15000 },
        { name: 'catalog', priceCents: 19900 },
        { name: 'minisite', priceCents: 29900 },
        { name: 'brand', priceCents: 49900 },
        { name: 'campaign', priceCents: 99900 },
      ],
      earlierCreatorAlternatives: [
        { name: 'static', priceCents: 1500 },
        { name: 'animated', priceCents: 3500 },
        { name: 'interactive', priceCents: 5000 },
        { name: 'video', priceCents: 10000 },
        { name: 'catalog', priceCents: 15000 },
        { name: 'brand', priceCents: 25000 },
        { name: 'monthly', priceCents: 9900 },
      ],
    },
    launchPackages: {
      packages: [
        { priceCents: 4900, impressions: 5000 },
        { priceCents: 9900, impressions: 10000 },
        { priceCents: 19900, impressions: 25000 },
        { priceCents: 39900, impressions: 50000 },
        { priceCents: 79900, impressions: 100000 },
      ],
      printHybrids: [
        { printCopies: 250, impressions: 5000, priceCents: 14900 },
        { printCopies: 500, impressions: 10000, priceCents: 29900 },
        { printCopies: 1000, impressions: 25000, priceCents: 59900 },
        { printCopies: 2500, impressions: 50000, priceCents: 129900 },
        { printCopies: 5000, impressions: 100000, priceCents: 249900 },
      ],
    },
    leadTestRanges: {
      note: 'Lead price test ranges in cents.',
      ranges: [
        { vertical: 'appliance', minCents: 500, maxCents: 2000 },
        { vertical: 'tire', minCents: 500, maxCents: 1500 },
        { vertical: 'HVAC', minCents: 1500, maxCents: 5000 },
        { vertical: 'plumbing', minCents: 1000, maxCents: 4000 },
        { vertical: 'home improvement', minCents: 2000, maxCents: 7500 },
        { vertical: 'commercial', minCents: 2500, maxCents: 10000 },
        { vertical: 'retail', minCents: 100, maxCents: 500 },
      ],
    },
  },
};
