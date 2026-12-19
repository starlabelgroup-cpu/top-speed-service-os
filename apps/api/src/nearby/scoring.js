/**
 * NEARBY — SCORE AI: the opportunity scoring model.
 *
 * The weights are the Owner's, recorded in SPEC §8 (2026-12-18
 * 04:42 EST) — six categories summing to exactly 100. The
 * 2026-12-18 design screenshots show four of the six (Clear
 * service intent 30%, Geographic match 25%, Urgency 15%,
 * Freshness 5%) at identical weights; the other two (Appliance
 * service match 15, Source reliability 10) come from SPEC §8 and
 * are not visible in the screenshots. Each factor below carries
 * its provenance so the record never confuses the two sources.
 *
 * Earned-point fractions inside each category are the foundation's
 * transparent baseline (the Owner's code files replace them when
 * they land); every score records its per-factor basis so a human
 * reviewer can see exactly why a number is what it is. A score
 * NEVER authorizes outreach (SPEC §7/§13) — it only prioritizes
 * human review.
 */

export const SCORING_MODEL = {
  totalWeight: 100,
  factors: [
    { key: 'intent', label: 'Active repair intent', weight: 30, provenance: 'SPEC §8 (2026-12-18 04:42 EST) + design screenshot 2026-12-18 ("Clear service intent 30%")' },
    { key: 'geo', label: 'Geographic match', weight: 25, provenance: 'SPEC §8 + design screenshot ("Geographic match 25%")' },
    { key: 'urgency', label: 'Urgency', weight: 15, provenance: 'SPEC §8 + design screenshot ("Urgency 15%")' },
    { key: 'appliance', label: 'Appliance service match', weight: 15, provenance: 'SPEC §8 (2026-12-18 04:42 EST) — not visible in the design screenshots' },
    { key: 'source', label: 'Source reliability', weight: 10, provenance: 'SPEC §8 (2026-12-18 04:42 EST) — not visible in the design screenshots' },
    { key: 'freshness', label: 'Freshness', weight: 5, provenance: 'SPEC §8 + design screenshot ("Freshness 5%")' },
  ],
};

/** Priority bands — SPEC §8, verbatim. */
export const PRIORITY_BANDS = [
  { min: 90, max: 100, label: 'Immediate review' },
  { min: 75, max: 89, label: 'High priority' },
  { min: 50, max: 74, label: 'Normal review' },
  { min: 25, max: 49, label: 'Monitor' },
  { min: 0, max: 24, label: 'Archive or discard' },
];

export function priorityBand(score) {
  return PRIORITY_BANDS.find((b) => score >= b.min && score <= b.max) || PRIORITY_BANDS[PRIORITY_BANDS.length - 1];
}

const INTENT_FRACTION = {
  SERVICE_INQUIRY: 1,
  SYMPTOM_REPORT: 0.7,
  GENERAL_CONVERSATION: 0.2,
  INFORMATIONAL: 0,
  CLOSED: 0,
};
const URGENCY_FRACTION = { EMERGENCY: 1, SAME_DAY: 0.67, ROUTINE: 0.27 };

export function scoreSignal({ classification, geoFactor, source, detectedAt, now = Date.now() }) {
  const w = Object.fromEntries(SCORING_MODEL.factors.map((f) => [f.key, f.weight]));
  const ageMs = Math.max(0, now - new Date(detectedAt).getTime());
  const freshnessFraction = ageMs <= 60 * 60 * 1000 ? 1 : ageMs <= 24 * 60 * 60 * 1000 ? 0.6 : 0.2;
  const applianceFraction = classification.symptoms.length ? 1 : classification.applianceCategory ? 0.55 : 0;

  const factors = {
    intent: {
      weight: w.intent,
      earned: Math.round(w.intent * (INTENT_FRACTION[classification.intentClass] ?? 0)),
      basis: `Intent class ${classification.intentClass}`,
    },
    geo: {
      weight: w.geo,
      earned: Math.round(w.geo * geoFactor),
      basis: geoFactor === 1 ? 'Territory matched' : geoFactor > 0 ? 'Location provided, no territory match' : 'No location provided',
    },
    urgency: {
      weight: w.urgency,
      earned: Math.round(w.urgency * (URGENCY_FRACTION[classification.urgency] ?? 0.27)),
      basis: `Urgency ${classification.urgency}`,
    },
    appliance: {
      weight: w.appliance,
      earned: Math.round(w.appliance * applianceFraction),
      basis: classification.symptoms.length ? `Recorded symptom phrase matched: ${classification.symptoms.join(', ')}` : classification.applianceCategory ? `Appliance identified: ${classification.applianceLabel}` : 'No appliance identified',
    },
    source: {
      weight: w.source,
      earned: Math.round(w.source * (source?.reliability ?? 0.5)),
      basis: `Source reliability ${source?.reliability ?? 0.5} (${source?.name || 'unknown source'})`,
    },
    freshness: {
      weight: w.freshness,
      earned: Math.round(w.freshness * freshnessFraction),
      basis: ageMs <= 60 * 60 * 1000 ? 'Detected within the hour' : ageMs <= 24 * 60 * 60 * 1000 ? 'Detected within 24 hours' : 'Older than 24 hours',
    },
  };
  const score = Object.values(factors).reduce((sum, f) => sum + f.earned, 0);
  return { score, factors, band: priorityBand(score) };
}
