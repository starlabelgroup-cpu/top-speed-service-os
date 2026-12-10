-- BookPOS (PT-427, 2026-12-10): BookPOS Mobile (request pipeline) +
-- Top Speed BookPOS Codex (kiosk/merchant layer) + BookPOS
-- partner/device baseline, integrated as one system. Additive only:
-- eleven new tables. BookPOS processes NO payments — deposits record
-- 0 / NOT_REQUIRED and Stripe is a NOT_CONNECTED contract; the
-- diagnostic fee recorded is the locked price book's 9900¢ (the
-- baseline package's 8900¢ pilot value is superseded). Device tokens
-- are stored only as SHA-256 hashes.

-- CreateTable
CREATE TABLE "BookPosRequest" (
    "id" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'new',
    "ownerId" TEXT NOT NULL,
    "slot" TIMESTAMP(3),
    "techId" TEXT,
    "version" INTEGER NOT NULL DEFAULT 0,
    "bookOsRef" TEXT,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BookPosRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookPosAudit" (
    "id" UUID NOT NULL,
    "requestId" TEXT,
    "actorId" TEXT,
    "actorHat" TEXT,
    "action" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BookPosAudit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookPosTerminal" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BookPosTerminal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookPosPartner" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "sharePercent" DOUBLE PRECISION NOT NULL,
    "commissionCents" INTEGER NOT NULL,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BookPosPartner_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "BookPosPartner_sharePercent_check" CHECK ("sharePercent" >= 0 AND "sharePercent" <= 100),
    CONSTRAINT "BookPosPartner_commissionCents_check" CHECK ("commissionCents" >= 0 AND "commissionCents" <= 8900)
);

-- CreateTable
CREATE TABLE "BookPosKioskDevice" (
    "id" UUID NOT NULL,
    "partnerId" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "vendor" TEXT NOT NULL DEFAULT 'web',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "lastSeen" TIMESTAMP(3),
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BookPosKioskDevice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookPosSlot" (
    "id" UUID NOT NULL,
    "service" TEXT NOT NULL,
    "zip" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "capacity" INTEGER NOT NULL,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BookPosSlot_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "BookPosSlot_capacity_check" CHECK ("capacity" > 0)
);

-- CreateTable
CREATE TABLE "BookPosKioskBooking" (
    "id" UUID NOT NULL,
    "deviceId" UUID NOT NULL,
    "slotId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "contact" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'reserved',
    "feeCents" INTEGER NOT NULL,
    "commissionCents" INTEGER NOT NULL,
    "sharePercent" DOUBLE PRECISION NOT NULL,
    "depositCents" INTEGER NOT NULL DEFAULT 0,
    "depositStatus" TEXT NOT NULL DEFAULT 'NOT_REQUIRED',
    "paymentStatus" TEXT NOT NULL DEFAULT 'unpaid',
    "paymentId" TEXT,
    "paid" BOOLEAN NOT NULL DEFAULT false,
    "requestKey" TEXT NOT NULL,
    "bookOsRef" TEXT,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BookPosKioskBooking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookPosAd" (
    "id" UUID NOT NULL,
    "partnerId" UUID,
    "headline" TEXT NOT NULL,
    "imageUrl" TEXT,
    "linkUrl" TEXT,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "approved" BOOLEAN NOT NULL DEFAULT false,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BookPosAd_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookPosAdEvent" (
    "id" UUID NOT NULL,
    "deviceId" UUID NOT NULL,
    "adId" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BookPosAdEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookPosOutboxEvent" (
    "id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "bookingId" UUID NOT NULL,
    "sent" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BookPosOutboxEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookPosPaymentEvent" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BookPosPaymentEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BookPosRequest_status_createdAt_idx" ON "BookPosRequest"("status", "createdAt");

-- CreateIndex
CREATE INDEX "BookPosRequest_techId_slot_idx" ON "BookPosRequest"("techId", "slot");

-- CreateIndex
CREATE INDEX "BookPosAudit_createdAt_idx" ON "BookPosAudit"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "BookPosKioskDevice_tokenHash_key" ON "BookPosKioskDevice"("tokenHash");

-- CreateIndex
CREATE INDEX "BookPosSlot_startsAt_idx" ON "BookPosSlot"("startsAt");

-- CreateIndex
CREATE UNIQUE INDEX "BookPosKioskBooking_deviceId_requestKey_key" ON "BookPosKioskBooking"("deviceId", "requestKey");

-- CreateIndex
CREATE INDEX "BookPosKioskBooking_slotId_status_idx" ON "BookPosKioskBooking"("slotId", "status");

-- CreateIndex
CREATE INDEX "BookPosAdEvent_deviceId_kind_idx" ON "BookPosAdEvent"("deviceId", "kind");

-- CreateIndex
CREATE INDEX "BookPosOutboxEvent_sent_createdAt_idx" ON "BookPosOutboxEvent"("sent", "createdAt");

-- The Mobile package's exact-slot reservation uniqueness (the source
-- server's unique index): one blocking request per (tech, slot).
-- Prisma cannot express a partial unique index; it lives here only.
CREATE UNIQUE INDEX "BookPosRequest_tech_slot_blocking_key" ON "BookPosRequest"("techId", "slot") WHERE "slot" IS NOT NULL AND "status" IN ('reserved', 'confirmed', 'assigned', 'in_progress', 'completed');

-- AddForeignKey
ALTER TABLE "BookPosAudit" ADD CONSTRAINT "BookPosAudit_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "BookPosRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookPosKioskDevice" ADD CONSTRAINT "BookPosKioskDevice_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "BookPosPartner"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookPosKioskBooking" ADD CONSTRAINT "BookPosKioskBooking_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "BookPosKioskDevice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookPosKioskBooking" ADD CONSTRAINT "BookPosKioskBooking_slotId_fkey" FOREIGN KEY ("slotId") REFERENCES "BookPosSlot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookPosAd" ADD CONSTRAINT "BookPosAd_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "BookPosPartner"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookPosAdEvent" ADD CONSTRAINT "BookPosAdEvent_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "BookPosKioskDevice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookPosAdEvent" ADD CONSTRAINT "BookPosAdEvent_adId_fkey" FOREIGN KEY ("adId") REFERENCES "BookPosAd"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookPosOutboxEvent" ADD CONSTRAINT "BookPosOutboxEvent_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "BookPosKioskBooking"("id") ON DELETE CASCADE ON UPDATE CASCADE;
