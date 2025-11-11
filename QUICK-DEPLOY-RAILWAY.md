# Quick Deploy to Railway - MiddleAuth

## 🚀 5-Minute Deployment Guide

---

## Prerequisites

- Railway account (https://railway.app)
- Railway CLI installed
- `.env` file with your credentials

---

## Step 1: Install Railway CLI (if needed)

```bash
# macOS
brew install railway

# Or using npm
npm install -g @railway/cli
```

---

## Step 2: Prepare Environment Variables

```bash
# Copy example and fill in your values
cp .env.example .env

# Edit .env with your actual credentials
nano .env  # or use your favorite editor
```

**Required variables:**
- `NEXT_PUBLIC_SUPABASE_URL` ✅ (already set)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` ✅ (already set)
- `SUPABASE_SERVICE_ROLE_KEY` ⚠️ (get from Supabase Dashboard)
- `STRIPE_SECRET_KEY` ⚠️ (get from Stripe Dashboard)
- `STRIPE_WEBHOOK_SECRET` ⚠️ (get from Stripe Dashboard)
- `LITELLM_API_BASE_URL` ⏳ (set after deploying LiteLLM)
- `LITELLM_ADMIN_KEY` ⏳ (set after deploying LiteLLM)

---

## Step 3: Deploy with One Command

```bash
# Run the deployment script
./scripts/deploy-railway.sh
```

**Or manually:**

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
railway variables set --from-file .env
```

---

## Step 4: Get Your URL

After deployment, Railway will give you a URL like:
```
https://middle-auth-production-xxxx.up.railway.app
```

**Copy this URL!** You'll need it for:
- Stripe webhook configuration
- Supabase redirect URLs
- Desktop auth testing

---

## Step 5: Update Stripe Webhook

1. Go to https://dashboard.stripe.com/webhooks
2. Click on your webhook endpoint
3. Update URL to: `https://your-railway-url.app/api/webhooks/stripe`
4. Save changes

---

## Step 6: Update Application URLs

```bash
# Update these environment variables with your Railway URL
railway variables set CHECKOUT_SUCCESS_URL=https://your-railway-url.app/dashboard
railway variables set CHECKOUT_CANCEL_URL=https://your-railway-url.app/billing

# Redeploy
railway up
```

---

## Step 7: Test Your Deployment

```bash
# Open in browser
railway open

# Or visit manually
open https://your-railway-url.app
```

**Test checklist:**
- [ ] Homepage loads
- [ ] Can sign up
- [ ] Can log in
- [ ] Dashboard works
- [ ] Billing page loads
- [ ] Can generate API key (after LiteLLM is deployed)

---

## 🎉 Done!

Your MiddleAuth web app is now live on Railway!

**Next steps:**
1. Deploy LiteLLM (see `LITELLM-SETUP.md`)
2. Update `LITELLM_API_BASE_URL` and `LITELLM_ADMIN_KEY`
3. Test end-to-end integration

---

## 📊 Useful Commands

```bash
# View logs
railway logs --follow

# Check status
railway status

# Open dashboard
railway open

# Redeploy
railway up

# View environment variables
railway variables

# Set a variable
railway variables set KEY=value

# Delete variable
railway variables delete KEY
```

---

## 🐛 Troubleshooting

### Build fails with "npm not found"
✅ Already fixed! `nixpacks.toml` includes nodejs.

### "Module not found" errors
```bash
# Force rebuild
railway up --force
```

### Environment variables not working
```bash
# Check variables are set
railway variables

# Re-set from .env
railway variables set --from-file .env
```

### Can't access the app
1. Check deployment status: `railway status`
2. Check logs: `railway logs`
3. Verify domain is generated: `railway domain`

---

## 💰 Cost Estimate

**Railway Pricing:**
- Hobby Plan: $5/month + usage
- Estimated usage: ~$3-8/month for small app
- **Total: ~$8-13/month**

---

## ✅ Deployment Checklist

- [ ] Railway CLI installed
- [ ] Logged in to Railway
- [ ] `.env` file configured
- [ ] Deployed to Railway
- [ ] Domain generated
- [ ] Environment variables set
- [ ] Stripe webhook updated
- [ ] Application URLs updated
- [ ] Tested homepage
- [ ] Tested authentication
- [ ] Tested billing flow

---

## 📞 Need Help?

- **Full Guide**: See `RAILWAY-DEPLOYMENT.md`
- **Railway Docs**: https://docs.railway.app
- **Railway Discord**: https://discord.gg/railway

---

## 🚀 Quick Reference

```bash
# Complete deployment in 5 commands
railway login
railway init
railway up
railway domain
railway variables set --from-file .env

# Done! 🎉
```

