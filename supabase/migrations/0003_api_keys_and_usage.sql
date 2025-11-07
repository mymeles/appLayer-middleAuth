-- =====================================================
-- API Keys and Usage Tracking
-- =====================================================

-- =====================================================
-- API KEYS TABLE
-- =====================================================
create table if not exists public.api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  key_hash text not null unique, -- Hashed version of the API key
  key_prefix text not null, -- First 8 chars for display (e.g., "sk_live_abc12345...")
  name text not null, -- User-friendly name like "Production API Key"
  last_used_at timestamptz,
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Add indexes for faster lookups
create index if not exists api_keys_user_id_idx on public.api_keys(user_id);
create index if not exists api_keys_key_hash_idx on public.api_keys(key_hash);
create index if not exists api_keys_is_active_idx on public.api_keys(is_active);

-- =====================================================
-- USAGE LOGS TABLE
-- =====================================================
create table if not exists public.usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  api_key_id uuid references public.api_keys(id) on delete cascade not null,
  endpoint text not null, -- Which API endpoint was called
  method text not null, -- GET, POST, etc.
  status_code int, -- HTTP status code
  credits_used int not null default 0, -- Credits deducted for this call
  request_metadata jsonb, -- Additional data (IP, user agent, etc.)
  created_at timestamptz default now()
);

-- Add indexes for faster queries
create index if not exists usage_logs_user_id_idx on public.usage_logs(user_id);
create index if not exists usage_logs_api_key_id_idx on public.usage_logs(api_key_id);
create index if not exists usage_logs_created_at_idx on public.usage_logs(created_at desc);

-- =====================================================
-- CREDIT TRANSACTIONS TABLE
-- =====================================================
create table if not exists public.credit_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  amount int not null, -- Positive for top-up, negative for usage
  type text not null check (type in ('top_up', 'usage', 'refund', 'bonus')),
  description text,
  stripe_payment_intent_id text, -- For top-ups via Stripe
  api_key_id uuid references public.api_keys(id) on delete set null, -- For usage
  created_at timestamptz default now()
);

-- Add indexes
create index if not exists credit_transactions_user_id_idx on public.credit_transactions(user_id);
create index if not exists credit_transactions_type_idx on public.credit_transactions(type);
create index if not exists credit_transactions_created_at_idx on public.credit_transactions(created_at desc);

-- =====================================================
-- TRIGGERS
-- =====================================================

-- Update api_keys.updated_at
create trigger api_keys_updated_at
  before update on public.api_keys
  for each row
  execute function public.handle_updated_at();

-- =====================================================
-- RPC FUNCTIONS
-- =====================================================

-- Function to create an API key
create or replace function public.create_api_key(key_name text, key_hash text, key_prefix text)
returns uuid as $$
declare
  new_key_id uuid;
begin
  insert into public.api_keys (user_id, name, key_hash, key_prefix)
  values (auth.uid(), key_name, key_hash, key_prefix)
  returning id into new_key_id;

  return new_key_id;
end;
$$ language plpgsql security definer;

-- Function to revoke an API key
create or replace function public.revoke_api_key(key_id uuid)
returns void as $$
begin
  update public.api_keys
  set is_active = false
  where id = key_id and user_id = auth.uid();
end;
$$ language plpgsql security definer;

-- Function to log API usage
create or replace function public.log_api_usage(
  p_api_key_id uuid,
  p_endpoint text,
  p_method text,
  p_status_code int,
  p_credits_used int,
  p_metadata jsonb default '{}'::jsonb
)
returns uuid as $$
declare
  v_user_id uuid;
  v_log_id uuid;
begin
  -- Get user_id from api_key
  select user_id into v_user_id
  from public.api_keys
  where id = p_api_key_id and is_active = true;

  if v_user_id is null then
    raise exception 'Invalid or inactive API key';
  end if;

  -- Log the usage
  insert into public.usage_logs (user_id, api_key_id, endpoint, method, status_code, credits_used, request_metadata)
  values (v_user_id, p_api_key_id, p_endpoint, p_method, p_status_code, p_credits_used, p_metadata)
  returning id into v_log_id;

  -- Deduct credits
  update public.usage_credits
  set credits = credits - p_credits_used
  where user_id = v_user_id and credits >= p_credits_used;

  -- Record credit transaction
  insert into public.credit_transactions (user_id, amount, type, description, api_key_id)
  values (v_user_id, -p_credits_used, 'usage', format('%s %s', p_method, p_endpoint), p_api_key_id);

  -- Update last_used_at
  update public.api_keys
  set last_used_at = now()
  where id = p_api_key_id;

  return v_log_id;
end;
$$ language plpgsql security definer;

-- Function to top up credits
create or replace function public.top_up_credits(
  p_amount int,
  p_stripe_payment_intent_id text default null
)
returns void as $$
begin
  -- Add credits
  update public.usage_credits
  set credits = credits + p_amount
  where user_id = auth.uid();

  -- Record transaction
  insert into public.credit_transactions (user_id, amount, type, description, stripe_payment_intent_id)
  values (auth.uid(), p_amount, 'top_up', format('Added %s credits', p_amount), p_stripe_payment_intent_id);
end;
$$ language plpgsql security definer;

-- Function to get usage stats
create or replace function public.get_usage_stats(days int default 30)
returns table (
  date date,
  total_calls bigint,
  total_credits_used bigint,
  endpoints jsonb
) as $$
begin
  return query
  select
    date_trunc('day', created_at)::date as date,
    count(*)::bigint as total_calls,
    sum(credits_used)::bigint as total_credits_used,
    jsonb_object_agg(endpoint, count(*)) as endpoints
  from public.usage_logs
  where user_id = auth.uid()
    and created_at >= now() - (days || ' days')::interval
  group by date_trunc('day', created_at)::date
  order by date desc;
end;
$$ language plpgsql security definer;

-- =====================================================
-- COMMENTS
-- =====================================================

comment on table public.api_keys is 'API keys for users to access the API';
comment on table public.usage_logs is 'Logs of all API calls and credit usage';
comment on table public.credit_transactions is 'History of all credit transactions (top-ups, usage, refunds)';
comment on function public.create_api_key is 'Create a new API key for authenticated user';
comment on function public.revoke_api_key is 'Revoke an API key';
comment on function public.log_api_usage is 'Log an API call and deduct credits';
comment on function public.top_up_credits is 'Add credits to user account';
comment on function public.get_usage_stats is 'Get usage statistics for authenticated user';
