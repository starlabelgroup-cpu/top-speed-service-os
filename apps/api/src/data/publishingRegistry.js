// ─── Ad Share Publishing OS registry (PT-399, 2026-12-08) ─────────
// The vocabulary of the Codex 55 Publishing OS port (publishing.py,
// read as reference, never run). Kept as data so the console, the
// service and the drill all read the same truth.

export const PUBLISHING_ITEM_STATES = ['draft', 'submitted', 'approved', 'withdrawn'];

// The starter's feed cap: the channel feed serves at most this many
// items, newest release first.
export const PUBLISHING_FEED_LIMIT = 100;

// The starter's default item window: release now, expiry +7 days.
export const PUBLISHING_DEFAULT_WINDOW_DAYS = 7;

// Field limits from the starter's clean() calls.
export const PUBLISHING_LIMITS = {
  shortText: 200,
  bodyText: 20000,
};

export const PUBLISHING_NOTE =
  'Publishing OS is the Ad Share syndication layer, ported from the Codex 55 reference implementation: channels owned by approved partners, items under admin review, per-channel permission before anything serves, and a per-channel balance ledger (records only). The feed is served from this platform to the owned surfaces — there is NO live external syndication, NO payment, and NO external publisher SDK in this build; anything beyond the feed is specification, exactly as the package’s own README states.';

export const PUBLISHING_FEED_NOTE =
  'A channel feed serves an item only when the item is approved by review, the channel owner has permitted it, the item is inside its release–expiry window, and the item’s category is not on the channel’s blocked list. Sponsored items are labelled in every payload.';
