import { Pool } from 'pg'
import { createClient as createRedisClient } from 'redis'
import { EventSystem } from './eventSystem.js'
import { 
  User, 
  Organization, 
  Document, 
  ChatSession, 
  AIAgent, 
  Repository,
  SyncRepository,
  QueryCriteria,
  QueryResult,
  SyncOperation
} from '../types/domain.js'

export interface DomainService {
  // Repositories
  users: SyncRepository<User>
  organizations: SyncRepository<Organization>
  documents: SyncRepository<Document>
  chatSessions: SyncRepository<ChatSession>
  agents: Repository<AIAgent>
  
  // Core operations
  validateEntity<T>(entity: T, schema: any): Promise<T>
  executeQuery<T>(sql: string, params: any[]): Promise<T[]>
  
  // Sync operations
  getPendingSyncs(): Promise<SyncOperation[]>
  processSyncOperation(operation: SyncOperation): Promise<void>
  
  // Cache operations  
  getFromCache<T>(key: string): Promise<T | null>
  setCache<T>(key: string, value: T, ttl?: number): Promise<void>
  invalidateCache(pattern: string): Promise<void>
  
  // Event operations
  publishEvent(type: string, entityType: string, entityId: string, data: any): Promise<void>
  
  // Lifecycle
  close(): Promise<void>
}

export async function createDomainService(eventSystem: EventSystem): Promise<DomainService> {
  // Initialize PostgreSQL connection
  const pgPool = new Pool({
    host: process.env.POSTGRES_HOST || 'localhost',
    port: Number(process.env.POSTGRES_PORT) || 5432,
    database: process.env.POSTGRES_DB || 'abfab_ontology',
    user: process.env.POSTGRES_USER || 'abfab',
    password: process.env.POSTGRES_PASSWORD || 'development',
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  })

  // Initialize Redis connection
  const redisClient = createRedisClient({
    url: process.env.REDIS_URL || 'redis://localhost:6379'
  })
  await redisClient.connect()

  // Test connections
  try {
    await pgPool.query('SELECT NOW()')
    console.log('✅ PostgreSQL connected')
  } catch (error) {
    console.error('❌ PostgreSQL connection failed:', error)
    throw error
  }

  try {
    await redisClient.ping()
    console.log('✅ Redis connected')
  } catch (error) {
    console.error('❌ Redis connection failed:', error)
    throw error
  }

  // Create repositories
  const users = createUserRepository(pgPool, redisClient, eventSystem)
  const organizations = createOrganizationRepository(pgPool, redisClient, eventSystem)
  const documents = createDocumentRepository(pgPool, redisClient, eventSystem)
  const chatSessions = createChatSessionRepository(pgPool, redisClient, eventSystem)
  const agents = createAgentRepository(pgPool, redisClient, eventSystem)

  return {
    users,
    organizations,
    documents,
    chatSessions,
    agents,

    async validateEntity<T>(entity: T, schema: any): Promise<T> {
      // Implement Zod validation here
      return schema.parse(entity)
    },

    async executeQuery<T>(sql: string, params: any[]): Promise<T[]> {
      const result = await pgPool.query(sql, params)
      return result.rows
    },

    async getPendingSyncs(): Promise<SyncOperation[]> {
      const result = await pgPool.query(
        'SELECT * FROM sync_operations WHERE status = $1 ORDER BY created_at ASC',
        ['pending']
      )
      return result.rows
    },

    async processSyncOperation(operation: SyncOperation): Promise<void> {
      // TODO: Implement sync processing logic
      console.log('Processing sync operation:', operation)
    },

    async getFromCache<T>(key: string): Promise<T | null> {
      const value = await redisClient.get(key)
      return value ? JSON.parse(value) : null
    },

    async setCache<T>(key: string, value: T, ttl: number = 3600): Promise<void> {
      await redisClient.setEx(key, ttl, JSON.stringify(value))
    },

    async invalidateCache(pattern: string): Promise<void> {
      const keys = await redisClient.keys(pattern)
      if (keys.length > 0) {
        await redisClient.del(keys)
      }
    },

    async publishEvent(type: string, entityType: string, entityId: string, data: any): Promise<void> {
      await eventSystem.publish({
        id: crypto.randomUUID(),
        type,
        entityType,
        entityId,
        data,
        timestamp: new Date()
      })
    },

    async close(): Promise<void> {
      await pgPool.end()
      await redisClient.quit()
      console.log('✅ Domain service connections closed')
    }
  }
}

// Repository factory functions (simplified implementations)
function createUserRepository(pgPool: Pool, redisClient: any, eventSystem: EventSystem): SyncRepository<User> {
  return {
    async findById(id: string): Promise<User | null> {
      // Check cache first
      const cached = await redisClient.get(`user:${id}`)
      if (cached) return JSON.parse(cached)
      
      // Query database
      const result = await pgPool.query('SELECT * FROM users WHERE id = $1', [id])
      const user = result.rows[0] || null
      
      // Cache result
      if (user) {
        await redisClient.setEx(`user:${id}`, 3600, JSON.stringify(user))
      }
      
      return user
    },

    async findByQuery(criteria: QueryCriteria): Promise<QueryResult<User>> {
      // TODO: Implement query building
      const result = await pgPool.query('SELECT * FROM users LIMIT $1', [criteria.limit || 50])
      return {
        data: result.rows,
        total: result.rowCount || 0,
        hasMore: false
      }
    },

    async create(entity: Omit<User, 'id' | 'createdAt' | 'updatedAt'>): Promise<User> {
      const id = crypto.randomUUID()
      const now = new Date()
      const user: User = {
        ...entity,
        id,
        createdAt: now,
        updatedAt: now
      }
      
      await pgPool.query(
        'INSERT INTO users (id, email, organization_id, preferences, permissions, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [user.id, user.email, user.organizationId, JSON.stringify(user.preferences), JSON.stringify(user.permissions), user.createdAt, user.updatedAt]
      )
      
      // Invalidate cache
      await redisClient.del(`user:${id}`)
      
      // Publish event
      await eventSystem.publish({
        id: crypto.randomUUID(),
        type: 'user.created',
        entityType: 'user',
        entityId: id,
        data: user,
        timestamp: now
      })
      
      return user
    },

    async update(id: string, updates: Partial<User>): Promise<User | null> {
      const now = new Date()
      const updateData = { ...updates, updatedAt: now }
      
      // TODO: Build dynamic UPDATE query
      const result = await pgPool.query(
        'UPDATE users SET updated_at = $1 WHERE id = $2 RETURNING *',
        [now, id]
      )
      
      const user = result.rows[0] || null
      if (user) {
        // Invalidate cache
        await redisClient.del(`user:${id}`)
        
        // Publish event
        await eventSystem.publish({
          id: crypto.randomUUID(),
          type: 'user.updated',
          entityType: 'user',
          entityId: id,
          data: { updates, user },
          timestamp: now
        })
      }
      
      return user
    },

    async delete(id: string): Promise<boolean> {
      const result = await pgPool.query('DELETE FROM users WHERE id = $1', [id])
      const deleted = (result.rowCount || 0) > 0
      
      if (deleted) {
        // Invalidate cache
        await redisClient.del(`user:${id}`)
        
        // Publish event
        await eventSystem.publish({
          id: crypto.randomUUID(),
          type: 'user.deleted',
          entityType: 'user',
          entityId: id,
          data: {},
          timestamp: new Date()
        })
      }
      
      return deleted
    },

    async syncToExternal(entity: User): Promise<void> {
      // TODO: Implement Firestore sync
      console.log('Syncing user to external store:', entity.id)
    },

    async syncFromExternal(id: string): Promise<User | null> {
      // TODO: Implement Firestore fetch
      console.log('Syncing user from external store:', id)
      return null
    },

    async markForSync(id: string, operation: 'create' | 'update' | 'delete'): Promise<void> {
      await pgPool.query(
        'INSERT INTO sync_operations (id, entity_type, entity_id, operation, status, created_at, retry_count) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [crypto.randomUUID(), 'user', id, operation, 'pending', new Date(), 0]
      )
    },

    async getPendingSyncs(): Promise<SyncOperation[]> {
      const result = await pgPool.query(
        'SELECT * FROM sync_operations WHERE status = $1 ORDER BY created_at ASC',
        ['pending']
      )
      return result.rows
    }
  }
}

// Placeholder factory functions for other repositories
function createOrganizationRepository(pgPool: Pool, redisClient: any, eventSystem: EventSystem): SyncRepository<Organization> {
  // TODO: Implement similar to user repository
  return {} as SyncRepository<Organization>
}

function createDocumentRepository(pgPool: Pool, redisClient: any, eventSystem: EventSystem): SyncRepository<Document> {
  // TODO: Implement similar to user repository
  return {} as SyncRepository<Document>
}

function createChatSessionRepository(pgPool: Pool, redisClient: any, eventSystem: EventSystem): SyncRepository<ChatSession> {
  // TODO: Implement similar to user repository
  return {} as SyncRepository<ChatSession>
}

function createAgentRepository(pgPool: Pool, redisClient: any, eventSystem: EventSystem): Repository<AIAgent> {
  // TODO: Implement similar to user repository (no sync needed)
  return {} as Repository<AIAgent>
}