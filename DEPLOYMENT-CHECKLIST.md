# Deployment Checklist ✅

## 📍 Where Keys Are Created

### LiteLLM Key Creation Flow

```
User Login
  ↓
/auth/callback OR /auth/desktop/callback
  ↓
provisionLiteLLMKeyForUser(user) in apps/web/src/server/litellm.ts
  ↓
1. Check if key exists in api_keys table
2. If exists → return null (skip)
3. If not exists:
   ↓
   a. Get user balance from account_balance
   ↓
   b. Call mintLiteLLMKey(user, balance)
      ↓
      - POST to LiteLLM: https://litellm-production-e2c6.up.railway.app/key/generate
      - Body: { key_alias: user_id, max_budget: balance, metadata: {...} }
      - Returns: { key: "sk-..." }
   ↓
   c. Hash the key (SHA-256)
   ↓
   d. Store in profiles.litellm_key (plaintext for updates)
   ↓
   e. Store in api_keys table (hashed)
   ↓
   f. Return { key: "sk-...", key_prefix: "sk-......" }
```

**Key Creation Location:** `apps/web/src/server/litellm.ts` line 113
**LiteLLM Endpoint:** `POST /key/generate`
**LiteLLM Server:** `https://litellm-production-e2c6.up.railway.app`

---

## ✅ Environment Variables Status

### Local (.env) ✅

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://nrtoqnbedpzyfrkixnzo.supabase.co ✅
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci... ✅
SUPABASE_SERVICE_ROLE_KEY=eyJhbGci... ✅

# LiteLLM
LITELLM_API_BASE_URL=https://litellm-production-e2c6.up.railway.app ✅
LITELLM_ADMIN_KEY=sk-3fbd0a0c2ba51a1591c9eac98cd7de98 ✅

# Stripe
STRIPE_SECRET_KEY=sk_test_... ✅
STRIPE_WEBHOOK_SECRET=whsec_... ✅

# URLs
CHECKOUT_SUCCESS_URL=http://localhost:3000/dashboard ✅
CHECKOUT_CANCEL_URL=http://localhost:3000/billing ✅
DESKTOP_AUTH_REDIRECT_URL=dayad://auth/callback ✅
```

### Supabase Secrets (Edge Functions) ✅

```bash
✅ SUPABASE_URL
✅ SUPABASE_ANON_KEY
✅ SUPABASE_SERVICE_ROLE_KEY
✅ SUPABASE_DB_URL
✅ LITELLM_API_BASE_URL
✅ LITELLM_ADMIN_KEY
✅ STRIPE_SECRET_KEY
✅ STRIPE_WEBHOOK_SECRET
✅ CHECKOUT_SUCCESS_URL
✅ CHECKOUT_CANCEL_URL
```

**All secrets are set!** ✅

### Railway (Web App) - NEEDS SETUP ⚠️

When deploying to Railway, you need to set these environment variables:

```bash
# Required for Railway deployment
NEXT_PUBLIC_SUPABASE_URL=https://nrtoqnbedpzyfrkixnzo.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGci...
LITELLM_API_BASE_URL=https://litellm-production-e2c6.up.railway.app
LITELLM_ADMIN_KEY=sk-3fbd0a0c2ba51a1591c9eac98cd7de98
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
CHECKOUT_SUCCESS_URL=https://your-railway-app.railway.app/dashboard
CHECKOUT_CANCEL_URL=https://your-railway-app.railway.app/billing
```

---

## 🗄️ Database Status

### Migrations Applied ✅

```sql
✅ 0001_init_schema.sql - Initial schema
✅ 0002_rls_policies.sql - Row Level Security
✅ 0003_api_keys_and_usage.sql - API keys table
✅ 0004_api_keys_rls.sql - API keys RLS
✅ 0005_convert_to_dollar_balance.sql - Dollar balance system
✅ 0006_add_litellm_key_to_profile.sql - litellm_key column
✅ 0007_enforce_one_litellm_key_per_user.sql - Unique constraint
```

### Database Schema ✅

```sql
-- profiles table
✅ litellm_key column exists (stores plaintext sk-... token)

-- api_keys table
✅ Unique constraint on (user_id, name)
✅ Enforces one LiteLLM key per user

-- account_balance table
✅ balance_usd column (source of truth)
```

---

## 🔧 Edge Functions Deployed

### Deployed Functions ✅

```bash
✅ stripe-webhook - Handles Stripe payments, syncs LiteLLM budget
✅ litellm-usage - Logs LiteLLM usage (callback from LiteLLM)
```

### Verify Deployment

```bash
# Check stripe-webhook
curl https://nrtoqnbedpzyfrkixnzo.supabase.co/functions/v1/stripe-webhook

# Check litellm-usage
curl https://nrtoqnbedpzyfrkixnzo.supabase.co/functions/v1/litellm-usage
```

---

## 🔑 LiteLLM Configuration

### LiteLLM Server ✅

```
URL: https://litellm-production-e2c6.up.railway.app
Master Key: sk-3fbd0a0c2ba51a1591c9eac98cd7de98
Status: Running on Railway ✅
```

### LiteLLM Endpoints Used

```
POST /key/generate - Create virtual keys
POST /key/update - Update key budgets
POST /key/delete - Delete keys
GET /key/info - Get key info
```

### Test LiteLLM Connection

```bash
# Health check
curl https://litellm-production-e2c6.up.railway.app/health

# Test key generation (requires master key)
curl -X POST "https://litellm-production-e2c6.up.railway.app/key/generate" \
  -H "Authorization: Bearer sk-3fbd0a0c2ba51a1591c9eac98cd7de98" \
  -H "Content-Type: application/json" \
  -d '{
    "key_alias": "test-user",
    "max_budget": 10.0,
    "budget_duration": null
  }'
```

---

## 📋 Pre-Deployment Checklist

### Code Changes ✅

- [x] Auto-provision keys on web login (`/auth/callback`)
- [x] Auto-provision keys on desktop auth (`/auth/desktop/callback`)
- [x] Desktop callback returns existing keys
- [x] Centralized budget sync (`syncLiteLLMBudget`)
- [x] Store LiteLLM tokens in `profiles.litellm_key`
- [x] Unique constraint on `(user_id, name)`

### Database ✅

- [x] All migrations applied
- [x] `litellm_key` column exists
- [x] Unique constraint enforced
- [x] RLS policies configured

### Secrets ✅

- [x] Local `.env` configured
- [x] Supabase secrets set
- [ ] Railway environment variables (set during deployment)

### Edge Functions ✅

- [x] `stripe-webhook` deployed
- [x] `litellm-usage` deployed
- [x] Secrets configured

### External Services ✅

- [x] LiteLLM running on Railway
- [x] LiteLLM master key working
- [x] Stripe webhook configured
- [x] Supabase project active

---

## 🚀 Deployment Steps

### 1. Deploy Web App to Railway

```bash
# Option A: Using Railway CLI
cd /Users/mela/middle_auth
railway up

# Option B: Using deployment script
./scripts/deploy-railway.sh
```

### 2. Set Railway Environment Variables

In Railway dashboard, set:

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
LITELLM_API_BASE_URL
LITELLM_ADMIN_KEY
STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET
CHECKOUT_SUCCESS_URL (use Railway URL)
CHECKOUT_CANCEL_URL (use Railway URL)
```

### 3. Generate Railway Domain

```bash
railway domain
# Or use the script
./scripts/generate-railway-domain.sh
```

### 4. Update Stripe Webhook URL

In Stripe Dashboard:
1. Go to Webhooks
2. Update webhook URL to:
   ```
   https://nrtoqnbedpzyfrkixnzo.supabase.co/functions/v1/stripe-webhook
   ```
3. Ensure events are enabled:
   - `checkout.session.completed`
   - `payment_intent.succeeded`

### 5. Test Complete Flow

```bash
# 1. Sign up new user
# 2. Check database for LiteLLM key
# 3. Add balance via Stripe
# 4. Verify budget synced
# 5. Test desktop auth
```

---

## 🧪 Testing Checklist

### Test 1: New User Signup ✅

```sql
-- After signup, check:
SELECT 
  p.user_id,
  p.email,
  p.litellm_key IS NOT NULL as has_key,
  ab.balance_usd,
  ak.name,
  ak.key_prefix
FROM profiles p
JOIN account_balance ab ON p.user_id = ab.user_id
LEFT JOIN api_keys ak ON p.user_id = ak.user_id
WHERE p.email = 'test@example.com';

-- Expected:
-- has_key = true
-- balance_usd = 10.00
-- name = 'LiteLLM Virtual Key'
```

### Test 2: Balance Top-Up ✅

```bash
# 1. Add $20 via Stripe
# 2. Check Supabase balance = $30
# 3. Check LiteLLM budget = $30

curl -X GET "https://litellm-production-e2c6.up.railway.app/key/info?key=sk-..." \
  -H "Authorization: Bearer sk-3fbd0a0c2ba51a1591c9eac98cd7de98"
```

### Test 3: Desktop Auth ✅

```bash
# 1. Desktop app initiates auth
# 2. User signs in
# 3. Desktop receives callback with litellm_key
# 4. Verify key works for AI requests
```

---

## 📊 Summary

### ✅ Ready for Deployment

- [x] Code complete and tested
- [x] Database migrations applied
- [x] Secrets configured (local + Supabase)
- [x] Edge functions deployed
- [x] LiteLLM server running
- [x] Auto-provision on login implemented
- [x] Budget sync working
- [x] One key per user enforced

### ⚠️ Needs Action

- [ ] Deploy web app to Railway
- [ ] Set Railway environment variables
- [ ] Generate Railway domain
- [ ] Update Stripe webhook URL (if needed)
- [ ] Test complete flow end-to-end

### 🎯 Next Command

```bash
# Deploy to Railway
cd /Users/mela/middle_auth
railway up
```

---

## 🔗 Important URLs

- **Supabase Dashboard**: https://supabase.com/dashboard/project/nrtoqnbedpzyfrkixnzo
- **LiteLLM Server**: https://litellm-production-e2c6.up.railway.app
- **Stripe Dashboard**: https://dashboard.stripe.com
- **Railway Dashboard**: https://railway.app

---

## 📚 Documentation

- `LITELLM-BUDGET-FINAL-IMPLEMENTATION.md` - Budget system architecture
- `AUTO-PROVISION-LITELLM-KEYS.md` - Auto-provision implementation
- `DEPLOYMENT-COMPLETE-GUIDE.md` - Full deployment guide
- `RAILWAY-DEPLOYMENT.md` - Railway-specific guide

---

**Everything is ready for production deployment!** 🚀

