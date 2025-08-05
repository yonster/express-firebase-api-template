# abFab - Multi-Tenant AI Document Processing Platform

A modern **multi-tenant** AI-powered document management and processing platform with **Google OAuth authentication** and **organization-scoped RAG capabilities**. Built with React 18, TypeScript, Express.js, and OpenAI GPT-4o integration to demonstrate enterprise-ready architecture patterns with complete data isolation between organizations.

## ✨ Key Features

### 🔐 **Multi-Tenant Authentication & Authorization**
- **Google OAuth Integration**: Seamless sign-in with Google accounts
- **Domain-Based Organizations**: Users automatically grouped by email domain (`@company.com` → `company.com` org)
- **JWT Authentication**: Secure token-based session management with HTTP-only cookies
- **Complete Data Isolation**: Zero cross-organization data access or leakage
- **Automatic User & Org Creation**: No manual setup required - sign in and start using
- **Organization Context**: All operations automatically scoped to user's organization

### 🤖 **Organization-Scoped AI Document Processing**
- **Multi-Format Support**: PDF, DOCX, XLSX, TXT, CSV, JSON, RTF, Markdown
- **Intelligent Text Extraction**: Advanced parsing with pdfjs-dist, mammoth, and xlsx libraries
- **Organization-Aware RAG**: OpenAI GPT-4o with document context limited to your organization
- **Persistent Chat History**: Automatic conversation preservation with AI-generated titles
- **Smart Session Management**: Chat sessions automatically titled using GPT-4o-mini summaries
- **Isolated Vector Search**: Semantic similarity search using OpenAI embeddings (text-embedding-3-small)
- **Smart Chunking**: Sentence-based document segmentation for optimal context retrieval
- **Per-Organization Processing**: Each organization gets its own vector store and document index

### 📄 **Multi-Tenant Document Management**
- **Organization-Scoped CRUD**: All document operations isolated to user's organization
- **Drag-and-Drop Upload**: Intuitive file upload with validation and progress indicators
- **Isolated Vector Stores**: Each organization has its own `vectors/{domain}.json` file
- **Real-time Statistics**: Live monitoring of organization-specific vector store performance
- **Secure Storage**: Organization-specific document storage (`documents/{domain}.json`)
- **Cross-Org Protection**: Built-in security prevents access to other organizations' data

### 🔐 **Enterprise Security & Privacy**
- **Server-Side API Key Management**: Secure environment variable-based OpenAI key storage
- **Organization Verification**: All API requests verify organization ownership
- **Input Validation**: Comprehensive file type, size, and content validation  
- **CORS Protection**: Configurable origin controls for secure API access
- **Authentication Middleware**: All sensitive endpoints protected with JWT verification
- **Automatic Cleanup**: Temporary file removal and memory management

### 🎨 **Professional Multi-Tenant UI/UX**
- **Authenticated Landing Page**: Beautiful Google OAuth sign-in experience
- **User Profile Management**: Avatar dropdown with organization context and logout
- **Organization Dashboard**: Welcome messages and member count display
- **Responsive Design**: Mobile-first approach with TailwindCSS
- **Accessible Components**: Radix UI primitives with WCAG compliance
- **Real-time Updates**: TanStack Query for optimistic updates and caching

## 🏗️ Multi-Tenant Architecture Overview

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React Client  │◄──►│  Express Server │◄──►│   OpenAI API    │
│  (Port 3000)    │    │  (Port 8080)    │    │ (GPT-4o + Embed)│
│                 │    │                 │    │                 │
│ • Auth Context  │    │ • Google OAuth  │    │ • RAG Pipeline  │
│ • User Profile  │    │ • JWT Tokens    │    │ • Vector Search │
│ • Org Dashboard │    │ • Auth Middleware│    │ • Context Gen   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│ TanStack Query  │    │ Multi-Tenant    │    │ Organization    │
│ Auth State      │    │ Data Layer      │    │ Vector Stores   │
│ Org Context     │    │                 │    │                 │
└─────────────────┘    │ • users.json    │    │ • company1.json │
                       │ • orgs.json     │    │ • company2.json │
                       │ • docs/{org}    │    │ • company3.json │
                       │ • vectors/{org} │    │ • ...           │
                       └─────────────────┘    └─────────────────┘
```

### **🏢 Organization Isolation Model**

```
Organization: company1.com
├── documents/company1.com.json    # Document metadata
├── vectors/company1.com.json      # Vector embeddings  
└── Users: [user1@company1.com, user2@company1.com]

Organization: company2.com  
├── documents/company2.com.json    # Completely isolated
├── vectors/company2.com.json      # Separate vector space
└── Users: [user3@company2.com, user4@company2.com]
```

### 📁 Multi-Tenant Project Structure
```
abFab/
├── client/                     # React 18 + TypeScript + Vite
│   ├── src/
│   │   ├── components/        # React components
│   │   │   ├── DocumentManager.tsx    # Org-scoped document CRUD
│   │   │   ├── ChatBotWithHistory.tsx # Org-aware AI chat with persistent sessions
│   │   │   ├── ChatSessionSidebar.tsx # Chat history management and navigation
│   │   │   ├── FileUpload.tsx         # Drag-and-drop upload
│   │   │   ├── VectorStatsBox.tsx     # Org-specific vector statistics
│   │   │   ├── UserProfile.tsx        # User avatar & org dropdown
│   │   │   ├── GoogleAuthButton.tsx   # OAuth sign-in button
│   │   │   └── AuthGuard.tsx          # Authentication protection
│   │   ├── contexts/         # React contexts
│   │   │   └── AuthContext.tsx        # Authentication state management
│   │   ├── lib/              # Core utilities
│   │   │   ├── config.ts             # Production API configuration
│   │   │   ├── openai.ts             # Server-side RAG API integration
│   │   │   ├── chatApi.ts            # Chat session API utilities
│   │   │   └── storage-manager.ts    # Browser storage abstraction
│   │   └── pages/            # Application routes
│   ├── Dockerfile            # Multi-stage Docker build with nginx proxy
│   └── nginx.conf            # Nginx configuration for API proxying
├── server/                    # Express.js + TypeScript + Multi-Tenancy
│   ├── src/
│   │   ├── routes/           # Protected REST API endpoints
│   │   │   ├── auth.ts               # Google OAuth & JWT management
│   │   │   ├── documents.ts          # Org-scoped document CRUD + vectors
│   │   │   └── chat.ts               # Org-scoped RAG chat endpoint
│   │   ├── middleware/       # Authentication & authorization
│   │   │   └── auth.ts               # JWT verification & org context
│   │   ├── models/           # Data models
│   │   │   └── User.ts               # User & Organization interfaces
│   │   ├── utils/            # Business logic
│   │   │   ├── fileProcessor.ts      # Multi-format file processing
│   │   │   ├── vectorStore.ts        # Development JSON vector storage
│   │   │   ├── firestoreVectorStore.ts # Production Firestore vectors
│   │   │   ├── firestoreDocuments.ts   # Production Firestore documents
│   │   │   ├── firestoreChatSessions.ts # Production chat session management
│   │   │   ├── firestoreAuth.ts        # Firebase Admin authentication
│   │   │   ├── googleAuth.ts         # Google OAuth configuration
│   │   │   └── migrateData.ts        # Data migration utilities
│   │   └── index.ts          # Server entry point with auth
│   ├── Dockerfile            # Node.js production container
│   └── data/                 # Multi-tenant development storage
│       ├── users.json                # Global user registry (dev only)
│       ├── organizations.json        # Organization metadata (dev only)
│       ├── documents/               # Organization-scoped documents (dev only)
│       ├── vectors/                 # Organization-scoped vector stores (dev only)
│       └── uploads/                 # Temporary file processing
├── firebase.json              # Firebase project configuration
├── firestore.rules            # Firestore security rules
├── firestore.indexes.json    # Firestore database indexes
├── k8s/                      # Kubernetes deployment manifests
│   ├── client-deployment.yaml        # React frontend with nginx
│   └── server-deployment.yaml        # Express.js backend
├── ENVIRONMENT_SETUP.md      # Docker & Kubernetes setup guide
└── shared/                   # Common TypeScript types
```

## 🚀 Quick Start

### Prerequisites
- **Node.js 18+** (for modern ES modules and TypeScript support)
- **npm or yarn** (package management)
- **Google Cloud Project** (for OAuth credentials)
- **OpenAI API Key** (from [platform.openai.com](https://platform.openai.com/api-keys))

### 🚀 Deployment Options

#### **Option 1: Automated Production Deployment (Recommended)**
```bash
# Prerequisites: Firebase CLI + Google Cloud SDK installed
# Automated deployment with health checks and validation

# Quick development deployment
npm run deploy:dev

# Standard production deployment
npm run deploy

# Advanced production deployment with rollback capability
npm run deploy:production

# Staging environment deployment
npm run deploy:staging

# 🌐 Production URLs:
# Frontend: https://abfab-2025.web.app
# Backend API: https://abfab-server-478313796422.us-central1.run.app
```

#### **Option 2: Manual Production Deployment**
```bash
# Prerequisites: Firebase CLI + Google Cloud SDK installed
# Manual deployment for custom configurations

# 1. Set up Firebase project
firebase login
firebase init

# 2. Build and deploy
npm run build
firebase deploy --only hosting        # Deploy frontend to Firebase Hosting
gcloud run deploy abfab-server \     # Deploy backend to Cloud Run
  --source server \
  --region us-central1

# See DEPLOYMENT.md for detailed manual deployment steps
```

#### **Option 2: Local Development (Recommended for development)**
```bash
# Clone and install dependencies
git clone <repository-url>
cd abFab
npm install

# Start development servers (runs both frontend and backend)
npm run dev

# 🌐 Frontend: http://localhost:3000
# 🔧 Backend API: http://localhost:8080
# 📚 API Health: http://localhost:8080/api/health
```

#### **Option 2: Docker + Kubernetes (Recommended for production)**
```bash
# Prerequisites: Docker Desktop + Minikube installed
# See ENVIRONMENT_SETUP.md for detailed installation instructions

# Start Minikube cluster
minikube start --driver=docker

# Point Docker to Minikube's daemon
eval $(minikube docker-env)

# Build Docker images
docker build -t abfab-client ./client
docker build -t abfab-server ./server

# Deploy to Kubernetes
kubectl apply -f k8s/

# Wait for deployments to be ready
kubectl rollout status deployment/client-deployment
kubectl rollout status deployment/server-deployment

# Set up port forwarding for stable access
kubectl port-forward service/client-service 8080:80

# 🌐 Application: http://localhost:8080
# 🔧 API (proxied through nginx): http://localhost:8080/api/
# 📚 API Health: http://localhost:8080/api/health
```

> **⚠️ Important**: Use port 8080 for both the application and OAuth to match Google Cloud Console configuration.

### 🔑 Google OAuth & API Configuration
The application requires **Google OAuth setup** for multi-tenant authentication:

#### **Step 1: Google Cloud Console Setup**
1. **Go to**: [Google Cloud Console](https://console.cloud.google.com/)
2. **Create project** or select existing one
3. **Enable Google+ API** in the APIs & Services section
4. **Create OAuth 2.0 credentials**:
   - **Application type**: Web application
   - **Authorized JavaScript origins**: 
     - `http://localhost:3000` (for local development)
     - `http://localhost:8080` (for Docker/Kubernetes)
   - **Authorized redirect URIs**: 
     - `http://localhost:8080/api/auth/google/callback` (for both local development and Docker/Kubernetes)

#### **Step 2: Environment Configuration**
Copy the template and fill in your credentials:
```bash
# Copy the environment template
cp server/.env.template server/.env

# Edit server/.env with your credentials:
# - GOOGLE_CLIENT_ID (from Google Cloud Console)
# - GOOGLE_CLIENT_SECRET (from Google Cloud Console)  
# - OPENAI_API_KEY (from OpenAI Platform)
# - JWT_SECRET (generate a secure random string)
```

**Required Environment Variables:**
```bash
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret
OPENAI_API_KEY=sk-proj-your-openai-api-key-here
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
```

#### **Step 3: Start & Sign In**
1. **Start the application** with `npm run dev`
2. **Visit** `http://localhost:3000`
3. **Click "Sign in with Google"** → Complete OAuth flow
4. **Automatic organization creation** based on your email domain
5. **Start using** the multi-tenant document processing platform!

> 🔒 **Security**: All keys are stored server-side with JWT-based authentication and HTTP-only cookies.

## 📖 How to Use

### 🔐 **Authentication & Organization Setup**
1. **Visit** `http://localhost:3000` → See beautiful landing page
2. **Click "Sign in with Google"** → Complete OAuth authentication
3. **Automatic Organization Creation**:
   - Email `john@acme.com` → Joins "Acme" organization (`acme.com`)
   - Email `jane@techcorp.com` → Joins "Techcorp" organization (`techcorp.com`)
   - **Complete data isolation** between organizations
4. **Welcome Dashboard**: First user in organization sees welcome message

### 📄 **Organization-Scoped Document Management**
1. **Navigate to Documents tab** → See your organization's documents only
2. **Upload files** using drag-and-drop or click to browse:
   - **Supported formats**: PDF, DOCX, XLSX, TXT, CSV, JSON, RTF, Markdown
   - **File size limit**: 10MB per file
   - **Auto-processing**: Text extraction happens automatically
   - **Organization isolation**: Documents only visible to your organization
3. **Manage documents**:
   - ✏️ **Edit**: Update document titles and content
   - 🗑️ **Delete**: Remove documents (only from your organization)
   - 👁️ **View**: See extracted content and metadata
   - 📊 **Vector Statistics**: Monitor your organization's vector store performance

### 🤖 **Organization-Aware AI Chat Interface with Persistent History**
1. **Navigate to AI Chat tab** → Access your organization's AI assistant with conversation history
2. **Smart Session Management**:
   - 🆕 **Auto-session creation**: New conversations automatically create titled sessions
   - 🏷️ **AI-generated titles**: GPT-4o-mini creates meaningful 3-6 word conversation titles  
   - 📚 **Session sidebar**: Browse, edit, and delete your conversation history
   - 🔄 **Session switching**: Continue previous conversations with full context
3. **Ask questions** about your organization's documents:
   - 📊 **Document analysis**: "What are the key points in this report?"
   - 📝 **Content summarization**: "Summarize the main findings"
   - 🔍 **Data extraction**: "What are the financial figures mentioned?"
   - ❓ **Q&A**: "What does this document say about supply chain risks?"
   - 🏢 **Organization context**: AI knows it's helping your specific organization
4. **Organization-scoped responses**: AI only searches your organization's documents
5. **Persistent conversations**: All chat sessions automatically saved with message history
6. **User Profile**: Click your avatar → See organization info and logout

### 🔌 Protected REST API Endpoints
All endpoints require **JWT authentication** and automatically scope to user's organization:

```bash
# Authentication & Authorization
GET    /api/auth/google                # Initiate Google OAuth flow
GET    /api/auth/google/callback       # OAuth callback handler
GET    /api/auth/me                    # Get current user info
GET    /api/auth/status                # Check authentication status
POST   /api/auth/logout                # Logout and clear tokens

# System & Health
GET    /api/health                     # System health check (public)

# Organization-Scoped Document Management (Auth Required)
GET    /api/documents                  # List organization's documents only
GET    /api/documents/:id              # Get specific document (with org verification)
POST   /api/documents                  # Create new document in organization
POST   /api/documents/upload           # Upload & process file to organization
PUT    /api/documents/:id              # Update document (with org verification)
DELETE /api/documents/:id              # Delete document (with org verification)
GET    /api/documents/supported-types  # Get supported file formats (public)

# Organization-Scoped Vector Store & RAG (Auth Required)
GET    /api/documents/vector-info      # Organization's vector store basic info
GET    /api/documents/vector-stats     # Organization's detailed vector statistics
POST   /api/documents/search           # Vector similarity search within organization

# Organization-Scoped AI Chat & Sessions (Auth Required)
POST   /api/chat                       # RAG-powered chat with documents
GET    /api/chat/sessions              # List user's chat sessions
GET    /api/chat/sessions/:id          # Get specific chat session
POST   /api/chat/sessions              # Create new chat session
PUT    /api/chat/sessions/:id/title    # Update session title
DELETE /api/chat/sessions/:id          # Delete chat session
GET    /api/chat/stats                 # Get chat session statistics
```

## 🛠️ Development Commands

### **Local Development**
```bash
# 🚀 Development
npm run dev              # Start both frontend and backend with hot reload
npm run typecheck        # TypeScript validation across entire codebase

# 🏗️ Production Builds  
npm run build           # Build entire application for production
npm run build:client    # Build frontend only
npm run build:server    # Build backend only
npm run preview         # Preview production build locally

# 🧪 Testing & Quality (when implemented)
npm test               # Run test suite
npm run test:unit      # Unit tests only
npm run lint           # Code linting and formatting
```

### **Docker & Kubernetes**
```bash
# 🐳 Container Management
docker build -t abfab-client ./client    # Build React frontend image
docker build -t abfab-server ./server    # Build Express backend image

# ☸️ Kubernetes Operations
kubectl apply -f k8s/                    # Deploy all services
kubectl get pods                         # Check pod status
kubectl logs <pod-name>                  # View container logs
kubectl rollout restart deployment/<name> # Restart deployment

# 🔄 Port Forwarding (for stable local access)
kubectl port-forward service/client-service 8080:80

# ✅ Access application at: http://localhost:8080

# 🛑 Cluster Management
minikube start --driver=docker           # Start cluster
minikube stop                            # Stop cluster
minikube delete                          # Delete cluster
```

## 🔧 Troubleshooting

### **Docker/Kubernetes Issues**

#### **"Safari can't connect to server" or Connection Refused**
```bash
# Check if pods are running
kubectl get pods

# Check service status
kubectl get services

# Check if port forwarding is active
kubectl port-forward service/client-service 8080:80

# Alternative: Get direct NodePort URL (might not work on macOS)
minikube service client-service --url
```

#### **OAuth redirect_uri_mismatch Error**
- **Problem**: Google OAuth callback URL doesn't match registered URI
- **Solution**: Ensure Google Cloud Console has `http://localhost:8080/api/auth/google/callback` registered
- **Check**: Server logs show which callback URL is being used:
  ```bash
  kubectl logs deployment/server-deployment
  ```

#### **"Welcome to Org" Banner Shows When Documents Exist**
- **Problem**: Race condition between auth and document loading on page refresh
- **Solution**: This has been fixed in the latest version - update your deployment:
  ```bash
  kubectl rollout restart deployment/client-deployment
  ```

#### **Docker Build Issues**
```bash
# Make sure Docker is pointing to Minikube
eval $(minikube docker-env)

# Rebuild images if needed
docker build -t abfab-client ./client --no-cache
docker build -t abfab-server ./server --no-cache

# Redeploy
kubectl rollout restart deployment/client-deployment
kubectl rollout restart deployment/server-deployment
```

### **Local Development Issues**

#### **Environment Variables Not Loading**
```bash
# Check that .env file exists in server directory
ls -la server/.env

# Copy from template if missing
cp server/.env.template server/.env
# Then edit server/.env with your actual values
```

#### **OpenAI API Errors**
- **Check API Key**: Ensure `OPENAI_API_KEY` is set in `server/.env`
- **Check Quota**: Verify your OpenAI account has available credits
- **Test Connection**: Visit `http://localhost:8080/api/health` to check server status

## 🔧 Technology Stack

### **Frontend Architecture**
- **React 18.3.1** - Modern React with concurrent features and Suspense
- **TypeScript 5.6.2** - Type safety and enhanced developer experience  
- **Vite 6.0.1** - Lightning-fast development server and optimized builds
- **TailwindCSS 3.4.14** - Utility-first CSS framework with custom design system

### **Backend Architecture**  
- **Express.js 4.21.1** - Lightweight, proven web framework
- **Node.js** - JavaScript runtime with excellent I/O performance
- **TypeScript** - Shared language across full stack for consistency
- **Multer** - Secure multipart/form-data handling for file uploads

### **Authentication & Multi-Tenancy**
- **Passport.js** - Google OAuth 2.0 authentication strategy
- **passport-google-oauth20** - Google OAuth integration
- **jsonwebtoken** - JWT token generation and verification
- **cookie-parser** - HTTP-only cookie management for secure sessions

### **State & UI Management**
- **TanStack Query 5.62.2** - Powerful server state management with caching and auth context
- **React Context API** - Authentication state management across components
- **Radix UI** - Accessible, unstyled UI primitives  
- **Lucide React** - Beautiful, consistent icon library for auth UI
- **React Hooks** - Modern state management patterns

### **AI & Document Processing**
- **OpenAI API (GPT-4o)** - Latest language model with enhanced reasoning
- **OpenAI Embeddings (text-embedding-3-small)** - Semantic vector search
- **pdfjs-dist** - Mozilla's PDF.js for robust PDF text extraction
- **mammoth** - Microsoft Word (.docx) document processing  
- **xlsx** - Excel spreadsheet parsing and data extraction

### **Production-Ready Storage & Data**
- **Firebase Firestore** - Cloud-native NoSQL database with real-time updates
- **Organization-Scoped Collections** - Complete data isolation with subcollections per organization
- **Cloud-Native Vector Storage** - Scalable vector embeddings storage in Firestore
- **Google Cloud Run** - Serverless backend deployment with automatic scaling
- **Firebase Hosting** - Global CDN for frontend with secure HTTPS
- **Production OAuth** - Google Cloud Console integration with domain verification
- **Server-side Environment** - Secure API key and configuration management in Cloud Run
- **Multi-Environment Support** - Separate development (JSON) and production (Firestore) storage

## 🎯 Strategic Advantages

### **Why This Multi-Tenant Architecture**
- **📈 Developer Velocity**: Modern tooling with zero-setup multi-tenancy enables rapid B2B product development
- **🏢 Enterprise Compatible**: Google OAuth + JWT authentication meets enterprise security requirements
- **💰 Cost Efficient**: Single deployment serves unlimited organizations with perfect data isolation
- **🔧 Maintainable**: Clear separation of concerns with authentication middleware and organization context
- **🔌 Integration Ready**: Standard REST APIs with built-in multi-tenancy for enterprise integrations
- **⚡ Zero Setup**: Organizations created automatically - no manual provisioning required

### **Enterprise Security & Compliance**
- **🛡️ Complete Data Isolation**: Zero cross-organization data access with domain-based segregation
- **🔐 OAuth 2.0 Authentication**: Industry-standard Google OAuth with JWT session management
- **📊 Audit Trail Ready**: All operations include organization context for compliance logging
- **🔄 Migration Path**: Clean abstractions support migration to dedicated databases per organization
- **📋 Compliance Foundation**: Architecture supports SOC2, ISO 27001, GDPR, and industry-specific requirements
- **🚨 Security by Design**: Authentication required for all data operations with automatic org verification

## 🗺️ Roadmap & Future Enhancements

### **Phase 1: Multi-Tenant Core Platform** ✅
- [x] **Google OAuth Authentication**: Complete OAuth 2.0 integration with automatic user/org creation
- [x] **Organization-Scoped Data**: Perfect data isolation with domain-based organization separation
- [x] **Multi-format Document Processing**: PDF, DOCX, XLSX, TXT, CSV, JSON, RTF, Markdown support
- [x] **Organization-Aware RAG**: AI chat with semantic context limited to organization's documents
- [x] **Persistent Chat History**: Auto-titled conversation sessions with AI-generated summaries
- [x] **Chat Session Management**: CRUD operations for conversation history with user isolation
- [x] **Isolated Vector Stores**: Per-organization vector embeddings with OpenAI text-embedding-3-small
- [x] **JWT Session Management**: Secure HTTP-only cookies with server-side token verification
- [x] **Protected REST APIs**: All endpoints secured with authentication middleware and org context
- [x] **Real-time Multi-Tenant UI**: User profiles, organization dashboards, and statistics monitoring
- [x] **Data Migration System**: Automatic migration from single-tenant to multi-tenant structure

### **Phase 2: Production Infrastructure & DevOps** ✅
- [x] **Docker Containerization**: Multi-stage builds with optimized nginx and Node.js containers
- [x] **Kubernetes Deployment**: Production-ready K8s manifests with service networking
- [x] **Container Orchestration**: Minikube development setup with Docker driver support
- [x] **Nginx Proxy Configuration**: API routing and OAuth callback handling in containers
- [x] **Firebase Integration**: Firebase Hosting + Cloud Run + Firestore production deployment
- [x] **Cloud-Native Storage**: Firestore for documents and vector embeddings with organization isolation
- [x] **Production OAuth**: Google Cloud Console integration with cross-domain authentication
- [x] **Environment Management**: Secure API key management in Cloud Run environment variables
- [x] **CI/CD Foundation**: GitHub Actions workflow for automated linting and testing

### **Phase 3: Enterprise Scale & Performance** 🔄
- [x] **Cloud Database Migration**: Firestore with per-organization collections and real-time updates
- [x] **Chat Session Database Integration**: Firestore-based chat history with proper indexing
- [ ] **Advanced File Processing**: Enhanced pipeline with batch processing and queue management
- [ ] **Organization Admin Panel**: User management, billing, and organization settings
- [ ] **Advanced Logging & Monitoring**: Organization-scoped audit trails and performance metrics
- [ ] **Performance Optimization**: Vector search caching and optimized embedding storage
- [ ] **High Availability**: Multi-region deployment with automated failover

### **Phase 4: Advanced Enterprise Features** 📋
- [ ] **Role-Based Access Control**: Admin, member, and read-only roles within organizations
- [ ] **Organization Billing & Plans**: Subscription management with usage-based pricing
- [ ] **Advanced Analytics**: Organization-specific usage reports and vector search analytics
- [ ] **Compliance Automation**: SOC2 Type II, GDPR, and industry-specific compliance features
- [ ] **API Rate Limiting**: Per-organization rate limits and usage quotas

### **Phase 5: Platform & Ecosystem** 🚀
- [ ] **Microservices Architecture**: Service mesh with per-organization service isolation
- [ ] **Advanced AI Features**: Custom model selection, fine-tuning, and organization-specific prompts
- [ ] **Real-time Collaboration**: Multi-user document editing with organization-scoped presence
- [ ] **Mobile & Desktop Apps**: Native applications with OAuth integration
- [ ] **Third-party Integrations**: Slack, Microsoft Teams, Google Workspace connectors
- [ ] **Developer Ecosystem**: Organization-scoped APIs, webhooks, and marketplace

## 📚 Documentation

- **[Deployment Guide](./DEPLOYMENT.md)** - Comprehensive deployment automation and troubleshooting
- **[Architecture Analysis](./ARCHITECTURE_ANALYSIS.md)** - Comprehensive technical evaluation and enterprise readiness assessment
- **[Executive Walkthrough](./EXECUTIVE_WALKTHROUGH.md)** - Detailed component breakdown and strategic technology choices  
- **[API Documentation](./API_DOCUMENTATION.md)** - Complete OpenAPI/Swagger-ready endpoint documentation
- **[Migration Guide](./MIGRATION_CHECKLIST.md)** - Containerization and Firebase integration roadmap
- **[Environment Setup](./ENVIRONMENT_SETUP.md)** - Configuration management for development and production

## 🤝 Contributing

This project demonstrates **modern multi-tenant SaaS architecture** with enterprise-grade security and scalability patterns. The codebase is designed for:

- **Learning**: Clear examples of Google OAuth, JWT authentication, and multi-tenant data isolation
- **B2B Product Development**: Ready-to-use patterns for organization-scoped SaaS applications
- **Enterprise Integration**: OAuth 2.0, REST APIs, and compliance-ready architecture
- **Production Deployment**: Complete authentication, authorization, and data isolation systems

## 🏆 **Multi-Tenant Capabilities Summary**

| Feature | Implementation | Benefit |
|---------|---------------|---------|
| **🔐 Authentication** | Google OAuth 2.0 + JWT | Industry-standard security |
| **🏢 Organization Isolation** | Domain-based auto-creation | Zero setup, perfect isolation |
| **📄 Document Management** | Per-org Firestore storage | Complete data separation |
| **🤖 AI & RAG** | Organization-scoped vectors | Private AI conversations |
| **💬 Chat History** | Auto-titled persistent sessions | Intelligent conversation management |
| **🧠 Smart Titles** | GPT-4o-mini generated summaries | Meaningful conversation organization |
| **👥 User Management** | Automatic user/org creation | Seamless onboarding |
| **🔒 API Security** | JWT middleware + org verification | Enterprise-grade protection |
| **📊 Analytics** | Organization-specific stats | Business intelligence ready |
| **🚀 Scalability** | Stateless design | Unlimited organizations |

**Perfect for**: B2B SaaS products, enterprise document processing, multi-tenant AI applications, and organization-specific data management platforms.

---