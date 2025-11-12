import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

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

export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request)

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const supabase = createServiceClient()

    // Fetch the LiteLLM key from profiles table
    const { data, error } = await supabase
      .from('profiles')
      .select('litellm_key')
      .eq('user_id', user.id)
      .single()

    if (error) {
      console.error('Error fetching LiteLLM key:', error)
      return NextResponse.json({ error: 'Failed to fetch key' }, { status: 500 })
    }

    if (!data?.litellm_key) {
      return NextResponse.json({ error: 'No LiteLLM key found' }, { status: 404 })
    }

    return NextResponse.json({ key: data.litellm_key }, { status: 200 })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

