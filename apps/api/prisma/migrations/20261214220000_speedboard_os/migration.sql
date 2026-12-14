-- SpeedBoard OS (Leg D, 2026-12-14, APR-20261214-045)
CREATE TABLE "SpeedBoardBoard" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "SpeedBoardBoard_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "SpeedBoardSlot" (
    "id" TEXT NOT NULL,
    "boardId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "catalogId" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SpeedBoardSlot_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "SpeedBoardScan" (
    "id" TEXT NOT NULL,
    "slotCode" TEXT NOT NULL,
    "catalogId" TEXT NOT NULL,
    "boardId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SpeedBoardScan_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "SpeedBoardRequest" (
    "id" TEXT NOT NULL,
    "slotCode" TEXT NOT NULL,
    "catalogId" TEXT NOT NULL,
    "boardId" TEXT,
    "name" TEXT NOT NULL,
    "contact" TEXT NOT NULL,
    "details" TEXT NOT NULL,
    "marketing" BOOLEAN NOT NULL DEFAULT false,
    "consentVersion" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'requested',
    "statusHistory" JSONB NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "SpeedBoardRequest_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "SpeedBoardAudit" (
    "id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "actorId" TEXT,
    "actorEmail" TEXT,
    "detail" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SpeedBoardAudit_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SpeedBoardSlot_code_key" ON "SpeedBoardSlot"("code");
CREATE INDEX "SpeedBoardBoard_active_createdAt_idx" ON "SpeedBoardBoard"("active", "createdAt");
CREATE INDEX "SpeedBoardSlot_boardId_catalogId_idx" ON "SpeedBoardSlot"("boardId", "catalogId");
CREATE INDEX "SpeedBoardScan_catalogId_createdAt_idx" ON "SpeedBoardScan"("catalogId", "createdAt");
CREATE INDEX "SpeedBoardScan_slotCode_createdAt_idx" ON "SpeedBoardScan"("slotCode", "createdAt");
CREATE INDEX "SpeedBoardRequest_status_createdAt_idx" ON "SpeedBoardRequest"("status", "createdAt");
CREATE INDEX "SpeedBoardRequest_catalogId_createdAt_idx" ON "SpeedBoardRequest"("catalogId", "createdAt");
CREATE INDEX "SpeedBoardAudit_action_createdAt_idx" ON "SpeedBoardAudit"("action", "createdAt");
ALTER TABLE "SpeedBoardSlot" ADD CONSTRAINT "SpeedBoardSlot_boardId_fkey" FOREIGN KEY ("boardId") REFERENCES "SpeedBoardBoard"("id") ON DELETE CASCADE ON UPDATE CASCADE;
