// firestoreAuth.js - Firestore version of googleAuth.js
import admin from 'firebase-admin';
import passport from 'passport';
import { Strategy as GoogleStrategy, Profile } from 'passport-google-oauth20';
import { User, Organization, extractDomain, generateOrgName, AuthenticatedUser } from '../models/User.js';
import { v4 as uuidv4 } from 'uuid';

// Initialize Firebase Admin if not already done
if (!admin.apps.length) {
  admin.initializeApp({
    projectId: 'abfab-2025'
  });
}

const db = admin.firestore();

// Load users from Firestore
const loadUsers = async (): Promise<User[]> => {
  try {
    const snapshot = await db.collection('users').get();
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User));
  } catch (error) {
    console.error('Error loading users:', error);
    return [];
  }
};

// Save user to Firestore
const saveUser = async (user: User): Promise<void> => {
  await db.collection('users').doc(user.id).set(user);
};

// Load organizations from Firestore
const loadOrganizations = async (): Promise<Organization[]> => {
  try {
    const snapshot = await db.collectionGroup('info').where('domain', '!=', '').get();
    return snapshot.docs.map(doc => doc.data() as Organization);
  } catch (error) {
    console.error('Error loading organizations:', error);
    return [];
  }
};

// Save organization to Firestore
const saveOrganization = async (organization: Organization): Promise<void> => {
  await db.collection('organizations').doc(organization.domain).collection('info').doc('details').set(organization);
};

// Find or create organization by domain
const findOrCreateOrganization = async (domain: string): Promise<Organization> => {
  try {
    const orgRef = db.collection('organizations').doc(domain).collection('info').doc('details');
    const orgDoc = await orgRef.get();
    
    if (orgDoc.exists) {
      return orgDoc.data() as Organization;
    }
    
    // Create new organization
    const organization: Organization = {
      domain,
      name: generateOrgName(domain),
      memberCount: 0,
      createdAt: new Date().toISOString(),
      planType: 'free'
    };
    
    await orgRef.set(organization);
    console.log(`Created new organization: ${organization.name} (${domain})`);
    
    return organization;
  } catch (error) {
    console.error('Error creating organization:', error);
    throw error;
  }
};

// Find or create user
const findOrCreateUser = async (profile: Profile): Promise<User> => {
  const email = profile.emails?.[0]?.value;
  if (!email) {
    throw new Error('No email found in profile');
  }

  const domain = extractDomain(email);
  
  // Check if user exists
  const usersSnapshot = await db.collection('users').where('email', '==', email).get();
  
  if (!usersSnapshot.empty) {
    // Update existing user
    const userDoc = usersSnapshot.docs[0];
    const user = userDoc.data() as User;
    
    user.lastLoginAt = new Date().toISOString();
    user.name = profile.displayName;
    user.picture = profile.photos?.[0]?.value || user.picture;
    
    await db.collection('users').doc(user.id).set(user);
    return user;
  }
  
  // Create new user
  const user: User = {
    id: uuidv4(),
    email,
    name: profile.displayName,
    picture: profile.photos?.[0]?.value || '',
    domain,
    createdAt: new Date().toISOString(),
    lastLoginAt: new Date().toISOString()
  };
  
  await db.collection('users').doc(user.id).set(user);
  
  // Update organization member count
  const orgRef = db.collection('organizations').doc(domain).collection('info').doc('details');
  await db.runTransaction(async (transaction) => {
    const orgDoc = await transaction.get(orgRef);
    if (orgDoc.exists) {
      const org = orgDoc.data() as Organization;
      transaction.update(orgRef, { memberCount: org.memberCount + 1 });
    }
  });
  
  console.log(`Created new user: ${user.name} (${user.email})`);
  return user;
};

// Configure Google OAuth strategy (same as before, but using Firestore functions)
export const configureGoogleAuth = () => {
  const clientID = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const callbackURL = process.env.GOOGLE_CALLBACK_URL || 'http://localhost:8080/api/auth/google/callback';
  
  if (!clientID || !clientSecret) {
    console.warn('⚠️  Google OAuth not configured - missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET');
    console.warn('   Authentication will not work until these are set in .env file');
    console.warn('   Server will continue running for other endpoints...');
    return;
  }
  
  console.log('✅ Google OAuth configured successfully with Firestore');
  
  passport.use(new GoogleStrategy({
    clientID,
    clientSecret,
    callbackURL
  }, async (accessToken, refreshToken, profile, done) => {
    try {
      const email = profile.emails?.[0]?.value;
      if (!email) {
        return done(new Error('No email found in Google profile'), false);
      }
      
      const domain = extractDomain(email);
      
      // Find or create organization
      const organization = await findOrCreateOrganization(domain);
      
      // Find or create user
      const user = await findOrCreateUser(profile);
      
      // Return the AuthenticatedUser structure  
      const authResult: AuthenticatedUser = { user, organization };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return done(null, authResult as any);
    } catch (error) {
      console.error('Google OAuth error:', error);
      return done(error, false);
    }
  }));
  
  // Since we're using session: false, we don't need serialization
  // But passport requires these to be defined
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  passport.serializeUser((user: any, done) => {
    done(null, user);
  });
  
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  passport.deserializeUser((user: any, done) => {
    done(null, user);
  });
};

export { findOrCreateUser, findOrCreateOrganization, loadUsers, loadOrganizations };