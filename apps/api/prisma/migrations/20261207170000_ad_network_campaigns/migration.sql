-- Ad Network campaigns (PT-371, 2026-12-07): the paid network-campaign
-- layer ported from the Codex starter's model into the Service OS.
-- Additive only — four new tables and four new enums; nothing existing
-- is altered. Hand-written in the generated style (the campaign_engine
-- precedent). Publishing from this module records workflow state only;
-- no ad account is contacted and no spend occurs.

-- CreateEnum
CREATE TYPE "AdNetworkStatus" AS ENUM ('DRAFT', 'VALIDATION_FAILED', 'PENDING_APPROVAL', 'APPROVED', 'PUBLISHING', 'ACTIVE', 'PAUSED', 'COMPLETED', 'REJECTED');

-- CreateEnum
CREATE TYPE "AdNetworkChannel" AS ENUM ('GOOGLE_SEARCH', 'PUBLISHER_NETWORK', 'SATELLITE_WEBSITES', 'SOCIAL_VIDEO');

-- CreateEnum
CREATE TYPE "AdNetworkApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "AdNetworkEventType" AS ENUM ('AD_IMPRESSION', 'AD_CLICK', 'LANDING_PAGE_VIEW', 'BOOK_AI_STARTED', 'LEAD_CREATED', 'LEAD_QUALIFIED', 'BOOKING_REQUESTED', 'BOOKING_CONFIRMED', 'JOB_COMPLETED', 'REVENUE_RECORDED');

-- CreateTable
CREATE TABLE "AdNetworkCampaign" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "advertiser" TEXT NOT NULL DEFAULT 'top_speed_appliance',
    "objective" TEXT NOT NULL DEFAULT 'BOOKINGS',
    "status" "AdNetworkStatus" NOT NULL DEFAULT 'DRAFT',
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "totalBudgetCents" INTEGER NOT NULL,
    "reserveCents" INTEGER NOT NULL DEFAULT 0,
    "durationDays" INTEGER NOT NULL DEFAULT 30,
    "serviceAreaSource" TEXT NOT NULL DEFAULT 'service_os',
    "serviceZipCodes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "landingPage" TEXT NOT NULL DEFAULT '/appliance-repair',
    "primaryEvent" TEXT NOT NULL DEFAULT 'BOOKING_CONFIRMED',
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdNetworkCampaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdNetworkChannelBudget" (
    "id" UUID NOT NULL,
    "campaignId" UUID NOT NULL,
    "channel" "AdNetworkChannel" NOT NULL,
    "budgetCents" INTEGER NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "AdNetworkChannelBudget_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdNetworkApproval" (
    "id" UUID NOT NULL,
    "campaignId" UUID NOT NULL,
    "status" "AdNetworkApprovalStatus" NOT NULL DEFAULT 'PENDING',
    "approverId" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decidedAt" TIMESTAMP(3),

    CONSTRAINT "AdNetworkApproval_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdNetworkConversionEvent" (
    "id" UUID NOT NULL,
    "campaignId" UUID NOT NULL,
    "eventType" "AdNetworkEventType" NOT NULL,
    "eventKey" TEXT NOT NULL,
    "channel" TEXT,
    "clickId" TEXT,
    "leadId" TEXT,
    "bookingId" TEXT,
    "serviceJobId" TEXT,
    "bookingReference" TEXT,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "consentGranted" BOOLEAN NOT NULL DEFAULT false,
    "metadata" JSONB,

    CONSTRAINT "AdNetworkConversionEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AdNetworkCampaign_status_createdAt_idx" ON "AdNetworkCampaign"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "AdNetworkChannelBudget_campaignId_channel_key" ON "AdNetworkChannelBudget"("campaignId", "channel");

-- CreateIndex
CREATE INDEX "AdNetworkApproval_campaignId_status_idx" ON "AdNetworkApproval"("campaignId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "AdNetworkConversionEvent_eventKey_key" ON "AdNetworkConversionEvent"("eventKey");

-- CreateIndex
CREATE INDEX "AdNetworkConversionEvent_campaignId_eventType_occurredAt_idx" ON "AdNetworkConversionEvent"("campaignId", "eventType", "occurredAt");

-- AddForeignKey
ALTER TABLE "AdNetworkChannelBudget" ADD CONSTRAINT "AdNetworkChannelBudget_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "AdNetworkCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdNetworkApproval" ADD CONSTRAINT "AdNetworkApproval_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "AdNetworkCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdNetworkConversionEvent" ADD CONSTRAINT "AdNetworkConversionEvent_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "AdNetworkCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
