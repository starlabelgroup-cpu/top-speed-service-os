-- Top Speed GeoSearch (PT-408, 2026-12-09): the Codex 62 12-module
-- location platform ported into the Service OS.
-- Additive only: five new tables (territories, technicians,
-- bookings, events, metrics). The package's PostGIS geometry
-- becomes a JSONB GeoJSON boundary evaluated in the service layer;
-- technician coordinates are plain floats on a staff-only row.
-- Territories are seeded by the deploy seed (seed.mjs), all
-- INACTIVE with empty ZIP lists and no boundaries — nothing in
-- this schema activates coverage by itself.

-- CreateTable
CREATE TABLE "GeoTerritory" (
    "id" UUID NOT NULL,
    "city" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "zips" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "active" BOOLEAN NOT NULL DEFAULT false,
    "boundary" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GeoTerritory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GeoTechnician" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "skills" TEXT[],
    "available" BOOLEAN NOT NULL DEFAULT false,
    "lat" DOUBLE PRECISION,
    "lon" DOUBLE PRECISION,
    "positionUpdatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GeoTechnician_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GeoBooking" (
    "id" UUID NOT NULL,
    "territoryId" UUID NOT NULL,
    "service" TEXT NOT NULL,
    "contact" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'requested',
    "technicianId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GeoBooking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GeoEvent" (
    "id" UUID NOT NULL,
    "territoryId" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GeoEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GeoMetric" (
    "id" UUID NOT NULL,
    "module" TEXT NOT NULL,
    "territoryId" UUID,
    "metric" TEXT NOT NULL,
    "value" DOUBLE PRECISION NOT NULL,
    "observedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GeoMetric_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GeoTerritory_city_key" ON "GeoTerritory"("city");

-- CreateIndex
CREATE UNIQUE INDEX "GeoTerritory_slug_key" ON "GeoTerritory"("slug");

-- CreateIndex
CREATE INDEX "GeoTerritory_active_city_idx" ON "GeoTerritory"("active", "city");

-- CreateIndex
CREATE INDEX "GeoTechnician_available_idx" ON "GeoTechnician"("available");

-- CreateIndex
CREATE INDEX "GeoBooking_territoryId_createdAt_idx" ON "GeoBooking"("territoryId", "createdAt");

-- CreateIndex
CREATE INDEX "GeoBooking_status_createdAt_idx" ON "GeoBooking"("status", "createdAt");

-- CreateIndex
CREATE INDEX "GeoEvent_territoryId_kind_createdAt_idx" ON "GeoEvent"("territoryId", "kind", "createdAt");

-- CreateIndex
CREATE INDEX "GeoMetric_module_observedAt_idx" ON "GeoMetric"("module", "observedAt");

-- CreateIndex
CREATE INDEX "GeoMetric_territoryId_observedAt_idx" ON "GeoMetric"("territoryId", "observedAt");

-- AddForeignKey
ALTER TABLE "GeoBooking" ADD CONSTRAINT "GeoBooking_territoryId_fkey" FOREIGN KEY ("territoryId") REFERENCES "GeoTerritory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeoBooking" ADD CONSTRAINT "GeoBooking_technicianId_fkey" FOREIGN KEY ("technicianId") REFERENCES "GeoTechnician"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeoEvent" ADD CONSTRAINT "GeoEvent_territoryId_fkey" FOREIGN KEY ("territoryId") REFERENCES "GeoTerritory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeoMetric" ADD CONSTRAINT "GeoMetric_territoryId_fkey" FOREIGN KEY ("territoryId") REFERENCES "GeoTerritory"("id") ON DELETE SET NULL ON UPDATE CASCADE;
