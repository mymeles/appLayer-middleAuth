import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { NextRequest } from 'next/server'
import { provisionLiteLLMKeyForUser } from '@/server/litellm'
import { getLiteLLMKey } from '@/server/litellm-budget-sync'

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
      // Try to provision a new key (returns null if key already exists)
      const mintedKey = await provisionLiteLLMKeyForUser(data.session.user)

      if (mintedKey?.key) {
        // New key was created
        liteLLMKey = mintedKey.key
      } else {
        // Key already exists, fetch it from the database
        liteLLMKey = await getLiteLLMKey(data.session.user.id)
      }
    }
  }

  // Redirect back to desktop auth page with state
  const params = new URLSearchParams()
  if (state) {
    params.append('state', state)
  }
  if (liteLLMKey) {
    params.append('litellm_key', liteLLMKey)
  }

  return NextResponse.redirect(
    new URL(`/auth/desktop${params.toString() ? `?${params.toString()}` : ''}`, requestUrl.origin)
  )
}
