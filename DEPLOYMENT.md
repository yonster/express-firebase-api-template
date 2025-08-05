# 🚀 abFab Deployment Guide

This guide covers deploying the abFab multi-tenant AI document processing platform to Google Cloud/Firebase.

## 📋 Prerequisites

- **Node.js 18+** 
- **Firebase CLI**: `npm install -g firebase-tools`
- **Google Cloud SDK**: [Install Guide](https://cloud.google.com/sdk/docs/install)
- **Authentication**: Logged into both Firebase and Google Cloud

## 🛠️ Deployment Scripts

We provide multiple deployment options for different use cases:

### **Quick Development Deployment**
```bash
npm run deploy:dev
# or
./scripts/deploy-dev.sh
```
- Fast deployment for development testing
- Minimal checks and validations
- Suitable for rapid iteration

### **Simple Production Deployment**
```bash
npm run deploy
# or
./deploy.sh
```
- Basic production deployment
- Includes health checks and validation
- Good for straightforward deployments

### **Advanced Production Deployment**
```bash
npm run deploy:production
# or
./scripts/deploy-advanced.sh production
```
- Full production deployment with all safety checks
- Includes backup creation, rollback capability
- Traffic migration and comprehensive testing
- Recommended for production releases

### **Staging Deployment**
```bash
npm run deploy:staging
# or
./scripts/deploy-advanced.sh staging
```
- Deploy to staging environment for testing
- Separate project and service names
- Full production-like deployment process

## 🔧 Manual Deployment Steps

If you prefer manual deployment or need to troubleshoot:

### **1. Prerequisites Check**
```bash
# Check tool versions
firebase --version
gcloud --version
node --version

# Check authentication
firebase projects:list
gcloud auth list
```

### **2. Build Applications**
```bash
# Build both client and server
npm run build

# Or build individually
npm run build:client
npm run build:server
```

### **3. Deploy Firestore Indexes**
```bash
firebase deploy --only firestore:indexes
```

### **4. Deploy Frontend (Firebase Hosting)**
```bash
firebase deploy --only hosting
```

### **5. Deploy Backend (Cloud Run)**
```bash
gcloud run deploy abfab-server \
  --source server \
  --region us-central1 \
  --platform managed \
  --allow-unauthenticated \
  --set-env-vars="NODE_ENV=production,FRONTEND_URL=https://abfab-2025.web.app" \
  --quiet
```

### **6. Verify Deployment**
```bash
# Test backend health
curl https://abfab-server-478313796422.us-central1.run.app/api/health

# Test frontend
curl https://abfab-2025.web.app
```

## 🌍 Environment Configuration

### **Production Environment Variables**
The following environment variables are automatically set during deployment:

**Cloud Run (Backend):**
- `NODE_ENV=production`
- `FRONTEND_URL=https://abfab-2025.web.app`
- `GOOGLE_CLIENT_ID` (from Cloud Run environment)
- `GOOGLE_CLIENT_SECRET` (from Cloud Run environment)
- `GOOGLE_CALLBACK_URL` (from Cloud Run environment)
- `OPENAI_API_KEY` (from Cloud Run environment)

**Firebase Hosting (Frontend):**
- `VITE_API_BASE_URL=https://abfab-server-478313796422.us-central1.run.app`

### **Local Development Override**
For local development, the frontend uses:
- `VITE_API_BASE_URL=http://localhost:8080` (from `.env.development`)

## 🔍 Post-Deployment Testing

After deployment, verify these features:

### **Authentication Flow**
1. Visit the frontend URL
2. Click "Sign in with Google"
3. Complete OAuth flow
4. Verify user profile appears

### **Document Processing**
1. Upload a document (PDF, DOCX, etc.)
2. Verify document appears in the Documents tab
3. Test document editing and deletion

### **Chat History Features**
1. Go to AI Chat tab
2. Send a message
3. Verify session appears in sidebar with AI-generated title
4. Test session editing and deletion
5. Switch between sessions and verify conversation history

### **Multi-Tenant Isolation**
1. Sign in with different email domains
2. Verify complete data separation
3. Test that users only see their organization's data

## 🚨 Troubleshooting

### **Common Issues**

**Build Failures:**
```bash
# Clear node_modules and reinstall
rm -rf node_modules client/node_modules server/node_modules
npm run install:all
npm run build
```

**Authentication Errors:**
```bash
# Re-authenticate with both services
firebase login
gcloud auth login
gcloud config set project abfab-2025
```

**Environment Variable Issues:**
```bash
# Check Cloud Run environment variables
gcloud run services describe abfab-server --region=us-central1

# Update environment variables if needed
gcloud run services update abfab-server \
  --region=us-central1 \
  --set-env-vars="KEY=value"
```

**Firestore Index Errors:**
```bash
# Deploy indexes separately
firebase deploy --only firestore:indexes

# Check index status in Firebase Console
# https://console.firebase.google.com/project/abfab-2025/firestore/indexes
```

### **Rollback Procedure**

If you need to rollback a deployment:

**Frontend (Firebase Hosting):**
```bash
# Firebase Hosting keeps previous versions
# Use Firebase Console to rollback to previous version
```

**Backend (Cloud Run):**
```bash
# List revisions
gcloud run revisions list --service=abfab-server --region=us-central1

# Rollback to previous revision
gcloud run services update-traffic abfab-server \
  --region=us-central1 \
  --to-revisions=REVISION_NAME=100
```

## 📊 Monitoring & Logs

### **Access Logs**
```bash
# Cloud Run logs
gcloud logs read "resource.type=cloud_run_revision AND resource.labels.service_name=abfab-server" --limit=50

# Firebase Hosting logs (in Firebase Console)
# https://console.firebase.google.com/project/abfab-2025/hosting
```

### **Health Monitoring**
- **Backend Health**: `https://abfab-server-478313796422.us-central1.run.app/api/health`
- **Cloud Run Console**: [Service Metrics](https://console.cloud.google.com/run/detail/us-central1/abfab-server/metrics?project=abfab-2025)
- **Firebase Console**: [Hosting Dashboard](https://console.firebase.google.com/project/abfab-2025/hosting)

## 🔐 Security Considerations

- All API keys are stored securely in Cloud Run environment variables
- OAuth callbacks are configured for production domains
- Firestore security rules enforce organization-level data isolation
- HTTPS is enforced for all production traffic
- Authentication is required for all sensitive API endpoints

## 📚 Additional Resources

- [Firebase Hosting Documentation](https://firebase.google.com/docs/hosting)
- [Cloud Run Documentation](https://cloud.google.com/run/docs)
- [Firestore Documentation](https://firebase.google.com/docs/firestore)
- [Project README](./README.md) for architecture details