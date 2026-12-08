-- FLY Network (PT-375, 2026-12-08): the owned-network serving layer
-- ported from the FLY starter into the Service OS. Additive only —
-- five new tables and four new enums; nothing existing is altered.
-- Hand-written in the generated style (the ad_network_campaigns
-- precedent). Every delivery event is billable=false (demo/nonbillable
-- serving); FlyPay is ledger-only with no payment rails, and the
-- publisher/network split columns stay null until the split is set.

-- CreateEnum
CREATE TYPE "FlyStatus" AS ENUM ('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'ACTIVE', 'PAUSED', 'COMPLETED', 'REJECTED');

-- CreateEnum
CREATE TYPE "FlyPlacementStatus" AS ENUM ('DEMO', 'DRAFT', 'ACTIVE', 'PAUSED');

-- CreateEnum
CREATE TYPE "FlyEventType" AS ENUM ('IMPRESSION', 'CLICK');

-- CreateEnum
CREATE TYPE "FlyLedgerType" AS ENUM ('RESERVE', 'DELIVERY_ACCRUAL', 'REFUND_CREDIT');

-- CreateTable
CREATE TABLE "FlyCampaign" (
    "id" UUID NOT NULL,
    "flyRef" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "market" TEXT NOT NULL,
    "target" INTEGER NOT NULL,
    "budgetCents" INTEGER NOT NULL,
    "cpmCents" INTEGER NOT NULL DEFAULT 500,
    "durationDays" INTEGER NOT NULL DEFAULT 7,
    "creative" JSONB,
    "notes" TEXT,
    "status" "FlyStatus" NOT NULL DEFAULT 'DRAFT',
    "delivered" INTEGER NOT NULL DEFAULT 0,
    "clicks" INTEGER NOT NULL DEFAULT 0,
    "lastReconciledDelivered" INTEGER NOT NULL DEFAULT 0,
    "createdById" UUID,
    "decidedById" UUID,
    "decidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FlyCampaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FlyPlacement" (
    "id" UUID NOT NULL,
    "flyRef" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "surface" TEXT NOT NULL,
    "format" TEXT NOT NULL DEFAULT 'card',
    "placementKey" TEXT NOT NULL,
    "status" "FlyPlacementStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FlyPlacement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FlyServeRequest" (
    "nonce" TEXT NOT NULL,
    "campaignId" UUID NOT NULL,
    "placementId" UUID NOT NULL,
    "createdAt" INTEGER NOT NULL,

    CONSTRAINT "FlyServeRequest_pkey" PRIMARY KEY ("nonce")
);

-- CreateTable
CREATE TABLE "FlyDeliveryEvent" (
    "id" UUID NOT NULL,
    "nonce" TEXT NOT NULL,
    "campaignId" UUID NOT NULL,
    "placementId" UUID NOT NULL,
    "type" "FlyEventType" NOT NULL,
    "billable" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FlyDeliveryEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FlyLedgerEntry" (
    "id" UUID NOT NULL,
    "campaignId" UUID NOT NULL,
    "type" "FlyLedgerType" NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "deliveredCount" INTEGER NOT NULL DEFAULT 0,
    "publisherShareCents" INTEGER,
    "networkShareCents" INTEGER,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FlyLedgerEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FlyCampaign_flyRef_key" ON "FlyCampaign"("flyRef");

-- CreateIndex
CREATE INDEX "FlyCampaign_status_market_idx" ON "FlyCampaign"("status", "market");

-- CreateIndex
CREATE UNIQUE INDEX "FlyPlacement_flyRef_key" ON "FlyPlacement"("flyRef");

-- CreateIndex
CREATE UNIQUE INDEX "FlyPlacement_placementKey_key" ON "FlyPlacement"("placementKey");

-- CreateIndex
CREATE INDEX "FlyServeRequest_campaignId_idx" ON "FlyServeRequest"("campaignId");

-- CreateIndex
CREATE UNIQUE INDEX "FlyDeliveryEvent_nonce_type_key" ON "FlyDeliveryEvent"("nonce", "type");

-- CreateIndex
CREATE INDEX "FlyDeliveryEvent_campaignId_type_createdAt_idx" ON "FlyDeliveryEvent"("campaignId", "type", "createdAt");

-- CreateIndex
CREATE INDEX "FlyLedgerEntry_campaignId_type_createdAt_idx" ON "FlyLedgerEntry"("campaignId", "type", "createdAt");

-- AddForeignKey
ALTER TABLE "FlyServeRequest" ADD CONSTRAINT "FlyServeRequest_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "FlyCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FlyServeRequest" ADD CONSTRAINT "FlyServeRequest_placementId_fkey" FOREIGN KEY ("placementId") REFERENCES "FlyPlacement"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FlyDeliveryEvent" ADD CONSTRAINT "FlyDeliveryEvent_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "FlyCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FlyDeliveryEvent" ADD CONSTRAINT "FlyDeliveryEvent_placementId_fkey" FOREIGN KEY ("placementId") REFERENCES "FlyPlacement"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FlyLedgerEntry" ADD CONSTRAINT "FlyLedgerEntry_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "FlyCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
