-- Top Speed Everywhere (PT-395, 2026-12-08): the Codex 52 starter's
-- proven workspace concepts ported into the Service OS. Additive
-- only — five new tables; nothing existing is altered. Hand-written
-- in the generated style (the discovery_os precedent). The starter
-- was read as reference and never run; no package price, fee or
-- performance figure is carried in any column.

-- CreateTable
CREATE TABLE "EverywherePartner" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'ADVERTISER',
    "contactEmail" TEXT,
    "city" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "sourceCode" TEXT NOT NULL,
    "destinationPath" TEXT NOT NULL DEFAULT '/book',
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdById" UUID,
    "reviewedById" UUID,
    "reviewNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EverywherePartner_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EverywhereRecord" (
    "id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "partnerId" UUID NOT NULL,
    "city" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "data" JSONB NOT NULL DEFAULT '{}',
    "state" TEXT NOT NULL DEFAULT 'submitted',
    "createdById" UUID,
    "reviewedById" UUID,
    "reviewNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EverywhereRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EverywherePointsEntry" (
    "id" UUID NOT NULL,
    "partnerId" UUID NOT NULL,
    "points" INTEGER NOT NULL,
    "reference" TEXT NOT NULL,
    "reason" TEXT,
    "awardedById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EverywherePointsEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EverywhereEvent" (
    "id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "sourceCode" TEXT NOT NULL,
    "recordId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EverywhereEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EverywhereAudit" (
    "id" UUID NOT NULL,
    "actorId" UUID,
    "action" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EverywhereAudit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "EverywherePartner_sourceCode_key" ON "EverywherePartner"("sourceCode");

-- CreateIndex
CREATE INDEX "EverywherePartner_status_createdAt_idx" ON "EverywherePartner"("status", "createdAt");

-- CreateIndex
CREATE INDEX "EverywherePartner_type_status_idx" ON "EverywherePartner"("type", "status");

-- CreateIndex
CREATE INDEX "EverywhereRecord_kind_state_idx" ON "EverywhereRecord"("kind", "state");

-- CreateIndex
CREATE INDEX "EverywhereRecord_partnerId_createdAt_idx" ON "EverywhereRecord"("partnerId", "createdAt");

-- CreateIndex
CREATE INDEX "EverywhereRecord_state_createdAt_idx" ON "EverywhereRecord"("state", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "EverywherePointsEntry_reference_key" ON "EverywherePointsEntry"("reference");

-- CreateIndex
CREATE INDEX "EverywherePointsEntry_partnerId_createdAt_idx" ON "EverywherePointsEntry"("partnerId", "createdAt");

-- CreateIndex
CREATE INDEX "EverywhereEvent_sourceCode_kind_idx" ON "EverywhereEvent"("sourceCode", "kind");

-- CreateIndex
CREATE INDEX "EverywhereEvent_kind_createdAt_idx" ON "EverywhereEvent"("kind", "createdAt");

-- CreateIndex
CREATE INDEX "EverywhereAudit_targetType_targetId_idx" ON "EverywhereAudit"("targetType", "targetId");

-- AddForeignKey
ALTER TABLE "EverywhereRecord" ADD CONSTRAINT "EverywhereRecord_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "EverywherePartner"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EverywherePointsEntry" ADD CONSTRAINT "EverywherePointsEntry_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "EverywherePartner"("id") ON DELETE CASCADE ON UPDATE CASCADE;
