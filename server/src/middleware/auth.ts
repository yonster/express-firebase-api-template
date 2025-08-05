import jwt from 'jsonwebtoken'
import { Request, Response, NextFunction } from 'express'
import { User } from '../models/User.js'
import { loadUsers, loadOrganizations } from '../utils/googleAuth.js'

// Use the extended Express Request interface
export interface AuthenticatedRequest extends Request {
  user?: User
  organization?: {
    domain: string
    name: string
    memberCount: number
    planType?: 'free' | 'pro' | 'enterprise'
  }
}

// JWT token payload interface
interface JWTPayload {
  userId: string
  email: string
  domain: string
  name: string
  picture: string
  iat?: number
  exp?: number
}

// Generate JWT token
export const generateToken = (user: User): string => {
  const secret = process.env.JWT_SECRET
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is required')
  }
  
  const payload: JWTPayload = {
    userId: user.id,
    email: user.email,
    domain: user.domain,
    name: user.name,
    picture: user.picture
  }
  
  return jwt.sign(payload, secret, {
    expiresIn: '7d' // Token expires in 7 days
  })
}

// Verify JWT token
export const verifyToken = (token: string): JWTPayload => {
  const secret = process.env.JWT_SECRET
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is required')
  }
  
  return jwt.verify(token, secret) as JWTPayload
}

// Authentication middleware
export const authenticateToken = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    // Try to get token from Authorization header or cookie
    let token: string | undefined
    
    const authHeader = req.headers.authorization
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7)
    } else if (req.cookies?.authToken) {
      token = req.cookies.authToken
    }
    
    if (!token) {
      return res.status(401).json({ 
        error: 'Access denied. No token provided.',
        message: 'Please log in to access this resource.'
      })
    }
    
    // Verify the token
    const payload = verifyToken(token)
    
    // Load user and organization data
    const users = await loadUsers()
    const user = users.find(u => u.id === payload.userId)
    
    if (!user) {
      return res.status(401).json({ 
        error: 'Invalid token. User not found.',
        message: 'Please log in again.'
      })
    }
    
    const organizations = await loadOrganizations()
    const organization = organizations.find(org => org.domain === user.domain)
    
    if (!organization) {
      return res.status(401).json({ 
        error: 'Invalid token. Organization not found.',
        message: 'Please contact support.'
      })
    }
    
    // Add user and organization to request
    req.user = user
    req.organization = organization
    
    next()
  } catch (error) {
    console.error('Token verification error:', error)
    
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ 
        error: 'Invalid token.',
        message: 'Please log in again.'
      })
    }
    
    if (error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({ 
        error: 'Token expired.',
        message: 'Please log in again.'
      })
    }
    
    return res.status(500).json({ 
      error: 'Authentication error.',
      message: 'Please try again later.'
    })
  }
}

// Optional authentication middleware (doesn't fail if no token)
export const optionalAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    // Try to authenticate, but don't fail if no token
    let token: string | undefined
    
    const authHeader = req.headers.authorization
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7)
    } else if (req.cookies?.authToken) {
      token = req.cookies.authToken
    }
    
    if (token) {
      const payload = verifyToken(token)
      const users = await loadUsers()
      const user = users.find(u => u.id === payload.userId)
      
      if (user) {
        const organizations = await loadOrganizations()
        const organization = organizations.find(org => org.domain === user.domain)
        
        if (organization) {
          req.user = user
          req.organization = organization
        }
      }
    }
    
    next()
  } catch {
    // Ignore auth errors in optional auth
    next()
  }
}