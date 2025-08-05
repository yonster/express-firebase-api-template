import { useState } from 'react'
import { DocumentManager } from '@/components/DocumentManager'
import { ChatBotWithHistory } from '@/components/ChatBotWithHistory'
import { AuthProvider } from '@/contexts/AuthContext'
import AuthGuard from '@/components/AuthGuard'
import UserProfile from '@/components/UserProfile'

function App() {
  const [activeTab, setActiveTab] = useState<'documents' | 'chat'>('documents')

  return (
    <AuthProvider>
      <AuthGuard>
        <div className="min-h-screen bg-gray-50">
          <header className="bg-white shadow-sm border-b">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex justify-between items-center h-16">
                <div className="flex items-center">
                  <h1 className="text-2xl font-bold text-gray-900">
                    abFab
                  </h1>
                  <span className="ml-2 text-sm text-gray-500">
                    AI Document Processing
                  </span>
                </div>
                
                <div className="flex items-center space-x-4">
                  <nav className="flex space-x-8">
                    <button
                      onClick={() => setActiveTab('documents')}
                      className={`px-3 py-2 rounded-md text-sm font-medium ${
                        activeTab === 'documents'
                          ? 'bg-blue-100 text-blue-700'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      Documents
                    </button>
                    <button
                      onClick={() => setActiveTab('chat')}
                      className={`px-3 py-2 rounded-md text-sm font-medium ${
                        activeTab === 'chat'
                          ? 'bg-blue-100 text-blue-700'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      AI Chat
                    </button>
                  </nav>
                  
                  <UserProfile />
                </div>
              </div>
            </div>
          </header>

          <main className={activeTab === 'chat' ? 'h-[calc(100vh-4rem)]' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'}>
            {activeTab === 'documents' && <DocumentManager />}
            {activeTab === 'chat' && <ChatBotWithHistory />}
          </main>
        </div>
      </AuthGuard>
    </AuthProvider>
  )
}

export default App