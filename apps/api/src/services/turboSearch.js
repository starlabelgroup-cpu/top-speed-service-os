/**
 * Turbo AI — retrieval + grounded answers (renamed 2026-12-19, PT-718)
 * (Owner directive 2026-11-28).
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
import { embedQuery, chatAnswer, providerStatus, modelCatalog, TURBO_AGENTS, resolveAnswerProvider, webAnswer } from './turboSearchProviders.js';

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
function tokensForDoc(doc) {
  return {
    title: new Set(tokenize(doc.title)),
    keywords: new Set(tokenize(doc.keywords || '')),
    body: new Set(tokenize(doc.body)),
    sku: doc.type === 'part' ? doc.id.slice('part:'.length).toLowerCase() : null,
  };
}
for (const doc of TURBO_SEARCH_DOCS) {
  docTokens.set(doc.id, tokensForDoc(doc));
}
// Uploaded records (AI Search Manager upload connectors) join the pool
// at query time with on-the-fly tokens; they keyword-rank until an
// embedding pass covers them.
import { uploadedAsCorpusDocs } from './aiOverlay.js';
import { pulseSearchResults } from './everywhere.js';
function tokensFor(doc) {
  let t = docTokens.get(doc.id);
  if (!t) { t = tokensForDoc(doc); docTokens.set(doc.id, t); }
  return t;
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
  const pool = [...TURBO_SEARCH_DOCS, ...uploadedAsCorpusDocs()].filter(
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
  const kw = pool.map((doc) => ({ doc, score: keywordScore(query, tokensFor(doc), doc) }));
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
      kwScore: entry.kwScore,
    }));
  const out = {
    query,
    mode: vecRank ? 'hybrid' : 'keyword',
    embeddingError,
    count: results.length,
    results,
  };
  out.recommendations = speedyRecommendations(query, results, opts.audience);
  // PulseSearch (PT-395): sponsored placements from the Everywhere
  // network ride BESIDE the organic results in their own array, each
  // labelled Sponsored. The organic results and their ranking above
  // are never adjusted by a placement; a placement lookup failure
  // degrades to an empty sponsored array, never a failed search.
  try {
    out.sponsored = await pulseSearchResults(query);
  } catch {
    out.sponsored = [];
  }
  return out;
}

/**
 * Speedy AI recommendations for Turbo Search (Owner directive
 * 2026-11-28: "Add speedy ai recommendations to turbo search").
 * Same card shape Speedy's own panel renders ({t, d, a, c}) and the
 * same rules Speedy follows: book the fix first ($99 diagnostic
 * credited), offer photo diagnosis for symptom questions, and add ONE
 * ecosystem pairing only when the customer's situation genuinely
 * touches it (owner rule in services/speedy.js, 2026-11-15). Every
 * fact stated is a locked platform fact.
 */
export function speedyRecommendations(query, results, audience) {
  const recs = [];
  const q = String(query || '').toLowerCase();
  const topService = (results || []).find((r) => r.type === 'service');
  const topSymptom = (results || []).find((r) => r.type === 'symptom');
  if (topService) {
    // Audience scoping (P-61 / D-22): on commercial surfaces the booking
    // card carries the commercial truth — written-quote pricing, never
    // the residential $99 diagnostic.
    if (audience === 'commercial') {
      recs.push({
        t: `Book ${topService.title}`,
        d: 'Commercial work is priced by written quote — no residential diagnostic fee, ever.',
        a: 'https://topspeedserviceos.com/commercial',
        c: 'Commercial booking',
      });
    } else {
      recs.push({
        t: `Book ${topService.title}`,
        d: 'The $99 diagnostic is credited toward the repair when you approve it.',
        a: 'https://topspeedserviceos.com/book',
        c: 'Book now',
      });
    }
  }
  if (/\b(property manager|property management|landlord|hoa|rental propert)/.test(q)) {
    recs.push({
      t: 'Appliance Connect Pro',
      d: 'For property managers: service requests across all your properties, photo reports, and one monthly invoice.',
      a: 'https://topspeedserviceos.com/appliance-connect-pro',
      c: 'Open',
    });
  } else if (/\b(restaurant|commercial|business|hotel|facility|office)/.test(q)) {
    recs.push({
      t: 'Appliance Pro — the commercial door',
      d: 'Equipment registry, priority dispatch, and a custom quote — commercial work never uses the residential $99 diagnostic.',
      a: 'https://topspeedserviceos.com/commercial',
      c: 'Open',
    });
  } else if (/\b(vent|lint)/.test(q)) {
    recs.push({
      t: 'Cleanout Vents',
      d: 'Dryer vent cleaning is handled by our network partner Cleanout Vents.',
      a: 'tel:+19549317997',
      c: 'Call 954-931-7997',
    });
  } else if (/\b(sell|selling|declutter|marketplace)/.test(q)) {
    recs.push({
      t: 'Pepper Lists',
      d: 'Selling something? Snap a photo and Pepper Lists drafts the listing for you.',
      a: 'https://pepperlists.com',
      c: 'Open',
    });
  } else if (/\b(technician|provider|looking for work|job)/.test(q)) {
    recs.push({
      t: 'Work with Top Speed',
      d: 'Technicians and providers join the network through Speedy Pro — Field Pro work orders and Appliance Plug in the Tech App.',
      a: 'https://topspeedserviceos.com/provider-join',
      c: 'Open',
    });
  } else if (/\b(refer|friend|offer|reward|discount|deal)/.test(q)) {
    recs.push({
      t: 'Refer & Earn',
      d: 'Your friend gets $25 off their first repair, and you earn service credit when their job completes.',
      a: 'https://topspeedserviceos.com/offers-rewards',
      c: 'Open',
    });
  }
  if (topSymptom && recs.length < 3) {
    recs.push({
      t: 'Not sure what’s wrong?',
      d: 'Send Speedy AI a photo for a preliminary read before you book.',
      a: 'https://topspeedserviceos.com/speedy',
      c: 'Ask Speedy',
    });
  }
  return recs.slice(0, 3);
}

const ASK_SYSTEM = [
  'You are Turbo AI, the search and discovery assistant for Top Speed Appliance (Top Speed Service OS), powered by OpenAI GPT-5.',
  'Answer the user\'s question using ONLY the sources listed in the user message. Cite sources inline as [1], [2], etc. matching the source numbers.',
  'Rules: never invent a price, part price, rating, review count, statistic, or policy that is not in the sources. Parts never have prices in the sources — say part prices come from the distributor at order time. If the sources do not answer the question, say so plainly and give the phone number ' + PHONE + ' and the booking link https://topspeedserviceos.com/book.',
  'Hours are Monday–Friday 8:00 AM–7:00 PM only if a source states them. Keep the answer short, plain, and helpful — a friend, not a salesman. End with the most relevant source link when one applies.',
].join('\n');

export async function turboAsk(question, opts = {}) {
  // Engine choice (Owner directive 2026-12-19, PT-718): OpenAI GPT-5 is
  // the main engine for Turbo AI; Muse second, other AI last (supersedes
  // the 2026-11-28 order for Turbo Search/Find). An explicitly chosen provider
  // is honored exactly (including its honest not-connected error); with
  // no choice, the first connected engine in priority order answers
  // and the response says which engine and role actually answered.
  const pick = resolveAnswerProvider(opts.provider);
  const provider = pick.provider;
  const found = await turboSearch(question, { limit: 5, staff: !!opts.staff, audience: opts.audience });
  const sources = found.results;
  // Grounding gate: vector search alone always finds *something*
  // semantically near, even for questions the corpus does not cover
  // at all (a World Series question "matches" error-code pages). A
  // question counts as covered only when the retrieved docs share
  // real terms with it — a strong top hit, or several weak ones.
  // Everything else goes to the web instead of a grounded dead end.
  const grounded =
    sources.length > 0 &&
    ((sources[0].kwScore || 0) >= 2 || sources.filter((s) => (s.kwScore || 0) >= 1).length >= 2);
  if (!grounded) {
    // Anything/anywhere: a question Top Speed's own information does
    // not cover goes to live web search instead of a dead end, and the
    // answer is labeled as coming from the web.
    const web = await webAnswer(question).catch(() => null);
    if (web) {
      return {
        answer: web.answer,
        citations: web.citations,
        provider: 'openai',
        providerRole: 'web-search',
        model: 'gpt-5.6-sol · web search',
        source: 'web',
        note: 'Nothing in Top Speed\'s published information covers this, so Turbo answered from the open web.',
        mode: found.mode,
        recommendations: found.recommendations || [],
      };
    }
    return {
      answer: `I don't have that detail in Top Speed's published information. Call ${PHONE} or book online at https://topspeedserviceos.com/book and a Service Setter will confirm it for you.`,
      citations: [],
      provider: null,
      model: null,
      mode: found.mode,
      recommendations: found.recommendations || [],
    };
  }
  const sourceText = sources
    .map((s, i) => `[${i + 1}] ${s.title} — ${s.snippet} (link: ${s.url})`)
    .join('\n');
  const answer = await chatAnswer(provider, {
    system: ASK_SYSTEM,
    user: `Question: ${question}\n\nSources:\n${sourceText}`,
    maxTokens: 1200,
    model: opts.model,
  });
  const out = {
    answer: String(answer || '').trim(),
    citations: sources.map((s) => ({ title: s.title, url: s.url, type: s.type })),
    provider,
    providerRole: pick.role,
    model: opts.model || null,
    mode: found.mode,
    recommendations: found.recommendations || [],
  };
  if (!pick.explicit && pick.role !== 'main') {
    out.note = 'Answered by a backup engine — Turbo AI\'s main engine is OpenAI GPT-5.';
  }
  return out;
}

export function turboStatus() {
  const byType = {};
  for (const doc of TURBO_SEARCH_DOCS) byType[doc.type] = (byType[doc.type] || 0) + 1;
  return {
    name: 'Turbo AI',
    documents: TURBO_SEARCH_DOCS.length,
    byType,
    embeddingModel: TURBO_EMBEDDING_MODEL,
    embeddedDocuments: vectorById.size,
    providers: providerStatus(),
    models: modelCatalog(),
    agents: TURBO_AGENTS,
  };
}
