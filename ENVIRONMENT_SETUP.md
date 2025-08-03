# Environment Setup Guide for abFab

## Overview
This guide covers environment variable configuration for both development and production deployments, including Docker containerization.

## Quick Start

### 1. Copy Environment Templates
```bash
# Root environment (server configuration)
cp .env.template .env

# Client environment (React/Vite configuration)  
cp client/.env.template client/.env
```

### 2. Fill in Required Values
Edit the `.env` files with your actual configuration values:

**Critical Variables**:
- `OPENAI_API_KEY`: Your OpenAI API key from https://platform.openai.com/api-keys
- `FIREBASE_PROJECT_ID`: Your Firebase project ID
- `FIREBASE_PRIVATE_KEY`: Firebase service account private key
- `FIREBASE_CLIENT_EMAIL`: Firebase service account email

## Environment Files Structure

```
abFab/
├── .env                    # Server environment variables
├── .env.template           # Server environment template
├── .env.example           # Server environment examples
├── client/
│   ├── .env               # Client environment variables (create from template)
│   └── .env.template      # Client environment template
└── ENVIRONMENT_SETUP.md   # This file
```

## Configuration Categories

### Server Configuration (`/.env`)

#### 1. Basic Server Settings
```bash
PORT=8080                    # Server port
NODE_ENV=development         # Environment mode
FRONTEND_URL=http://localhost:3000  # CORS origin
```

#### 2. OpenAI Integration
```bash
OPENAI_API_KEY=sk-...        # Required for AI features
OPENAI_MODEL=gpt-3.5-turbo   # Optional model selection
```

#### 3. Firebase Configuration
```bash
# Production Firebase
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n..."
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-...@your-project.iam.gserviceaccount.com
FIREBASE_STORAGE_BUCKET=your-project.appspot.com

# Local Development (Firebase Emulator)
USE_FIREBASE_EMULATOR=true
FIREBASE_EMULATOR_HOST=localhost
FIRESTORE_EMULATOR_PORT=8080
FIREBASE_STORAGE_EMULATOR_PORT=9199
```

### Client Configuration (`/client/.env`)

#### 1. API Connection
```bash
VITE_API_BASE_URL=http://localhost:8080    # Backend API URL
```

#### 2. Firebase Client SDK
```bash
VITE_FIREBASE_API_KEY=AIza...               # Firebase web API key
VITE_FIREBASE_PROJECT_ID=your-project-id    # Same as server
VITE_USE_FIREBASE_EMULATOR=true             # Use emulator in dev
```

## Development Modes

### Mode 1: Current File-Based System
```bash
# Server .env
PORT=8080
OPENAI_API_KEY=sk-your-key
USE_FIREBASE_EMULATOR=false  # Disable Firebase

# Client .env  
VITE_API_BASE_URL=http://localhost:8080
```

### Mode 2: Firebase Emulator (Local)
```bash
# Server .env
PORT=8080
OPENAI_API_KEY=sk-your-key
USE_FIREBASE_EMULATOR=true
FIREBASE_PROJECT_ID=demo-project
FIRESTORE_EMULATOR_PORT=8080

# Client .env
VITE_API_BASE_URL=http://localhost:8080
VITE_USE_FIREBASE_EMULATOR=true
VITE_FIREBASE_PROJECT_ID=demo-project
```

### Mode 3: Production Firebase
```bash
# Server .env
PORT=8080
OPENAI_API_KEY=sk-your-key
USE_FIREBASE_EMULATOR=false
FIREBASE_PROJECT_ID=your-prod-project
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n..."

# Client .env
VITE_API_BASE_URL=https://your-api-domain.com
VITE_USE_FIREBASE_EMULATOR=false
VITE_FIREBASE_PROJECT_ID=your-prod-project
```

## Docker Configuration

### Environment Variables in Docker Compose
```yaml
# docker-compose.yml
services:
  api:
    environment:
      - PORT=${PORT:-8080}
      - NODE_ENV=${NODE_ENV:-development}
      - OPENAI_API_KEY=${OPENAI_API_KEY}
      - FIREBASE_PROJECT_ID=${FIREBASE_PROJECT_ID}
      - USE_FIREBASE_EMULATOR=${USE_FIREBASE_EMULATOR:-true}
    env_file:
      - .env

  client:
    environment:
      - VITE_API_BASE_URL=http://api:8080  # Internal Docker network
      - VITE_FIREBASE_PROJECT_ID=${FIREBASE_PROJECT_ID}
    env_file:
      - client/.env
```

### Docker Environment File Loading
```bash
# Docker Compose automatically loads:
.env                    # Root environment file
client/.env            # Client-specific variables (if specified)
```

## Security Best Practices

### 1. Environment File Security
```bash
# Add to .gitignore
.env
client/.env
.env.local
.env.production
.env.staging

# Keep in version control
.env.template
.env.example
client/.env.template
```

### 2. Sensitive Data Handling
```bash
# ✅ Good: Use environment variables
OPENAI_API_KEY=${OPENAI_API_KEY}

# ❌ Bad: Hardcode in source
const apiKey = 'sk-1234567890abcdef'
```

### 3. Production Secrets
- Use secret management systems (AWS Secrets Manager, Azure Key Vault, etc.)
- Rotate API keys regularly
- Use least-privilege Firebase service accounts
- Enable Firebase security rules

## Troubleshooting

### Common Issues

#### 1. CORS Errors
```bash
# Ensure FRONTEND_URL matches your client URL
FRONTEND_URL=http://localhost:3000  # For React dev server
CORS_ORIGINS=http://localhost:3001,http://localhost:5173  # Additional origins
```

#### 2. Firebase Connection Issues
```bash
# Check emulator settings
USE_FIREBASE_EMULATOR=true
FIREBASE_EMULATOR_HOST=localhost
FIRESTORE_EMULATOR_PORT=8080

# Verify project ID matches between server and client
FIREBASE_PROJECT_ID=same-project-id  # Server .env
VITE_FIREBASE_PROJECT_ID=same-project-id  # Client .env
```

#### 3. OpenAI API Errors
```bash
# Verify API key format
OPENAI_API_KEY=sk-...  # Must start with 'sk-'

# Check API key permissions at https://platform.openai.com/api-keys
```

### Environment Validation

Add to your server startup:
```javascript
// Validate required environment variables
const required = ['OPENAI_API_KEY', 'FIREBASE_PROJECT_ID']
const missing = required.filter(key => !process.env[key])
if (missing.length > 0) {
  console.error('Missing required environment variables:', missing)
  process.exit(1)
}
```

## Migration Checklist

When moving from file-based to Firebase:
- [ ] Copy `.env.template` to `.env`
- [ ] Set up Firebase project and get credentials
- [ ] Configure Firebase emulator for local development
- [ ] Update client environment for Firebase SDK
- [ ] Test both emulator and production modes
- [ ] Update Docker Compose configuration
- [ ] Document team-specific setup instructions