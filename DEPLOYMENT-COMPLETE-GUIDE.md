# Complete Deployment Guide - MiddleAuth + LiteLLM

## 🎯 Overview

This guide will help you deploy the complete MiddleAuth + LiteLLM system to production.

**What you're deploying:**
1. **MiddleAuth Web App** (Next.js) → Railway
2. **LiteLLM Gateway** (Docker) → Railway
3. **Supabase Edge Functions** → Supabase Cloud ✅ (Already deployed!)

---

## 📊 Current Status

### ✅ Already Deployed
- [x] Supabase database and auth
- [x] Supabase edge functions (including `litellm-usage`)
- [x] Database migrations
- [x] RLS policies

### ⏳ Ready to Deploy
- [ ] MiddleAuth web app
- [ ] LiteLLM gateway

---

## 🚀 Deployment Order

Deploy in this order for best results:

1. **MiddleAuth Web App** (15 minutes)
2. **LiteLLM Gateway** (15 minutes)
3. **Update configurations** (5 minutes)
4. **Test integration** (10 minutes)

**Total time: ~45 minutes**

---

## Part 1: Deploy MiddleAuth Web App

### Quick Deploy

```bash
# Navigate to project
cd /Users/mela/middle_auth

# Run deployment script
./scripts/deploy-railway.sh

# Choose option 1 (new project) or 2 (existing project)
```

### Manual Deploy

```bash
# Login to Railway
railway login

# Initialize project
railway init

# Deploy
railway up

# Generate domain
railway domain

# Set environment variables
cp .env.example .env
# Edit .env with your values
railway variables set --from-file .env
```

### Environment Variables for MiddleAuth

```env
# Supabase (already configured)
NEXT_PUBLIC_SUPABASE_URL=https://nrtoqnbedpzyfrkixnzo.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Stripe
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx
NEXT_PUBLIC_STRIPE_PRICE_ID_MONTHLY=price_xxx
NEXT_PUBLIC_STRIPE_PRICE_ID_YEARLY=price_xxx

# Application URLs (update after deployment)
CHECKOUT_SUCCESS_URL=https://your-app.railway.app/dashboard
CHECKOUT_CANCEL_URL=https://your-app.railway.app/billing
DESKTOP_AUTH_REDIRECT_URL=dayad://auth/callback

# LiteLLM (set after deploying LiteLLM)
LITELLM_API_BASE_URL=https://litellm-xxx.railway.app
LITELLM_ADMIN_KEY=your-litellm-master-key
```

### Post-Deployment Tasks

1. **Copy your Railway URL**
   ```
   https://middle-auth-production-xxxx.up.railway.app
   ```

2. **Update Stripe webhook**
   - Go to https://dashboard.stripe.com/webhooks
   - Update URL to: `https://your-railway-url.app/api/webhooks/stripe`

3. **Update application URLs**
   ```bash
   railway variables set CHECKOUT_SUCCESS_URL=https://your-railway-url.app/dashboard
   railway variables set CHECKOUT_CANCEL_URL=https://your-railway-url.app/billing
   railway up
   ```

4. **Test MiddleAuth**
   - Visit your Railway URL
   - Sign up for an account
   - Verify email works
   - Check dashboard loads

**See full guide**: `RAILWAY-DEPLOYMENT.md`

---

## Part 2: Deploy LiteLLM Gateway

### Create LiteLLM Railway Service

**Option 1: Railway Dashboard**
1. Go to your Railway project
2. Click **"New Service"**
3. Select **"Docker Image"**
4. Image: `ghcr.io/berriai/litellm:main-latest`
5. Click **"Deploy"**

**Option 2: Railway CLI**
```bash
# In the same Railway project
railway service create litellm
railway service use litellm
```

### Configure LiteLLM

1. **Upload config file**
   - Copy `railway-litellm.config.yaml` to Railway
   - Or use Railway's file upload feature

2. **Set environment variables**
   ```env
   # LiteLLM Master Key (generate secure random string)
   LITELLM_MASTER_KEY=sk-litellm-master-CHANGE-THIS-SECURE-RANDOM
   
   # Supabase Configuration
   SUPABASE_URL=https://nrtoqnbedpzyfrkixnzo.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   
   # AI Provider Keys
   GOOGLE_API_KEY=your-google-api-key
   OPENAI_API_KEY=sk-your-openai-key  # optional
   ANTHROPIC_API_KEY=sk-ant-your-anthropic-key  # optional
   ```

3. **Set start command**
   ```bash
   litellm --port 4000 --config /app/config.yaml
   ```

4. **Generate domain**
   - Railway → Settings → Networking → Generate Domain
   - Copy URL: `https://litellm-production-xxxx.up.railway.app`

### Update MiddleAuth with LiteLLM URL

```bash
# Switch back to MiddleAuth service
railway service use web  # or your service name

# Set LiteLLM variables
railway variables set LITELLM_API_BASE_URL=https://litellm-xxx.railway.app
railway variables set LITELLM_ADMIN_KEY=sk-litellm-master-SAME-AS-ABOVE

# Redeploy
railway up
```

**See full guide**: `LITELLM-SETUP.md`

---

## Part 3: Test Integration

### 1. Test LiteLLM Health

```bash
curl https://litellm-xxx.railway.app/health
```

Expected: `{"status": "healthy"}`

### 2. Test Key Provisioning

1. Login to MiddleAuth: `https://your-app.railway.app`
2. Go to API Keys page
3. Click "Generate New Key"
4. Verify key is created

### 3. Test AI Request

```bash
curl -X POST https://litellm-xxx.railway.app/v1/chat/completions \
  -H "Authorization: Bearer your-litellm-virtual-key" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "AppLayer",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'
```

### 4. Verify Callback

```bash
# Check Supabase edge function logs
supabase functions logs litellm-usage --follow

# Check database
# Go to Supabase Dashboard → Table Editor
# Check: usage_logs, account_balance, credit_transactions
```

### 5. Test Billing Flow

1. Go to `/billing` on your MiddleAuth app
2. Click "Subscribe"
3. Complete Stripe checkout (use test card: 4242 4242 4242 4242)
4. Verify credits are added to account

---

## 📋 Complete Deployment Checklist

### Supabase
- [x] Database configured
- [x] Migrations applied
- [x] RLS policies active
- [x] Edge functions deployed
- [x] `litellm-usage` callback deployed

### MiddleAuth Web App
- [ ] Deployed to Railway
- [ ] Environment variables set
- [ ] Public domain generated
- [ ] Stripe webhook updated
- [ ] Application URLs updated
- [ ] Homepage accessible
- [ ] Authentication works
- [ ] Dashboard loads
- [ ] Billing flow works

### LiteLLM Gateway
- [ ] Deployed to Railway
- [ ] Environment variables set
- [ ] Config file uploaded
- [ ] Public domain generated
- [ ] Health check passes
- [ ] Can access `/health` endpoint

### Integration
- [ ] MiddleAuth can provision LiteLLM keys
- [ ] LiteLLM accepts virtual keys
- [ ] AI requests work
- [ ] Callbacks reach Supabase
- [ ] Usage is logged to database
- [ ] Balance is deducted
- [ ] Transactions are created
- [ ] Desktop auth works (optional)

---

## 🔍 Monitoring

### View Logs

**MiddleAuth:**
```bash
railway service use web
railway logs --follow
```

**LiteLLM:**
```bash
railway service use litellm
railway logs --follow
```

**Supabase Edge Functions:**
```bash
supabase functions logs litellm-usage --follow
```

### Check Database

```sql
-- Recent usage logs
SELECT * FROM usage_logs ORDER BY created_at DESC LIMIT 10;

-- Account balances
SELECT user_id, balance_usd FROM account_balance;

-- Recent transactions
SELECT * FROM credit_transactions ORDER BY created_at DESC LIMIT 10;

-- API keys
SELECT id, user_id, name, last_used_at FROM api_keys;
```

---

## 🐛 Troubleshooting

### MiddleAuth Issues

**Build fails:**
```bash
railway up --force
```

**Environment variables not working:**
```bash
railway variables
railway variables set --from-file .env
```

**Stripe webhook not working:**
1. Check webhook URL in Stripe Dashboard
2. Verify webhook secret is correct
3. Check logs: `railway logs --follow`

### LiteLLM Issues

**Health check fails:**
- Check environment variables are set
- Verify config file is uploaded
- Check logs: `railway logs --follow`

**Callback not working:**
- Verify `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are set
- Check edge function logs: `supabase functions logs litellm-usage`
- Test callback directly with curl

**AI requests fail:**
- Verify AI provider API keys are set
- Check model names in config
- Check logs for errors

---

## 💰 Cost Estimate

### Railway
- **MiddleAuth**: ~$8-13/month (Hobby plan + usage)
- **LiteLLM**: ~$8-13/month (Hobby plan + usage)
- **Total Railway**: ~$16-26/month

### Supabase
- **Free tier**: Up to 500MB database, 2GB bandwidth
- **Pro tier**: $25/month (if needed)

### Stripe
- **No monthly fee**
- 2.9% + $0.30 per transaction

### AI Providers
- **Google Gemini**: Pay per use (~$0.001-0.01 per request)
- **OpenAI**: Pay per use (varies by model)

**Total estimated cost: ~$20-50/month** (depending on usage)

---

## 📚 Documentation Reference

- **Quick Deploy**: `QUICK-DEPLOY-RAILWAY.md`
- **Full Railway Guide**: `RAILWAY-DEPLOYMENT.md`
- **LiteLLM Setup**: `LITELLM-SETUP.md`
- **Callback Deployment**: `LITELLM-CALLBACK-DEPLOYMENT.md`
- **Architecture**: `ARCHITECTURE-OVERVIEW.md`
- **Integration Checklist**: `INTEGRATION-CHECKLIST.md`
- **Desktop Auth**: `DESKTOP-AUTH-GUIDE.md`

---

## ✅ Success Criteria

Your deployment is successful when:

1. ✅ MiddleAuth web app is accessible
2. ✅ Users can sign up and log in
3. ✅ Stripe checkout works
4. ✅ Credits are added after payment
5. ✅ Users can generate API keys
6. ✅ LiteLLM accepts virtual keys
7. ✅ AI requests return responses
8. ✅ Usage is logged to database
9. ✅ Balance is deducted automatically
10. ✅ Desktop auth works (if applicable)

---

## 🎉 You're Done!

Congratulations! You've deployed a complete authentication and AI gateway system!

**Your architecture:**
- ✅ MiddleAuth handles auth, billing, and user management
- ✅ LiteLLM handles AI requests and usage tracking
- ✅ Supabase handles database and edge functions
- ✅ Stripe handles payments
- ✅ Everything works together seamlessly!

**Next steps:**
- Monitor usage and costs
- Add more AI models to LiteLLM
- Customize the UI/UX
- Add more features
- Scale as needed

**Happy building!** 🚀

