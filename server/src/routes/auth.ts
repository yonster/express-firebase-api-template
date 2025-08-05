import express, { Response } from 'express'
import passport from 'passport'
import { generateToken, authenticateToken, AuthenticatedRequest } from '../middleware/auth.js'

const router = express.Router()

// GET /api/auth/test - Simple test endpoint
router.get('/test', (req, res) => {
  res.json({ 
    message: 'Auth routes are working!', 
    timestamp: new Date().toISOString(),
    googleConfigured: !!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET
  })
})

// GET /api/auth/google - Initiate Google OAuth
router.get('/google', passport.authenticate('google', {
  scope: ['profile', 'email']
}))

// GET /api/auth/google/callback - Google OAuth callback
router.get('/google/callback', 
  passport.authenticate('google', { session: false }),
  (req, res) => {
    try {
      // req.user is set by passport and contains our AuthenticatedUser structure
      const authData = req.user as { user: { id: string; email: string; name: string; picture: string; domain: string }; organization: { domain: string; name: string; memberCount: number } }
      
      if (!authData || !authData.user) {
        return res.status(400).json({ error: 'Authentication failed' })
      }
      
      // Generate JWT token
      const token = generateToken(authData.user)
      
      // Set cookie for browser-based clients
      res.cookie('authToken', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
      })
      
      // Redirect to frontend with success
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000'
      res.redirect(`${frontendUrl}?auth=success`)
      
    } catch (error) {
      console.error('OAuth callback error:', error)
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000'
      res.redirect(`${frontendUrl}?auth=error`)
    }
  }
)

// GET /api/auth/me - Get current user info
router.get('/me', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  if (!req.user || !req.organization) {
    return res.status(401).json({ error: 'Not authenticated' })
  }
  
  res.json({
    user: req.user,
    organization: req.organization
  })
})

// POST /api/auth/logout - Logout user
router.post('/logout', (req, res) => {
  // Clear the auth cookie
  res.clearCookie('authToken')
  res.json({ message: 'Logged out successfully' })
})

// GET /api/auth/status - Check authentication status
router.get('/status', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  res.json({
    authenticated: true,
    user: {
      id: req.user?.id,
      name: req.user?.name,
      email: req.user?.email,
      picture: req.user?.picture
    },
    organization: {
      domain: req.organization?.domain,
      name: req.organization?.name,
      memberCount: req.organization?.memberCount
    }
  })
})

export { router as authRouter }