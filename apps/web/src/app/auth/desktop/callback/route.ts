import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { NextRequest } from 'next/server'
import { provisionLiteLLMKeyForUser } from '@/server/litellm'
import { ensureLiteLLMKey } from '@/server/litellm-budget-sync'

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const state = requestUrl.searchParams.get('state')
  let liteLLMKey: string | null = null

  if (code) {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )

    const { data, error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error && data?.session?.user) {
      console.log(`🔵 Desktop auth callback for user ${data.session.user.id}`)

      try {
        // Step 1: Try to get existing key from database
        console.log(`🔍 Checking for existing LiteLLM key for user ${data.session.user.id}`)
        liteLLMKey = await ensureLiteLLMKey(data.session.user.id)

        if (liteLLMKey) {
          console.log(`✅ Found existing LiteLLM key for user ${data.session.user.id}`)
        } else {
          // Step 2: No key found, provision a new one
          console.log(`📝 No existing key found, provisioning new key for user ${data.session.user.id}`)
          const mintedKey = await provisionLiteLLMKeyForUser(data.session.user)

          if (mintedKey?.key) {
            liteLLMKey = mintedKey.key
            console.log(`✅ Provisioned new LiteLLM key for user ${data.session.user.id}`)
          } else {
            // This means a key was created between our check and provision attempt
            // Try to get it again
            console.log(`ℹ️ Key may have been created concurrently, fetching again...`)
            liteLLMKey = await ensureLiteLLMKey(data.session.user.id)

            if (liteLLMKey) {
              console.log(`✅ Retrieved LiteLLM key for user ${data.session.user.id}`)
            } else {
              console.error(`❌ Failed to provision or retrieve LiteLLM key for user ${data.session.user.id}`)
              console.error(`❌ User will not be able to use the desktop app.`)
            }
          }
        }
      } catch (err) {
        console.error(`❌ Error ensuring LiteLLM key for user ${data.session.user.id}:`, err)
        if (err instanceof Error) {
          console.error('Error details:', err.message)
          console.error('Stack:', err.stack)
        }
      }
    } else if (error) {
      console.error('❌ Error exchanging code for session:', error)
    }
  }

  // Redirect back to desktop auth page with state
  const params = new URLSearchParams()
  if (state) {
    params.append('state', state)
  }
  if (liteLLMKey) {
    params.append('litellm_key', liteLLMKey)
  } else {
    console.warn('⚠️ No LiteLLM key to pass to desktop auth page')
  }

  return NextResponse.redirect(
    new URL(`/auth/desktop${params.toString() ? `?${params.toString()}` : ''}`, requestUrl.origin)
  )
}
