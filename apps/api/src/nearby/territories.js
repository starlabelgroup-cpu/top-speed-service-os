/**
 * NEARBY — GEOGRAPHIC ZONES (SPEC §2 + §16).
 *
 * The 12 zones for the initial Broward deployment, recorded
 * verbatim from the Owner's paste (SPEC §16, under Nearby Radar).
 * Each territory carries its own monitoring rules, alerts, campaign
 * assignments, and lead statistics (the Owner's per-territory rule).
 *
 * Zones are MONITORING territories. Monitoring a city is not a
 * claim to serve it, and no public surface says otherwise. ZIP
 * lists per zone are NOT in the record — the only ZIP the paste
 * names is the §2 alert-rule example (33313) — so zones match on
 * the city a source actually provides, plus an explicit ZIP when
 * one is supplied with a signal; per-zone ZIP tables arrive with
 * the Owner's code files.
 */

export const TERRITORIES = [
  'Lauderhill',
  'Sunrise',
  'Plantation',
  'Tamarac',
  'Fort Lauderdale',
  'Lauderdale Lakes',
  'Coral Springs',
  'Margate',
  'Coconut Creek',
  'Davie',
  'Oakland Park',
  'Pompano Beach',
].map((city) => ({
  id: city.toLowerCase().replace(/[^a-z]+/g, '-'),
  city,
  county: 'Broward County',
  state: 'FL',
  status: 'ACTIVE_MONITORING',
  zips: [],
}));

/** Location alert rule types, recorded from SPEC §2 (examples verbatim). */
export const ALERT_RULE_TYPES = [
  { id: 'radius', label: 'Nearby radius', example: '3, 5, 10, 15, 25 miles' },
  { id: 'zip', label: 'ZIP code', example: '33313' },
  { id: 'city', label: 'City', example: 'Sunrise' },
  { id: 'territory', label: 'Service territory', example: 'Broward County' },
  { id: 'urgency', label: 'Urgency', example: 'Emergency, same day, routine' },
  { id: 'appliance', label: 'Appliance', example: 'Refrigerator, washer, dryer' },
  { id: 'lead-age', label: 'Lead age', example: 'New, 1 hour, 24 hours' },
  { id: 'density', label: 'Opportunity density', example: 'Low, medium, high' },
];

export function territoryByCity(city) {
  if (!city) return null;
  const wanted = String(city).trim().toLowerCase();
  return TERRITORIES.find((t) => t.city.toLowerCase() === wanted) || null;
}

export function findTerritoryInText(text) {
  if (!text) return null;
  const lower = ` ${String(text).toLowerCase()} `;
  for (const t of TERRITORIES) {
    if (lower.includes(` ${t.city.toLowerCase()} `) || lower.includes(` ${t.city.toLowerCase()},`)) return t;
  }
  return null;
}
