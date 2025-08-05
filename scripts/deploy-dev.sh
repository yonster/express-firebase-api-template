#!/bin/bash

# Quick Development Deployment Script
# For rapid development deployments without all the production checks

set -e

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}🚀 Quick Development Deployment${NC}"
echo "=================================="

# Build and deploy frontend
echo -e "${YELLOW}🏗️ Building and deploying frontend...${NC}"
npm run build:client
firebase deploy --only hosting

# Build and deploy backend
echo -e "${YELLOW}🚀 Building and deploying backend...${NC}"
npm run build:server
gcloud run deploy abfab-server --source server --region us-central1 --quiet

# Get URLs
FRONTEND_URL="https://abfab-2025.web.app"
BACKEND_URL=$(gcloud run services describe abfab-server --region=us-central1 --format="value(status.url)")

echo ""
echo -e "${GREEN}✅ Development deployment complete!${NC}"
echo -e "${BLUE}Frontend:${NC} $FRONTEND_URL"
echo -e "${BLUE}Backend:${NC} $BACKEND_URL"
echo -e "${BLUE}Health:${NC} ${BACKEND_URL}/api/health"