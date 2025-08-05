import fs from 'fs/promises'
import path from 'path'

interface ErrnoException extends Error {
  code?: string
  errno?: number
  path?: string
  syscall?: string
}

const DATA_DIR = path.join(process.cwd(), 'data')
const OLD_DOCUMENTS_FILE = path.join(DATA_DIR, 'documents.json')
const OLD_VECTORS_FILE = path.join(DATA_DIR, 'vectors.json')

interface OldDocument {
  id: string
  title: string
  content: string
  createdAt: string
  updatedAt: string
  fileName?: string
  fileType?: string
  fileSize?: number
}

interface NewDocument extends OldDocument {
  organizationDomain: string
}

interface DocumentChunk {
  id: string
  documentId: string
  content: string
  embedding: number[]
  metadata: {
    title: string
    fileName?: string
    fileType?: string
    chunkIndex: number
    totalChunks: number
  }
}

const LOCALHOST_DOMAIN = 'localhost'

export const migrateExistingData = async (): Promise<void> => {
  console.log('🔄 Starting data migration to organization-scoped structure...')
  
  try {
    // Migrate documents
    await migrateDocuments()
    
    // Migrate vector store
    await migrateVectorStore()
    
    console.log('✅ Data migration completed successfully!')
    
  } catch (error) {
    console.error('❌ Error during data migration:', error)
    throw error
  }
}

async function migrateDocuments(): Promise<void> {
  try {
    // Check if old documents file exists
    const oldData = await fs.readFile(OLD_DOCUMENTS_FILE, 'utf-8')
    const oldDocuments: OldDocument[] = JSON.parse(oldData)
    
    if (oldDocuments.length === 0) {
      console.log('📄 No documents to migrate')
      return
    }
    
    console.log(`📄 Migrating ${oldDocuments.length} documents to localhost organization...`)
    
    // Convert to new format with organization domain
    const newDocuments: NewDocument[] = oldDocuments.map(doc => ({
      ...doc,
      organizationDomain: LOCALHOST_DOMAIN
    }))
    
    // Save to new location
    const newDocumentsDir = path.join(DATA_DIR, 'documents')
    await fs.mkdir(newDocumentsDir, { recursive: true })
    
    const newDocumentsFile = path.join(newDocumentsDir, `${LOCALHOST_DOMAIN}.json`)
    await fs.writeFile(newDocumentsFile, JSON.stringify(newDocuments, null, 2))
    
    // Backup old file
    await fs.rename(OLD_DOCUMENTS_FILE, `${OLD_DOCUMENTS_FILE}.backup`)
    
    console.log(`📄 Migrated ${newDocuments.length} documents to ${LOCALHOST_DOMAIN} organization`)
    
  } catch (error) {
    if ((error as ErrnoException).code === 'ENOENT') {
      console.log('📄 No existing documents.json file found, skipping document migration')
    } else {
      throw error
    }
  }
}

async function migrateVectorStore(): Promise<void> {
  try {
    // Check if old vectors file exists
    const oldData = await fs.readFile(OLD_VECTORS_FILE, 'utf-8')
    const oldChunks: DocumentChunk[] = JSON.parse(oldData)
    
    if (oldChunks.length === 0) {
      console.log('🔍 No vector chunks to migrate')
      return
    }
    
    console.log(`🔍 Migrating ${oldChunks.length} vector chunks to localhost organization...`)
    
    // Save to new organization-specific location
    const newVectorsDir = path.join(DATA_DIR, 'vectors')
    await fs.mkdir(newVectorsDir, { recursive: true })
    
    const newVectorsFile = path.join(newVectorsDir, `${LOCALHOST_DOMAIN}.json`)
    await fs.writeFile(newVectorsFile, JSON.stringify(oldChunks, null, 2))
    
    // Backup old file
    await fs.rename(OLD_VECTORS_FILE, `${OLD_VECTORS_FILE}.backup`)
    
    console.log(`🔍 Migrated ${oldChunks.length} vector chunks to ${LOCALHOST_DOMAIN} organization`)
    
  } catch (error) {
    if ((error as ErrnoException).code === 'ENOENT') {
      console.log('🔍 No existing vectors.json file found, skipping vector migration')
    } else {
      throw error
    }
  }
}

// Run migration if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  migrateExistingData()
    .then(() => {
      console.log('Migration script completed')
      process.exit(0)
    })
    .catch((error) => {
      console.error('Migration script failed:', error)
      process.exit(1)
    })
}