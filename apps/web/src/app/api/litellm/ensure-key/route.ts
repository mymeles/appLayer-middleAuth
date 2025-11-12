import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { provisionLiteLLMKeyForUser } from '@/server/litellm'
import { ensureLiteLLMKey } from '@/server/litellm-budget-sync'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

function createServiceClient() {
  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Supabase service credentials are not configured')
  }

  return createClient(supabaseUrl, supabaseServiceKey)
}

async function getUserFromRequest(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  if (!authHeader) {
    return null
  }

  const token = authHeader.replace('Bearer ', '')
  const supabase = createServiceClient()

  const { data: { user }, error } = await supabase.auth.getUser(token)

  if (error || !user) {
    return null
  }

  return user
}

/**
 * POST /api/litellm/ensure-key
 * 
 * Ensures the user has a LiteLLM key by:
 * 1. Checking if key exists in database (profiles.litellm_key)
 * 2. If not found, provisioning a new key
 * 3. Returning the key
 * 
 * This endpoint is idempotent - calling it multiple times is safe
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request)

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.log(`🔑 Ensuring LiteLLM key for user ${user.id}`)

    // First, try to get existing key from database
    let litellmKey = await ensureLiteLLMKey(user.id)

    if (litellmKey) {
      console.log(`✅ Found existing LiteLLM key for user ${user.id}`)
      return NextResponse.json({ key: litellmKey }, { status: 200 })
    }

    // Key not found in database, provision a new one
    console.log(`📝 No existing key found, provisioning new key for user ${user.id}`)
    
    try {
      const result = await provisionLiteLLMKeyForUser(user)

      if (result?.key) {
        console.log(`✅ Provisioned new LiteLLM key for user ${user.id}`)
        return NextResponse.json({ key: result.key }, { status: 201 })
      } else {
        // This shouldn't happen - provisionLiteLLMKeyForUser returns null only if key already exists
        // But we already checked for existing key above, so this is an edge case
        console.warn(`⚠️ provisionLiteLLMKeyForUser returned null for user ${user.id}`)
        
        // Try one more time to get the key
        litellmKey = await ensureLiteLLMKey(user.id)
        
        if (litellmKey) {
          console.log(`✅ Retrieved key on second attempt for user ${user.id}`)
          return NextResponse.json({ key: litellmKey }, { status: 200 })
        }
        
        return NextResponse.json(
          { error: 'Failed to provision or retrieve LiteLLM key' },
          { status: 500 }
        )
      }
    } catch (provisionError) {
      console.error(`❌ Error provisioning LiteLLM key for user ${user.id}:`, provisionError)
      
      // Check if the error is because the key was created between our check and provision attempt
      litellmKey = await ensureLiteLLMKey(user.id)
      
      if (litellmKey) {
        console.log(`✅ Key was created concurrently, retrieved for user ${user.id}`)
        return NextResponse.json({ key: litellmKey }, { status: 200 })
      }
      
      throw provisionError
    }
  } catch (error) {
    console.error('❌ Error in ensure-key endpoint:', error)
    const message = error instanceof Error ? error.message : 'Unexpected error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

