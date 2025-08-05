// test-write.js
import admin from 'firebase-admin';

admin.initializeApp({
  projectId: 'abfab-2025'
});

const db = admin.firestore();

async function testWrite() {
  try {
    console.log('🔄 Testing Firestore write...');
    
    // Test writing to organizations
    await db.collection('organizations').doc('test-org').collection('info').doc('details').set({
      domain: 'test-org',
      name: 'Test Organization',
      memberCount: 1,
      createdAt: new Date().toISOString(),
      planType: 'free'
    });
    
    // Test writing documents
    await db.collection('organizations').doc('test-org').collection('documents').doc('test-doc').set({
      id: 'test-doc',
      title: 'Test Document',
      content: 'This is a test document',
      organizationDomain: 'test-org',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    
    console.log('✅ Test writes successful!');
    
    // Now read back
    const orgDoc = await db.collection('organizations').doc('test-org').collection('info').doc('details').get();
    if (orgDoc.exists) {
      console.log('✅ Organization data:', orgDoc.data());
    }
    
    const docDoc = await db.collection('organizations').doc('test-org').collection('documents').doc('test-doc').get();
    if (docDoc.exists) {
      console.log('✅ Document data:', docDoc.data());
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

testWrite();