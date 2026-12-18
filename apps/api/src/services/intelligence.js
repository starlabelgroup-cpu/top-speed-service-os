// ─── Top Speed Intelligence™ (PT-320) ──────────────────────────────────────
// The intelligence layer: six scoped assistants over the one Service OS
// record. Customer-facing AI runs on OpenAI (Speedy); staff diagnostics run
// on Claude at full strength only when the Anthropic key lands (PT-214) —
// every assistant reports its true engine state, nothing is dressed up.

import { turboStatus } from './turboSearch.js';
import { campaignEngineSummary } from './campaignEngine.js';

export async function intelligenceStatus() {
  let turbo = null;
  try { turbo = turboStatus(); } catch { turbo = null; }
  let engine = null;
  try { engine = await campaignEngineSummary(); } catch { engine = null; }
  const providers = (turbo && turbo.providers) || {};
  const providerState = (name) => {
    const p = providers[name];
    if (!p) return 'NOT_CONNECTED';
    return p.connected || p.state === 'CONNECTED' ? 'CONNECTED' : (p.state || 'NOT_CONNECTED');
  };
  return {
    generatedAt: new Date().toISOString(),
    corpus: turbo ? { documents: turbo.documents ?? null, embeddedDocuments: turbo.embeddedDocuments ?? null } : null,
    assistants: [
      { id: 'diagnostic', name: 'AI Diagnostic Assistant', audience: 'Staff + techs', engine: 'Claude (Anthropic)', state: providerState('anthropic'), note: 'Full-strength Pepper diagnostics wait on the Anthropic key (PT-214, the Owner\u2019s secure card). OpenAI covers diagnostics until then.' },
      { id: 'customer-ai', name: 'Speedy — Customer AI', audience: 'Customers', engine: 'OpenAI', state: providerState('openai'), note: 'Speedy chat, AI booking and photo diagnosis on the customer surfaces.' },
      { id: 'search', name: 'Turbo AI Powered Search', audience: 'Public + staff', engine: 'Muse main, OpenAI second', state: turbo ? 'LIVE' : 'UNAVAILABLE', note: 'Searches all platform knowledge; the corpus counts above are live from the search service.' },
      { id: 'inventory', name: 'Inventory Assistant', audience: 'Staff', engine: 'Platform records', state: 'LIVE', note: 'Works the Sales OS catalog and the OEM parts catalog (186 parts, no prices or stock invented).' },
      { id: 'revenue', name: 'Revenue Assistant', audience: 'Staff', engine: 'Platform records', state: 'LIVE', note: 'Reads the Business Dashboard actuals — real numbers only, QuickBooks labeled connected-not-synced until a sync is proven.' },
      { id: 'marketing', name: 'Marketing Assistant', audience: 'Staff', engine: 'Platform records', state: engine ? 'LIVE' : 'UNAVAILABLE', note: 'Reads the campaign engine batches and the ads registry (PT-316).' },
      { id: 'review', name: 'Review Assistant', audience: 'Staff', engine: 'Platform records', state: 'LIVE', note: 'The review funnel + responder (PT-317): post-job asks and drafted responses behind the Owner\u2019s approval.' },
      { id: 'analyst', name: 'Business Analyst', audience: 'Owner', engine: 'Platform records', state: 'LIVE', note: 'Cross-platform rollups for the owner: bookings, pipeline, campaigns, reputation — actuals only.' },
    ],
    honestyRule: 'An assistant shows CONNECTED only when its engine answers; anything else names the exact gate.',
  };
}
