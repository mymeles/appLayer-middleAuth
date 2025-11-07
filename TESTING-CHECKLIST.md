# Testing Checklist - Complete Flow

## ✅ Before You Start Testing

Make sure:
- [ ] Dev server is running: `npm run dev` in `apps/web/`
- [ ] Visit: http://localhost:3000
- [ ] Supabase migrations applied (database tables exist)
- [ ] `.env` and `apps/web/.env.local` configured

---

## 🧪 Test Sequence

### 1. Authentication Flow

**Sign Up:**
- [ ] Go to http://localhost:3000
- [ ] Click "Sign Up"
- [ ] Enter email: `test@example.com`
- [ ] Enter password: (your choice)
- [ ] Click "Sign up"
- [ ] ✅ Should redirect to `/dashboard`
- [ ] ✅ Should see welcome message
- [ ] ✅ Should see 100 credits (initial balance)

**Sign Out:**
- [ ] Click "Sign Out" button
- [ ] ✅ Should redirect to home page
- [ ] ✅ Should see "Sign In" and "Sign Up" buttons again

**Sign In:**
- [ ] Click "Sign In"
- [ ] Enter your credentials
- [ ] ✅ Should redirect to `/dashboard`
- [ ] ✅ Session persisted (refresh page - should stay logged in)

---

### 2. Dashboard

**Visit:** http://localhost:3000/dashboard

Check:
- [ ] ✅ Welcome message shows your email
- [ ] ✅ Plan shows "Free"
- [ ] ✅ Credits shows "100" (or current balance)
- [ ] ✅ Account email visible
- [ ] ✅ Member since date visible
- [ ] ✅ Three quick action cards:
  - 🔑 API Keys
  - 💳 Add Credits
  - 📊 Usage Stats

**Test Quick Actions:**
- [ ] Click each card
- [ ] ✅ Should navigate to correct pages

---

### 3. API Keys Management

**Visit:** http://localhost:3000/api-keys

**Create First API Key:**
- [ ] Click "+ Create New Key"
- [ ] Enter name: "Test API Key"
- [ ] Click "Create Key"
- [ ] ✅ Modal shows the full API key (starts with `sk_live_`)
- [ ] ⚠️ **IMPORTANT:** Copy the key (you won't see it again!)
- [ ] Save it somewhere temporarily for testing
- [ ] Click "Done"

**Verify Key Created:**
- [ ] ✅ Key appears in list
- [ ] ✅ Shows "Active" badge
- [ ] ✅ Shows creation date
- [ ] ✅ Shows "Last used: Never"
- [ ] ✅ Shows prefix (e.g., "sk_live_abc123...")

**Create Second Key:**
- [ ] Repeat process with name "Production Key"
- [ ] ✅ Now have 2 keys

**Test Revoke:**
- [ ] Click "Revoke" on one key
- [ ] Confirm in dialog
- [ ] ✅ Status changes to "Revoked"
- [ ] ✅ Badge turns red
- [ ] ✅ "Revoke" button disappears

---

### 4. Credits & Billing

**Visit:** http://localhost:3000/billing

**Check Current Balance:**
- [ ] ✅ Large number showing "100" credits
- [ ] ✅ Beautiful gradient card
- [ ] ✅ Shows "API credits" label

**Quick Top-Up Buttons:**
- [ ] ✅ See 5 buttons: $10, $25, $50, $100, $250
- [ ] ✅ "$50" marked as "Popular"
- [ ] ✅ Bonus credits shown for $50+

**Test Custom Amount:**
- [ ] Enter "15" in custom amount field
- [ ] ✅ Should show "You'll receive 1,500 credits"
- [ ] Try entering "5" (too low)
- [ ] Click "Add Credits"
- [ ] ✅ Should show error about minimum $10

**Test Checkout Flow (if Stripe configured):**
- [ ] Click "$10" button
- [ ] ✅ Should redirect to Stripe Checkout
- [ ] ⚠️ **If not configured yet:**
  - You'll get an error
  - This is expected
  - Continue to Milestone 3 setup (Stripe)

**Transaction History:**
- [ ] Scroll down to "Transaction History"
- [ ] ✅ Should see "No transactions yet" (if haven't topped up)
- [ ] Or see your transactions with:
  - Date
  - Description
  - Type badge (top_up/usage)
  - Amount (green for +, red for -)

---

### 5. Usage Dashboard

**Visit:** http://localhost:3000/usage

**Empty State (No Usage Yet):**
- [ ] ✅ Three stat cards show:
  - Total Calls: 0
  - Credits Used: 0
  - Avg per Call: 0
- [ ] ✅ "No Usage Yet" message
- [ ] ✅ Button to "View API Keys"

**Period Selector:**
- [ ] Click dropdown (Last 7 days / 30 days / 90 days)
- [ ] ✅ Changes work

**Export Button:**
- [ ] Click "Export CSV"
- [ ] ✅ Shows "No data to export" (if no usage)

---

### 6. Navigation Flow

**Test All Links:**

From Dashboard:
- [ ] Click "🔑 API Keys" → goes to `/api-keys`
- [ ] Click "💳 Add Credits" → goes to `/billing`
- [ ] Click "📊 Usage Stats" → goes to `/usage`

From Each Page:
- [ ] Click "← Back" → returns to `/dashboard`

From Top Nav:
- [ ] Click "Sign Out" → goes to home page

---

### 7. Database Verification

**Check Supabase Dashboard:**

Visit: https://app.supabase.com/project/nrtoqnbedpzyfrkixnzo/editor

**Tables to Check:**

1. **profiles**
   - [ ] ✅ Your user exists
   - [ ] ✅ Has display_name (your email)
   - [ ] ✅ plan = 'free'

2. **usage_credits**
   - [ ] ✅ Your user exists
   - [ ] ✅ credits = 100

3. **api_keys**
   - [ ] ✅ Your API keys exist
   - [ ] ✅ key_hash is populated (not plain key!)
   - [ ] ✅ is_active = true (for active keys)
   - [ ] ✅ is_active = false (for revoked keys)

4. **credit_transactions**
   - [ ] ✅ Initial "Added 100 credits" transaction exists
   - [ ] ✅ Type = 'bonus' or 'top_up'

5. **usage_logs**
   - [ ] Empty (no API calls made yet)

---

## 🔐 Security Tests

### Test Protected Routes

**When Logged Out:**
- [ ] Try visiting `/dashboard` directly
- [ ] ✅ Should redirect to `/login`

- [ ] Try visiting `/api-keys` directly
- [ ] ✅ Should redirect to `/login`

- [ ] Try visiting `/billing` directly
- [ ] ✅ Should redirect to `/login`

**Session Persistence:**
- [ ] Log in
- [ ] Refresh the page
- [ ] ✅ Should stay logged in (not redirect)

- [ ] Close tab and reopen
- [ ] Visit site again
- [ ] ✅ Should still be logged in

---

## 🚫 Error Handling Tests

### API Keys Page

**Invalid Operations:**
- [ ] Try creating key with empty name
- [ ] ✅ Should prevent/warn

- [ ] Try revoking already-revoked key
- [ ] ✅ Revoke button should be hidden

### Billing Page

**Invalid Amounts:**
- [ ] Try entering "abc" in custom amount
- [ ] ✅ Should prevent non-numbers

- [ ] Try entering "9999999"
- [ ] ✅ Should enforce max $10,000

---

## 📱 Responsive Design Tests

**Test on Different Screen Sizes:**

**Desktop (1920x1080):**
- [ ] ✅ All pages layout correctly
- [ ] ✅ Cards in proper grids

**Tablet (768x1024):**
- [ ] ✅ Cards stack appropriately
- [ ] ✅ Navigation readable

**Mobile (375x667):**
- [ ] ✅ All content accessible
- [ ] ✅ Buttons not cut off
- [ ] ✅ Forms usable

---

## 🎨 Visual Tests

**Dark Mode:**
- [ ] Check system dark mode setting
- [ ] ✅ Site respects dark mode
- [ ] ✅ Text readable
- [ ] ✅ Colors appropriate

**Loading States:**
- [ ] Hard refresh pages
- [ ] ✅ See loading spinners
- [ ] ✅ No flash of wrong content

---

## ⚡ Performance Tests

**Page Load Times:**
- [ ] Dashboard loads in < 2 seconds
- [ ] API Keys page loads in < 2 seconds
- [ ] Billing page loads in < 2 seconds
- [ ] Usage page loads in < 2 seconds

---

## 🐛 Common Issues & Solutions

### Issue: Can't see new pages
**Solution:** Hard refresh (Cmd/Ctrl + Shift + R)

### Issue: API key creation fails
**Solution:** Check browser console for errors

### Issue: Database tables don't exist
**Solution:** Run migrations: `supabase db push`

### Issue: Credits don't show
**Solution:** Check `usage_credits` table in Supabase Dashboard

### Issue: Redirects not working
**Solution:** Check that AuthContext is wrapping app in layout.tsx

---

## ✅ All Tests Passed?

If all tests above pass, you're ready for:

**Milestone 3 - Stripe Setup:**
1. Create Stripe account
2. Get API keys
3. Deploy Edge Functions
4. Configure webhook
5. Test real payments!

**Or continue building:**
1. Your actual API (see API-IMPLEMENTATION-GUIDE.md)
2. More features (profile editing, team management, etc.)

---

## 📊 Success Criteria

### Core Features Working ✓
- [x] User can sign up
- [x] User can log in
- [x] Session persists
- [x] Dashboard shows data
- [x] Can create API keys
- [x] Can revoke API keys
- [x] Credits page loads
- [x] Usage page loads
- [x] All navigation works
- [x] Sign out works

### Database Verified ✓
- [x] All tables exist
- [x] RLS policies active
- [x] RPC functions work
- [x] Data populates correctly

### Security Tested ✓
- [x] Protected routes work
- [x] Authentication enforced
- [x] API keys hashed
- [x] RLS prevents cross-user access

**If all checked → READY TO PROCEED! 🎉**
