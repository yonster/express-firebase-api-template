import OpenAI from 'openai'
import fs from 'fs/promises'
import path from 'path'

export interface DocumentChunk {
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

export interface VectorSearchResult {
  chunk: DocumentChunk
  similarity: number
}

export class VectorStore {
  private openai: OpenAI
  private vectorsPath: string
  private organizationDomain: string
  private chunks: DocumentChunk[] = []

  constructor(organizationDomain: string, openaiApiKey?: string) {
    this.openai = new OpenAI({
      apiKey: openaiApiKey || process.env.OPENAI_API_KEY
    })
    this.organizationDomain = organizationDomain
    // Each organization gets its own vector store file
    this.vectorsPath = path.join(process.cwd(), 'data', 'vectors', `${organizationDomain}.json`)
    this.loadVectors()
  }

  private async loadVectors(): Promise<void> {
    try {
      // Ensure vectors directory exists
      await fs.mkdir(path.dirname(this.vectorsPath), { recursive: true })
      
      const data = await fs.readFile(this.vectorsPath, 'utf-8')
      this.chunks = JSON.parse(data)
      console.log(`📚 Loaded ${this.chunks.length} vector chunks for ${this.organizationDomain}`)
    } catch (error) {
      console.log(`📚 No existing vectors found for ${this.organizationDomain}, starting fresh`)
      this.chunks = []
    }
  }

  private async saveVectors(): Promise<void> {
    // Ensure vectors directory exists
    await fs.mkdir(path.dirname(this.vectorsPath), { recursive: true })
    await fs.writeFile(this.vectorsPath, JSON.stringify(this.chunks, null, 2))
    console.log(`💾 Saved ${this.chunks.length} vector chunks for ${this.organizationDomain}`)
  }

  private chunkText(text: string, maxChunkSize: number = 1000): string[] {
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0)
    const chunks: string[] = []
    let currentChunk = ''

    for (const sentence of sentences) {
      const trimmedSentence = sentence.trim()
      if (currentChunk.length + trimmedSentence.length > maxChunkSize && currentChunk.length > 0) {
        chunks.push(currentChunk.trim())
        currentChunk = trimmedSentence
      } else {
        currentChunk += (currentChunk ? '. ' : '') + trimmedSentence
      }
    }

    if (currentChunk.trim()) {
      chunks.push(currentChunk.trim())
    }

    return chunks.length > 0 ? chunks : [text] // Fallback to original text if no chunks
  }

  private cosineSimilarity(a: number[], b: number[]): number {
    const dotProduct = a.reduce((sum, val, i) => sum + val * b[i], 0)
    const magnitudeA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0))
    const magnitudeB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0))
    return dotProduct / (magnitudeA * magnitudeB)
  }

  async addDocument(document: {
    id: string
    title: string
    content: string
    fileName?: string
    fileType?: string
  }): Promise<void> {
    console.log(`Adding document ${document.id} to vector store...`)

    // Remove existing chunks for this document
    this.chunks = this.chunks.filter(chunk => chunk.documentId !== document.id)

    // Chunk the document content
    const textChunks = this.chunkText(document.content)
    console.log(`Created ${textChunks.length} chunks for document ${document.title}`)

    // Generate embeddings for each chunk
    for (let i = 0; i < textChunks.length; i++) {
      const chunk = textChunks[i]
      try {
        const response = await this.openai.embeddings.create({
          model: 'text-embedding-3-small',
          input: chunk
        })

        const embedding = response.data[0].embedding

        const documentChunk: DocumentChunk = {
          id: `${document.id}_chunk_${i}`,
          documentId: document.id,
          content: chunk,
          embedding,
          metadata: {
            title: document.title,
            fileName: document.fileName,
            fileType: document.fileType,
            chunkIndex: i,
            totalChunks: textChunks.length
          }
        }

        this.chunks.push(documentChunk)
        console.log(`Added chunk ${i + 1}/${textChunks.length} for ${document.title}`)
      } catch (error) {
        console.error(`Error creating embedding for chunk ${i}:`, error)
        throw error
      }
    }

    await this.saveVectors()
    console.log(`Successfully added ${textChunks.length} chunks for document ${document.title}`)
  }

  async removeDocument(documentId: string): Promise<void> {
    const initialCount = this.chunks.length
    this.chunks = this.chunks.filter(chunk => chunk.documentId !== documentId)
    const removedCount = initialCount - this.chunks.length
    
    if (removedCount > 0) {
      await this.saveVectors()
      console.log(`Removed ${removedCount} chunks for document ${documentId}`)
    }
  }

  async searchSimilar(query: string, limit: number = 5, minSimilarity: number = 0.7): Promise<VectorSearchResult[]> {
    if (this.chunks.length === 0) {
      console.log('No chunks available for search')
      return []
    }

    console.log(`Searching for: "${query}" (limit: ${limit}, minSimilarity: ${minSimilarity})`)

    try {
      // Generate embedding for the query
      const response = await this.openai.embeddings.create({
        model: 'text-embedding-3-small',
        input: query
      })

      const queryEmbedding = response.data[0].embedding

      // Calculate similarities
      const results: VectorSearchResult[] = this.chunks.map(chunk => ({
        chunk,
        similarity: this.cosineSimilarity(queryEmbedding, chunk.embedding)
      }))

      // Filter by minimum similarity and sort by similarity (descending)
      const filteredResults = results
        .filter(result => result.similarity >= minSimilarity)
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, limit)

      console.log(`Found ${filteredResults.length} relevant chunks (similarity >= ${minSimilarity})`)

      return filteredResults
    } catch (error) {
      console.error('Error during vector search:', error)
      throw error
    }
  }

  async getStats(): Promise<{
    totalChunks: number
    documentsIndexed: number
    avgChunksPerDocument: number
  }> {
    const uniqueDocuments = new Set(this.chunks.map(chunk => chunk.documentId))
    return {
      totalChunks: this.chunks.length,
      documentsIndexed: uniqueDocuments.size,
      avgChunksPerDocument: uniqueDocuments.size > 0 ? this.chunks.length / uniqueDocuments.size : 0
    }
  }

  async rebuildIndex(documents: Array<{
    id: string
    title: string
    content: string
    fileName?: string
    fileType?: string
  }>): Promise<void> {
    console.log('Rebuilding vector index...')
    this.chunks = []
    
    for (const document of documents) {
      await this.addDocument(document)
    }
    
    console.log(`Vector index rebuilt with ${this.chunks.length} chunks from ${documents.length} documents`)
  }
}

// Organization-specific vector store instances
const vectorStoreInstances: Map<string, VectorStore> = new Map()

export const getVectorStore = (organizationDomain: string, openaiApiKey?: string): VectorStore => {
  if (!vectorStoreInstances.has(organizationDomain)) {
    vectorStoreInstances.set(organizationDomain, new VectorStore(organizationDomain, openaiApiKey))
  }
  return vectorStoreInstances.get(organizationDomain)!
}

// Helper function to get organization stats across all orgs (for admin purposes)
export const getAllOrganizationStats = async (): Promise<{[domain: string]: any}> => {
  const stats: {[domain: string]: any} = {}
  
  // Read all vector files in the vectors directory
  try {
    const vectorsDir = path.join(process.cwd(), 'data', 'vectors')
    await fs.mkdir(vectorsDir, { recursive: true })
    const files = await fs.readdir(vectorsDir)
    
    for (const file of files) {
      if (file.endsWith('.json')) {
        const domain = file.replace('.json', '')
        try {
          const vectorStore = getVectorStore(domain)
          stats[domain] = await vectorStore.getStats()
        } catch (error) {
          console.error(`Error getting stats for ${domain}:`, error)
          stats[domain] = { error: 'Failed to load stats' }
        }
      }
    }
  } catch (error) {
    console.error('Error reading vector directories:', error)
  }
  
  return stats
}