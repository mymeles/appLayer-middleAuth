# Desktop Auth LiteLLM Key Fix

## Problem

Users authenticating via desktop app were not receiving their LiteLLM API key, resulting in the error:
```
No LiteLLM API key received from authentication. Please make sure you have a LiteLLM key configured in your AppLayer profile.
```

## Root Cause

The issue was caused by a potential data inconsistency between two database tables:

1. **`api_keys` table**: Stores a hashed version of the key and metadata
2. **`profiles.litellm_key` column**: Stores the actual plaintext key token (sk-...)

### The Problem Flow

1. `provisionLiteLLMKeyForUser()` checks if a record exists in `api_keys` table
2. If it exists, it returns `null` (assumes key already provisioned)
3. Desktop callback then calls `getLiteLLMKey()` to fetch the actual key from `profiles.litellm_key`
4. **BUT** if `profiles.litellm_key` is NULL (due to a failed `storeLiteLLMKey()` call in the past), the desktop app receives no key

### When This Happens

- User's first login failed to store the key in `profiles.litellm_key` (network error, database error, etc.)
- The `api_keys` record was created successfully
- On subsequent logins, the system thinks the key exists but can't retrieve it

## Solution

### 1. Created `ensureLiteLLMKey()` Function

**File**: `apps/web/src/server/litellm-budget-sync.ts`

This new function:
1. Tries to get the key from `profiles.litellm_key`
2. If not found, checks if `api_keys` record exists
3. If inconsistency detected, logs critical error with details
4. Returns `null` if key cannot be retrieved

```typescript
export async function ensureLiteLLMKey(userId: string): Promise<string | null> {
  const supabase = createServiceClient()

  // First, try to get the key from profiles
  const litellmKey = await getLiteLLMKey(userId)
  
  if (litellmKey) {
    return litellmKey
  }

  // Key not found in profiles, check if api_keys record exists
  const { data: apiKeyData } = await supabase
    .from('api_keys')
    .select('id, name')
    .eq('user_id', userId)
    .eq('name', 'LiteLLM Virtual Key')
    .maybeSingle()

  if (apiKeyData) {
    // CRITICAL: Data inconsistency detected
    console.error(`❌ CRITICAL DATA INCONSISTENCY for user ${userId}:`)
    console.error(`   - api_keys record exists (id: ${apiKeyData.id})`)
    console.error(`   - profiles.litellm_key is NULL`)
    console.error(`   - User cannot use desktop app until this is resolved`)
    console.error(`   - Manual intervention required`)
    return null
  }

  return null
}
```

### 2. Updated Desktop Callback Route

**File**: `apps/web/src/app/auth/desktop/callback/route.ts`

Changed from using `getLiteLLMKey()` to `ensureLiteLLMKey()`:

```typescript
// Before
liteLLMKey = await getLiteLLMKey(data.session.user.id)

// After
liteLLMKey = await ensureLiteLLMKey(data.session.user.id)
```

### 3. Enhanced Logging

Added comprehensive logging throughout the desktop callback flow:
- ✅ When new key is created
- ✅ When existing key is retrieved
- ❌ When key retrieval fails
- ❌ When data inconsistency is detected

## Debugging

### Check if User Has Key

```sql
-- Check profiles table
SELECT user_id, litellm_key 
FROM profiles 
WHERE user_id = 'user-id-here';

-- Check api_keys table
SELECT id, user_id, name, key_prefix, created_at 
FROM api_keys 
WHERE user_id = 'user-id-here' 
AND name = 'LiteLLM Virtual Key';
```

### Expected States

#### ✅ Healthy State
```sql
-- profiles.litellm_key: sk-1234567890abcdef...
-- api_keys record: EXISTS with matching user_id
```

#### ❌ Inconsistent State (Bug)
```sql
-- profiles.litellm_key: NULL
-- api_keys record: EXISTS with matching user_id
```

#### ✅ New User (No Key Yet)
```sql
-- profiles.litellm_key: NULL
-- api_keys record: DOES NOT EXIST
```

### Check Logs

When a user authenticates via desktop, look for these log messages:

**Success:**
```
🔵 Desktop auth callback for user abc-123
✅ New LiteLLM key created for user abc-123
```

OR

```
🔵 Desktop auth callback for user abc-123
ℹ️ Fetching existing LiteLLM key for user abc-123
✅ Retrieved existing LiteLLM key for user abc-123
```

**Data Inconsistency:**
```
🔵 Desktop auth callback for user abc-123
ℹ️ Fetching existing LiteLLM key for user abc-123
❌ CRITICAL DATA INCONSISTENCY for user abc-123:
   - api_keys record exists (id: xyz-789)
   - profiles.litellm_key is NULL
   - User cannot use desktop app until this is resolved
   - Manual intervention required
❌ Failed to retrieve LiteLLM key for user abc-123
⚠️ No LiteLLM key to pass to desktop auth page
```

## Manual Recovery

If a user is stuck in the inconsistent state:

### Option 1: Delete and Re-provision

```sql
-- 1. Delete the api_keys record
DELETE FROM api_keys 
WHERE user_id = 'user-id-here' 
AND name = 'LiteLLM Virtual Key';

-- 2. User re-authenticates via desktop app
-- This will trigger provisionLiteLLMKeyForUser() to create a new key
```

### Option 2: Fetch Key from LiteLLM (if available)

If the key still exists in LiteLLM, you can retrieve it and update the profile:

```sql
-- Update profiles with the key from LiteLLM
UPDATE profiles 
SET litellm_key = 'sk-...' 
WHERE user_id = 'user-id-here';
```

## Prevention

The fix includes:
1. ✅ Better error detection via `ensureLiteLLMKey()`
2. ✅ Comprehensive logging to identify issues quickly
3. ✅ Clear error messages for manual intervention

Future improvements could include:
- Automatic recovery mechanism
- Retry logic for `storeLiteLLMKey()`
- Database transaction to ensure both tables are updated atomically

## Testing

To test the fix:

1. **New User Flow**
   - Create new account via desktop auth
   - Verify key is created and returned
   - Check both `profiles.litellm_key` and `api_keys` table

2. **Existing User Flow**
   - Login with existing account via desktop auth
   - Verify existing key is retrieved and returned
   - Check logs for success messages

3. **Inconsistent State Flow**
   - Manually create inconsistent state (api_keys exists, profiles.litellm_key is NULL)
   - Attempt desktop auth
   - Verify critical error is logged
   - Verify user receives clear error message

## Files Changed

1. `apps/web/src/server/litellm-budget-sync.ts`
   - Added `ensureLiteLLMKey()` function

2. `apps/web/src/app/auth/desktop/callback/route.ts`
   - Updated to use `ensureLiteLLMKey()` instead of `getLiteLLMKey()`
   - Enhanced logging throughout the flow

