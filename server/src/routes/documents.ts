import express from 'express'
import { v4 as uuidv4 } from 'uuid'
import fs from 'fs/promises'
import path from 'path'
import multer from 'multer'
import { processFile, getSupportedTypes, isFileSupported } from '../utils/fileProcessor.js'
import { getVectorStore } from '../utils/vectorStore.js'

const router = express.Router()

interface Document {
  id: string
  title: string
  content: string
  createdAt: string
  updatedAt: string
  fileName?: string
  fileType?: string
  fileSize?: number
}

// Simple file-based storage for demo purposes
const DATA_DIR = path.join(process.cwd(), 'data')
const DOCUMENTS_FILE = path.join(DATA_DIR, 'documents.json')
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads')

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

// Load documents from file
const loadDocuments = async (): Promise<Document[]> => {
  try {
    await ensureDataDir()
    const data = await fs.readFile(DOCUMENTS_FILE, 'utf-8')
    return JSON.parse(data)
  } catch {
    return []
  }
}

// Save documents to file
const saveDocuments = async (documents: Document[]): Promise<void> => {
  await ensureDataDir()
  await fs.writeFile(DOCUMENTS_FILE, JSON.stringify(documents, null, 2))
}

// GET /api/documents/supported-types - Get supported file types
router.get('/supported-types', (req, res) => {
  res.json({
    supportedTypes: getSupportedTypes(),
    maxFileSize: '10MB'
  })
})

// GET /api/documents/vector-info - Get vector store info (no API key required)
router.get('/vector-info', async (req, res) => {
  try {
    const vectorsPath = path.join(process.cwd(), 'data', 'vectors.json')
    let vectorInfo: {
      vectorFileExists: boolean
      fileSize: number
      documentsProcessed: number
      totalChunks?: number
      message: string
    } = {
      vectorFileExists: false,
      fileSize: 0,
      documentsProcessed: 0,
      message: 'Vector store not initialized'
    }
    
    try {
      const stats = await fs.stat(vectorsPath)
      const data = await fs.readFile(vectorsPath, 'utf-8')
      const chunks = JSON.parse(data)
      const uniqueDocuments = new Set(chunks.map((chunk: any) => chunk.documentId))
      
      vectorInfo = {
        vectorFileExists: true,
        fileSize: stats.size,
        documentsProcessed: uniqueDocuments.size,
        totalChunks: chunks.length,
        message: `Vector store contains ${chunks.length} chunks from ${uniqueDocuments.size} documents`
      }
    } catch (error) {
      // File doesn't exist or can't be read - use default values
    }
    
    res.json(vectorInfo)
  } catch (error) {
    console.error('Error getting vector info:', error)
    res.status(500).json({ error: 'Failed to get vector information' })
  }
})

// GET /api/documents/vector-stats - Get vector store statistics (requires API key)
router.get('/vector-stats', async (req, res) => {
  try {
    const apiKey = req.headers['x-openai-api-key'] as string || process.env.OPENAI_API_KEY
    if (!apiKey) {
      return res.status(400).json({ 
        error: 'OpenAI API key required',
        message: 'Please provide API key in X-OpenAI-API-Key header or set OPENAI_API_KEY environment variable'
      })
    }
    
    const vectorStore = getVectorStore(apiKey)
    const stats = await vectorStore.getStats()
    res.json(stats)
  } catch (error) {
    console.error('Error getting vector stats:', error)
    const message = error instanceof Error ? error.message : 'Failed to get vector statistics'
    res.status(500).json({ error: message })
  }
})

// GET /api/documents - Get all documents
router.get('/', async (req, res) => {
  try {
    const documents = await loadDocuments()
    res.json(documents)
  } catch (error) {
    console.error('Error loading documents:', error)
    res.status(500).json({ error: 'Failed to load documents' })
  }
})

// GET /api/documents/:id - Get a specific document
router.get('/:id', async (req, res) => {
  try {
    const documents = await loadDocuments()
    const document = documents.find(doc => doc.id === req.params.id)
    
    if (!document) {
      return res.status(404).json({ error: 'Document not found' })
    }
    
    res.json(document)
  } catch (error) {
    console.error('Error loading document:', error)
    res.status(500).json({ error: 'Failed to load document' })
  }
})

// POST /api/documents - Create a new document
router.post('/', async (req, res) => {
  try {
    const { title, content } = req.body
    
    if (!title || !content) {
      return res.status(400).json({ error: 'Title and content are required' })
    }
    
    const documents = await loadDocuments()
    const newDocument: Document = {
      id: uuidv4(),
      title: title.trim(),
      content: content.trim(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    
    documents.push(newDocument)
    await saveDocuments(documents)
    
    // Add to vector store
    try {
      const vectorStore = getVectorStore()
      await vectorStore.addDocument(newDocument)
      console.log(`Added document ${newDocument.title} to vector store`)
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

// POST /api/documents/upload - Upload and process a file
router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    const file = req.file
    if (!file) {
      return res.status(400).json({ error: 'No file uploaded' })
    }

    console.log('Upload received:', {
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      path: file.path
    })

    // Process the uploaded file
    const processedFile = await processFile(file.path, file.originalname, file.mimetype)
    
    const documents = await loadDocuments()
    const newDocument: Document = {
      id: uuidv4(),
      title: processedFile.title,
      content: processedFile.content,
      fileName: processedFile.fileName,
      fileType: processedFile.fileType,
      fileSize: processedFile.fileSize,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    
    documents.push(newDocument)
    await saveDocuments(documents)
    
    // Add to vector store
    try {
      const vectorStore = getVectorStore()
      await vectorStore.addDocument(newDocument)
      console.log(`Added uploaded document ${newDocument.title} to vector store`)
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

// PUT /api/documents/:id - Update a document
router.put('/:id', async (req, res) => {
  try {
    const { title, content } = req.body
    const documents = await loadDocuments()
    const docIndex = documents.findIndex(doc => doc.id === req.params.id)
    
    if (docIndex === -1) {
      return res.status(404).json({ error: 'Document not found' })
    }
    
    if (title !== undefined) {
      documents[docIndex].title = title.trim()
    }
    
    if (content !== undefined) {
      documents[docIndex].content = content.trim()
    }
    
    documents[docIndex].updatedAt = new Date().toISOString()
    
    await saveDocuments(documents)
    
    // Update in vector store if content changed
    if (content !== undefined) {
      try {
        const vectorStore = getVectorStore()
        await vectorStore.addDocument(documents[docIndex]) // This will replace existing chunks
        console.log(`Updated document ${documents[docIndex].title} in vector store`)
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

// DELETE /api/documents/:id - Delete a document
router.delete('/:id', async (req, res) => {
  try {
    const documents = await loadDocuments()
    const docIndex = documents.findIndex(doc => doc.id === req.params.id)
    
    if (docIndex === -1) {
      return res.status(404).json({ error: 'Document not found' })
    }
    
    const documentId = documents[docIndex].id
    const documentTitle = documents[docIndex].title
    
    documents.splice(docIndex, 1)
    await saveDocuments(documents)
    
    // Remove from vector store
    try {
      const vectorStore = getVectorStore()
      await vectorStore.removeDocument(documentId)
      console.log(`Removed document ${documentTitle} from vector store`)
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

// POST /api/documents/search - Vector similarity search
router.post('/search', async (req, res) => {
  try {
    const { query, limit = 5, minSimilarity = 0.7 } = req.body
    
    if (!query || typeof query !== 'string') {
      return res.status(400).json({ error: 'Query is required and must be a string' })
    }
    
    const apiKey = req.headers['x-openai-api-key'] as string || process.env.OPENAI_API_KEY
    if (!apiKey) {
      return res.status(400).json({ 
        error: 'OpenAI API key required',
        message: 'Please provide API key in X-OpenAI-API-Key header or set OPENAI_API_KEY environment variable'
      })
    }
    
    const vectorStore = getVectorStore(apiKey)
    const results = await vectorStore.searchSimilar(query, limit, minSimilarity)
    
    res.json({
      query,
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