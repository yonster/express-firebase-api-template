import { useQuery } from '@tanstack/react-query'
import { Database, FileText, Zap, Activity, RefreshCw } from 'lucide-react'
import { API_ENDPOINTS } from '../lib/config'

interface VectorInfo {
  vectorFileExists: boolean
  fileSize: number
  documentsProcessed: number
  totalChunks?: number
  message: string
}

interface VectorStats {
  totalChunks: number
  documentsIndexed: number
  avgChunksPerDocument: number
}

const vectorApi = {
  getInfo: async (): Promise<VectorInfo> => {
    const response = await fetch(`${API_ENDPOINTS.documents}/vector-info`, {
      credentials: 'include'
    })
    if (!response.ok) throw new Error('Failed to fetch vector info')
    return response.json()
  },

  getStats: async (): Promise<VectorStats> => {
    const response = await fetch(`${API_ENDPOINTS.documents}/vector-stats`, {
      credentials: 'include'
    })
    if (!response.ok) throw new Error('Failed to fetch vector stats')
    return response.json()
  }
}

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

const StatItem = ({ 
  icon: Icon, 
  label, 
  value, 
  subtext,
  color = "text-blue-600" 
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string | number
  subtext?: string
  color?: string
}) => (
  <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
    <Icon className={`w-5 h-5 ${color}`} />
    <div className="flex-1 min-w-0">
      <div className="text-sm font-medium text-gray-900">{label}</div>
      <div className="text-lg font-semibold text-gray-700">{value}</div>
      {subtext && <div className="text-xs text-gray-500">{subtext}</div>}
    </div>
  </div>
)

export const VectorStatsBox = () => {
  const { data: vectorInfo, isLoading: infoLoading, error: infoError, refetch: refetchInfo } = useQuery({
    queryKey: ['vector-info'],
    queryFn: vectorApi.getInfo,
    refetchInterval: 10000, // Refresh every 10 seconds
    retry: 1
  })

  const { data: vectorStats, isLoading: statsLoading, error: statsError, refetch: refetchStats } = useQuery({
    queryKey: ['vector-stats'],
    queryFn: vectorApi.getStats,
    enabled: vectorInfo?.vectorFileExists === true,
    refetchInterval: 10000,
    retry: 1
  })

  const isLoading = infoLoading || statsLoading
  const hasError = infoError || statsError

  const handleRefresh = () => {
    refetchInfo()
    refetchStats()
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Database className="w-5 h-5 text-blue-600" />
          <h3 className="font-semibold text-gray-900">Vector Store</h3>
        </div>
        <button
          onClick={handleRefresh}
          disabled={isLoading}
          className="p-1 text-gray-400 hover:text-blue-600 disabled:opacity-50"
          title="Refresh statistics"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {hasError ? (
        <div className="text-center py-4">
          <div className="text-red-600 text-sm mb-2">
            Failed to load vector stats
          </div>
          <button
            onClick={handleRefresh}
            className="text-xs text-blue-600 hover:text-blue-800"
          >
            Try again
          </button>
        </div>
      ) : isLoading ? (
        <div className="text-center py-4">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto mb-2"></div>
          <div className="text-sm text-gray-600">Loading stats...</div>
        </div>
      ) : (
        <div className="space-y-3">
          <StatItem
            icon={Activity}
            label="Status"
            value={vectorInfo?.vectorFileExists ? 'Active' : 'Not Initialized'}
            color={vectorInfo?.vectorFileExists ? 'text-green-600' : 'text-yellow-600'}
          />

          <StatItem
            icon={FileText}
            label="Documents Indexed"
            value={vectorInfo?.documentsProcessed || 0}
            subtext={vectorInfo?.message}
          />

          {vectorStats && (
            <>
              <StatItem
                icon={Zap}
                label="Total Chunks"
                value={vectorStats.totalChunks}
                subtext={`${vectorStats.avgChunksPerDocument.toFixed(1)} avg per document`}
              />

              <StatItem
                icon={Database}
                label="Index Size"
                value={formatFileSize(vectorInfo?.fileSize || 0)}
                subtext="Vector embeddings storage"
              />
            </>
          )}

          {!vectorInfo?.vectorFileExists && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <div className="text-sm text-yellow-800">
                <strong>Vector store not initialized</strong>
                <br />
                Upload documents to enable RAG functionality
              </div>
            </div>
          )}

          {vectorInfo?.vectorFileExists && vectorStats && vectorStats.totalChunks > 0 && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <div className="text-sm text-green-800">
                <strong>RAG system active</strong>
                <br />
                AI can search through {vectorStats.totalChunks} text chunks
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}