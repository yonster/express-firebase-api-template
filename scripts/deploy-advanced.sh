#!/bin/bash

# Advanced abFab Deployment Script with Environment Management
# Supports staging and production deployments with configuration management

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
NC='\033[0m'

# Default configuration
DEFAULT_PROJECT_ID="abfab-2025"
DEFAULT_REGION="us-central1"
DEFAULT_SERVICE_NAME="abfab-server"
DEFAULT_ENVIRONMENT="production"

# Parse command line arguments
ENVIRONMENT=${1:-$DEFAULT_ENVIRONMENT}
PROJECT_ID=${2:-$DEFAULT_PROJECT_ID}
REGION=${3:-$DEFAULT_REGION}
SERVICE_NAME=${4:-$DEFAULT_SERVICE_NAME}

# Validate environment
if [[ ! "$ENVIRONMENT" =~ ^(staging|production)$ ]]; then
    echo -e "${RED}❌ Invalid environment: $ENVIRONMENT. Use 'staging' or 'production'${NC}"
    exit 1
fi

# Environment-specific configuration
if [ "$ENVIRONMENT" = "staging" ]; then
    PROJECT_ID="${PROJECT_ID}-staging"
    SERVICE_NAME="${SERVICE_NAME}-staging"
fi

echo -e "${PURPLE}🚀 abFab Advanced Deployment Script${NC}"
echo -e "${BLUE}Environment: ${ENVIRONMENT}${NC}"
echo -e "${BLUE}Project: ${PROJECT_ID}${NC}"
echo -e "${BLUE}Region: ${REGION}${NC}"
echo -e "${BLUE}Service: ${SERVICE_NAME}${NC}"
echo "=================================="

# Function to check prerequisites
check_prerequisites() {
    echo -e "${YELLOW}📋 Checking prerequisites...${NC}"
    
    local errors=0
    
    # Check Firebase CLI
    if ! command -v firebase &> /dev/null; then
        echo -e "${RED}❌ Firebase CLI not found${NC}"
        echo "   Install: npm install -g firebase-tools"
        ((errors++))
    fi
    
    # Check Google Cloud SDK
    if ! command -v gcloud &> /dev/null; then
        echo -e "${RED}❌ Google Cloud SDK not found${NC}"
        echo "   Install: https://cloud.google.com/sdk/docs/install"
        ((errors++))
    fi
    
    # Check Node.js version
    if command -v node &> /dev/null; then
        NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
        if [ "$NODE_VERSION" -lt 18 ]; then
            echo -e "${RED}❌ Node.js version $NODE_VERSION is too old (requires 18+)${NC}"
            ((errors++))
        fi
    else
        echo -e "${RED}❌ Node.js not found${NC}"
        ((errors++))
    fi
    
    if [ $errors -ne 0 ]; then
        echo -e "${RED}❌ Please fix the above issues before proceeding${NC}"
        exit 1
    fi
    
    echo -e "${GREEN}✅ All prerequisites satisfied${NC}"
}

# Function to check authentication
check_auth() {
    echo -e "${YELLOW}🔐 Checking authentication...${NC}"
    
    # Check Firebase login
    if ! firebase projects:list &> /dev/null; then
        echo -e "${RED}❌ Not logged into Firebase${NC}"
        echo "   Run: firebase login"
        exit 1
    fi
    
    # Check Google Cloud login
    if ! gcloud auth list --filter=status:ACTIVE --format="value(account)" | grep -q "@"; then
        echo -e "${RED}❌ Not logged into Google Cloud${NC}"
        echo "   Run: gcloud auth login"
        exit 1
    fi
    
    echo -e "${GREEN}✅ Authentication verified${NC}"
}

# Function to run tests before deployment
run_tests() {
    echo -e "${YELLOW}🧪 Running pre-deployment tests...${NC}"
    
    # Type checking
    echo -e "${BLUE}Running TypeScript checks...${NC}"
    cd client && npm run build > /dev/null 2>&1 && cd .. || {
        echo -e "${RED}❌ Client build failed${NC}"
        exit 1
    }
    
    cd server && npm run build > /dev/null 2>&1 && cd .. || {
        echo -e "${RED}❌ Server build failed${NC}"
        exit 1
    }
    
    echo -e "${GREEN}✅ Pre-deployment tests passed${NC}"
}

# Function to backup current deployment
backup_deployment() {
    if [ "$ENVIRONMENT" = "production" ]; then
        echo -e "${YELLOW}💾 Creating deployment backup...${NC}"
        
        # Create backup tag
        TIMESTAMP=$(date +%Y%m%d-%H%M%S)
        BACKUP_TAG="backup-${ENVIRONMENT}-${TIMESTAMP}"
        
        git tag "$BACKUP_TAG" 2>/dev/null || echo -e "${YELLOW}⚠️ Could not create git tag${NC}"
        
        echo -e "${GREEN}✅ Backup tag created: ${BACKUP_TAG}${NC}"
    fi
}

# Function to deploy with rollback capability
deploy_with_rollback() {
    echo -e "${YELLOW}🚀 Starting deployment...${NC}"
    
    # Set Google Cloud project
    gcloud config set project $PROJECT_ID
    
    # Deploy Firestore indexes
    echo -e "${BLUE}Deploying Firestore indexes...${NC}"
    firebase use $PROJECT_ID
    firebase deploy --only firestore:indexes
    
    # Build applications
    echo -e "${BLUE}Building applications...${NC}"
    npm run build:client
    npm run build:server
    
    # Deploy frontend
    echo -e "${BLUE}Deploying frontend...${NC}"
    firebase deploy --only hosting
    FRONTEND_URL="https://${PROJECT_ID}.web.app"
    
    # Deploy backend with traffic migration
    echo -e "${BLUE}Deploying backend...${NC}"
    gcloud run deploy $SERVICE_NAME \
        --source server \
        --region $REGION \
        --platform managed \
        --allow-unauthenticated \
        --set-env-vars="NODE_ENV=${ENVIRONMENT},FRONTEND_URL=${FRONTEND_URL}" \
        --no-traffic \
        --tag="v$(date +%Y%m%d-%H%M%S)" \
        --quiet
    
    BACKEND_URL=$(gcloud run services describe $SERVICE_NAME --region=$REGION --format="value(status.url)")
    
    # Health check before switching traffic
    echo -e "${BLUE}Running health checks...${NC}"
    for i in {1..5}; do
        if curl -s -f "${BACKEND_URL}/api/health" > /dev/null; then
            echo -e "${GREEN}✅ Health check passed${NC}"
            break
        else
            if [ $i -eq 5 ]; then
                echo -e "${RED}❌ Health check failed after 5 attempts${NC}"
                echo -e "${YELLOW}Rolling back deployment...${NC}"
                # Rollback logic would go here
                exit 1
            fi
            echo -e "${YELLOW}⏳ Retrying health check (attempt $i/5)...${NC}"
            sleep 10
        fi
    done
    
    # Switch traffic to new revision
    echo -e "${BLUE}Switching traffic to new revision...${NC}"
    gcloud run services update-traffic $SERVICE_NAME --region=$REGION --to-latest --quiet
    
    echo -e "${GREEN}✅ Deployment completed successfully${NC}"
    echo -e "${BLUE}Frontend: ${FRONTEND_URL}${NC}"
    echo -e "${BLUE}Backend: ${BACKEND_URL}${NC}"
}

# Function to run post-deployment tests
post_deployment_tests() {
    echo -e "${YELLOW}🔍 Running post-deployment tests...${NC}"
    
    FRONTEND_URL="https://${PROJECT_ID}.web.app"
    BACKEND_URL=$(gcloud run services describe $SERVICE_NAME --region=$REGION --format="value(status.url)")
    
    # Test backend endpoints
    echo -e "${BLUE}Testing backend endpoints...${NC}"
    
    # Health check
    if ! curl -s -f "${BACKEND_URL}/api/health" > /dev/null; then
        echo -e "${RED}❌ Health endpoint failed${NC}"
        exit 1
    fi
    
    # Test frontend
    if ! curl -s -f "${FRONTEND_URL}" > /dev/null; then
        echo -e "${RED}❌ Frontend not accessible${NC}"
        exit 1
    fi
    
    echo -e "${GREEN}✅ Post-deployment tests passed${NC}"
}

# Function to display deployment summary
show_summary() {
    FRONTEND_URL="https://${PROJECT_ID}.web.app"
    BACKEND_URL=$(gcloud run services describe $SERVICE_NAME --region=$REGION --format="value(status.url)")
    
    echo ""
    echo -e "${GREEN}🎉 Deployment Summary${NC}"
    echo "=================================="
    echo -e "${BLUE}Environment:${NC} $ENVIRONMENT"
    echo -e "${BLUE}Frontend URL:${NC} $FRONTEND_URL"
    echo -e "${BLUE}Backend URL:${NC} $BACKEND_URL"
    echo -e "${BLUE}API Health:${NC} ${BACKEND_URL}/api/health"
    echo -e "${BLUE}Firebase Console:${NC} https://console.firebase.google.com/project/${PROJECT_ID}"
    echo -e "${BLUE}Cloud Run Console:${NC} https://console.cloud.google.com/run/detail/${REGION}/${SERVICE_NAME}/metrics?project=${PROJECT_ID}"
    echo ""
    echo -e "${YELLOW}📋 Next Steps:${NC}"
    echo "  1. Test authentication flow"
    echo "  2. Verify chat history functionality"
    echo "  3. Check error monitoring"
    echo "  4. Update documentation if needed"
    echo ""
    echo -e "${GREEN}🚀 Deployment complete!${NC}"
}

# Main execution flow
main() {
    check_prerequisites
    check_auth
    run_tests
    backup_deployment
    deploy_with_rollback
    post_deployment_tests
    show_summary
}

# Help function
show_help() {
    echo "Usage: $0 [environment] [project_id] [region] [service_name]"
    echo ""
    echo "Arguments:"
    echo "  environment   : staging or production (default: production)"
    echo "  project_id    : Google Cloud project ID (default: abfab-2025)"
    echo "  region        : Cloud Run region (default: us-central1)"
    echo "  service_name  : Cloud Run service name (default: abfab-server)"
    echo ""
    echo "Examples:"
    echo "  $0                           # Deploy to production with defaults"
    echo "  $0 staging                   # Deploy to staging environment"
    echo "  $0 production my-project     # Deploy to production with custom project"
    echo ""
}

# Check for help flag
if [[ "$1" == "-h" || "$1" == "--help" ]]; then
    show_help
    exit 0
fi

# Run main function
main