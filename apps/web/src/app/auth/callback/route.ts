import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { NextRequest } from 'next/server'
import { provisionLiteLLMKeyForUser } from '@/server/litellm'

export async function GET(request: NextRequest) {
  console.log('🔵 Auth callback route hit')
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  console.log('🔵 Auth code:', code ? 'present' : 'missing')

  if (code) {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )

    const { data, error } = await supabase.auth.exchangeCodeForSession(code)

    // Auto-provision LiteLLM key on first login
    if (!error && data?.session?.user) {
      try {
        console.log(`🔑 Attempting to provision LiteLLM key for user ${data.session.user.id}`)
        const result = await provisionLiteLLMKeyForUser(data.session.user)
        if (result) {
          console.log(`✅ Auto-provisioned LiteLLM key for user ${data.session.user.id}`)
        } else {
          console.log(`ℹ️ User ${data.session.user.id} already has a LiteLLM key`)
        }
      } catch (err) {
        // Don't fail login if key provisioning fails
        console.error('❌ Failed to auto-provision LiteLLM key:', err)
        if (err instanceof Error) {
          console.error('Error details:', err.message)
          console.error('Stack:', err.stack)
        }
      }
    }
  }

  // Redirect to dashboard after authentication
  return NextResponse.redirect(new URL('/dashboard', requestUrl.origin))
}
