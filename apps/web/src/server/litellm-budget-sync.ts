/**
 * LiteLLM Budget Sync Module
 * 
 * This module provides a centralized, maintainable way to sync user balances
 * from Supabase to LiteLLM virtual key budgets.
 * 
 * Architecture:
 * - Supabase account_balance is the single source of truth
 * - LiteLLM virtual key budgets are synced to match Supabase balance
 * - All operations use the LiteLLM master key
 * - User's LiteLLM key token is stored in user_profile.litellm_key
 */

import { createClient } from '@supabase/supabase-js'

const LITELLM_API_BASE_URL = process.env.LITELLM_API_BASE_URL
const LITELLM_ADMIN_KEY = process.env.LITELLM_ADMIN_KEY
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

function requireEnv<T>(value: T | undefined, name: string): T {
  if (!value) {
    throw new Error(`${name} is not configured`)
  }
  return value
}

function createServiceClient() {
  return createClient(
    requireEnv(SUPABASE_URL, 'NEXT_PUBLIC_SUPABASE_URL'),
    requireEnv(SUPABASE_SERVICE_ROLE_KEY, 'SUPABASE_SERVICE_ROLE_KEY')
  )
}

/**
 * Sync a user's LiteLLM budget to match their Supabase balance
 * 
 * This is the ONLY function that should update LiteLLM budgets.
 * Call this whenever a user's balance changes.
 * 
 * @param userId - The user's ID
 * @returns Promise<void>
 * @throws Error if sync fails
 */
export async function syncLiteLLMBudget(userId: string): Promise<void> {
  if (!LITELLM_API_BASE_URL || !LITELLM_ADMIN_KEY) {
    console.warn('LiteLLM not configured, skipping budget sync')
    return
  }

  const supabase = createServiceClient()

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

    const litellmKey = profileData?.litellm_key

    if (!litellmKey) {
      console.log(`User ${userId} has no LiteLLM key yet, skipping budget sync`)
      return
    }

    // 3. Update LiteLLM budget to match Supabase balance
    const response = await fetch(`${LITELLM_API_BASE_URL}/key/update`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LITELLM_ADMIN_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        key: litellmKey, // The actual sk-... token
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

/**
 * Store a user's LiteLLM key token in the database
 *
 * Call this after creating a new LiteLLM virtual key
 *
 * @param userId - The user's ID
 * @param litellmKey - The LiteLLM key token (sk-...)
 */
export async function storeLiteLLMKey(userId: string, litellmKey: string): Promise<void> {
  const supabase = createServiceClient()

  // Use upsert to handle both new and existing profiles
  const { error } = await supabase
    .from('profiles')
    .upsert(
      {
        user_id: userId,
        litellm_key: litellmKey
      },
      {
        onConflict: 'user_id',
        ignoreDuplicates: false
      }
    )

  if (error) {
    console.error(`Failed to store LiteLLM key for user ${userId}:`, error)
    throw new Error(`Failed to store LiteLLM key: ${error.message}`)
  }

  console.log(`✅ Stored LiteLLM key for user ${userId}`)
}

/**
 * Get a user's LiteLLM key token from the database
 *
 * @param userId - The user's ID
 * @returns The LiteLLM key token or null if not found
 */
export async function getLiteLLMKey(userId: string): Promise<string | null> {
  const supabase = createServiceClient()

  const { data, error } = await supabase
    .from('profiles')
    .select('litellm_key')
    .eq('user_id', userId)
    .single()

  if (error) {
    console.error(`Failed to get LiteLLM key for user ${userId}:`, error)
    return null
  }

  return data?.litellm_key || null
}

/**
 * Ensure a user has a LiteLLM key and return it
 *
 * This function will:
 * 1. Try to get the existing key from profiles.litellm_key
 * 2. If not found, check if api_keys record exists (data inconsistency)
 * 3. Log critical errors if inconsistency is detected
 *
 * @param userId - The user's ID
 * @returns The LiteLLM key token or null if not found and cannot be recovered
 */
export async function ensureLiteLLMKey(userId: string): Promise<string | null> {
  const supabase = createServiceClient()

  // First, try to get the key from profiles
  const litellmKey = await getLiteLLMKey(userId)

  if (litellmKey) {
    return litellmKey
  }

  // Key not found in profiles, check if api_keys record exists
  const { data: apiKeyData, error: apiKeyError } = await supabase
    .from('api_keys')
    .select('id, name')
    .eq('user_id', userId)
    .eq('name', 'LiteLLM Virtual Key')
    .maybeSingle()

  if (apiKeyError) {
    console.error(`Failed to check api_keys for user ${userId}:`, apiKeyError)
    return null
  }

  if (apiKeyData) {
    // CRITICAL: api_keys record exists but profiles.litellm_key is NULL
    // This is a data inconsistency that needs manual intervention
    console.error(`❌ CRITICAL DATA INCONSISTENCY for user ${userId}:`)
    console.error(`   - api_keys record exists (id: ${apiKeyData.id})`)
    console.error(`   - profiles.litellm_key is NULL`)
    console.error(`   - User cannot use desktop app until this is resolved`)
    console.error(`   - Manual intervention required: Re-provision key or restore from LiteLLM`)
    return null
  }

  // No key exists at all - this is expected for users who haven't logged in yet
  console.log(`ℹ️ No LiteLLM key found for user ${userId} (expected for new users)`)
  return null
}

