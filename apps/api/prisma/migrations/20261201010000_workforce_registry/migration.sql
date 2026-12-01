-- PT-259 Pro Tech workforce registry (2026-12-01): divisions, field
-- numbers, territories, levels, endorsements + transactional sequences.
-- Additive only; employeeNumber and all existing identities untouched.
CREATE TYPE "WorkforceDivision" AS ENUM ('TSF', 'NP', 'APF', 'CNP');

ALTER TABLE "Provider" ADD COLUMN "division" "WorkforceDivision";
ALTER TABLE "Provider" ADD COLUMN "fieldNumber" TEXT;
ALTER TABLE "Provider" ADD COLUMN "territory" TEXT;
ALTER TABLE "Provider" ADD COLUMN "level" INTEGER;
ALTER TABLE "Provider" ADD COLUMN "endorsements" TEXT[] DEFAULT ARRAY[]::TEXT[];
CREATE UNIQUE INDEX "Provider_fieldNumber_key" ON "Provider"("fieldNumber");

ALTER TABLE "User" ADD COLUMN "division" "WorkforceDivision";
ALTER TABLE "User" ADD COLUMN "fieldNumber" TEXT;
CREATE UNIQUE INDEX "User_fieldNumber_key" ON "User"("fieldNumber");

CREATE TABLE "FieldNumberCounter" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "prefix" TEXT NOT NULL,
    "territory" TEXT NOT NULL,
    "lastSerial" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "FieldNumberCounter_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "FieldNumberCounter_prefix_territory_key" ON "FieldNumberCounter"("prefix", "territory");
