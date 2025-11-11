# LiteLLM Budget Implementation Plan

## 🎯 Goal
Ensure LiteLLM virtual keys are created with initial $10 budget and can be updated when users add more balance.

---

## 📊 Current State Analysis

### ✅ What's Working
1. **Supabase Balance System**
   - ✅ Users get $10 on signup (`handle_new_user()` trigger)
   - ✅ Balance stored in `account_balance` table
   - ✅ `top_up_balance()` function adds money
   - ✅ `deduct_balance()` function deducts money
   - ✅ Stripe integration adds balance on payment

2. **LiteLLM Key Creation**
   - ✅ `mintLiteLLMKey()` creates virtual keys
   - ✅ Keys stored in Supabase `api_keys` table
   - ✅ Keys provisioned on signup/login

### ❌ What's Missing
1. **LiteLLM Budget Not Set**
   - ❌ Virtual keys created WITHOUT `max_budget` parameter
   - ❌ LiteLLM doesn't know user's balance
   - ❌ No sync between Supabase balance and LiteLLM budget

2. **Budget Update Mechanism**
   - ❌ When user adds $20, LiteLLM key budget not updated
   - ❌ No function to update existing key's budget

---

## 🔧 Implementation Plan

### Phase 1: Add Budget to Key Creation ✅
**Goal**: Set initial $10 budget when creating LiteLLM keys

**Changes Needed:**
1. Update `mintLiteLLMKey()` to include `max_budget` parameter
2. Pass user's current balance from Supabase
3. Set `budget_duration` to prevent auto-reset

**Files to Modify:**
- `apps/web/src/server/litellm.ts`

---

### Phase 2: Create Budget Update Function ✅
**Goal**: Update LiteLLM key budget when user adds balance

**Changes Needed:**
1. Create `updateLiteLLMKeyBudget()` function
2. Call LiteLLM `/key/update` endpoint
3. Update budget to match Supabase balance

**Files to Modify:**
- `apps/web/src/server/litellm.ts`

---

### Phase 3: Trigger Budget Updates ✅
**Goal**: Automatically update LiteLLM budget when balance changes

**Changes Needed:**
1. Update `top_up_balance()` to trigger budget update
2. Create Supabase edge function or database trigger
3. Call budget update after Stripe payment

**Files to Modify:**
- `supabase/functions/stripe-webhook/index.ts`
- OR create new edge function: `supabase/functions/update-litellm-budget/index.ts`

---

### Phase 4: Handle Edge Cases ✅
**Goal**: Ensure system is robust

**Changes Needed:**
1. Handle case where LiteLLM key doesn't exist yet
2. Handle case where balance is $0
3. Add error logging and retry logic
4. Prevent negative budgets

---

## 📝 Detailed Implementation

### Step 1: Update `mintLiteLLMKey()` Function

**Current Code:**
```typescript
async function mintLiteLLMKey(user: User) {
  const response = await fetch(`${baseUrl}/manage/keys`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${adminKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      key_name: user.id,
      metadata: {
        user_id: user.id,
        email: user.email,
      },
    }),
  })
  // ...
}
```

**New Code:**
```typescript
async function mintLiteLLMKey(user: User, initialBudgetUsd: number = 10.0) {
  const response = await fetch(`${baseUrl}/manage/keys`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${adminKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      key_name: user.id,
      max_budget: initialBudgetUsd,
      budget_duration: null, // Don't auto-reset
      metadata: {
        user_id: user.id,
        email: user.email,
      },
    }),
  })
  // ...
}
```

---

### Step 2: Get User Balance Before Creating Key

**Update `provisionLiteLLMKeyForUser()`:**
```typescript
export async function provisionLiteLLMKeyForUser(user: User) {
  const supabase = createServiceClient()

  // Check if key already exists
  const existingKey = await supabase
    .from('api_keys')
    .select('id')
    .eq('user_id', user.id)
    .eq('name', LITELLM_VIRTUAL_KEY_NAME)
    .maybeSingle()

  if (existingKey.error) {
    throw new Error(existingKey.error.message)
  }

  if (existingKey.data) {
    return null
  }

  // Get user's current balance
  const { data: balanceData } = await supabase
    .from('account_balance')
    .select('balance_usd')
    .eq('user_id', user.id)
    .single()

  const currentBalance = balanceData?.balance_usd || 10.0

  // Create key with budget
  const plaintextKey = await mintLiteLLMKey(user, currentBalance)
  
  // ... rest of the code
}
```

---

### Step 3: Create Budget Update Function

**Add to `apps/web/src/server/litellm.ts`:**
```typescript
export async function updateLiteLLMKeyBudget(userId: string, newBudgetUsd: number) {
  const baseUrl = requireEnv(litellmBaseUrl, 'LITELLM_API_BASE_URL').replace(/\/$/, '')
  const adminKey = requireEnv(litellmAdminKey, 'LITELLM_ADMIN_KEY')

  const response = await fetch(`${baseUrl}/key/update`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${adminKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      key: userId, // key_name we used when creating
      max_budget: newBudgetUsd,
    }),
  })

  if (!response.ok) {
    const payload = await response.text()
    throw new Error(`LiteLLM budget update failed: ${payload}`)
  }

  return await response.json()
}
```

---

### Step 4: Update Stripe Webhook to Sync Budget

**Update `supabase/functions/stripe-webhook/index.ts`:**
```typescript
// After successfully adding balance
if (userId && amountUsd > 0) {
  // Add balance to user account
  const { error: balanceError } = await supabase.rpc('top_up_balance', {
    p_user_id: userId,
    p_amount_usd: amountUsd,
    p_description: `Added $${amountUsd.toFixed(2)} via Stripe`
  });

  if (balanceError) {
    console.error('Error updating balance:', balanceError);
    throw balanceError;
  }

  // Get new total balance
  const { data: balanceData } = await supabase
    .from('account_balance')
    .select('balance_usd')
    .eq('user_id', userId)
    .single();

  const newBalance = balanceData?.balance_usd || 0;

  // Update LiteLLM key budget
  try {
    const litellmUrl = Deno.env.get('LITELLM_API_BASE_URL');
    const litellmKey = Deno.env.get('LITELLM_ADMIN_KEY');

    if (litellmUrl && litellmKey) {
      const updateResponse = await fetch(`${litellmUrl}/key/update`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${litellmKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          key: userId,
          max_budget: newBalance,
        }),
      });

      if (updateResponse.ok) {
        console.log(`✅ Updated LiteLLM budget to $${newBalance}`);
      } else {
        console.error('Failed to update LiteLLM budget:', await updateResponse.text());
      }
    }
  } catch (error) {
    console.error('Error updating LiteLLM budget:', error);
    // Don't fail the webhook - balance was already added
  }
}
```

---

## 🧪 Testing Plan

### Test 1: New User Signup
1. Create new account
2. Check Supabase: `account_balance.balance_usd` = 10.00
3. Check LiteLLM key has `max_budget` = 10.00
4. Make AI request
5. Verify balance deducted in both systems

### Test 2: Add Balance
1. Login as existing user
2. Add $20 via Stripe
3. Check Supabase: balance = $30.00
4. Check LiteLLM key budget = $30.00
5. Make AI request
6. Verify deduction works

### Test 3: Edge Cases
1. User with no LiteLLM key yet
2. User with $0 balance
3. Multiple rapid balance updates
4. LiteLLM API temporarily down

---

## 📋 Implementation Checklist

### Phase 1: Key Creation with Budget
- [ ] Update `mintLiteLLMKey()` to accept budget parameter
- [ ] Add `max_budget` to LiteLLM API call
- [ ] Set `budget_duration: null`
- [ ] Update `provisionLiteLLMKeyForUser()` to get user balance
- [ ] Pass balance to `mintLiteLLMKey()`
- [ ] Test new user signup

### Phase 2: Budget Update Function
- [ ] Create `updateLiteLLMKeyBudget()` function
- [ ] Test function with curl
- [ ] Add error handling
- [ ] Add logging

### Phase 3: Stripe Webhook Integration
- [ ] Update `stripe-webhook` edge function
- [ ] Add LiteLLM budget update after balance top-up
- [ ] Add environment variables to edge function
- [ ] Test with Stripe test payment
- [ ] Verify budget updates

### Phase 4: Testing & Validation
- [ ] Test new user flow
- [ ] Test balance top-up flow
- [ ] Test AI request with budget
- [ ] Test budget exhaustion
- [ ] Test error cases
- [ ] Monitor logs

---

## 🚀 Deployment Order

1. **Update `litellm.ts`** (Phase 1 & 2)
2. **Deploy to Railway** (web app)
3. **Update `stripe-webhook`** (Phase 3)
4. **Deploy edge function** to Supabase
5. **Test end-to-end**

---

## 📊 Expected Behavior After Implementation

### New User Flow
```
1. User signs up
   ↓
2. Supabase trigger creates account_balance ($10)
   ↓
3. User logs in / desktop auth
   ↓
4. provisionLiteLLMKeyForUser() called
   ↓
5. Gets balance from Supabase ($10)
   ↓
6. Creates LiteLLM key with max_budget=$10
   ↓
7. User can make AI requests up to $10
```

### Balance Top-Up Flow
```
1. User adds $20 via Stripe
   ↓
2. Stripe webhook received
   ↓
3. top_up_balance() adds $20 to Supabase
   ↓
4. New balance = $30
   ↓
5. Update LiteLLM key budget to $30
   ↓
6. User can now make AI requests up to $30
```

---

## ✅ Success Criteria

- [x] New users get LiteLLM keys with $10 budget
- [ ] LiteLLM budget matches Supabase balance
- [ ] Adding balance updates LiteLLM budget
- [ ] AI requests respect budget limits
- [ ] Budget exhaustion handled gracefully
- [ ] All edge cases handled

---

## 🎯 Ready to Implement!

Let's start with Phase 1: Updating the key creation to include budget!

