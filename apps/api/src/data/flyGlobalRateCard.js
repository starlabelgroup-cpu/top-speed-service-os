// ─── FLY Global proposed rate card (PT-376, 2026-12-08) ─────────────────
// The Fly Global Master Blueprint's price tables, stored as data ONLY.
// Every table is labeled PROPOSED: the blueprint states all prices,
// targets and examples are illustrative, the sections carry COMPETING
// variants of the same tiers, and no value here has been selected by
// the Owner. NO value from this file is used in any computation — serving,
// ledger, consent, message and reconciliation math uses only the
// per-campaign inputs recorded on the campaign itself. This card joins
// the PT-375 card under the same standing flag (PT-376 flag F1): FLY
// pricing is unselected until the Owner selects it.

export const FLY_GLOBAL_RATE_CARD_STATUS = 'PROPOSED';
export const FLY_GLOBAL_RATE_CARD_SOURCE = 'Fly Global Master Blueprint (TeleFly 1.0–10.0) §§01–03, 05–06, 08–10 — illustrative, competing proposals, not selected';

export const FLY_GLOBAL_RATE_CARD = {
  status: FLY_GLOBAL_RATE_CARD_STATUS,
  source: FLY_GLOBAL_RATE_CARD_SOURCE,
  usedInComputation: false,
  // Array shape (title + rows of [label, value]) — the console renders
  // these tables verbatim under the PROPOSED banner.
  tables: [
    {
      title: 'TeleFly initial tiers (§01)',
      rows: [
        ['Tier 1', '$29/mo'],
        ['Tier 2', '$99/mo'],
        ['Tier 3', '$249/mo'],
        ['Tier 4', '$499/mo'],
        ['Tier 5', '$999+/mo'],
      ],
    },
    {
      title: 'Seven-day $50 test split (§01)',
      rows: [
        ['Websites', '$15'],
        ['Opt-in SMS', '$10'],
        ['Apps', '$10'],
        ['Digital flyers', '$10'],
        ['Testing', '$5'],
        ['Total', '$50 over 7 days'],
      ],
    },
    {
      title: 'Campaign packages (§02)',
      rows: [
        ['Starter', '$10 / 24h'],
        ['Boost', '$25 / 3d'],
        ['City', '$50 / 7d'],
        ['Reach', '$100 / 14d'],
        ['Business', '$250 / 30d'],
        ['Regional', '$500 / 30d'],
        ['Enterprise', '$1500+'],
        ['Agency', '$5000+'],
      ],
    },
    {
      title: 'Monthly tiers — telecom grid (§03)',
      rows: [
        ['Phone Basic', '$19/mo'],
        ['Pro', '$49/mo'],
        ['CRM', '$49/mo'],
        ['Marketing', '$99/mo'],
        ['Contact Center', '$149/mo'],
        ['AI Business', '$199/mo'],
        ['Office', '$299+/mo'],
        ['Agency', '$499+/mo'],
        ['Enterprise', '$999+/mo'],
        ['WhiteLabel', '$1499+/mo'],
        ['Regional', '$2500+/mo'],
      ],
    },
    {
      title: 'Product prices (§05)',
      rows: [
        ['Card', '$9/mo'],
        ['Channel', '$19/mo'],
        ['Phone', '$29/mo'],
        ['CRM / SMS Pro / Stream', '$49/mo'],
        ['Campaign', '$99/mo'],
        ['Connect', '$149/mo'],
        ['AI Reception', '$199/mo'],
        ['Office', '$299/mo'],
        ['Industry', '$399/mo'],
        ['Agency', '$499/mo'],
        ['Enterprise', '$999/mo'],
        ['WhiteLabel', '$1499/mo'],
        ['Regional', '$2500/mo'],
      ],
    },
    {
      title: 'Bundles 360 (§06)',
      rows: [
        ['Presence', '$19/mo'],
        ['Connect', '$79/mo'],
        ['Growth', '$149/mo'],
        ['Commerce', '$199/mo'],
        ['Automation', '$249/mo'],
        ['Business 360', '$399/mo'],
        ['Office 360', '$699+/mo'],
        ['Agency 360', '$999+/mo'],
        ['Network 360', '$2499+/mo'],
      ],
    },
    {
      title: 'Storefront packs (§08)',
      rows: [
        ['Starter', '$10'],
        ['Flyer', '$25'],
        ['City', '$50'],
        ['Growth', '$100'],
        ['Video', '$150'],
        ['Lead', '$250'],
        ['Business', '$500'],
        ['Enterprise', '$1500'],
      ],
    },
    {
      title: 'Signal network subscriptions (§09)',
      rows: [
        ['Profile', '$9/mo'],
        ['Transmitter Basic', '$19/mo'],
        ['Transmitter Pro', '$49/mo'],
        ['Local', '$79/mo'],
        ['Campaign', '$99/mo'],
        ['Communications', '$149/mo'],
        ['Marketing', '$249/mo'],
        ['Business', '$399/mo'],
        ['Office', '$799+/mo'],
        ['Agency', '$999+/mo'],
        ['Regional', '$2499+/mo'],
      ],
    },
    {
      title: 'FlyBurst (§10)',
      rows: [
        ['Burst 1h', '$5'],
        ['Burst 3h', '$10'],
        ['Burst 12h', '$20'],
        ['Burst 24h', '$25'],
        ['Burst 3d', '$75'],
        ['Burst 7d', '$150'],
        ['Burst regional', '$500'],
        ['Burst enterprise', '$1000+'],
      ],
    },
    {
      title: 'Memberships (§10)',
      rows: [
        ['Free', '$0'],
        ['Basic', '$19/mo'],
        ['Local', '$49/mo'],
        ['Growth', '$99/mo'],
        ['Professional', '$199/mo'],
        ['Business', '$399/mo'],
        ['Enterprise', '$999/mo'],
        ['Agency', '$1499/mo'],
        ['Regional', '$2499/mo'],
        ['National', '$9999+/mo'],
      ],
    },
  ],
};
