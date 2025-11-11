-- =====================================================
-- Enforce One LiteLLM Key Per User
-- =====================================================
-- This migration adds a unique constraint to ensure each user
-- can only have one LiteLLM virtual key

-- Add unique constraint on (user_id, name) to prevent duplicate keys
-- This ensures one LiteLLM key per user at the database level
CREATE UNIQUE INDEX IF NOT EXISTS api_keys_user_id_name_unique_idx 
ON public.api_keys(user_id, name);

-- Add comment
COMMENT ON INDEX api_keys_user_id_name_unique_idx IS 
'Ensures each user can only have one key with a given name (e.g., one LiteLLM virtual key per user)';

