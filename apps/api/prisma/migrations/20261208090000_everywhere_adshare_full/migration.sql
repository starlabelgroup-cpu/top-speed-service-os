-- Ad Share spec reconciliation + upgrades (PT-397 / PT-398,
-- 2026-12-08): Codex 54 (the authoritative Ad Share package)
-- reconciled onto PT-395/396. Additive only: new columns on
-- EverywherePartner / EverywhereCampaign and five new tables
-- (agreements, verifications, deliveries, referrals,
-- settlements). The credits award schedule these tables can carry
-- is PROPOSED in the package and is NOT adopted — it lives in the
-- registry as a flagged proposal record. Compensation amounts are
-- proposed records, never adopted rates. Settlements close as
-- payable records: no payout rail is connected and nothing here
-- pays out.

-- AlterTable
ALTER TABLE "EverywherePartner" ADD COLUMN "partnerCode" TEXT;
ALTER TABLE "EverywherePartner" ADD COLUMN "vertical" TEXT;
ALTER TABLE "EverywherePartner" ADD COLUMN "program" TEXT;
ALTER TABLE "EverywherePartner" ADD COLUMN "referredByPartnerId" UUID;
ALTER TABLE "EverywherePartner" ADD COLUMN "excludedCategories" JSONB NOT NULL DEFAULT '[]';

-- AlterTable
ALTER TABLE "EverywhereCampaign" ADD COLUMN "premium" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "EverywhereAgreement" (
    "id" UUID NOT NULL,
    "proposerPartnerId" UUID NOT NULL,
    "counterpartyPartnerId" UUID NOT NULL,
    "model" TEXT NOT NULL,
    "terms" TEXT NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'proposed',
    "createdById" UUID,
    "reviewedById" UUID,
    "reviewNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EverywhereAgreement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EverywhereVerification" (
    "id" UUID NOT NULL,
    "partnerId" UUID NOT NULL,
    "method" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'unverified',
    "checkNote" TEXT,
    "checkedAt" TIMESTAMP(3),
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EverywhereVerification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EverywhereDelivery" (
    "id" UUID NOT NULL,
    "token" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "campaignId" UUID,
    "recordId" UUID,
    "placementId" UUID,
    "hostPartnerId" UUID NOT NULL,
    "viewerKey" TEXT,
    "viewed" BOOLEAN NOT NULL DEFAULT false,
    "clicked" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EverywhereDelivery_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EverywhereReferral" (
    "id" UUID NOT NULL,
    "reference" TEXT NOT NULL,
    "sourcePartnerId" UUID NOT NULL,
    "customerLabel" TEXT,
    "state" TEXT NOT NULL DEFAULT 'referred',
    "bookingRef" TEXT,
    "compensationAmount" INTEGER,
    "compensationNote" TEXT,
    "settlementId" UUID,
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EverywhereReferral_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EverywhereSettlement" (
    "id" UUID NOT NULL,
    "partnerId" UUID NOT NULL,
    "periodLabel" TEXT NOT NULL,
    "referralCount" INTEGER NOT NULL DEFAULT 0,
    "compensationTotal" INTEGER NOT NULL DEFAULT 0,
    "creditsBalance" INTEGER NOT NULL DEFAULT 0,
    "state" TEXT NOT NULL DEFAULT 'open',
    "payoutRail" TEXT NOT NULL DEFAULT 'NOT_CONNECTED',
    "paidAt" TIMESTAMP(3),
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EverywhereSettlement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "EverywherePartner_partnerCode_key" ON "EverywherePartner"("partnerCode");

-- CreateIndex
CREATE UNIQUE INDEX "EverywhereDelivery_token_key" ON "EverywhereDelivery"("token");

-- CreateIndex
CREATE INDEX "EverywhereDelivery_hostPartnerId_createdAt_idx" ON "EverywhereDelivery"("hostPartnerId", "createdAt");

-- CreateIndex
CREATE INDEX "EverywhereDelivery_campaignId_viewerKey_createdAt_idx" ON "EverywhereDelivery"("campaignId", "viewerKey", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "EverywhereReferral_reference_key" ON "EverywhereReferral"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "EverywhereReferral_bookingRef_key" ON "EverywhereReferral"("bookingRef");

-- CreateIndex
CREATE INDEX "EverywhereReferral_sourcePartnerId_state_idx" ON "EverywhereReferral"("sourcePartnerId", "state");

-- CreateIndex
CREATE INDEX "EverywhereReferral_settlementId_idx" ON "EverywhereReferral"("settlementId");

-- CreateIndex
CREATE INDEX "EverywhereAgreement_proposerPartnerId_state_idx" ON "EverywhereAgreement"("proposerPartnerId", "state");

-- CreateIndex
CREATE INDEX "EverywhereAgreement_counterpartyPartnerId_state_idx" ON "EverywhereAgreement"("counterpartyPartnerId", "state");

-- CreateIndex
CREATE INDEX "EverywhereVerification_partnerId_state_idx" ON "EverywhereVerification"("partnerId", "state");

-- CreateIndex
CREATE INDEX "EverywhereSettlement_partnerId_state_idx" ON "EverywhereSettlement"("partnerId", "state");

-- AddForeignKey
ALTER TABLE "EverywhereAgreement" ADD CONSTRAINT "EverywhereAgreement_proposerPartnerId_fkey" FOREIGN KEY ("proposerPartnerId") REFERENCES "EverywherePartner"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EverywhereAgreement" ADD CONSTRAINT "EverywhereAgreement_counterpartyPartnerId_fkey" FOREIGN KEY ("counterpartyPartnerId") REFERENCES "EverywherePartner"("id") ON DELETE CASCADE ON UPDATE CASCADE;
