/**
 * Turbo AI Powered Search — retrieval + grounded answers
 * (Ramone directive 2026-11-28).
 *
 * Hybrid retrieval over the platform corpus (data/turboSearchDocs.js):
 * vector similarity against precomputed embeddings
 * (data/turboSearchVectors.js) merged with keyword scoring via
 * Reciprocal Rank Fusion. When no AI provider key is available the
 * search honestly degrades to keyword-only and says so in its mode.
 *
 * Visibility is enforced here, not by the caller: public searches can
 * never return staff documents (the parts catalog), and staff searches
 * must opt in explicitly. The answer layer is grounded — it may only
 * state what the retrieved documents state, must cite them, and must
 * never invent a price, a part price, a rating, or a policy.
 */
import { TURBO_SEARCH_DOCS, turboDocText } from '../data/turboSearchDocs.js';
import { TURBO_SEARCH_VECTORS, TURBO_EMBEDDING_MODEL } from '../data/turboSearchVectors.js';
import { embedQuery, chatAnswer, providerStatus } from './turboSearchProviders.js';

const PHONE = '(844) 460-7038';

// ---- Vector store (decoded once at module load) ------------------------------
const vectorById = new Map();
for (const [id, b64] of Object.entries(TURBO_SEARCH_VECTORS)) {
  const buf = Buffer.from(b64, 'base64');
  const vec = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
  let norm = 0;
  for (const v of vec) norm += v * v;
  vectorById.set(id, { vec, norm: Math.sqrt(norm) || 1 });
}

// ---- Keyword index -------------------------------------------------------------
const STOPWORDS = new Set(['the', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'my', 'is', 'it', 'for', 'on', 'do', 'you', 'does', 'what', 'how', 'much', 'near', 'me', 'i', 'we', 'can', 'with', 'your']);
function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t))
    // Light plural stemming so "managers" matches "manager" both ways.
    .map((t) => (t.length > 3 && t.endsWith('s') && !t.endsWith('ss') ? t.slice(0, -1) : t));
}
const docTokens = new Map();
for (const doc of TURBO_SEARCH_DOCS) {
  docTokens.set(doc.id, {
    title: new Set(tokenize(doc.title)),
    keywords: new Set(tokenize(doc.keywords || '')),
    body: new Set(tokenize(doc.body)),
    sku: doc.type === 'part' ? doc.id.slice('part:'.length).toLowerCase() : null,
  });
}
function keywordScore(query, tokens, doc) {
  const raw = String(query || '').toLowerCase();
  let score = 0;
  if (tokens.sku && raw.replace(/[^a-z0-9]/g, '').includes(tokens.sku.replace(/[^a-z0-9]/g, ''))) score += 50;
  for (const t of new Set(tokenize(query))) {
    if (tokens.title.has(t)) score += 3;
    if (tokens.keywords.has(t)) score += 2;
    if (tokens.body.has(t)) score += 1;
  }
  return score;
}

function cosine(queryVec, entry) {
  let dot = 0;
  let qNorm = 0;
  const n = Math.min(queryVec.length, entry.vec.length);
  for (let i = 0; i < n; i++) {
    dot += queryVec[i] * entry.vec[i];
    qNorm += queryVec[i] * queryVec[i];
  }
  return dot / ((Math.sqrt(qNorm) || 1) * entry.norm);
}

function snippet(doc, query) {
  const body = doc.body || '';
  if (body.length <= 220) return body;
  const terms = tokenize(query);
  const lower = body.toLowerCase();
  let idx = -1;
  for (const t of terms) {
    idx = lower.indexOf(t);
    if (idx >= 0) break;
  }
  const start = idx > 60 ? idx - 60 : 0;
  return (start > 0 ? '…' : '') + body.slice(start, start + 220) + '…';
}

/**
 * Search the corpus.
 * opts: { limit, types (array), staff (bool — include staff docs),
 *         embedding (Float32Array|number[]|null — injectable for drills) }
 */
export async function turboSearch(query, opts = {}) {
  const limit = Math.min(Math.max(parseInt(opts.limit, 10) || 8, 1), 25);
  const types = Array.isArray(opts.types) && opts.types.length ? new Set(opts.types) : null;
  const pool = TURBO_SEARCH_DOCS.filter(
    (d) => (opts.staff ? true : d.visibility === 'public') && (!types || types.has(d.type)),
  );
  let queryVec = 'embedding' in opts ? opts.embedding : null;
  let embeddingError = null;
  if (!('embedding' in opts)) {
    try {
      queryVec = await embedQuery(query);
    } catch (err) {
      embeddingError = err.message;
    }
  }
  const kw = pool.map((doc) => ({ doc, score: keywordScore(query, docTokens.get(doc.id), doc) }));
  const kwRanked = [...kw].sort((a, b) => b.score - a.score);
  const kwRank = new Map(kwRanked.map((entry, i) => [entry.doc.id, i + 1]));

  let vecRank = null;
  if (queryVec) {
    const vecScored = pool
      .filter((doc) => vectorById.has(doc.id))
      .map((doc) => ({ doc, score: cosine(queryVec, vectorById.get(doc.id)) }))
      .sort((a, b) => b.score - a.score);
    vecRank = new Map(vecScored.map((entry, i) => [entry.doc.id, i + 1]));
  }

  const RRF_K = 60;
  const questionShaped =
    /^\s*(how|what|do|does|are|can|is|when|where|who)\b/i.test(query) ||
    query.includes('?') ||
    /\b(pric\w*|cost|fee|warrant\w*|hours?|pay|book\w*|schedule)\b/i.test(query);
  const merged = pool.map((doc) => {
    let score = 1 / (RRF_K + (kwRank.get(doc.id) || pool.length + 1));
    if (vecRank) score += 1 / (RRF_K + (vecRank.get(doc.id) || pool.length + 1));
    // Question-shaped queries are usually answered by an FAQ doc, not a
    // service or city page — give FAQs a nudge so policy answers surface.
    if (questionShaped && doc.type === 'faq') score += 0.004;
    return { doc, score, kwScore: kw.find((k) => k.doc.id === doc.id)?.score || 0 };
  });
  merged.sort((a, b) => b.score - a.score);
  const eligible = merged.filter(
    (entry) => entry.kwScore > 0 || (vecRank && (vecRank.get(entry.doc.id) || 999) <= 25),
  );
  // Diversity cap: near-identical doc families (65 city pages) must not
  // flood the list. Cap each type at 3 in the visible results unless the
  // query itself names a city, in which case city pages are the intent.
  const queryTokens = new Set(tokenize(query));
  const namesCity = TURBO_SEARCH_DOCS.some(
    (d) => d.type === 'city' && d.title.toLowerCase().split(' ').some((w) => queryTokens.has(w.replace(/[^a-z]/g, ''))),
  );
  const perType = new Map();
  const diversified = [];
  for (const entry of eligible) {
    const cap = entry.doc.type === 'city' && namesCity ? limit : 3;
    const used = perType.get(entry.doc.type) || 0;
    if (used >= cap) continue;
    perType.set(entry.doc.type, used + 1);
    diversified.push(entry);
    if (diversified.length >= limit) break;
  }
  const results = diversified
    .map((entry) => ({
      id: entry.doc.id,
      type: entry.doc.type,
      title: entry.doc.title,
      snippet: snippet(entry.doc, query),
      url: entry.doc.url,
      score: Math.round(entry.score * 10000) / 10000,
    }));
  return {
    query,
    mode: vecRank ? 'hybrid' : 'keyword',
    embeddingError,
    count: results.length,
    results,
  };
}

const ASK_SYSTEM = [
  'You are Turbo AI Powered Search, the search assistant for Top Speed Appliance (Top Speed Service OS).',
  'Answer the user\'s question using ONLY the sources listed in the user message. Cite sources inline as [1], [2], etc. matching the source numbers.',
  'Rules: never invent a price, part price, rating, review count, statistic, or policy that is not in the sources. Parts never have prices in the sources — say part prices come from the distributor at order time. If the sources do not answer the question, say so plainly and give the phone number ' + PHONE + ' and the booking link https://topspeedserviceos.com/book.',
  'Hours are Monday–Friday 8:00 AM–7:00 PM only if a source states them. Keep the answer short, plain, and helpful — a friend, not a salesman. End with the most relevant source link when one applies.',
].join('\n');

export async function turboAsk(question, opts = {}) {
  const provider = opts.provider || 'openai';
  const found = await turboSearch(question, { limit: 5, staff: !!opts.staff });
  const sources = found.results;
  if (!sources.length) {
    return {
      answer: `I don't have that detail in Top Speed's published information. Call ${PHONE} or book online at https://topspeedserviceos.com/book and a Service Setter will confirm it for you.`,
      citations: [],
      provider: null,
      mode: found.mode,
    };
  }
  const sourceText = sources
    .map((s, i) => `[${i + 1}] ${s.title} — ${s.snippet} (link: ${s.url})`)
    .join('\n');
  const answer = await chatAnswer(provider, {
    system: ASK_SYSTEM,
    user: `Question: ${question}\n\nSources:\n${sourceText}`,
    maxTokens: 500,
  });
  return {
    answer: String(answer || '').trim(),
    citations: sources.map((s) => ({ title: s.title, url: s.url, type: s.type })),
    provider,
    mode: found.mode,
  };
}

export function turboStatus() {
  const byType = {};
  for (const doc of TURBO_SEARCH_DOCS) byType[doc.type] = (byType[doc.type] || 0) + 1;
  return {
    name: 'Turbo AI Powered Search',
    documents: TURBO_SEARCH_DOCS.length,
    byType,
    embeddingModel: TURBO_EMBEDDING_MODEL,
    embeddedDocuments: vectorById.size,
    providers: providerStatus(),
  };
}
