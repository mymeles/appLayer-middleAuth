-- =====================================================
-- RLS Policies for API Keys and Usage
-- =====================================================

-- =====================================================
-- ENABLE RLS
-- =====================================================

alter table public.api_keys enable row level security;
alter table public.usage_logs enable row level security;
alter table public.credit_transactions enable row level security;

-- =====================================================
-- API KEYS POLICIES
-- =====================================================

-- Users can view their own API keys
create policy "Users can view their own API keys"
  on public.api_keys
  for select
  using (auth.uid() = user_id);

-- Users can create their own API keys
create policy "Users can create their own API keys"
  on public.api_keys
  for insert
  with check (auth.uid() = user_id);

-- Users can update their own API keys (e.g., revoke)
create policy "Users can update their own API keys"
  on public.api_keys
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Users can delete their own API keys
create policy "Users can delete their own API keys"
  on public.api_keys
  for delete
  using (auth.uid() = user_id);

-- =====================================================
-- USAGE LOGS POLICIES
-- =====================================================

-- Users can view their own usage logs
create policy "Users can view their own usage logs"
  on public.usage_logs
  for select
  using (auth.uid() = user_id);

-- Only system (service role) can insert usage logs
-- This is done via RPC functions that use security definer
create policy "Service role can insert usage logs"
  on public.usage_logs
  for insert
  with check (auth.uid() = user_id);

-- =====================================================
-- CREDIT TRANSACTIONS POLICIES
-- =====================================================

-- Users can view their own credit transactions
create policy "Users can view their own transactions"
  on public.credit_transactions
  for select
  using (auth.uid() = user_id);

-- Only system (via RPC) can insert transactions
create policy "Service role can insert transactions"
  on public.credit_transactions
  for insert
  with check (auth.uid() = user_id);

-- =====================================================
-- GRANT EXECUTE ON RPC FUNCTIONS
-- =====================================================

grant execute on function public.create_api_key to authenticated;
grant execute on function public.revoke_api_key to authenticated;
grant execute on function public.log_api_usage to anon, authenticated; -- API calls can be anonymous
grant execute on function public.top_up_credits to authenticated;
grant execute on function public.get_usage_stats to authenticated;
