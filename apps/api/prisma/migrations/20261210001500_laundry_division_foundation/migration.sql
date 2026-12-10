-- Top Speed Laundromat — Commercial Division (PT-426, 2026-12-09):
-- Doorman Laundry (consumer service line) + Laundry Pro (commercial
-- operations backbone) ported into the Service OS. Additive only:
-- eight new tables. Doorman prices are PROPOSED test prices; an
-- order's paid flag is a manual record, never a processed payment;
-- Laundry Pro payments are manual records and telemetry is manually
-- entered / simulated, never live sensor data.

-- CreateTable
CREATE TABLE "LaundryLocation" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "partner" TEXT NOT NULL,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LaundryLocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LaundryStaff" (
    "id" UUID NOT NULL,
    "locationId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LaundryStaff_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LaundryStation" (
    "id" UUID NOT NULL,
    "locationId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "starts" TIMESTAMP(3) NOT NULL,
    "ends" TIMESTAMP(3) NOT NULL,
    "van" TEXT NOT NULL,
    "permission" BOOLEAN NOT NULL DEFAULT false,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LaundryStation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LaundryOrder" (
    "id" UUID NOT NULL,
    "locationId" UUID NOT NULL,
    "customer" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "pounds" DOUBLE PRECISION NOT NULL,
    "rush" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT NOT NULL DEFAULT '',
    "total" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'booked',
    "assignedId" UUID,
    "paid" BOOLEAN NOT NULL DEFAULT false,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LaundryOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LaundryOrderEvent" (
    "id" UUID NOT NULL,
    "orderId" UUID NOT NULL,
    "status" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LaundryOrderEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LaundryExpense" (
    "id" UUID NOT NULL,
    "locationId" UUID NOT NULL,
    "category" TEXT NOT NULL,
    "cents" INTEGER NOT NULL,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LaundryExpense_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LaundryProRecord" (
    "id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LaundryProRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LaundryProAudit" (
    "id" UUID NOT NULL,
    "recordId" UUID,
    "kind" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "actorId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LaundryProAudit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LaundryLocation_createdAt_idx" ON "LaundryLocation"("createdAt");

-- CreateIndex
CREATE INDEX "LaundryStaff_locationId_idx" ON "LaundryStaff"("locationId");

-- CreateIndex
CREATE INDEX "LaundryStation_locationId_permission_idx" ON "LaundryStation"("locationId", "permission");

-- CreateIndex
CREATE INDEX "LaundryOrder_locationId_status_idx" ON "LaundryOrder"("locationId", "status");

-- CreateIndex
CREATE INDEX "LaundryOrder_createdAt_idx" ON "LaundryOrder"("createdAt");

-- CreateIndex
CREATE INDEX "LaundryOrderEvent_orderId_createdAt_idx" ON "LaundryOrderEvent"("orderId", "createdAt");

-- CreateIndex
CREATE INDEX "LaundryExpense_locationId_createdAt_idx" ON "LaundryExpense"("locationId", "createdAt");

-- CreateIndex
CREATE INDEX "LaundryProRecord_kind_createdAt_idx" ON "LaundryProRecord"("kind", "createdAt");

-- CreateIndex
CREATE INDEX "LaundryProAudit_createdAt_idx" ON "LaundryProAudit"("createdAt");

-- AddForeignKey
ALTER TABLE "LaundryStaff" ADD CONSTRAINT "LaundryStaff_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "LaundryLocation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LaundryStation" ADD CONSTRAINT "LaundryStation_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "LaundryLocation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LaundryOrder" ADD CONSTRAINT "LaundryOrder_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "LaundryLocation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LaundryOrder" ADD CONSTRAINT "LaundryOrder_assignedId_fkey" FOREIGN KEY ("assignedId") REFERENCES "LaundryStaff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LaundryOrderEvent" ADD CONSTRAINT "LaundryOrderEvent_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "LaundryOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LaundryExpense" ADD CONSTRAINT "LaundryExpense_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "LaundryLocation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
