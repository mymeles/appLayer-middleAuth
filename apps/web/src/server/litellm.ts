import { createClient, User } from '@supabase/supabase-js'
import { randomBytes, scryptSync } from 'crypto'
import { LITELLM_VIRTUAL_KEY_NAME } from '@/lib/api-key-constants'
import { storeLiteLLMKey, syncLiteLLMBudget } from './litellm-budget-sync'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const litellmBaseUrl = process.env.LITELLM_API_BASE_URL
const litellmAdminKey = process.env.LITELLM_ADMIN_KEY

function requireEnv<T>(value: T | undefined, name: string): T {
  if (!value) {
    throw new Error(`${name} is not configured`)
  }
  return value
}

function createServiceClient() {
  return createClient(requireEnv(supabaseUrl, 'NEXT_PUBLIC_SUPABASE_URL'), requireEnv(supabaseServiceKey, 'SUPABASE_SERVICE_ROLE_KEY'))
}

function hashVirtualKey(key: string): string {
  const salt = randomBytes(16).toString('hex')
  const derivedKey = scryptSync(key, salt, 64).toString('hex')
  return `${salt}:${derivedKey}`
}

async function mintLiteLLMKey(user: User, initialBudgetUsd: number = 10.0) {
  const baseUrl = requireEnv(litellmBaseUrl, 'LITELLM_API_BASE_URL').replace(/\/$/, '')
  const adminKey = requireEnv(litellmAdminKey, 'LITELLM_ADMIN_KEY')

  const response = await fetch(`${baseUrl}/key/generate`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${adminKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      key_alias: user.id,
      max_budget: initialBudgetUsd,
      budget_duration: null, // Don't auto-reset budget
      metadata: {
        user_id: user.id,
        email: user.email,
      },
    }),
  })

  if (!response.ok) {
    const payload = await response.text()
    throw new Error(`LiteLLM key creation failed (${response.status}): ${payload}`)
  }

  const responseText = await response.text()

  if (!responseText || responseText.trim() === '') {
    throw new Error('LiteLLM returned empty response')
  }

  let json
  try {
    json = JSON.parse(responseText)
  } catch (parseError) {
    console.error('Failed to parse LiteLLM response:', responseText)
    throw new Error(`LiteLLM returned invalid JSON: ${responseText.substring(0, 200)}`)
  }

  const plaintextKey = json.key || json.api_key || json.value

  if (!plaintextKey) {
    console.error('LiteLLM response missing key field:', json)
    throw new Error('LiteLLM response did not include a key')
  }

  return plaintextKey as string
}

async function revokeLiteLLMKey(user: User) {
  const baseUrl = requireEnv(litellmBaseUrl, 'LITELLM_API_BASE_URL').replace(/\/$/, '')
  const adminKey = requireEnv(litellmAdminKey, 'LITELLM_ADMIN_KEY')

  const response = await fetch(`${baseUrl}/manage/keys/revoke`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${adminKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      key_name: user.id,
    }),
  })

  if (!response.ok) {
    const payload = await response.text()
    throw new Error(`LiteLLM key revoke failed: ${payload}`)
  }
}

export async function provisionLiteLLMKeyForUser(user: User) {
  const supabase = createServiceClient()

  const existingKey = await supabase
    .from('api_keys')
    .select('id')
    .eq('user_id', user.id)
    .eq('name', LITELLM_VIRTUAL_KEY_NAME)
    .maybeSingle()

  if (existingKey.error) {
    throw new Error(existingKey.error.message)
  }

  if (existingKey.data) {
    return null
  }

  // Get user's current balance from Supabase
  const { data: balanceData } = await supabase
    .from('account_balance')
    .select('balance_usd')
    .eq('user_id', user.id)
    .single()

  const currentBalance = balanceData?.balance_usd ? Number(balanceData.balance_usd) : 10.0

  // Create LiteLLM key with budget matching user's balance
  const plaintextKey = await mintLiteLLMKey(user, currentBalance)
  const keyPrefix = `${plaintextKey.slice(0, 12)}...`
  const hashedKey = hashVirtualKey(plaintextKey)

  // Store the LiteLLM key token in user_profile for future budget updates
  await storeLiteLLMKey(user.id, plaintextKey)

  const { error: insertError } = await supabase.from('api_keys').insert({
    user_id: user.id,
    name: LITELLM_VIRTUAL_KEY_NAME,
    key_hash: hashedKey,
    key_prefix: keyPrefix,
  })

  if (insertError) {
    throw new Error(insertError.message)
  }

  console.log(`✅ Provisioned LiteLLM key for user ${user.id} with budget $${currentBalance}`)

  return { key: plaintextKey, key_prefix: keyPrefix }
}

export async function updateLiteLLMKeyBudget(userId: string, newBudgetUsd: number) {
  const baseUrl = requireEnv(litellmBaseUrl, 'LITELLM_API_BASE_URL').replace(/\/$/, '')
  const adminKey = requireEnv(litellmAdminKey, 'LITELLM_ADMIN_KEY')

  // Use key_alias to update the budget
  const response = await fetch(`${baseUrl}/key/update`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${adminKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      key_alias: userId, // Use key_alias instead of key
      max_budget: newBudgetUsd,
    }),
  })

  if (!response.ok) {
    const payload = await response.text()
    console.error(`LiteLLM budget update failed for user ${userId}:`, payload)
    throw new Error(`LiteLLM budget update failed: ${payload}`)
  }

  return await response.json()
}

export async function revokeLiteLLMKeyForUser(user: User) {
  const supabase = createServiceClient()

  const existingKey = await supabase
    .from('api_keys')
    .select('id')
    .eq('user_id', user.id)
    .eq('name', LITELLM_VIRTUAL_KEY_NAME)
    .maybeSingle()

  if (existingKey.error) {
    throw new Error(existingKey.error.message)
  }

  if (!existingKey.data) {
    return false
  }

  await revokeLiteLLMKey(user)

  const { error: deleteError } = await supabase
    .from('api_keys')
    .delete()
    .eq('user_id', user.id)
    .eq('name', LITELLM_VIRTUAL_KEY_NAME)

  if (deleteError) {
    throw new Error(deleteError.message)
  }

  return true
}
