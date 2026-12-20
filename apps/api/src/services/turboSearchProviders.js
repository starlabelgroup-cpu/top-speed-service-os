/**
 * Turbo AI — AI platform adapters (renamed from Turbo AI Powered Search,
 * Owner directive 2026-12-19, PT-718; original platform directive
 * 2026-11-28: integrate with all AI platforms).
 *
 * One registry for every AI platform Turbo Search can use. A provider is
 * CONNECTED only when its API key is present in the server environment —
 * status is reported honestly and never faked: an adapter without a key
 * answers NOT_CONNECTED and any attempt to use it fails with a clear
 * error instead of silently falling back.
 *
 * Embeddings come from OpenAI only: the shipped corpus vectors
 * (data/turboSearchVectors.js) live in OpenAI's embedding space, and
 * vectors from another provider's model are not comparable to them even
 * at the same dimension count. Chat/answers can run on any connected
 * provider. Perplexity additionally offers web-grounded answers.
 */

import { museChat, providerStatus as museProviderStatus } from './museBrain.js';

const keyFrom = (...names) => {
  for (const name of names) {
    const value = process.env[name];
    if (value && String(value).trim()) return String(value).trim();
  }
  return null;
};

// Muse (Meta Muse) state comes from the shared Muse Brain module
// (Slice 1) — never duplicated here. CONNECTED only when MODEL_API_KEY
// is present in the server environment.
const museConnected = () => museProviderStatus().status === 'CONNECTED';
const providerConnected = (p) => (p.id === 'muse' ? museConnected() : !!keyFrom(...p.keyNames));

export const TURBO_PROVIDERS = [
  {
    id: 'muse',
    name: 'Meta Muse',
    keyNames: ['MODEL_API_KEY'],
    capabilities: ['chat'],
    note: 'Answer engine in the Turbo AI chain — second after OpenAI GPT-5 since 2026-12-19 (PT-718); was PRIMARY when connected under the 2026-12-08 directive. Runs through the shared Muse Brain provider (services/museBrain.js); CONNECTED only when MODEL_API_KEY is present in the server environment — until then Turbo Search falls through to the existing chain exactly as before.',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    keyNames: ['OPENAI_API_KEY_V2', 'OPENAI_API_KEY'],
    capabilities: ['embeddings', 'chat', 'web-search'],
    note: 'PRIMARY answer engine for Turbo AI Search & Discovery (Owner directive 2026-12-19, PT-718: OpenAI GPT-5 full knowledge powers both; default model gpt-5.6-sol) + corpus embeddings + web search.',
  },
  {
    id: 'google',
    name: 'Google Gemini',
    keyNames: ['GEMINI_API_KEY', 'GOOGLE_AI_API_KEY'],
    capabilities: ['chat'],
    note: 'Answer provider. Corpus embeddings stay on OpenAI (embedding spaces are not interchangeable).',
  },
  {
    id: 'anthropic',
    name: 'Anthropic Claude',
    keyNames: ['ANTHROPIC_API_KEY'],
    capabilities: ['chat'],
    note: 'Answer engine in the Turbo AI chain (Owner directive 2026-11-28; OpenAI GPT-5 is primary since 2026-12-19, PT-718). Answers the moment ANTHROPIC_API_KEY lands in the server environment; until then the second engine answers and says so.',
  },
  {
    id: 'perplexity',
    name: 'Perplexity',
    keyNames: ['PERPLEXITY_API_KEY'],
    capabilities: ['chat', 'web-search'],
    note: 'Answer provider with live web grounding (Sonar).',
  },
];

export function providerStatus() {
  return TURBO_PROVIDERS.map((p) => ({
    id: p.id,
    name: p.name,
    role: providerRole(p.id),
    status: providerConnected(p) ? 'CONNECTED' : 'NOT_CONNECTED',
    capabilities: p.capabilities,
    note: p.note,
  }));
}

/**
 * Answer-engine priority (Owner directive 2026-11-28: "Should run
 * muse ai main — then open ai second — then Claude and other ai
 * last"; updated 2026-12-08, Slice 2 of the Muse Agent business AI
 * program: Meta Muse is the PRIMARY answer provider when connected).
 * Updated 2026-12-19 (PT-718, Owner directive): OpenAI GPT-5 is the
 * PRIMARY answer engine for Turbo AI Search & Discovery and walks
 * first; then Muse, Anthropic Claude, Google, Perplexity. (Plain
 * 'gpt-5' was retired by OpenAI; the account's GPT-5 flagship is
 * gpt-5.6-sol — verified live on the account 2026-12-19.) When no provider is explicitly
 * chosen, Ask walks this list and the first CONNECTED engine answers
 * — and the response names the engine and its role, so a stand-in
 * answer is never passed off as the main engine's work.
 * Embeddings are NOT part of this priority: the corpus vectors live in
 * OpenAI's embedding space, so retrieval always embeds with OpenAI.
 */
export const ANSWER_PRIORITY = ['openai', 'muse', 'anthropic', 'google', 'perplexity'];
const PROVIDER_ROLES = { muse: 'main', anthropic: 'main', openai: 'main', google: 'additional', perplexity: 'additional' };
export function providerRole(id) {
  return PROVIDER_ROLES[id] || 'additional';
}
export function resolveAnswerProvider(requested) {
  if (requested) return { provider: requested, explicit: true, role: providerRole(requested) };
  for (const id of ANSWER_PRIORITY) {
    const p = TURBO_PROVIDERS.find((x) => x.id === id);
    if (p && providerConnected(p)) return { provider: id, explicit: false, role: providerRole(id) };
  }
  // No engine connected at all: keep the pre-Muse fallback
  // (anthropic) so the not-connected error contract is exactly what
  // it was before Slice 2. When Muse IS connected it is picked in
  // the loop above, so this fallback never shadows it.
  return { provider: 'anthropic', explicit: false, role: providerRole('anthropic') };
}

/**
 * Model catalog (Owner directive 2026-11-28: "Add all models open ai
 * and muse ai and agents"). OpenAI entries are the canonical chat
 * models verified on Top Speed's own OpenAI account on 2026-11-28
 * (103 models on the account; dated snapshots and audio/realtime/
 * transcribe variants omitted). Claude/Gemini/Perplexity entries are
 * those platforms' current chat models — usable the moment their API
 * key lands in the server environment; until then the provider reports
 * NOT_CONNECTED and choosing one fails honestly.
 */
export const TURBO_MODEL_CATALOG = {
  muse: { defaultModel: 'muse-wonder-1.0', models: ['muse-wonder-1.0'] },
  openai: {
    defaultModel: 'gpt-5.6-sol',
    models: [
      'gpt-5.6-sol', 'gpt-5.6-terra', 'gpt-5.6-luna',
      'gpt-5.5', 'gpt-5.5-pro', 'gpt-5.4', 'gpt-5.4-mini', 'gpt-5.4-nano', 'gpt-5.4-pro',
      'gpt-5.3-codex', 'gpt-5.2', 'gpt-5.2-pro', 'gpt-5.1',
      'gpt-4.1', 'gpt-4.1-mini', 'gpt-4o', 'gpt-4o-mini', 'o3',
    ],
  },
  google: { defaultModel: 'gemini-2.5-flash', models: ['gemini-2.5-pro', 'gemini-2.5-flash'] },
  anthropic: {
    defaultModel: 'claude-sonnet-4-5',
    models: ['claude-opus-4-5', 'claude-sonnet-4-5', 'claude-haiku-4-5'],
  },
  perplexity: { defaultModel: 'sonar', models: ['sonar', 'sonar-pro', 'sonar-reasoning'] },
};

export function modelCatalog() {
  // Emitted in answer-priority order (primary engine first) so every
  // surface's model picker lists Muse at the top when it is in the
  // priority list. Muse's model is resolved by museBrain (MUSE_MODEL
  // env, then 'muse-wonder-1.0'), not by the static catalog.
  return ANSWER_PRIORITY.map((id) => TURBO_PROVIDERS.find((p) => p.id === id))
    .filter(Boolean)
    .map((p) => ({
      provider: p.id,
      name: p.name,
      role: providerRole(p.id),
      status: providerConnected(p) ? 'CONNECTED' : 'NOT_CONNECTED',
      defaultModel: p.id === 'muse' ? museProviderStatus().model : TURBO_MODEL_CATALOG[p.id]?.defaultModel || null,
      models: p.id === 'muse' ? [museProviderStatus().model] : TURBO_MODEL_CATALOG[p.id]?.models || [],
    }));
}

function resolveModel(provider, requested) {
  const catalog = TURBO_MODEL_CATALOG[provider.id];
  if (!catalog) return requested || null;
  if (requested) {
    if (!catalog.models.includes(requested)) {
      const err = new Error(
        `Model ${requested} is not in the ${provider.name} catalog for Turbo Search. Available: ${catalog.models.join(', ')}`,
      );
      err.code = 'MODEL_UNKNOWN';
      err.provider = provider.id;
      err.models = catalog.models;
      throw err;
    }
    return requested;
  }
  return catalog.defaultModel;
}

/** AI agents that can drive Turbo Search (Owner directive 2026-11-28). */
export const TURBO_AGENTS = [
  {
    id: 'speedy',
    name: 'Speedy AI',
    surface: 'Customer and public surfaces',
    access: 'Turbo Search + Ask over the public corpus',
  },
  {
    id: 'pepper',
    name: 'Pepper (Ask Pepper)',
    surface: 'Staff workstations and the Tech App',
    access: 'Turbo Search + Ask + staff parts search',
  },
  {
    id: 'external-ai-agents',
    name: 'External AI agents — ChatGPT, Claude, Gemini, Copilot and any MCP client',
    surface: 'Model Context Protocol',
    access: 'MCP endpoint /api/v1/turbo-search/mcp with tools turbo_search and turbo_ask',
  },
];

function requireKey(provider) {
  const key = keyFrom(...provider.keyNames);
  if (!key) {
    const err = new Error(`${provider.name} is not connected (no API key in the server environment).`);
    err.code = 'PROVIDER_NOT_CONNECTED';
    err.provider = provider.id;
    throw err;
  }
  return key;
}

async function postJson(url, headers, payload, timeoutMs = 30000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(`Provider request failed (${res.status}): ${data?.error?.message || res.statusText}`);
      err.code = 'PROVIDER_ERROR';
      throw err;
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

/** Embed one query text in the corpus embedding space (OpenAI). Returns null when unavailable. */
export async function embedQuery(text) {
  const provider = TURBO_PROVIDERS.find((p) => p.id === 'openai');
  const key = keyFrom(...provider.keyNames);
  if (!key) return null;
  const base = process.env.OPENAI_API_BASE || 'https://api.openai.com';
  const data = await postJson(`${base}/v1/embeddings`, { authorization: `Bearer ${key}` }, {
    model: 'text-embedding-3-small',
    dimensions: 512,
    input: String(text).slice(0, 2000),
  });
  const vec = data?.data?.[0]?.embedding;
  return Array.isArray(vec) ? vec : null;
}

/** Run a chat completion on the chosen provider + model. Throws PROVIDER_NOT_CONNECTED when its key is absent, MODEL_UNKNOWN for a model outside the catalog. */
export async function chatAnswer(providerId, { system, user, maxTokens = 600, model: requestedModel }) {
  // Unknown provider ids keep the pre-Slice-2 fallback (OpenAI, the
  // registry's original first entry) — NOT the new first entry.
  const provider = TURBO_PROVIDERS.find((p) => p.id === providerId) || TURBO_PROVIDERS.find((p) => p.id === 'openai');
  if (provider.id === 'muse') {
    // Delegate the actual call to the shared Muse Brain provider —
    // no duplicated HTTP code. museChat returns null WITHOUT any
    // network call when MODEL_API_KEY is absent; convert that to the
    // same typed not-connected error every other provider raises, so
    // an explicit muse choice fails honestly and the automatic chain
    // (which only picks muse when CONNECTED) is unaffected. API
    // failures throw typed errors from museChat, so callers fall
    // through. Model resolution (MUSE_MODEL env / muse-wonder-1.0
    // default) is museBrain's, so the static catalog check below is
    // deliberately skipped for muse.
    const text = await museChat(
      [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      { model: requestedModel, maxTokens },
    );
    if (text === null) {
      const err = new Error(`${provider.name} is not connected (no API key in the server environment).`);
      err.code = 'PROVIDER_NOT_CONNECTED';
      err.provider = provider.id;
      throw err;
    }
    return text;
  }
  const key = requireKey(provider);
  const model = resolveModel(provider, requestedModel);
  if (provider.id === 'openai') {
    const base = process.env.OPENAI_API_BASE || 'https://api.openai.com';
    // GPT-5 / o-series models reject max_tokens and temperature —
    // they take max_completion_tokens and their default temperature.
    // Verified against the account on 2026-11-28 (gpt-5.4-mini 400'd
    // on the legacy parameter shape, 200 on the new one).
    const newGen = /^(gpt-5|o3|o4)/.test(model);
    const payload = newGen
      ? { model, max_completion_tokens: maxTokens, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] }
      : {
          model,
          temperature: 0.3,
          max_tokens: maxTokens,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user },
          ],
        };
    const data = await postJson(`${base}/v1/chat/completions`, { authorization: `Bearer ${key}` }, payload);
    return data?.choices?.[0]?.message?.content || '';
  }
  if (provider.id === 'perplexity') {
    const data = await postJson('https://api.perplexity.ai/chat/completions', { authorization: `Bearer ${key}` }, {
      model,
      temperature: 0.3,
      max_tokens: maxTokens,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    });
    return data?.choices?.[0]?.message?.content || '';
  }
  if (provider.id === 'google') {
    const data = await postJson(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
      {},
      {
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: { temperature: 0.3, maxOutputTokens: maxTokens },
      },
    );
    return (data?.candidates?.[0]?.content?.parts || []).map((part) => part.text || '').join('');
  }
  if (provider.id === 'anthropic') {
    const data = await postJson('https://api.anthropic.com/v1/messages', {
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
    }, {
      model,
      max_tokens: maxTokens,
      temperature: 0.3,
      system,
      messages: [{ role: 'user', content: user }],
    });
    return (data?.content || []).map((block) => block.text || '').join('');
  }
  const err = new Error(`Unknown provider: ${provider.id}`);
  err.code = 'PROVIDER_UNKNOWN';
  throw err;
}

/**
 * Web search — "search anything and anywhere" (Owner directive
 * 2026-11-28). Runs on OpenAI's web search (the second engine's
 * platform) and returns a grounded answer plus the real pages it came
 * from, so anything beyond the Top Speed corpus still gets an
 * accurate, cited answer instead of a dead end. Returns null when
 * OpenAI is not connected or the web search yields nothing usable.
 */
export async function webAnswer(question) {
  const provider = TURBO_PROVIDERS.find((p) => p.id === 'openai');
  const key = provider ? keyFrom(...provider.keyNames) : null;
  if (!key) return null;
  const base = process.env.OPENAI_API_BASE || 'https://api.openai.com';
  const data = await postJson(
    `${base}/v1/responses`,
    { authorization: `Bearer ${key}` },
    {
      model: 'gpt-5.6-sol',
      tools: [{ type: 'web_search' }],
      input: `Answer this question using web search. Be accurate, concise and factual, and prefer recent, authoritative sources.\n\nQuestion: ${String(question).slice(0, 500)}`,
    },
    45000,
  );
  let text = '';
  const citations = [];
  const seen = new Set();
  for (const item of data?.output || []) {
    if (item.type !== 'message') continue;
    for (const part of item.content || []) {
      if (part.type !== 'output_text') continue;
      text += part.text || '';
      for (const ann of part.annotations || []) {
        if (ann.type === 'url_citation' && ann.url && !seen.has(ann.url)) {
          seen.add(ann.url);
          citations.push({ title: ann.title || ann.url, url: ann.url, type: 'web' });
        }
      }
    }
  }
  if (!text.trim()) return null;
  return { answer: text.trim(), citations };
}
