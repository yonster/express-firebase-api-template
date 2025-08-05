import { User as AppUser, Organization } from '../models/User.js'

declare global {
  namespace Express {
    interface User extends AppUser {
      // Additional properties for Express User
      isActive?: boolean
    }
    
    interface Request {
      user?: User
      organization?: Organization
    }
  }
}