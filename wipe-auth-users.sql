-- Dev Reset Script: wipe all app + auth data

-- Application tables (delete in dependency order)
DELETE FROM usage_logs;
DELETE FROM credit_transactions;
DELETE FROM subscriptions;
DELETE FROM api_keys;
DELETE FROM account_balance;
DELETE FROM profiles;

-- Supabase auth tables (remove sessions/tokens before users)
DELETE FROM auth.sessions;
DELETE FROM auth.refresh_tokens;
DELETE FROM auth.identities;
DELETE FROM auth.users;

-- Optional verification snapshot
SELECT
  (SELECT COUNT(*) FROM auth.users) AS auth_users,
  (SELECT COUNT(*) FROM auth.sessions) AS auth_sessions,
  (SELECT COUNT(*) FROM auth.refresh_tokens) AS auth_refresh_tokens,
  (SELECT COUNT(*) FROM profiles) AS profile_rows,
  (SELECT COUNT(*) FROM account_balance) AS balance_rows,
  (SELECT COUNT(*) FROM api_keys) AS api_key_rows;
