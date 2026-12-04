// ─── AI Search Activity — the flow-back log ───────────────────────────────
// Ramone directive 2026-12-03: "All data must flow back to both database
// managers." Every AI search and chat on every surface — Turbo Search,
// Turbo Ask, Pepper Lists search, Speedy chat — records a lightweight
// activity entry here, and both workstation database managers (Turbo AI
// Search Manager + Super Speedy AI Manager) read the same feed, as does
// the ApplianceMan dashboard strip.
//
// Honest scope: this is the LIVE activity of the running deployment
// (in-memory ring buffer on the platform store, newest first, capped).
// It is an operations feed, not a permanent archive — it resets when the
// deployment restarts, and the managers label it that way.
import { store } from '../data/store.js';

const CAP = 300;

export function logAiActivity(entry) {
  try {
    if (!Array.isArray(store.aiSearchActivity)) store.aiSearchActivity = [];
    store.aiSearchActivity.unshift({
      at: new Date().toISOString(),
      engine: entry.engine || 'turbo',
      kind: entry.kind || 'search',
      query: String(entry.query || '').slice(0, 160),
      source: entry.source || null,
      results: typeof entry.results === 'number' ? entry.results : null,
      provider: entry.provider || null,
      location: entry.location || null,
    });
    if (store.aiSearchActivity.length > CAP) store.aiSearchActivity.length = CAP;
  } catch {
    /* Activity logging must never break the request that produced it. */
  }
}

export function recentAiActivity(limit = 50) {
  const n = Math.min(CAP, Math.max(1, Number(limit || 50)));
  return (store.aiSearchActivity || []).slice(0, n);
}

export function aiActivityCounts() {
  const rows = store.aiSearchActivity || [];
  const byKind = {};
  const byEngine = {};
  for (const r of rows) {
    byKind[r.kind] = (byKind[r.kind] || 0) + 1;
    byEngine[r.engine] = (byEngine[r.engine] || 0) + 1;
  }
  return { total: rows.length, byKind, byEngine, latestAt: rows[0]?.at || null };
}
