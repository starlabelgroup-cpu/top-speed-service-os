/**
 * Vault authenticator (PT-229 Stage 3) — the code step at the Turbo
 * Vault door.
 *
 * Deliberately SEPARATE from Layer 2: the Master is exempt from the
 * sign-in code layer by Rule Zero, and Layer 2 enrollment refuses the
 * Master for exactly that reason. This enrollment belongs to the
 * vault alone — its only consumer is POST /vault/unlock — so the
 * owner can hold a second factor on the vault without the sign-in
 * layer ever gating his account.
 *
 * Same primitives and doctrine as Layer 2 (services/totp.js):
 *  - the secret is stored ONLY as an AES-256-GCM envelope;
 *  - TOTP codes are replay-protected by the highest accepted counter;
 *  - recovery codes are scrypt-hashed, shown once, single-use;
 *  - disabling or regenerating demands the authenticator itself —
 *    a recovery code opens the door but can never mint new codes.
 *
 * Storage (User columns, migration 20261129163000_vault_totp):
 * vaultTotpSecretEnc / vaultTotpPendingEnc / vaultTotpEnabledAt /
 * vaultTotpRecovery / vaultTotpLastCounter.
 *
 * Every function takes the user row plus a save(fields) callback so
 * the routes own persistence (vaultDb) and this module stays pure.
 */
import {
  generateTotpSecret, encryptSecret, decryptSecret, verifyTotp,
  otpauthUri, generateRecoveryCodes, hashRecoveryCodes, matchRecoveryCode,
} from './totp.js';
import { qrSvg } from './qrCodes.js';

function fail(status, code, message) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  throw error;
}

export function vaultTotpEnrolled(user) {
  return Boolean(user?.vaultTotpSecretEnc && user?.vaultTotpEnabledAt);
}

export async function beginVaultTotp(user, save) {
  if (vaultTotpEnrolled(user)) {
    fail(400, 'VAULT_TOTP_ALREADY_ENROLLED', 'An authenticator is already set up on the vault. Remove it first if you need to start over.');
  }
  const secret = generateTotpSecret();
  await save({ vaultTotpPendingEnc: encryptSecret(secret) });
  const uri = otpauthUri(secret, user.email);
  return { secret, otpauthUri: uri, qrSvg: qrSvg(uri) };
}

export async function confirmVaultTotp(user, rawCode, save) {
  if (vaultTotpEnrolled(user)) {
    fail(400, 'VAULT_TOTP_ALREADY_ENROLLED', 'An authenticator is already set up on the vault.');
  }
  if (!user?.vaultTotpPendingEnc) {
    fail(400, 'VAULT_TOTP_NO_PENDING', 'Start vault authenticator setup first, then confirm it with a code.');
  }
  const matchedCounter = verifyTotp(decryptSecret(user.vaultTotpPendingEnc), rawCode, { lastCounter: -1 });
  if (matchedCounter === null) {
    fail(401, 'VAULT_TOTP_INVALID_CODE', 'That code did not match the setup key — check the app and try again.');
  }
  const recoveryCodes = generateRecoveryCodes();
  await save({
    vaultTotpSecretEnc: user.vaultTotpPendingEnc,
    vaultTotpPendingEnc: null,
    vaultTotpEnabledAt: new Date(),
    vaultTotpLastCounter: matchedCounter,
    vaultTotpRecovery: await hashRecoveryCodes(recoveryCodes),
  });
  // Plaintext recovery codes leave the server exactly once: here.
  return { recoveryCodes };
}

async function proveVaultTotp(user, rawCode, save, atMs = Date.now()) {
  // Authenticator-only proof for destructive actions (disable /
  // regenerate). A recovery code is never accepted here.
  if (!vaultTotpEnrolled(user)) {
    fail(400, 'VAULT_TOTP_NOT_ENROLLED', 'No authenticator is set up on the vault yet.');
  }
  if (!/^\d{6}$/.test(String(rawCode || '').replace(/[\s-]/g, ''))) {
    fail(401, 'VAULT_TOTP_INVALID_CODE', 'Enter the 6-digit code from your authenticator app.');
  }
  const matchedCounter = verifyTotp(decryptSecret(user.vaultTotpSecretEnc), rawCode, {
    atMs,
    lastCounter: typeof user.vaultTotpLastCounter === 'number' ? user.vaultTotpLastCounter : -1,
  });
  if (matchedCounter === null) {
    fail(401, 'VAULT_TOTP_INVALID_CODE', 'That code did not work — it may have just rolled over; try the current one.');
  }
  await save({ vaultTotpLastCounter: matchedCounter });
  return true;
}

/**
 * The unlock-door check: a live TOTP code, or one single-use recovery
 * code. Returns { method: 'totp' | 'recovery' } or throws 401.
 */
export async function verifyVaultUnlockCode(user, rawCode, save, atMs = Date.now()) {
  if (!vaultTotpEnrolled(user)) {
    fail(400, 'VAULT_TOTP_NOT_ENROLLED', 'No authenticator is set up on the vault yet — use your password, or set one up first.');
  }
  const cleaned = String(rawCode || '').replace(/[\s-]/g, '');
  if (/^\d{6}$/.test(cleaned)) {
    await proveVaultTotp(user, cleaned, save, atMs);
    return { method: 'totp' };
  }
  const hashes = Array.isArray(user.vaultTotpRecovery) ? user.vaultTotpRecovery : [];
  const idx = await matchRecoveryCode(hashes, rawCode);
  if (idx >= 0) {
    const remaining = hashes.slice();
    remaining.splice(idx, 1);
    await save({ vaultTotpRecovery: remaining });
    return { method: 'recovery' };
  }
  fail(401, 'VAULT_TOTP_INVALID_CODE', 'That code did not work.');
}

export async function disableVaultTotp(user, rawCode, save, atMs = Date.now()) {
  await proveVaultTotp(user, rawCode, save, atMs);
  await save({
    vaultTotpSecretEnc: null,
    vaultTotpPendingEnc: null,
    vaultTotpEnabledAt: null,
    vaultTotpRecovery: null,
    vaultTotpLastCounter: null,
  });
  return { enrolled: false };
}

export async function regenerateVaultRecovery(user, rawCode, save, atMs = Date.now()) {
  await proveVaultTotp(user, rawCode, save, atMs);
  const recoveryCodes = generateRecoveryCodes();
  await save({ vaultTotpRecovery: await hashRecoveryCodes(recoveryCodes) });
  return { recoveryCodes };
}
