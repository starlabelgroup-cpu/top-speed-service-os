-- FLY Global / TeleFly (PT-376, 2026-12-08): the Fly Global sequel
-- package's sandbox layer extending the PT-375 FLY module. Additive
-- only — four new tables and three new enums; nothing existing is
-- altered. Hand-written in the generated style (the fly_network
-- precedent). TeleFly messages are SIMULATED records only (consent-
-- gated, never sent — no messaging provider is connected), consent
-- records are evidence (the latest record for a contact+channel
-- governs), and FlyRecord rows are network-side records only — Lead
-- Center, FlyPlacement and Book OS stay the systems of record.

-- CreateEnum
CREATE TYPE "FlySignalStatus" AS ENUM ('RECORDED');

-- CreateEnum
CREATE TYPE "FlyRecordKind" AS ENUM ('LEAD', 'PUBLISHER', 'BOOKING');

-- CreateEnum
CREATE TYPE "FlyMessageStatus" AS ENUM ('SIMULATED');

-- CreateTable
CREATE TABLE "FlySignal" (
    "id" UUID NOT NULL,
    "flyRef" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "channelId" INTEGER,
    "market" TEXT NOT NULL,
    "zone" TEXT NOT NULL DEFAULT 'city',
    "detail" TEXT,
    "status" "FlySignalStatus" NOT NULL DEFAULT 'RECORDED',
    "expiresAt" TIMESTAMP(3),
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FlySignal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FlyConsentRecord" (
    "id" UUID NOT NULL,
    "contact" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "allowed" BOOLEAN NOT NULL,
    "purpose" TEXT,
    "source" TEXT,
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FlyConsentRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FlyMessage" (
    "id" UUID NOT NULL,
    "contact" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "status" "FlyMessageStatus" NOT NULL DEFAULT 'SIMULATED',
    "consentRecordId" UUID,
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FlyMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FlyRecord" (
    "id" UUID NOT NULL,
    "flyRef" TEXT NOT NULL,
    "kind" "FlyRecordKind" NOT NULL,
    "name" TEXT NOT NULL,
    "detail" TEXT,
    "market" TEXT,
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FlyRecord_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FlySignal_flyRef_key" ON "FlySignal"("flyRef");

-- CreateIndex
CREATE INDEX "FlySignal_market_channelId_idx" ON "FlySignal"("market", "channelId");

-- CreateIndex
CREATE INDEX "FlySignal_createdAt_idx" ON "FlySignal"("createdAt");

-- CreateIndex
CREATE INDEX "FlyConsentRecord_contact_channel_createdAt_idx" ON "FlyConsentRecord"("contact", "channel", "createdAt");

-- CreateIndex
CREATE INDEX "FlyMessage_contact_channel_createdAt_idx" ON "FlyMessage"("contact", "channel", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "FlyRecord_flyRef_key" ON "FlyRecord"("flyRef");

-- CreateIndex
CREATE INDEX "FlyRecord_kind_createdAt_idx" ON "FlyRecord"("kind", "createdAt");

-- AddForeignKey
ALTER TABLE "FlyMessage" ADD CONSTRAINT "FlyMessage_consentRecordId_fkey" FOREIGN KEY ("consentRecordId") REFERENCES "FlyConsentRecord"("id") ON DELETE SET NULL ON UPDATE CASCADE;
