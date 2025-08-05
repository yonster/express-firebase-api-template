import React, { createContext, useContext, useEffect, useState } from 'react'
import { API_ENDPOINTS } from '../lib/config'

interface User {
  id: string
  email: string
  name: string
  picture: string
  domain: string
}

interface Organization {
  domain: string
  name: string
  memberCount: number
  planType?: 'free' | 'pro' | 'enterprise'
}

interface AuthContextType {
  user: User | null
  organization: Organization | null
  isLoading: boolean
  isAuthenticated: boolean
  login: () => void
  logout: () => Promise<void>
  checkAuthStatus: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

interface AuthProviderProps {
  children: React.ReactNode
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [organization, setOrganization] = useState<Organization | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const checkAuthStatus = async () => {
    try {
      const response = await fetch(API_ENDPOINTS.auth.me, {
        credentials: 'include' // Include cookies
      })
      
      if (response.ok) {
        const data = await response.json()
        setUser(data.user)
        setOrganization(data.organization)
      } else {
        setUser(null)
        setOrganization(null)
      }
    } catch (error) {
      console.error('Auth check failed:', error)
      setUser(null)
      setOrganization(null)
    } finally {
      setIsLoading(false)
    }
  }

  const login = () => {
    // Redirect to Google OAuth
    window.location.href = API_ENDPOINTS.auth.login
  }

  const logout = async () => {
    try {
      await fetch(API_ENDPOINTS.auth.logout, {
        method: 'POST',
        credentials: 'include'
      })
      setUser(null)
      setOrganization(null)
    } catch (error) {
      console.error('Logout failed:', error)
    }
  }

  // Check URL for auth result and then check auth status
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search)
    const authResult = urlParams.get('auth')
    
    if (authResult === 'success') {
      // Remove the auth parameter from URL
      window.history.replaceState({}, document.title, window.location.pathname)
    } else if (authResult === 'error') {
      console.error('Authentication failed')
      // Remove the auth parameter from URL
      window.history.replaceState({}, document.title, window.location.pathname)
    }
    
    checkAuthStatus()
  }, [])

  const value: AuthContextType = {
    user,
    organization,
    isLoading,
    isAuthenticated: !!user,
    login,
    logout,
    checkAuthStatus
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}