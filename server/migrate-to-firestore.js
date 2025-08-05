// migrate-to-firestore.js
import admin from 'firebase-admin';
import fs from 'fs/promises';
import path from 'path';

// Initialize Firebase Admin
admin.initializeApp({
  projectId: 'abfab-2025'
});

const db = admin.firestore();

async function migrateToFirestore() {
  console.log('🔄 Starting migration from JSON to Firestore...');
  
  try {
    // Read existing JSON data
    const dataDir = path.join(process.cwd(), 'data');
    
    // Migrate users
    await migrateUsers(dataDir);
    
    // Migrate organizations  
    await migrateOrganizations(dataDir);
    
    // Migrate documents
    await migrateDocuments(dataDir);
    
    // Migrate vectors
    await migrateVectors(dataDir);
    
    console.log('✅ Migration completed successfully!');
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

async function migrateUsers(dataDir) {
  try {
    const usersFile = path.join(dataDir, 'users.json');
    const usersData = JSON.parse(await fs.readFile(usersFile, 'utf-8'));
    
    console.log(`📄 Migrating ${usersData.length} users...`);
    
    const batch = db.batch();
    for (const user of usersData) {
      const userRef = db.collection('users').doc(user.id);
      batch.set(userRef, user);
    }
    
    await batch.commit();
    console.log(`✅ Migrated ${usersData.length} users`);
    
  } catch (error) {
    if (error.code === 'ENOENT') {
      console.log('📄 No users.json found, skipping...');
    } else {
      throw error;
    }
  }
}

async function migrateOrganizations(dataDir) {
  try {
    const orgsFile = path.join(dataDir, 'organizations.json');
    const orgsData = JSON.parse(await fs.readFile(orgsFile, 'utf-8'));
    
    console.log(`🏢 Migrating ${orgsData.length} organizations...`);
    
    const batch = db.batch();
    for (const org of orgsData) {
      const orgRef = db.collection('organizations').doc(org.domain).collection('info').doc('details');
      batch.set(orgRef, org);
    }
    
    await batch.commit();
    console.log(`✅ Migrated ${orgsData.length} organizations`);
    
  } catch (error) {
    if (error.code === 'ENOENT') {
      console.log('🏢 No organizations.json found, skipping...');
    } else {
      throw error;
    }
  }
}

async function migrateDocuments(dataDir) {
  try {
    const documentsDir = path.join(dataDir, 'documents');
    const files = await fs.readdir(documentsDir);
    
    for (const file of files) {
      if (!file.endsWith('.json')) continue;
      
      const domain = file.replace('.json', '');
      const filePath = path.join(documentsDir, file);
      const documents = JSON.parse(await fs.readFile(filePath, 'utf-8'));
      
      console.log(`📄 Migrating ${documents.length} documents for ${domain}...`);
      
      const batch = db.batch();
      for (const doc of documents) {
        const docRef = db.collection('organizations').doc(domain).collection('documents').doc(doc.id);
        batch.set(docRef, doc);
      }
      
      await batch.commit();
      console.log(`✅ Migrated ${documents.length} documents for ${domain}`);
    }
    
  } catch (error) {
    if (error.code === 'ENOENT') {
      console.log('📄 No documents directory found, skipping...');
    } else {
      throw error;
    }
  }
}

async function migrateVectors(dataDir) {
  try {
    const vectorsDir = path.join(dataDir, 'vectors');
    const files = await fs.readdir(vectorsDir);
    
    for (const file of files) {
      if (!file.endsWith('.json')) continue;
      
      const domain = file.replace('.json', '');
      const filePath = path.join(vectorsDir, file);
      const vectors = JSON.parse(await fs.readFile(filePath, 'utf-8'));
      
      console.log(`🔍 Migrating ${vectors.length} vector chunks for ${domain}...`);
      
      // Process in batches of 500 (Firestore batch limit)
      const batchSize = 500;
      for (let i = 0; i < vectors.length; i += batchSize) {
        const batch = db.batch();
        const batchVectors = vectors.slice(i, i + batchSize);
        
        for (const vector of batchVectors) {
          const vectorRef = db.collection('organizations').doc(domain).collection('vectors').doc(vector.id);
          batch.set(vectorRef, vector);
        }
        
        await batch.commit();
        console.log(`✅ Migrated batch ${Math.floor(i/batchSize) + 1} for ${domain}`);
      }
    }
    
  } catch (error) {
    if (error.code === 'ENOENT') {
      console.log('🔍 No vectors directory found, skipping...');
    } else {
      throw error;
    }
  }
}

// Run migration
migrateToFirestore();