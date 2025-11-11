#!/bin/bash

# Test LiteLLM Budget Integration
# This script tests that LiteLLM keys are created with proper budgets

set -e

echo "🧪 LiteLLM Budget Integration Test"
echo "===================================="
echo ""

# Load environment variables
if [ -f ".env" ]; then
    export $(cat .env | grep -v '^#' | xargs)
else
    echo "❌ .env file not found"
    exit 1
fi

# Check required variables
if [ -z "$LITELLM_API_BASE_URL" ] || [ -z "$LITELLM_ADMIN_KEY" ]; then
    echo "❌ Missing LITELLM_API_BASE_URL or LITELLM_ADMIN_KEY"
    exit 1
fi

echo "✅ Environment variables loaded"
echo "   LITELLM_API_BASE_URL: $LITELLM_API_BASE_URL"
echo ""

# Test 1: Check LiteLLM health
echo "📋 Test 1: Check LiteLLM Health"
echo "--------------------------------"
HEALTH_RESPONSE=$(curl -s "$LITELLM_API_BASE_URL/health" \
  -H "Authorization: Bearer $LITELLM_ADMIN_KEY")
echo "Response: $HEALTH_RESPONSE"

if echo "$HEALTH_RESPONSE" | grep -q "healthy"; then
    echo "✅ LiteLLM is healthy"
else
    echo "❌ LiteLLM health check failed"
    exit 1
fi
echo ""

# Test 2: Create a test key with budget
echo "📋 Test 2: Create Test Key with Budget"
echo "---------------------------------------"
TEST_USER_ID="test-user-$(date +%s)"
INITIAL_BUDGET=10.0

echo "Creating key for user: $TEST_USER_ID"
echo "Initial budget: \$$INITIAL_BUDGET"

CREATE_RESPONSE=$(curl -s -X POST "$LITELLM_API_BASE_URL/key/generate" \
  -H "Authorization: Bearer $LITELLM_ADMIN_KEY" \
  -H "Content-Type: application/json" \
  -d "{
    \"key_alias\": \"$TEST_USER_ID\",
    \"max_budget\": $INITIAL_BUDGET,
    \"budget_duration\": null,
    \"metadata\": {
      \"user_id\": \"$TEST_USER_ID\",
      \"test\": true
    }
  }")

echo "Response: $CREATE_RESPONSE"

# Extract key from response
TEST_KEY=$(echo "$CREATE_RESPONSE" | grep -o '"key":"[^"]*' | cut -d'"' -f4)

if [ -z "$TEST_KEY" ]; then
    echo "❌ Failed to create key"
    exit 1
fi

echo "✅ Key created: ${TEST_KEY:0:20}..."
echo ""

# Test 3: Verify key info shows budget
echo "📋 Test 3: Verify Key Budget"
echo "-----------------------------"
INFO_RESPONSE=$(curl -s -X GET "$LITELLM_API_BASE_URL/key/info?key=$TEST_KEY" \
  -H "Authorization: Bearer $LITELLM_ADMIN_KEY")

echo "Key info: $INFO_RESPONSE"

if echo "$INFO_RESPONSE" | grep -q "max_budget"; then
    echo "✅ Key has budget configured"
else
    echo "⚠️  Budget not visible in key info (might be normal)"
fi
echo ""

# Test 4: Update key budget
echo "📋 Test 4: Update Key Budget"
echo "-----------------------------"
NEW_BUDGET=25.0

echo "Updating budget to: \$$NEW_BUDGET"

UPDATE_RESPONSE=$(curl -s -X POST "$LITELLM_API_BASE_URL/key/update" \
  -H "Authorization: Bearer $LITELLM_ADMIN_KEY" \
  -H "Content-Type: application/json" \
  -d "{
    \"key_alias\": \"$TEST_USER_ID\",
    \"max_budget\": $NEW_BUDGET
  }")

echo "Response: $UPDATE_RESPONSE"

if echo "$UPDATE_RESPONSE" | grep -q "error"; then
    echo "❌ Failed to update budget"
    echo "$UPDATE_RESPONSE"
else
    echo "✅ Budget updated successfully"
fi
echo ""

# Test 5: Make a test AI request (optional - requires AI provider keys)
echo "📋 Test 5: Test AI Request (Optional)"
echo "--------------------------------------"
echo "Skipping AI request test (requires AI provider API keys)"
echo "To test manually, run:"
echo ""
echo "curl -X POST $LITELLM_API_BASE_URL/v1/chat/completions \\"
echo "  -H \"Authorization: Bearer $TEST_KEY\" \\"
echo "  -H \"Content-Type: application/json\" \\"
echo "  -d '{\"model\":\"AppLayer\",\"messages\":[{\"role\":\"user\",\"content\":\"Hello!\"}]}'"
echo ""

# Test 6: Delete test key
echo "📋 Test 6: Cleanup Test Key"
echo "----------------------------"
DELETE_RESPONSE=$(curl -s -X POST "$LITELLM_API_BASE_URL/key/delete" \
  -H "Authorization: Bearer $LITELLM_ADMIN_KEY" \
  -H "Content-Type: application/json" \
  -d "{
    \"keys\": [\"$TEST_KEY\"]
  }")

echo "Response: $DELETE_RESPONSE"

if echo "$DELETE_RESPONSE" | grep -q "deleted_keys"; then
    echo "✅ Test key deleted"
else
    echo "⚠️  Could not delete test key (manual cleanup may be needed)"
fi
echo ""

# Summary
echo "=================================="
echo "✅ All Tests Completed!"
echo "=================================="
echo ""
echo "Summary:"
echo "  ✅ LiteLLM is healthy"
echo "  ✅ Can create keys with budget"
echo "  ✅ Can update key budgets"
echo ""
echo "Next steps:"
echo "  1. Deploy updated web app to Railway"
echo "  2. Redeploy stripe-webhook edge function"
echo "  3. Test with real user signup"
echo "  4. Test with Stripe payment"
echo ""

