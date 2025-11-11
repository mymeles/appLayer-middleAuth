# Milestone 2 - Quick Start Guide

## What I Built vs What You Do

### ✅ What I Automated (Done for You)

| Item | Location | Status |
|------|----------|--------|
| Database schema | `supabase/migrations/0001_init_schema.sql` | ✅ Ready |
| Security policies | `supabase/migrations/0002_rls_policies.sql` | ✅ Ready |
| Environment setup script | `scripts/setup-env.sh` | ✅ Ready |
| Project linking script | `scripts/link-supabase.sh` | ✅ Ready |
| Migration runner | `scripts/run-migrations.sh` | ✅ Ready |
| Verification script | `scripts/verify-setup.sh` | ✅ Ready |
| Supabase config | `supabase/config.toml` | ✅ Ready |

### 🔧 What You Need to Do (Manual Steps)

| Step | What | Where | Time |
|------|------|-------|------|
| 1 | Install dependencies | Terminal: `npm install` | 2 min |
| 2 | Install Supabase CLI | Terminal: `npm install -g supabase` | 1 min |
| 3 | Create Supabase project | Browser: https://app.supabase.com | 5 min |
| 4 | Get API credentials | Supabase Dashboard → Settings → API | 1 min |
| 5 | Run env setup | Terminal: `./scripts/setup-env.sh` | 1 min |
| 6 | Edit .env files | Editor: Update URLs & keys | 2 min |
| 7 | Login to Supabase | Terminal: `supabase login` | 1 min |
| 8 | Link project | Terminal: `./scripts/link-supabase.sh` | 1 min |
| 9 | Run migrations | Terminal: `./scripts/run-migrations.sh` | 1 min |
| 10 | Configure auth | Supabase Dashboard → Authentication | 2 min |
| 11 | Verify setup | Terminal: `./scripts/verify-setup.sh` | 1 min |

**Total estimated time: 15-20 minutes**

---

## Command Reference

### One-Time Setup
```bash
# 1. Install dependencies
npm install

# 2. Install Supabase CLI
npm install -g supabase

# 3. Setup environment files (automated)
./scripts/setup-env.sh

# 4. Edit .env and apps/web/.env.local with your credentials
# (Use your preferred editor)

# 5. Login to Supabase
supabase login

# 6. Link to your project (automated)
./scripts/link-supabase.sh

# 7. Run migrations (automated)
./scripts/run-migrations.sh

# 8. Verify everything (automated)
./scripts/verify-setup.sh
```

### Daily Development
```bash
# Start dev server
npm run dev:web

# View logs
supabase status

# Reset database (if needed)
./scripts/run-migrations.sh
```

---

## What Gets Created

### In Supabase Dashboard

**Tables** (Database → Tables):
- `profiles` - User profiles
- `subscriptions` - Stripe subscriptions
- `usage_credits` - Usage tracking

**Policies** (Database → Policies):
- RLS policies for all 3 tables
- User-scoped access only

**Functions** (Database → Functions):
- `deduct_credits(amount)` - Subtract credits
- `add_credits(amount)` - Add credits
- `has_active_subscription()` - Check subscription status

**Authentication** (Authentication → Providers):
- Email/Password enabled
- OAuth ready (optional)

---

## Manual Steps Detail

### Step 3: Create Supabase Project
1. Go to https://app.supabase.com
2. Click "New Project"
3. Enter:
   - Name: `middle-auth`
   - Password: [Create strong password]
   - Region: [Select closest]
4. Click "Create"
5. Wait ~2 minutes

### Step 4: Get API Credentials
1. Open your project
2. Click ⚙️ Settings (bottom left)
3. Click "API"
4. Copy these 3 values:
   - Project URL
   - anon public key
   - service_role key (click "Reveal")

### Step 6: Edit Environment Files

**File: `.env`**
```bash
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co  # ← Paste here
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbG...             # ← Paste here
SUPABASE_SERVICE_ROLE_KEY=eyJhbG...                 # ← Paste here
```

**File: `apps/web/.env.local`**
```bash
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co  # ← Paste here
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbG...             # ← Paste here
```

### Step 8: Link Project
When running `./scripts/link-supabase.sh`, you'll need your **Project Reference ID**.

**Find it:**
1. Supabase Dashboard
2. Settings → General
3. Look for "Reference ID"
4. Copy the 16-character code: `abcdefghijklmnop`

### Step 10: Configure Auth
1. Go to Authentication → Providers
2. Verify "Email" is enabled
3. Go to Authentication → URL Configuration
4. Set:
   - Site URL: `http://localhost:3000`
   - Redirect URLs:
     - `http://localhost:3000`
     - `http://localhost:3000/auth/callback`
     - `http://localhost:3000/dashboard`

---

## Verification Checklist

After running `./scripts/verify-setup.sh`, you should see:

```
✓ .env exists
✓ apps/web/.env.local exists
✓ Supabase CLI installed
✓ Node.js installed
✓ PNPM installed
✓ Root dependencies installed
✓ Web app dependencies installed
✓ .env appears configured
✓ Logged in to Supabase
✓ Project linked
```

**In Supabase Dashboard:**
- ✓ 3 tables created
- ✓ RLS policies active
- ✓ 3 RPC functions exist

**In Terminal:**
```bash
npm run dev:web
# Should start without errors
```

---

## If Something Goes Wrong

### Scripts won't run
```bash
# Make executable
chmod +x scripts/*.sh
```

### Supabase CLI errors
```bash
# Reinstall
npm uninstall -g supabase
npm install -g supabase

# Re-login
supabase login
```

### Migration fails
```bash
# Check if linked
supabase status

# Re-link if needed
./scripts/link-supabase.sh

# Try again
./scripts/run-migrations.sh
```

### Can't find credentials
1. Go to: https://app.supabase.com
2. Click your project
3. Settings → API
4. Copy all 3 values

---

## Success Criteria

You're done with Milestone 2 when:

1. ✅ `npm run dev:web` starts without errors
2. ✅ http://localhost:3000 loads
3. ✅ Supabase Dashboard shows 3 tables
4. ✅ `./scripts/verify-setup.sh` passes all checks

**Ready for Milestone 3!** 🚀
