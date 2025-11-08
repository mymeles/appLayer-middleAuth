import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { NextRequest } from 'next/server'

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const state = requestUrl.searchParams.get('state')

  if (code) {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )

    await supabase.auth.exchangeCodeForSession(code)
  }

  // Redirect back to desktop auth page with state
  const params = new URLSearchParams()
  if (state) {
    params.append('state', state)
  }

  return NextResponse.redirect(
    new URL(`/auth/desktop${params.toString() ? `?${params.toString()}` : ''}`, requestUrl.origin)
  )
}

