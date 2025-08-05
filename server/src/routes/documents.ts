import express from 'express'
import { v4 as uuidv4 } from 'uuid'
import fs from 'fs/promises'
import path from 'path'
import multer from 'multer'
import { processFile, getSupportedTypes, isFileSupported } from '../utils/fileProcessor.js'
import { getVectorStore } from '../utils/vectorStore.js'
import { authenticateToken, AuthenticatedRequest } from '../middleware/auth.js'

const router = express.Router()

interface Document {
  id: string
  organizationDomain: string  // NEW: Organization isolation
  title: string
  content: string
  createdAt: string
  updatedAt: string
  fileName?: string
  fileType?: string
  fileSize?: number
}

// Organization-scoped file storage
const DATA_DIR = path.join(process.cwd(), 'data')
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads')

// Get organization-specific documents file path
const getDocumentsFile = (organizationDomain: string): string => {
  return path.join(DATA_DIR, 'documents', `${organizationDomain}.json`)
}

// Configure multer for file uploads
const upload = multer({
  dest: UPLOADS_DIR,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (isFileSupported(file.mimetype)) {
      cb(null, true)
    } else {
      cb(new Error(`Unsupported file type: ${file.mimetype}. Supported types: ${getSupportedTypes().join(', ')}`))
    }
  }
})

// Ensure data directories exist
const ensureDataDir = async () => {
  try {
    await fs.access(DATA_DIR)
  } catch {
    await fs.mkdir(DATA_DIR, { recursive: true })
  }
  
  try {
    await fs.access(UPLOADS_DIR)
  } catch {
    await fs.mkdir(UPLOADS_DIR, { recursive: true })
  }
}

// Load documents for a specific organization
const loadDocuments = async (organizationDomain: string): Promise<Document[]> => {
  try {
    await ensureDataDir()
    const documentsFile = getDocumentsFile(organizationDomain)
    
    // Ensure documents directory exists
    await fs.mkdir(path.dirname(documentsFile), { recursive: true })
    
    const data = await fs.readFile(documentsFile, 'utf-8')
    return JSON.parse(data)
  } catch {
    return []
  }
}

// Save documents for a specific organization
const saveDocuments = async (organizationDomain: string, documents: Document[]): Promise<void> => {
  await ensureDataDir()
  const documentsFile = getDocumentsFile(organizationDomain)
  
  // Ensure documents directory exists
  await fs.mkdir(path.dirname(documentsFile), { recursive: true })
  
  await fs.writeFile(documentsFile, JSON.stringify(documents, null, 2))
}

// GET /api/documents/supported-types - Get supported file types
router.get('/supported-types', (req, res) => {
  res.json({
    supportedTypes: getSupportedTypes(),
    maxFileSize: '10MB'
  })
})

// GET /api/documents/vector-info - Get vector store info for organization
router.get('/vector-info', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.organization) {
      return res.status(401).json({ error: 'Organization context required' })
    }

    const vectorsPath = path.join(process.cwd(), 'data', 'vectors', `${req.organization.domain}.json`)
    let vectorInfo: {
      vectorFileExists: boolean
      fileSize: number
      documentsProcessed: number
      totalChunks?: number
      message: string
      organizationDomain: string
    } = {
      vectorFileExists: false,
      fileSize: 0,
      documentsProcessed: 0,
      message: 'Vector store not initialized for your organization',
      organizationDomain: req.organization.domain
    }
    
    try {
      const stats = await fs.stat(vectorsPath)
      const data = await fs.readFile(vectorsPath, 'utf-8')
      const chunks = JSON.parse(data)
      const uniqueDocuments = new Set(chunks.map((chunk: { documentId: string }) => chunk.documentId))
      
      vectorInfo = {
        vectorFileExists: true,
        fileSize: stats.size,
        documentsProcessed: uniqueDocuments.size,
        totalChunks: chunks.length,
        message: `Vector store contains ${chunks.length} chunks from ${uniqueDocuments.size} documents`,
        organizationDomain: req.organization.domain
      }
    } catch {
      // File doesn't exist or can't be read - use default values
    }
    
    res.json(vectorInfo)
  } catch (error) {
    console.error('Error getting vector info:', error)
    res.status(500).json({ error: 'Failed to get vector information' })
  }
})

// GET /api/documents/vector-stats - Get vector store statistics for organization
router.get('/vector-stats', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.organization) {
      return res.status(401).json({ error: 'Organization context required' })
    }

    const apiKey = process.env.OPENAI_API_KEY
    if (!apiKey) {
      return res.status(500).json({ 
        error: 'OpenAI API key not configured',
        message: 'Please set OPENAI_API_KEY environment variable'
      })
    }
    
    const vectorStore = getVectorStore(req.organization.domain, apiKey)
    const stats = await vectorStore.getStats()
    res.json({
      ...stats,
      organizationDomain: req.organization.domain,
      organizationName: req.organization.name
    })
  } catch (error) {
    console.error('Error getting vector stats:', error)
    const message = error instanceof Error ? error.message : 'Failed to get vector statistics'
    res.status(500).json({ error: message })
  }
})

// GET /api/documents - Get all documents for organization
router.get('/', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.organization) {
      return res.status(401).json({ error: 'Organization context required' })
    }

    const documents = await loadDocuments(req.organization.domain)
    res.json(documents)
  } catch (error) {
    console.error('Error loading documents:', error)
    res.status(500).json({ error: 'Failed to load documents' })
  }
})

// GET /api/documents/:id - Get a specific document from organization
router.get('/:id', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.organization) {
      return res.status(401).json({ error: 'Organization context required' })
    }

    const documents = await loadDocuments(req.organization.domain)
    const document = documents.find(doc => doc.id === req.params.id)
    
    if (!document) {
      return res.status(404).json({ error: 'Document not found' })
    }
    
    // Verify document belongs to user's organization
    if (document.organizationDomain !== req.organization.domain) {
      return res.status(403).json({ error: 'Access denied to document from different organization' })
    }
    
    res.json(document)
  } catch (error) {
    console.error('Error loading document:', error)
    res.status(500).json({ error: 'Failed to load document' })
  }
})

// POST /api/documents - Create a new document in organization
router.post('/', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.organization) {
      return res.status(401).json({ error: 'Organization context required' })
    }

    const { title, content } = req.body
    
    if (!title || !content) {
      return res.status(400).json({ error: 'Title and content are required' })
    }
    
    const documents = await loadDocuments(req.organization.domain)
    const newDocument: Document = {
      id: uuidv4(),
      organizationDomain: req.organization.domain,  // Bind to organization
      title: title.trim(),
      content: content.trim(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    
    documents.push(newDocument)
    await saveDocuments(req.organization.domain, documents)
    
    // Add to organization's vector store
    try {
      const vectorStore = getVectorStore(req.organization.domain)
      await vectorStore.addDocument(newDocument)
      console.log(`📄 Added document ${newDocument.title} to vector store for ${req.organization.domain}`)
    } catch (vectorError) {
      console.error('Error adding document to vector store:', vectorError)
      // Continue without vector store - don't fail the document creation
    }
    
    res.status(201).json(newDocument)
  } catch (error) {
    console.error('Error creating document:', error)
    res.status(500).json({ error: 'Failed to create document' })
  }
})

// POST /api/documents/upload - Upload and process a file for organization
router.post('/upload', authenticateToken, upload.single('file'), async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.organization) {
      return res.status(401).json({ error: 'Organization context required' })
    }

    const file = req.file
    if (!file) {
      return res.status(400).json({ error: 'No file uploaded' })
    }

    console.log(`📤 Upload received for ${req.organization.domain}:`, {
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      path: file.path
    })

    // Process the uploaded file
    const processedFile = await processFile(file.path, file.originalname, file.mimetype)
    
    const documents = await loadDocuments(req.organization.domain)
    const newDocument: Document = {
      id: uuidv4(),
      organizationDomain: req.organization.domain,  // Bind to organization
      title: processedFile.title,
      content: processedFile.content,
      fileName: processedFile.fileName,
      fileType: processedFile.fileType,
      fileSize: processedFile.fileSize,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    
    documents.push(newDocument)
    await saveDocuments(req.organization.domain, documents)
    
    // Add to organization's vector store
    try {
      const vectorStore = getVectorStore(req.organization.domain)
      await vectorStore.addDocument(newDocument)
      console.log(`📄 Added uploaded document ${newDocument.title} to vector store for ${req.organization.domain}`)
    } catch (vectorError) {
      console.error('Error adding uploaded document to vector store:', vectorError)
      // Continue without vector store - don't fail the document creation
    }
    
    res.status(201).json(newDocument)
  } catch (error) {
    console.error('Error uploading document:', {
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
      file: req.file ? {
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size
      } : 'No file'
    })
    const message = error instanceof Error ? error.message : 'Failed to upload document'
    res.status(500).json({ error: message })
  }
})

// PUT /api/documents/:id - Update a document in organization
router.put('/:id', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.organization) {
      return res.status(401).json({ error: 'Organization context required' })
    }

    const { title, content } = req.body
    const documents = await loadDocuments(req.organization.domain)
    const docIndex = documents.findIndex(doc => doc.id === req.params.id)
    
    if (docIndex === -1) {
      return res.status(404).json({ error: 'Document not found' })
    }
    
    // Verify document belongs to user's organization
    if (documents[docIndex].organizationDomain !== req.organization.domain) {
      return res.status(403).json({ error: 'Access denied to document from different organization' })
    }
    
    if (title !== undefined) {
      documents[docIndex].title = title.trim()
    }
    
    if (content !== undefined) {
      documents[docIndex].content = content.trim()
    }
    
    documents[docIndex].updatedAt = new Date().toISOString()
    
    await saveDocuments(req.organization.domain, documents)
    
    // Update in organization's vector store if content changed
    if (content !== undefined) {
      try {
        const vectorStore = getVectorStore(req.organization.domain)
        await vectorStore.addDocument(documents[docIndex]) // This will replace existing chunks
        console.log(`📝 Updated document ${documents[docIndex].title} in vector store for ${req.organization.domain}`)
      } catch (vectorError) {
        console.error('Error updating document in vector store:', vectorError)
        // Continue without vector store - don't fail the document update
      }
    }
    
    res.json(documents[docIndex])
  } catch (error) {
    console.error('Error updating document:', error)
    res.status(500).json({ error: 'Failed to update document' })
  }
})

// DELETE /api/documents/:id - Delete a document from organization
router.delete('/:id', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.organization) {
      return res.status(401).json({ error: 'Organization context required' })
    }

    const documents = await loadDocuments(req.organization.domain)
    const docIndex = documents.findIndex(doc => doc.id === req.params.id)
    
    if (docIndex === -1) {
      return res.status(404).json({ error: 'Document not found' })
    }
    
    // Verify document belongs to user's organization
    if (documents[docIndex].organizationDomain !== req.organization.domain) {
      return res.status(403).json({ error: 'Access denied to document from different organization' })
    }
    
    const documentId = documents[docIndex].id
    const documentTitle = documents[docIndex].title
    
    documents.splice(docIndex, 1)
    await saveDocuments(req.organization.domain, documents)
    
    // Remove from organization's vector store
    try {
      const vectorStore = getVectorStore(req.organization.domain)
      await vectorStore.removeDocument(documentId)
      console.log(`🗑️ Removed document ${documentTitle} from vector store for ${req.organization.domain}`)
    } catch (vectorError) {
      console.error('Error removing document from vector store:', vectorError)
      // Continue without vector store - don't fail the document deletion
    }
    
    res.status(204).send()
  } catch (error) {
    console.error('Error deleting document:', error)
    res.status(500).json({ error: 'Failed to delete document' })
  }
})

// POST /api/documents/search - Vector similarity search within organization
router.post('/search', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.organization) {
      return res.status(401).json({ error: 'Organization context required' })
    }

    const { query, limit = 5, minSimilarity = 0.7 } = req.body
    
    if (!query || typeof query !== 'string') {
      return res.status(400).json({ error: 'Query is required and must be a string' })
    }
    
    const apiKey = process.env.OPENAI_API_KEY
    if (!apiKey) {
      return res.status(500).json({ 
        error: 'OpenAI API key not configured',
        message: 'Please set OPENAI_API_KEY environment variable'
      })
    }
    
    const vectorStore = getVectorStore(req.organization.domain, apiKey)
    const results = await vectorStore.searchSimilar(query, limit, minSimilarity)
    
    console.log(`🔍 Vector search in ${req.organization.domain}: "${query}" found ${results.length} results`)
    
    res.json({
      query,
      organizationDomain: req.organization.domain,
      results: results.map(result => ({
        documentId: result.chunk.documentId,
        content: result.chunk.content,
        similarity: result.similarity,
        metadata: result.chunk.metadata
      }))
    })
  } catch (error) {
    console.error('Error performing vector search:', error)
    const message = error instanceof Error ? error.message : 'Failed to perform search'
    res.status(500).json({ error: message })
  }
})

export { router as documentsRouter }