#!/bin/bash

# Test script to verify LiteLLM key is in the desktop callback URL
# This script checks the actual callback route to see if it includes the litellm_key parameter

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo ""
echo "╔════════════════════════════════════════════════════════════╗"
echo "║                                                            ║"
echo "║     LiteLLM Key in Callback URL Test                      ║"
echo "║                                                            ║"
echo "╔════════════════════════════════════════════════════════════╗"
echo ""

# Load environment variables
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
elif [ -f .env.local ]; then
    export $(cat .env.local | grep -v '^#' | xargs)
fi

# Check if we have the required environment variables
if [ -z "$NEXT_PUBLIC_SUPABASE_URL" ]; then
    echo -e "${RED}❌ NEXT_PUBLIC_SUPABASE_URL not set${NC}"
    exit 1
fi

if [ -z "$SUPABASE_SERVICE_ROLE_KEY" ]; then
    echo -e "${RED}❌ SUPABASE_SERVICE_ROLE_KEY not set${NC}"
    exit 1
fi

# Get the deployed app URL (Railway)
APP_URL="https://hopeful-nurturing-production.up.railway.app"

echo -e "${BLUE}ℹ Testing callback route: ${APP_URL}/auth/desktop/callback${NC}"
echo ""

# Test 1: Check if callback route exists
echo -e "${YELLOW}▶ Test 1: Checking if callback route is accessible...${NC}"
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "${APP_URL}/auth/desktop/callback")

if [ "$HTTP_CODE" = "302" ] || [ "$HTTP_CODE" = "307" ]; then
    echo -e "${GREEN}✓ Callback route exists (redirect: $HTTP_CODE)${NC}"
else
    echo -e "${RED}❌ Unexpected status code: $HTTP_CODE${NC}"
fi
echo ""

# Test 2: Check the redirect location
echo -e "${YELLOW}▶ Test 2: Checking redirect location...${NC}"
REDIRECT_LOCATION=$(curl -s -I "${APP_URL}/auth/desktop/callback" | grep -i "location:" | cut -d' ' -f2 | tr -d '\r')

if [ -n "$REDIRECT_LOCATION" ]; then
    echo -e "${GREEN}✓ Redirect location: $REDIRECT_LOCATION${NC}"
    
    # Check if litellm_key is in the redirect URL
    if echo "$REDIRECT_LOCATION" | grep -q "litellm_key="; then
        echo -e "${GREEN}✓ litellm_key parameter found in redirect URL!${NC}"
    else
        echo -e "${YELLOW}⚠ litellm_key parameter NOT found in redirect URL${NC}"
        echo -e "${YELLOW}  This is expected if no auth code is provided${NC}"
    fi
else
    echo -e "${YELLOW}⚠ No redirect location found${NC}"
fi
echo ""

# Test 3: Check with a test user
echo -e "${YELLOW}▶ Test 3: Checking database for existing keys...${NC}"

# Query Supabase to check if users have litellm_key in profiles
QUERY_RESULT=$(curl -s -X POST "${NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/check_litellm_keys" \
    -H "apikey: ${SUPABASE_SERVICE_ROLE_KEY}" \
    -H "Authorization: Bearer ${SUPABASE_SERVICE_ROLE_KEY}" \
    -H "Content-Type: application/json" 2>/dev/null || echo "")

# Alternative: Direct query to profiles table
PROFILES_WITH_KEYS=$(curl -s -X GET "${NEXT_PUBLIC_SUPABASE_URL}/rest/v1/profiles?select=user_id,litellm_key&litellm_key=not.is.null&limit=5" \
    -H "apikey: ${SUPABASE_SERVICE_ROLE_KEY}" \
    -H "Authorization: Bearer ${SUPABASE_SERVICE_ROLE_KEY}" \
    -H "Content-Type: application/json")

if echo "$PROFILES_WITH_KEYS" | grep -q "user_id"; then
    KEY_COUNT=$(echo "$PROFILES_WITH_KEYS" | grep -o "user_id" | wc -l | tr -d ' ')
    echo -e "${GREEN}✓ Found $KEY_COUNT users with LiteLLM keys in database${NC}"
    
    # Show first key (masked)
    FIRST_KEY=$(echo "$PROFILES_WITH_KEYS" | grep -o '"litellm_key":"[^"]*"' | head -1 | cut -d'"' -f4)
    if [ -n "$FIRST_KEY" ]; then
        MASKED_KEY="${FIRST_KEY:0:15}...${FIRST_KEY: -5}"
        echo -e "${BLUE}  Sample key: $MASKED_KEY${NC}"
    fi
else
    echo -e "${YELLOW}⚠ No users with LiteLLM keys found${NC}"
fi
echo ""

# Test 4: Check api_keys table
echo -e "${YELLOW}▶ Test 4: Checking api_keys table...${NC}"

API_KEYS=$(curl -s -X GET "${NEXT_PUBLIC_SUPABASE_URL}/rest/v1/api_keys?select=user_id,name,key_prefix&name=eq.LiteLLM%20Virtual%20Key&limit=5" \
    -H "apikey: ${SUPABASE_SERVICE_ROLE_KEY}" \
    -H "Authorization: Bearer ${SUPABASE_SERVICE_ROLE_KEY}" \
    -H "Content-Type: application/json")

if echo "$API_KEYS" | grep -q "user_id"; then
    API_KEY_COUNT=$(echo "$API_KEYS" | grep -o "user_id" | wc -l | tr -d ' ')
    echo -e "${GREEN}✓ Found $API_KEY_COUNT LiteLLM Virtual Keys in api_keys table${NC}"
else
    echo -e "${YELLOW}⚠ No LiteLLM Virtual Keys found in api_keys table${NC}"
fi
echo ""

# Test 5: Check for data consistency
echo -e "${YELLOW}▶ Test 5: Checking for data consistency issues...${NC}"

# Get all users with api_keys records
USERS_WITH_API_KEYS=$(curl -s -X GET "${NEXT_PUBLIC_SUPABASE_URL}/rest/v1/api_keys?select=user_id&name=eq.LiteLLM%20Virtual%20Key" \
    -H "apikey: ${SUPABASE_SERVICE_ROLE_KEY}" \
    -H "Authorization: Bearer ${SUPABASE_SERVICE_ROLE_KEY}" \
    -H "Content-Type: application/json" | grep -o '"user_id":"[^"]*"' | cut -d'"' -f4)

INCONSISTENT_COUNT=0

for user_id in $USERS_WITH_API_KEYS; do
    # Check if this user has litellm_key in profiles
    PROFILE_KEY=$(curl -s -X GET "${NEXT_PUBLIC_SUPABASE_URL}/rest/v1/profiles?select=litellm_key&user_id=eq.$user_id" \
        -H "apikey: ${SUPABASE_SERVICE_ROLE_KEY}" \
        -H "Authorization: Bearer ${SUPABASE_SERVICE_ROLE_KEY}" \
        -H "Content-Type: application/json" | grep -o '"litellm_key":[^,}]*' | cut -d':' -f2)
    
    if [ "$PROFILE_KEY" = "null" ] || [ -z "$PROFILE_KEY" ]; then
        INCONSISTENT_COUNT=$((INCONSISTENT_COUNT + 1))
        echo -e "${RED}  ❌ User $user_id has api_keys record but NULL profiles.litellm_key${NC}"
    fi
done

if [ $INCONSISTENT_COUNT -eq 0 ]; then
    echo -e "${GREEN}✓ No data consistency issues found${NC}"
else
    echo -e "${RED}❌ Found $INCONSISTENT_COUNT users with data inconsistency${NC}"
    echo -e "${YELLOW}  These users will not receive LiteLLM key in desktop auth${NC}"
fi
echo ""

# Summary
echo "╔════════════════════════════════════════════════════════════╗"
echo "║                    Test Summary                            ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""
echo -e "${BLUE}To verify the key is in the callback URL:${NC}"
echo -e "${BLUE}1. Sign out from the web app${NC}"
echo -e "${BLUE}2. Run the desktop auth test: ./scripts/test-desktop-auth.sh${NC}"
echo -e "${BLUE}3. Look for 'litellm_key' in the raw callback URL${NC}"
echo ""
echo -e "${BLUE}Expected flow:${NC}"
echo -e "${BLUE}  User signs in → /auth/desktop/callback → provisions key${NC}"
echo -e "${BLUE}  → redirects to /auth/desktop?litellm_key=sk-...${NC}"
echo -e "${BLUE}  → desktop page passes key to desktop app${NC}"
echo ""

if [ $INCONSISTENT_COUNT -gt 0 ]; then
    echo -e "${YELLOW}⚠ WARNING: Data inconsistency detected!${NC}"
    echo -e "${YELLOW}  Run this to fix:${NC}"
    echo -e "${YELLOW}  DELETE FROM api_keys WHERE name = 'LiteLLM Virtual Key' AND user_id IN (${NC}"
    echo -e "${YELLOW}    SELECT user_id FROM api_keys WHERE name = 'LiteLLM Virtual Key'${NC}"
    echo -e "${YELLOW}    EXCEPT${NC}"
    echo -e "${YELLOW}    SELECT user_id FROM profiles WHERE litellm_key IS NOT NULL${NC}"
    echo -e "${YELLOW}  );${NC}"
    echo ""
fi

echo -e "${GREEN}✓ Test complete!${NC}"
echo ""

