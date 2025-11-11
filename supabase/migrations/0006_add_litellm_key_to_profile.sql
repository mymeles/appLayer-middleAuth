-- =====================================================
-- Add LiteLLM Key Storage to User Profile
-- =====================================================
-- This migration adds a column to store the LiteLLM virtual key token
-- so we can update budgets using the /key/update endpoint

-- Add litellm_key column to profiles
alter table public.profiles
add column if not exists litellm_key text;

-- Add index for faster lookups
create index if not exists profiles_litellm_key_idx on public.profiles(litellm_key);

-- Add comment
comment on column public.profiles.litellm_key is 'LiteLLM virtual key token (sk-...) for this user';

