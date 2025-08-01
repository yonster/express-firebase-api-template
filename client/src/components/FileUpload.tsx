import { useState, useRef } from 'react'
import { Upload, FileText, File } from 'lucide-react'

interface FileUploadProps {
  onFileUpload: (file: File) => void
  isUploading: boolean
  supportedTypes: string[]
  accept?: string
}

export const FileUpload = ({ onFileUpload, isUploading, supportedTypes, accept }: FileUploadProps) => {
  const [isDragging, setIsDragging] = useState(false)
  const [dragCounter, setDragCounter] = useState(0)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault()
    setDragCounter(prev => prev + 1)
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true)
    }
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setDragCounter(prev => prev - 1)
    if (dragCounter <= 1) {
      setIsDragging(false)
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    setDragCounter(0)

    const files = e.dataTransfer.files
    if (files && files.length > 0) {
      const file = files[0]
      if (isFileTypeSupported(file)) {
        onFileUpload(file)
      } else {
        alert(`Unsupported file type. Supported types: ${supportedTypes.join(', ')}`)
      }
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      const file = files[0]
      if (isFileTypeSupported(file)) {
        onFileUpload(file)
      } else {
        alert(`Unsupported file type. Supported types: ${supportedTypes.join(', ')}`)
      }
    }
  }

  const isFileTypeSupported = (file: File): boolean => {
    return supportedTypes.includes(file.type)
  }


  const getFileTypeDescription = (type: string): string => {
    const typeMap: Record<string, string> = {
      'text/plain': 'Text files',
      'text/csv': 'CSV files',
      'application/json': 'JSON files',
      'application/pdf': 'PDF documents',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'Word documents',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'Excel spreadsheets',
      'application/vnd.ms-excel': 'Excel files',
      'text/markdown': 'Markdown files',
      'text/rtf': 'RTF documents'
    }
    return typeMap[type] || type
  }

  return (
    <div className="space-y-4">
      <div
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
          isDragging
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300 hover:border-gray-400'
        } ${isUploading ? 'opacity-50 pointer-events-none' : ''}`}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileSelect}
          accept={accept}
          className="hidden"
          disabled={isUploading}
        />
        
        {isUploading ? (
          <div className="space-y-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-gray-600">Processing file...</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex justify-center">
              {isDragging ? (
                <Upload className="w-12 h-12 text-blue-500" />
              ) : (
                <FileText className="w-12 h-12 text-gray-400" />
              )}
            </div>
            
            <div className="space-y-2">
              <p className="text-lg font-medium text-gray-900">
                {isDragging ? 'Drop your file here' : 'Upload a document'}
              </p>
              <p className="text-sm text-gray-600">
                Drag and drop a file here, or{' '}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="text-blue-600 hover:text-blue-700 font-medium"
                >
                  browse
                </button>
              </p>
            </div>
          </div>
        )}
      </div>

      {supportedTypes.length > 0 && (
        <div className="bg-gray-50 rounded-lg p-4">
          <h4 className="text-sm font-medium text-gray-900 mb-2">Supported file types:</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-1 text-xs text-gray-600">
            {supportedTypes.map(type => (
              <div key={type} className="flex items-center">
                <File className="w-3 h-3 mr-1" />
                {getFileTypeDescription(type)}
              </div>
            ))}
          </div>
          <p className="text-xs text-gray-500 mt-2">Maximum file size: 10MB</p>
        </div>
      )}
    </div>
  )
}