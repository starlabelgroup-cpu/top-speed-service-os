-- Turbo Vault (2026-11-28): the owner's business asset database.
-- Additive only: three new tables; nothing existing is altered.
-- Secrets and file payloads are stored ONLY as AES-256-GCM envelopes
-- (secretCipher / fileCipher) — the encryption key lives in the API
-- deployment's environment (TURBO_VAULT_KEY), never in the database.

-- CreateTable
CREATE TABLE "VaultItem" (
    "id" UUID NOT NULL,
    "companyId" UUID NOT NULL,
    "categorySlug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'asset',
    "summary" TEXT,
    "url" TEXT,
    "username" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "address" TEXT,
    "secretCipher" TEXT,
    "secretLabel" TEXT,
    "fileCipher" TEXT,
    "fileName" TEXT,
    "fileMime" TEXT,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "expiresAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdById" UUID NOT NULL,
    "updatedById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VaultItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VaultCustomCategory" (
    "id" UUID NOT NULL,
    "companyId" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VaultCustomCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VaultAccessLog" (
    "id" UUID NOT NULL,
    "companyId" UUID NOT NULL,
    "itemId" UUID,
    "userId" UUID NOT NULL,
    "action" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VaultAccessLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "VaultItem_companyId_categorySlug_idx" ON "VaultItem"("companyId", "categorySlug");

-- CreateIndex
CREATE INDEX "VaultItem_companyId_title_idx" ON "VaultItem"("companyId", "title");

-- CreateIndex
CREATE UNIQUE INDEX "VaultCustomCategory_companyId_slug_key" ON "VaultCustomCategory"("companyId", "slug");

-- CreateIndex
CREATE INDEX "VaultAccessLog_companyId_createdAt_idx" ON "VaultAccessLog"("companyId", "createdAt");

-- CreateIndex
CREATE INDEX "VaultAccessLog_itemId_idx" ON "VaultAccessLog"("itemId");

-- AddForeignKey
ALTER TABLE "VaultAccessLog" ADD CONSTRAINT "VaultAccessLog_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "VaultItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;
