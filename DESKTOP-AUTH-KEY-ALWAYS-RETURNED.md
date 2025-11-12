# Desktop Auth - LiteLLM Key Always Returned

## Problem Statement

The desktop authentication flow was not consistently returning the LiteLLM key to the desktop app. The key was only returned when users went through a fresh login flow, but not when they were already authenticated.

## Root Cause

The authentication flow had two paths:

1. **Fresh Login Path** (Working ✅)
   - User signs in → `/auth/desktop/callback` → provisions/fetches key → redirects to `/auth/desktop?litellm_key=sk-...` → desktop app receives key

2. **Already Authenticated Path** (Broken ❌)
   - User already logged in → `/auth/desktop` → immediately redirects to desktop app → **NO key in URL**

The problem: When a user was already authenticated, the flow skipped the callback route entirely, so the key was never fetched or passed to the desktop app.

## Solution

Implemented a **"ensure key always available"** pattern that works in **all authentication states**:

### 1. Desktop Callback Route (`/auth/desktop/callback`)

**New Logic:**
```typescript
// Step 1: Try to get existing key from database
liteLLMKey = await ensureLiteLLMKey(user.id)

if (liteLLMKey) {
  // Key found in database
} else {
  // Step 2: No key found, provision a new one
  const mintedKey = await provisionLiteLLMKeyForUser(user)
  liteLLMKey = mintedKey.key
}

// Step 3: Always pass key in redirect URL
params.append('litellm_key', liteLLMKey)
```

**File:** `apps/web/src/app/auth/desktop/callback/route.ts`

### 2. Desktop Auth Page (`/auth/desktop`)

**New Logic:**
```typescript
// Priority order:
// 1. Use key from URL params (from callback route)
// 2. Fetch from database via API
// 3. Provision new key via API

let keyToUse = liteLLMKey // From URL params

if (!keyToUse) {
  // Call /api/litellm/ensure-key to get or provision key
  const response = await fetch('/api/litellm/ensure-key', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${accessToken}` }
  })
  keyToUse = response.key
}

// Always include key in desktop app redirect
params.append('litellm_key', keyToUse)
```

**File:** `apps/web/src/app/auth/desktop/page.tsx`

### 3. New API Endpoint (`/api/litellm/ensure-key`)

**Purpose:** Idempotent endpoint that ensures a user has a LiteLLM key

**Logic:**
```typescript
POST /api/litellm/ensure-key

1. Try to get existing key from database (ensureLiteLLMKey)
2. If found → return key
3. If not found → provision new key (provisionLiteLLMKeyForUser)
4. Return key
```

**File:** `apps/web/src/app/api/litellm/ensure-key/route.ts`

## Flow Diagrams

### Fresh Login Flow (New User)

```
User signs in
  ↓
/auth/desktop/callback
  ↓
ensureLiteLLMKey(user.id) → NULL (no key in DB)
  ↓
provisionLiteLLMKeyForUser(user) → Creates new key
  ↓
Stores in profiles.litellm_key + api_keys table
  ↓
Redirects to /auth/desktop?litellm_key=sk-...
  ↓
Desktop page receives key from URL
  ↓
Passes key to desktop app ✅
```

### Already Authenticated Flow (Existing User)

```
User already logged in
  ↓
/auth/desktop (no callback route)
  ↓
liteLLMKey from URL params → NULL
  ↓
Calls /api/litellm/ensure-key
  ↓
ensureLiteLLMKey(user.id) → Returns existing key from DB
  ↓
Desktop page receives key from API
  ↓
Passes key to desktop app ✅
```

### Re-authentication Flow (Existing User, Fresh Login)

```
User signs in again
  ↓
/auth/desktop/callback
  ↓
ensureLiteLLMKey(user.id) → Returns existing key from DB
  ↓
Redirects to /auth/desktop?litellm_key=sk-...
  ↓
Desktop page receives key from URL
  ↓
Passes key to desktop app ✅
```

## Key Functions

### `ensureLiteLLMKey(userId: string)`

**Purpose:** Get a user's LiteLLM key from the database

**Returns:**
- The key if found in `profiles.litellm_key`
- `null` if not found
- Logs critical errors if data inconsistency detected

**File:** `apps/web/src/server/litellm-budget-sync.ts`

### `provisionLiteLLMKeyForUser(user: User)`

**Purpose:** Create a new LiteLLM key for a user

**Returns:**
- `{ key: "sk-...", key_prefix: "sk-..." }` if new key created
- `null` if key already exists in `api_keys` table

**Side Effects:**
- Creates key in LiteLLM via API
- Stores plaintext key in `profiles.litellm_key`
- Stores hashed key in `api_keys` table

**File:** `apps/web/src/server/litellm.ts`

## Testing

### Test 1: Fresh Login (New User)

```bash
# Delete user's keys from database
DELETE FROM api_keys WHERE user_id = 'user-id';
UPDATE profiles SET litellm_key = NULL WHERE user_id = 'user-id';

# Run desktop auth test
./scripts/test-desktop-auth.sh

# Expected: Key is provisioned and returned in callback URL
```

### Test 2: Already Authenticated (Existing User)

```bash
# User is already logged in to the web app
# Run desktop auth test
./scripts/test-desktop-auth.sh

# Expected: Key is fetched from database and returned in callback URL
```

### Test 3: Re-authentication (Existing User, Fresh Login)

```bash
# Sign out from web app
# Run desktop auth test
./scripts/test-desktop-auth.sh

# Expected: Existing key is retrieved and returned in callback URL
```

## Verification

Run the updated test script to verify the key is in the callback URL:

```bash
./scripts/test-desktop-auth.sh
```

**Expected Output:**
```
✅ LiteLLM key found in callback URL!
```

**Not:**
```
❌ LiteLLM key NOT found in callback URL!
⚠ The key exists in the database but was not passed in the callback URL.
```

## Files Changed

1. **`apps/web/src/app/auth/desktop/callback/route.ts`**
   - Updated to always try to get key from DB first
   - Then provision if not found
   - Always pass key in redirect URL

2. **`apps/web/src/app/auth/desktop/page.tsx`**
   - Updated to fetch key from API if not in URL params
   - Ensures key is always available for desktop app

3. **`apps/web/src/app/api/litellm/ensure-key/route.ts`** (NEW)
   - Idempotent endpoint to get or provision key
   - Used by desktop auth page for already-authenticated users

4. **`scripts/test-desktop-auth.sh`**
   - Updated to clearly indicate if key is in callback URL
   - Shows warning if key had to be fetched from DB as fallback

## Benefits

✅ **Consistent Behavior** - Key is always returned, regardless of authentication state
✅ **Idempotent** - Safe to call multiple times
✅ **Resilient** - Handles edge cases like concurrent key creation
✅ **Clear Logging** - Easy to debug if issues occur
✅ **No Breaking Changes** - Existing flows continue to work

## Deployment

After deploying these changes:

1. Test with a fresh user signup
2. Test with an already-authenticated user
3. Test with a user who signs out and signs in again

All three scenarios should now return the LiteLLM key in the callback URL.

