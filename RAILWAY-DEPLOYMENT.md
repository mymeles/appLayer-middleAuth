# Railway Deployment Guide - MiddleAuth Web App

## 🚀 Deploy MiddleAuth to Railway

This guide will help you deploy the MiddleAuth Next.js web application to Railway.

---

## 📋 Prerequisites

- [x] Railway account (sign up at https://railway.app)
- [x] GitHub repository with your code (or use Railway CLI)
- [x] Supabase project configured
- [x] Stripe account configured
- [x] Environment variables ready

---

## 🎯 Deployment Options

### Option 1: Deploy from GitHub (Recommended)

**Step 1: Push to GitHub**
```bash
cd /Users/mela/middle_auth

# Initialize git if not already done
git init
git add .
git commit -m "Ready for Railway deployment"

# Add remote and push
git remote add origin https://github.com/yourusername/middle-auth.git
git push -u origin main
```

**Step 2: Deploy on Railway**
1. Go to https://railway.app
2. Click **"New Project"**
3. Select **"Deploy from GitHub repo"**
4. Choose your `middle-auth` repository
5. Railway will auto-detect Next.js and deploy!

---

### Option 2: Deploy with Railway CLI

**Step 1: Install Railway CLI**
```bash
# macOS
brew install railway

# Or using npm
npm install -g @railway/cli
```

**Step 2: Login and Deploy**
```bash
cd /Users/mela/middle_auth

# Login to Railway
railway login

# Initialize project
railway init

# Deploy
railway up
```

---

## ⚙️ Environment Variables

After deployment, configure these environment variables in Railway Dashboard:

### Required Variables

**Supabase Configuration:**
```env
NEXT_PUBLIC_SUPABASE_URL=https://nrtoqnbedpzyfrkixnzo.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5ydG9xbmJlZHB6eWZya2l4bnpvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI0NjczMjksImV4cCI6MjA3ODA0MzMyOX0.fObkPdO1suwuPzNoq3-ztBBWJa6ZJXRkKPziQDyI1N0
SUPABASE_SERVICE_ROLE_KEY=your-actual-service-role-key
```

**Stripe Configuration:**
```env
STRIPE_SECRET_KEY=sk_test_your-stripe-secret-key
STRIPE_WEBHOOK_SECRET=whsec_your-webhook-secret
NEXT_PUBLIC_STRIPE_PRICE_ID_MONTHLY=price_xxx
NEXT_PUBLIC_STRIPE_PRICE_ID_YEARLY=price_xxx
```

**LiteLLM Configuration:**
```env
LITELLM_API_BASE_URL=https://your-litellm-service.railway.app
LITELLM_ADMIN_KEY=your-litellm-master-key
```

**Application URLs:**
```env
# Replace with your Railway domain after deployment
CHECKOUT_SUCCESS_URL=https://your-app.railway.app/dashboard
CHECKOUT_CANCEL_URL=https://your-app.railway.app/billing
DESKTOP_AUTH_REDIRECT_URL=dayad://auth/callback
```

---

## 🔧 Setting Environment Variables

### Via Railway Dashboard

1. Go to your project on Railway
2. Click on your service
3. Go to **"Variables"** tab
4. Click **"New Variable"**
5. Add each variable one by one
6. Click **"Deploy"** to apply changes

### Via Railway CLI

```bash
# Set variables using CLI
railway variables set NEXT_PUBLIC_SUPABASE_URL=https://nrtoqnbedpzyfrkixnzo.supabase.co
railway variables set NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
railway variables set SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
railway variables set STRIPE_SECRET_KEY=sk_test_xxx
railway variables set STRIPE_WEBHOOK_SECRET=whsec_xxx
railway variables set LITELLM_API_BASE_URL=https://your-litellm.railway.app
railway variables set LITELLM_ADMIN_KEY=your-master-key

# Or use a .env file
railway variables set --from-file .env
```

---

## 🌐 Generate Public Domain

After deployment, generate a public domain:

### Via Dashboard
1. Go to your service in Railway
2. Click **"Settings"**
3. Scroll to **"Networking"**
4. Click **"Generate Domain"**
5. Copy the URL: `https://your-app.up.railway.app`

### Via CLI
```bash
railway domain
```

---

## 🔄 Update Stripe Webhook

After getting your Railway domain, update Stripe webhook:

1. Go to https://dashboard.stripe.com/webhooks
2. Click on your webhook endpoint
3. Update URL to: `https://your-app.railway.app/api/webhooks/stripe`
4. Save changes

---

## 🔄 Update Application URLs

Update these environment variables with your Railway domain:

```env
CHECKOUT_SUCCESS_URL=https://your-app.railway.app/dashboard
CHECKOUT_CANCEL_URL=https://your-app.railway.app/billing
```

Then redeploy:
```bash
railway up
```

---

## 📊 Build Configuration

Railway will use these files for deployment:

### `railway.json`
```json
{
  "$schema": "https://railway.app/railway.schema.json",
  "build": {
    "builder": "NIXPACKS",
    "buildCommand": "pnpm install && pnpm build:web"
  },
  "deploy": {
    "startCommand": "pnpm start:web",
    "restartPolicyType": "ON_FAILURE",
    "restartPolicyMaxRetries": 10
  }
}
```

### `nixpacks.toml`
```toml
[phases.setup]
nixPkgs = ["nodejs_20", "pnpm"]

[phases.install]
cmds = ["pnpm install --frozen-lockfile"]

[phases.build]
cmds = ["pnpm build:web"]

[start]
cmd = "pnpm start:web"
```

---

## 🧪 Testing Deployment

### 1. Check Health
```bash
curl https://your-app.railway.app
```

### 2. Test Authentication
1. Visit `https://your-app.railway.app`
2. Click "Sign Up"
3. Create account
4. Verify email works

### 3. Test Billing
1. Login to your app
2. Go to `/billing`
3. Click "Subscribe"
4. Verify Stripe checkout works

### 4. Test API Keys
1. Go to `/api-keys` (or dashboard)
2. Generate new API key
3. Verify LiteLLM key is provisioned

---

## 📝 Deployment Checklist

- [ ] Code pushed to GitHub (or ready for CLI deploy)
- [ ] Railway project created
- [ ] Environment variables configured
- [ ] Public domain generated
- [ ] Stripe webhook URL updated
- [ ] Application URLs updated
- [ ] Deployment successful
- [ ] Health check passes
- [ ] Authentication works
- [ ] Billing flow works
- [ ] API key generation works
- [ ] Desktop auth flow works

---

## 🔍 Monitoring & Logs

### View Logs via Dashboard
1. Go to your service in Railway
2. Click **"Deployments"**
3. Click on latest deployment
4. View logs in real-time

### View Logs via CLI
```bash
# Follow logs
railway logs --follow

# View recent logs
railway logs
```

---

## 🐛 Troubleshooting

### Build Fails

**Issue**: `pnpm: command not found`

**Solution**: Make sure `nixpacks.toml` includes pnpm:
```toml
[phases.setup]
nixPkgs = ["nodejs_20", "pnpm"]
```

---

**Issue**: `Module not found` errors

**Solution**: Clear build cache and redeploy:
```bash
railway up --force
```

---

### Runtime Errors

**Issue**: `SUPABASE_SERVICE_ROLE_KEY is not defined`

**Solution**: Check environment variables are set:
```bash
railway variables
```

---

**Issue**: Stripe webhook not working

**Solution**: 
1. Verify webhook URL in Stripe Dashboard
2. Check webhook secret is correct
3. View logs: `railway logs --follow`

---

### Performance Issues

**Issue**: Slow response times

**Solution**: Check Railway region and consider upgrading plan:
1. Go to Settings → Region
2. Choose region closest to users
3. Consider upgrading to Pro plan for better performance

---

## 💰 Pricing

### Railway Pricing
- **Hobby Plan**: $5/month + usage
- **Pro Plan**: $20/month + usage
- **Usage**: ~$0.000231/GB-hour for memory

### Estimated Costs
- **Small app** (512MB RAM): ~$3-5/month
- **Medium app** (1GB RAM): ~$8-12/month
- **Large app** (2GB RAM): ~$15-20/month

---

## 🔄 Continuous Deployment

Railway automatically redeploys when you push to GitHub:

```bash
# Make changes
git add .
git commit -m "Update feature"
git push

# Railway automatically deploys! 🚀
```

---

## 📊 Deployment Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Railway                              │
│                                                              │
│  ┌────────────────────────────────────────────────────┐    │
│  │         MiddleAuth Web App (Next.js)               │    │
│  │  • Port: 3000                                       │    │
│  │  • Domain: your-app.railway.app                    │    │
│  │  • Auto-deploy from GitHub                         │    │
│  └────────────────────────────────────────────────────┘    │
│                          │                                   │
└──────────────────────────┼───────────────────────────────────┘
                           │
         ┌─────────────────┼─────────────────┐
         │                 │                 │
         ▼                 ▼                 ▼
   ┌──────────┐      ┌──────────┐     ┌──────────┐
   │ Supabase │      │  Stripe  │     │ LiteLLM  │
   │ (Cloud)  │      │ (Cloud)  │     │(Railway) │
   └──────────┘      └──────────┘     └──────────┘
```

---

## 🚀 Quick Deploy Commands

```bash
# Clone and deploy
git clone https://github.com/yourusername/middle-auth.git
cd middle-auth
railway login
railway init
railway up

# Set environment variables
railway variables set --from-file .env

# Generate domain
railway domain

# View logs
railway logs --follow

# Open in browser
railway open
```

---

## ✅ Post-Deployment Tasks

1. **Update Supabase Redirect URLs**
   - Go to Supabase Dashboard → Authentication → URL Configuration
   - Add: `https://your-app.railway.app/**`

2. **Update Stripe Webhook**
   - Update webhook URL to Railway domain

3. **Test All Flows**
   - Authentication (signup, login, logout)
   - Billing (checkout, portal)
   - API Keys (generate, view, delete)
   - Desktop auth (if applicable)

4. **Monitor Performance**
   - Check Railway metrics
   - Monitor error logs
   - Set up alerts (optional)

---

## 📞 Support

- **Railway Docs**: https://docs.railway.app
- **Railway Discord**: https://discord.gg/railway
- **Railway Status**: https://status.railway.app

---

## ✅ Summary

**Deployment Steps:**
1. ✅ Push code to GitHub
2. ✅ Create Railway project
3. ✅ Configure environment variables
4. ✅ Generate public domain
5. ✅ Update Stripe webhook
6. ✅ Test deployment

**Your app will be live at**: `https://your-app.railway.app` 🎉

