-- ============================================================================
-- Two more website designs — 2026-12-31
--
-- Blossom & Oud and Midnight Velour were added to the code registry but had no
-- WebsiteTemplate row, so /api/payment/create-order answered
-- "This website design is not available to buy".
--
-- For each of blossom-oud, midnight-velour (same pattern as
-- 20261107c_more_website_templates.sql):
--   * one hidden Theme row and one hidden Bundle row (isActive = false), so
--     Order.bundleId / Wedding.themeId have something to point at;
--   * one WebsiteTemplate row, ACTIVE, ₹999 incl. GST, linked to them.
--
-- Inserts only. No existing row or column is changed or removed.
-- Safe to run more than once (ON CONFLICT DO NOTHING).
-- ============================================================================

BEGIN;

INSERT INTO "Theme" ("id", "name", "description", "isActive", "sequence", "updatedAt") VALUES
  ('theme_website_blossom_oud', 'Blossom & Oud – Wedding Website',
   'Hidden. Records wedding website purchases of the Blossom & Oud design. Not a card theme.', false, 999, CURRENT_TIMESTAMP),
  ('theme_website_midnight_velour', 'Midnight Velour – Wedding Website',
   'Hidden. Records wedding website purchases of the Midnight Velour design. Not a card theme.', false, 999, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "Bundle" ("id", "themeId", "BundleName", "isActive", "bundleDescription", "modifiedDate") VALUES
  ('bundle_website_blossom_oud', 'theme_website_blossom_oud', 'Blossom & Oud – Wedding Website', false,
   'Hidden. Records wedding website purchases of the Blossom & Oud design.', CURRENT_TIMESTAMP),
  ('bundle_website_midnight_velour', 'theme_website_midnight_velour', 'Midnight Velour – Wedding Website', false,
   'Hidden. Records wedding website purchases of the Midnight Velour design.', CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "WebsiteTemplate"
  ("id", "code", "name", "tagline", "description", "thumbnailUrl", "status",
   "version", "currency", "listPricePaise", "salePricePaise", "gstRateBps",
   "validityDays", "sortOrder", "cardThemeId", "cardBundleId", "updatedAt")
VALUES
  ('tpl_blossom_oud', 'blossom-oud', 'Blossom & Oud',
   'A pearl clutch that opens onto silk and pearls',
   'Guests open a pearl clutch onto ivory silk, then see your families, a save-the-date hidden under pearls they brush aside, a ceremony road map with framed ceremony cards, an optional photo gallery and RSVP.',
   '/website-templates/blossom-oud/thumb.webp', 'ACTIVE',
   1, 'INR', 99900, 99900, 1800, NULL, 4,
   'theme_website_blossom_oud', 'bundle_website_blossom_oud', CURRENT_TIMESTAMP),
  ('tpl_midnight_velour', 'midnight-velour', 'Midnight Velour',
   'Golden curtains part on a starry midnight sky',
   'Golden curtains part on a starry navy night: your families'' card, a save-the-date ring with an orbiting sparkle, a live countdown, ceremonies on midnight frames, an optional photo gallery and RSVP.',
   '/website-templates/midnight-velour/thumb.webp', 'ACTIVE',
   1, 'INR', 99900, 99900, 1800, NULL, 5,
   'theme_website_midnight_velour', 'bundle_website_midnight_velour', CURRENT_TIMESTAMP)
ON CONFLICT ("code") DO NOTHING;

COMMIT;
