// firestoreVectorStore.ts - Firestore version of vector store
import admin from 'firebase-admin';
import OpenAI from 'openai';

// Initialize Firebase Admin if not already done
if (!admin.apps.length) {
  admin.initializeApp({
    projectId: 'abfab-2025'
  });
}

const db = admin.firestore();

export interface DocumentChunk {
  id: string;
  documentId: string;
  content: string;
  embedding: number[];
  metadata: {
    title: string;
    fileName?: string;
    fileType?: string;
    chunkIndex: number;
    totalChunks: number;
  };
}

export interface VectorSearchResult {
  chunk: DocumentChunk;
  similarity: number;
}

export class FirestoreVectorStore {
  private openai: OpenAI;
  private organizationDomain: string;

  constructor(organizationDomain: string, openaiApiKey?: string) {
    this.openai = new OpenAI({
      apiKey: openaiApiKey || process.env.OPENAI_API_KEY
    });
    this.organizationDomain = organizationDomain;
  }

  private chunkText(text: string, maxChunkSize: number = 1000): string[] {
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const chunks: string[] = [];
    let currentChunk = '';

    for (const sentence of sentences) {
      const trimmedSentence = sentence.trim();
      if (currentChunk.length + trimmedSentence.length > maxChunkSize && currentChunk.length > 0) {
        chunks.push(currentChunk.trim());
        currentChunk = trimmedSentence;
      } else {
        currentChunk += (currentChunk ? '. ' : '') + trimmedSentence;
      }
    }

    if (currentChunk.trim()) {
      chunks.push(currentChunk.trim());
    }

    return chunks.length > 0 ? chunks : [text]; // Fallback to original text if no chunks
  }

  private cosineSimilarity(a: number[], b: number[]): number {
    const dotProduct = a.reduce((sum, val, i) => sum + val * b[i], 0);
    const magnitudeA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
    const magnitudeB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));
    return dotProduct / (magnitudeA * magnitudeB);
  }

  async addDocument(document: {
    id: string;
    title: string;
    content: string;
    fileName?: string;
    fileType?: string;
  }): Promise<void> {
    console.log(`Adding document ${document.id} to Firestore vector store for ${this.organizationDomain}...`);

    // Remove existing chunks for this document
    const existingChunks = await db
      .collection('organizations')
      .doc(this.organizationDomain)
      .collection('vectors')
      .where('documentId', '==', document.id)
      .get();

    const batch = db.batch();
    existingChunks.docs.forEach(doc => {
      batch.delete(doc.ref);
    });
    await batch.commit();

    // Chunk the document content
    const textChunks = this.chunkText(document.content);
    console.log(`Created ${textChunks.length} chunks for document ${document.title}`);

    // Generate embeddings for each chunk in batches
    const batchSize = 500; // Firestore batch limit
    for (let i = 0; i < textChunks.length; i += batchSize) {
      const batchChunks = textChunks.slice(i, i + batchSize);
      const firestoreBatch = db.batch();

      for (let j = 0; j < batchChunks.length; j++) {
        const chunk = batchChunks[j];
        const chunkIndex = i + j;
        
        try {
          const response = await this.openai.embeddings.create({
            model: 'text-embedding-3-small',
            input: chunk
          });

          const embedding = response.data[0].embedding;

          const documentChunk: DocumentChunk = {
            id: `${document.id}_chunk_${chunkIndex}`,
            documentId: document.id,
            content: chunk,
            embedding,
            metadata: {
              title: document.title,
              ...(document.fileName && { fileName: document.fileName }),
              ...(document.fileType && { fileType: document.fileType }),
              chunkIndex,
              totalChunks: textChunks.length
            }
          };

          const chunkRef = db
            .collection('organizations')
            .doc(this.organizationDomain)
            .collection('vectors')
            .doc(documentChunk.id);

          try {
            firestoreBatch.set(chunkRef, documentChunk);
            console.log(`Prepared chunk ${chunkIndex + 1}/${textChunks.length} for ${document.title}`);
          } catch (batchError) {
            console.error(`Error preparing chunk ${chunkIndex} for batch:`, batchError);
            // Try to save this chunk individually if batch fails
            try {
              await chunkRef.set(documentChunk);
              console.log(`Saved chunk ${chunkIndex + 1}/${textChunks.length} individually for ${document.title}`);
            } catch (individualError) {
              console.error(`Failed to save chunk ${chunkIndex} individually:`, individualError);
              throw individualError;
            }
          }
        } catch (error) {
          console.error(`Error creating embedding for chunk ${chunkIndex}:`, error);
          throw error;
        }
      }

      try {
        await firestoreBatch.commit();
        console.log(`Committed batch ${Math.floor(i/batchSize) + 1} for ${document.title}`);
      } catch (commitError) {
        console.error(`Error committing batch ${Math.floor(i/batchSize) + 1}:`, commitError);
        throw commitError;
      }
    }

    console.log(`Successfully added ${textChunks.length} chunks for document ${document.title}`);
  }

  async removeDocument(documentId: string): Promise<void> {
    try {
      const chunks = await db
        .collection('organizations')
        .doc(this.organizationDomain)
        .collection('vectors')
        .where('documentId', '==', documentId)
        .get();

      const batch = db.batch();
      chunks.docs.forEach(doc => {
        batch.delete(doc.ref);
      });

      await batch.commit();
      console.log(`Removed ${chunks.size} chunks for document ${documentId}`);
    } catch (error) {
      console.error(`Error removing document ${documentId}:`, error);
      throw error;
    }
  }

  async searchSimilar(query: string, limit: number = 5, minSimilarity: number = 0.7): Promise<VectorSearchResult[]> {
    try {
      // Get all chunks for this organization
      const snapshot = await db
        .collection('organizations')
        .doc(this.organizationDomain)
        .collection('vectors')
        .get();

      if (snapshot.empty) {
        console.log(`No chunks available for search in ${this.organizationDomain}`);
        return [];
      }

      console.log(`Searching for: "${query}" in ${snapshot.size} chunks (limit: ${limit}, minSimilarity: ${minSimilarity})`);

      // Generate embedding for the query
      const response = await this.openai.embeddings.create({
        model: 'text-embedding-3-small',
        input: query
      });

      const queryEmbedding = response.data[0].embedding;

      // Calculate similarities
      const results: VectorSearchResult[] = [];
      snapshot.docs.forEach(doc => {
        const chunk = doc.data() as DocumentChunk;
        const similarity = this.cosineSimilarity(queryEmbedding, chunk.embedding);
        
        if (similarity >= minSimilarity) {
          results.push({ chunk, similarity });
        }
      });

      // Sort by similarity (descending) and limit
      const sortedResults = results
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, limit);

      console.log(`Found ${sortedResults.length} relevant chunks (similarity >= ${minSimilarity})`);

      return sortedResults;
    } catch (error) {
      console.error('Error during vector search:', error);
      throw error;
    }
  }

  async getStats(): Promise<{
    totalChunks: number;
    documentsIndexed: number;
    avgChunksPerDocument: number;
  }> {
    try {
      const snapshot = await db
        .collection('organizations')
        .doc(this.organizationDomain)
        .collection('vectors')
        .get();

      const documentIds = new Set<string>();
      snapshot.docs.forEach(doc => {
        const chunk = doc.data() as DocumentChunk;
        documentIds.add(chunk.documentId);
      });

      return {
        totalChunks: snapshot.size,
        documentsIndexed: documentIds.size,
        avgChunksPerDocument: documentIds.size > 0 ? snapshot.size / documentIds.size : 0
      };
    } catch (error) {
      console.error(`Error getting stats for ${this.organizationDomain}:`, error);
      return {
        totalChunks: 0,
        documentsIndexed: 0,
        avgChunksPerDocument: 0
      };
    }
  }
}

// Organization-specific vector store instances
const vectorStoreInstances: Map<string, FirestoreVectorStore> = new Map();

export const getFirestoreVectorStore = (organizationDomain: string, openaiApiKey?: string): FirestoreVectorStore => {
  if (!vectorStoreInstances.has(organizationDomain)) {
    vectorStoreInstances.set(organizationDomain, new FirestoreVectorStore(organizationDomain, openaiApiKey));
  }
  return vectorStoreInstances.get(organizationDomain)!;
};