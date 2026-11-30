-- PT-237 (Turbo's direction, 2026-11-29): all referral traffic goes to
-- ApplianceReferral.com, the referral program's public home. The seed
-- constants were updated in code, but seeded AdCreative rows keep their
-- original destination (seed upserts never overwrite), so the two stored
-- referral creatives that still point at /refer are updated here.
UPDATE "AdCreative"
SET "destinationUrl" = 'https://www.appliancereferral.com/appliance-referral'
WHERE "key" IN ('visual-referral-rewards', 'photo-refer-and-earn')
  AND "destinationUrl" <> 'https://www.appliancereferral.com/appliance-referral';
