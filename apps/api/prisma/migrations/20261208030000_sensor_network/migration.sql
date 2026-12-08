-- Ignition Sensor (PT-380, 2026-12-08): the Top Speed 360 Super Pack
-- prototype's implemented core ported into the Service OS. Additive
-- only — two new tables; nothing existing is altered. Hand-written in
-- the generated style (the fly_network / fly_global precedent).
-- Telemetry is simulated / staff-entered only: no real device is
-- paired, there is no device-authentication model yet, and ingestion
-- is staff-gated. The assessment rule lives in the service layer.

-- CreateTable
CREATE TABLE "SensorDevice" (
    "id" UUID NOT NULL,
    "sensorRef" TEXT NOT NULL,
    "deviceKey" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'TEMP',
    "equipmentRef" TEXT,
    "simulated" BOOLEAN NOT NULL DEFAULT true,
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SensorDevice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SensorReading" (
    "id" UUID NOT NULL,
    "deviceId" UUID NOT NULL,
    "sequence" INTEGER,
    "valueF" DOUBLE PRECISION NOT NULL,
    "doorOpen" BOOLEAN,
    "leakDetected" BOOLEAN,
    "batteryPct" INTEGER,
    "quality" TEXT NOT NULL DEFAULT 'unverified',
    "recordedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SensorReading_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SensorDevice_sensorRef_key" ON "SensorDevice"("sensorRef");

-- CreateIndex
CREATE UNIQUE INDEX "SensorDevice_deviceKey_key" ON "SensorDevice"("deviceKey");

-- CreateIndex
CREATE INDEX "SensorDevice_kind_createdAt_idx" ON "SensorDevice"("kind", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "SensorReading_deviceId_sequence_key" ON "SensorReading"("deviceId", "sequence");

-- CreateIndex
CREATE INDEX "SensorReading_deviceId_recordedAt_idx" ON "SensorReading"("deviceId", "recordedAt");

-- AddForeignKey
ALTER TABLE "SensorReading" ADD CONSTRAINT "SensorReading_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "SensorDevice"("id") ON DELETE CASCADE ON UPDATE CASCADE;
