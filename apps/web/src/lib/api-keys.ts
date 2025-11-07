import { supabase } from './supabase'
import crypto from 'crypto'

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

// Generate a secure API key
export function generateAPIKey(): string {
  // Format: sk_live_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
  const randomBytes = crypto.randomBytes(24)
  const keyString = randomBytes.toString('base64').replace(/[^a-zA-Z0-9]/g, '').substring(0, 32)
  return `sk_live_${keyString}`
}

// Hash an API key for storage
export async function hashAPIKey(key: string): Promise<string> {
  // In the browser, we'll send the key to the server to hash
  // For now, we'll use a simple base64 encoding (you should use proper hashing on the server)
  if (typeof window !== 'undefined') {
    const encoder = new TextEncoder()
    const data = encoder.encode(key)
    const hashBuffer = await crypto.subtle.digest('SHA-256', data)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
  }
  return key // Server-side will hash properly
}

export async function createAPIKey(name: string): Promise<{ key: string; id: string } | null> {
  try {
    // Generate the API key
    const apiKey = generateAPIKey()
    const keyPrefix = apiKey.substring(0, 15) + '...' // "sk_live_abc..."

    // Hash the key
    const keyHash = await hashAPIKey(apiKey)

    // Call RPC to create the key
    const { data, error } = await supabase.rpc('create_api_key', {
      key_name: name,
      key_hash: keyHash,
      key_prefix: keyPrefix,
    })

    if (error) {
      console.error('Error creating API key:', error)
      return null
    }

    return { key: apiKey, id: data }
  } catch (error) {
    console.error('Error in createAPIKey:', error)
    return null
  }
}

export async function revokeAPIKey(keyId: string): Promise<boolean> {
  try {
    const { error } = await supabase.rpc('revoke_api_key', {
      key_id: keyId,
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
