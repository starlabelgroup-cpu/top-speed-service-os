/**
 * NEARBY INTELLIGENCE AI — the 15-agent registry.
 *
 * Names and functions are the Owner's, verbatim from his design
 * session screenshots (2026-12-18): "Build a multi-agent
 * architecture called Nearby Intelligence AI."
 *
 * Foundation state (the Owner, 2026-12-18 22:33 EST: "I'll provide
 * code files later — establish for now"): each agent is a named
 * pipeline responsibility with a module boundary in this codebase.
 * Agents whose stage runs on the recorded baseline logic say so;
 * agents whose intelligence awaits the Owner's code files are
 * marked AWAITING_OWNER_CODE — nothing about them is speculative.
 */

export const AGENTS = [
  { id: 'scout', name: 'Scout AI', function: 'Discover approved opportunities', module: 'nearby/sources.js + nearby/signals.js', status: 'FOUNDATION_ACTIVE', note: 'Runs the source registry and signal intake. Automated discovery per source stays dark until that source is configured (see sources.js gates).' },
  { id: 'social', name: 'Social AI', function: 'Classify social content', module: 'nearby/classify.js', status: 'BASELINE', note: 'Baseline keyword/intent classification for the social channel. The §5 intent-classification table rows were never pasted — see INTENT_TABLE_GAP in classify.js.' },
  { id: 'forum', name: 'Forum AI', function: 'Analyze forum discussions', module: 'nearby/classify.js', status: 'BASELINE', note: 'Same baseline classifier, forum channel.' },
  { id: 'web', name: 'Web AI', function: 'Analyze partner website information', module: 'nearby/classify.js', status: 'BASELINE', note: 'Same baseline classifier, websites channel.' },
  { id: 'geo', name: 'Geo AI', function: 'Match geographic territories', module: 'nearby/geo.js', status: 'BASELINE', note: 'Matches the 12 recorded Broward zones by city/ZIP the source actually provides. Never invents a location (SPEC §2 rule).' },
  { id: 'appliance', name: 'Appliance AI', function: 'Identify appliance categories', module: 'nearby/classify.js', status: 'BASELINE', note: 'Runs the Owner\'s recorded keyword intelligence (SPEC §3) — refrigerator, washer/dryer, oven/cooking, dishwasher, commercial.' },
  { id: 'intent', name: 'Intent AI', function: 'Determine service intent', module: 'nearby/classify.js', status: 'BASELINE_WITH_GAP', note: 'Baseline classes are derived from the five recorded example phrases (SPEC §4) and their recorded characterization. The §5 example→classification table rows are PENDING from the Owner — the classifier carries a marked extension point for them.' },
  { id: 'score', name: 'Score AI', function: 'Calculate opportunity scores', module: 'nearby/scoring.js', status: 'BASELINE', note: 'The recorded 0–100 model (SPEC §8): six weighted categories and five priority bands, each factor tagged with its provenance.' },
  { id: 'duplicate', name: 'Duplicate AI', function: 'Detect repeated records', module: 'nearby/dedupe.js', status: 'BASELINE', note: 'Same-source normalized-text matching plus the escalation workflow\'s step-4 check against existing CRM leads by phone when a number is on the signal.' },
  { id: 'partner', name: 'Partner AI', function: 'Identify partner opportunities', module: 'nearby/opportunities.js', status: 'FOUNDATION', note: 'Partner-channel signals are typed as partner opportunities and partner alerts. The approved-partner recipient tier is empty today (partners live: 0).' },
  { id: 'alert', name: 'Alert AI', function: 'Select notification recipients', module: 'nearby/alerts.js', status: 'BASELINE', note: 'Runs the recorded alert automation rules and the delivery-channel framework (quiet hours, preferences, duplicate suppression, receipts, escalation, opt-outs).' },
  { id: 'forecast', name: 'Forecast AI', function: 'Predict local demand', module: 'nearby/opportunities.js (territory stats)', status: 'AWAITING_OWNER_CODE', note: 'Territory demand counts are recorded from real signals only. No prediction model exists until the Owner\'s code files land — the console shows recorded demand, never a forecast dressed as fact.' },
  { id: 'campaign', name: 'Campaign AI', function: 'Recommend advertising', module: 'nearby/opportunities.js', status: 'FOUNDATION', note: 'Staff record a campaign recommendation against a territory/opportunity, which emits campaign.recommended on the spine. No automatic threshold exists in the record, so none was invented.' },
  { id: 'crm', name: 'CRM AI', function: 'Synchronize approved leads', module: 'nearby/handoff.js', status: 'FOUNDATION_ACTIVE', note: 'On staff approval, converts a qualified opportunity into a CRM lead through the CRM\'s own intake (createConnectionRecord) and emits crm.lead.created / crm.lead.assigned. Nearby never keeps a second lead store.' },
  { id: 'speedy', name: 'Speedy AI', function: 'Central orchestration assistant', module: 'nearby/opportunities.js (pipeline)', status: 'FOUNDATION', note: 'The pipeline orchestration point: signal → classify → geo → score → dedupe → opportunity → alert → CRM handoff, one correlationId throughout.' },
];
