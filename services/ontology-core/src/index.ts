import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { createDomainService } from './services/domainService.js'
import { createUserRoutes } from './routes/users.js'
import { createOrganizationRoutes } from './routes/organizations.js'
import { createDocumentRoutes } from './routes/documents.js'
import { createChatRoutes } from './routes/chat.js'
import { createSyncRoutes } from './routes/sync.js'
import { createAgentRoutes } from './routes/agents.js'
import { createEventSystem } from './services/eventSystem.js'
import { createHealthRoutes } from './routes/health.js'

const app = express()
const PORT = Number(process.env.PORT) || 3001

// Initialize core services
const eventSystem = createEventSystem()
const domainService = await createDomainService(eventSystem)

// Middleware
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
  credentials: true
}))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))

// Request logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.path}`)
  next()
})

// Routes
app.use('/api/users', createUserRoutes(domainService))
app.use('/api/organizations', createOrganizationRoutes(domainService))
app.use('/api/documents', createDocumentRoutes(domainService))
app.use('/api/chat', createChatRoutes(domainService))
app.use('/api/sync', createSyncRoutes(domainService))
app.use('/api/agents', createAgentRoutes(domainService))
app.use('/api/health', createHealthRoutes(domainService))

// Root health check
app.get('/', (req, res) => {
  res.json({ 
    service: 'ontology-core',
    status: 'ok', 
    timestamp: new Date().toISOString(),
    version: '0.1.0'
  })
})

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ 
    error: 'Route not found',
    path: req.originalUrl,
    method: req.method
  })
})

// Error handler
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Ontology Core Error:', err)
  res.status(500).json({ 
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  })
})

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('Received SIGTERM, shutting down gracefully...')
  await domainService.close()
  process.exit(0)
})

process.on('SIGINT', async () => {
  console.log('Received SIGINT, shutting down gracefully...')
  await domainService.close()
  process.exit(0)
})

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🧠 Ontology Core service running on http://0.0.0.0:${PORT}`)
  console.log(`📊 Health check: http://0.0.0.0:${PORT}/api/health`)
  console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`)
})

export { app, domainService }