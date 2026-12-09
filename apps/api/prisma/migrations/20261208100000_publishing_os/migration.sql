-- Ad Share Publishing OS (PT-399, 2026-12-08): the Codex 55
-- syndication layer ported onto the Everywhere / Ad Share stack.
-- Additive only: six new tables (channels, items, item versions,
-- permissions, events, balance entries). Moderation is structural
-- — an item can serve on a channel only when it is approved by
-- review AND permitted by the channel owner AND inside its
-- release–expiry window AND its category is not blocked by the
-- channel. Balance rows are records only; nothing here pays out.

-- CreateTable
CREATE TABLE "PublishingChannel" (
    "id" UUID NOT NULL,
    "ownerPartnerId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "blockedCategories" JSONB NOT NULL DEFAULT '[]',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PublishingChannel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PublishingItem" (
    "id" UUID NOT NULL,
    "ownerPartnerId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "sponsored" BOOLEAN NOT NULL DEFAULT false,
    "state" TEXT NOT NULL DEFAULT 'draft',
    "releaseAt" TIMESTAMP(3) NOT NULL,
    "expiryAt" TIMESTAMP(3) NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdById" UUID,
    "reviewedById" UUID,
    "reviewNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PublishingItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PublishingItemVersion" (
    "id" UUID NOT NULL,
    "itemId" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "snapshot" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PublishingItemVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PublishingPermission" (
    "id" UUID NOT NULL,
    "itemId" UUID NOT NULL,
    "channelId" UUID NOT NULL,
    "approved" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PublishingPermission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PublishingEvent" (
    "id" UUID NOT NULL,
    "actorId" UUID,
    "action" TEXT NOT NULL,
    "itemId" UUID,
    "channelId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PublishingEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PublishingBalanceEntry" (
    "id" UUID NOT NULL,
    "ownerPartnerId" UUID NOT NULL,
    "channelId" UUID NOT NULL,
    "benefits" INTEGER NOT NULL,
    "loss" INTEGER NOT NULL,
    "costs" INTEGER NOT NULL,
    "note" TEXT,
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PublishingBalanceEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PublishingChannel_ownerPartnerId_createdAt_idx" ON "PublishingChannel"("ownerPartnerId", "createdAt");

-- CreateIndex
CREATE INDEX "PublishingItem_ownerPartnerId_createdAt_idx" ON "PublishingItem"("ownerPartnerId", "createdAt");

-- CreateIndex
CREATE INDEX "PublishingItem_state_releaseAt_idx" ON "PublishingItem"("state", "releaseAt");

-- CreateIndex
CREATE UNIQUE INDEX "PublishingItemVersion_itemId_version_key" ON "PublishingItemVersion"("itemId", "version");

-- CreateIndex
CREATE INDEX "PublishingItemVersion_itemId_version_idx" ON "PublishingItemVersion"("itemId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "PublishingPermission_itemId_channelId_key" ON "PublishingPermission"("itemId", "channelId");

-- CreateIndex
CREATE INDEX "PublishingPermission_channelId_approved_idx" ON "PublishingPermission"("channelId", "approved");

-- CreateIndex
CREATE INDEX "PublishingEvent_itemId_createdAt_idx" ON "PublishingEvent"("itemId", "createdAt");

-- CreateIndex
CREATE INDEX "PublishingEvent_channelId_createdAt_idx" ON "PublishingEvent"("channelId", "createdAt");

-- CreateIndex
CREATE INDEX "PublishingBalanceEntry_channelId_createdAt_idx" ON "PublishingBalanceEntry"("channelId", "createdAt");

-- CreateIndex
CREATE INDEX "PublishingBalanceEntry_ownerPartnerId_createdAt_idx" ON "PublishingBalanceEntry"("ownerPartnerId", "createdAt");

-- AddForeignKey
ALTER TABLE "PublishingChannel" ADD CONSTRAINT "PublishingChannel_ownerPartnerId_fkey" FOREIGN KEY ("ownerPartnerId") REFERENCES "EverywherePartner"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublishingItem" ADD CONSTRAINT "PublishingItem_ownerPartnerId_fkey" FOREIGN KEY ("ownerPartnerId") REFERENCES "EverywherePartner"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublishingItemVersion" ADD CONSTRAINT "PublishingItemVersion_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "PublishingItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublishingPermission" ADD CONSTRAINT "PublishingPermission_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "PublishingItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublishingPermission" ADD CONSTRAINT "PublishingPermission_channelId_fkey" FOREIGN KEY ("channelId") REFERENCES "PublishingChannel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublishingBalanceEntry" ADD CONSTRAINT "PublishingBalanceEntry_ownerPartnerId_fkey" FOREIGN KEY ("ownerPartnerId") REFERENCES "EverywherePartner"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublishingBalanceEntry" ADD CONSTRAINT "PublishingBalanceEntry_channelId_fkey" FOREIGN KEY ("channelId") REFERENCES "PublishingChannel"("id") ON DELETE CASCADE ON UPDATE CASCADE;
