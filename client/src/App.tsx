import { useState } from 'react'
import { DocumentManager } from '@/components/DocumentManager'
import { ChatBot } from '@/components/ChatBot'
import { ApiKeyModal } from '@/components/ApiKeyModal'
import { useApiKey } from '@/lib/storage-manager'

function App() {
  const [activeTab, setActiveTab] = useState<'documents' | 'chat'>('documents')
  const { apiKey, isModalOpen, setIsModalOpen, setApiKey } = useApiKey()

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gray-900">
                abFab
              </h1>
              <span className="ml-2 text-sm text-gray-500">
                AI Supply Chain Assistant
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
              
              <button
                onClick={() => setIsModalOpen(true)}
                className={`px-3 py-1 rounded-md text-xs ${
                  apiKey
                    ? 'bg-green-100 text-green-700'
                    : 'bg-red-100 text-red-700'
                }`}
              >
                {apiKey ? 'API Key Set' : 'Set API Key'}
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'documents' && <DocumentManager />}
        {activeTab === 'chat' && <ChatBot />}
      </main>

      <ApiKeyModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={setApiKey}
        currentKey={apiKey}
      />
    </div>
  )
}

export default App