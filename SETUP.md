# Quick Setup Guide

## ✅ Milestone 1 Complete!

The project scaffolding is ready. Here's what has been set up:

### Created Files & Folders

```
middle_auth/
├── apps/web/                   ✅ Next.js 15 app
├── supabase/
│   ├── migrations/            ✅ Database schema + RLS policies
│   └── functions/             ✅ 3 Edge Functions (stubs ready)
├── .env.example               ✅ Environment template
└── README.md                  ✅ Full documentation
```

## Next Steps (Milestone 2)

### 1. Install Dependencies

```bash
cd /Users/mela/middle_auth
npm install
```

### 2. Set Up Supabase

1. Go to https://supabase.com and create a new project
2. Wait for project to be ready (~2 minutes)
3. Get your credentials:
   - Go to Project Settings → API
   - Copy **Project URL**
   - Copy **anon public** key
   - Copy **service_role** key (keep secret!)

### 3. Configure Environment Variables

```bash
# Copy the example files
cp .env.example .env
cp apps/web/.env.local.example apps/web/.env.local

# Edit .env with your Supabase credentials
# Edit apps/web/.env.local with public Supabase credentials
```

### 4. Run Database Migrations

```bash
# Install Supabase CLI
npm install -g supabase

# Initialize Supabase in project
supabase init

# Link to your project
supabase link --project-ref your-project-ref

# Push migrations to database
supabase db push
```

This will create:
- `profiles` table
- `subscriptions` table
- `usage_credits` table
- RLS policies
- RPC functions (deduct_credits, add_credits, has_active_subscription)
- Auto-trigger for new user setup

### 5. Verify Database Setup

Go to your Supabase dashboard:
- **Database → Tables** - You should see 3 tables
- **Database → Policies** - You should see RLS policies
- **Database → Functions** - You should see 3 RPC functions

### 6. Set Up Stripe (Optional for now)

You can skip this until Milestone 3, but if you want to set it up now:

1. Go to https://stripe.com and create account
2. Get test API keys from Developers → API Keys
3. Add to `.env`:
   ```
   STRIPE_SECRET_KEY=sk_test_...
   STRIPE_WEBHOOK_SECRET=whsec_...
   ```

### 7. Start Development Server

```bash
cd /Users/mela/middle_auth
npm run dev:web
```

Visit http://localhost:3000

You should see a welcome page with "Sign In" and "Dashboard" buttons (they won't work yet - that's Milestone 5).

## What's Working Now

- ✅ Project structure
- ✅ Next.js app runs
- ✅ Database schema ready
- ✅ Edge Functions written (not deployed yet)
- ✅ TypeScript configured
- ✅ Tailwind CSS ready

## What's NOT Working Yet

- ❌ Login/signup pages (Milestone 5)
- ❌ Dashboard (Milestone 6)
- ❌ Billing integration (Milestone 7)
- ❌ Edge Functions deployed (Milestone 4)

## Helpful Commands

```bash
# Install dependencies
npm install

# Start dev server
npm run dev:web

# Build for production
npm run build:web

# Run linter
npm run lint

# Supabase commands
supabase status
supabase db push
supabase db reset
supabase functions deploy create-checkout
```

## Troubleshooting

### "Module not found" errors
```bash
rm -rf node_modules apps/web/node_modules
npm install
```

### Database migration errors
```bash
# Reset database (⚠️ deletes all data)
supabase db reset

# Or manually run SQL in Supabase dashboard
# Copy contents of supabase/migrations/*.sql
```

### Next.js won't start
```bash
cd apps/web
rm -rf .next
npm run dev
```

## Resources

- **README.md** - Full implementation roadmap (10 milestones)
- **Supabase Docs** - https://supabase.com/docs
- **Stripe Docs** - https://stripe.com/docs
- **Next.js Docs** - https://nextjs.org/docs

## Current Status

**Milestone 1:** ✅ COMPLETE
**Milestone 2:** 🔄 Next up - Supabase setup

Ready to proceed with Milestone 2!
