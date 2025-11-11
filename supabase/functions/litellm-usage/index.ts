import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Create Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    )

    // Parse the request body from LiteLLM
    const payload = await req.json()

    console.log('Received LiteLLM callback:', JSON.stringify(payload, null, 2))

    // Extract data from LiteLLM callback
    // LiteLLM sends different formats, typical structure:
    // {
    //   "model": "gemini-1.5-pro",
    //   "usage": {
    //     "prompt_tokens": 10,
    //     "completion_tokens": 20,
    //     "total_tokens": 30
    //   },
    //   "response_cost": 0.0015,
    //   "metadata": {
    //     "user_api_key": "sk-...",
    //     "user_api_key_user_id": "user-uuid"
    //   }
    // }

    const model = payload.model || 'unknown'
    const usage = payload.usage || {}
    const cost = payload.response_cost || 0
    const metadata = payload.metadata || {}
    const requestId = payload.id || payload.request_id || null

    // Extract user ID from metadata
    // LiteLLM includes user_id in metadata when key is provisioned with it
    const userId = metadata.user_api_key_user_id || metadata.user_id || payload.user_id

    if (!userId) {
      console.error('No user ID found in callback payload')
      return new Response(
        JSON.stringify({ error: 'Missing user ID' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      )
    }

    // Get API key ID from our database (optional, for detailed tracking)
    let apiKeyId: string | null = null
    const userApiKey = metadata.user_api_key || payload.api_key

    if (userApiKey) {
      const { data: apiKeyData } = await supabaseClient
        .from('api_keys')
        .select('id')
        .eq('user_id', userId)
        .eq('name', 'LiteLLM Virtual Key')
        .maybeSingle()

      if (apiKeyData) {
        apiKeyId = apiKeyData.id
      }
    }

    // Calculate cost in USD (use response_cost from LiteLLM)
    const costUsd = Number(cost) || 0

    // Log usage to usage_logs table
    const { data: usageLog, error: usageError } = await supabaseClient
      .from('usage_logs')
      .insert({
        user_id: userId,
        api_key_id: apiKeyId,
        endpoint: '/chat/completions',
        method: 'POST',
        status_code: 200,
        cost_usd: costUsd,
        request_metadata: {
          model,
          prompt_tokens: usage.prompt_tokens || 0,
          completion_tokens: usage.completion_tokens || 0,
          total_tokens: usage.total_tokens || 0,
          request_id: requestId,
          ...payload
        }
      })
      .select()
      .single()

    if (usageError) {
      console.error('Error logging usage:', usageError)
      return new Response(
        JSON.stringify({ error: usageError.message }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      )
    }

    // Deduct cost from account balance
    if (costUsd > 0) {
      const { error: deductError } = await supabaseClient.rpc('deduct_balance', {
        p_user_id: userId,
        p_amount_usd: costUsd
      })

      if (deductError) {
        console.error('Error deducting balance:', deductError)
        // Log warning but don't fail the request
        // User still got their response, we just couldn't deduct
      }

      // Create transaction record
      await supabaseClient
        .from('credit_transactions')
        .insert({
          user_id: userId,
          amount_usd: -costUsd, // Negative for usage
          type: 'usage',
          description: `AI request: ${model}`,
          api_key_id: apiKeyId
        })
    }

    // Update last_used_at on API key
    if (apiKeyId) {
      await supabaseClient
        .from('api_keys')
        .update({ last_used_at: new Date().toISOString() })
        .eq('id', apiKeyId)
    }

    console.log('Usage logged successfully:', usageLog.id)

    return new Response(
      JSON.stringify({
        success: true,
        usage_log_id: usageLog.id,
        balance_deducted: costUsd > 0
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )
  } catch (error) {
    console.error('Unexpected error:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    )
  }
})
