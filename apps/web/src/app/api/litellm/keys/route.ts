import { NextRequest, NextResponse } from 'next/server'
import { createClient, User } from '@supabase/supabase-js'
import { provisionLiteLLMKeyForUser, revokeLiteLLMKeyForUser } from '@/server/litellm'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

function createServiceClient() {
  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Supabase service credentials are not configured')
  }

  return createClient(supabaseUrl, supabaseServiceKey)
}

async function getUserFromRequest(request: NextRequest): Promise<User | null> {
  const authorization = request.headers.get('authorization') || request.headers.get('Authorization')

  if (!authorization?.startsWith('Bearer ')) {
    return null
  }

  const token = authorization.replace('Bearer ', '').trim()
  const supabase = createServiceClient()
  const { data, error } = await supabase.auth.getUser(token)

  if (error || !data?.user) {
    return null
  }

  return data.user
}

export async function POST(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request)

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const result = await provisionLiteLLMKeyForUser(user)

    if (!result) {
      return NextResponse.json(
        {
          message: 'LiteLLM key already exists for this user.',
        },
        { status: 200 }
      )
    }

    return NextResponse.json(
      {
        key: result.key,
        key_prefix: result.key_prefix,
      },
      { status: 201 }
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request)

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const revoked = await revokeLiteLLMKeyForUser(user)

    if (!revoked) {
      return NextResponse.json({ error: 'No LiteLLM key found for this user.' }, { status: 404 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
