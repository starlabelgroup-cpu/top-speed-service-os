-- Discovery OS (PT-384, 2026-12-08): the Top Speed 360 Codex 1 MVP's
-- implemented core ported into the Service OS. Additive only — one
-- new table; nothing existing is altered. Hand-written in the
-- generated style (the fly_network / sensor_network precedent).
-- A discovery request is a staff-side demo record: it confirms no
-- appointment, creates no booking, and stores no contact — the
-- qualification rule validates the demo contact and discards it.

-- CreateTable
CREATE TABLE "DiscoveryRequest" (
    "id" UUID NOT NULL,
    "requestRef" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "serviceName" TEXT NOT NULL,
    "zip" TEXT NOT NULL,
    "consent" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'PENDING_REVIEW',
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiscoveryRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DiscoveryRequest_requestRef_key" ON "DiscoveryRequest"("requestRef");

-- CreateIndex
CREATE INDEX "DiscoveryRequest_status_createdAt_idx" ON "DiscoveryRequest"("status", "createdAt");

-- CreateIndex
CREATE INDEX "DiscoveryRequest_serviceId_createdAt_idx" ON "DiscoveryRequest"("serviceId", "createdAt");
