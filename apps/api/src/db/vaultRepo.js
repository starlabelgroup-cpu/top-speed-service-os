import { db } from './client.js';

/**
 * Turbo Vault repository (Prisma / PostgreSQL).
 *
 * The vault is database-only by design: when the database is not
 * connected the routes answer an honest 503 — a vault that silently
 * fell back to memory would lose the owner's records on redeploy.
 *
 * Metadata serializers NEVER include secretCipher or fileCipher, so
 * list/search/detail responses cannot leak a secret by accident.
 */

export function vaultDb() {
  return db();
}

export function toVaultItemMeta(item) {
  if (!item) return null;
  const { secretCipher, fileCipher, ...rest } = item;
  return {
    ...rest,
    hasSecret: Boolean(secretCipher),
    hasFile: Boolean(fileCipher),
  };
}

export async function listVaultItems(companyId, { categorySlug, q } = {}) {
  const prisma = db();
  const where = { companyId };
  if (categorySlug) where.categorySlug = categorySlug;
  if (q) {
    where.OR = [
      { title: { contains: q, mode: 'insensitive' } },
      { summary: { contains: q, mode: 'insensitive' } },
      { username: { contains: q, mode: 'insensitive' } },
      { email: { contains: q, mode: 'insensitive' } },
      { url: { contains: q, mode: 'insensitive' } },
    ];
  }
  const items = await prisma.vaultItem.findMany({
    where,
    orderBy: [{ categorySlug: 'asc' }, { title: 'asc' }],
  });
  return items.map(toVaultItemMeta);
}

export async function getVaultItem(companyId, id) {
  const prisma = db();
  return prisma.vaultItem.findFirst({ where: { id, companyId } });
}

export async function createVaultItem(data) {
  const prisma = db();
  const item = await prisma.vaultItem.create({ data });
  return toVaultItemMeta(item);
}

export async function updateVaultItem(companyId, id, data) {
  const prisma = db();
  const existing = await prisma.vaultItem.findFirst({ where: { id, companyId } });
  if (!existing) return null;
  const item = await prisma.vaultItem.update({ where: { id }, data });
  return toVaultItemMeta(item);
}

export async function deleteVaultItem(companyId, id) {
  const prisma = db();
  const existing = await prisma.vaultItem.findFirst({ where: { id, companyId } });
  if (!existing) return false;
  await prisma.vaultItem.delete({ where: { id } });
  return true;
}

export async function countVaultItems(companyId) {
  const prisma = db();
  return prisma.vaultItem.count({ where: { companyId } });
}

export async function listVaultCustomCategories(companyId) {
  const prisma = db();
  return prisma.vaultCustomCategory.findMany({ where: { companyId }, orderBy: { name: 'asc' } });
}

export async function createVaultCustomCategory(data) {
  const prisma = db();
  return prisma.vaultCustomCategory.create({ data });
}

export async function logVaultAccess({ companyId, itemId, userId, action }) {
  const prisma = db();
  try {
    await prisma.vaultAccessLog.create({
      data: { companyId, itemId: itemId || null, userId, action },
    });
  } catch {
    // Audit logging must never break the vault operation itself; a
    // failed log write is surfaced by the access-log review instead.
  }
}

export async function listVaultAccessLog(companyId, limit = 100) {
  const prisma = db();
  return prisma.vaultAccessLog.findMany({
    where: { companyId },
    orderBy: { createdAt: 'desc' },
    take: Math.min(Math.max(limit, 1), 500),
  });
}
