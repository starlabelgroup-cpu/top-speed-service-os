/**
 * Low Fly Stream — ad catalog (PT-786, Ramone directive 2026-12-23:
 * take the OLD Fly Stream setup and create a separate ad stream system
 * for low-visibility partner websites — local news outlets and local
 * websites — branded "Low Fly Stream", tracking on everything, kept
 * separate from Super Fly Stream, which stays the flagship / Google
 * Ads tier).
 *
 * Every ad carries its own tracked links, per partner:
 *   click:   /api/v1/low-fly/go/<slug>?p=<partnerCode>   (records the
 *            click in Ad GPS, then 302 to the landing page)
 *   landing: /api/v1/low-fly/ad/<slug>?p=<partnerCode>   (the ad's own
 *            landing page, impression recorded)
 *   convert: /api/v1/low-fly/convert/<slug>?p=<partnerCode>
 *            (records the booking event, then 302 to booking with
 *            UTM attribution for the partner)
 *
 * Facts are the adopted rate card ONLY: $99 diagnostic credited toward
 * $210 flat labor, parts separate, 90-day parts & labor warranty,
 * Mon–Fri 8am–7pm, (844) 460-7038. No $150 installation line, no
 * same-day claim, no "licensed and insured" claim.
 */
export const LOW_FLY_ADS = [
  {
    slug: 'refrigerator-repair-broward-county',
    headline: 'Refrigerator Repair in Broward County',
    body: 'Book appliance repair with Top Speed Appliance. $99 diagnostic credited toward $210 labor.',
    city: 'Broward County',
    service: 'Refrigerator Repair',
    campaign: 'Low Fly 01',
    durationSec: 30,
  },
  {
    slug: 'ice-maker-repair-lauderdale-lakes',
    headline: 'Ice Maker Repair',
    body: 'Sponsored · Lauderdale Lakes. Book appliance repair with Top Speed Appliance.',
    city: 'Lauderdale Lakes',
    service: 'Ice Maker Repair',
    campaign: 'Low Fly 01',
    durationSec: 30,
  },
  {
    slug: 'freezer-repair-lauderdale-lakes',
    headline: 'Freezer Repair in Lauderdale Lakes. Book today.',
    body: '$99 diagnostic credited toward $210 labor · 90-day parts+labor · Mon–Fri 8am–7pm · (844) 460-7038.',
    city: 'Lauderdale Lakes',
    service: 'Freezer Repair',
    campaign: 'Low Fly 01',
    durationSec: 30,
  },
  {
    slug: 'washer-repair-fort-lauderdale',
    headline: 'Washer Repair in Fort Lauderdale',
    body: 'Book appliance repair with Top Speed Appliance. $99 diagnostic credited toward $210 labor.',
    city: 'Fort Lauderdale',
    service: 'Washer Repair',
    campaign: 'Low Fly 01',
    durationSec: 30,
  },
];

export function findLowFlyAd(slug) {
  return LOW_FLY_ADS.find((a) => a.slug === slug) || null;
}
