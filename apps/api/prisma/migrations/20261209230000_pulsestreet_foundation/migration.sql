-- PulseStreet (PT-423, 2026-12-09): the PulseStreet base delivery
-- network + Enterprise v2 layer ported into the Service OS.
-- Additive only: eight new tables and one enum. PulseRevenue entries
-- are records on the UNPAID / NOT_CONNECTED rail (no payment rails);
-- Enterprise reservations are capacity holds, not payments or
-- time-slot bookings; device secrets are stored SHA-256 hashed.

-- CreateEnum
CREATE TYPE "PulseCampaignStatus" AS ENUM ('DRAFT', 'ACTIVE', 'PAUSED');

-- CreateTable
CREATE TABLE "PulseCampaign" (
    "id" UUID NOT NULL,
    "pulseRef" TEXT NOT NULL,
    "headline" TEXT NOT NULL,
    "body" TEXT,
    "destination" TEXT NOT NULL,
    "mediaUrl" TEXT,
    "mediaType" TEXT,
    "channels" TEXT[],
    "city" TEXT,
    "weather" TEXT,
    "hours" INTEGER[],
    "priority" INTEGER NOT NULL DEFAULT 0,
    "category" TEXT,
    "previousId" TEXT,
    "status" "PulseCampaignStatus" NOT NULL DEFAULT 'DRAFT',
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PulseCampaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PulseDevice" (
    "id" UUID NOT NULL,
    "pulseRef" TEXT NOT NULL,
    "name" TEXT,
    "channel" TEXT NOT NULL,
    "city" TEXT,
    "timezone" TEXT NOT NULL DEFAULT 'America/New_York',
    "weather" TEXT,
    "blocked" TEXT[],
    "secretHash" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PulseDevice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PulseLink" (
    "id" UUID NOT NULL,
    "pulseRef" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "destination" TEXT NOT NULL,
    "campaignId" UUID,
    "deviceId" UUID,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PulseLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PulseEvent" (
    "id" TEXT NOT NULL,
    "deviceId" UUID,
    "campaignId" UUID,
    "type" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'device',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PulseEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PulseLedgerEntry" (
    "id" UUID NOT NULL,
    "pulseRef" TEXT NOT NULL,
    "cents" INTEGER NOT NULL,
    "bps" INTEGER NOT NULL,
    "publisherCents" INTEGER NOT NULL,
    "platformCents" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'UNPAID',
    "rail" TEXT NOT NULL DEFAULT 'NOT_CONNECTED',
    "note" TEXT,
    "campaignId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PulseLedgerEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PulseEntRecord" (
    "id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PulseEntRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PulseEntOrder" (
    "id" UUID NOT NULL,
    "inventoryId" UUID NOT NULL,
    "accountId" UUID NOT NULL,
    "units" INTEGER NOT NULL,
    "totalCents" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'reserved',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PulseEntOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PulseEntEvent" (
    "id" TEXT NOT NULL,
    "campaignId" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PulseEntEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PulseCampaign_pulseRef_key" ON "PulseCampaign"("pulseRef");
CREATE INDEX "PulseCampaign_status_idx" ON "PulseCampaign"("status");
CREATE UNIQUE INDEX "PulseDevice_pulseRef_key" ON "PulseDevice"("pulseRef");
CREATE INDEX "PulseDevice_channel_city_idx" ON "PulseDevice"("channel", "city");
CREATE UNIQUE INDEX "PulseLink_pulseRef_key" ON "PulseLink"("pulseRef");
CREATE INDEX "PulseEvent_campaignId_type_idx" ON "PulseEvent"("campaignId", "type");
CREATE INDEX "PulseEvent_deviceId_type_idx" ON "PulseEvent"("deviceId", "type");
CREATE UNIQUE INDEX "PulseLedgerEntry_pulseRef_key" ON "PulseLedgerEntry"("pulseRef");
CREATE INDEX "PulseLedgerEntry_createdAt_idx" ON "PulseLedgerEntry"("createdAt");
CREATE INDEX "PulseEntRecord_kind_createdAt_idx" ON "PulseEntRecord"("kind", "createdAt");
CREATE INDEX "PulseEntOrder_inventoryId_status_idx" ON "PulseEntOrder"("inventoryId", "status");
CREATE INDEX "PulseEntEvent_campaignId_type_idx" ON "PulseEntEvent"("campaignId", "type");

-- AddForeignKey
ALTER TABLE "PulseLink" ADD CONSTRAINT "PulseLink_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "PulseCampaign"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PulseLink" ADD CONSTRAINT "PulseLink_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "PulseDevice"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PulseEvent" ADD CONSTRAINT "PulseEvent_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "PulseCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PulseEvent" ADD CONSTRAINT "PulseEvent_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "PulseDevice"("id") ON DELETE SET NULL ON UPDATE CASCADE;
