-- =====================================================
-- Initial Schema for Supabase + Stripe Auth System
-- =====================================================

-- Users table is managed by Supabase Auth (auth.users)
-- We extend it with profiles and business data

-- =====================================================
-- PROFILES TABLE
-- =====================================================
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  plan text default 'free' check (plan in ('free', 'pro', 'enterprise')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Add index for faster lookups
create index if not exists profiles_user_id_idx on public.profiles(user_id);

-- =====================================================
-- SUBSCRIPTIONS TABLE
-- =====================================================
create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  status text check (status in (
    'active',
    'trialing',
    'past_due',
    'canceled',
    'incomplete',
    'incomplete_expired',
    'unpaid'
  )),
  current_period_end timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Add indexes for faster lookups
create index if not exists subscriptions_user_id_idx on public.subscriptions(user_id);
create index if not exists subscriptions_stripe_customer_id_idx on public.subscriptions(stripe_customer_id);
create index if not exists subscriptions_status_idx on public.subscriptions(status);

-- =====================================================
-- USAGE CREDITS TABLE
-- =====================================================
create table if not exists public.usage_credits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  credits int not null default 0 check (credits >= 0),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Add index for faster lookups
create index if not exists usage_credits_user_id_idx on public.usage_credits(user_id);

-- =====================================================
-- TRIGGERS FOR UPDATED_AT
-- =====================================================

-- Function to update updated_at timestamp
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Apply triggers
create trigger profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.handle_updated_at();

create trigger subscriptions_updated_at
  before update on public.subscriptions
  for each row
  execute function public.handle_updated_at();

create trigger usage_credits_updated_at
  before update on public.usage_credits
  for each row
  execute function public.handle_updated_at();

-- =====================================================
-- TRIGGER FOR NEW USER SETUP
-- =====================================================

-- Function to create profile and credits when user signs up
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (user_id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', new.email));

  insert into public.usage_credits (user_id, credits)
  values (new.id, 100); -- Start with 100 free credits

  return new;
end;
$$ language plpgsql security definer;

-- Trigger on auth.users
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- =====================================================
-- RPC FUNCTION: Deduct Credits
-- =====================================================

create or replace function public.deduct_credits(amount int)
returns boolean as $$
declare
  current_credits int;
begin
  -- Get current credits
  select credits into current_credits
  from public.usage_credits
  where user_id = auth.uid();

  -- Check if user has enough credits
  if current_credits < amount then
    return false;
  end if;

  -- Deduct credits
  update public.usage_credits
  set credits = credits - amount
  where user_id = auth.uid();

  return true;
end;
$$ language plpgsql security definer;

-- =====================================================
-- RPC FUNCTION: Add Credits
-- =====================================================

create or replace function public.add_credits(amount int)
returns void as $$
begin
  update public.usage_credits
  set credits = credits + amount
  where user_id = auth.uid();
end;
$$ language plpgsql security definer;

-- =====================================================
-- RPC FUNCTION: Check Subscription Status
-- =====================================================

create or replace function public.has_active_subscription()
returns boolean as $$
declare
  sub_status text;
begin
  select status into sub_status
  from public.subscriptions
  where user_id = auth.uid();

  return sub_status in ('active', 'trialing');
end;
$$ language plpgsql security definer;

-- =====================================================
-- COMMENTS
-- =====================================================

comment on table public.profiles is 'User profile information';
comment on table public.subscriptions is 'Stripe subscription data linked to users';
comment on table public.usage_credits is 'Usage-based credits for metered features';
comment on function public.deduct_credits is 'Safely deduct credits from authenticated user';
comment on function public.add_credits is 'Add credits to authenticated user';
comment on function public.has_active_subscription is 'Check if user has active paid subscription';
