-- Layer 2 authenticator channel (PT-229, 2026-11-29): RFC 6238 TOTP
-- ("same code system like others") for the Turbo Vault door + all
-- workstation/staff sign-ins. Additive only — five nullable columns
-- on "User"; every existing account carries NULLs and behaves
-- exactly as before until it enrolls an authenticator. The secret is
-- stored ONLY as an AES-256-GCM envelope (services/totp.js);
-- recovery codes are stored ONLY as scrypt hashes in a JSON array.
ALTER TABLE "User" ADD COLUMN "totpSecretEnc" TEXT;
ALTER TABLE "User" ADD COLUMN "totpPendingEnc" TEXT;
ALTER TABLE "User" ADD COLUMN "totpEnabledAt" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN "totpRecovery" JSONB;
ALTER TABLE "User" ADD COLUMN "totpLastCounter" INTEGER;
