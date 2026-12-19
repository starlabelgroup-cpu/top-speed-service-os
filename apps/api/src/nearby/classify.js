/**
 * NEARBY — CLASSIFICATION BASELINE (Appliance AI · Intent AI ·
 * Social AI · Forum AI · Web AI).
 *
 * Everything in this module comes from the Owner's recorded
 * specification — nothing is speculative:
 *
 *   KEYWORD_GROUPS — SPEC §3 "AI appliance repair keyword
 *   intelligence", verbatim, the monitoring engine's specialized
 *   vocabulary.
 *
 *   EXAMPLE_PHRASES — SPEC §4, the five example signal phrases,
 *   verbatim. Their intent characterization is the one recorded in
 *   the 2026-12-18 analysis of the paste: the first three are
 *   repair-intent signals (a question, a symptom statement, an
 *   urgent request), the fourth is informational only (NOT an
 *   opportunity), the fifth is closed/negative (already hired —
 *   suppress). They double as this classifier's seed test cases.
 *
 *   EXTRACTION FIELDS — SPEC §5: "It should also identify appliance
 *   brands, symptoms, requested timing, location confidence, and
 *   whether the author is actively seeking a service provider."
 *
 * KNOWN GAP — INTENT_TABLE_GAP: the §5 "AI intent detection" table
 * (Example message | Classification) was pasted as a header with NO
 * rows — the rows never arrived. The baseline classes below are
 * therefore derived only from §4's characterized examples. When the
 * Owner's code files (or the missing rows) arrive, they replace
 * this baseline behind this same module boundary, exactly as given.
 */

export const INTENT_TABLE_GAP = {
  status: 'ROWS_PENDING_FROM_OWNER',
  detail: 'SPEC §5 (AI intent detection) arrived 2026-12-18 04:40 EST as a table header (Example message | Classification) with no rows. The rows were never pasted. Baseline classes in this module derive from the five SPEC §4 example phrases and their recorded characterization only; the Owner\'s table, when it arrives, is implemented exactly as given.',
};

/** SPEC §3 — AI appliance repair keyword intelligence (verbatim phrases). */
export const KEYWORD_GROUPS = [
  {
    category: 'refrigerator',
    label: 'Refrigerator repair',
    phrases: ['refrigerator not cooling', 'freezer warm', 'leaking refrigerator', 'ice maker broken', 'refrigerator making noise', 'compressor problem'],
    anchors: ['refrigerator', 'fridge', 'freezer', 'ice maker', 'icemaker'],
  },
  {
    category: 'washer-dryer',
    label: 'Washer and dryer',
    phrases: ["washer won't drain", 'washing machine leaking', 'dryer not heating', "dryer won't spin", 'washer error code'],
    anchors: ['washer', 'washing machine', 'dryer', 'laundry'],
  },
  {
    category: 'oven-cooking',
    label: 'Oven and cooking',
    phrases: ['oven not heating', 'stove burner not working', 'range repair', 'cooktop broken', 'oven temperature problem'],
    anchors: ['oven', 'stove', 'range', 'cooktop'],
  },
  {
    category: 'dishwasher',
    label: 'Dishwasher',
    phrases: ['dishwasher not draining', 'dishwasher leaking', 'dishes not clean', "dishwasher won't start"],
    anchors: ['dishwasher'],
  },
  {
    category: 'commercial',
    label: 'Commercial appliances',
    phrases: ['commercial refrigerator down', 'restaurant freezer failure', 'ice machine repair', 'commercial washer breakdown'],
    anchors: ['commercial refrigerator', 'restaurant freezer', 'ice machine', 'commercial washer', 'walk-in cooler', 'walk-in freezer'],
  },
];

/** SPEC §4 — example signal phrases (verbatim) with their recorded characterization. */
export const EXAMPLE_PHRASES = [
  { text: 'Who repairs refrigerators near me?', expected: 'SERVICE_INQUIRY' },
  { text: 'My washer stopped draining.', expected: 'SYMPTOM_REPORT' },
  { text: 'Need an appliance technician today.', expected: 'SERVICE_INQUIRY' },
  { text: 'How do refrigerators work?', expected: 'INFORMATIONAL' },
  { text: 'I already hired someone.', expected: 'CLOSED' },
];

const CLOSED_PATTERNS = [
  'already hired', 'found someone', 'hired someone', 'got it fixed', 'already fixed', 'no longer need', 'someone is coming',
];
const INFORMATIONAL_PATTERNS = [
  'how do ', 'how does ', 'how to ', 'what is ', 'what does ', 'why does ', 'why do ',
];
const SEEKING_PATTERNS = [
  'who repairs', 'who can fix', 'near me', 'looking for', 'does anyone know', 'any recommendations',
  'recommend a', 'need an appliance', 'need a technician', 'need someone', 'anyone know a',
  'looking to hire', 'in search of',
];
const EMERGENCY_WORDS = ['emergency', 'urgent', 'asap', 'right now', 'immediately'];
const SAME_DAY_WORDS = ['today', 'tonight', 'this morning', 'this afternoon'];

function normalize(text) {
  return String(text || '').toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
}

/**
 * Classify one signal text. Returns the SPEC §5 extraction fields:
 * appliance (category + matched phrases = symptoms), brand,
 * requested timing / urgency, location confidence (filled by
 * geo.js), and the actively-seeking-provider flag — plus the
 * baseline intent class.
 */
export function classifyText(rawText) {
  const text = normalize(rawText);

  // Appliance + symptoms (Appliance AI): recorded keyword phrases
  // first, then category anchors.
  let applianceCategory = null;
  let applianceLabel = null;
  const symptoms = [];
  for (const group of KEYWORD_GROUPS) {
    for (const phrase of group.phrases) {
      if (text.includes(phrase)) {
        symptoms.push(phrase);
        if (!applianceCategory) {
          applianceCategory = group.category;
          applianceLabel = group.label;
        }
      }
    }
  }
  if (!applianceCategory) {
    for (const group of KEYWORD_GROUPS) {
      if (group.anchors.some((a) => text.includes(a))) {
        applianceCategory = group.category;
        applianceLabel = group.label;
        break;
      }
    }
  }
  // "stopped draining" — the §4 seed's symptom wording for a washer
  // that will not drain; matched against the recorded group phrase.
  if (!symptoms.length && applianceCategory === 'washer-dryer' && text.includes('stopped draining')) {
    symptoms.push("washer won't drain");
  }

  // Urgency / requested timing (SPEC §2 levels: Emergency, same day, routine).
  let urgency = 'ROUTINE';
  if (EMERGENCY_WORDS.some((w) => text.includes(w))) urgency = 'EMERGENCY';
  else if (SAME_DAY_WORDS.some((w) => text.includes(w))) urgency = 'SAME_DAY';

  // Intent class (Intent AI baseline — see INTENT_TABLE_GAP).
  const seekingProvider = SEEKING_PATTERNS.some((p) => text.includes(p));
  let intentClass;
  if (CLOSED_PATTERNS.some((p) => text.includes(p))) intentClass = 'CLOSED';
  else if (INFORMATIONAL_PATTERNS.some((p) => text.includes(p)) && !seekingProvider && !symptoms.length) intentClass = 'INFORMATIONAL';
  else if (seekingProvider) intentClass = 'SERVICE_INQUIRY';
  else if (applianceCategory && (symptoms.length || urgency !== 'ROUTINE')) intentClass = 'SYMPTOM_REPORT';
  else if (applianceCategory) intentClass = 'SYMPTOM_REPORT';
  else intentClass = 'GENERAL_CONVERSATION';

  return {
    intentClass,
    seekingProvider,
    applianceCategory,
    applianceLabel,
    symptoms,
    // SPEC §5 asks for brand identification; no brand list exists
    // in the record, so brand stays null (a marked extension
    // point) rather than being guessed.
    brand: null,
    brandStatus: 'EXTENSION_POINT — no brand vocabulary in the recorded specification',
    requestedTiming: urgency === 'ROUTINE' ? null : urgency,
    urgency,
    seedCase: EXAMPLE_PHRASES.find((e) => normalize(e.text) === text)?.expected || null,
  };
}
