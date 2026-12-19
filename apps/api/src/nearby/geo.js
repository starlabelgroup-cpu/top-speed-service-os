import { territoryByCity, findTerritoryInText } from './territories.js';

/**
 * NEARBY — GEO AI (geographic territory matching).
 *
 * SPEC §2 rule, enforced here: "The AI must not claim that a
 * person lives in a particular city unless the source provides
 * that information." A territory matches only on location data the
 * signal actually carries — an explicit city field, a city named
 * in the text, or an explicit ZIP field. Anything else is
 * NO_LOCATION, and the opportunity says so instead of guessing.
 */
export function matchTerritory({ text = '', city = null, zip = null } = {}) {
  const cityTerritory = territoryByCity(city);
  if (cityTerritory) {
    return { territory: cityTerritory, matchedBy: 'CITY_FIELD', locationConfidence: 'HIGH', providedLocation: { city, zip: zip || null } };
  }
  const textTerritory = findTerritoryInText(text);
  if (textTerritory) {
    return { territory: textTerritory, matchedBy: 'TEXT_CITY', locationConfidence: 'MEDIUM', providedLocation: { city: textTerritory.city, zip: zip || null } };
  }
  if (zip) {
    // A ZIP was provided but per-zone ZIP tables are not in the
    // record — the location is recorded, no territory is claimed.
    return { territory: null, matchedBy: null, locationConfidence: 'LOW', providedLocation: { city: city || null, zip } };
  }
  return { territory: null, matchedBy: null, locationConfidence: 'NONE', providedLocation: { city: city || null, zip: null } };
}

/** Geographic-match factor (0..1) for the scoring model. */
export function geographicFactor(geo) {
  if (geo.territory) return 1;
  if (geo.locationConfidence === 'LOW') return 0.25;
  return 0;
}
