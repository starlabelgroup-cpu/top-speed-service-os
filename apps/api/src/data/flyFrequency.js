// ─── FLY Global reference data (PT-376, 2026-12-08) ─────────────────────
// The Fly Global / TeleFly blueprint's structural tables, stored as
// data ONLY: the FlyFrequency virtual channel map (§09), FlyZone
// levels (§09), the FlyWave 10,000-impression allocation (§03),
// FlyPort logical IDs (§10), FlySignal categories (§09), the internal
// event conventions (§05 — the blueprint itself says they are NOT
// telecom standards), the TeleFly channel list (§01), the Broward
// pilot markets (§11), campaign objectives (§08) and billing models
// (§09). Nothing here is a live system: channel IDs are virtual, zones
// are labels, the pilot markets are blueprint proposals inside the
// existing 65-city registry, and no value here is used in any serving,
// ledger or pricing computation.

export const FLY_GLOBAL_DATA_STATUS = 'SPECIFICATION_ONLY';
export const FLY_GLOBAL_DATA_SOURCE = 'Fly Global Master Blueprint (TeleFly 1.0–10.0), December 2026 — concept synthesis; all prices, targets and examples illustrative per the blueprint itself';

// ─── TeleFly channels (§01) ─────────────────────────────────────────
// Telecommunications marketing as a service. NO provider is connected
// for any of these channels (Twilio stays NOT_CONNECTED); the FLY
// module records consent and simulates messages only.

export const TELEFLY_CHANNELS = [
  'sms', 'mms', 'rcs', 'voice', 'voip', 'whatsapp', 'email', 'push', 'video', 'ivr', 'chat',
];

export const TELEFLY_STATE = {
  mode: 'SANDBOX',
  providersConnected: false,
  note: 'TeleFly is a sandbox layer in this build: consent evidence is recorded and messages are simulated only — nothing can be sent. No carrier or messaging provider is connected (Twilio NOT_CONNECTED), and real sending stays behind the standing Twilio ISV + TCPA/DNC/consent/recording-notice legal-review gates.',
  providerCandidates: ['Twilio', 'Telnyx', 'Vonage', 'Bandwidth', 'Sinch', 'Plivo', 'Infobip', 'OneSignal', 'Resend'],
  providerCandidatesNote: 'Provider candidates named by the blueprint §01 — none connected by this package or this build.',
};

// ─── FlyFrequency virtual channel map (§09) ─────────────────────────

export const FLY_FREQUENCY_CHANNELS = [
  { id: 100, label: 'general' },
  { id: 110, label: 'home' },
  { id: 111, label: 'appliance' },
  { id: 112, label: 'HVAC' },
  { id: 113, label: 'plumbing' },
  { id: 114, label: 'electrical' },
  { id: 200, label: 'auto' },
  { id: 210, label: 'tire' },
  { id: 300, label: 'retail' },
  { id: 310, label: 'fashion' },
  { id: 400, label: 'food' },
  { id: 410, label: 'FreshRoute' },
  { id: 500, label: 'commercial' },
  { id: 600, label: 'property' },
  { id: 700, label: 'wholesale' },
  { id: 800, label: 'entertainment' },
  { id: 900, label: 'opportunities' },
];

export function flyFrequencyChannel(channelId) {
  return FLY_FREQUENCY_CHANNELS.find((c) => c.id === channelId) || null;
}

// ─── FlySignal categories (§09) ─────────────────────────────────────

export const FLY_SIGNAL_CATEGORIES = [
  'service', 'product', 'price', 'deal', 'demand', 'booking', 'inventory',
  'business', 'location', 'delivery', 'media', 'supply', 'job', 'event',
  'urgent service',
];

// ─── FlyZone levels (§09) ───────────────────────────────────────────

export const FLY_ZONES = [
  'neighborhood', 'city', 'metro', 'county', 'regional', 'state', 'national', 'global',
];

// ─── FlyWave allocation (§03) ───────────────────────────────────────
// Per 10,000 impressions. SMS/voice are metered separately and are NOT
// part of this allocation (blueprint §03).

export const FLY_WAVE_ALLOCATION = {
  totalImpressions: 10000,
  note: 'Blueprint §03 allocation per 10,000 impressions; SMS/voice metered separately. Data only — no pacing engine reads this in the current build.',
  channels: [
    { name: 'Wall', impressions: 2500 },
    { name: 'Stream', impressions: 2000 },
    { name: 'Local', impressions: 2000 },
    { name: 'Publisher', impressions: 1500 },
    { name: 'Pass', impressions: 1000 },
    { name: 'Banner', impressions: 1000 },
  ],
};

// ─── FlyPort logical IDs (§10) ──────────────────────────────────────

export const FLY_PORTS = [
  { id: 100, name: 'web' },
  { id: 200, name: 'phone' },
  { id: 300, name: 'messaging' },
  { id: 400, name: 'email' },
  { id: 500, name: 'CRM' },
  { id: 600, name: 'booking' },
  { id: 700, name: 'inventory' },
  { id: 800, name: 'payments' },
  { id: 900, name: 'ads' },
  { id: 1000, name: 'AI' },
  { id: 1100, name: 'media' },
  { id: 1200, name: 'apps' },
];

// ─── Internal event conventions (§05) ───────────────────────────────

export const FLY_EVENT_CONVENTIONS = {
  note: 'Internal event naming conventions from blueprint §05 — the blueprint itself states these are not telecom standards.',
  types: ['FlyMSG', 'VOICE', 'AD', 'BOOK', 'PAY', 'LEAD', 'MEDIA', 'SYNC', 'AUTH', 'CONSENT', 'TRACK', 'EVENT'],
};

// ─── Campaign objectives (§08) ──────────────────────────────────────

export const FLY_OBJECTIVES = [
  'Awareness', 'Traffic', 'Call', 'Text', 'Lead', 'Booking', 'Sales',
  'Launch', 'Retention', 'Recall', 'Local', 'Regional', 'Video', 'Audio',
  'Flyer', 'Recruit', 'Partner', 'Wholesale', 'Subscription', 'Event',
];

// ─── Billing models (§09) ───────────────────────────────────────────
// Model NAMES only. No rate is selected (PT-376 flag F1) and no model
// here drives any computation — FLY delivery stays nonbillable and the
// ledger split stays unset.

export const FLY_BILLING_MODELS = [
  'CPM', 'CPC', 'CPL', 'CPCall', 'CPB', 'CPA', 'CPS', 'CPV', 'CPT', 'CPD',
  'CPW', 'sponsorship', 'subscription',
];

// ─── Broward pilot markets (§11) ────────────────────────────────────
// All ten are inside the existing 65-city registry; the blueprint
// starts with the first three (all Core-12 matcher cities). Targets in
// §11 (50 businesses, 1,000 opt-in consumers, 10 publishers, 100
// campaigns, 100,000 monthly impressions) are blueprint targets, not
// facts or commitments (flag F8).

export const FLY_PILOT_MARKETS = [
  { city: 'Lauderdale Lakes', startWith: true },
  { city: 'Lauderhill', startWith: true },
  { city: 'Fort Lauderdale', startWith: true },
  { city: 'Pompano Beach', startWith: false },
  { city: 'Margate', startWith: false },
  { city: 'Coral Springs', startWith: false },
  { city: 'Sunrise', startWith: false },
  { city: 'Tamarac', startWith: false },
  { city: 'Hollywood', startWith: false },
  { city: 'Deerfield Beach', startWith: false },
];

export const FLY_PILOT_NOTE = 'Blueprint §11 Broward pilot markets, inside the existing 65-city registry; expansion to Miami-Dade and Palm Beach only after verified demand, per the blueprint. The §11 90-day targets are blueprint targets, not Top Speed facts or commitments.';
