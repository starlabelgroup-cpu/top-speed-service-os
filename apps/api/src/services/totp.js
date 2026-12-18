import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { hashPassword, verifyPassword } from './passwords.js';

/**
 * Authenticator-app 2-step codes (TOTP) — PT-229 (2026-11-29,
 * the Owner's directive: "same code system like others" — the standard
 * 6-digit authenticator codes used by Vercel / Google / GitHub,
 * RFC 6238 TOTP over RFC 4226 HOTP, HMAC-SHA1, 30-second step).
 *
 * This module is the cryptography + enrollment-state core. The
 * sign-in pipeline consumes it through services/layer2.js: an
 * enrolled account gains an AUTHENTICATOR channel alongside EMAIL
 * and SMS, and the Layer 2 verify step accepts a TOTP code or one
 * of the account's single-use recovery codes.
 *
 * Storage (User columns, migration 20261129134500_layer2_totp):
 *  - totpSecretEnc: the shared secret, AES-256-GCM encrypted. The
 *    key is derived from JWT_SECRET (always configured — the Layer 2
 *    challenge signer already hard-requires it) with an HMAC label,
 *    so no new environment variable can silently break enrollment.
 *    The plaintext secret is NEVER stored and never logged; it is
 *    shown exactly once, at enrollment begin (QR + manual key).
 *  - totpPendingEnc: the same envelope for an unconfirmed secret;
 *    confirming with a live code promotes it to totpSecretEnc.
 *  - totpRecovery: JSON array of scrypt hashes (services/passwords
 *    format) of the recovery codes. Plaintext recovery codes are
 *    returned exactly once, at confirm / regenerate.
 *  - totpLastCounter: the highest TOTP counter ever accepted for
 *    the account — a code from an already-used step never verifies
 *    twice (replay protection across the ±1-step window).
 *
 * RULE ZERO: nothing in this module gates the Master. Layer 2's
 * layer2Applies() short-circuits COMPANY_OWNER before any of this
 * is consulted, and enrollment refuses the Master for the sign-in
 * layer (his Vault-door step is a separate, owner-held control).
 */

export const TOTP = {
  digits: 6,
  stepSeconds: 30,
  windowSteps: 1,
  issuer: 'Top Speed',
  recoveryCodeCount: 8,
};

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function base32Encode(buffer) {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

export function base32Decode(text) {
  const clean = String(text || '').toUpperCase().replace(/[\s=-]+/g, '');
  let bits = 0;
  let value = 0;
  const out = [];
  for (const char of clean) {
    const idx = BASE32_ALPHABET.indexOf(char);
    if (idx === -1) throw new Error('Invalid base32 character');
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

/** HOTP (RFC 4226): HMAC-SHA1 over the 8-byte counter, dynamic truncation. */
export function hotp(secretBuffer, counter, digits = TOTP.digits) {
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(BigInt(counter));
  const digest = createHmac('sha1', secretBuffer).update(message).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const binary =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff);
  return String(binary % 10 ** digits).padStart(digits, '0');
}

export function totpCounter(atMs = Date.now()) {
  return Math.floor(atMs / 1000 / TOTP.stepSeconds);
}

/**
 * Verify a 6-digit code against a base32 secret. Returns the matched
 * counter (so the caller can enforce replay protection against
 * totpLastCounter) or null. Accepts the current step ± windowSteps.
 */
export function verifyTotp(secretBase32, rawCode, { atMs = Date.now(), lastCounter = -1 } = {}) {
  const code = String(rawCode ?? '').replace(/[\s-]/g, '');
  if (!/^\d{6}$/.test(code)) return null;
  let secret;
  try {
    secret = base32Decode(secretBase32);
  } catch {
    return null;
  }
  if (!secret.length) return null;
  const current = totpCounter(atMs);
  for (let delta = -TOTP.windowSteps; delta <= TOTP.windowSteps; delta += 1) {
    const counter = current + delta;
    if (counter <= lastCounter) continue;
    const expected = hotp(secret, counter);
    const a = Buffer.from(expected);
    const b = Buffer.from(code);
    if (a.length === b.length && timingSafeEqual(a, b)) return counter;
  }
  return null;
}

export function generateTotpSecret() {
  return base32Encode(randomBytes(20));
}

export function otpauthUri(secretBase32, accountLabel) {
  const label = encodeURIComponent(`${TOTP.issuer}:${accountLabel}`);
  const params = new URLSearchParams({
    secret: secretBase32,
    issuer: TOTP.issuer,
    algorithm: 'SHA1',
    digits: String(TOTP.digits),
    period: String(TOTP.stepSeconds),
  });
  return `otpauth://totp/${label}?${params.toString()}`;
}

// ---------------------------------------------------------------------------
// Secret encryption at rest: AES-256-GCM envelope, key derived from
// JWT_SECRET via HMAC with a fixed label (key separation). Envelope
// format mirrors services/vaultCrypto.js: v1.<iv>.<tag>.<ciphertext>
// with every part base64url.
// ---------------------------------------------------------------------------
function encryptionKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not configured');
  return createHmac('sha256', secret).update('totp-secret-encryption-v1').digest();
}

export function encryptSecret(plaintext) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ['v1', iv.toString('base64url'), tag.toString('base64url'), ciphertext.toString('base64url')].join('.');
}

export function decryptSecret(envelope) {
  const parts = String(envelope || '').split('.');
  if (parts.length !== 4 || parts[0] !== 'v1') throw new Error('Malformed encrypted secret');
  const [, ivPart, tagPart, dataPart] = parts;
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(ivPart, 'base64url'));
  decipher.setAuthTag(Buffer.from(tagPart, 'base64url'));
  return Buffer.concat([decipher.update(Buffer.from(dataPart, 'base64url')), decipher.final()]).toString('utf8');
}

// ---------------------------------------------------------------------------
// Recovery codes: 8 single-use codes, shown once as XXXX-XXXX groups
// of the base32 alphabet; only scrypt hashes are stored.
// ---------------------------------------------------------------------------
export function generateRecoveryCodes(count = TOTP.recoveryCodeCount) {
  const codes = [];
  for (let i = 0; i < count; i += 1) {
    const raw = base32Encode(randomBytes(5)); // 8 chars
    codes.push(`${raw.slice(0, 4)}-${raw.slice(4)}`);
  }
  return codes;
}

export async function hashRecoveryCodes(codes) {
  const hashes = [];
  for (const code of codes) hashes.push(await hashPassword(normalizeRecoveryCode(code)));
  return hashes;
}

export function normalizeRecoveryCode(code) {
  return String(code || '').toUpperCase().replace(/[\s-]+/g, '');
}

/**
 * Check an entered code against the stored recovery hashes. Returns
 * the index of the matched hash (the caller removes it — single
 * use) or -1. Recovery entry accepts the code with or without the
 * dash / spacing, in any case.
 */
export async function matchRecoveryCode(storedHashes, rawCode) {
  const normalized = normalizeRecoveryCode(rawCode);
  if (!/^[A-Z2-7]{8}$/.test(normalized)) return -1;
  const hashes = Array.isArray(storedHashes) ? storedHashes : [];
  for (let i = 0; i < hashes.length; i += 1) {
    if (await verifyPassword(normalized, hashes[i])) return i;
  }
  return -1;
}
