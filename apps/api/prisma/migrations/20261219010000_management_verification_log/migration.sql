-- Management Verification Log (APR-20261219-002 / PT-671, 2026-12-19)
CREATE TYPE "ManagementLogSystem" AS ENUM ('PEPPER_TASK', 'SPEEDY_TASK');
CREATE TYPE "ManagementLogEventType" AS ENUM ('CHECK', 'FIND', 'FIX', 'ESCALATION', 'CUSTOMER_EVENT');
CREATE TYPE "ManagementLogStatus" AS ENUM ('OK', 'OPEN', 'FIXED', 'ESCALATED', 'INFO');
CREATE TABLE "ManagementVerificationLog" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "system" "ManagementLogSystem" NOT NULL,
    "agent" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "surface" TEXT,
    "eventType" "ManagementLogEventType" NOT NULL,
    "summary" TEXT NOT NULL,
    "evidenceRef" TEXT,
    "status" "ManagementLogStatus" NOT NULL DEFAULT 'INFO',
    CONSTRAINT "ManagementVerificationLog_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ManagementVerificationLog_system_createdAt_idx" ON "ManagementVerificationLog"("system", "createdAt");
CREATE INDEX "ManagementVerificationLog_category_createdAt_idx" ON "ManagementVerificationLog"("category", "createdAt");
