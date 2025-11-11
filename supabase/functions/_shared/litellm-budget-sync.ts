/**
 * LiteLLM Budget Sync Module (Deno/Edge Function Version)
 * 
 * This module provides a centralized way to sync user balances
 * from Supabase to LiteLLM virtual key budgets.
 * 
 * This is the Deno-compatible version for Supabase Edge Functions.
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

/**
 * Sync a user's LiteLLM budget to match their Supabase balance
 * 
 * This is the ONLY function that should update LiteLLM budgets.
 * Call this whenever a user's balance changes.
 * 
 * @param userId - The user's ID
 * @returns Promise<void>
 */
export async function syncLiteLLMBudget(userId: string): Promise<void> {
  const litellmUrl = Deno.env.get('LITELLM_API_BASE_URL')
  const litellmKey = Deno.env.get('LITELLM_ADMIN_KEY')
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

  if (!litellmUrl || !litellmKey) {
    console.warn('LiteLLM not configured, skipping budget sync')
    return
  }

  if (!supabaseUrl || !supabaseServiceKey) {
    console.error('Supabase not configured')
    return
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey)

  try {
    // 1. Get user's current balance from Supabase (source of truth)
    const { data: balanceData, error: balanceError } = await supabase
      .from('account_balance')
      .select('balance_usd')
      .eq('user_id', userId)
      .single()

    if (balanceError) {
      throw new Error(`Failed to get balance: ${balanceError.message}`)
    }

    const balance = balanceData?.balance_usd ? Number(balanceData.balance_usd) : 0

    // 2. Get user's LiteLLM key token from profile
    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .select('litellm_key')
      .eq('user_id', userId)
      .single()

    if (profileError) {
      throw new Error(`Failed to get profile: ${profileError.message}`)
    }

    const litellmKeyToken = profileData?.litellm_key

    if (!litellmKeyToken) {
      console.log(`User ${userId} has no LiteLLM key yet, skipping budget sync`)
      return
    }

    // 3. Update LiteLLM budget to match Supabase balance
    const response = await fetch(`${litellmUrl}/key/update`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${litellmKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        key: litellmKeyToken, // The actual sk-... token
        max_budget: balance,
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`LiteLLM update failed: ${errorText}`)
    }

    console.log(`✅ Synced LiteLLM budget for user ${userId}: $${balance}`)
  } catch (error) {
    console.error(`❌ Failed to sync LiteLLM budget for user ${userId}:`, error)
    // Don't throw - we don't want to fail the parent operation
    // Balance is already updated in Supabase (source of truth)
  }
}

