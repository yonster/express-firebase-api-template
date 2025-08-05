// firebase-test.js
import admin from 'firebase-admin';

// Initialize Firebase Admin (using Application Default Credentials)
admin.initializeApp({
  projectId: 'abfab-2025'
});

const db = admin.firestore();

async function testConnection() {
  try {
    // Test write
    await db.collection('test').doc('connection').set({
      message: 'Hello from abFab!',
      timestamp: admin.firestore.FieldValue.serverTimestamp()
    });

    // Test read
    const doc = await db.collection('test').doc('connection').get();
    console.log('✅ Firestore connection successful!');
    console.log('Document data:', doc.data());

    process.exit(0);
  } catch (error) {
    console.error('❌ Firestore connection failed:', error);
    process.exit(1);
  }
}

testConnection();