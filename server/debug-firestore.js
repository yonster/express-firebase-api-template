// debug-firestore.js
import admin from 'firebase-admin';

// Initialize Firebase Admin
admin.initializeApp({
  projectId: 'abfab-2025'
});

const db = admin.firestore();

async function debugFirestore() {
  try {
    console.log('🔍 Debugging Firestore data...');
    
    // Check what collections exist at root level
    const rootCollections = await db.listCollections();
    console.log('Root collections:', rootCollections.map(col => col.id));
    
    // Check users collection
    console.log('\n📄 Users collection:');
    const usersSnapshot = await db.collection('users').get();
    console.log(`Found ${usersSnapshot.size} users`);
    usersSnapshot.docs.forEach(doc => {
      console.log(`  - ${doc.id}:`, doc.data().email);
    });
    
    // Check organizations collection
    console.log('\n🏢 Organizations collection:');
    const orgsSnapshot = await db.collection('organizations').get();
    console.log(`Found ${orgsSnapshot.size} organizations`);
    
    // List all organization document IDs
    orgsSnapshot.docs.forEach(doc => {
      console.log(`  - Organization ID: ${doc.id}`);
    });
    
    for (const orgDoc of orgsSnapshot.docs) {
      console.log(`\n  Organization: ${orgDoc.id}`);
      
      // Check subcollections
      const subcollections = await orgDoc.ref.listCollections();
      console.log(`    Subcollections:`, subcollections.map(col => col.id));
      
      // Check documents subcollection
      const docsSnapshot = await orgDoc.ref.collection('documents').get();
      console.log(`    Documents: ${docsSnapshot.size}`);
      
      // Check vectors subcollection  
      const vectorsSnapshot = await orgDoc.ref.collection('vectors').get();
      console.log(`    Vectors: ${vectorsSnapshot.size}`);
      
      // Check info subcollection
      const infoSnapshot = await orgDoc.ref.collection('info').get();
      console.log(`    Info: ${infoSnapshot.size}`);
    }
    
    console.log('\n✅ Debug complete');
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Debug failed:', error);
    process.exit(1);
  }
}

debugFirestore();