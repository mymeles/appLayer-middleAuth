#!/bin/bash

# Run Database Migrations
# This script pushes your local migrations to your Supabase database

set -e

echo "📊 Middle Auth - Database Migrations"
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
    exit 1
fi

# Check if project is linked
if ! supabase projects list &> /dev/null; then
    echo -e "${RED}✗ Not logged in to Supabase${NC}"
    echo ""
    echo "Run: supabase login"
    exit 1
fi

echo -e "${YELLOW}This will run the following migrations:${NC}"
echo ""
echo "  1. 0001_init_schema.sql - Create tables and functions"
echo "  2. 0002_rls_policies.sql - Apply Row-Level Security"
echo ""

read -p "Do you want to continue? (y/N): " -n 1 -r
echo

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Cancelled"
    exit 0
fi

echo ""
echo "Running migrations..."
echo ""

# Push migrations to Supabase
supabase db push

if [ $? -eq 0 ]; then
    echo ""
    echo -e "${GREEN}✓ Migrations completed successfully!${NC}"
    echo ""
    echo "======================================"
    echo "Database Setup Complete"
    echo "======================================"
    echo ""
    echo "Created tables:"
    echo "  • profiles"
    echo "  • subscriptions"
    echo "  • usage_credits"
    echo ""
    echo "Created RPC functions:"
    echo "  • deduct_credits(amount)"
    echo "  • add_credits(amount)"
    echo "  • has_active_subscription()"
    echo ""
    echo "Applied Row-Level Security policies"
    echo ""
    echo "======================================"
    echo -e "${YELLOW}⚠️  NEXT STEPS:${NC}"
    echo "======================================"
    echo ""
    echo "1. Verify in Supabase Dashboard:"
    echo "   https://app.supabase.com/project/_/database/tables"
    echo ""
    echo "2. Run verification script:"
    echo "   ${GREEN}./scripts/verify-setup.sh${NC}"
    echo ""
    echo "3. Configure Auth providers (see MILESTONE-2.md)"
    echo ""
else
    echo ""
    echo -e "${RED}✗ Migration failed${NC}"
    echo ""
    echo "Common issues:"
    echo "  • Check if you're linked to the correct project"
    echo "  • Verify your database credentials"
    echo "  • Check for syntax errors in migration files"
    exit 1
fi
