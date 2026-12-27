/**
 * PT-834 — TURBO.AI Connector Hub catalog (Pepper-authored, 2026-12-27).
 * Every connector begins PLANNED / NOT_CONFIGURED. A connector may only move
 * to CONFIGURED when: official docs verified, credentials secured in the
 * vault, sandbox tested, quotas/retries/attribution implemented, kill switch
 * enabled, and the Owner's production approval recorded. Never faked.
 */
export const CONNECTOR_GATES = [
  'official_docs_verified',
  'legal_review',
  'credentials_secured',
  'sandbox_tested',
  'quotas_retries_attribution',
  'observability_kill_switch',
  'production_approval_recorded',
];

export const CONNECTORS = [
  { id: 'google-search', name: 'Google Search', kind: 'search', route: 'Authorized search product/provider; verify quota, terms and availability.' },
  { id: 'bing-microsoft', name: 'Bing / Microsoft', kind: 'search', route: 'Currently supported Microsoft or authorized provider route; verify current product availability.' },
  { id: 'duckduckgo', name: 'DuckDuckGo', kind: 'search', route: 'Permitted referral, browser companion or approved route; no assumed general-purpose API.' },
  { id: 'google-ads', name: 'Google Ads', kind: 'advertising', route: 'Ads API; developer token, OAuth and account authorization.' },
  { id: 'meta-ads', name: 'Meta / Facebook Ads', kind: 'advertising', route: 'Marketing API; app review, scopes and business authorization.' },
  { id: 'microsoft-advertising', name: 'Microsoft Advertising', kind: 'advertising', route: 'Official API; OAuth and developer token.' },
  { id: 'amazon-ads', name: 'Amazon Ads', kind: 'advertising', route: 'Ads API; eligibility and marketplace access.' },
  { id: 'walmart-connect', name: 'Walmart Connect', kind: 'advertising', route: 'Partner API/portal; partner approval.' },
  { id: 'zillow', name: 'Zillow', kind: 'vertical', route: 'Licensed feeds, API or commercial partnership; no listing scraping.' },
  { id: 'realtor', name: 'Realtor.com', kind: 'vertical', route: 'Licensed feeds, API or commercial partnership; no listing scraping.' },
  { id: 'accuweather', name: 'AccuWeather', kind: 'vertical', route: 'Official API key and attribution rules.' },
];

export function listConnectors() {
  return CONNECTORS.map((c) => ({
    ...c,
    status: 'PLANNED',
    configured: false,
    state: 'NOT_CONFIGURED',
    gates_required: CONNECTOR_GATES,
    gates_passed: [],
  }));
}
