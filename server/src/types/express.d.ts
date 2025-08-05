import { User as AppUser, Organization } from '../models/User.js'

declare global {
  namespace Express {
    interface User extends AppUser {
      isActive?: boolean
      sessionId?: string
    }
    
    interface Request {
      user?: User
      organization?: Organization
    }
  }
}