-- Top Speed Jobs OS — job applications (2026-12-11).
-- Additive only: one new table, no existing table touched.
CREATE TABLE "JobApplication" (
    "id" UUID NOT NULL,
    "reference" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "roleTitle" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "departmentName" TEXT NOT NULL,
    "experience" TEXT NOT NULL,
    "licenseDocs" TEXT NOT NULL,
    "availability" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "floridaPublishedCity" BOOLEAN NOT NULL DEFAULT false,
    "message" TEXT NOT NULL,
    "consent" BOOLEAN NOT NULL DEFAULT false,
    "source" TEXT,
    "statusHistory" JSONB NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JobApplication_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "JobApplication_reference_key" ON "JobApplication"("reference");
CREATE INDEX "JobApplication_status_createdAt_idx" ON "JobApplication"("status", "createdAt");
CREATE INDEX "JobApplication_department_createdAt_idx" ON "JobApplication"("department", "createdAt");
CREATE INDEX "JobApplication_email_idx" ON "JobApplication"("email");
