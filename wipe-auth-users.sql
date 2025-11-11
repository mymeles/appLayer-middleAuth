-- Delete all auth users
-- This will cascade delete all related data

DELETE FROM auth.users;

-- Verify deletion
SELECT COUNT(*) as remaining_users FROM auth.users;

