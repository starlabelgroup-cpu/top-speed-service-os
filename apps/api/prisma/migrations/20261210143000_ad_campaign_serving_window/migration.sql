-- P-105 / PT-435: campaign serving window for the promotions date-guard.
ALTER TABLE "AdCampaign" ADD COLUMN "startsAt" TIMESTAMP(3);
ALTER TABLE "AdCampaign" ADD COLUMN "endsAt" TIMESTAMP(3);
