# Middle Auth - Supabase + Stripe Authentication System

A web-based authentication and billing system built with Next.js, Supabase, and Stripe.

## Project Structure

```
middle_auth/
├── apps/
│   └── web/                    # Next.js web application
│       ├── src/
│       │   ├── app/           # Next.js App Router pages
│       │   ├── lib/           # Utilities (Supabase client, etc.)
│       │   └── components/    # React components
│       └── package.json
├── supabase/
│   ├── migrations/            # Database schema and RLS policies
│   │   ├── 0001_init_schema.sql
│   │   └── 0002_rls_policies.sql
│   └── functions/             # Supabase Edge Functions
│       ├── create-checkout/   # Create Stripe checkout session
│       ├── create-portal/     # Create Stripe billing portal
│       └── stripe-webhook/    # Handle Stripe webhooks
├── packages/
│   └── shared/                # Shared types and utilities (future)
├── .env.example               # Environment variables template
└── pnpm-workspace.yaml        # PNPM workspace configuration
```

## LiteLLM Gateway (Option 1)

The dashboard now auto-provisions LiteLLM virtual keys per user. During the desktop auth callback we mint a key if one doesn’t exist, hash + store it in Supabase, and hand the plaintext to Dayad Desktop exactly once. Configure `LITELLM_API_BASE_URL` / `LITELLM_ADMIN_KEY` in `.env` and refer to `LITELLM-SETUP.md` for full deployment notes (including manual rotation via the **API Keys** page).

## ✅ Milestone 1 - COMPLETED

### What Was Implemented

1. **Project Scaffolding**
   - ✅ PNPM workspace setup
   - ✅ Next.js 15 application with TypeScript
   - ✅ Tailwind CSS configuration
   - ✅ Project folder structure

2. **Database Schema**
   - ✅ `profiles` table for user data
   - ✅ `subscriptions` table for Stripe subscription data
   - ✅ `usage_credits` table for metered billing
   - ✅ Auto-triggers for new user setup
   - ✅ RPC functions for credit management

3. **Row-Level Security (RLS)**
   - ✅ All tables protected with RLS
   - ✅ User-scoped policies (users can only access their own data)
   - ✅ Service role bypass for Edge Functions

4. **Supabase Edge Functions**
   - ✅ `create-checkout` - Creates Stripe checkout sessions
   - ✅ `create-portal` - Creates Stripe billing portal sessions
   - ✅ `stripe-webhook` - Handles Stripe webhook events

5. **Configuration**
   - ✅ Environment variable templates
   - ✅ TypeScript configuration
   - ✅ ESLint setup

## 📋 Next Steps - Implementation Roadmap

### Milestone 2 - Supabase Setup & Configuration

**Tasks:**
1. Create a Supabase project at https://supabase.com
2. Copy the project URL and anon key
3. Update `.env.example` → `.env` with real values
4. Run migrations:
   ```bash
   # Install Supabase CLI
   npm install -g supabase

   # Link to your project
   supabase link --project-ref your-project-ref

   # Run migrations
   supabase db push
   ```
5. Configure Supabase Auth:
   - Enable Email provider
   - Optional: Enable OAuth (Google, GitHub, etc.)
   - Set redirect URLs in Supabase Dashboard

**Deliverables:**
- Supabase project configured
- Database tables created
- RLS policies active

---

### Milestone 3 - Stripe Setup

**Tasks:**
1. Create a Stripe account at https://stripe.com
2. Get API keys (test mode)
3. Create products and prices:
   - Product: "Pro Monthly" → Get `price_id`
   - Product: "Pro Yearly" → Get `price_id`
4. Set up webhook endpoint:
   - Use Stripe CLI for local dev: `stripe listen --forward-to http://localhost:54321/functions/v1/stripe-webhook`
   - For production: Add webhook URL in Stripe Dashboard
5. Update environment variables with Stripe keys

**Deliverables:**
- Stripe account configured
- Products and prices created
- Webhook endpoint ready

---

### Milestone 4 - Deploy Edge Functions

**Tasks:**
1. Deploy Supabase Edge Functions:
   ```bash
   # Deploy all functions
   supabase functions deploy create-checkout
   supabase functions deploy create-portal
   supabase functions deploy stripe-webhook
   ```
2. Set environment secrets:
   ```bash
   supabase secrets set STRIPE_SECRET_KEY=sk_test_...
   supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_...
   supabase secrets set CHECKOUT_SUCCESS_URL=https://yourdomain.com/billing/success
   supabase secrets set CHECKOUT_CANCEL_URL=https://yourdomain.com/billing/cancel
   ```
3. Test Edge Functions with curl or Postman

**Deliverables:**
- Edge Functions deployed and working
- Secrets configured
- Endpoints tested

---

### Milestone 5 - Build Authentication UI

**Tasks:**
1. Create `/login` page with Supabase Auth UI
   ```tsx
   // apps/web/src/app/login/page.tsx
   import { Auth } from '@supabase/auth-ui-react'
   import { ThemeSupa } from '@supabase/auth-ui-shared'
   ```
2. Create `/signup` page
3. Implement authentication context/provider
4. Add session management:
   - Check session on app load
   - Auto-refresh tokens
   - Handle sign out
5. Create protected route middleware

**Files to Create:**
- `apps/web/src/app/login/page.tsx`
- `apps/web/src/app/signup/page.tsx`
- `apps/web/src/contexts/AuthContext.tsx`
- `apps/web/src/middleware.ts` (route protection)

**Deliverables:**
- Working login/signup flow
- Session persistence
- Protected routes

---

### Milestone 6 - Build Dashboard & Profile

**Tasks:**
1. Create `/dashboard` page (protected route)
   - Display user info
   - Show subscription status
   - Display credits balance
2. Create profile management UI
   - Update display name
   - View account details
3. Add subscription status badge
4. Show usage stats

**Files to Create:**
- `apps/web/src/app/dashboard/page.tsx`
- `apps/web/src/app/dashboard/profile/page.tsx`
- `apps/web/src/components/SubscriptionBadge.tsx`
- `apps/web/src/components/CreditsDisplay.tsx`

**Deliverables:**
- User dashboard working
- Profile editing functional
- Subscription status visible

---

### Milestone 7 - Build Billing Integration

**Tasks:**
1. Create `/billing` page
   - Show current plan
   - Display subscription details
   - Show payment history
2. Implement "Upgrade to Pro" button
   - Calls `create-checkout` Edge Function
   - Redirects to Stripe Checkout
3. Implement "Manage Billing" button
   - Calls `create-portal` Edge Function
   - Redirects to Stripe Customer Portal
4. Create success/cancel pages
   - `/billing/success` - Post-checkout success
   - `/billing/cancel` - User canceled checkout

**Files to Create:**
- `apps/web/src/app/billing/page.tsx`
- `apps/web/src/app/billing/success/page.tsx`
- `apps/web/src/app/billing/cancel/page.tsx`
- `apps/web/src/lib/stripe.ts` (client-side helpers)

**Deliverables:**
- Billing page functional
- Checkout flow working
- Customer portal accessible

---

### Milestone 8 - Testing & Webhooks

**Tasks:**
1. Test complete user flow:
   - Sign up → Dashboard → Upgrade → Payment → Webhook → Subscription active
2. Test webhook events:
   - `checkout.session.completed`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`
3. Test RLS policies:
   - Verify users can't access other users' data
   - Test with multiple user accounts
4. Test credit system:
   - Deduct credits via RPC
   - Verify balance updates
5. Test edge cases:
   - Expired sessions
   - Failed payments
   - Cancelled subscriptions

**Deliverables:**
- All flows tested and working
- Webhook handling verified
- Security validated

---

### Milestone 9 - Polish & Production Prep

**Tasks:**
1. Add loading states and error handling
2. Improve UI/UX with better styling
3. Add toast notifications for actions
4. Implement rate limiting (if needed)
5. Add analytics (PostHog, Plausible, etc.)
6. Create API documentation
7. Write user documentation
8. Set up monitoring (Sentry, LogRocket)
9. Configure production environment variables
10. Set up CI/CD pipeline

**Deliverables:**
- Production-ready application
- Documentation complete
- Monitoring in place

---

### Milestone 10 - Deploy to Production

**Tasks:**
1. Deploy Next.js app to Vercel/Netlify:
   ```bash
   cd apps/web
   vercel
   ```
2. Update Supabase redirect URLs with production domain
3. Update Stripe webhook URLs with production endpoint
4. Switch Stripe from test to live mode
5. Test complete flow in production
6. Set up custom domain
7. Configure SSL certificates
8. Set up backups

**Deliverables:**
- Live production application
- Custom domain configured
- All services connected

---

## Getting Started (Development)

### Prerequisites
- Node.js 18+
- PNPM 8+
- Supabase account
- Stripe account

### Installation

1. **Install dependencies:**
   ```bash
   pnpm install
   ```

2. **Set up environment variables:**
   ```bash
   cp .env.example .env
   cp apps/web/.env.local.example apps/web/.env.local
   # Edit both files with your actual keys
   ```

3. **Run database migrations:**
   ```bash
   # After linking your Supabase project
   supabase db push
   ```

4. **Start development server:**
   ```bash
   pnpm dev:web
   ```

5. **Start Stripe webhook listener (separate terminal):**
   ```bash
   stripe listen --forward-to http://localhost:54321/functions/v1/stripe-webhook
   ```

Visit `http://localhost:3000`

## Desktop App Authentication

This system includes a complete OAuth-style authentication flow for desktop applications (Dayad Desktop).

### How It Works

1. Desktop app opens browser to `/auth/desktop`
2. User signs up or logs in
3. Browser redirects to `dayad://auth/callback` with access tokens
4. Desktop app receives tokens and authenticates

### Quick Start

See the complete guide and examples:
- **[DESKTOP-AUTH-GUIDE.md](DESKTOP-AUTH-GUIDE.md)** - Comprehensive implementation guide
- **[examples/desktop-auth-example.js](examples/desktop-auth-example.js)** - Complete Electron example
- **[examples/README.md](examples/README.md)** - Quick start and troubleshooting

### Web Endpoints

- `/auth/desktop` - Desktop sign-in page
- `/auth/desktop/signup` - Desktop sign-up page
- `/auth/desktop/callback` - OAuth callback handler

### Configuration

Add to your Supabase project settings:
- Redirect URL: `dayad://auth/callback`
- Already configured in `supabase/config.toml`

## Technology Stack

- **Frontend:** Next.js 15, React 19, TypeScript, Tailwind CSS
- **Backend:** Supabase (Auth, Database, Edge Functions)
- **Database:** PostgreSQL (via Supabase)
- **Payments:** Stripe (Checkout, Customer Portal, Webhooks)
- **Deployment:** Vercel (Next.js), Supabase (Backend)

## Key Features

- ✅ Email/password authentication
- ✅ OAuth providers (configurable)
- ✅ Session management with auto-refresh
- ✅ Row-level security
- ✅ Stripe subscription billing
- ✅ Customer portal for self-service
- ✅ Usage-based credits system
- ✅ Webhook handling for real-time updates
- ✅ TypeScript throughout
- ✅ Mobile-responsive UI
- ✅ **Desktop app authentication** - OAuth-style redirect flow for Dayad Desktop

## Security Best Practices

1. **Environment Variables:** Never commit `.env` files
2. **RLS:** All tables protected by Row-Level Security
3. **Service Keys:** Only used server-side in Edge Functions
4. **Webhooks:** Verified using Stripe signature
5. **Sessions:** Short-lived access tokens + refresh tokens
6. **HTTPS:** Always use HTTPS in production

## Support & Resources

- [Supabase Documentation](https://supabase.com/docs)
- [Stripe Documentation](https://stripe.com/docs)
- [Next.js Documentation](https://nextjs.org/docs)

## License

MIT

---

**Status:** Milestone 1 Complete ✅
**Next:** Milestone 2 - Supabase Setup & Configuration
