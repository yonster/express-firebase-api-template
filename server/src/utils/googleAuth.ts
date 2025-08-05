import passport from 'passport'
import { Strategy as GoogleStrategy, Profile } from 'passport-google-oauth20'
import { User, Organization, extractDomain, generateOrgName, AuthenticatedUser } from '../models/User.js'
import fs from 'fs/promises'
import path from 'path'
import { v4 as uuidv4 } from 'uuid'

const DATA_DIR = path.join(process.cwd(), 'data')
const USERS_FILE = path.join(DATA_DIR, 'users.json')
const ORGANIZATIONS_FILE = path.join(DATA_DIR, 'organizations.json')

// Ensure data directory exists
const ensureDataDir = async () => {
  try {
    await fs.access(DATA_DIR)
  } catch {
    await fs.mkdir(DATA_DIR, { recursive: true })
  }
}

// Load users from file
const loadUsers = async (): Promise<User[]> => {
  try {
    await ensureDataDir()
    const data = await fs.readFile(USERS_FILE, 'utf-8')
    return JSON.parse(data)
  } catch {
    return []
  }
}

// Save users to file
const saveUsers = async (users: User[]): Promise<void> => {
  await ensureDataDir()
  await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2))
}

// Load organizations from file
const loadOrganizations = async (): Promise<Organization[]> => {
  try {
    await ensureDataDir()
    const data = await fs.readFile(ORGANIZATIONS_FILE, 'utf-8')
    return JSON.parse(data)
  } catch {
    return []
  }
}

// Save organizations to file
const saveOrganizations = async (organizations: Organization[]): Promise<void> => {
  await ensureDataDir()
  await fs.writeFile(ORGANIZATIONS_FILE, JSON.stringify(organizations, null, 2))
}

// Find or create organization by domain
const findOrCreateOrganization = async (domain: string): Promise<Organization> => {
  const organizations = await loadOrganizations()
  let organization = organizations.find(org => org.domain === domain)
  
  if (!organization) {
    // Create new organization
    organization = {
      domain,
      name: generateOrgName(domain),
      memberCount: 0,
      createdAt: new Date().toISOString(),
      planType: 'free'
    }
    organizations.push(organization)
    await saveOrganizations(organizations)
    console.log(`Created new organization: ${organization.name} (${domain})`)
  }
  
  return organization
}

// Find or create user
const findOrCreateUser = async (profile: Profile): Promise<User> => {
  const users = await loadUsers()
  const email = profile.emails?.[0]?.value
  if (!email) {
    throw new Error('No email found in profile')
  }
  const domain = extractDomain(email)
  
  let user = users.find(u => u.email === email)
  
  if (!user) {
    // Create new user
    user = {
      id: uuidv4(),
      email,
      name: profile.displayName,
      picture: profile.photos?.[0]?.value || '',
      domain,
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString()
    }
    users.push(user)
    
    // Update organization member count
    const organizations = await loadOrganizations()
    const orgIndex = organizations.findIndex(org => org.domain === domain)
    if (orgIndex !== -1) {
      organizations[orgIndex].memberCount++
      await saveOrganizations(organizations)
    }
    
    console.log(`Created new user: ${user.name} (${user.email})`)
  } else {
    // Update last login time
    user.lastLoginAt = new Date().toISOString()
    user.name = profile.displayName // Update name in case it changed
    user.picture = profile.photos?.[0]?.value || user.picture // Update picture
  }
  
  await saveUsers(users)
  return user
}

// Configure Google OAuth strategy
export const configureGoogleAuth = () => {
  const clientID = process.env.GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET
  const callbackURL = process.env.GOOGLE_CALLBACK_URL || 'http://localhost:8080/api/auth/google/callback'
  
  if (!clientID || !clientSecret) {
    console.warn('⚠️  Google OAuth not configured - missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET')
    console.warn('   Authentication will not work until these are set in .env file')
    console.warn('   Server will continue running for other endpoints...')
    return
  }
  
  console.log('✅ Google OAuth configured successfully')
  
  passport.use(new GoogleStrategy({
    clientID,
    clientSecret,
    callbackURL
  }, async (accessToken, refreshToken, profile, done) => {
    try {
      const email = profile.emails?.[0]?.value
      if (!email) {
        return done(new Error('No email found in Google profile'), false)
      }
      
      const domain = extractDomain(email)
      
      // Find or create organization
      const organization = await findOrCreateOrganization(domain)
      
      // Find or create user
      const user = await findOrCreateUser(profile)
      
      // Return the AuthenticatedUser structure  
      const authResult: AuthenticatedUser = { user, organization }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return done(null, authResult as any)
    } catch (error) {
      console.error('Google OAuth error:', error)
      return done(error, false)
    }
  }))
  
  // Since we're using session: false, we don't need serialization
  // But passport requires these to be defined
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  passport.serializeUser((user: any, done) => {
    done(null, user)
  })
  
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  passport.deserializeUser((user: any, done) => {
    done(null, user)
  })
}

export { findOrCreateUser, findOrCreateOrganization, loadUsers, loadOrganizations }