/**
 * NEARBY — SOURCE REGISTRY (SPEC §1: the monitoring network).
 *
 * The six information channels and every source named in the
 * Owner's specification. HONEST GATES, by design: a source is
 * ACTIVE only when a real, authorized connection exists. Every
 * external source below is NOT_CONFIGURED today — the spec itself
 * limits monitoring to "publicly accessible posts and permitted
 * business integrations", "approved integrations", "permitted
 * integrations" and "authorized search data" (SPEC §1/§13), and
 * none of those integrations has been provided. NOT_CONFIGURED
 * sources are dark: no signal can be ingested from them, and the
 * console shows the gate instead of pretending to listen.
 *
 * The one ACTIVE intake is staff-observed manual intake: a staff
 * member who lawfully saw a public post records it here with its
 * true source attribution (intakeMethod STAFF_OBSERVED). That is
 * the escalation workflow's human step (SPEC §7 steps 7–8), not
 * automated monitoring, and the registry never confuses the two.
 *
 * reliability (0..1) is BASELINE CONFIG feeding the scoring model's
 * Source reliability category (SPEC §8, weight 10) — a per-channel
 * starting value, replaced when the Owner's code files land.
 */

export const SOURCE_CHANNELS = [
  { id: 'social', name: 'Social media monitoring', spec: 'SPEC §1 — publicly accessible posts and permitted business integrations only' },
  { id: 'forums', name: 'Forums and community discussions', spec: 'SPEC §1 (the paste\'s unnumbered continuation)' },
  { id: 'websites', name: 'Websites, marketplaces and partner feeds', spec: 'SPEC §1 (the paste\'s unnumbered third channel group)' },
  { id: 'directories', name: 'Local search directories', spec: 'SPEC §1 (paste §4) — permitted integrations' },
  { id: 'search', name: 'Search intent monitoring', spec: 'SPEC §1 (paste §5) — authorized search data, keyword research, search APIs, campaign analytics' },
  { id: 'referral', name: 'Referral and partner network', spec: 'SPEC §1 (paste §6)' },
  { id: 'intake', name: 'Direct intake', spec: 'Nearby foundation — staff-observed manual intake and the Service OS\'s own surfaces' },
];

const NC = 'NOT_CONFIGURED';

function src(id, channel, name, gate, reliability) {
  return { id, channel, name, status: NC, gate, reliability };
}

export const SOURCES = [
  // Social media monitoring
  src('facebook-community-groups', 'social', 'Facebook community and neighborhood groups', 'Facebook has been disconnected since 2026-12-05, and group content requires an approved Meta integration. Reconnect + approval are the Owner\'s steps.', 0.6),
  src('instagram-public-business', 'social', 'Instagram public business content', 'No Top Speed Instagram is linked and Meta provides no unrestricted access (SPEC §13). Requires the Owner\'s Meta reconnection.', 0.5),
  src('reddit-local', 'social', 'Reddit local communities', 'Reddit does not provide unrestricted access to all public conversations (SPEC §13). Requires an approved Reddit API integration — none provided.', 0.6),
  src('nextdoor', 'social', 'Nextdoor', 'Spec allows Nextdoor only "through approved integrations" — none provided.', 0.6),
  src('x-public', 'social', 'X public posts', 'Requires an authorized X API integration — none provided.', 0.5),
  src('tiktok-public', 'social', 'Public TikTok content', 'Spec allows public TikTok content "where accessible" — no authorized integration provided.', 0.4),
  // Forums and community discussions
  src('appliance-repair-forums', 'forums', 'Appliance repair discussion forums', 'No approved forum feed or API provided.', 0.6),
  src('homeowner-communities', 'forums', 'Homeowner communities', 'No approved community integration provided.', 0.6),
  src('property-management-forums', 'forums', 'Property management forums', 'No approved forum feed or API provided.', 0.7),
  src('home-improvement-discussions', 'forums', 'Home improvement discussions', 'No approved integration provided.', 0.5),
  src('neighborhood-boards', 'forums', 'Local neighborhood boards', 'No approved integration provided.', 0.6),
  src('apartment-community-websites', 'forums', 'Apartment community websites', 'No partner feed provided.', 0.6),
  // Websites, marketplaces and partner feeds
  src('contractor-websites', 'websites', 'Contractor websites', 'No approved website feed provided.', 0.5),
  src('home-service-marketplaces', 'websites', 'Home service marketplaces', 'No marketplace integration provided.', 0.6),
  src('partner-request-forms', 'websites', 'Partner request forms', 'No partner form is connected yet — partners live: 0. A partner form connects here when the first partner is approved.', 0.9),
  src('approved-website-feeds', 'websites', 'Approved website feeds and APIs', 'No approved feed/API provided.', 0.8),
  // Local search directories
  src('google-business-profiles', 'directories', 'Google Business Profiles', 'GBP was recreated 2026-12-12 on the Owner\'s order; verification outcome unconfirmed and no permitted integration connected.', 0.8),
  src('bing-places', 'directories', 'Bing Places', 'No permitted integration connected.', 0.7),
  src('yelp', 'directories', 'Yelp', 'No permitted integration connected.', 0.7),
  src('yellow-pages', 'directories', 'Yellow Pages', 'No permitted integration connected.', 0.6),
  src('local-directories', 'directories', 'Local business directories', 'No permitted integration connected.', 0.6),
  src('public-classifieds', 'directories', 'Public classified listings', 'No approved feed provided.', 0.5),
  // Search intent monitoring
  src('authorized-search-data', 'search', 'Authorized search data', 'No authorized search data feed provided.', 0.8),
  src('keyword-research', 'search', 'Keyword research', 'No keyword research integration provided.', 0.7),
  src('search-apis', 'search', 'Search APIs', 'No search API key provided.', 0.8),
  src('campaign-analytics', 'search', 'Campaign analytics', 'Google Ads reads are HELD on the Owner\'s order (2026-12-18 18:06 EST) — this source stays dark until he lifts the hold.', 0.8),
  // Referral and partner network
  src('appliance-referrals', 'referral', 'Appliance referrals', 'Referral intake connects when a referral partner is approved — partners live: 0.', 0.9),
  src('real-estate-agents', 'referral', 'Real estate agents', 'No partner integration — partners live: 0.', 0.8),
  src('property-managers', 'referral', 'Property managers', 'No partner integration — partners live: 0. (Property-manager service requests that arrive through the Service OS\'s own doors land in the CRM directly, not here.)', 0.9),
  src('landlords', 'referral', 'Landlords', 'No partner integration — partners live: 0.', 0.8),
  src('maintenance-companies', 'referral', 'Maintenance companies', 'No partner integration — partners live: 0.', 0.8),
  src('independent-contractors', 'referral', 'Independent contractors', 'No partner integration — partners live: 0.', 0.7),
  // Direct intake — the one live door today
  { id: 'manual-staff-intake', channel: 'intake', name: 'Staff-observed manual intake', status: 'ACTIVE', gate: null, reliability: 0.7 },
];

export function getSource(id) {
  return SOURCES.find((s) => s.id === id) || null;
}

export function sourceSummary() {
  const byStatus = {};
  for (const s of SOURCES) byStatus[s.status] = (byStatus[s.status] || 0) + 1;
  return { total: SOURCES.length, byStatus, channels: SOURCE_CHANNELS.length };
}
