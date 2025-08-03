# abFab Migration Checklist

## Overview
Checklist for migrating abFab to containerized Express-Firebase template by mlaguren.

## Current abFab Features

### ✅ Backend (Express Server)
- **Port**: 8080 (configurable via PORT env var)
- **File Upload**: Multer-based with 10MB limit
- **File Processing**: PDF, DOCX, XLSX, TXT, CSV, MD, RTF, JSON
- **Document Storage**: JSON file-based (`data/documents.json`)
- **Upload Directory**: `data/uploads/` (temporary storage)
- **CORS**: Enabled for cross-origin requests

### ✅ Frontend (React + Vite)
- **Port**: 3001 (when 3000 is occupied)
- **OpenAI Integration**: API key stored in localStorage
- **File Upload UI**: Drag-and-drop with progress
- **Document Management**: CRUD operations
- **Responsive**: TailwindCSS styling

### ✅ API Endpoints
| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/health` | Health check |
| GET | `/api/documents` | List all documents |
| GET | `/api/documents/:id` | Get specific document |
| POST | `/api/documents` | Create new document |
| POST | `/api/documents/upload` | Upload & process file |
| PUT | `/api/documents/:id` | Update document |
| DELETE | `/api/documents/:id` | Delete document |
| GET | `/api/documents/supported-types` | Get supported file types |

## Migration Tasks

### 🔄 Data Layer Migration
- [ ] Replace JSON file storage with Firebase Firestore
- [ ] Migrate existing documents to Firestore
- [ ] Update file upload to Firebase Storage
- [ ] Remove local `data/` directory dependency

### 🔄 Environment Variables
- [ ] Create `.env.template` with required variables
- [ ] Document Firebase configuration variables
- [ ] Set up OpenAI API key handling
- [ ] Configure port and CORS settings

### 🔄 Docker Configuration
- [ ] Review template's Dockerfile patterns
- [ ] Ensure file processing libraries work in container
- [ ] Configure volume mounts for temporary uploads
- [ ] Set up multi-stage builds if needed

### 🔄 Firebase Integration Points
- [ ] **Documents**: Store in Firestore collection
- [ ] **File Uploads**: Use Firebase Storage buckets
- [ ] **Authentication**: Add user context (future)
- [ ] **Real-time**: Consider Firestore listeners

### 🔄 Dependencies Compatibility
- [ ] Verify pdfjs-dist works in Docker container
- [ ] Check mammoth, xlsx, multer in containerized environment
- [ ] Ensure Node.js version compatibility
- [ ] Update package.json scripts for container workflow

### 🔄 Development Workflow
- [ ] Update npm scripts for Docker Compose
- [ ] Configure hot reload in containers
- [ ] Set up debugger access through containers
- [ ] Document local development setup

## Potential Issues

### File Processing in Containers
- **pdfjs-dist**: Requires legacy build for Node.js - ensure this works in container
- **Memory Usage**: Large file processing may need memory limits adjustment
- **Temporary Storage**: Container-safe temporary file handling

### Environment Differences
- **File Paths**: Absolute paths may break in containers
- **Port Conflicts**: Ensure proper port mapping
- **CORS**: Update origins for containerized frontend

## Success Criteria
- [ ] All current features work in containerized environment
- [ ] Firebase emulator integration working
- [ ] Local development via `docker-compose up --build`
- [ ] File upload and processing functional
- [ ] OpenAI integration preserved
- [ ] No regression in UI/UX