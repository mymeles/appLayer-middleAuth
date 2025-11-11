# MiddleAuth + LiteLLM Architecture Overview

## 🎯 Goal Achievement Status

**YES! You have successfully achieved the architecture where:**
- ✅ **MiddleAuth** handles ALL authentication, website, redirect flows, and user management with Supabase
- ✅ **LiteLLM** acts as the AI gateway supporting everything MiddleAuth cannot (AI model access, usage tracking, cost management)

---

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           USER INTERACTIONS                              │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                    ┌───────────────┴───────────────┐
                    │                               │
                    ▼                               ▼
        ┌───────────────────────┐       ┌──────────────────────┐
        │   WEB APPLICATION     │       │  DESKTOP APP (Dayad) │
        │   (Next.js 15)        │       │  (Electron/Tauri)    │
        └───────────────────────┘       └──────────────────────┘
                    │                               │
                    │                               │
                    ▼                               ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                          MIDDLEAUTH LAYER                                │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                    AUTHENTICATION & IDENTITY                     │   │
│  │  • Supabase Auth (Email/Password, OAuth)                        │   │
│  │  • JWT Token Management                                         │   │
│  │  • Session Management & Auto-refresh                            │   │
│  │  • User Profiles & Metadata                                     │   │
│  │  • Desktop OAuth Flow (dayad://auth/callback)                   │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                          │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                    BILLING & PAYMENTS                            │   │
│  │  • Stripe Integration (Checkout, Portal, Webhooks)              │   │
│  │  • Account Balance (USD-based)                                  │   │
│  │  • Credit Transactions                                          │   │
│  │  • Payment Success/Cancel Flows                                 │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                          │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                    API KEY MANAGEMENT                            │   │
│  │  • LiteLLM Virtual Key Provisioning                             │   │
│  │  • Key Hashing & Secure Storage                                 │   │
│  │  • Key Rotation & Revocation                                    │   │
│  │  • Per-User Key Isolation                                       │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                          │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                    DATABASE (Supabase)                           │   │
│  │  • profiles - User information                                  │   │
│  │  • account_balance - USD balance per user                       │   │
│  │  • api_keys - LiteLLM virtual keys (hashed)                     │   │
│  │  • usage_logs - API usage tracking                              │   │
│  │  • credit_transactions - Payment & usage history                │   │
│  │  • Row-Level Security (RLS) on all tables                       │   │
│  └─────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    │ Virtual Keys
                                    │ Usage Callbacks
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                          LITELLM GATEWAY                                 │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                    AI MODEL ROUTING                              │   │
│  │  • Model Aliasing (AppLayer, AppLayer Pro)                      │   │
│  │  • Load Balancing (simple-shuffle)                              │   │
│  │  • Fallback Handling                                            │   │
│  │  • Request Proxying                                             │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                          │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                    VIRTUAL KEY MANAGEMENT                        │   │
│  │  • Key Generation (/manage/keys)                                │   │
│  │  • Key Validation                                               │   │
│  │  • Per-Key Model Access Control                                 │   │
│  │  • Idempotent Key Creation                                      │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                          │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                    USAGE TRACKING & CALLBACKS                    │   │
│  │  • Token Counting (prompt + completion)                         │   │
│  │  • Cost Calculation                                             │   │
│  │  • Callback to Supabase Edge Function                           │   │
│  │  • Real-time Usage Logging                                      │   │
│  └─────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    │ API Requests
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                          AI MODEL PROVIDERS                              │
│  • OpenAI (GPT-3.5, GPT-4)                                              │
│  • Anthropic (Claude 3.5 Sonnet)                                        │
│  • Google Vertex AI (Gemini 1.5 Flash, Pro)                             │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## ✅ What MiddleAuth Handles

### 1. **Authentication & Identity** ✅
- **Web Login/Signup**: `/login`, `/signup` pages with Supabase Auth UI
- **Desktop OAuth Flow**: `/auth/desktop`, `/auth/desktop/signup`, `/auth/desktop/callback`
- **Session Management**: JWT tokens, auto-refresh, persistent sessions
- **User Profiles**: Display name, email, metadata stored in Supabase
- **Protected Routes**: Dashboard, billing, API keys, usage pages
- **Sign Out**: Clears session and redirects to home

**Files:**
- `apps/web/src/app/login/page.tsx`
- `apps/web/src/app/signup/page.tsx`
- `apps/web/src/app/auth/desktop/page.tsx`
- `apps/web/src/app/auth/desktop/signup/page.tsx`
- `apps/web/src/app/auth/desktop/callback/route.ts`
- `apps/web/src/contexts/AuthContext.tsx`

---

### 2. **Website & UI** ✅
- **Landing Page**: `/` with AOL 90's theme
- **Dashboard**: `/dashboard` with account overview
- **Billing Page**: `/billing` with Stripe checkout integration
- **API Keys Page**: `/api-keys` for managing LiteLLM keys
- **Usage Page**: `/usage` for viewing API usage stats
- **AOL Theme**: Consistent 90's aesthetic across all pages

**Files:**
- `apps/web/src/app/page.tsx`
- `apps/web/src/app/dashboard/page.tsx`
- `apps/web/src/app/billing/page.tsx`
- `apps/web/src/app/api-keys/page.tsx`
- `apps/web/src/app/usage/page.tsx`
- `apps/web/src/app/globals.css` (AOL theme styles)

---

### 3. **Redirect Flows** ✅
- **Auth Callback**: `/auth/callback` - Handles Supabase OAuth redirects
- **Desktop Callback**: `/auth/desktop/callback` - Handles desktop app deep links
- **Payment Success**: Redirects to `/dashboard` with success popup
- **Payment Cancel**: Redirects to `/billing`
- **Post-Login**: Redirects to `/dashboard`

**Files:**
- `apps/web/src/app/auth/callback/route.ts`
- `apps/web/src/app/auth/desktop/callback/route.ts`
- `apps/web/src/app/billing/success/page.tsx`
- `apps/web/src/app/billing/cancel/page.tsx`

---

### 4. **Billing & Payments** ✅
- **Stripe Integration**: Checkout sessions, customer portal, webhooks
- **Account Balance**: USD-based balance tracking
- **Top-Up Flow**: Quick amounts ($10, $25, $50, $100) + custom
- **Transaction History**: All payments and usage deductions
- **Payment Success Popup**: AOL-themed modal on dashboard

**Files:**
- `supabase/functions/create-checkout/index.ts`
- `supabase/functions/create-portal/index.ts`
- `supabase/functions/stripe-webhook/index.ts`
- `apps/web/src/app/billing/page.tsx`

---

### 5. **Database & Storage** ✅
- **Supabase PostgreSQL**: All user data, balances, keys, usage
- **Row-Level Security**: Users can only access their own data
- **Tables**:
  - `profiles` - User information
  - `account_balance` - USD balance per user
  - `api_keys` - LiteLLM virtual keys (hashed)
  - `usage_logs` - API usage tracking
  - `credit_transactions` - Payment & usage history

**Files:**
- `supabase/migrations/0001_init_schema.sql`
- `supabase/migrations/0002_rls_policies.sql`
- `supabase/migrations/0003_api_keys_and_usage.sql`
- `supabase/migrations/0005_convert_to_dollar_balance.sql`

---

### 6. **LiteLLM Key Provisioning** ✅
- **Auto-Provisioning**: Creates LiteLLM virtual key on first login
- **Desktop Auth**: Mints key during desktop OAuth callback
- **Key Storage**: Hashes and stores keys securely in Supabase
- **Key Rotation**: Revoke and create new keys via API
- **One-Time Display**: Plaintext key shown only once to user

**Files:**
- `apps/web/src/server/litellm.ts`
- `apps/web/src/app/api/litellm/keys/route.ts`
- `apps/web/src/app/auth/desktop/callback/route.ts`

---

## 🚀 What LiteLLM Handles

### 1. **AI Model Gateway** ✅
- **Model Routing**: Routes requests to OpenAI, Anthropic, Google
- **Model Aliasing**: Users request "AppLayer" or "AppLayer Pro"
- **Load Balancing**: Distributes requests across providers
- **Fallback**: Switches providers if one fails
- **Streaming**: Supports streaming responses

**Configuration:**
- `litellm.config.yaml`
- `railway-litellm.config.yaml`

---

### 2. **Virtual Key Management** ✅
- **Key Generation**: `/manage/keys` endpoint
- **Key Validation**: Verifies keys on each request
- **Model Access Control**: Restricts models per key
- **Idempotent Creation**: `reuse_existing_key: true`

**API Endpoints:**
- `POST /manage/keys` - Create virtual key
- `DELETE /manage/keys/{key_id}` - Revoke key

---

### 3. **Usage Tracking & Cost Calculation** ✅
- **Token Counting**: Tracks prompt + completion tokens
- **Cost Calculation**: Calculates USD cost per request
- **Callback to Supabase**: Sends usage data to edge function
- **Real-time Logging**: Logs every API call

**Callback:**
- Sends to: `supabase/functions/litellm-usage/index.ts`
- Logs to: `usage_logs` table
- Deducts from: `account_balance` table
- Creates: `credit_transactions` record

**Configuration:**
```yaml
callbacks:
  - name: supabase_usage_logger
    callback_type: success
    callback_vars:
      supabase_url: ${SUPABASE_URL}
      supabase_key: ${SUPABASE_SERVICE_ROLE_KEY}
```

---

### 4. **AI Model Access** ✅
- **OpenAI**: GPT-3.5 Turbo, GPT-4
- **Anthropic**: Claude 3.5 Sonnet
- **Google Vertex AI**: Gemini 1.5 Flash, Gemini 1.5 Pro
- **Unified API**: Single `/v1/chat/completions` endpoint

---

## 🔄 Complete User Flow

### Web User Flow
```
1. User visits website → MiddleAuth (/)
2. User signs up → MiddleAuth (/signup) → Supabase Auth
3. User redirected → MiddleAuth (/auth/callback) → Dashboard
4. LiteLLM key auto-provisioned → MiddleAuth → LiteLLM (/manage/keys)
5. User adds funds → MiddleAuth (/billing) → Stripe → Webhook → Supabase
6. User makes API call → LiteLLM (/v1/chat/completions) → AI Provider
7. LiteLLM logs usage → Supabase Edge Function → Deducts balance
8. User views usage → MiddleAuth (/usage) → Supabase
```

### Desktop User Flow
```
1. User opens desktop app → Clicks "Sign In"
2. Browser opens → MiddleAuth (/auth/desktop)
3. User signs in → Supabase Auth
4. Callback → MiddleAuth (/auth/desktop/callback)
5. LiteLLM key minted → Returned to desktop app
6. Desktop app stores key → Makes API calls to LiteLLM
7. LiteLLM logs usage → Supabase → Deducts balance
```

---

## 📊 Data Flow

### Authentication Flow
```
User → MiddleAuth → Supabase Auth → JWT Token → User
```

### Payment Flow
```
User → MiddleAuth → Stripe Checkout → Stripe Webhook → Supabase → Balance Updated
```

### API Usage Flow
```
User → LiteLLM → AI Provider → Response → LiteLLM Callback → Supabase → Balance Deducted
```

### Key Provisioning Flow
```
User Login → MiddleAuth → LiteLLM (/manage/keys) → Virtual Key → Supabase (hashed)
```

---

## 🎯 Division of Responsibilities

| Responsibility | MiddleAuth | LiteLLM |
|----------------|------------|---------|
| **User Authentication** | ✅ | ❌ |
| **Session Management** | ✅ | ❌ |
| **Website/UI** | ✅ | ❌ |
| **Billing/Payments** | ✅ | ❌ |
| **Database** | ✅ | ❌ |
| **API Key Storage** | ✅ (hashed) | ❌ |
| **Virtual Key Generation** | ❌ | ✅ |
| **AI Model Routing** | ❌ | ✅ |
| **Token Counting** | ❌ | ✅ |
| **Cost Calculation** | ❌ | ✅ |
| **Usage Logging** | ✅ (storage) | ✅ (tracking) |
| **Balance Deduction** | ✅ | ❌ |

---

## ✅ Summary: Goal Achieved!

**YES! You have successfully built a system where:**

1. **MiddleAuth is the single source of truth for:**
   - ✅ User identity and authentication
   - ✅ Website and all UI pages
   - ✅ All redirect flows (auth, desktop, payment)
   - ✅ Billing and payment processing
   - ✅ Account balance management
   - ✅ API key provisioning and storage
   - ✅ Usage data storage

2. **LiteLLM is the AI gateway that handles:**
   - ✅ AI model access and routing
   - ✅ Virtual key validation
   - ✅ Token counting and cost calculation
   - ✅ Usage tracking and callbacks
   - ✅ Load balancing across providers

**The architecture is clean, separated, and production-ready!** 🎉

