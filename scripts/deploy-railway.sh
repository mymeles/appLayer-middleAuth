#!/bin/bash

# Deploy MiddleAuth to Railway
# This script helps you deploy the web app to Railway

set -e

echo "🚀 MiddleAuth Railway Deployment Script"
echo "========================================"
echo ""

# Check if Railway CLI is installed
if ! command -v railway &> /dev/null; then
    echo "❌ Railway CLI is not installed"
    echo ""
    echo "Install it with:"
    echo "  brew install railway"
    echo "  or"
    echo "  npm install -g @railway/cli"
    echo ""
    exit 1
fi

echo "✅ Railway CLI is installed"
echo ""

# Check if logged in
if ! railway whoami &> /dev/null; then
    echo "🔐 Not logged in to Railway. Logging in..."
    railway login
else
    echo "✅ Already logged in to Railway"
    railway whoami
fi

echo ""
echo "📋 Deployment Options:"
echo "  1. Deploy to new Railway project"
echo "  2. Deploy to existing Railway project"
echo "  3. Just set environment variables"
echo "  4. Exit"
echo ""

read -p "Choose option (1-4): " option

case $option in
    1)
        echo ""
        echo "🆕 Creating new Railway project..."
        railway init
        echo ""
        echo "✅ Project created!"
        echo ""
        echo "📦 Deploying..."
        railway up
        echo ""
        echo "✅ Deployed!"
        echo ""
        echo "🌐 Generating domain..."
        railway domain
        ;;
    2)
        echo ""
        echo "🔗 Linking to existing project..."
        railway link
        echo ""
        echo "📦 Deploying..."
        railway up
        ;;
    3)
        echo ""
        echo "⚙️ Setting environment variables..."
        if [ -f ".env" ]; then
            echo "Found .env file. Setting variables..."
            railway variables set --from-file .env
            echo "✅ Variables set!"
        else
            echo "❌ No .env file found"
            echo "Create .env file first or set variables manually in Railway Dashboard"
        fi
        ;;
    4)
        echo "👋 Exiting..."
        exit 0
        ;;
    *)
        echo "❌ Invalid option"
        exit 1
        ;;
esac

echo ""
echo "✅ Deployment Complete!"
echo ""
echo "📝 Next Steps:"
echo "  1. Set environment variables (if not done):"
echo "     railway variables set --from-file .env"
echo ""
echo "  2. Generate domain (if not done):"
echo "     railway domain"
echo ""
echo "  3. Update Stripe webhook URL with your Railway domain"
echo ""
echo "  4. Update CHECKOUT_SUCCESS_URL and CHECKOUT_CANCEL_URL"
echo ""
echo "  5. Test your deployment:"
echo "     railway open"
echo ""
echo "  6. View logs:"
echo "     railway logs --follow"
echo ""
echo "🎉 Happy deploying!"

