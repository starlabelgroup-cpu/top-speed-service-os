/**
 * Turbo AI Powered Search — AI platform adapters (Ramone directive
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

const keyFrom = (...names) => {
  for (const name of names) {
    const value = process.env[name];
    if (value && String(value).trim()) return String(value).trim();
  }
  return null;
};

export const TURBO_PROVIDERS = [
  {
    id: 'openai',
    name: 'OpenAI',
    keyNames: ['OPENAI_API_KEY_V2', 'OPENAI_API_KEY'],
    capabilities: ['embeddings', 'chat'],
    note: 'Corpus embeddings + default answer provider.',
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
    note: 'Answer provider.',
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
    status: keyFrom(...p.keyNames) ? 'CONNECTED' : 'NOT_CONNECTED',
    capabilities: p.capabilities,
    note: p.note,
  }));
}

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
  const provider = TURBO_PROVIDERS[0];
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

/** Run a chat completion on the chosen provider. Throws PROVIDER_NOT_CONNECTED when its key is absent. */
export async function chatAnswer(providerId, { system, user, maxTokens = 600 }) {
  const provider = TURBO_PROVIDERS.find((p) => p.id === providerId) || TURBO_PROVIDERS[0];
  const key = requireKey(provider);
  if (provider.id === 'openai') {
    const base = process.env.OPENAI_API_BASE || 'https://api.openai.com';
    const data = await postJson(`${base}/v1/chat/completions`, { authorization: `Bearer ${key}` }, {
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      temperature: 0.3,
      max_tokens: maxTokens,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    });
    return data?.choices?.[0]?.message?.content || '';
  }
  if (provider.id === 'perplexity') {
    const data = await postJson('https://api.perplexity.ai/chat/completions', { authorization: `Bearer ${key}` }, {
      model: process.env.PERPLEXITY_MODEL || 'sonar',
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
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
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
      model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5',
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
