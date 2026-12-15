-- Google sign-in no longer has a switch at /admin/settings: it is always on.
-- Drop the row an admin left behind, so it can't come back if a switch with
-- the same name ever returns.
DELETE FROM "AuthSetting" WHERE "toggle" = 'google';
