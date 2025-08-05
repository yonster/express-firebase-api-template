import { User as AppUser, Organization } from '../models/User.js'

declare global {
  namespace Express {
    interface User extends AppUser {
      // Extend with any additional properties if needed
    }
    
    interface Request {
      user?: User
      organization?: Organization
    }
  }
}