-- =====================================================
-- Row-Level Security (RLS) Policies
-- =====================================================

-- =====================================================
-- ENABLE RLS ON ALL TABLES
-- =====================================================

alter table public.profiles enable row level security;
alter table public.subscriptions enable row level security;
alter table public.usage_credits enable row level security;

-- =====================================================
-- PROFILES POLICIES
-- =====================================================

-- Allow users to read their own profile
create policy "Users can view their own profile"
  on public.profiles
  for select
  using (auth.uid() = user_id);

-- Allow users to insert their own profile (created via trigger usually)
create policy "Users can insert their own profile"
  on public.profiles
  for insert
  with check (auth.uid() = user_id);

-- Allow users to update their own profile
create policy "Users can update their own profile"
  on public.profiles
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Allow users to delete their own profile
create policy "Users can delete their own profile"
  on public.profiles
  for delete
  using (auth.uid() = user_id);

-- =====================================================
-- SUBSCRIPTIONS POLICIES
-- =====================================================

-- Allow users to read their own subscription data
create policy "Users can view their own subscription"
  on public.subscriptions
  for select
  using (auth.uid() = user_id);

-- Only service role can insert/update subscriptions
-- (Edge Functions with service key bypass RLS)
-- But we add a policy for safety that only allows users to insert their own
create policy "Users can insert their own subscription"
  on public.subscriptions
  for insert
  with check (auth.uid() = user_id);

-- Note: Updates to subscriptions should primarily come from
-- Stripe webhooks via Edge Functions using service role key.
-- However, this policy allows users to update their own record if needed.
create policy "Users can update their own subscription"
  on public.subscriptions
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- =====================================================
-- USAGE CREDITS POLICIES
-- =====================================================

-- Allow users to read their own credits
create policy "Users can view their own credits"
  on public.usage_credits
  for select
  using (auth.uid() = user_id);

-- Allow users to insert their own credits record (via trigger)
create policy "Users can insert their own credits"
  on public.usage_credits
  for insert
  with check (auth.uid() = user_id);

-- Updates to credits should go through RPC functions (deduct_credits, add_credits)
-- But allow users to update their own record
create policy "Users can update their own credits"
  on public.usage_credits
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- =====================================================
-- SECURITY NOTES
-- =====================================================

-- 1. All tables have RLS enabled with default-deny
-- 2. Users can only access their own data (user_id = auth.uid())
-- 3. Service role key (used in Edge Functions) bypasses RLS
-- 4. Stripe webhooks use service role to update subscriptions
-- 5. Credit operations should use RPC functions for safety
-- 6. New user setup happens via trigger on auth.users

-- =====================================================
-- GRANT EXECUTE ON RPC FUNCTIONS
-- =====================================================

-- Allow authenticated users to call RPC functions
grant execute on function public.deduct_credits to authenticated;
grant execute on function public.add_credits to authenticated;
grant execute on function public.has_active_subscription to authenticated;
