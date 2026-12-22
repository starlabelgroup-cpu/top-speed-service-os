/**
 * Flywheel Bridge overlay registry (Flywheel integration,
 * APR-20261222 — Owner: "Integrate it — wire Flywheel into the
 * live Service OS").
 *
 * Ads published from the Flywheel AI Advertising Platform through
 * POST /api/v1/flywheel/distribution/publish land here and are
 * merged into the live stream rotation by routes/stream.js at
 * request time. The base rotation (Racing Ads + photo masters) is
 * never modified — this list is purely additive.
 *
 * Session-scoped in memory, same honesty rule as Ad GPS and
 * AdStream OS: the overlay clears when the API instance recycles,
 * until FLYWHEEL_DATABASE_URL is configured for durable storage.
 * Nothing here invents ads: every entry arrived through the
 * staff-gated publish route with its Flywheel AdID attached.
 */
export const flywheelAds = [];
const MAX_OVERLAY = 50;

export function addFlywheelAd(ad) {
  const i = flywheelAds.findIndex((a) => a.id === ad.id);
  if (i >= 0) flywheelAds.splice(i, 1);
  flywheelAds.push(ad);
  while (flywheelAds.length > MAX_OVERLAY) flywheelAds.shift();
  return ad;
}

export function removeFlywheelAd(id) {
  const i = flywheelAds.findIndex((a) => a.id === id);
  if (i < 0) return false;
  flywheelAds.splice(i, 1);
  return true;
}
