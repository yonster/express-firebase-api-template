// Domain Model Types - Core Ontology Entities

export interface User {
  id: string
  email: string
  organizationId: string
  preferences: UserPreferences
  permissions: Permission[]
  createdAt: Date
  updatedAt: Date
}

export interface UserPreferences {
  theme: 'light' | 'dark'
  language: string
  notifications: boolean
  apiSettings: Record<string, any>
}

export interface Permission {
  resource: string
  actions: string[]
  conditions?: Record<string, any>
}

export interface Organization {
  id: string
  domain: string
  name: string
  settings: OrganizationSettings
  users: string[]
  createdAt: Date
  updatedAt: Date
}

export interface OrganizationSettings {
  allowedDomains: string[]
  defaultPermissions: Permission[]
  aiSettings: {
    enabledProviders: string[]
    defaultModel: string
    rateLimits: Record<string, number>
  }
  storageSettings: {
    maxDocumentSize: number
    allowedFileTypes: string[]
    retentionDays: number
  }
}

export interface Document {
  id: string
  title: string
  content: string
  metadata: DocumentMetadata
  chunks: DocumentChunk[]
  userId: string
  organizationId: string
  createdAt: Date
  updatedAt: Date
}

export interface DocumentMetadata {
  fileName?: string
  fileType: string
  fileSize: number
  processingStatus: 'pending' | 'processing' | 'completed' | 'failed'
  tags: string[]
  source: 'upload' | 'api' | 'generated'
}

export interface DocumentChunk {
  id: string
  documentId: string
  content: string
  embedding: number[]
  chunkIndex: number
  totalChunks: number
  metadata: ChunkMetadata
}

export interface ChunkMetadata {
  startOffset: number
  endOffset: number
  tokenCount: number
  embeddingModel: string
  createdAt: Date
}

export interface ChatSession {
  id: string
  title: string
  userId: string
  organizationId: string
  messages: ChatMessage[]
  context: SessionContext
  createdAt: Date
  updatedAt: Date
}

export interface ChatMessage {
  id: string
  sessionId: string
  role: 'user' | 'assistant' | 'system'
  content: string
  metadata: MessageMetadata
  timestamp: Date
}

export interface MessageMetadata {
  model?: string
  tokens?: number
  processingTime?: number
  contextDocuments?: string[]
  agentId?: string
}

export interface SessionContext {
  documentIds: string[]
  systemPrompt?: string
  temperature?: number
  maxTokens?: number
  model?: string
}

// Query and Operation Types

export interface QueryCriteria {
  filters: Record<string, any>
  sort?: { field: string; direction: 'asc' | 'desc' }[]
  limit?: number
  offset?: number
}

export interface QueryResult<T> {
  data: T[]
  total: number
  hasMore: boolean
}

export interface SyncOperation {
  id: string
  entityType: string
  entityId: string
  operation: 'create' | 'update' | 'delete'
  data: any
  timestamp: Date
  status: 'pending' | 'completed' | 'failed'
  retryCount: number
}

// Agent Types

export interface AIAgent {
  id: string
  type: 'openai' | 'anthropic' | 'local' | 'custom'
  name: string
  capabilities: AgentCapability[]
  configuration: AgentConfiguration
  status: 'available' | 'busy' | 'offline'
  metrics: AgentMetrics
}

export interface AgentCapability {
  type: 'chat' | 'embedding' | 'completion' | 'analysis'
  models: string[]
  maxTokens: number
  supportedFormats: string[]
}

export interface AgentConfiguration {
  endpoint?: string
  apiKey?: string
  timeout: number
  retries: number
  rateLimit: {
    requests: number
    window: number
  }
}

export interface AgentMetrics {
  totalRequests: number
  successfulRequests: number
  averageResponseTime: number
  lastUsed: Date
  errorRate: number
}

export interface AgentRequest {
  id: string
  agentId: string
  type: string
  payload: any
  priority: number
  createdAt: Date
  status: 'queued' | 'processing' | 'completed' | 'failed'
  result?: any
  error?: string
}

// Repository Interfaces

export interface Repository<T> {
  findById(id: string): Promise<T | null>
  findByQuery(criteria: QueryCriteria): Promise<QueryResult<T>>
  create(entity: Omit<T, 'id' | 'createdAt' | 'updatedAt'>): Promise<T>
  update(id: string, updates: Partial<T>): Promise<T | null>
  delete(id: string): Promise<boolean>
}

export interface SyncRepository<T> extends Repository<T> {
  syncToExternal(entity: T): Promise<void>
  syncFromExternal(id: string): Promise<T | null>
  markForSync(id: string, operation: 'create' | 'update' | 'delete'): Promise<void>
  getPendingSyncs(): Promise<SyncOperation[]>
}

// Events

export interface DomainEvent {
  id: string
  type: string
  entityType: string
  entityId: string
  data: any
  timestamp: Date
  userId?: string
  organizationId?: string
}

export interface EventHandler {
  eventType: string
  handle(event: DomainEvent): Promise<void>
}