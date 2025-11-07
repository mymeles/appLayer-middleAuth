#!/bin/bash

# Verify Supabase Setup
# This script checks if your Supabase database is set up correctly

set -e

echo "🔍 Middle Auth - Setup Verification"
echo "======================================"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if .env file exists
echo "Checking environment files..."
if [ -f ".env" ]; then
    echo -e "${GREEN}✓ .env exists${NC}"
else
    echo -e "${RED}✗ .env not found${NC}"
    echo "  Run: ./scripts/setup-env.sh"
fi

if [ -f "apps/web/.env.local" ]; then
    echo -e "${GREEN}✓ apps/web/.env.local exists${NC}"
else
    echo -e "${RED}✗ apps/web/.env.local not found${NC}"
fi

echo ""

# Check if Supabase CLI is installed
echo "Checking Supabase CLI..."
if command -v supabase &> /dev/null; then
    SUPABASE_VERSION=$(supabase --version)
    echo -e "${GREEN}✓ Supabase CLI installed${NC} ($SUPABASE_VERSION)"
else
    echo -e "${RED}✗ Supabase CLI not installed${NC}"
    echo "  Install: npm install -g supabase"
fi

echo ""

# Check Node.js version
echo "Checking Node.js..."
if command -v node &> /dev/null; then
    NODE_VERSION=$(node --version)
    echo -e "${GREEN}✓ Node.js installed${NC} ($NODE_VERSION)"
else
    echo -e "${RED}✗ Node.js not installed${NC}"
fi

echo ""

# Check PNPM
echo "Checking PNPM..."
if command -v pnpm &> /dev/null; then
    PNPM_VERSION=$(pnpm --version)
    echo -e "${GREEN}✓ PNPM installed${NC} (v$PNPM_VERSION)"
else
    echo -e "${RED}✗ PNPM not installed${NC}"
    echo "  Install: npm install -g pnpm"
fi

echo ""

# Check if dependencies are installed
echo "Checking project dependencies..."
if [ -d "node_modules" ]; then
    echo -e "${GREEN}✓ Root dependencies installed${NC}"
else
    echo -e "${YELLOW}⚠ Root dependencies not installed${NC}"
    echo "  Run: pnpm install"
fi

if [ -d "apps/web/node_modules" ]; then
    echo -e "${GREEN}✓ Web app dependencies installed${NC}"
else
    echo -e "${YELLOW}⚠ Web app dependencies not installed${NC}"
    echo "  Run: pnpm install"
fi

echo ""

# Check environment variables
echo "Checking environment variables..."

if [ -f ".env" ]; then
    if grep -q "your-project.supabase.co" ".env"; then
        echo -e "${YELLOW}⚠ .env still has placeholder values${NC}"
        echo "  Update with your actual Supabase credentials"
    else
        echo -e "${GREEN}✓ .env appears configured${NC}"
    fi
fi

echo ""

# Check if logged in to Supabase
echo "Checking Supabase connection..."
if command -v supabase &> /dev/null; then
    if supabase projects list &> /dev/null; then
        echo -e "${GREEN}✓ Logged in to Supabase${NC}"

        # Try to get project status
        if supabase status &> /dev/null; then
            echo -e "${GREEN}✓ Project linked${NC}"
        else
            echo -e "${YELLOW}⚠ Project not linked${NC}"
            echo "  Run: ./scripts/link-supabase.sh"
        fi
    else
        echo -e "${YELLOW}⚠ Not logged in to Supabase${NC}"
        echo "  Run: supabase login"
    fi
fi

echo ""
echo "======================================"
echo "Verification Complete"
echo "======================================"
echo ""
echo "If all checks passed, you're ready to:"
echo "  1. Start development: ${GREEN}pnpm dev:web${NC}"
echo "  2. Continue to Milestone 3 (Stripe setup)"
echo ""
