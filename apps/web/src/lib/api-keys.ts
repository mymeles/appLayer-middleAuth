import { supabase } from './supabase'
import { LITELLM_VIRTUAL_KEY_NAME } from './api-key-constants'

export interface APIKey {
  id: string
  user_id: string
  key_prefix: string
  name: string
  last_used_at: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

async function postLiteLLMKey(accessToken?: string | null): Promise<{ key?: string }> {
  if (!accessToken) {
    throw new Error('Missing session. Unable to mint LiteLLM key.')
  }

  const response = await fetch('/api/litellm/keys', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  })

  const payload = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(payload?.error || 'Failed to mint LiteLLM key')
  }

  return payload
}

export async function createAPIKey(accessToken?: string | null): Promise<{ key: string } | null> {
  try {
    const payload = await postLiteLLMKey(accessToken)
    return payload?.key ? { key: payload.key as string } : null
  } catch (error) {
    console.error('Error creating LiteLLM key:', error)
    return null
  }
}

export async function ensureLiteLLMKey(accessToken?: string | null): Promise<boolean> {
  try {
    await postLiteLLMKey(accessToken)
    return true
  } catch (error) {
    console.error('Error ensuring LiteLLM key:', error)
    return false
  }
}

export async function revokeAPIKey(key: APIKey, accessToken?: string | null): Promise<boolean> {
  if (key.name === LITELLM_VIRTUAL_KEY_NAME) {
    if (!accessToken) {
      console.error('Missing session. Unable to revoke LiteLLM key.')
      return false
    }

    try {
      const response = await fetch('/api/litellm/keys', {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      })

      const payload = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(payload?.error || 'Failed to revoke LiteLLM key')
      }

      return true
    } catch (error) {
      console.error('Error revoking LiteLLM key:', error)
      return false
    }
  }

  try {
    const { error } = await supabase.rpc('revoke_api_key', {
      key_id: key.id,
    })

    if (error) {
      console.error('Error revoking API key:', error)
      return false
    }

    return true
  } catch (error) {
    console.error('Error in revokeAPIKey:', error)
    return false
  }
}

export async function listAPIKeys(): Promise<APIKey[]> {
  try {
    const { data, error } = await supabase
      .from('api_keys')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error listing API keys:', error)
      return []
    }

    return data || []
  } catch (error) {
    console.error('Error in listAPIKeys:', error)
    return []
  }
}
