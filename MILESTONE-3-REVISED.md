# Milestone 3 (Revised) - API Credits & Usage Tracking

## 🎯 Overview

Building a **pay-as-you-go API service** where users:
1. **Top up credits** with any amount they want ($10-$10,000)
2. **Get API keys** to authenticate API requests
3. **Usage is tracked** automatically per API key
4. **Credits are deducted** based on usage

**Model:** Like OpenAI, Anthropic, Twilio - not monthly subscriptions!

---

## ✅ What I've Built So Far

### 1. Database Schema ✓
**New Tables:**
- `api_keys` - Stores hashed API keys, usage stats
- `usage_logs` - Tracks every API call (endpoint, credits used)
- `credit_transactions` - History of top-ups and usage

**RPC Functions:**
- `create_api_key()` - Generate new API key
- `revoke_api_key()` - Deactivate a key
- `log_api_usage()` - Log API call + deduct credits
- `top_up_credits()` - Add credits to account
- `get_usage_stats()` - Get usage analytics

### 2. Updated Stripe Integration ✓
- `create-checkout` - Now handles **one-time payments** (not subscriptions)
- `stripe-webhook` - Adds credits when payment succeeds
- Conversion rate: **$1 = 100 credits** (customizable)

### 3. API Key Management UI ✓
**Page:** `/api-keys`
- View all API keys
- Create new keys
- Revoke keys
- Copy keys to clipboard
- See last used time
- Active/Revoked status badges

---

## 🚧 What's Still To Build

### 1. Credits Top-Up Page
**Page:** `/billing` or `/credits`

**Features:**
- Show current credit balance (big and prominent)
- Quick top-up buttons: $10, $25, $50, $100, $250
- Custom amount input ($10-$10,000)
- "Add Credits" button → Stripe Checkout
- Transaction history table
- Shows conversion rate ($1 = X credits)

### 2. Usage Dashboard
**Page:** `/usage` or integrate into `/dashboard`

**Features:**
- Today's usage stats
- 7-day / 30-day charts (calls & credits)
- Usage by API key breakdown
- Usage by endpoint breakdown
- Export to CSV

### 3. API Middleware/Endpoint
**Your actual API that users will call**

**Features:**
- Verify API key from request header
- Check if key is active
- Check if user has enough credits
- Execute API logic
- Log usage + deduct credits
- Return response

### 4. Low Balance Alerts
**Email notifications when:**
- Credits drop below 1,000
- Credits drop below 100
- Credits reach 0

### 5. Enhanced Dashboard
**Update `/dashboard` to show:**
- Credit balance prominently
- Quick "Add Credits" button
- Recent API usage
- Link to API keys page
- Link to usage stats

---

## 💰 Pricing Model

### Credit Conversion
**$1 USD = 100 credits**

### Usage Costs (Example - Customize!)
- Simple API call: 1 credit
- Medium API call: 10 credits
- Complex API call: 50 credits
- Premium feature: 100 credits

### Top-Up Options
| Amount | Credits | Bonus |
|--------|---------|-------|
| $10 | 1,000 | - |
| $25 | 2,500 | - |
| $50 | 5,000 | +500 (10% bonus) |
| $100 | 10,000 | +1,500 (15% bonus) |
| $250 | 25,000 | +5,000 (20% bonus) |
| Custom | amount × 100 | - |

---

## 🔄 User Flow

### First Time Setup
1. User signs up
2. Gets 100 free credits automatically
3. Goes to `/api-keys`
4. Creates first API key
5. Copies key
6. Makes API calls
7. Credits deducted automatically
8. When low, clicks "Add Credits"
9. Chooses amount
10. Pays via Stripe
11. Credits added instantly

### Ongoing Usage
1. User makes API calls with their key
2. Each call logged + credits deducted
3. Can view usage in dashboard
4. Top up anytime
5. Can create multiple keys for different apps

---

## 📊 Technical Architecture

```
User API Call
    ↓
Your API Endpoint (with middleware)
    ↓
1. Extract API key from header
2. Verify key exists & is active
3. Check user has enough credits
4. Execute API logic
5. Calculate credits used
6. Call log_api_usage() RPC
    ↓
RPC Function
    - Logs to usage_logs table
    - Deducts credits from usage_credits
    - Records transaction in credit_transactions
    - Updates api_keys.last_used_at
    ↓
Return API response to user
```

---

## 🛠️ What I'll Build Next

If you want to continue, I'll create:

### 1. Credits/Billing Page (`/billing`)
- Balance display
- Quick top-up buttons
- Custom amount
- Transaction history
- Stripe Checkout integration

### 2. Usage Dashboard (`/usage`)
- Charts and graphs
- Usage breakdown
- Export functionality

### 3. API Middleware Template
- Authentication logic
- Credit checking
- Usage logging
- Error handling

### 4. Enhanced Dashboard
- Credit balance widget
- Recent usage widget
- Quick actions

---

## ⏱️ Time Estimate

| Task | Time |
|------|------|
| Credits top-up page | 15 min |
| Usage dashboard | 20 min |
| API middleware template | 15 min |
| Enhanced dashboard | 10 min |
| Testing & polish | 10 min |
| **Total** | **~70 min** |

---

## 🎯 End Result

Users will have:
✅ API keys for authentication
✅ Pay-as-you-go credit system
✅ Self-service credit top-ups
✅ Usage tracking per API key
✅ Transaction history
✅ Usage analytics dashboard

---

## 🤔 Should We Continue?

**Option A:** Yes, complete Milestone 3
- Build credits page
- Build usage dashboard
- Create API middleware template
- Full working API billing system

**Option B:** Test what we have first
- Run migrations (✓ done)
- Test API key creation
- Verify database tables
- Then continue

**Option C:** Build your actual API first
- What does your API do?
- Build the core functionality
- Then add billing/tracking later

**What would you like to do?**
