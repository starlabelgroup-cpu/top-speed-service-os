-- Guided Sessions (PT-232, 2026-11-29): cobrowsing for the Ecosystem.
-- Additive only — one new table; nothing existing is touched. The
-- session code is stored ONLY as a scrypt hash ("codeHash") plus a
-- keyed HMAC lookup ("codeLookup"); the live page snapshot is wiped
-- when a session ends, leaving the audit fields behind.
CREATE TABLE "GuidedSession" (
    "id" UUID NOT NULL,
    "codeLookup" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "codeAttempts" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'WAITING',
    "staffId" TEXT NOT NULL,
    "staffName" TEXT NOT NULL,
    "visitorKind" TEXT,
    "pageUrl" TEXT,
    "snapshot" JSONB,
    "events" JSONB NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "consentedAt" TIMESTAMP(3),
    "endedAt" TIMESTAMP(3),
    "endReason" TEXT,

    CONSTRAINT "GuidedSession_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "GuidedSession_codeLookup_key" ON "GuidedSession"("codeLookup");
CREATE INDEX "GuidedSession_status_expiresAt_idx" ON "GuidedSession"("status", "expiresAt");
CREATE INDEX "GuidedSession_staffId_createdAt_idx" ON "GuidedSession"("staffId", "createdAt");
