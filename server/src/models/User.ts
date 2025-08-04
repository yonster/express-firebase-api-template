export interface User {
  id: string
  email: string
  name: string
  picture: string
  domain: string           // Extracted from email (e.g., "company.com")
  createdAt: string
  lastLoginAt: string
}

export interface Organization {
  domain: string           // Primary key (e.g., "company.com")
  name: string            // Display name (e.g., "Company Inc")
  memberCount: number
  createdAt: string
  planType?: 'free' | 'pro' | 'enterprise'
}

export interface AuthenticatedUser {
  user: User
  organization: Organization
}

// Helper function to extract domain from email
export const extractDomain = (email: string): string => {
  const domain = email.split('@')[1]
  if (!domain) {
    throw new Error(`Invalid email format: ${email}`)
  }
  return domain.toLowerCase()
}

// Helper function to generate organization name from domain
export const generateOrgName = (domain: string): string => {
  // Convert "company.com" to "Company"
  const name = domain.split('.')[0]
  return name.charAt(0).toUpperCase() + name.slice(1)
}