# Milestone 3 - Stripe Setup & Integration Plan

## Overview
Add subscription billing with Stripe to monetize your application.

**Estimated Time:** 30-40 minutes

---

## What We'll Build

### 1. Stripe Configuration
- Set up Stripe account and products
- Configure webhook endpoints
- Test payment flows

### 2. Billing Pages (Frontend)
- `/billing` - Main billing page
  - Show current plan
  - Display subscription status
  - "Upgrade to Pro" button
  - "Manage Billing" button (opens Stripe Portal)
- `/billing/success` - Post-checkout success page
- `/billing/cancel` - User canceled checkout

### 3. Edge Functions (Already Written!)
These are already in `supabase/functions/`:
- **create-checkout** - Creates Stripe Checkout session
- **create-portal** - Creates Customer Portal session
- **stripe-webhook** - Handles Stripe events (payments, subscriptions)

### 4. Integration Features
- Subscribe to paid plans
- Automatic user → Stripe customer creation
- Real-time subscription status updates via webhooks
- Self-service billing portal (manage cards, cancel, etc.)
- Subscription status badges in dashboard

---

## 🤖 What I'll Automate

### Frontend Code
✅ **Billing page** (`/billing`)
- Display current plan and subscription status
- "Upgrade to Pro" button that calls Edge Function
- "Manage Billing" button for self-service
- Pricing cards with monthly/yearly options

✅ **Success/Cancel pages**
- `/billing/success` - Thank you page after checkout
- `/billing/cancel` - Redirect if user cancels

✅ **Dashboard integration**
- Update dashboard to show subscription status
- Add "Upgrade" badge for free users
- Link to billing page

✅ **Subscription status component**
- Reusable badge showing plan status
- Visual indicators (active, canceled, past_due)

✅ **Helper functions**
- API calls to Edge Functions
- Error handling
- Loading states

### Configuration Files
✅ **Deployment script** (`scripts/deploy-functions.sh`)
- Deploys all 3 Edge Functions to Supabase
- Sets environment variables
- Verifies deployment

✅ **Testing script** (`scripts/test-stripe.sh`)
- Tests Edge Functions locally
- Verifies webhook signatures

✅ **Documentation**
- Step-by-step Stripe setup guide
- Webhook configuration instructions
- Testing checklist

---

## 🔧 What You'll Do Manually

### Step 1: Create Stripe Account (5 min)
**Why manual:** Requires email verification, business info

1. Go to https://stripe.com
2. Sign up for account
3. Verify email
4. Stay in **Test Mode** (toggle in top right)

### Step 2: Create Products & Prices (5 min)
**Why manual:** Requires business decisions on pricing

In Stripe Dashboard:

1. **Create Product:**
   - Name: "Pro Monthly"
   - Description: "Professional plan with unlimited features"
   - Pricing: Recurring, $29/month
   - Copy the **Price ID** (e.g., `price_1Abc123`)

2. **Create Product:**
   - Name: "Pro Yearly"
   - Description: "Professional plan billed yearly (save 20%)"
   - Pricing: Recurring, $290/year
   - Copy the **Price ID**

### Step 3: Get API Keys (2 min)
**Why manual:** Security - need to copy secret keys

In Stripe Dashboard → Developers → API Keys:

1. Copy **Publishable key** (starts with `pk_test_`)
2. Copy **Secret key** (starts with `sk_test_`) - **Keep secret!**

### Step 4: Update Environment Variables (2 min)
**Why manual:** Need to paste your actual keys

Update `.env`:
```bash
STRIPE_SECRET_KEY=sk_test_YOUR_KEY_HERE
NEXT_PUBLIC_STRIPE_PRICE_ID_MONTHLY=price_YOUR_MONTHLY_PRICE_ID
NEXT_PUBLIC_STRIPE_PRICE_ID_YEARLY=price_YOUR_YEARLY_PRICE_ID
```

### Step 5: Deploy Edge Functions (5 min)
**Automated with my script, but you run it:**

```bash
./scripts/deploy-functions.sh
```

This will:
- Deploy `create-checkout` function
- Deploy `create-portal` function
- Deploy `stripe-webhook` function
- Set secret environment variables

### Step 6: Configure Stripe Webhook (5 min)
**Why manual:** Requires copying URLs from Supabase

1. Get your webhook URL from Supabase:
   - Format: `https://YOUR-PROJECT.supabase.co/functions/v1/stripe-webhook`
   - Example: `https://nrtoqnbedpzyfrkixnzo.supabase.co/functions/v1/stripe-webhook`

2. In Stripe Dashboard → Developers → Webhooks:
   - Click "Add endpoint"
   - URL: Your webhook URL
   - Events to listen for:
     - `checkout.session.completed`
     - `customer.subscription.created`
     - `customer.subscription.updated`
     - `customer.subscription.deleted`
     - `invoice.payment_succeeded`
     - `invoice.payment_failed`

3. Copy the **Webhook Signing Secret** (starts with `whsec_`)

4. Update `.env`:
   ```bash
   STRIPE_WEBHOOK_SECRET=whsec_YOUR_WEBHOOK_SECRET
   ```

### Step 7: Test the Flow (10 min)
**I'll provide test credit card numbers**

1. Visit `/billing` page
2. Click "Upgrade to Pro"
3. Use Stripe test card: `4242 4242 4242 4242`
4. Complete checkout
5. Verify subscription shows as "active" in dashboard

---

## 🎯 End Result

After Milestone 3, users can:

✅ **View pricing plans** on `/billing` page
✅ **Click "Upgrade"** → redirected to Stripe Checkout
✅ **Enter payment** (test or real cards)
✅ **Automatic subscription creation** in database
✅ **See "Pro" plan** in dashboard immediately
✅ **Manage billing** via Stripe Customer Portal:
  - Update payment method
  - Cancel subscription
  - Download invoices
  - View payment history

✅ **Webhooks handle everything**:
  - Payment succeeded → activate subscription
  - Payment failed → mark as past_due
  - Subscription canceled → downgrade to free
  - Auto-renewal each month/year

---

## 📊 Flow Diagram

```
User clicks "Upgrade"
    ↓
Next.js calls Edge Function (create-checkout)
    ↓
Edge Function creates Stripe customer (if new)
    ↓
Edge Function creates Checkout Session
    ↓
Returns checkout URL
    ↓
User redirected to Stripe Checkout page
    ↓
User enters payment info
    ↓
Stripe processes payment
    ↓
Stripe sends webhook to stripe-webhook Edge Function
    ↓
Edge Function updates subscriptions table
    ↓
User sees "Active" subscription in dashboard
```

---

## 💰 Pricing Strategy (Suggested)

### Free Plan
- 100 credits/month
- Basic features
- Email support

### Pro Plan - Monthly ($29/mo)
- Unlimited credits
- All features
- Priority support
- Cancel anytime

### Pro Plan - Yearly ($290/yr)
- Everything in Monthly
- Save $58/year (16% discount)
- Priority support

**You can customize these!**

---

## 🔐 Security Features

✅ **Webhook signature verification** - Ensures webhooks are from Stripe
✅ **Server-side API calls** - Secret key never exposed to client
✅ **Idempotency** - Prevents duplicate charges
✅ **RLS protection** - Users can only see their own subscription
✅ **Service role key** - Edge Functions bypass RLS to update data

---

## 🧪 Testing

I'll provide a complete testing checklist:

- [ ] Create checkout session
- [ ] Complete test payment (4242...)
- [ ] Verify subscription created
- [ ] Test webhook delivery
- [ ] Cancel subscription via portal
- [ ] Verify downgrade to free
- [ ] Test failed payment
- [ ] Test card decline
- [ ] Test expired card
- [ ] Verify email receipts

---

## 📁 Files I'll Create

```
apps/web/src/
├── app/
│   ├── billing/
│   │   ├── page.tsx              # Main billing page
│   │   ├── success/
│   │   │   └── page.tsx          # Success page
│   │   └── cancel/
│   │       └── page.tsx          # Cancel page
│   └── api/
│       ├── create-checkout/
│       │   └── route.ts          # API route to call Edge Function
│       └── create-portal/
│           └── route.ts          # API route for billing portal
├── components/
│   ├── SubscriptionBadge.tsx    # Status badge component
│   ├── PricingCard.tsx          # Pricing display component
│   └── BillingButton.tsx        # Upgrade button component
└── lib/
    └── stripe.ts                 # Stripe helper functions

scripts/
├── deploy-functions.sh          # Deploy Edge Functions
├── test-stripe.sh               # Test Stripe integration
└── setup-webhook.sh             # Webhook setup helper

docs/
└── STRIPE-TESTING.md            # Complete testing guide
```

---

## 📝 Configuration Summary

### Environment Variables Needed

**Root `.env`** (for Edge Functions):
```bash
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
CHECKOUT_SUCCESS_URL=http://localhost:3000/billing/success
CHECKOUT_CANCEL_URL=http://localhost:3000/billing/cancel
```

**`apps/web/.env.local`** (for Next.js):
```bash
NEXT_PUBLIC_STRIPE_PRICE_ID_MONTHLY=price_...
NEXT_PUBLIC_STRIPE_PRICE_ID_YEARLY=price_...
```

---

## ⏱️ Time Breakdown

| Task | Who | Time |
|------|-----|------|
| Create Stripe account | You | 5 min |
| Create products & prices | You | 5 min |
| Get API keys | You | 2 min |
| Update .env files | You | 2 min |
| Deploy Edge Functions | Automated script | 3 min |
| Configure webhook | You | 5 min |
| Test with test cards | You | 10 min |
| **User Total** | | **~30 min** |
| Build billing pages | Me | - |
| Create components | Me | - |
| Write helper functions | Me | - |
| Create deployment scripts | Me | - |
| Write documentation | Me | - |
| **My Total** | | **Done** |

---

## 🚀 What Happens After Milestone 3

You'll have a **complete SaaS billing system**:

1. Users can see pricing
2. Users can upgrade with credit card
3. Subscriptions auto-renew
4. Users can self-manage billing
5. Failed payments handled automatically
6. Webhooks keep database in sync
7. Dashboard shows subscription status
8. Ready for production!

---

## 💡 Optional Enhancements (Milestone 3+)

After basic Stripe is working, we could add:

- **Metered billing** - Charge based on usage
- **Multiple tiers** - Basic, Pro, Enterprise
- **Add-ons** - Extra features as one-time purchases
- **Coupons/Discounts** - Promo codes
- **Free trials** - 14-day trial before charging
- **Team billing** - Multiple users per subscription
- **Usage limits** - Enforce based on plan
- **Invoicing** - Custom invoices for enterprise

---

## ❓ Should You Do Milestone 3 Now?

### ✅ Do it NOW if:
- You want to monetize immediately
- You need to test the full flow
- You want a complete SaaS template
- You're building a paid product

### ⏸️ Wait if:
- You want to build more features first
- Not sure about pricing yet
- Just prototyping/testing auth
- Want to focus on core product first

---

## 🎯 Decision Time

**Ready to add Stripe billing?**

If YES → I'll:
1. Create all billing pages
2. Build components
3. Write deployment scripts
4. Guide you through Stripe setup
5. Test everything together

If NO → We can:
1. Enhance the dashboard instead
2. Add profile editing
3. Build your actual app features
4. Come back to billing later

**What would you like to do?**
