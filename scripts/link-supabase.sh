#!/bin/bash

# Link Supabase Project and Run Migrations
# This script links your local project to your Supabase project and runs migrations

set -e

echo "🔗 Middle Auth - Supabase Project Linking"
echo "======================================"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if Supabase CLI is installed
if ! command -v supabase &> /dev/null; then
    echo -e "${RED}✗ Supabase CLI is not installed${NC}"
    echo ""
    echo "Install it with:"
    echo "  npm install -g supabase"
    echo "  or"
    echo "  brew install supabase/tap/supabase"
    echo ""
    exit 1
fi

echo -e "${GREEN}✓ Supabase CLI is installed${NC}"
echo ""

# Check if already linked
if [ -f ".git/config" ] && grep -q "supabase" ".git/config" 2>/dev/null; then
    echo -e "${YELLOW}Project appears to be already linked${NC}"
    read -p "Do you want to re-link? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo "Skipping linking"
        exit 0
    fi
fi

echo "To link your project, you need your Project Reference ID"
echo "Find it at: https://app.supabase.com/project/_/settings/general"
echo ""
echo "It looks like: abcdefghijklmnop"
echo ""

read -p "Enter your Supabase Project Reference ID: " PROJECT_REF

if [ -z "$PROJECT_REF" ]; then
    echo -e "${RED}✗ Project Reference ID is required${NC}"
    exit 1
fi

echo ""
echo "Linking to project: $PROJECT_REF"
echo ""

# Link the project
supabase link --project-ref "$PROJECT_REF"

if [ $? -eq 0 ]; then
    echo ""
    echo -e "${GREEN}✓ Successfully linked to Supabase project${NC}"
    echo ""
    echo "======================================"
    echo -e "${YELLOW}⚠️  NEXT STEPS:${NC}"
    echo "======================================"
    echo ""
    echo "Run migrations with:"
    echo "  ${GREEN}./scripts/run-migrations.sh${NC}"
    echo ""
else
    echo ""
    echo -e "${RED}✗ Failed to link project${NC}"
    echo "Please check your Project Reference ID and try again"
    exit 1
fi
