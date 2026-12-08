-- Plus Select partner sync (PT-381 flag F2, 2026-12-08): the
-- connection between the Plus Select published price book and the
-- Appliance Plus Parts Supply partner storefront. Additive only —
-- one new table; nothing existing is altered. Hand-written in the
-- generated style (the plus_select_updates precedent).
-- Every authenticated read of the key-gated partner feed records a
-- row here (book version served, item count, consumer label); the
-- Plus Select console derives the partner connection state from
-- these records — CONNECTED only when the storefront's own
-- consumer label appears. No figures live in this table.

-- CreateTable
CREATE TABLE "PartPartnerSync" (
    "id" UUID NOT NULL,
    "platformKey" TEXT NOT NULL,
    "bookVersion" INTEGER NOT NULL DEFAULT 0,
    "itemCount" INTEGER NOT NULL DEFAULT 0,
    "consumer" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PartPartnerSync_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PartPartnerSync_platformKey_createdAt_idx" ON "PartPartnerSync"("platformKey", "createdAt");
