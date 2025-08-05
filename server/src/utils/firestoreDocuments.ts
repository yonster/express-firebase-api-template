// firestoreDocuments.ts - Firestore version of document operations
import admin from 'firebase-admin';

// Initialize Firebase Admin if not already done
if (!admin.apps.length) {
  admin.initializeApp({
    projectId: 'abfab-2025'
  });
}

const db = admin.firestore();

export interface Document {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  fileName?: string;
  fileType?: string;
  fileSize?: number;
  organizationDomain: string;
}

// Get all documents for an organization
export const getDocuments = async (organizationDomain: string): Promise<Document[]> => {
  try {
    const snapshot = await db
      .collection('organizations')
      .doc(organizationDomain)
      .collection('documents')
      .orderBy('updatedAt', 'desc')
      .get();
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Document));
  } catch (error) {
    console.error(`Error loading documents for ${organizationDomain}:`, error);
    return [];
  }
};

// Get a single document
export const getDocument = async (organizationDomain: string, documentId: string): Promise<Document | null> => {
  try {
    const doc = await db
      .collection('organizations')
      .doc(organizationDomain)
      .collection('documents')
      .doc(documentId)
      .get();
    
    if (!doc.exists) {
      return null;
    }
    
    return { id: doc.id, ...doc.data() } as Document;
  } catch (error) {
    console.error(`Error loading document ${documentId}:`, error);
    return null;
  }
};

// Create a new document
export const createDocument = async (organizationDomain: string, document: Omit<Document, 'id' | 'createdAt' | 'updatedAt' | 'organizationDomain'>): Promise<Document> => {
  try {
    const docRef = db
      .collection('organizations')
      .doc(organizationDomain)
      .collection('documents')
      .doc();
    
    const newDocument: Document = {
      id: docRef.id,
      ...document,
      organizationDomain,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    await docRef.set(newDocument);
    console.log(`Created document ${newDocument.id} for ${organizationDomain}`);
    
    return newDocument;
  } catch (error) {
    console.error('Error creating document:', error);
    throw error;
  }
};

// Update a document
export const updateDocument = async (organizationDomain: string, documentId: string, updates: Partial<Document>): Promise<Document | null> => {
  try {
    const docRef = db
      .collection('organizations')
      .doc(organizationDomain)
      .collection('documents')
      .doc(documentId);
    
    const updatedData = {
      ...updates,
      updatedAt: new Date().toISOString()
    };
    
    await docRef.update(updatedData);
    
    // Return updated document
    const doc = await docRef.get();
    if (!doc.exists) {
      return null;
    }
    
    console.log(`Updated document ${documentId} for ${organizationDomain}`);
    return { id: doc.id, ...doc.data() } as Document;
  } catch (error) {
    console.error('Error updating document:', error);
    throw error;
  }
};

// Delete a document
export const deleteDocument = async (organizationDomain: string, documentId: string): Promise<boolean> => {
  try {
    await db
      .collection('organizations')
      .doc(organizationDomain)
      .collection('documents')
      .doc(documentId)
      .delete();
    
    console.log(`Deleted document ${documentId} for ${organizationDomain}`);
    return true;
  } catch (error) {
    console.error('Error deleting document:', error);
    return false;
  }
};

// Get document stats for an organization
export const getDocumentStats = async (organizationDomain: string): Promise<{
  totalDocuments: number;
  totalSize: number;
  lastUpdated: string | null;
}> => {
  try {
    const snapshot = await db
      .collection('organizations')
      .doc(organizationDomain)
      .collection('documents')
      .get();
    
    let totalSize = 0;
    let lastUpdated: string | null = null;
    
    snapshot.docs.forEach(doc => {
      const data = doc.data();
      if (data.fileSize) {
        totalSize += data.fileSize;
      }
      if (data.updatedAt && (!lastUpdated || data.updatedAt > lastUpdated)) {
        lastUpdated = data.updatedAt;
      }
    });
    
    return {
      totalDocuments: snapshot.size,
      totalSize,
      lastUpdated
    };
  } catch (error) {
    console.error(`Error getting document stats for ${organizationDomain}:`, error);
    return {
      totalDocuments: 0,
      totalSize: 0,
      lastUpdated: null
    };
  }
};