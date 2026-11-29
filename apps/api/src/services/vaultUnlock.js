import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Turbo Vault unlock grants — the step-up layer (Ramone directive
 * 2026-11-28: "highest security layers").
 *
 * The vault stays LOCKED even inside a signed-in Master session.
 * Revealing a secret requires a fresh unlock: the owner re-enters the
 * account password (POST /vault/unlock) and receives a short-lived
 * grant token (10 minutes) that reveal calls must present. Grants are
 * HMAC-signed with a domain-separated key derived from JWT_SECRET, so
 * a platform session token can never be replayed as a vault grant and
 * a vault grant can never act as a session token. Verification is
 * stateless (serverless-safe) and constant-time.
 */

const PURPOSE = 'turbo-vault-unlock';
export const VAULT_UNLOCK_TTL_SECONDS = 10 * 60;

function unlockKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret) return null;
  return createHmac('sha256', secret).update(PURPOSE).digest();
}

function b64urlJson(obj) {
  return Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url');
}

export function issueVaultUnlock(user) {
  const key = unlockKey();
  if (!key) return null;
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64urlJson({ alg: 'HS256', typ: 'VAULT' })}.${b64urlJson({
    sub: user.id,
    companyId: user.companyId,
    purpose: PURPOSE,
    iat: now,
    exp: now + VAULT_UNLOCK_TTL_SECONDS,
  })}`;
  const signature = createHmac('sha256', key).update(unsigned).digest('base64url');
  return { token: `${unsigned}.${signature}`, expiresInSeconds: VAULT_UNLOCK_TTL_SECONDS };
}

export function verifyVaultUnlock(token, user) {
  const key = unlockKey();
  if (!key || !token || !user) return false;
  const parts = String(token).split('.');
  if (parts.length !== 3) return false;
  const unsigned = `${parts[0]}.${parts[1]}`;
  const expected = createHmac('sha256', key).update(unsigned).digest('base64url');
  const given = Buffer.from(parts[2]);
  const want = Buffer.from(expected);
  if (given.length !== want.length || !timingSafeEqual(given, want)) return false;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    if (payload.purpose !== PURPOSE) return false;
    if (payload.sub !== user.id || payload.companyId !== user.companyId) return false;
    if (typeof payload.exp !== 'number' || payload.exp < Math.floor(Date.now() / 1000)) return false;
    return true;
  } catch {
    return false;
  }
}
