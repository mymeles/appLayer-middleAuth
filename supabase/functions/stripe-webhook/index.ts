import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import Stripe from 'https://esm.sh/stripe@16.9.0?target=deno';  // Deno-compatible Stripe lib for webhooks
import { syncLiteLLMBudget } from '../_shared/litellm-budget-sync.ts';

// Sanitize env values (trim and strip accidental quotes)
const webhookSecretRaw = Deno.env.get('STRIPE_WEBHOOK_SECRET') ?? '';
const webhookSecret = webhookSecretRaw.trim().replace(/^['"]|['"]$/g, '');
const supabaseUrl = (Deno.env.get('SUPABASE_URL') ?? Deno.env.get('NEXT_PUBLIC_SUPABASE_URL') ?? '').trim();
const supabaseServiceKey = (Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SERVICE_ROLE_KEY') ?? '').trim();

if (!webhookSecret) {
  console.error('Missing STRIPE_WEBHOOK_SECRET env var');
}

if (!supabaseUrl || !supabaseServiceKey) {
  console.warn('Supabase env not fully set: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY/SERVICE_ROLE_KEY missing');
}


serve(async (req) => {
  const url = new URL(req.url);
  const allowBypass = (Deno.env.get('ALLOW_UNVERIFIED_WEBHOOKS') ?? '').toLowerCase() === 'true';
  const bypass = allowBypass && (url.searchParams.get('bypass') === '1' || req.headers.get('x-test-bypass') === '1');

  const signature = req.headers.get('stripe-signature');
  if (!signature && !bypass) {
    console.error('Missing stripe-signature header');
    return new Response(JSON.stringify({ error: 'Missing signature' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await req.text();  // Raw body required for signature verification
    console.log('Raw body length:', body.length);
    console.log('Signature header:', signature);

    let event: any;
    if (bypass) {
      try {
        event = JSON.parse(body);
        console.log('⚠️ Bypassing Stripe signature verification (test mode). Event:', event?.type, 'ID:', event?.id);
      } catch (e) {
        console.error('Invalid JSON when bypassing verification:', e);
        return new Response(JSON.stringify({ error: 'Invalid JSON body while bypassing verification' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    } else {
      // Verify with Stripe lib (throws descriptive error on failure)
      const stripe = new Stripe('');  // No secret key needed for constructEvent
      event = await stripe.webhooks.constructEventAsync(body, signature!, webhookSecret);
      console.log('✅ Webhook signature verified');
    }
    console.log('Received event:', event.type, 'ID:', event.id);

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        console.log('Checkout session:', {
          mode: session.mode,
          payment_status: session.payment_status,
          metadata: session.metadata
        });
        // Handle balance top-up payments
        if (session.mode === 'payment' && session.payment_status === 'paid') {
          const userId = session.metadata?.user_id;
          const amountUsd = parseFloat(session.metadata?.amount_usd || '0');
          const paymentIntentId = session.payment_intent;
          console.log('Processing payment:', {
            userId,
            amountUsd,
            paymentIntentId
          });
          if (userId && amountUsd > 0) {
            // Add balance to user account using the RPC function
            const { error: balanceError } = await supabase.rpc('top_up_balance', {
              p_user_id: userId,
              p_amount_usd: amountUsd,
              p_description: `Added $${amountUsd.toFixed(2)} via Stripe (Payment: ${paymentIntentId})`
            });
            if (balanceError) {
              console.error('Error updating balance:', balanceError);
              throw balanceError;
            }
            console.log(`✅ Successfully added $${amountUsd.toFixed(2)} to user ${userId}`);

            // Sync LiteLLM budget to match new Supabase balance
            await syncLiteLLMBudget(userId);
          } else {
            console.log('Skipping: userId or amountUsd missing/invalid');
          }
        } else {
          console.log('Skipping: not a paid payment session');
        }
        break;
      }
      case 'payment_intent.succeeded': {
        const paymentIntent = event.data.object;
        console.log(`Payment ${paymentIntent.id} succeeded`);
        break;
      }
      case 'payment_intent.payment_failed': {
        const paymentIntent = event.data.object;
        console.error(`Payment ${paymentIntent.id} failed`);
        break;
      }
      case 'charge.refunded': {
        const charge = event.data.object;
        // If a payment is refunded, deduct the balance
        if (charge.metadata?.user_id && charge.metadata?.amount_usd) {
          const userId = charge.metadata.user_id;
          const amountUsd = parseFloat(charge.metadata.amount_usd);
          // Deduct balance
          const { error: deductError } = await supabase.rpc('deduct_balance', {
            p_user_id: userId,
            p_amount_usd: amountUsd
          });
          if (deductError) {
            console.error('Error deducting refunded balance:', deductError);
          }
          // Record refund transaction
          await supabase.from('credit_transactions').insert({
            user_id: userId,
            amount_usd: -amountUsd,
            type: 'refund',
            description: `Refunded $${amountUsd.toFixed(2)}`,
            stripe_payment_intent_id: charge.payment_intent
          });
          console.log(`Refunded $${amountUsd.toFixed(2)} from user ${userId}`);
        }
        break;
      }
      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    if (error.message?.includes('No signatures found') || error.message?.includes('signature') || error.message?.includes('tolerance')) {
      console.error('Invalid Stripe signature:', error.message);
      return new Response(JSON.stringify({ error: 'Invalid signature' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    console.error('Webhook error:', error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});