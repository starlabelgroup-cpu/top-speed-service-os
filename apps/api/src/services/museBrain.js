/**
 * Muse Brain — Meta Model API provider for the Service OS
 * (Ramone directive 2026-12-08: "Muse Agent business AI for
 * everything", Slice 1 — the shared provider module).
 *
 * One client for Meta's Model API, which is OpenAI-compatible:
 * chat runs through POST /chat/completions on
 * https://api.meta.ai/v1 with a Bearer key.
 *
 * Honesty pattern (mirrors services/turboSearchProviders.js): the
 * provider is CONNECTED only when its API key is present in the
 * server environment — status is reported honestly and never faked.
 * Without a key the provider answers NOT_CONNECTED and museChat
 * returns null WITHOUT making any network call, so callers fall
 * through to their next engine instead of receiving a fabricated
 * answer. The key value is never logged, returned, or embedded
 * anywhere in this module's output.
 *
 * This is a pure service module: no route or other service imports
 * it yet. Wiring into Turbo Search, Speedy, and the other surfaces
 * lands in later slices of the same program.
 */

const MUSE_API_BASE = 'https://api.meta.ai/v1';
const DEFAULT_MODEL = 'muse-wonder-1.0';
const DEFAULT_TIMEOUT_MS = 30000;
const MAX_TIMEOUT_MS = 120000;

const keyFrom = (...names) => {
  for (const name of names) {
    const value = process.env[name];
    if (value && String(value).trim()) return String(value).trim();
  }
  return null;
};

const museKey = () => keyFrom('MODEL_API_KEY');

const museModel = (requested) => {
  if (requested && String(requested).trim()) return String(requested).trim();
  const envModel = process.env.MUSE_MODEL;
  if (envModel && String(envModel).trim()) return String(envModel).trim();
  return DEFAULT_MODEL;
};

export const MUSE_PROVIDER = {
  id: 'muse',
  name: 'Meta Muse',
  label: 'Muse Brain (Meta Model API)',
  keyNames: ['MODEL_API_KEY'],
  capabilities: ['chat'],
  role: 'business-ai',
  note: 'Shared Meta Model API provider for the Service OS (Muse Agent business AI). CONNECTED only when MODEL_API_KEY is present in the server environment; until then every caller falls through honestly.',
};

/**
 * Provider state, in the fleet's honesty pattern: CONNECTED only
 * when MODEL_API_KEY is present and non-empty, otherwise
 * NOT_CONNECTED. Never includes the key value.
 */
export function providerStatus() {
  return {
    id: MUSE_PROVIDER.id,
    name: MUSE_PROVIDER.name,
    label: MUSE_PROVIDER.label,
    role: MUSE_PROVIDER.role,
    status: museKey() ? 'CONNECTED' : 'NOT_CONNECTED',
    model: museModel(),
    capabilities: MUSE_PROVIDER.capabilities,
    note: MUSE_PROVIDER.note,
  };
}

async function postJson(url, headers, payload, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const bounded = Math.min(Math.max(Number(timeoutMs) || DEFAULT_TIMEOUT_MS, 1000), MAX_TIMEOUT_MS);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), bounded);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(`Muse Brain request failed (${res.status}): ${data?.error?.message || res.statusText}`);
      err.code = 'PROVIDER_ERROR';
      err.provider = MUSE_PROVIDER.id;
      err.status = res.status;
      throw err;
    }
    return data;
  } catch (err) {
    if (err && err.name === 'AbortError') {
      const timeoutErr = new Error(`Muse Brain request timed out after ${bounded}ms.`);
      timeoutErr.code = 'PROVIDER_TIMEOUT';
      timeoutErr.provider = MUSE_PROVIDER.id;
      throw timeoutErr;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Run a chat completion on the Meta Model API.
 *
 * @param {Array<{role: string, content: string}>} messages
 *   OpenAI-style message list (system / user / assistant).
 * @param {object} [opts]
 * @param {string} [opts.model]        Model override; defaults to
 *                                     process.env.MUSE_MODEL, then
 *                                     'muse-wonder-1.0'.
 * @param {number} [opts.maxTokens]    Max completion tokens (default 800).
 * @param {number} [opts.temperature]  Sampling temperature (default 0.3).
 * @param {number} [opts.timeoutMs]    Bounded request timeout.
 * @returns {Promise<string|null>} The assistant's reply text, or
 *   null when the provider is NOT_CONNECTED (no key in the server
 *   environment) — in that case NO network call is made. API
 *   failures throw (code PROVIDER_ERROR / PROVIDER_TIMEOUT) so the
 *   caller can fall through to its next engine; a response is never
 *   fabricated.
 */
export async function museChat(messages, opts = {}) {
  const key = museKey();
  if (!key) return null;
  if (!Array.isArray(messages) || messages.length === 0) {
    const err = new Error('museChat requires a non-empty messages array.');
    err.code = 'INVALID_MESSAGES';
    err.provider = MUSE_PROVIDER.id;
    throw err;
  }
  const payload = {
    model: museModel(opts.model),
    messages,
    temperature: typeof opts.temperature === 'number' ? opts.temperature : 0.3,
    max_tokens: typeof opts.maxTokens === 'number' ? opts.maxTokens : 800,
  };
  const data = await postJson(
    `${MUSE_API_BASE}/chat/completions`,
    { authorization: `Bearer ${key}` },
    payload,
    opts.timeoutMs,
  );
  const text = data?.choices?.[0]?.message?.content;
  return typeof text === 'string' ? text : '';
}

export default { MUSE_PROVIDER, providerStatus, museChat };
