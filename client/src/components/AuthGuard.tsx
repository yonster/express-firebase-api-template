import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../contexts/AuthContext'
import GoogleAuthButton from './GoogleAuthButton'
import { Shield, Users, Zap } from 'lucide-react'
import { API_ENDPOINTS } from '../lib/config'

interface AuthGuardProps {
  children: React.ReactNode
}

const AuthGuard: React.FC<AuthGuardProps> = ({ children }) => {
  const { isAuthenticated, isLoading, organization } = useAuth()
  
  // Check if there are existing documents to avoid showing the banner unnecessarily
  const { data: documents = [], isLoading: documentsLoading } = useQuery({
    queryKey: ['documents'],
    queryFn: async () => {
      const response = await fetch(API_ENDPOINTS.documents, {
        credentials: 'include'
      })
      if (!response.ok) throw new Error('Failed to fetch documents')
      return response.json()
    },
    enabled: isAuthenticated, // Only fetch when authenticated
    retry: 2
  })

  if (isLoading || (isAuthenticated && documentsLoading)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="inline-block w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-gray-600">Loading your workspace...</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
              <Shield className="w-8 h-8 text-blue-600" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Welcome to abFab</h1>
            <p className="text-gray-600">AI-powered document processing with secure organization-based access</p>
          </div>

          <div className="space-y-6 mb-8">
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0 w-6 h-6 bg-green-100 rounded-full flex items-center justify-center mt-0.5">
                <Zap className="w-3 h-3 text-green-600" />
              </div>
              <div>
                <h3 className="font-medium text-gray-900">Smart RAG Processing</h3>
                <p className="text-sm text-gray-600">Upload documents and chat with AI using semantic search</p>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0 w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center mt-0.5">
                <Users className="w-3 h-3 text-blue-600" />
              </div>
              <div>
                <h3 className="font-medium text-gray-900">Organization Isolation</h3>
                <p className="text-sm text-gray-600">Your documents are private to your organization domain</p>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0 w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center mt-0.5">
                <Shield className="w-3 h-3 text-purple-600" />
              </div>
              <div>
                <h3 className="font-medium text-gray-900">Secure Access</h3>
                <p className="text-sm text-gray-600">Google OAuth with JWT-based authentication</p>
              </div>
            </div>
          </div>

          <GoogleAuthButton />

          <div className="text-center mt-6">
            <p className="text-xs text-gray-500">
              By signing in, you agree to our Terms of Service and Privacy Policy
            </p>
          </div>
        </div>
      </div>
    )
  }

  // Show a welcome message for first-time organization users (no existing documents)
  if (organization?.memberCount === 1 && documents.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-blue-50 border-b border-blue-200 p-4">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center space-x-3">
              <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                <Users className="w-4 h-4 text-blue-600" />
              </div>
              <div>
                <h3 className="font-medium text-blue-900">Welcome to {organization.name}!</h3>
                <p className="text-sm text-blue-700">
                  You're the first member of this organization. Start by uploading some documents.
                </p>
              </div>
            </div>
          </div>
        </div>
        {children}
      </div>
    )
  }

  return <>{children}</>
}

export default AuthGuard