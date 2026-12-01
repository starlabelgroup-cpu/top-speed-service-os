/**
 * Mux — video infrastructure adapter for Media OS / Engage Overdrive TV
 * (Ramone directive 2026-11-30: "Integrate with Mux — I'll make account";
 * Mux is the Master Blueprint's first-named primary video provider).
 *
 * Raw REST over fetch (api.mux.com), no SDK dependency, matching the
 * codebase's provider style. Credentials live ONLY in environment
 * variables — MUX_TOKEN_ID + MUX_TOKEN_SECRET — set by the owner on the
 * deployment; they never appear in code, logs, or responses.
 *
 * Honesty rule (same as the distributor layer): the state is
 * NOT_CONNECTED until a real Mux API call succeeds with the configured
 * credentials. Having credentials on file is not a connection.
 */

const MUX_API = 'https://api.mux.com';

function muxCredentials() {
  const id = process.env.MUX_TOKEN_ID || '';
  const secret = process.env.MUX_TOKEN_SECRET || '';
  return id && secret ? { id, secret } : null;
}

async function muxFetch(path, { method = 'GET', body } = {}) {
  const creds = muxCredentials();
  if (!creds) {
    const err = new Error('MUX_NOT_CONNECTED');
    err.code = 'MUX_NOT_CONNECTED';
    throw err;
  }
  const auth = Buffer.from(creds.id + ':' + creds.secret, 'utf8').toString('base64');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(MUX_API + path, {
      method,
      signal: controller.signal,
      headers: {
        authorization: 'Basic ' + auth,
        'content-type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const err = new Error('MUX_HTTP_' + res.status);
      err.code = res.status === 401 || res.status === 403 ? 'MUX_CREDENTIALS_REJECTED' : 'MUX_HTTP_' + res.status;
      err.muxError = data?.error?.messages?.[0] || data?.error?.type || null;
      throw err;
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

/* ── connection state (probed live, cached 60s) ────────────────────── */

let statusCache = null;
let statusAt = 0;

export async function getMuxStatus() {
  if (statusCache && Date.now() - statusAt < 60 * 1000) return statusCache;
  let out;
  if (!muxCredentials()) {
    out = {
      provider: 'mux',
      state: 'NOT_CONNECTED',
      reason: 'credentials_missing',
      detail: 'MUX_TOKEN_ID / MUX_TOKEN_SECRET are not set on this deployment yet. The owner creates the Mux account and API token; once the keys land, this probe verifies the connection live.',
      checkedAt: new Date().toISOString(),
    };
  } else {
    try {
      const data = await muxFetch('/video/v1/assets?limit=1');
      const total = Array.isArray(data?.data) ? data.data.length : 0;
      out = {
        provider: 'mux',
        state: 'CONNECTED',
        reason: 'verified',
        detail: 'Mux answered the assets API with the configured credentials.',
        probeAssetsReturned: total,
        checkedAt: new Date().toISOString(),
      };
    } catch (e) {
      out = {
        provider: 'mux',
        state: e.code === 'MUX_CREDENTIALS_REJECTED' ? 'NOT_CONNECTED' : 'UNREACHABLE',
        reason: e.code === 'MUX_CREDENTIALS_REJECTED' ? 'credentials_rejected' : 'mux_unreachable',
        detail:
          e.code === 'MUX_CREDENTIALS_REJECTED'
            ? 'Mux rejected the configured credentials (401/403). The token may be revoked or copied wrong — the owner re-issues it in the Mux dashboard.'
            : 'Mux could not be reached from the API right now; the credentials are on file but unverified.',
        checkedAt: new Date().toISOString(),
      };
    }
  }
  statusCache = out;
  statusAt = Date.now();
  return out;
}

/* ── assets + uploads ──────────────────────────────────────────────── */

export function muxPlaybackUrl(playbackId) {
  return playbackId ? 'https://stream.mux.com/' + playbackId + '.m3u8' : null;
}

export function muxThumbnailUrl(playbackId, { time = 0, width = 640 } = {}) {
  return playbackId
    ? 'https://image.mux.com/' + playbackId + '/thumbnail.jpg?time=' + time + '&width=' + width
    : null;
}

function publicAsset(a) {
  const playback = (a.playback_ids || []).find((p) => p.policy === 'public') || (a.playback_ids || [])[0];
  const playbackId = playback?.id || null;
  return {
    id: a.id,
    status: a.status || null,
    durationSec: a.duration ? Math.round(a.duration) : null,
    aspectRatio: a.aspect_ratio || null,
    playbackId,
    playbackUrl: muxPlaybackUrl(playbackId),
    thumbnailUrl: muxThumbnailUrl(playbackId),
    createdAt: a.created_at ? new Date(Number(a.created_at) * 1000).toISOString() : null,
  };
}

export async function listMuxAssets(limit = 50) {
  const data = await muxFetch('/video/v1/assets?limit=' + Math.min(Math.max(limit, 1), 100));
  return (Array.isArray(data?.data) ? data.data : []).map(publicAsset);
}

/**
 * Create a Mux direct-creator upload. The returned URL is a one-shot
 * signed upload target for the console's browser upload; the asset is
 * created with a public playback policy so published videos can stream
 * in the channel players.
 */
export async function createMuxUpload({ corsOrigin = '*', passthrough = '' } = {}) {
  const data = await muxFetch('/video/v1/uploads', {
    method: 'POST',
    body: {
      cors_origin: corsOrigin,
      new_asset_settings: { playback_policies: ['public'] },
      ...(passthrough ? { passthrough: String(passthrough).slice(0, 255) } : {}),
    },
  });
  const up = data?.data || {};
  return { uploadId: up.id || null, uploadUrl: up.url || null, status: up.status || null, timeout: up.timeout ?? null };
}
