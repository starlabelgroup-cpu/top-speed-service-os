/**
 * House promotions — the standing, owner-approved Top Speed offers that
 * ride the promotions feed ahead of Ad Studio ads (Owner directive
 * 2026-11-29: "Create apps display promotions and ads in all platforms"
 * — customer apps + all public sites, promos + approved ads).
 *
 * HONESTY RULE: every entry here is a real, live program with its real
 * terms, exactly as the Owner set them. No invented discounts, no figures
 * he has not approved. If a program ends, remove its entry — the feed
 * renders nothing for a promo that is not listed here.
 *
 * Programs (all live, see MEMORY.md):
 *  1. Referral rewards (approved 2026-11-12): the referred friend gets
 *     $25 off their first repair; the referrer earns a $25 credit per
 *     completed referral, $35 each at 5–9 referrals, $50 each at 10+,
 *     plus a $100 bonus at 10 referrals and $250 at 25; credits expire
 *     12 months after issue. The monthly cap was never set by the Owner,
 *     so no cap is stated.
 *  2. Platform review credit: $25 credit for a platform review (live,
 *     separate from the referral program).
 *  3. Residential diagnostic: $99, collected at booking, credited
 *     toward the approved repair, still due if the customer declines.
 *     RESIDENTIAL ONLY — never present this price as commercial.
 *  4. Special offer diagnostic (Owner directive 2026-12-21,
 *     APR-20261221-009 / PT-758): $90 diagnostic fee + flat $210 labor,
 *     offered as a promotion ALONGSIDE the standard $99 credited
 *     diagnostic, which remains the standing rate. The Owner did not
 *     state a credit for the $90 fee, so none is claimed.
 *
 * SERVING WINDOW (P-105 / PT-435): house promos may carry
 * startsAt/endsAt UTC instants; null means unbounded on that side.
 * The /promotions date-guard serves only in-window items.
 *
 * AUDIENCE SCOPING (P-61 / D-22, 2026-12-06): every promo carries an
 * `audience` — 'residential', 'commercial', or 'all'. The /promotions
 * feed filters by the requesting surface's audience (explicit query
 * param, else inferred from the Origin host), and the web embed
 * filters again client-side, so a residential-only offer can never
 * render on a commercial surface such as appliancepro.net.
 */
export const HOUSE_PROMOS = [
  {
    id: 'promo-referral',
    kind: 'promo',
    audience: 'all',
    advertiserName: 'Top Speed Appliance',
    headline: 'Refer a friend — you both save $25',
    copy: 'Your friend gets $25 off their first repair, and you earn a $25 credit for every completed referral — $35 each at 5–9 referrals, $50 each at 10+, with a $100 bonus at 10 and $250 at 25. Credits are good for 12 months.',
    ctaText: 'Start referring',
    ctaUrl: 'https://www.appliancereferral.com/appliance-referral',
    tag: 'Referral Program',
    startsAt: null,
    endsAt: null,
  },
  {
    id: 'promo-diagnostic',
    kind: 'promo',
    audience: 'residential',
    advertiserName: 'Top Speed Appliance',
    headline: '$99 diagnostic — credited toward your repair',
    copy: 'For homes: the $99 diagnostic is credited toward your repair when you approve it. Flat $210 labor, parts separate, and every repair is backed by our 90-day parts & labor warranty.',
    ctaText: 'Book Service',
    ctaUrl: 'https://topspeedserviceos.com/book',
    tag: 'Home Repairs',
    startsAt: null,
    endsAt: null,
  },
  {
    id: 'promo-special-90',
    kind: 'promo',
    audience: 'residential',
    advertiserName: 'Top Speed Appliance',
    headline: '$90 diagnostic — special offer',
    copy: 'Special offer for homes: $90 diagnostic fee with flat $210 labor when you book this offer. Parts separate, and every repair is backed by our 90-day parts & labor warranty. Our standard $99 diagnostic — credited toward your repair — is always available too.',
    ctaText: 'Book Service',
    ctaUrl: 'https://topspeedserviceos.com/book',
    tag: 'Special Offer',
    startsAt: null,
    endsAt: null,
  },
  {
    id: 'promo-turbo-search',
    kind: 'promo',
    audience: 'all',
    advertiserName: 'Top Speed Appliance',
    headline: 'Turbo AI — ask for anything',
    copy: 'Repairs, parts, services, how-tos and straight answers — one search across Top Speed and the web, in plain words. Free to use, no account needed. Try it right here on this site, or open the full search.',
    ctaText: 'Try Turbo AI',
    ctaUrl: 'https://turbo-ai-powered-search.vercel.app/',
    tag: 'Turbo AI',
    startsAt: null,
    endsAt: null,
  },
  {
    id: 'promo-review-credit',
    kind: 'promo',
    audience: 'all',
    advertiserName: 'Top Speed Appliance',
    headline: 'Get a $25 credit for your review',
    copy: 'Had a repair with us? Leave a review on the platform and earn a $25 credit toward your next service.',
    ctaText: 'Open the app',
    ctaUrl: 'https://topspeedserviceos.com/app',
    tag: 'Loyalty',
    startsAt: null,
    endsAt: null,
  },
];
