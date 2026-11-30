import { Router } from 'express';

import { ROLES } from '../config/security.js';
import { VAULT_SYSTEM_CATEGORIES, isVaultCategorySlug } from '../data/vaultCategories.js';
import {
  countVaultItems,
  createVaultCustomCategory,
  createVaultItem,
  deleteVaultItem,
  getVaultItem,
  listVaultAccessLog,
  listVaultCustomCategories,
  listVaultItems,
  logVaultAccess,
  toVaultItemMeta,
  updateVaultItem,
  vaultDb,
} from '../db/vaultRepo.js';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { DUMMY_HASH_PROMISE, verifyPassword } from '../services/passwords.js';
import { decryptSecret, encryptSecret, vaultEncryptionConfigured } from '../services/vaultCrypto.js';
import { issueVaultUnlock, verifyVaultUnlock } from '../services/vaultUnlock.js';
import {
  vaultTotpEnrolled,
  beginVaultTotp,
  confirmVaultTotp,
  verifyVaultUnlockCode,
  disableVaultTotp,
  regenerateVaultRecovery,
} from '../services/vaultTotp.js';

/**
 * Turbo Vault — the owner's business asset database (Ramone directive
 * 2026-11-28, "highest security layers").
 *
 * Security layers, in the order a request meets them:
 *  1. A dedicated strict rate limiter on every vault route.
 *  2. Platform authentication (signed session).
 *  3. Company context.
 *  4. COMPANY_OWNER role only — the Master. Not staff, not company
 *     admins, not platform admins: the vault is the owner's alone.
 *  5. Secrets and files exist in the database ONLY as AES-256-GCM
 *     envelopes (services/vaultCrypto); the key lives in the
 *     deployment environment, never in the database.
 *  6. List, search and detail responses carry metadata only — a
 *     secret value can leave the server through exactly one door:
 *  7. POST /vault/items/:id/reveal, which additionally requires a
 *     fresh vault unlock (password step-up, 10-minute grant,
 *     services/vaultUnlock).
 *  8. Every unlock, reveal, create, update and delete is written to
 *     the vault access log.
 *  9. Items are company-scoped; another company's item id answers
 *     404, so existence never leaks across tenants.
 * There is deliberately NO bulk export endpoint — an export door is
 * an exfiltration door.
 */

const router = Router();

// Layer 1 — strict rate limiting (failed unlock attempts counted
// separately; a successful unlock clears the bucket, and nothing here
// can lock the Master out of his account — it only slows guessing).
const vaultBuckets = new Map();
function rateBucket(key, limit, windowMs) {
  const now = Date.now();
  const bucket = vaultBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    vaultBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  bucket.count += 1;
  return bucket.count > limit;
}
function vaultRateLimit(req, res, next) {
  const key = `vault:${req.user?.id || req.ip || 'anon'}`;
  if (rateBucket(key, 120, 15 * 60 * 1000)) {
    return res.status(429).json({ error: 'Too many vault requests — slow down and try again shortly.' });
  }
  return next();
}
const unlockFailures = new Map();
function unlockThrottled(userId) {
  const entry = unlockFailures.get(userId);
  if (!entry || entry.resetAt <= Date.now()) return false;
  return entry.count >= 10;
}
function recordUnlockFailure(userId) {
  const now = Date.now();
  const entry = unlockFailures.get(userId);
  if (!entry || entry.resetAt <= now) unlockFailures.set(userId, { count: 1, resetAt: now + 15 * 60 * 1000 });
  else entry.count += 1;
}

// Layers 2–4 — the owner gate, applied per route (this router mounts
// at the shared /api/v1 prefix, so nothing here is unscoped).
const ownerGate = [vaultRateLimit, authenticate, requireCompany, requireRole(ROLES.COMPANY_OWNER)];

function requireDb(req, res, next) {
  if (!vaultDb()) {
    return res.status(503).json({
      error: 'vault_database_not_connected',
      message: 'Turbo Vault needs the platform database. DATABASE_URL is not connected on this deployment.',
    });
  }
  return next();
}

function requireUnlock(req, res, next) {
  const token = req.get('x-vault-unlock');
  if (!verifyVaultUnlock(token, req.user)) {
    return res.status(403).json({
      error: 'vault_locked',
      message: 'The vault is locked. Unlock with your account password first (POST /vault/unlock) — the grant lasts 10 minutes.',
    });
  }
  return next();
}

function requireEncryption(req, res, next) {
  if (!vaultEncryptionConfigured()) {
    return res.status(503).json({
      error: 'vault_encryption_not_configured',
      message: 'Secret storage is not switched on yet: the TURBO_VAULT_KEY encryption key has not been set on the API deployment.',
    });
  }
  return next();
}

function cleanString(value, max = 500) {
  if (value == null) return null;
  const text = String(value).trim();
  return text ? text.slice(0, max) : null;
}

function itemFieldsFromBody(body, { partial = false } = {}) {
  const fields = {};
  const set = (key, value) => {
    if (!partial || value !== undefined) fields[key] = value;
  };
  set('title', body.title !== undefined ? cleanString(body.title, 200) : undefined);
  set('categorySlug', body.categorySlug !== undefined ? cleanString(body.categorySlug, 60) : undefined);
  set('kind', body.kind !== undefined ? cleanString(body.kind, 40) || 'asset' : undefined);
  set('summary', body.summary !== undefined ? cleanString(body.summary, 2000) : undefined);
  set('url', body.url !== undefined ? cleanString(body.url, 1000) : undefined);
  set('username', body.username !== undefined ? cleanString(body.username, 300) : undefined);
  set('email', body.email !== undefined ? cleanString(body.email, 300) : undefined);
  set('phone', body.phone !== undefined ? cleanString(body.phone, 60) : undefined);
  set('address', body.address !== undefined ? cleanString(body.address, 1000) : undefined);
  set('secretLabel', body.secretLabel !== undefined ? cleanString(body.secretLabel, 120) : undefined);
  set('fileName', body.fileName !== undefined ? cleanString(body.fileName, 300) : undefined);
  set('fileMime', body.fileMime !== undefined ? cleanString(body.fileMime, 120) : undefined);
  set('notes', body.notes !== undefined ? cleanString(body.notes, 5000) : undefined);
  if (body.tags !== undefined) {
    fields.tags = Array.isArray(body.tags) ? body.tags.map((t) => String(t).slice(0, 40)).slice(0, 20) : [];
  }
  if (body.expiresAt !== undefined) {
    fields.expiresAt = body.expiresAt ? new Date(body.expiresAt) : null;
    if (fields.expiresAt && Number.isNaN(fields.expiresAt.getTime())) fields.expiresAt = null;
  }
  for (const key of Object.keys(fields)) if (fields[key] === undefined) delete fields[key];
  return fields;
}

router.get('/vault/status', ownerGate, async (req, res) => {
  const database = vaultDb() ? 'connected' : 'not-connected';
  let itemCount = null;
  let customCategoryCount = null;
  if (vaultDb()) {
    try {
      itemCount = await countVaultItems(req.companyId);
      customCategoryCount = (await listVaultCustomCategories(req.companyId)).length;
    } catch {
      return res.status(503).json({ error: 'vault_tables_not_ready', message: 'The vault tables are not in place yet — the deployment migration may still be running.' });
    }
  }
  return res.json({
    name: 'Turbo Vault',
    ownerOnly: true,
    database,
    encryption: vaultEncryptionConfigured() ? 'configured' : 'not-configured',
    unlockTtlSeconds: 600,
    categories: VAULT_SYSTEM_CATEGORIES.length + (customCategoryCount || 0),
    items: itemCount,
    securityLayers: [
      'owner-role-only',
      'aes-256-gcm-encrypted-secrets',
      'password-step-up-unlock-10-minutes',
      'metadata-only-responses',
      'reveal-only-secret-door',
      'full-access-log',
      'strict-rate-limits',
      'no-bulk-export',
    ],
  });
});

router.get('/vault/categories', ownerGate, requireDb, async (req, res) => {
  const custom = await listVaultCustomCategories(req.companyId);
  return res.json({
    categories: [
      ...VAULT_SYSTEM_CATEGORIES.map((c) => ({ ...c, system: true })),
      ...custom.map((c) => ({ slug: c.slug, name: c.name, description: c.description || '', secretKinds: false, system: false })),
    ],
  });
});

router.post('/vault/categories', ownerGate, requireDb, async (req, res) => {
  const name = cleanString(req.body?.name, 80);
  if (!name) return res.status(400).json({ error: 'A category name is required.' });
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  if (!slug) return res.status(400).json({ error: 'That name cannot be used as a category.' });
  const custom = await listVaultCustomCategories(req.companyId);
  if (isVaultCategorySlug(slug, custom.map((c) => c.slug))) {
    return res.status(409).json({ error: 'That category already exists.' });
  }
  const created = await createVaultCustomCategory({
    companyId: req.companyId,
    slug,
    name,
    description: cleanString(req.body?.description, 300),
  });
  await logVaultAccess({ companyId: req.companyId, userId: req.user.id, action: 'category_create' });
  return res.status(201).json({ category: { slug: created.slug, name: created.name, description: created.description || '', system: false } });
});

router.get('/vault/items', ownerGate, requireDb, async (req, res) => {
  const items = await listVaultItems(req.companyId, {
    categorySlug: cleanString(req.query.category, 60) || undefined,
    q: cleanString(req.query.q, 200) || undefined,
  });
  return res.json({ items });
});

router.post('/vault/items', ownerGate, requireDb, async (req, res) => {
  const body = req.body || {};
  const fields = itemFieldsFromBody(body);
  if (!fields.title) return res.status(400).json({ error: 'A title is required.' });
  if (!fields.categorySlug) return res.status(400).json({ error: 'A category is required.' });
  const custom = await listVaultCustomCategories(req.companyId);
  if (!isVaultCategorySlug(fields.categorySlug, custom.map((c) => c.slug))) {
    return res.status(400).json({ error: 'Unknown category.' });
  }
  const data = {
    ...fields,
    kind: fields.kind || 'asset',
    tags: fields.tags || [],
    companyId: req.companyId,
    createdById: req.user.id,
    updatedById: req.user.id,
  };
  if (body.secret != null && String(body.secret).length > 0) {
    if (!vaultEncryptionConfigured()) {
      return res.status(503).json({ error: 'vault_encryption_not_configured', message: 'Set the TURBO_VAULT_KEY encryption key on the API deployment before storing secrets.' });
    }
    if (String(body.secret).length > 32768) return res.status(413).json({ error: 'That secret is too large to store.' });
    data.secretCipher = encryptSecret(String(body.secret));
  }
  if (body.fileDataUrl != null && String(body.fileDataUrl).length > 0) {
    if (!vaultEncryptionConfigured()) {
      return res.status(503).json({ error: 'vault_encryption_not_configured', message: 'Set the TURBO_VAULT_KEY encryption key on the API deployment before storing files.' });
    }
    if (String(body.fileDataUrl).length > 4200000) return res.status(413).json({ error: 'That file is too large to store in the vault (about 3 MB maximum).' });
    data.fileCipher = encryptSecret(String(body.fileDataUrl));
  }
  const item = await createVaultItem(data);
  await logVaultAccess({ companyId: req.companyId, itemId: item.id, userId: req.user.id, action: 'create' });
  return res.status(201).json({ item });
});

router.get('/vault/items/:id', ownerGate, requireDb, async (req, res) => {
  const item = await getVaultItem(req.companyId, req.params.id);
  if (!item) return res.status(404).json({ error: 'Vault item not found.' });
  return res.json({ item: toVaultItemMeta(item) });
});

router.patch('/vault/items/:id', ownerGate, requireDb, async (req, res) => {
  const body = req.body || {};
  const existing = await getVaultItem(req.companyId, req.params.id);
  if (!existing) return res.status(404).json({ error: 'Vault item not found.' });
  const fields = itemFieldsFromBody(body, { partial: true });
  if (fields.categorySlug) {
    const custom = await listVaultCustomCategories(req.companyId);
    if (!isVaultCategorySlug(fields.categorySlug, custom.map((c) => c.slug))) {
      return res.status(400).json({ error: 'Unknown category.' });
    }
  }
  const data = { ...fields, updatedById: req.user.id };
  if (body.secret !== undefined) {
    if (body.secret === null || body.secret === '' || body.clearSecret === true) data.secretCipher = null;
    else {
      if (!vaultEncryptionConfigured()) {
        return res.status(503).json({ error: 'vault_encryption_not_configured', message: 'Set the TURBO_VAULT_KEY encryption key on the API deployment before storing secrets.' });
      }
      if (String(body.secret).length > 32768) return res.status(413).json({ error: 'That secret is too large to store.' });
      data.secretCipher = encryptSecret(String(body.secret));
    }
  }
  if (body.fileDataUrl !== undefined) {
    if (body.fileDataUrl === null || body.fileDataUrl === '' || body.clearFile === true) data.fileCipher = null;
    else {
      if (!vaultEncryptionConfigured()) {
        return res.status(503).json({ error: 'vault_encryption_not_configured', message: 'Set the TURBO_VAULT_KEY encryption key on the API deployment before storing files.' });
      }
      if (String(body.fileDataUrl).length > 4200000) return res.status(413).json({ error: 'That file is too large to store in the vault (about 3 MB maximum).' });
      data.fileCipher = encryptSecret(String(body.fileDataUrl));
    }
  }
  const item = await updateVaultItem(req.companyId, req.params.id, data);
  await logVaultAccess({ companyId: req.companyId, itemId: req.params.id, userId: req.user.id, action: 'update' });
  return res.json({ item });
});

router.delete('/vault/items/:id', ownerGate, requireDb, async (req, res) => {
  const removed = await deleteVaultItem(req.companyId, req.params.id);
  if (!removed) return res.status(404).json({ error: 'Vault item not found.' });
  await logVaultAccess({ companyId: req.companyId, itemId: null, userId: req.user.id, action: 'delete' });
  return res.json({ deleted: true });
});

// The step-up: re-enter the account password to unlock reveals for
// 10 minutes. Failed attempts are throttled per owner; a success
// clears the bucket. Nothing here can lock the account itself.
router.post('/vault/unlock', ownerGate, requireDb, async (req, res) => {
  if (unlockThrottled(req.user.id)) {
    return res.status(429).json({ error: 'Too many failed unlock attempts — wait a few minutes and try again.' });
  }
  const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
  if (code) {
    const prisma = vaultDb();
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) return res.status(404).json({ error: 'Account not found.' });
    const save = (fields) => prisma.user.update({ where: { id: req.user.id }, data: fields });
    try {
      const { method } = await verifyVaultUnlockCode(user, code, save);
      unlockFailures.delete(req.user.id);
      const grant = issueVaultUnlock(req.user);
      if (!grant) return res.status(503).json({ error: 'Unlock is not available on this deployment (JWT_SECRET missing).' });
      await logVaultAccess({ companyId: req.companyId, userId: req.user.id, action: 'unlock_totp' });
      return res.json({ unlock: grant, method });
    } catch (error) {
      recordUnlockFailure(req.user.id);
      await logVaultAccess({ companyId: req.companyId, userId: req.user.id, action: 'unlock_failed' });
      return res.status(error.status || 500).json({ error: error.message || 'That code did not work.', code: error.code });
    }
  }
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const prisma = vaultDb();
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  const stored = user?.passwordHash || (await DUMMY_HASH_PROMISE);
  const ok = password.length > 0 && (await verifyPassword(password, stored)) && Boolean(user);
  if (!ok) {
    recordUnlockFailure(req.user.id);
    await logVaultAccess({ companyId: req.companyId, userId: req.user.id, action: 'unlock_failed' });
    return res.status(401).json({ error: 'That password did not match.' });
  }
  unlockFailures.delete(req.user.id);
  const grant = issueVaultUnlock(req.user);
  if (!grant) return res.status(503).json({ error: 'Unlock is not available on this deployment (JWT_SECRET missing).' });
  await logVaultAccess({ companyId: req.companyId, userId: req.user.id, action: 'unlock' });
  return res.json({ unlock: grant });
});

// Vault authenticator (PT-229 Stage 3): the vault door's own code step,
// separate from Layer 2 — the Master is exempt from the sign-in layer
// by Rule Zero, so the vault holds its own enrollment. All owner-only.
async function vaultTotpContext(req) {
  const prisma = vaultDb();
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  const save = (fields) => prisma.user.update({ where: { id: req.user.id }, data: fields });
  return { user, save };
}
function vaultTotpError(res, error) {
  return res.status(error.status || 500).json({ error: error.message || 'That code did not work.', code: error.code });
}

router.get('/vault/totp', ownerGate, requireDb, async (req, res) => {
  const { user } = await vaultTotpContext(req);
  if (!user) return res.status(404).json({ error: 'Account not found.' });
  return res.json({ enrolled: vaultTotpEnrolled(user), enabledAt: user.vaultTotpEnabledAt ?? null });
});

router.post('/vault/totp/begin', ownerGate, requireDb, async (req, res) => {
  try {
    const { user, save } = await vaultTotpContext(req);
    if (!user) return res.status(404).json({ error: 'Account not found.' });
    const result = await beginVaultTotp(user, save);
    return res.json({ authenticator: result });
  } catch (error) {
    return vaultTotpError(res, error);
  }
});

router.post('/vault/totp/confirm', ownerGate, requireDb, async (req, res) => {
  try {
    const { user, save } = await vaultTotpContext(req);
    if (!user) return res.status(404).json({ error: 'Account not found.' });
    const code = typeof req.body?.code === 'string' ? req.body.code : '';
    const result = await confirmVaultTotp(user, code, save);
    await logVaultAccess({ companyId: req.companyId, userId: req.user.id, action: 'totp_enrolled' });
    return res.json(result);
  } catch (error) {
    return vaultTotpError(res, error);
  }
});

router.post('/vault/totp/recovery', ownerGate, requireDb, async (req, res) => {
  try {
    const { user, save } = await vaultTotpContext(req);
    if (!user) return res.status(404).json({ error: 'Account not found.' });
    const code = typeof req.body?.code === 'string' ? req.body.code : '';
    const result = await regenerateVaultRecovery(user, code, save);
    await logVaultAccess({ companyId: req.companyId, userId: req.user.id, action: 'totp_recovery_regenerated' });
    return res.json(result);
  } catch (error) {
    return vaultTotpError(res, error);
  }
});

router.post('/vault/totp/disable', ownerGate, requireDb, async (req, res) => {
  try {
    const { user, save } = await vaultTotpContext(req);
    if (!user) return res.status(404).json({ error: 'Account not found.' });
    const code = typeof req.body?.code === 'string' ? req.body.code : '';
    await disableVaultTotp(user, code, save);
    await logVaultAccess({ companyId: req.companyId, userId: req.user.id, action: 'totp_disabled' });
    return res.json({ enrolled: false });
  } catch (error) {
    return vaultTotpError(res, error);
  }
});

// The ONLY door a secret value leaves through: owner + fresh unlock
// + logged, every single time.
router.post('/vault/items/:id/reveal', ownerGate, requireDb, requireUnlock, requireEncryption, async (req, res) => {
  const item = await getVaultItem(req.companyId, req.params.id);
  if (!item) return res.status(404).json({ error: 'Vault item not found.' });
  const secret = item.secretCipher ? decryptSecret(item.secretCipher) : null;
  const fileDataUrl = item.fileCipher ? decryptSecret(item.fileCipher) : null;
  if (item.secretCipher && secret === null) {
    return res.status(500).json({ error: 'That secret could not be decrypted — the vault key may have changed.' });
  }
  await logVaultAccess({ companyId: req.companyId, itemId: item.id, userId: req.user.id, action: 'reveal' });
  return res.json({
    id: item.id,
    title: item.title,
    secretLabel: item.secretLabel,
    secret,
    fileName: item.fileName,
    fileMime: item.fileMime,
    fileDataUrl,
  });
});

router.get('/vault/access-log', ownerGate, requireDb, async (req, res) => {
  const limit = Number.parseInt(String(req.query.limit || '100'), 10) || 100;
  const entries = await listVaultAccessLog(req.companyId, limit);
  return res.json({ entries });
});

export default router;
