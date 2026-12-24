-- PT-105 engines + Phase 1B approval layer (Ramone's approved order,
-- 2026-11-27; Pepperlists One Post blueprint, Section 4A + Phases 1/1B).
-- Pepper Lists database only (prisma-pl). Additive: no existing table
-- is altered.

-- CreateEnum
CREATE TYPE "InventoryReservationStatus" AS ENUM ('ACTIVE', 'EXPIRED', 'RELEASED', 'CONSUMED');

-- CreateEnum
CREATE TYPE "FulfillmentStatus" AS ENUM ('QUEUED', 'PICKING', 'PACKED', 'READY', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "PepperApprovalKind" AS ENUM ('LISTING', 'CUSTOMER_AD', 'CHANNEL_POST', 'SELLER_PAYOUT');

-- CreateEnum
CREATE TYPE "PepperApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'DENIED');

-- CreateTable
CREATE TABLE "ListingInventory" (
    "id" UUID NOT NULL,
    "connectionId" TEXT NOT NULL,
    "listingReference" TEXT NOT NULL,
    "sellerUserId" UUID NOT NULL,
    "quantityTotal" INTEGER NOT NULL DEFAULT 1,
    "quantityReserved" INTEGER NOT NULL DEFAULT 0,
    "version" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ListingInventory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InventoryReservation" (
    "id" UUID NOT NULL,
    "inventoryId" UUID NOT NULL,
    "connectionId" TEXT NOT NULL,
    "buyerUserId" UUID,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "cartGroupId" TEXT,
    "status" "InventoryReservationStatus" NOT NULL DEFAULT 'ACTIVE',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "orderId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InventoryReservation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FulfillmentJob" (
    "id" UUID NOT NULL,
    "orderId" UUID NOT NULL,
    "connectionId" UUID NOT NULL,
    "listingReference" TEXT NOT NULL,
    "sellerUserId" UUID NOT NULL,
    "buyerUserId" UUID,
    "cartGroupId" TEXT,
    "status" "FulfillmentStatus" NOT NULL DEFAULT 'QUEUED',
    "steps" JSONB NOT NULL DEFAULT '[]',
    "trackingRef" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FulfillmentJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PepperApprovalItem" (
    "id" UUID NOT NULL,
    "kind" "PepperApprovalKind" NOT NULL,
    "subjectRef" TEXT NOT NULL,
    "connectionId" UUID,
    "sellerUserId" UUID,
    "summary" TEXT NOT NULL,
    "payload" JSONB NOT NULL DEFAULT '{}',
    "status" "PepperApprovalStatus" NOT NULL DEFAULT 'PENDING',
    "decidedById" UUID,
    "decisionNote" TEXT,
    "decidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PepperApprovalItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PepperApprovalAudit" (
    "id" UUID NOT NULL,
    "itemId" UUID NOT NULL,
    "actorId" UUID,
    "action" TEXT NOT NULL,
    "detail" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PepperApprovalAudit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ListingInventory_connectionId_key" ON "ListingInventory"("connectionId");

-- CreateIndex
CREATE INDEX "ListingInventory_sellerUserId_idx" ON "ListingInventory"("sellerUserId");

-- CreateIndex
CREATE INDEX "InventoryReservation_connectionId_status_idx" ON "InventoryReservation"("connectionId", "status");

-- CreateIndex
CREATE INDEX "InventoryReservation_status_expiresAt_idx" ON "InventoryReservation"("status", "expiresAt");

-- CreateIndex
CREATE INDEX "InventoryReservation_cartGroupId_idx" ON "InventoryReservation"("cartGroupId");

-- CreateIndex
CREATE UNIQUE INDEX "FulfillmentJob_orderId_key" ON "FulfillmentJob"("orderId");

-- CreateIndex
CREATE INDEX "FulfillmentJob_sellerUserId_status_idx" ON "FulfillmentJob"("sellerUserId", "status");

-- CreateIndex
CREATE INDEX "FulfillmentJob_cartGroupId_idx" ON "FulfillmentJob"("cartGroupId");

-- CreateIndex
CREATE INDEX "PepperApprovalItem_status_kind_createdAt_idx" ON "PepperApprovalItem"("status", "kind", "createdAt");

-- CreateIndex
CREATE INDEX "PepperApprovalItem_sellerUserId_createdAt_idx" ON "PepperApprovalItem"("sellerUserId", "createdAt");

-- CreateIndex
CREATE INDEX "PepperApprovalAudit_itemId_createdAt_idx" ON "PepperApprovalAudit"("itemId", "createdAt");

-- AddForeignKey
ALTER TABLE "InventoryReservation" ADD CONSTRAINT "InventoryReservation_inventoryId_fkey" FOREIGN KEY ("inventoryId") REFERENCES "ListingInventory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PepperApprovalAudit" ADD CONSTRAINT "PepperApprovalAudit_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "PepperApprovalItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
