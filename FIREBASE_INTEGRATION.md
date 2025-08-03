# Firebase Integration Plan for abFab

## Current Architecture vs Firebase

### Current State (File-based)
```
abFab/
├── server/data/
│   ├── documents.json      # Document metadata & content
│   └── uploads/            # Temporary file storage
```

### Target Firebase Architecture
```
Firebase Project/
├── Firestore Database/
│   └── documents/          # Collection for document metadata & content
├── Storage/
│   ├── uploads/            # Permanent file storage
│   └── processed/          # Processed file cache (optional)
└── Auth/                   # User authentication (future)
```

## Firebase Services Integration

### 1. Firestore Database
**Purpose**: Replace JSON file storage for document metadata and content

**Collection Structure**:
```javascript
// documents collection
{
  id: "auto-generated-or-uuid",
  title: "Business Plan Summary",
  content: "Extracted text content...",
  fileName: "business-plan.pdf",
  fileType: "pdf",
  fileSize: 1048576,
  storageUrl: "gs://bucket/uploads/uuid-filename.pdf", // Firebase Storage reference
  createdAt: firebase.firestore.Timestamp,
  updatedAt: firebase.firestore.Timestamp,
  userId: "future-auth-user-id" // For multi-user support
}
```

**Migration Steps**:
- [ ] Replace `loadDocuments()` with Firestore queries
- [ ] Replace `saveDocuments()` with Firestore batch writes
- [ ] Update CRUD operations to use Firestore SDK
- [ ] Handle real-time updates (optional)

### 2. Firebase Storage
**Purpose**: Replace temporary uploads directory with permanent cloud storage

**Bucket Structure**:
```
gs://your-project-bucket/
├── uploads/
│   ├── {userId}/           # User-specific uploads (future)
│   └── {documentId}/       # Document-specific files
└── temp/                   # Temporary processing files
```

**Integration Points**:
- [ ] Upload files directly to Firebase Storage
- [ ] Generate signed URLs for file access
- [ ] Store Storage references in Firestore documents
- [ ] Handle file cleanup after processing

### 3. Firebase Auth (Future Enhancement)
**Purpose**: Add user authentication and multi-tenancy

**Current Impact**: 
- Documents are global (no user isolation)
- API endpoints have no authentication

**Future Integration**:
- [ ] Add auth middleware to API routes
- [ ] Filter documents by userId
- [ ] Implement user-specific file storage
- [ ] Add user profile management

## Code Migration Points

### 1. Document Storage (`server/src/routes/documents.ts`)

**Current**:
```javascript
const loadDocuments = async (): Promise<Document[]> => {
  const data = await fs.readFile(DOCUMENTS_FILE, 'utf-8')
  return JSON.parse(data)
}
```

**Firebase**:
```javascript
const loadDocuments = async (): Promise<Document[]> => {
  const snapshot = await db.collection('documents').get()
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
}
```

### 2. File Upload (`server/src/routes/documents.ts`)

**Current**:
```javascript
// Multer saves to local uploads directory
const upload = multer({ dest: UPLOADS_DIR })
```

**Firebase**:
```javascript
// Upload directly to Firebase Storage
const bucket = admin.storage().bucket()
const file = bucket.file(`uploads/${documentId}/${filename}`)
const stream = file.createWriteStream()
```

### 3. File Processing (`server/src/utils/fileProcessor.ts`)

**Current**:
```javascript
// Process local file, then delete
const fileBuffer = await fs.readFile(filePath)
await fs.unlink(filePath) // cleanup
```

**Firebase**:
```javascript
// Download from Storage, process, optionally cache result
const file = bucket.file(storageUrl)
const [buffer] = await file.download()
// Process buffer, store result back to Firestore
```

## Environment Variables for Firebase

### Required Firebase Config
```bash
# Firebase Project Configuration
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n..."
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-...@your-project.iam.gserviceaccount.com

# Firebase Storage
FIREBASE_STORAGE_BUCKET=your-project.appspot.com

# Firebase Auth (future)
FIREBASE_WEB_API_KEY=AIza...

# Development (Firebase Emulator)
FIREBASE_EMULATOR_HOST=localhost
FIRESTORE_EMULATOR_PORT=8080
FIREBASE_STORAGE_EMULATOR_PORT=9199
FIREBASE_AUTH_EMULATOR_PORT=9099
```

### Docker Compose Integration
```yaml
# In docker-compose.yml
services:
  api:
    environment:
      - FIREBASE_PROJECT_ID=${FIREBASE_PROJECT_ID}
      - FIREBASE_PRIVATE_KEY=${FIREBASE_PRIVATE_KEY}
      - FIREBASE_CLIENT_EMAIL=${FIREBASE_CLIENT_EMAIL}
      - FIREBASE_STORAGE_BUCKET=${FIREBASE_STORAGE_BUCKET}
  
  firebase-emulator:
    image: firebase/emulator-suite
    ports:
      - "4000:4000"  # Emulator UI
      - "8080:8080"  # Firestore
      - "9199:9199"  # Storage
      - "9099:9099"  # Auth
```

## Benefits of Firebase Integration

### Scalability
- **Current**: Single JSON file, no concurrent access handling
- **Firebase**: Distributed database with real-time sync

### Reliability  
- **Current**: Local file system, risk of data loss
- **Firebase**: Cloud backup, high availability

### Features
- **Current**: Basic CRUD operations
- **Firebase**: Real-time updates, offline support, security rules

### Multi-user Support
- **Current**: Global document store
- **Firebase**: User-scoped data with authentication

## Migration Strategy

### Phase 1: Basic Migration
1. Replace file storage with Firestore
2. Replace uploads directory with Firebase Storage
3. Keep existing API endpoints unchanged
4. Test with Firebase emulator

### Phase 2: Enhanced Features
1. Add real-time document updates
2. Implement user authentication
3. Add security rules
4. Optimize for performance

### Phase 3: Production Ready
1. Set up proper Firebase project
2. Configure production security rules
3. Implement monitoring and logging
4. Add backup strategies

## Testing with Firebase Emulator

The template's emulator setup will allow:
- **Local development** without cloud costs
- **Isolated testing** with fresh data on each run
- **CI/CD integration** for automated testing
- **Production simulation** with realistic Firebase features