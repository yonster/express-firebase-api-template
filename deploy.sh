#!/bin/bash

# abFab Production Deployment Script
# Deploys frontend to Firebase Hosting and backend to Google Cloud Run

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
PROJECT_ID="abfab-2025"
REGION="us-central1"
SERVICE_NAME="abfab-server"

echo -e "${BLUE}🚀 abFab Production Deployment Script${NC}"
echo "=================================="

# Check prerequisites
echo -e "${YELLOW}📋 Checking prerequisites...${NC}"

# Check if Firebase CLI is installed
if ! command -v firebase &> /dev/null; then
    echo -e "${RED}❌ Firebase CLI not found. Install with: npm install -g firebase-tools${NC}"
    exit 1
fi

# Check if Google Cloud SDK is installed
if ! command -v gcloud &> /dev/null; then
    echo -e "${RED}❌ Google Cloud SDK not found. Install from: https://cloud.google.com/sdk/docs/install${NC}"
    exit 1
fi

# Check if logged into Firebase
if ! firebase projects:list &> /dev/null; then
    echo -e "${RED}❌ Not logged into Firebase. Run: firebase login${NC}"
    exit 1
fi

# Check if logged into Google Cloud
if ! gcloud auth list --filter=status:ACTIVE --format="value(account)" | grep -q "@"; then
    echo -e "${RED}❌ Not logged into Google Cloud. Run: gcloud auth login${NC}"
    exit 1
fi

echo -e "${GREEN}✅ All prerequisites satisfied${NC}"

# Set Google Cloud project
echo -e "${YELLOW}🔧 Setting Google Cloud project...${NC}"
gcloud config set project $PROJECT_ID

# Build applications
echo -e "${YELLOW}🏗️ Building applications...${NC}"

echo -e "${BLUE}Building client...${NC}"
npm run build:client

echo -e "${BLUE}Building server...${NC}"
npm run build:server

echo -e "${GREEN}✅ Build completed${NC}"

# Deploy Firestore indexes (if needed)
echo -e "${YELLOW}📊 Deploying Firestore indexes...${NC}"
firebase deploy --only firestore:indexes

# Deploy frontend to Firebase Hosting
echo -e "${YELLOW}🌐 Deploying frontend to Firebase Hosting...${NC}"
firebase deploy --only hosting

# Get frontend URL
FRONTEND_URL="https://${PROJECT_ID}.web.app"
echo -e "${GREEN}✅ Frontend deployed to: ${FRONTEND_URL}${NC}"

# Deploy backend to Cloud Run
echo -e "${YELLOW}🚀 Deploying backend to Cloud Run...${NC}"
gcloud run deploy $SERVICE_NAME \
  --source server \
  --region $REGION \
  --platform managed \
  --allow-unauthenticated \
  --set-env-vars="NODE_ENV=production,FRONTEND_URL=${FRONTEND_URL}" \
  --quiet

# Get backend URL
BACKEND_URL=$(gcloud run services describe $SERVICE_NAME --region=$REGION --format="value(status.url)")
echo -e "${GREEN}✅ Backend deployed to: ${BACKEND_URL}${NC}"

# Test deployments
echo -e "${YELLOW}🧪 Testing deployments...${NC}"

# Test backend health
echo -e "${BLUE}Testing backend health...${NC}"
if curl -s -f "${BACKEND_URL}/api/health" > /dev/null; then
    echo -e "${GREEN}✅ Backend health check passed${NC}"
else
    echo -e "${RED}❌ Backend health check failed${NC}"
    exit 1
fi

# Test frontend
echo -e "${BLUE}Testing frontend...${NC}"
if curl -s -f "${FRONTEND_URL}" > /dev/null; then
    echo -e "${GREEN}✅ Frontend accessible${NC}"
else
    echo -e "${RED}❌ Frontend not accessible${NC}"
    exit 1
fi

# Display deployment summary
echo ""
echo -e "${GREEN}🎉 Deployment completed successfully!${NC}"
echo "=================================="
echo -e "${BLUE}Frontend URL:${NC} ${FRONTEND_URL}"
echo -e "${BLUE}Backend URL:${NC} ${BACKEND_URL}"
echo -e "${BLUE}API Health:${NC} ${BACKEND_URL}/api/health"
echo ""
echo -e "${YELLOW}📋 Post-deployment checklist:${NC}"
echo "  1. Test Google OAuth sign-in"
echo "  2. Upload a document and test RAG chat"
echo "  3. Test chat history functionality"
echo "  4. Verify organization isolation"
echo "  5. Check error logging in Cloud Console"
echo ""
echo -e "${GREEN}🚀 Ready for users!${NC}"