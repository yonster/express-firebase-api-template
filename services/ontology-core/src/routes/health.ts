import express from 'express'
import { DomainService } from '../services/domainService.js'

export function createHealthRoutes(domainService: DomainService): express.Router {
  const router = express.Router()

  // Basic health check
  router.get('/', async (req, res) => {
    try {
      const health = {
        status: 'ok',
        timestamp: new Date().toISOString(),
        service: 'ontology-core',
        version: '0.1.0',
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        checks: {
          database: 'unknown',
          cache: 'unknown',
          sync: 'unknown'
        }
      }

      // Test database connection
      try {
        await domainService.executeQuery('SELECT 1', [])
        health.checks.database = 'ok'
      } catch (error) {
        health.checks.database = 'error'
        health.status = 'degraded'
      }

      // Test cache connection
      try {
        await domainService.getFromCache('health-check')
        health.checks.cache = 'ok'
      } catch (error) {
        health.checks.cache = 'error'
        health.status = 'degraded'
      }

      // Check sync operations
      try {
        const pendingSyncs = await domainService.getPendingSyncs()
        health.checks.sync = pendingSyncs.length > 100 ? 'warning' : 'ok'
      } catch (error) {
        health.checks.sync = 'error'
        health.status = 'degraded'
      }

      const statusCode = health.status === 'ok' ? 200 : 503
      res.status(statusCode).json(health)
    } catch (error) {
      console.error('Health check error:', error)
      res.status(503).json({
        status: 'error',
        timestamp: new Date().toISOString(),
        error: 'Health check failed'
      })
    }
  })

  // Detailed health check
  router.get('/detailed', async (req, res) => {
    try {
      const detailed = {
        status: 'ok',
        timestamp: new Date().toISOString(),
        service: 'ontology-core',
        version: '0.1.0',
        environment: process.env.NODE_ENV || 'development',
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        system: {
          platform: process.platform,
          nodeVersion: process.version,
          cpuUsage: process.cpuUsage()
        },
        checks: {
          database: { status: 'unknown', responseTime: 0 },
          cache: { status: 'unknown', responseTime: 0 },
          sync: { status: 'unknown', pendingOperations: 0 }
        }
      }

      // Test database with timing
      const dbStart = Date.now()
      try {
        await domainService.executeQuery('SELECT NOW()', [])
        detailed.checks.database = {
          status: 'ok',
          responseTime: Date.now() - dbStart
        }
      } catch (error) {
        detailed.checks.database = {
          status: 'error',
          responseTime: Date.now() - dbStart,
          error: error instanceof Error ? error.message : 'Unknown error'
        }
        detailed.status = 'degraded'
      }

      // Test cache with timing
      const cacheStart = Date.now()
      try {
        await domainService.setCache('health-check', { timestamp: Date.now() }, 60)
        await domainService.getFromCache('health-check')
        detailed.checks.cache = {
          status: 'ok',
          responseTime: Date.now() - cacheStart
        }
      } catch (error) {
        detailed.checks.cache = {
          status: 'error',
          responseTime: Date.now() - cacheStart,
          error: error instanceof Error ? error.message : 'Unknown error'
        }
        detailed.status = 'degraded'
      }

      // Check sync operations
      try {
        const pendingSyncs = await domainService.getPendingSyncs()
        detailed.checks.sync = {
          status: pendingSyncs.length > 100 ? 'warning' : 'ok',
          pendingOperations: pendingSyncs.length
        }
      } catch (error) {
        detailed.checks.sync = {
          status: 'error',
          pendingOperations: 0,
          error: error instanceof Error ? error.message : 'Unknown error'
        }
        detailed.status = 'degraded'
      }

      const statusCode = detailed.status === 'ok' ? 200 : 503
      res.status(statusCode).json(detailed)
    } catch (error) {
      console.error('Detailed health check error:', error)
      res.status(503).json({
        status: 'error',
        timestamp: new Date().toISOString(),
        error: 'Detailed health check failed'
      })
    }
  })

  return router
}