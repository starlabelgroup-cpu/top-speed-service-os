-- Top Speed Intelligence 360 / Intelligence HQ (PT-401, 2026-12-08):
-- the Codex 56 consent-first intelligence layer ported onto the
-- Service OS. Additive only: four new tables (properties, events,
-- consent, customers). Consent is structural — a browser event is
-- stored only for a session whose consent is currently granted,
-- and withdrawing consent deletes that session's anonymous events.
-- Financial events are server-only and carry integer cents; event
-- ids are stable deduplication keys.

-- CreateTable
CREATE TABLE "IntelligenceProperty" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "origin" TEXT NOT NULL,
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IntelligenceProperty_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IntelligenceEvent" (
    "id" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "session" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "city" TEXT,
    "appliance" TEXT,
    "channel" TEXT,
    "amountCents" INTEGER NOT NULL DEFAULT 0,
    "customerId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IntelligenceEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IntelligenceConsent" (
    "id" UUID NOT NULL,
    "propertyId" TEXT NOT NULL,
    "session" TEXT NOT NULL,
    "allowed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IntelligenceConsent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IntelligenceCustomer" (
    "id" UUID NOT NULL,
    "label" TEXT NOT NULL,
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IntelligenceCustomer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "IntelligenceProperty_origin_idx" ON "IntelligenceProperty"("origin");

-- CreateIndex
CREATE INDEX "IntelligenceEvent_propertyId_createdAt_idx" ON "IntelligenceEvent"("propertyId", "createdAt");

-- CreateIndex
CREATE INDEX "IntelligenceEvent_propertyId_session_idx" ON "IntelligenceEvent"("propertyId", "session");

-- CreateIndex
CREATE INDEX "IntelligenceEvent_customerId_createdAt_idx" ON "IntelligenceEvent"("customerId", "createdAt");

-- CreateIndex
CREATE INDEX "IntelligenceEvent_type_createdAt_idx" ON "IntelligenceEvent"("type", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "IntelligenceConsent_propertyId_session_key" ON "IntelligenceConsent"("propertyId", "session");

-- AddForeignKey
ALTER TABLE "IntelligenceEvent" ADD CONSTRAINT "IntelligenceEvent_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "IntelligenceProperty"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IntelligenceEvent" ADD CONSTRAINT "IntelligenceEvent_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "IntelligenceCustomer"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IntelligenceConsent" ADD CONSTRAINT "IntelligenceConsent_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "IntelligenceProperty"("id") ON DELETE CASCADE ON UPDATE CASCADE;
