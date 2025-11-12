#!/bin/bash

# Test script to verify LiteLLM key is in the callback URL during fresh login
# This will sign out the user first, then test the authentication flow

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo ""
echo "╔════════════════════════════════════════════════════════════╗"
echo "║                                                            ║"
echo "║     Fresh Login LiteLLM Key Test                          ║"
echo "║                                                            ║"
echo "╔════════════════════════════════════════════════════════════╗"
echo ""

# Load environment
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
fi

APP_URL="https://hopeful-nurturing-production.up.railway.app"

echo -e "${YELLOW}⚠️  IMPORTANT: This test requires you to sign in manually${NC}"
echo -e "${YELLOW}   We'll monitor the callback URL to see if litellm_key is present${NC}"
echo ""

# Generate state token
STATE=$(openssl rand -hex 32)
echo -e "${BLUE}▶ Generated state token: ${STATE:0:20}...${NC}"
echo ""

# Start callback server
echo -e "${BLUE}▶ Starting callback server on port 8889...${NC}"

# Create a temporary file to store the callback
CALLBACK_FILE=$(mktemp)

# Start server in background
(
    while true; do
        RESPONSE=$(echo -e "HTTP/1.1 200 OK\r\nContent-Type: text/html\r\n\r\n<html><body><h1>Authentication Received!</h1><p>You can close this window.</p></body></html>" | nc -l 8889)
        echo "$RESPONSE" > "$CALLBACK_FILE"
        
        # Extract the GET line
        GET_LINE=$(echo "$RESPONSE" | grep "^GET " | head -1)
        if [ -n "$GET_LINE" ]; then
            echo "$GET_LINE" >> "$CALLBACK_FILE.log"
            break
        fi
    done
) &
SERVER_PID=$!

echo -e "${GREEN}✓ Callback server started (PID: $SERVER_PID)${NC}"
echo ""

# Build auth URL
AUTH_URL="${APP_URL}/auth/desktop?state=${STATE}&return_url=http://localhost:8889/callback"

echo -e "${BLUE}▶ Opening browser to authentication page...${NC}"
echo -e "${BLUE}  URL: $AUTH_URL${NC}"
echo ""

# Open browser
if command -v open &> /dev/null; then
    open "$AUTH_URL"
elif command -v xdg-open &> /dev/null; then
    xdg-open "$AUTH_URL"
else
    echo -e "${YELLOW}⚠️  Could not open browser automatically${NC}"
    echo -e "${YELLOW}   Please open this URL manually: $AUTH_URL${NC}"
fi

echo -e "${YELLOW}⏳ Waiting for authentication callback (timeout: 120 seconds)...${NC}"
echo -e "${YELLOW}   Please sign in using the browser window${NC}"
echo ""

# Wait for callback (max 120 seconds)
TIMEOUT=120
ELAPSED=0

while [ $ELAPSED -lt $TIMEOUT ]; do
    if [ -f "$CALLBACK_FILE.log" ]; then
        break
    fi
    sleep 1
    ELAPSED=$((ELAPSED + 1))
    
    # Show progress every 10 seconds
    if [ $((ELAPSED % 10)) -eq 0 ]; then
        echo -e "${BLUE}  Still waiting... (${ELAPSED}s elapsed)${NC}"
    fi
done

# Kill the server
kill $SERVER_PID 2>/dev/null || true

if [ ! -f "$CALLBACK_FILE.log" ]; then
    echo -e "${RED}❌ Timeout: No callback received${NC}"
    rm -f "$CALLBACK_FILE" "$CALLBACK_FILE.log"
    exit 1
fi

echo -e "${GREEN}✓ Callback received!${NC}"
echo ""

# Parse the callback URL
CALLBACK_URL=$(cat "$CALLBACK_FILE.log" | grep "^GET " | cut -d' ' -f2)

echo "╔════════════════════════════════════════════════════════════╗"
echo "║              Raw Callback URL                              ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""
echo "$CALLBACK_URL"
echo ""

# Check for litellm_key parameter
echo "╔════════════════════════════════════════════════════════════╗"
echo "║              Parameter Check                               ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""

# Extract parameters
if echo "$CALLBACK_URL" | grep -q "litellm_key="; then
    echo -e "${GREEN}✅ litellm_key parameter FOUND in callback URL!${NC}"
    echo ""
    
    # Extract and display the key (masked)
    LITELLM_KEY=$(echo "$CALLBACK_URL" | grep -o "litellm_key=[^&]*" | cut -d'=' -f2 | head -1)
    MASKED_KEY="${LITELLM_KEY:0:20}...${LITELLM_KEY: -10}"
    echo -e "${GREEN}  Key: $MASKED_KEY${NC}"
    echo ""
else
    echo -e "${RED}❌ litellm_key parameter NOT FOUND in callback URL${NC}"
    echo ""
    echo -e "${YELLOW}This means the desktop callback route is not passing the key!${NC}"
    echo ""
fi

# Check other parameters
echo -e "${BLUE}Other parameters found:${NC}"
for param in access_token refresh_token expires_at user_id email state; do
    if echo "$CALLBACK_URL" | grep -q "${param}="; then
        echo -e "${GREEN}  ✓ $param${NC}"
    else
        echo -e "${RED}  ✗ $param${NC}"
    fi
done
echo ""

# Cleanup
rm -f "$CALLBACK_FILE" "$CALLBACK_FILE.log"

echo "╔════════════════════════════════════════════════════════════╗"
echo "║                    Test Complete                           ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""

if echo "$CALLBACK_URL" | grep -q "litellm_key="; then
    echo -e "${GREEN}✅ SUCCESS: LiteLLM key is being passed in the callback URL!${NC}"
    echo ""
    echo -e "${GREEN}The desktop authentication flow is working correctly.${NC}"
else
    echo -e "${RED}❌ FAILURE: LiteLLM key is NOT in the callback URL${NC}"
    echo ""
    echo -e "${YELLOW}Possible issues:${NC}"
    echo -e "${YELLOW}1. User was already authenticated (skipped /auth/desktop/callback)${NC}"
    echo -e "${YELLOW}2. Desktop callback route failed to provision/fetch the key${NC}"
    echo -e "${YELLOW}3. Key was not passed in the redirect${NC}"
    echo ""
    echo -e "${YELLOW}Check the server logs for errors in /auth/desktop/callback${NC}"
fi
echo ""

