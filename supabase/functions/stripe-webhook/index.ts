import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import Stripe from 'https://esm.sh/stripe@14.1.0?target=deno';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') as string, {
  apiVersion: '2024-11-20.acacia',
  httpClient: Stripe.createFetchHttpClient(),
});

const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET')!;
const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

serve(async (req) => {
  const signature = req.headers.get('stripe-signature');

  if (!signature) {
    return new Response(JSON.stringify({ error: 'Missing signature' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await req.text();
    const event = await stripe.webhooks.constructEventAsync(
      body,
      signature,
      webhookSecret,
      undefined,
      Stripe.createSubtleCryptoProvider()
    );

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;

        // Handle credit top-up payments
        if (session.mode === 'payment' && session.payment_status === 'paid') {
          const userId = session.metadata?.user_id;
          const credits = parseInt(session.metadata?.credits || '0');
          const paymentIntentId = session.payment_intent as string;

          if (userId && credits > 0) {
            // Add credits to user account
            const { error: creditsError } = await supabase
              .from('usage_credits')
              .update({ credits: supabase.sql`credits + ${credits}` })
              .eq('user_id', userId);

            if (creditsError) {
              console.error('Error updating credits:', creditsError);
              throw creditsError;
            }

            // Record transaction
            await supabase
              .from('credit_transactions')
              .insert({
                user_id: userId,
                amount: credits,
                type: 'top_up',
                description: `Added ${credits.toLocaleString()} credits via Stripe`,
                stripe_payment_intent_id: paymentIntentId,
              });

            console.log(`Added ${credits} credits to user ${userId}`);
          }
        }
        break;
      }

      case 'payment_intent.succeeded': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        console.log(`Payment ${paymentIntent.id} succeeded`);
        // Additional logging or processing if needed
        break;
      }

      case 'payment_intent.payment_failed': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        console.error(`Payment ${paymentIntent.id} failed`);
        // Handle failed payment - could notify user
        break;
      }

      case 'charge.refunded': {
        const charge = event.data.object as Stripe.Charge;

        // If a payment is refunded, deduct the credits
        if (charge.metadata?.user_id && charge.metadata?.credits) {
          const userId = charge.metadata.user_id;
          const credits = parseInt(charge.metadata.credits);

          await supabase
            .from('usage_credits')
            .update({ credits: supabase.sql`GREATEST(credits - ${credits}, 0)` })
            .eq('user_id', userId);

          await supabase
            .from('credit_transactions')
            .insert({
              user_id: userId,
              amount: -credits,
              type: 'refund',
              description: `Refunded ${credits.toLocaleString()} credits`,
              stripe_payment_intent_id: charge.payment_intent as string,
            });

          console.log(`Refunded ${credits} credits from user ${userId}`);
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
    console.error('Webhook error:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});
