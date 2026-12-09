-- Top Speed Direct (PT-400, 2026-12-08): the Codex 57 consent-first
-- direct-marketing foundation ported into the Service OS.
-- Additive only: ten new tables (contacts, campaigns, messages,
-- partners, appliances, publications, bookings, events,
-- suppressions, audit). SIMULATION ONLY by construction — there is
-- no provider, credential or send state anywhere in this schema;
-- a message's terminal states are 'simulated' and 'suppressed'.
-- Suppression rows store ONLY the SHA-256 hash of a destination
-- (the PT-319 pattern); raw destinations live solely on the
-- internal staff contact record with its consent evidence.

-- CreateTable
CREATE TABLE "DirectContact" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "sms" TEXT,
    "city" TEXT,
    "emailConsent" BOOLEAN NOT NULL DEFAULT false,
    "smsConsent" BOOLEAN NOT NULL DEFAULT false,
    "suppressed" BOOLEAN NOT NULL DEFAULT false,
    "evidence" TEXT,
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DirectContact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DirectCampaign" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "subject" TEXT,
    "content" TEXT NOT NULL,
    "city" TEXT,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "queuedAt" TIMESTAMP(3),
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DirectCampaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DirectMessage" (
    "id" UUID NOT NULL,
    "campaignId" UUID NOT NULL,
    "contactId" UUID NOT NULL,
    "channel" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'queued',
    "result" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DirectMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DirectPartner" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT,
    "restrictions" TEXT,
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DirectPartner_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DirectAppliance" (
    "id" UUID NOT NULL,
    "contactId" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "brand" TEXT,
    "model" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DirectAppliance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DirectPublication" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DirectPublication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DirectBooking" (
    "id" UUID NOT NULL,
    "contactId" UUID NOT NULL,
    "service" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'requested',
    "revenueCents" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DirectBooking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DirectEvent" (
    "id" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "contactId" UUID,
    "payload" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DirectEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DirectSuppression" (
    "id" UUID NOT NULL,
    "channel" TEXT,
    "valueHash" TEXT NOT NULL,
    "reason" TEXT,
    "contactId" UUID,
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DirectSuppression_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DirectAudit" (
    "id" UUID NOT NULL,
    "actorId" UUID,
    "action" TEXT NOT NULL,
    "detail" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DirectAudit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DirectContact_email_key" ON "DirectContact"("email");

-- CreateIndex
CREATE UNIQUE INDEX "DirectContact_sms_key" ON "DirectContact"("sms");

-- CreateIndex
CREATE INDEX "DirectContact_city_suppressed_idx" ON "DirectContact"("city", "suppressed");

-- CreateIndex
CREATE INDEX "DirectCampaign_channel_status_queuedAt_idx" ON "DirectCampaign"("channel", "status", "queuedAt");

-- CreateIndex
CREATE UNIQUE INDEX "DirectMessage_campaignId_contactId_key" ON "DirectMessage"("campaignId", "contactId");

-- CreateIndex
CREATE INDEX "DirectMessage_contactId_channel_status_createdAt_idx" ON "DirectMessage"("contactId", "channel", "status", "createdAt");

-- CreateIndex
CREATE INDEX "DirectMessage_campaignId_status_idx" ON "DirectMessage"("campaignId", "status");

-- CreateIndex
CREATE INDEX "DirectAppliance_contactId_createdAt_idx" ON "DirectAppliance"("contactId", "createdAt");

-- CreateIndex
CREATE INDEX "DirectBooking_contactId_createdAt_idx" ON "DirectBooking"("contactId", "createdAt");

-- CreateIndex
CREATE INDEX "DirectEvent_type_createdAt_idx" ON "DirectEvent"("type", "createdAt");

-- CreateIndex
CREATE INDEX "DirectSuppression_valueHash_idx" ON "DirectSuppression"("valueHash");

-- CreateIndex
CREATE INDEX "DirectSuppression_channel_createdAt_idx" ON "DirectSuppression"("channel", "createdAt");

-- CreateIndex
CREATE INDEX "DirectAudit_action_createdAt_idx" ON "DirectAudit"("action", "createdAt");

-- AddForeignKey
ALTER TABLE "DirectMessage" ADD CONSTRAINT "DirectMessage_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "DirectCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DirectMessage" ADD CONSTRAINT "DirectMessage_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "DirectContact"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DirectAppliance" ADD CONSTRAINT "DirectAppliance_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "DirectContact"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DirectBooking" ADD CONSTRAINT "DirectBooking_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "DirectContact"("id") ON DELETE CASCADE ON UPDATE CASCADE;
