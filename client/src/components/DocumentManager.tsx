import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { FileText, Edit, Trash2, Plus } from 'lucide-react'
import { DocumentForm } from './DocumentForm'
import { VectorStatsBox } from './VectorStatsBox'
import { API_ENDPOINTS } from '../lib/config'

interface Document {
  id: string
  title: string
  content: string
  createdAt: string
  updatedAt: string
  fileName?: string
  fileType?: string
  fileSize?: number
}

const documentApi = {
  getAll: async (): Promise<Document[]> => {
    const response = await fetch(API_ENDPOINTS.documents, {
      credentials: 'include'
    })
    if (!response.ok) throw new Error('Failed to fetch documents')
    return response.json()
  },

  getSupportedTypes: async (): Promise<{ supportedTypes: string[], maxFileSize: string }> => {
    const response = await fetch(`${API_ENDPOINTS.documents}/supported-types`, {
      credentials: 'include'
    })
    if (!response.ok) throw new Error('Failed to fetch supported types')
    return response.json()
  },

  uploadFile: async (file: File): Promise<Document> => {
    const formData = new FormData()
    formData.append('file', file)
    
    const response = await fetch(`${API_ENDPOINTS.documents}/upload`, {
      method: 'POST',
      body: formData,
      credentials: 'include'
    })
    
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to upload file')
    }
    
    return response.json()
  },

  create: async (document: Omit<Document, 'id' | 'createdAt' | 'updatedAt'>): Promise<Document> => {
    const response = await fetch(API_ENDPOINTS.documents, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(document),
      credentials: 'include'
    })
    if (!response.ok) throw new Error('Failed to create document')
    return response.json()
  },

  update: async (id: string, document: Partial<Document>): Promise<Document> => {
    const response = await fetch(`${API_ENDPOINTS.documents}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(document),
      credentials: 'include'
    })
    if (!response.ok) throw new Error('Failed to update document')
    return response.json()
  },

  delete: async (id: string): Promise<void> => {
    const response = await fetch(`${API_ENDPOINTS.documents}/${id}`, {
      method: 'DELETE',
      credentials: 'include'
    })
    if (!response.ok) throw new Error('Failed to delete document')
  }
}

export const DocumentManager = () => {
  const [editingDocument, setEditingDocument] = useState<Document | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const queryClient = useQueryClient()

  const { data: documents = [], isLoading, error } = useQuery({
    queryKey: ['documents'],
    queryFn: documentApi.getAll,
    retry: (failureCount, error) => {
      // Don't retry if it's a server error, but do retry network errors
      return failureCount < 2 && !error.message.includes('500')
    },
    retryDelay: 1000
  })

  const { data: supportedTypesData } = useQuery({
    queryKey: ['supported-types'],
    queryFn: documentApi.getSupportedTypes,
    staleTime: Infinity, // This data rarely changes
    retry: 2,
    retryDelay: 1000
  })

  const createDocument = useMutation({
    mutationFn: documentApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] })
      queryClient.invalidateQueries({ queryKey: ['vector-info'] })
      queryClient.invalidateQueries({ queryKey: ['vector-stats'] })
      setIsFormOpen(false)
    }
  })

  const updateDocument = useMutation({
    mutationFn: ({ id, ...document }: { id: string } & Partial<Document>) =>
      documentApi.update(id, document),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] })
      queryClient.invalidateQueries({ queryKey: ['vector-info'] })
      queryClient.invalidateQueries({ queryKey: ['vector-stats'] })
      setEditingDocument(null)
      setIsFormOpen(false)
    }
  })

  const deleteDocument = useMutation({
    mutationFn: documentApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] })
      queryClient.invalidateQueries({ queryKey: ['vector-info'] })
      queryClient.invalidateQueries({ queryKey: ['vector-stats'] })
    }
  })

  const uploadFile = useMutation({
    mutationFn: documentApi.uploadFile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] })
      queryClient.invalidateQueries({ queryKey: ['vector-info'] })
      queryClient.invalidateQueries({ queryKey: ['vector-stats'] })
      setIsFormOpen(false)
    },
    onError: (error) => {
      console.error('File upload error:', error)
      alert(`Upload failed: ${error.message}`)
    }
  })

  const handleEdit = (document: Document) => {
    setEditingDocument(document)
    setIsFormOpen(true)
  }

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this document?')) {
      deleteDocument.mutate(id)
    }
  }

  const handleFormSubmit = (data: { title: string; content: string }) => {
    if (editingDocument) {
      updateDocument.mutate({ id: editingDocument.id, ...data })
    } else {
      createDocument.mutate(data)
    }
  }

  const handleFormClose = () => {
    setIsFormOpen(false)
    setEditingDocument(null)
  }

  const handleFileUpload = (file: File) => {
    uploadFile.mutate(file)
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-gray-900">Context Documents</h2>
          <button
            onClick={() => setIsFormOpen(true)}
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Document
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Main Content Area */}
          <div className="lg:col-span-3">
            <div className="text-center py-12 bg-red-50 rounded-lg border border-red-200">
              <div className="text-red-600 mb-4">
                <strong>Connection Error</strong>
                <br />
                {error.message.includes('fetch') 
                  ? 'Cannot connect to server. Please make sure the server is running.' 
                  : `Failed to load documents: ${error.message}`
                }
              </div>
              <div className="space-x-3">
                <button
                  onClick={() => queryClient.invalidateQueries({ queryKey: ['documents'] })}
                  className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
                >
                  Retry Connection
                </button>
                <button
                  onClick={() => setIsFormOpen(true)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  Add Document Anyway
                </button>
              </div>
            </div>
          </div>

          {/* Sidebar with Vector Stats */}
          <div className="lg:col-span-1">
            <div className="sticky top-6">
              <VectorStatsBox />
            </div>
          </div>
        </div>

        <DocumentForm
          isOpen={isFormOpen}
          onClose={handleFormClose}
          onSubmit={handleFormSubmit}
          onFileUpload={handleFileUpload}
          initialData={editingDocument}
          isLoading={createDocument.isPending || updateDocument.isPending || uploadFile.isPending}
          supportedTypes={supportedTypesData?.supportedTypes || []}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Context Documents</h2>
        <button
          onClick={() => setIsFormOpen(true)}
          className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Document
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Main Content Area */}
        <div className="lg:col-span-3">
          {isLoading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading documents...</p>
            </div>
          ) : documents.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No documents yet</h3>
              <p className="text-gray-600 mb-4">Upload context documents to enhance AI conversations</p>
              <button
                onClick={() => setIsFormOpen(true)}
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Your First Document
              </button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {documents.map((document) => (
                <div
                  key={document.id}
                  className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center min-w-0 flex-1 mr-2">
                      <FileText className="w-5 h-5 text-blue-600 mr-2 flex-shrink-0" />
                      <h3 className="font-medium text-gray-900 truncate" title={document.title}>
                        {document.title}
                      </h3>
                    </div>
                    <div className="flex space-x-1">
                      <button
                        onClick={() => handleEdit(document)}
                        className="p-1 text-gray-400 hover:text-blue-600"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(document.id)}
                        className="p-1 text-gray-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  
                  <p className="text-sm text-gray-600 line-clamp-3 mb-3">
                    {document.content}
                  </p>
                  
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>Updated {new Date(document.updatedAt).toLocaleDateString()}</span>
                    {document.fileName && (
                      <div className="flex items-center space-x-1">
                        <span className="bg-gray-100 px-2 py-1 rounded text-xs">
                          {document.fileType?.toUpperCase()}
                        </span>
                        {document.fileSize && (
                          <span>
                            {(document.fileSize / 1024).toFixed(1)}KB
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar with Vector Stats */}
        <div className="lg:col-span-1">
          <div className="sticky top-6">
            <VectorStatsBox />
          </div>
        </div>
      </div>

      <DocumentForm
        isOpen={isFormOpen}
        onClose={handleFormClose}
        onSubmit={handleFormSubmit}
        onFileUpload={handleFileUpload}
        initialData={editingDocument}
        isLoading={createDocument.isPending || updateDocument.isPending || uploadFile.isPending}
        supportedTypes={supportedTypesData?.supportedTypes || []}
      />
    </div>
  )
}