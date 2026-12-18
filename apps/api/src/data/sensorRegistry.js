// ─── Ignition Sensor registry data (PT-380, 2026-12-08) ────────────
// Specification data from the Top Speed 360 Super Pack (Master
// Specification §§6–8 and §10), carried exactly as the package records
// it. The sensor consoles and sensor types below are SPECIFICATION
// entries — the only live sensor surface in this build is Sensor Live
// (the /sensor console). The §10 subscription and hardware prices are
// the package's PROPOSED targets: they are stored for reference, shown
// under a PROPOSED banner, and used in NO computation — no sensor or
// subscription is sold, billed or charged by this build (Stripe is
// NOT_CONNECTED), and the Owner's locked price book governs all real
// service pricing.

export const SENSOR_DATA_STATUS = 'SPECIFICATION';

export const SENSOR_STATE_NOTE = 'Ignition Sensor runs on simulated, staff-entered telemetry only — no real device is paired or connected. The assessment is the Super Pack prototype’s demonstration rule (three readings above 40 °F spanning at least two minutes inside fifteen minutes reads warning; a newest reading older than fifteen minutes reads offline). It is a demo rule — not a diagnosis, not food-safety guidance, and not a failure prediction.';

// The 14 ApplianceMan Sensor consoles / Workstation registry surfaces
// named in spec §8. Only Sensor Live is built in this slice.
export const SENSOR_CONSOLES = [
  { name: 'Sensor Live', status: 'LIVE', route: '/sensor', note: 'Simulated telemetry intake, equipment assessment and readings history — this console.' },
  { name: 'Sensor Manager', status: 'SPECIFICATION', route: null, note: 'Device fleet management surface named in the specification.' },
  { name: 'SensorBase', status: 'SPECIFICATION', route: null, note: 'Sensor knowledge base named in the specification.' },
  { name: 'Sensor Pulse', status: 'SPECIFICATION', route: null, note: 'Pulse collection view in the §7 predictive pipeline.' },
  { name: 'Sensor Predict', status: 'SPECIFICATION', route: null, note: 'Forecast surface — no predictive model is built or claimed (PT-380 flag F4).' },
  { name: 'Sensor Radar', status: 'SPECIFICATION', route: null, note: 'Capacity/coverage radar named in the specification.' },
  { name: 'Sensor Diagnostic', status: 'SPECIFICATION', route: null, note: 'Possible-cause diagnostics named in the specification.' },
  { name: 'Sensor Alerts', status: 'SPECIFICATION', route: null, note: 'Alert and incident grouping named in the specification.' },
  { name: 'Sensor Recovery', status: 'SPECIFICATION', route: null, note: 'Post-repair recovery tracking named in the specification.' },
  { name: 'Sensor Commerce', status: 'SPECIFICATION', route: null, note: 'Sensor subscriptions/hardware commerce — PROPOSED pricing only, nothing is sold.' },
  { name: 'Sensor Developer', status: 'SPECIFICATION', route: null, note: 'Device/API developer surface named in the specification.' },
  { name: 'Sensor Academy', status: 'SPECIFICATION', route: null, note: 'Sensor training surface named in the specification.' },
  { name: 'Sensor Shield', status: 'SPECIFICATION', route: null, note: 'Device security surface named in the specification.' },
  { name: 'Sensor Command', status: 'SPECIFICATION', route: null, note: 'Sensor command surface named in the specification.' },
];

// The 15 sensor hardware families named in spec §6. Hardware concepts
// only — no device exists, is paired, or is sold in this build.
export const SENSOR_TYPES = [
  { code: 'TEMP', name: 'Sensor Temp', watches: 'Refrigerator / freezer temperature' },
  { code: 'FREEZE', name: 'Sensor Freeze', watches: 'Freezer temperature' },
  { code: 'LEAK', name: 'Sensor Leak', watches: 'Washer / dishwasher leaks' },
  { code: 'MOTION', name: 'Sensor Motion', watches: 'Washer / dryer vibration and motion' },
  { code: 'POWER', name: 'Sensor Power', watches: 'Appliance power draw' },
  { code: 'DOOR', name: 'Sensor Door', watches: 'Refrigerator / freezer door state' },
  { code: 'HUMID', name: 'Sensor Humid', watches: 'Wine cooler humidity' },
  { code: 'AUDIO', name: 'Sensor Audio', watches: 'Appliance audio — minimized and explicitly authorized only (spec §6)' },
  { code: 'CYCLE', name: 'Sensor Cycle', watches: 'Washer / dryer cycles' },
  { code: 'LINK', name: 'Sensor Link', watches: 'Device connectivity' },
  { code: 'TAG', name: 'Sensor Tag', watches: 'Equipment identity tag' },
  { code: 'HUB', name: 'Sensor Hub', watches: 'Local gateway hub' },
  { code: 'EDGE', name: 'Sensor Edge', watches: 'Edge processing node' },
  { code: 'PRO', name: 'Sensor Pro', watches: 'Professional / commercial sensing' },
  { code: 'FLEET', name: 'Sensor Fleet', watches: 'Fleet-wide sensor rollup' },
];

export const SENSOR_TYPE_CODES = SENSOR_TYPES.map((t) => t.code);

// Spec §7 alert color scale. The ported demo rule produces only
// unknown / offline / monitoring / warning; the wider scale is the
// specification's, recorded here so the console legend is complete.
export const SENSOR_ALERT_SCALE = [
  { state: 'unknown', color: 'gray', meaning: 'Unknown — no readings yet', inDemoRule: true },
  { state: 'offline', color: 'gray', meaning: 'Offline — newest reading is stale (over 15 minutes)', inDemoRule: true },
  { state: 'monitoring', color: 'green', meaning: 'Monitoring — no sustained elevation', inDemoRule: true },
  { state: 'advisory', color: 'blue', meaning: 'Advisory (spec §7 scale; the demo rule does not produce it)', inDemoRule: false },
  { state: 'warning', color: 'yellow', meaning: 'Warning — sustained elevated temperature; inspect conditions', inDemoRule: true },
  { state: 'service-review', color: 'orange', meaning: 'Service review (spec §7 scale; the demo rule does not produce it)', inDemoRule: false },
  { state: 'safety-escalation', color: 'red', meaning: 'Safety escalation (spec §7 scale; the demo rule does not produce it)', inDemoRule: false },
  { state: 'recovery', color: 'purple', meaning: 'Recovery (spec §7 scale; the demo rule does not produce it)', inDemoRule: false },
];

// Spec §7 demo rule constants — the rule itself is ported in
// services/sensor.js (evaluateSensorAssessment).
export const SENSOR_DEMO_RULE = {
  thresholdF: 40,
  elevatedCount: 3,
  minSpanSeconds: 120,
  windowSeconds: 900,
  staleSeconds: 900,
  readingBoundsF: { min: -40, max: 150 },
  note: 'Demonstration rule from the Super Pack prototype — not a diagnosis, not food-safety guidance, not a failure probability.',
};

// Spec §10 PROPOSED business model. PROPOSED data only: shown under a
// PROPOSED banner and used in NO computation (PT-380 flag F2).
export const SENSOR_PROPOSED_PRICING = {
  status: 'PROPOSED',
  usedInComputation: false,
  note: 'Super Pack §10 proposed targets, recorded as specification. No plan or device is sold or billed by this build; the Owner’s locked price book governs real service pricing.',
  subscriptions: [
    { name: 'Free', monthly: '$0', covers: '—' },
    { name: 'Basic', monthly: '$4.99', covers: 'one appliance' },
    { name: 'Plus', monthly: '$9.99', covers: 'three appliances' },
    { name: 'Home', monthly: '$19.99', covers: 'six appliances' },
    { name: 'Family', monthly: '$29.99', covers: 'family tier' },
    { name: 'Elite', monthly: '$49.99', covers: 'elite tier' },
    { name: 'Property', monthly: '$99+', covers: 'property managers' },
    { name: 'Commercial', monthly: '$149+', covers: 'commercial' },
    { name: 'Enterprise', monthly: 'custom', covers: 'enterprise' },
  ],
  hardware: [
    { name: 'Sensor Temp', target: '$29.99' },
    { name: 'Sensor Leak', target: '$24.99' },
    { name: 'Sensor Door', target: '$19.99' },
    { name: 'Sensor Motion', target: '$39.99' },
    { name: 'Sensor Power', target: '$49.99' },
    { name: 'Sensor Hub', target: '$79.99' },
    { name: 'Starter kit', target: '$149.99' },
    { name: 'Pro kit', target: '$249.99' },
    { name: 'Commercial kit', target: '$499+' },
  ],
};
