import crypto from 'node:crypto';

/**
 * Turbo Vault encryption (Ramone directive 2026-11-28).
 *
 * Secrets and file payloads are stored ONLY as AES-256-GCM envelopes.
 * The 32-byte key lives in the TURBO_VAULT_KEY environment variable
 * (base64) on the API deployment — it is never stored in the database,
 * never logged, and never returned by any route. When the key is not
 * configured the vault still works as a registry, but secret-bearing
 * writes and reveals answer an honest 503 naming the missing step.
 */

const KEY_ENV = 'TURBO_VAULT_KEY';

function loadKey() {
  const raw = process.env[KEY_ENV];
  if (!raw) return null;
  try {
    const key = Buffer.from(raw, 'base64');
    return key.length === 32 ? key : null;
  } catch {
    return null;
  }
}

export function vaultEncryptionConfigured() {
  return loadKey() !== null;
}

export function encryptSecret(plaintext) {
  const key = loadKey();
  if (!key) return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return JSON.stringify({
    v: 1,
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    ct: ct.toString('base64'),
  });
}

export function decryptSecret(envelope) {
  const key = loadKey();
  if (!key || !envelope) return null;
  try {
    const parsed = JSON.parse(envelope);
    if (parsed.v !== 1) return null;
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(parsed.iv, 'base64'));
    decipher.setAuthTag(Buffer.from(parsed.tag, 'base64'));
    const pt = Buffer.concat([decipher.update(Buffer.from(parsed.ct, 'base64')), decipher.final()]);
    return pt.toString('utf8');
  } catch {
    return null;
  }
}
