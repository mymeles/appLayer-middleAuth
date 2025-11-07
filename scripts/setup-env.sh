#!/bin/bash

# Setup Environment Variables Script
# This script helps you set up your .env files

set -e

echo "🚀 Middle Auth - Environment Setup"
echo "======================================"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if .env already exists
if [ -f ".env" ]; then
    echo -e "${YELLOW}Warning: .env file already exists${NC}"
    read -p "Do you want to overwrite it? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo "Skipping .env creation"
    else
        cp .env.example .env
        echo -e "${GREEN}✓ Created .env from template${NC}"
    fi
else
    cp .env.example .env
    echo -e "${GREEN}✓ Created .env from template${NC}"
fi

# Check if apps/web/.env.local already exists
if [ -f "apps/web/.env.local" ]; then
    echo -e "${YELLOW}Warning: apps/web/.env.local file already exists${NC}"
    read -p "Do you want to overwrite it? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo "Skipping apps/web/.env.local creation"
    else
        cp apps/web/.env.local.example apps/web/.env.local
        echo -e "${GREEN}✓ Created apps/web/.env.local from template${NC}"
    fi
else
    cp apps/web/.env.local.example apps/web/.env.local
    echo -e "${GREEN}✓ Created apps/web/.env.local from template${NC}"
fi

echo ""
echo "======================================"
echo -e "${YELLOW}⚠️  NEXT STEPS:${NC}"
echo "======================================"
echo ""
echo "1. Go to https://app.supabase.com and create a new project"
echo "2. Wait for the project to be ready (~2 minutes)"
echo "3. Go to Project Settings → API"
echo "4. Copy your credentials and update these files:"
echo ""
echo -e "   ${GREEN}.env${NC}"
echo -e "   ${GREEN}apps/web/.env.local${NC}"
echo ""
echo "5. Run: ${GREEN}./scripts/link-supabase.sh${NC}"
echo ""
echo "======================================"
