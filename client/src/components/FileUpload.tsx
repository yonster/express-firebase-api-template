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
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Debug: Log supported types on component render
  console.log('FileUpload supported types:', supportedTypes.length, supportedTypes)

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true)
    }
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    // Only set to false if we're leaving the actual drop zone div
    if (e.currentTarget === e.target) {
      setIsDragging(false)
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)

    const files = e.dataTransfer.files
    if (files && files.length > 0) {
      const file = files[0]
      console.log('File dropped:', { name: file.name, type: file.type, size: file.size })
      
      if (isFileTypeSupported(file)) {
        onFileUpload(file)
      } else {
        const errorMsg = `File type "${file.type}" is not supported.\n\nFile: ${file.name}\nSupported types: ${supportedTypes.length > 0 ? supportedTypes.join(', ') : 'Loading...'}`
        alert(errorMsg)
        console.log('Unsupported file type:', { file: file.name, type: file.type, supportedTypes })
      }
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      const file = files[0]
      console.log('File selected:', { name: file.name, type: file.type, size: file.size })
      
      if (isFileTypeSupported(file)) {
        onFileUpload(file)
      } else {
        const errorMsg = `File type "${file.type}" is not supported.\n\nFile: ${file.name}\nSupported types: ${supportedTypes.length > 0 ? supportedTypes.join(', ') : 'Loading...'}`
        alert(errorMsg)
        console.log('Unsupported file type:', { file: file.name, type: file.type, supportedTypes })
      }
      
      // Clear the input so the same file can be selected again
      e.target.value = ''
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
        className={`group border-2 border-dashed rounded-lg p-8 text-center transition-colors duration-0 cursor-pointer ${
          isDragging
            ? 'border-blue-600 bg-blue-100 border-solid scale-105 shadow-lg'
            : 'border-gray-300 hover:border-blue-600 hover:bg-blue-100'
        } ${isUploading ? 'opacity-50 pointer-events-none' : 'hover:shadow-md'}`}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={() => !isUploading && fileInputRef.current?.click()}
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
                <div className="relative">
                  <Upload className="w-12 h-12 text-blue-500 animate-bounce" />
                  <div className="absolute -inset-2 border-2 border-blue-300 rounded-full animate-pulse opacity-75"></div>
                </div>
              ) : (
                <FileText className="w-12 h-12 text-gray-400 transition-colors duration-0 group-hover:text-blue-600" />
              )}
            </div>
            
            <div className="space-y-2">
              <p className="text-lg font-medium text-gray-900">
                {isDragging ? 'Drop your file here' : 'Upload a document'}
              </p>
              <p className="text-sm text-gray-600">
                {isDragging 
                  ? 'Only the first file will be processed' 
                  : 'Drag and drop a file here, or click anywhere to browse'
                }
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