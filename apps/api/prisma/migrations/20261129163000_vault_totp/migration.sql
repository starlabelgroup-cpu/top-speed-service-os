-- Vault authenticator (PT-229 Stage 3, 2026-11-29): a code step at the
-- Turbo Vault door, SEPARATE from Layer 2 — the Master is exempt from
-- the sign-in layer by Rule Zero, so the vault holds its own
-- enrollment. Additive only: five nullable columns on "User". The
-- secret is stored ONLY as an AES-256-GCM envelope (services/totp.js);
-- recovery codes ONLY as scrypt hashes in a JSON array.
ALTER TABLE "User" ADD COLUMN "vaultTotpSecretEnc" TEXT;
ALTER TABLE "User" ADD COLUMN "vaultTotpPendingEnc" TEXT;
ALTER TABLE "User" ADD COLUMN "vaultTotpEnabledAt" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN "vaultTotpRecovery" JSONB;
ALTER TABLE "User" ADD COLUMN "vaultTotpLastCounter" INTEGER;
