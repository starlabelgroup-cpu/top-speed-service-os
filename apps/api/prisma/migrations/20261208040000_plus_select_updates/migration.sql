-- Plus Select (PT-381, 2026-12-08): the parts price-book & inventory
-- update system. Additive only — four new tables; nothing existing
-- is altered. Hand-written in the generated style (the fly_network /
-- fly_global / sensor_network precedent).
-- Distributor updates arrive by price-list file or manual entry
-- (distributor access is manual — no live API sync exists for any
-- distributor), are staged as PartUpdateRuns with computed diff
-- lines, and publish only on owner-level approval. A line's
-- appliedPrior snapshot is what rollback replays.

-- CreateTable
CREATE TABLE "PartDistributorPrice" (
    "id" UUID NOT NULL,
    "partId" UUID NOT NULL,
    "distributorKey" TEXT NOT NULL,
    "distributorPartNumber" TEXT,
    "costCents" INTEGER,
    "stockState" TEXT NOT NULL DEFAULT 'UNKNOWN',
    "stockQty" INTEGER,
    "isChosenSource" BOOLEAN NOT NULL DEFAULT false,
    "updatedByRunId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PartDistributorPrice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PartUpdateRun" (
    "id" UUID NOT NULL,
    "runRef" TEXT NOT NULL,
    "distributorKey" TEXT NOT NULL,
    "sourceType" TEXT NOT NULL DEFAULT 'FILE_IMPORT',
    "sourceLabel" TEXT,
    "status" TEXT NOT NULL DEFAULT 'STAGED',
    "rowCount" INTEGER NOT NULL DEFAULT 0,
    "validCount" INTEGER NOT NULL DEFAULT 0,
    "errorCount" INTEGER NOT NULL DEFAULT 0,
    "changeCount" INTEGER NOT NULL DEFAULT 0,
    "stagedById" UUID,
    "stagedByEmail" TEXT,
    "approvedById" UUID,
    "approvedByEmail" TEXT,
    "approvedAt" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3),
    "rolledBackById" UUID,
    "rolledBackByEmail" TEXT,
    "rolledBackAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PartUpdateRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PartUpdateLine" (
    "id" UUID NOT NULL,
    "runId" UUID NOT NULL,
    "sku" TEXT NOT NULL,
    "partId" UUID,
    "distributorPartNumber" TEXT,
    "kind" TEXT NOT NULL,
    "flags" TEXT NOT NULL DEFAULT '[]',
    "oldCostCents" INTEGER,
    "newCostCents" INTEGER,
    "oldStockState" TEXT,
    "newStockState" TEXT,
    "oldStockQty" INTEGER,
    "newStockQty" INTEGER,
    "newPartName" TEXT,
    "newPartBrand" TEXT,
    "newPartCategory" TEXT,
    "appliedPrior" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PartUpdateLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PartPlatformPublish" (
    "id" UUID NOT NULL,
    "platformKey" TEXT NOT NULL,
    "bookVersion" INTEGER NOT NULL DEFAULT 0,
    "lastRunId" UUID,
    "lastRunRef" TEXT,
    "lastPublishedAt" TIMESTAMP(3),
    "lastAction" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PartPlatformPublish_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PartDistributorPrice_partId_distributorKey_key" ON "PartDistributorPrice"("partId", "distributorKey");

-- CreateIndex
CREATE INDEX "PartDistributorPrice_distributorKey_idx" ON "PartDistributorPrice"("distributorKey");

-- CreateIndex
CREATE UNIQUE INDEX "PartUpdateRun_runRef_key" ON "PartUpdateRun"("runRef");

-- CreateIndex
CREATE INDEX "PartUpdateRun_status_createdAt_idx" ON "PartUpdateRun"("status", "createdAt");

-- CreateIndex
CREATE INDEX "PartUpdateRun_distributorKey_idx" ON "PartUpdateRun"("distributorKey");

-- CreateIndex
CREATE INDEX "PartUpdateLine_runId_idx" ON "PartUpdateLine"("runId");

-- CreateIndex
CREATE UNIQUE INDEX "PartPlatformPublish_platformKey_key" ON "PartPlatformPublish"("platformKey");

-- AddForeignKey
ALTER TABLE "PartDistributorPrice" ADD CONSTRAINT "PartDistributorPrice_partId_fkey" FOREIGN KEY ("partId") REFERENCES "Part"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PartUpdateLine" ADD CONSTRAINT "PartUpdateLine_runId_fkey" FOREIGN KEY ("runId") REFERENCES "PartUpdateRun"("id") ON DELETE CASCADE ON UPDATE CASCADE;
