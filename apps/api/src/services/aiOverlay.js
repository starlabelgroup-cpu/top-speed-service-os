// ─── AI Search Upload Overlay ─────────────────────────────────────────────
// Owner directive 2026-12-03: "Create upload connectors to upload
// database information." Staff upload database records through the AI
// Search Database Manager; the records land here (platform store) and
// FLOW INTO the live searches:
//
//  - target 'corpus'  → Turbo AI Powered Search on every surface
//    (merged into the search pool by services/turboSearch.js; keyword
//    ranked — uploaded records carry no embedding vectors until the
//    embedding pass runs, and the manager says so).
//  - target 'catalog' → the Pepper Lists AI catalog search
//    (merged into services/plCatalog.js search results, labeled as
//    catalog records with source 'upload').
//
// Uploaded records are real, deletable data — never mixed into the
// code-defined corpora counts; the manager reports them separately.
import { store } from '../data/store.js';

const CAP = 1000;

export function listUploadedDocs() {
  return Array.isArray(store.aiSearchUploads) ? store.aiSearchUploads : [];
}

// The record kinds the upload connectors accept — the Owner 2026-12-03:
// products, services, businesses, places, people, things, parts, and
// information (page/faq).
export const UPLOAD_KINDS = ['product', 'service', 'business', 'place', 'person', 'thing', 'part', 'page', 'faq'];

export function addUploadedDocs(docs, uploadedBy = null) {
  if (!Array.isArray(store.aiSearchUploads)) store.aiSearchUploads = [];
  const added = [];
  for (const d of docs) {
    if (store.aiSearchUploads.length >= CAP) break;
    const kindRaw = String(d.type || 'thing').trim().toLowerCase();
    const rec = {
      id: `upload-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      target: d.target === 'catalog' ? 'catalog' : 'corpus',
      title: String(d.title || '').trim(),
      body: String(d.body || '').trim(),
      type: UPLOAD_KINDS.includes(kindRaw) ? kindRaw : 'thing',
      category: String(d.category || 'appliances').trim() || 'appliances',
      market: String(d.market || 'retail-products').trim() || 'retail-products',
      url: d.url ? String(d.url).trim() : null,
      keywords: Array.isArray(d.keywords) ? d.keywords.map((k) => String(k).trim()).filter(Boolean) : [],
      visibility: d.visibility === 'staff' ? 'staff' : 'public',
      uploadedBy,
      uploadedAt: new Date().toISOString(),
    };
    store.aiSearchUploads.push(rec);
    added.push(rec);
  }
  return added;
}

export function removeUploadedDoc(id) {
  if (!Array.isArray(store.aiSearchUploads)) return false;
  const before = store.aiSearchUploads.length;
  store.aiSearchUploads = store.aiSearchUploads.filter((d) => d.id !== id);
  return store.aiSearchUploads.length < before;
}

export function uploadCounts() {
  const rows = listUploadedDocs();
  return {
    total: rows.length,
    corpus: rows.filter((d) => d.target === 'corpus').length,
    catalog: rows.filter((d) => d.target === 'catalog').length,
  };
}

// Corpus-shaped projection for Turbo Search.
export function uploadedAsCorpusDocs() {
  return listUploadedDocs()
    .filter((d) => d.target === 'corpus')
    .map((d) => ({
      id: d.id, type: d.type, visibility: d.visibility,
      title: d.title, body: d.body, url: d.url,
      keywords: d.keywords.join(' '), uploaded: true,
    }));
}

// Catalog-shaped projection for Pepper Lists search (record shape of
// services/plCatalog.js search results).
export function uploadedAsCatalogResults() {
  return listUploadedDocs()
    .filter((d) => d.target === 'catalog')
    .map((d) => ({
      kind: 'catalog', slug: d.id, title: d.title, blurb: d.body,
      market: d.market, category: d.category, city: null,
      priceGuide: 'Varies', attrs: [], keywords: d.keywords,
      source: 'upload',
    }));
}
