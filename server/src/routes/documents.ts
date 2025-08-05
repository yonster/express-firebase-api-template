import express from 'express'
import { v4 as uuidv4 } from 'uuid'
import fs from 'fs/promises'
import path from 'path'
import multer from 'multer'
import { processFile, getSupportedTypes, isFileSupported } from '../utils/fileProcessor.js'
import { getFirestoreVectorStore } from '../utils/firestoreVectorStore.js'
import { getDocuments, getDocument, createDocument, updateDocument, deleteDocument } from '../utils/firestoreDocuments.js'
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

// File upload storage  
const UPLOADS_DIR = path.join(process.cwd(), 'data', 'uploads')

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

// Ensure upload directory exists
const ensureUploadDir = async () => {
  try {
    await fs.access(UPLOADS_DIR)
  } catch {
    await fs.mkdir(UPLOADS_DIR, { recursive: true })
  }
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

    const apiKey = process.env.OPENAI_API_KEY
    if (!apiKey) {
      return res.status(500).json({ 
        error: 'OpenAI API key not configured',
        message: 'Please set OPENAI_API_KEY environment variable'
      })
    }
    
    const vectorStore = getFirestoreVectorStore(req.organization.domain, apiKey)
    const stats = await vectorStore.getStats()
    
    const vectorInfo = {
      vectorFileExists: stats.totalChunks > 0,
      fileSize: stats.totalChunks * 1536 * 4, // Approximate size calculation
      documentsProcessed: stats.documentsIndexed,
      totalChunks: stats.totalChunks,
      message: stats.totalChunks > 0 
        ? `Vector store contains ${stats.totalChunks} chunks from ${stats.documentsIndexed} documents`
        : 'Vector store not initialized for your organization',
      organizationDomain: req.organization.domain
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
    
    const vectorStore = getFirestoreVectorStore(req.organization.domain, apiKey)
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

    const documents = await getDocuments(req.organization.domain)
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

    const document = await getDocument(req.organization.domain, req.params.id)
    
    if (!document) {
      return res.status(404).json({ error: 'Document not found' })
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
    
    const newDocument = await createDocument(req.organization.domain, {
      title: title.trim(),
      content: content.trim()
    })
    
    // Add to organization's vector store
    try {
      const vectorStore = getFirestoreVectorStore(req.organization.domain)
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
    
    const newDocument = await createDocument(req.organization.domain, {
      title: processedFile.title,
      content: processedFile.content,
      fileName: processedFile.fileName,
      fileType: processedFile.fileType,
      fileSize: processedFile.fileSize
    })
    
    // Add to organization's vector store
    try {
      const vectorStore = getFirestoreVectorStore(req.organization.domain)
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
    
    const updates: any = {}
    if (title !== undefined) {
      updates.title = title.trim()
    }
    if (content !== undefined) {
      updates.content = content.trim()
    }
    
    const updatedDocument = await updateDocument(req.organization.domain, req.params.id, updates)
    
    if (!updatedDocument) {
      return res.status(404).json({ error: 'Document not found' })
    }
    
    // Update in organization's vector store if content changed
    if (content !== undefined) {
      try {
        const vectorStore = getFirestoreVectorStore(req.organization.domain)
        await vectorStore.addDocument(updatedDocument) // This will replace existing chunks
        console.log(`📝 Updated document ${updatedDocument.title} in vector store for ${req.organization.domain}`)
      } catch (vectorError) {
        console.error('Error updating document in vector store:', vectorError)
        // Continue without vector store - don't fail the document update
      }
    }
    
    res.json(updatedDocument)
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

    const document = await getDocument(req.organization.domain, req.params.id)
    
    if (!document) {
      return res.status(404).json({ error: 'Document not found' })
    }
    
    const success = await deleteDocument(req.organization.domain, req.params.id)
    
    if (!success) {
      return res.status(500).json({ error: 'Failed to delete document' })
    }
    
    // Remove from organization's vector store
    try {
      const vectorStore = getFirestoreVectorStore(req.organization.domain)
      await vectorStore.removeDocument(req.params.id)
      console.log(`🗑️ Removed document ${document.title} from vector store for ${req.organization.domain}`)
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
    
    const vectorStore = getFirestoreVectorStore(req.organization.domain, apiKey)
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