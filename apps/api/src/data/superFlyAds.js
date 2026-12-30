/**
 * Super Fly Stream — ad catalog (PT-779, Ramone directive 2026-12-22:
 * "Upgrade fly stream to super fly stream by ad stream technologies and
 * create the Google ad system to replace fly stream on all platforms,
 * apps, websites, landing pages and city pages" + "Create clickable
 * Links for every ads in Google ads system").
 *
 * Every ad carries its own clickable landing link:
 *   click:   /api/v1/super-fly/go/<slug>   (records the click, then 302)
 *   landing: /api/v1/super-fly/ad/<slug>   (the ad's own landing page)
 *
 * Facts are the adopted rate card ONLY: $99 diagnostic credited toward
 * $210 flat labor, parts separate, 90-day parts & labor warranty,
 * Mon–Fri 8am–7pm, (844) 460-7038. No $150 installation line, no
 * same-day claim, no "licensed and insured" claim.
 */
export const SUPER_FLY_ADS = [
  {
    slug: 'refrigerator-repair-broward-county',
    headline: 'Refrigerator Repair in Broward County',
    body: 'Book appliance repair with Top Speed Appliance. $99 diagnostic credited toward $210 labor.',
    city: 'Broward County',
    service: 'Refrigerator Repair',
    campaign: 'Campaign 01',
    durationSec: 30,
  },
  {
    slug: 'ice-maker-repair-lauderdale-lakes',
    headline: 'Ice Maker Repair',
    body: 'Sponsored · Lauderdale Lakes. Book appliance repair with Top Speed Appliance.',
    city: 'Lauderdale Lakes',
    service: 'Ice Maker Repair',
    campaign: 'Campaign 01',
    durationSec: 30,
  },
  {
    slug: 'freezer-repair-lauderdale-lakes',
    headline: 'Freezer Repair in Lauderdale Lakes. Book today.',
    body: '$99 diagnostic credited toward $210 labor · 90-day parts+labor · Mon–Fri 8am–7pm · (844) 460-7038.',
    city: 'Lauderdale Lakes',
    service: 'Freezer Repair',
    campaign: 'Campaign 01',
    durationSec: 30,
  },
  {
    slug: 'washer-repair-fort-lauderdale',
    headline: 'Washer Repair in Fort Lauderdale',
    body: 'Book appliance repair with Top Speed Appliance. $99 diagnostic credited toward $210 labor.',
    city: 'Fort Lauderdale',
    service: 'Washer Repair',
    campaign: 'Campaign 01',
    durationSec: 30,
  },
  {
    // PT-881 (Ramone, 2026-12-29): Nearby Local joins the Super Fly Stream
    // rotation as a sponsored spot; url entries leave the network on click.
    slug: 'nearby-local-discovery',
    headline: 'Nearby Local \u2014 Find Local Services Near You',
    body: 'Plumbing, electrical, cleaning, locksmith, handyman, auto repair, roofing and pest control \u2014 local discovery for South Florida, powered by the Top Speed network.',
    city: 'South Florida',
    service: 'Local Discovery',
    campaign: 'Campaign 01',
    durationSec: 30,
    url: 'https://topspeedserviceos.com/nearby-local',
  },
];

export function findSuperFlyAd(slug) {
  return SUPER_FLY_ADS.find((a) => a.slug === slug) || null;
}
