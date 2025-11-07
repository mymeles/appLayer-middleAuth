-- Migration: Convert from credits to dollar balance
-- This updates the system to use direct dollar amounts instead of credits

-- Drop the old credits table and recreate as account_balance
DROP TABLE IF EXISTS public.usage_credits CASCADE;

-- Create account_balance table with dollar amounts
CREATE TABLE public.account_balance (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  balance_usd decimal(10, 2) NOT NULL DEFAULT 0.00 CHECK (balance_usd >= 0),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Add index for faster lookups
CREATE INDEX idx_account_balance_user_id ON public.account_balance(user_id);

-- Function to initialize account with free dollars on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Create profile
  INSERT INTO public.profiles (user_id, display_name, plan)
  VALUES (NEW.id, NEW.email, 'free');

  -- Give $10 free on signup
  INSERT INTO public.account_balance (user_id, balance_usd)
  VALUES (NEW.id, 10.00);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate trigger for new user signups
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Update credit_transactions table to use dollar amounts
ALTER TABLE public.credit_transactions
  RENAME COLUMN amount TO amount_usd;

ALTER TABLE public.credit_transactions
  ALTER COLUMN amount_usd TYPE decimal(10, 2);

-- Update usage_logs to track costs in dollars
ALTER TABLE public.usage_logs
  RENAME COLUMN credits_used TO cost_usd;

ALTER TABLE public.usage_logs
  ALTER COLUMN cost_usd TYPE decimal(10, 2);

-- Drop existing functions before recreating them
DROP FUNCTION IF EXISTS public.deduct_balance(uuid, decimal);
DROP FUNCTION IF EXISTS public.add_balance(uuid, decimal);
DROP FUNCTION IF EXISTS public.top_up_balance(uuid, decimal, text);
DROP FUNCTION IF EXISTS public.top_up_credits(int, text);
DROP FUNCTION IF EXISTS public.log_api_usage(uuid, text, text, int, int, jsonb);
DROP FUNCTION IF EXISTS public.log_api_usage(uuid, text, decimal);

-- Update RPC functions

-- Function to deduct dollars from account
CREATE OR REPLACE FUNCTION public.deduct_balance(
  p_user_id uuid,
  p_amount_usd decimal
) RETURNS boolean AS $$
DECLARE
  v_current_balance decimal;
BEGIN
  -- Get current balance
  SELECT balance_usd INTO v_current_balance
  FROM public.account_balance
  WHERE user_id = p_user_id;

  -- Check if sufficient balance
  IF v_current_balance >= p_amount_usd THEN
    -- Deduct amount
    UPDATE public.account_balance
    SET
      balance_usd = balance_usd - p_amount_usd,
      updated_at = now()
    WHERE user_id = p_user_id;

    RETURN true;
  ELSE
    RETURN false;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to add dollars to account
CREATE OR REPLACE FUNCTION public.add_balance(
  p_user_id uuid,
  p_amount_usd decimal
) RETURNS void AS $$
BEGIN
  UPDATE public.account_balance
  SET
    balance_usd = balance_usd + p_amount_usd,
    updated_at = now()
  WHERE user_id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to top up account with dollars
CREATE OR REPLACE FUNCTION public.top_up_balance(
  p_user_id uuid,
  p_amount_usd decimal,
  p_description text DEFAULT NULL
) RETURNS uuid AS $$
DECLARE
  v_transaction_id uuid;
BEGIN
  -- Add to balance
  PERFORM public.add_balance(p_user_id, p_amount_usd);

  -- Record transaction
  INSERT INTO public.credit_transactions (user_id, amount_usd, type, description)
  VALUES (p_user_id, p_amount_usd, 'top_up', p_description)
  RETURNING id INTO v_transaction_id;

  RETURN v_transaction_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to log API usage and deduct cost
CREATE OR REPLACE FUNCTION public.log_api_usage(
  p_api_key_id uuid,
  p_endpoint text,
  p_cost_usd decimal
) RETURNS uuid AS $$
DECLARE
  v_user_id uuid;
  v_log_id uuid;
  v_balance_sufficient boolean;
BEGIN
  -- Get user_id from api_key
  SELECT user_id INTO v_user_id
  FROM public.api_keys
  WHERE id = p_api_key_id AND is_active = true;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Invalid or inactive API key';
  END IF;

  -- Deduct cost from balance
  v_balance_sufficient := public.deduct_balance(v_user_id, p_cost_usd);

  IF NOT v_balance_sufficient THEN
    RAISE EXCEPTION 'Insufficient balance';
  END IF;

  -- Log the usage
  INSERT INTO public.usage_logs (
    user_id,
    api_key_id,
    endpoint,
    method,
    status_code,
    cost_usd
  ) VALUES (
    v_user_id,
    p_api_key_id,
    p_endpoint,
    'POST',
    200,
    p_cost_usd
  ) RETURNING id INTO v_log_id;

  -- Update API key last used timestamp
  UPDATE public.api_keys
  SET last_used_at = now()
  WHERE id = p_api_key_id;

  -- Record transaction
  INSERT INTO public.credit_transactions (user_id, amount_usd, type, description)
  VALUES (v_user_id, -p_cost_usd, 'usage', 'API usage: ' || p_endpoint);

  RETURN v_log_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop existing function first to allow return type change
DROP FUNCTION IF EXISTS public.get_usage_stats(int);

-- Function to get usage stats (updated for dollars)
CREATE OR REPLACE FUNCTION public.get_usage_stats(days int DEFAULT 30)
RETURNS TABLE(
  date date,
  total_calls bigint,
  total_cost_usd decimal
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    DATE(ul.created_at) as date,
    COUNT(*)::bigint as total_calls,
    COALESCE(SUM(ul.cost_usd), 0)::decimal as total_cost_usd
  FROM public.usage_logs ul
  WHERE
    ul.user_id = auth.uid()
    AND ul.created_at >= NOW() - (days || ' days')::interval
  GROUP BY DATE(ul.created_at)
  ORDER BY date DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant permissions
GRANT EXECUTE ON FUNCTION public.deduct_balance TO authenticated;
GRANT EXECUTE ON FUNCTION public.add_balance TO authenticated;
GRANT EXECUTE ON FUNCTION public.top_up_balance TO authenticated;
GRANT EXECUTE ON FUNCTION public.log_api_usage TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_usage_stats TO authenticated;

-- Add RLS policies for account_balance
ALTER TABLE public.account_balance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own balance"
  ON public.account_balance FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own balance"
  ON public.account_balance FOR UPDATE
  USING (auth.uid() = user_id);

-- Update existing users to have account balance (if any exist)
INSERT INTO public.account_balance (user_id, balance_usd)
SELECT id, 10.00
FROM auth.users
WHERE id NOT IN (SELECT user_id FROM public.account_balance)
ON CONFLICT (user_id) DO NOTHING;

COMMENT ON TABLE public.account_balance IS 'User account balances in USD';
COMMENT ON FUNCTION public.log_api_usage IS 'Logs API usage and deducts cost in USD from user balance';
COMMENT ON FUNCTION public.top_up_balance IS 'Adds USD to user account balance';
