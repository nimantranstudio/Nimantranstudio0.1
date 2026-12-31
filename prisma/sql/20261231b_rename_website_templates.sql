-- ============================================================================
-- Rename five website designs — 2026-12-31
--
--   royal-heritage  -> Rajsi Haveli
--   modern-romance  -> Ishq-e-Dastaan
--   garden-of-love  -> Mangal Patrika
--   blossom-oud     -> Moti Resham
--   midnight-velour -> Sitaaron Ki Raat
--
-- Only display names change: WebsiteTemplate.name, and the hidden Theme /
-- Bundle names that the order list and invoices show. Codes, ids, slugs,
-- prices and every other column stay as they are. Royal Sanctuary (the design
-- the sold websites use) is not touched. No orders existed on these five
-- bundles when this was written.
--
-- Safe to run more than once.
-- ============================================================================

BEGIN;

UPDATE "WebsiteTemplate" SET "name" = 'Rajsi Haveli',     "updatedAt" = CURRENT_TIMESTAMP WHERE "code" = 'royal-heritage';
UPDATE "WebsiteTemplate" SET "name" = 'Ishq-e-Dastaan',   "updatedAt" = CURRENT_TIMESTAMP WHERE "code" = 'modern-romance';
UPDATE "WebsiteTemplate" SET "name" = 'Mangal Patrika',   "updatedAt" = CURRENT_TIMESTAMP WHERE "code" = 'garden-of-love';
UPDATE "WebsiteTemplate" SET "name" = 'Moti Resham',      "updatedAt" = CURRENT_TIMESTAMP WHERE "code" = 'blossom-oud';
UPDATE "WebsiteTemplate" SET "name" = 'Sitaaron Ki Raat', "updatedAt" = CURRENT_TIMESTAMP WHERE "code" = 'midnight-velour';

UPDATE "Theme" SET "name" = 'Rajsi Haveli – Wedding Website',     "updatedAt" = CURRENT_TIMESTAMP WHERE "id" = 'theme_website_royal_heritage';
UPDATE "Theme" SET "name" = 'Ishq-e-Dastaan – Wedding Website',   "updatedAt" = CURRENT_TIMESTAMP WHERE "id" = 'theme_website_modern_romance';
UPDATE "Theme" SET "name" = 'Mangal Patrika – Wedding Website',   "updatedAt" = CURRENT_TIMESTAMP WHERE "id" = 'theme_website_garden_of_love';
UPDATE "Theme" SET "name" = 'Moti Resham – Wedding Website',      "updatedAt" = CURRENT_TIMESTAMP WHERE "id" = 'theme_website_blossom_oud';
UPDATE "Theme" SET "name" = 'Sitaaron Ki Raat – Wedding Website', "updatedAt" = CURRENT_TIMESTAMP WHERE "id" = 'theme_website_midnight_velour';

UPDATE "Bundle" SET "BundleName" = 'Rajsi Haveli – Wedding Website',     "modifiedDate" = CURRENT_TIMESTAMP WHERE "id" = 'bundle_website_royal_heritage';
UPDATE "Bundle" SET "BundleName" = 'Ishq-e-Dastaan – Wedding Website',   "modifiedDate" = CURRENT_TIMESTAMP WHERE "id" = 'bundle_website_modern_romance';
UPDATE "Bundle" SET "BundleName" = 'Mangal Patrika – Wedding Website',   "modifiedDate" = CURRENT_TIMESTAMP WHERE "id" = 'bundle_website_garden_of_love';
UPDATE "Bundle" SET "BundleName" = 'Moti Resham – Wedding Website',      "modifiedDate" = CURRENT_TIMESTAMP WHERE "id" = 'bundle_website_blossom_oud';
UPDATE "Bundle" SET "BundleName" = 'Sitaaron Ki Raat – Wedding Website', "modifiedDate" = CURRENT_TIMESTAMP WHERE "id" = 'bundle_website_midnight_velour';

COMMIT;
