-- Ad Share Part 2 (PT-396, 2026-12-08): Top Speed Everywhere's
-- two-part model is named Ad Share (Ramone, 2026-12-08 21:56 EST).
-- Part 1 is the PT-395 inbound network; Part 2 is outbound —
-- Top Speed campaigns placed on partner surfaces through the
-- partner embed kit. Additive only: two new tables; nothing
-- existing is altered. No price, fee or performance figure from
-- any package is carried in any column — campaign copy is
-- price-book only and is checked in the service.

-- CreateTable
CREATE TABLE "EverywhereCampaign" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "headline" TEXT NOT NULL,
    "bodyText" TEXT NOT NULL,
    "ctaText" TEXT NOT NULL DEFAULT 'Book service',
    "ctaPath" TEXT NOT NULL DEFAULT '/book',
    "city" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'draft',
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdById" UUID,
    "reviewedById" UUID,
    "reviewNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EverywhereCampaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EverywherePartnerPlacement" (
    "id" UUID NOT NULL,
    "campaignId" UUID NOT NULL,
    "partnerId" UUID NOT NULL,
    "surfaceType" TEXT NOT NULL DEFAULT 'web',
    "destinationUrl" TEXT,
    "state" TEXT NOT NULL DEFAULT 'draft',
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EverywherePartnerPlacement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "EverywhereCampaign_state_createdAt_idx" ON "EverywhereCampaign"("state", "createdAt");

-- CreateIndex
CREATE INDEX "EverywherePartnerPlacement_partnerId_state_idx" ON "EverywherePartnerPlacement"("partnerId", "state");

-- CreateIndex
CREATE INDEX "EverywherePartnerPlacement_campaignId_state_idx" ON "EverywherePartnerPlacement"("campaignId", "state");

-- AddForeignKey
ALTER TABLE "EverywherePartnerPlacement" ADD CONSTRAINT "EverywherePartnerPlacement_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "EverywhereCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EverywherePartnerPlacement" ADD CONSTRAINT "EverywherePartnerPlacement_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "EverywherePartner"("id") ON DELETE CASCADE ON UPDATE CASCADE;
