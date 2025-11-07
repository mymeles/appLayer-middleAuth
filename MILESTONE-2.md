# Milestone 2 - Supabase Setup & Configuration

## Overview

This milestone sets up your Supabase backend with authentication and database.

**Estimated Time:** 15-20 minutes

---

## ✅ What I've Automated for You

I've created the following to make setup easier:

### 1. Configuration Files
- ✅ `supabase/config.toml` - Supabase configuration
- ✅ `supabase/migrations/0001_init_schema.sql` - Database schema
- ✅ `supabase/migrations/0002_rls_policies.sql` - Security policies

### 2. Helper Scripts
- ✅ `scripts/setup-env.sh` - Sets up environment files
- ✅ `scripts/link-supabase.sh` - Links to your Supabase project
- ✅ `scripts/run-migrations.sh` - Runs database migrations
- ✅ `scripts/verify-setup.sh` - Verifies everything is set up correctly

All scripts are ready to run and will guide you through the process!

---

## 🔧 What You Need to Do

Follow these steps in order:

### Step 1: Install Dependencies

```bash
cd /Users/mela/middle_auth
pnpm install
```

This installs all Node.js packages for the project.

**Expected Output:**
```
Progress: resolved XXX, reused XXX, downloaded 0, added XXX
```

---

### Step 2: Install Supabase CLI

Choose one method:

**Option A: Using NPM (recommended)**
```bash
npm install -g supabase
```

**Option B: Using Homebrew (Mac)**
```bash
brew install supabase/tap/supabase
```

**Verify installation:**
```bash
supabase --version
```

**Expected Output:**
```
supabase version 1.x.x
```

---

### Step 3: Create Supabase Project

**⚠️ This requires manual steps in your browser**

1. Go to https://app.supabase.com
2. Click "New Project"
3. Fill in:
   - **Name:** middle-auth (or your preferred name)
   - **Database Password:** (save this - you'll need it!)
   - **Region:** Choose closest to you
   - **Pricing Plan:** Free
4. Click "Create new project"
5. **Wait ~2 minutes** for the project to be ready ☕

---

### Step 4: Get Your API Credentials

Once your project is ready:

1. Go to **Project Settings** (gear icon in sidebar)
2. Click **API** in the left menu
3. You'll see:

   **Project URL:**
   ```
   https://abcdefghijklmnop.supabase.co
   ```

   **anon public key:**
   ```
   eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.ey...
   ```

   **service_role key:** (click "Reveal" button)
   ```
   eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.ey...
   ```

**⚠️ Keep these safe! Don't commit them to Git.**

---

### Step 5: Set Up Environment Variables

Run my automated script:

```bash
./scripts/setup-env.sh
```

This creates `.env` and `apps/web/.env.local` from the templates.

**Then, manually edit these files:**

**Edit `.env`:**
```bash
nano .env  # or use your preferred editor
```

Update with your credentials:
```bash
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Leave these as-is for now (we'll do Stripe in Milestone 3)
STRIPE_SECRET_KEY=sk_test_your-stripe-secret-key
STRIPE_WEBHOOK_SECRET=whsec_your-webhook-secret
CHECKOUT_SUCCESS_URL=http://localhost:3000/billing/success
CHECKOUT_CANCEL_URL=http://localhost:3000/billing/cancel
```

**Edit `apps/web/.env.local`:**
```bash
nano apps/web/.env.local
```

Update:
```bash
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

### Step 6: Login to Supabase CLI

```bash
supabase login
```

This opens your browser for authentication.

**Expected Output:**
```
Opening browser...
You are now logged in
```

---

### Step 7: Link Your Project

Run my automated script:

```bash
./scripts/link-supabase.sh
```

It will ask for your **Project Reference ID**.

**Where to find it:**
1. Go to https://app.supabase.com/project/_/settings/general
2. Look for "Reference ID"
3. It looks like: `abcdefghijklmnop` (16 characters)

**Enter it when prompted:**
```
Enter your Supabase Project Reference ID: abcdefghijklmnop
```

**Expected Output:**
```
✓ Successfully linked to Supabase project
```

---

### Step 8: Run Database Migrations

Run my automated script:

```bash
./scripts/run-migrations.sh
```

This will:
1. Show you what migrations will run
2. Ask for confirmation
3. Create all database tables
4. Apply Row-Level Security
5. Create RPC functions

**Expected Output:**
```
✓ Migrations completed successfully!

Created tables:
  • profiles
  • subscriptions
  • usage_credits

Created RPC functions:
  • deduct_credits(amount)
  • add_credits(amount)
  • has_active_subscription()

Applied Row-Level Security policies
```

---

### Step 9: Configure Authentication

**⚠️ Manual steps in Supabase Dashboard**

1. Go to https://app.supabase.com/project/_/auth/providers
2. **Email Auth** should already be enabled ✓

**Configure Email Settings:**
1. Click **Email** provider
2. Enable: ✅ **Enable Email provider**
3. Enable: ✅ **Confirm email**
4. Click **Save**

**Set Redirect URLs:**
1. Go to **Authentication** → **URL Configuration**
2. **Site URL:** `http://localhost:3000`
3. **Redirect URLs:** Add these:
   ```
   http://localhost:3000
   http://localhost:3000/auth/callback
   http://localhost:3000/dashboard
   ```
4. Click **Save**

**Optional - Enable OAuth Providers:**

If you want Google/GitHub login:

1. Click on **Google** or **GitHub**
2. Get credentials from:
   - Google: https://console.cloud.google.com
   - GitHub: https://github.com/settings/developers
3. Enter **Client ID** and **Client Secret**
4. Click **Save**

---

### Step 10: Verify Setup

Run my verification script:

```bash
./scripts/verify-setup.sh
```

This checks:
- ✅ Environment files exist
- ✅ Supabase CLI installed
- ✅ Node.js & PNPM installed
- ✅ Dependencies installed
- ✅ Logged in to Supabase
- ✅ Project linked

**Expected Output:**
```
✓ All checks passed
```

---

### Step 11: Verify in Supabase Dashboard

**Manual verification in browser:**

1. Go to https://app.supabase.com/project/_/database/tables

You should see 3 tables:
- ✅ `profiles`
- ✅ `subscriptions`
- ✅ `usage_credits`

2. Go to **Database** → **Policies**

You should see RLS policies for each table.

3. Go to **Database** → **Functions**

You should see 3 RPC functions:
- ✅ `deduct_credits`
- ✅ `add_credits`
- ✅ `has_active_subscription`

---

### Step 12: Test the Application

Start the development server:

```bash
pnpm dev:web
```

**Expected Output:**
```
> web@0.1.0 dev
> next dev

  ▲ Next.js 15.0.0
  - Local:        http://localhost:3000

✓ Ready in 2.5s
```

**Visit:** http://localhost:3000

You should see the welcome page!

---

## ✅ Milestone 2 Checklist

Check off each item as you complete it:

- [ ] Dependencies installed (`pnpm install`)
- [ ] Supabase CLI installed
- [ ] Supabase project created
- [ ] API credentials obtained
- [ ] Environment variables configured
- [ ] Logged in to Supabase CLI
- [ ] Project linked
- [ ] Migrations run successfully
- [ ] Email auth configured
- [ ] Redirect URLs set
- [ ] Tables verified in dashboard
- [ ] RLS policies verified
- [ ] RPC functions verified
- [ ] Dev server runs successfully

---

## 🎯 What's Working Now

After completing this milestone:

✅ Supabase project created
✅ Database schema deployed
✅ Row-Level Security active
✅ Authentication configured
✅ Development environment ready

---

## ⚠️ Troubleshooting

### "Command not found: supabase"

**Solution:**
```bash
npm install -g supabase
# or
brew install supabase/tap/supabase
```

### "Project not linked"

**Solution:**
```bash
./scripts/link-supabase.sh
```

### "Migration failed"

**Solution:**
1. Check your internet connection
2. Verify you're logged in: `supabase login`
3. Verify project is linked: `supabase status`
4. Try again: `./scripts/run-migrations.sh`

### Can't find Project Reference ID

**Solution:**
1. Go to https://app.supabase.com
2. Click on your project
3. Go to Settings → General
4. Look for "Reference ID"

### Environment variables not working

**Solution:**
1. Make sure you saved the files after editing
2. Restart the dev server
3. Check for typos in the URLs/keys

---

## 📚 What We Set Up

### Database Tables

**profiles:**
- Stores user profile data
- Auto-created on signup
- Fields: user_id, display_name, plan

**subscriptions:**
- Stores Stripe subscription data
- Updated via webhooks
- Fields: stripe_customer_id, status, current_period_end

**usage_credits:**
- Stores usage credits for metered billing
- Users start with 100 free credits
- Fields: user_id, credits

### Security

- **Row-Level Security (RLS):** Users can only see their own data
- **RPC Functions:** Safe credit management
- **Service Role:** Only used server-side in Edge Functions

---

## 🚀 Next Steps

**Milestone 2 Complete!** 🎉

Continue to:
- **Milestone 3:** Stripe Setup (optional for now)
- **Milestone 5:** Build Login UI (can skip Stripe and do this first)

Choose your path:
1. **Want billing first?** → Do Milestone 3 (Stripe)
2. **Want to build features?** → Skip to Milestone 5 (Authentication UI)

---

## Summary: What I Did vs What You Did

### ✅ What I Automated
- Created database schema
- Created RLS policies
- Created helper scripts
- Set up configuration files
- Created verification tools

### 🔧 What You Did
- Created Supabase account
- Created project
- Got API credentials
- Configured environment variables
- Ran automated scripts
- Verified setup

**Great job! Your backend is ready!** 🎉
