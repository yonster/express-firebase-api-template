import { User as AppUser, Organization } from '../models/User.js'

declare global {
  namespace Express {
    interface User extends AppUser {}
    
    interface Request {
      user?: User
      organization?: Organization
    }
  }
}